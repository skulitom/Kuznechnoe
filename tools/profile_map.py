"""Cold mobile #map load and first search. Compare production build folders.

python tools/profile_map.py before/dist dist --runs 3 --channel chrome
Times include navigation on a simulated 50 Mbit/s connection. A touch viewport
is not a device benchmark. Use --cpu 4 to slow down the browser's main thread.
"""
import argparse
from statistics import median
from playwright.sync_api import sync_playwright
from pointer import ignore_real_mouse
from profile_walk import serve


# Exercise the real search, after the map is drawn and its field accepts input.
# Keep the same field open over the transition to the full game.
probe = """() => {
  const test = window.mapTest = {}
  function sample() {
    const field = document.getElementById('mapQuery')
    if (field && !test.search && document.querySelector('.pin:not([hidden])')) {
      const {x, y, width, height} = field.getBoundingClientRect()
      if (width && document.elementFromPoint(x + width/2, y + height/2) === field) {
        field.focus()
        field.value = 'church'
        field.dispatchEvent(new Event('input', {bubbles: true}))
        if (document.querySelector('#mapResults [role=option]')) {
          test.search = performance.now()
          test.input = field
        }
      }
    }
    if (!document.getElementById('loading') && !test.ready) test.ready = performance.now()
    if (!(test.search && test.ready)) requestAnimationFrame(sample)
  }
  requestAnimationFrame(sample)
}"""


def visit(browser, url, cpu):
    page = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    try:
        ignore_real_mouse(page)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.add_init_script('(' + probe + ')()')
        cdp = page.context.new_cdp_session(page)
        cdp.send('Network.enable')
        cdp.send('Network.emulateNetworkConditions', {
            'offline': False, 'latency': 30, 'downloadThroughput': 50e6 / 8, 'uploadThroughput': 10e6 / 8})
        cdp.send('Emulation.setCPUThrottlingRate', {'rate': cpu})
        page.goto(url + '?lang=en&season=summer#map', wait_until='commit')
        page.wait_for_function('window.mapTest?.search && mapTest.ready', timeout=600000)
        times = page.evaluate("""() => {
          const {input, search, ready} = mapTest
          if (input !== document.activeElement || input.value !== 'church') throw Error('Lost search')
          const first = document.querySelector('#mapResults [role=option]')
          if (!first?.getClientRects().length) throw Error('Lost results')
          first.click()
          return [Math.round(search), Math.round(ready)]
        }""")
        page.wait_for_selector('#walkHere', timeout=30000)
        assert not errors, errors
        return times
    finally:
        page.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('builds', nargs='+')
    parser.add_argument('--channel')
    parser.add_argument('--runs', type=int, default=1)
    parser.add_argument('--cpu', type=float, default=1)
    args = parser.parse_args()
    urls = [serve(path) for path in args.builds]
    samples = [[] for _ in urls]
    with sync_playwright() as pw:
        with pw.chromium.launch(channel=args.channel, headless=True, args=['--mute-audio']) as browser:
            for turn in range(args.runs):
                for i in (range(len(urls)) if turn % 2 == 0 else reversed(range(len(urls)))):
                    result = visit(browser, urls[i], args.cpu)
                    samples[i].append(result)
                    print(args.builds[i], 'search and full startup (ms)', *result, flush=True)
    for build, runs in zip(args.builds, samples):
        print(build, 'median (ms)', *map(median, zip(*runs)))
