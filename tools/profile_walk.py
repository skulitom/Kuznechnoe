"""Measure loading and frame pacing during the first seven seconds of a walk.

Pass preview or Pages URLs, or built folders such as dist. Folders are served
here the way Pages does it, over a simulated 50 Mbit/s line. Give two to
compare versions: they take turns, because other work on the same computer
slows both. The table shows the median of all rounds, then every value.

  python tools/profile_walk.py ../before/dist dist --channel chrome --runs 5

The bundled browser draws in software. Use --channel chrome for real graphics.
Frame intervals include work while textures are still arriving. They measure
neither network ping nor GPU time. The phone is a small touch screen with the
page's thread slowed down four times, not a real phone.
"""
import argparse
import gzip
import mimetypes
import statistics
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import Error, sync_playwright
from pointer import ignore_real_mouse

views = {
    'town': '61.1246997,29.8606068,337,0,74',
    'pine': '61.13567325,29.84790184,317.1,8.1,56',
}

# Each case opens the page once. `first` starts with an empty cache, and
# `repeat` opens the town again right after it.
cases = {
    'first': ('ready', 'block', 'work', 'MB', 'p99', 'max', 'slow', 'heap'),
    'repeat': ('ready', 'block', 'work', 'MB'),
    'pine': ('p99', 'max', 'slow'),
    'phone': ('ready', 'block', 'work', 'MB', 'heap', 'kept'),
}
units = {
    'ready': 'ms until the loading screen is gone',
    'block': 'ms in the longest task while loading',
    'work': 'ms in all long tasks while loading',
    'MB': 'downloaded while loading',
    'p99': 'ms, 99th percentile of frame intervals',
    'max': 'ms, longest frame interval',
    'slow': 'frames over 33.34 ms',
    'heap': 'MB of script memory when ready',
    'kept': 'MB of it still in use after a collection',
}

# Press the two keys as soon as the loading screen disappears, before
# Playwright would have time to run another command. Leave the game clock
# and the normal animation loop alone.
measure = """() => {
  window.longTasks = []
  new PerformanceObserver(list => {
    for (const { startTime, duration } of list.getEntries()) longTasks.push([startTime, duration])
  }).observe({type: 'longtask', buffered: true})
  const observer = new MutationObserver(() => {
    if (!window.render_game_to_text || document.getElementById('loading')) return
    observer.disconnect()
    const key = (type, key) => window.dispatchEvent(new KeyboardEvent(type, {
      key, code: 'Key' + key.toUpperCase(), bubbles: true, cancelable: true
    }))
    const start = performance.now(), gaps = []
    let last = start
    window.walkHeap = performance.memory.usedJSHeapSize / 1e6
    window.walkStart = start
    // A few turns later the walker may well face the first way again.
    let facing, turned = 0
    const follow = () => {
      const { heading } = JSON.parse(render_game_to_text())
      if (facing !== undefined) turned += Math.abs((heading - facing + 540) % 360 - 180)
      facing = heading
    }
    follow()
    setTimeout(follow, 1000)
    key('keydown', 'w')
    key('keydown', 'l')
    requestAnimationFrame(function sample() {
      const now = performance.now()
      gaps.push(now - last)
      last = now
      if (now - start < 7000) return requestAnimationFrame(sample)
      key('keyup', 'w')
      key('keyup', 'l')
      window.walkSample = {gaps, turned, state: JSON.parse(render_game_to_text())}
    })
  })
  observer.observe(document, {childList: true, subtree: true})
}"""


def serve(folder):
    """Serve a build with the compression and caching of Pages."""
    root, packed = Path(folder).resolve(), {}
    assert (root / 'index.html').is_file(), f'{root} holds no build'

    class Pages(BaseHTTPRequestHandler):
        protocol_version = 'HTTP/1.1'

        def do_GET(self):
            path = unquote(urlsplit(self.path).path).lstrip('/') or 'index.html'
            file = (root / path).resolve()
            if not file.is_relative_to(root) or not file.is_file():
                self.send_error(404)
                return
            kind = mimetypes.guess_type(file.name)[0] or 'application/octet-stream'
            if file.suffix == '.js':
                kind = 'text/javascript'
            body = file.read_bytes()
            small = file.suffix in ('.js', '.css', '.html', '.json', '.svg', '.txt', '.bin')
            if small:
                body = packed[file] if file in packed else packed.setdefault(file, gzip.compress(body, 6))
            self.send_response(200)
            self.send_header('Content-Type', kind)
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Cache-Control', 'max-age=600')
            if small:
                self.send_header('Content-Encoding', 'gzip')
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *_):
            pass

        def handle(self):
            try:
                super().handle()
            except ConnectionError:
                pass

    server = ThreadingHTTPServer(('127.0.0.1', 0), Pages)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{server.server_port}/'


