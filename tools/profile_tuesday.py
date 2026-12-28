"""Measure the first controlled frames of a fresh desktop Tuesday Again game or Explore walk."""
import argparse
import json
import math
import sys
from pathlib import Path

from playwright.sync_api import Error, sync_playwright

from pointer import ignore_real_mouse
from profile_hitches import check_gpu, check_view, desktop_size, distance, metrics, require, screens, starts
from profile_walk import serve


# The title button navigates. Catch the loading handoff in that new document
# so neither a Playwright round trip nor a warm-up frame precedes the first W.
probe = """(() => {
  const ready = new MutationObserver(() => {
    if (!window.render_game_to_text || document.getElementById('loading')) return
    ready.disconnect()
    play().then(r => window.result = r, e => window.result = {error: String(e)})
  })
  ready.observe(document, {childList: true, subtree: true})

  function state() {
    const {mode, seated, x, z, heading, apartment, watch, season, weather, timeOfDay} = JSON.parse(render_game_to_text())
    return {mode, seated, x, z, heading, room: apartment?.room, day: watch?.day,
      time: watch?.time, left: watch?.left, timeOfDay, season, weather, dialog: !!document.querySelector('dialog[open]')}
  }
  async function play() {
    const started = performance.now(), start = state(), phases = {}
    const gl = document.querySelector('#world').getContext('webgl2')
    let last = started, stamp = started, controlMs, submitMs, redrawMs
    // A game tick can skip drawing. Fence the first real submission after W.
    window.walkProfiler = {
      begin() {}, submit() {}, end() {},
      updated() {
        if (controlMs != null) return
        const current = state()
        if (start.seated ? !current.seated : current.x !== start.x || current.z !== start.z)
          controlMs = performance.now() - started
      },
      submitted(info) {
        if (!info.calls || controlMs == null || submitMs != null) return
        submitMs = performance.now() - started
        const mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
        if (!mark) return
        gl.flush()
        setTimeout(function poll() {
          const status = gl.clientWaitSync(mark, 0, 0)
          if (status === gl.TIMEOUT_EXPIRED) return setTimeout(poll, 4)
          gl.deleteSync(mark)
          if (status !== gl.WAIT_FAILED) redrawMs = performance.now() - started
        }, 4)
      },
    }
    const first = start.seated ? 'stand' : 'walk'
    for (const [name, key, duration] of [[first, 'w', 780], ['right', 'l', 6400], ['left', 'j', 6400]]) {
      const gaps = [], headings = []
      const press = type => window.dispatchEvent(new KeyboardEvent(type,
        {key, code: 'Key' + key.toUpperCase(), bubbles: true, cancelable: true}))
      press('keydown')
      for (let elapsed = 0; elapsed < duration;) {
        const time = await new Promise(requestAnimationFrame), now = performance.now()
        gaps.push(now - last)
        last = now
        elapsed += Math.max(0, Math.min(100, time - stamp))
        stamp = time
        if (elapsed >= (headings.length + 1) * 1600) headings.push(state().heading)
      }
      press('keyup')
      phases[name] = {gaps, headings, end: state()}
    }
    delete window.walkProfiler
    if (gl.isContextLost()) throw Error('Lost WebGL context')
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    const stageStartsMs = Object.fromEntries(performance.getEntriesByType('mark')
      .filter(m => m.name.startsWith('loading-') && m.startTime <= started)
      .map(m => [m.name.slice(8), m.startTime]))
    return {start, phases, loadingMs: started, stageStartsMs, controlMs, submitMs, redrawMs,
      renderer: debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)}
  }
})()"""


