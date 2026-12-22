"""Measure frame pacing during the first seven seconds of an actual walk.

Run with a preview URL or a Pages URL. Use fresh browser launches and
alternate versions on the same machine. These intervals include work while
textures are still arriving. They measure neither network ping nor GPU time.
"""
import argparse
import statistics

from playwright.sync_api import sync_playwright
from pointer import ignore_real_mouse

views = {
    'town': '61.1246997,29.8606068,337,0,74',
    'pine': '61.13567325,29.84790184,317.1,8.1,56',
}

# Press the two keys as soon as the loading screen disappears, before
# Playwright would have time to run another command. Leave the game clock
# and the normal animation loop alone.
measure = """() => {
  const observer = new MutationObserver(() => {
    if (!window.render_game_to_text || document.getElementById('loading')) return
    observer.disconnect()
    const key = (type, key) => window.dispatchEvent(new KeyboardEvent(type, {
      key, code: 'Key' + key.toUpperCase(), bubbles: true, cancelable: true
    }))
    const start = performance.now(), gaps = []
    let last = start
    key('keydown', 'w')
    key('keydown', 'l')
    requestAnimationFrame(function sample() {
      const now = performance.now()
      gaps.push(now - last)
      last = now
      if (now - start < 7000) return requestAnimationFrame(sample)
      key('keyup', 'w')
      key('keyup', 'l')
      window.walkSample = {start, gaps, state: JSON.parse(render_game_to_text())}
    })
  })
  observer.observe(document, {childList: true, subtree: true})
}"""


def profile(chromium, base, name, channel):
    browser = chromium.launch(headless=True, channel=channel, args=['--mute-audio'])
    try:
        page = browser.new_page(viewport={'width': 1920, 'height': 1080}, reduced_motion='no-preference')
        ignore_real_mouse(page)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.add_init_script('(' + measure + ')()')
        page.goto(base + '?season=summer#walk=' + views[name], wait_until='domcontentloaded')
        result = page.wait_for_function('window.walkSample', timeout=120000).json_value()
        state = result['state']
        assert not errors, errors
        assert state['mode'] == 'walk' and abs(state['heading'] - float(views[name].split(',')[2])) > 5
        gaps = sorted(result['gaps'])
        p95, p99 = (gaps[int(len(gaps) * q)] for q in (.95, .99))
        print(f"{name}: ready {result['start']:.0f} ms, {len(gaps)} frames, "
              f"median {statistics.median(gaps):.1f} ms, p95 {p95:.1f} ms, p99 {p99:.1f} ms, "
              f"max {gaps[-1]:.1f} ms, {sum(t > 33.34 for t in gaps)} over 33.34 ms", flush=True)
    finally:
        browser.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url', nargs='?', default='http://127.0.0.1:5177/')
    parser.add_argument('--channel', help='Use e.g. chrome to test the installed browser')
    parser.add_argument('--view', choices=views)
    args = parser.parse_args()
    with sync_playwright() as pw:
        for name in [args.view] if args.view else views:
            profile(pw.chromium, args.url, name, args.channel)