def visit(context, base, view, phone, walks, slow_line, patience):
    page = context.new_page()
    try:
        ignore_real_mouse(page)
        errors, received = [], [0]
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.add_init_script('(' + measure + ')()')
        cdp = context.new_cdp_session(page)
        cdp.send('Network.enable')
        cdp.on('Network.loadingFinished', lambda e: received.__setitem__(0, received[0] + max(0, e['encodedDataLength'])))
        if slow_line:
            cdp.send('Network.emulateNetworkConditions', {
                'offline': False, 'latency': 30, 'downloadThroughput': 50e6 / 8, 'uploadThroughput': 10e6 / 8})
        if phone:
            cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
        page.goto(base + '?season=summer#walk=' + views[view], wait_until='commit')
        page.wait_for_function('window.walkStart', timeout=patience * 1000)
        result = {'MB': received[0] / 1e6, 'heap': page.evaluate('walkHeap')}
        if phone:
            cdp.send('HeapProfiler.collectGarbage')
            result['kept'] = page.evaluate('performance.memory.usedJSHeapSize / 1e6')
        start = page.evaluate('walkStart')
        # The tasks arrive a moment after they end.
        page.wait_for_timeout(300)
        loading = [length for begun, length in page.evaluate('longTasks') if begun < start]
        result.update(ready=start, block=max(loading, default=0), work=sum(loading))
        if walks:
            sample = page.wait_for_function('window.walkSample', timeout=30000).json_value()
            state, gaps = sample['state'], sorted(sample['gaps'])
            assert not errors, errors
            assert state['mode'] == 'walk' and sample['turned'] > 5, state
            result.update({
                'p95': gaps[int(len(gaps) * .95)], 'p99': gaps[int(len(gaps) * .99)], 'max': gaps[-1],
                'slow': sum(gap > 33.34 for gap in gaps), 'median': statistics.median(gaps)})
        assert not errors, errors
        return result
    finally:
        page.close()


def profile(chromium, base, wanted, channel, slow_line, patience):
    """Measure one round. A case that crashes or never gets ready gives its reason."""
    found = {}
    for name in ('first', 'pine', 'phone'):
        if name not in wanted and not (name == 'first' and 'repeat' in wanted):
            continue
        browser = chromium.launch(headless=True, channel=channel, args=['--mute-audio', '--enable-precise-memory-info'])
        try:
            phone = name == 'phone'
            context = browser.new_context(
                viewport={'width': 390, 'height': 844} if phone else {'width': 1920, 'height': 1080},
                is_mobile=phone, has_touch=phone, reduced_motion='no-preference')
            for each in [name] + ['repeat'] * (name == 'first' and 'repeat' in wanted):
                try:
                    found[each] = visit(context, base, 'pine' if name == 'pine' else 'town', phone, 'p99' in cases[each], slow_line, patience)
                except Error as error:
                    found[each] = str(error).splitlines()[0][:90]
        finally:
            browser.close()
    return found


def show(rounds, names):
    """Print the medians next to each other, then the single values."""
    width = max(map(len, names)) + 2
    print('\n' + ' ' * 14 + ''.join(name.rjust(width) for name in names))
    for case, keys in cases.items():
        if not any(case in each for every in rounds for each in every):
            continue
        for key in keys:
            rows = [[each[case][key] for each in every if isinstance(each.get(case), dict)] for every in rounds]
            digits = 1 if key == 'MB' else 0
            cells = [f'{statistics.median(row):.{digits}f}' if row else 'none' for row in rows]
            print(f'{case:7}{key:7}' + ''.join(cell.rjust(width) for cell in cells) + '   ' + units[key])
            print(' ' * 14 + ' | '.join(' '.join(f'{value:.{digits}f}' for value in row) for row in rows))
        for name, every in zip(names, rounds):
            failed = [each[case] for each in every if isinstance(each.get(case), str)]
            print(f'{case:7}opened {len(every) - len(failed)} of {len(every)}: {name}', *failed, sep='  ')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('builds', nargs='*', default=['http://127.0.0.1:5177/'])
    parser.add_argument('--channel', help='Use e.g. chrome to test the installed browser')
    parser.add_argument('--case', action='append', choices=cases, help='Repeat to choose several. The default is all')
    parser.add_argument('--runs', type=int, default=1)
    parser.add_argument('--patience', type=int, default=60, help='Seconds to wait for the town')
    args = parser.parse_args()
    local = [not build.startswith('http') for build in args.builds]
    bases = [serve(build) if folder else build for build, folder in zip(args.builds, local)]
    rounds = [[] for _ in bases]
    with sync_playwright() as pw:
        for turn in range(args.runs):
            order = range(len(bases)) if turn % 2 == 0 else reversed(range(len(bases)))
            for i in order:
                began = time.time()
                rounds[i].append(profile(pw.chromium, bases[i], args.case or list(cases), args.channel, local[i], args.patience))
                brief = {case: {k: round(v[k]) for k in cases[case]} if isinstance(v, dict) else v
                         for case, v in rounds[i][-1].items()}
                print(f'{turn + 1}/{args.runs} {Path(args.builds[i]).name} ({time.time() - began:.0f} s)', brief, flush=True)
    show(rounds, ['/'.join(Path(build).parts[-2:]) for build in args.builds])