def check(data, explore=False):
    start, phases = data['start'], data['phases']
    first = 'walk' if explore else 'stand'
    if explore:
        check_view(start, starts['resume'])
        require(not start['seated'], f'Unexpected seat: {start}')
    else:
        require(start['seated'] and start['timeOfDay'] == 'morning' and start['day'] == 1
                and start['time'] == '06:00' and start['left'] == 900, f'Unexpected opening: {start}')
    require(0 <= data.get('controlMs', -1) <= data.get('submitMs', -1) <= data.get('redrawMs', -1) < math.inf
            and data['redrawMs'] > 0,
            'First scene did not finish drawing')
    require(0 < data.get('loadingMs', 0) < math.inf, 'Missing loading time')
    data['startupMs'] = data['loadingMs'] + data['redrawMs']
    require(distance(start, phases[first]['end']) > .6, 'W did not move the player')
    for point in [start, *(phase['end'] for phase in phases.values())]:
        require(point['mode'] == 'walk' and not point['dialog'], f'Expected a walk with no dialog: {point}')
        if explore:
            require(point['season'] == 'Summer' and point['weather'] == 'overcast' and point['timeOfDay'] == 'night'
                    and point.get('day') is None, f'Expected an Explore walk on a summer night: {point}')
        else:
            require(point['room'] == 'computer', f'Expected the study: {point}')
    previous = start
    for name, direction in [(first, 0), ('right', 1), ('left', -1)]:
        phase = phases[name]
        end = phase['end']
        require(not end['seated'], f'Still seated after {name}')
        if direction:
            require(len(phase['headings']) == 4, f'Incomplete {name} turn')
            for i, angle in enumerate(phase['headings'], 1):
                expected = previous['heading'] + direction * math.degrees(1.6 * i)
                require(abs((angle - expected + 180) % 360 - 180) < 15, f'Missed {name} turn at {angle}')
        phase['metrics'] = metrics(phase['gaps'])
        previous = end
    return max(data['redrawMs'], *(phase['metrics']['max'] for phase in phases.values()))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('build', nargs='?', default='http://127.0.0.1:5177/', help='Build folder or URL')
    launch = parser.add_mutually_exclusive_group()
    launch.add_argument('--channel', help='Use chrome for the installed browser')
    launch.add_argument('--executable-path')
    parser.add_argument('--desktop-size', type=desktop_size, default=screens['desktop'], metavar='WIDTHxHEIGHT',
                        help='Desktop viewport in CSS pixels, default 1280x720')
    parser.add_argument('--explore', action='store_true', help='Start on the summer night street used by the resume case')
    parser.add_argument('--require-gpu', action='store_true', help='Reject software rendering')
    parser.add_argument('--timeout', type=int, default=600, help='Timeout in seconds')
    parser.add_argument('--gap-limit-ms', type=float, help='Require all intervals and first redraw below this limit')
    parser.add_argument('--startup-limit-ms', type=float, help='Require time from navigation through the first moving redraw below this limit')
    parser.add_argument('--output', type=Path, help='JSON file, otherwise stdout')
    args = parser.parse_args()
    if args.timeout < 1 or any(limit is not None and not 0 < limit < math.inf
                               for limit in (args.gap_limit_ms, args.startup_limit_ms)):
        parser.error('Timeout and limits must be positive and finite')
    try:
        base = args.build if args.build.startswith(('http://', 'https://')) else serve(args.build)
        with sync_playwright() as pw, pw.chromium.launch(headless=True, channel=args.channel,
                                                        executable_path=args.executable_path, args=['--mute-audio']) as browser:
            width, height = args.desktop_size
            page = browser.new_page(viewport={'width': width, 'height': height}, reduced_motion='no-preference')
            ignore_real_mouse(page)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.set_default_timeout(args.timeout * 1000)
            page.add_init_script(probe)
            if args.explore:
                page.goto(base + '?season=summer&sky=overcast&time=night&lang=en#walk=' + starts['resume'],
                          wait_until='commit')
            else:
                page.goto(base + '?lang=en', wait_until='commit')
                page.click('#menuNewGame')
            data = page.wait_for_function('window.result', polling=250).json_value()
            require(not errors and 'error' not in data, errors or data.get('error'))
            data['viewport'] = [width, height]
        if args.require_gpu:
            check_gpu(data['renderer'])
        worst = check(data, args.explore)
        text = json.dumps(data, indent=2, allow_nan=False) + '\n'
        if args.output:
            args.output.write_text(text, encoding='utf-8')
        else:
            sys.stdout.write(text)
        print(f"Startup {data['startupMs'] / 1000:.1f} s, loading {data['loadingMs'] / 1000:.1f} s, control {data['controlMs']:.1f} ms, "
              f"first submit {data['submitMs']:.1f} ms, first redraw {data['redrawMs']:.1f} ms", file=sys.stderr)
        for name, row in data['phases'].items():
            print(f"{name} longest interval {row['metrics']['max']:.1f} ms", file=sys.stderr)
        if args.startup_limit_ms and data['startupMs'] >= args.startup_limit_ms:
            print(f"Startup limit reached ({data['startupMs']:.1f} ms >= {args.startup_limit_ms} ms)", file=sys.stderr)
            return 1
        if args.gap_limit_ms and worst >= args.gap_limit_ms:
            print(f'Gap limit reached ({worst:.1f} ms >= {args.gap_limit_ms} ms)', file=sys.stderr)
            return 1
        return 0
    except (Error, OSError, ValueError, KeyError, TypeError) as error:
        print(f'No valid benchmark: {error}', file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(main())
