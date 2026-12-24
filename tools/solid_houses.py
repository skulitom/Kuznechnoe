"""Find out up to what height each house hides what is behind it.

  npm run dev
  python tools/solid_houses.py http://127.0.0.1:5177/ --channel chrome
  python tools/solid_houses.py http://127.0.0.1:5177/ --channel chrome --measure

The walk leaves out whatever a house in src/solidHouses.json hides. The number
there says how many metres its walls go up from the ground without a gap, and
nought that something can be seen past or through them.
Without --measure, this looks around from a few hundred places and makes sure
that nothing in sight counts as hidden. With --measure it works the numbers out
again, which is worth doing when many houses have changed. It only ever lowers
a number, because it may miss a gap that was found before, so run it a few
times with another --seed, and delete the file to start afresh. To correct one
house, lower its number by hand or put a nought. Doors are shut in one half of
the pages and open in the other. Use real graphics: --channel chrome.
"""
import argparse
import json
import math
import re
import sys
import time
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright
from pointer import ignore_real_mouse

root = Path(__file__).parent.parent
numbers = root / 'src/solidHouses.json'
lowest = 2.2  # a wall below the eyes of the walker hides next to nothing
margin = .15


def handing_over(page, measuring, seed):
    """Let the page's own modules hand over what the survey works with."""
    changes = {
        'ridgeCulling.js': [
            (r'(from "[^"]*three[^"]*")', r'\1\nimport * as three \1'),
            (r'const shadow = ', f'window.solidity = {{ ...window.solidity, seed: {seed}, three, scene, renderer, heights, houses, horizon, bare: ridgeHorizon(heights) }}\n  const shadow = '),
        ],
        'main.js': [(r'window\.render_game_to_text = ', 'window.solidity = { ...window.solidity, state: s }\n  window.render_game_to_text = ')],
    }
    if measuring:
        # Every house, with the ground it stands on in place of its top.
        changes['solidHouses.js'] = [(r'import solid from .*', 'const solid = new Proxy({}, { get: () => Number.MIN_VALUE })')]

    def answer(route):
        reply = route.fetch()
        text = reply.text()
        for old, new in changes[urlsplit(route.request.url).path.rsplit('/', 1)[1]]:
            text, count = re.subn(old, new, text, count=1)
            assert count, f'{route.request.url} no longer has: {old}'
        route.fulfill(response=reply, body=text)
    for name in changes:
        page.route(re.compile(rf'/src/{re.escape(name)}(\?|$)'), answer)


def main():
    options = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    options.add_argument('url')
    options.add_argument('--measure', action='store_true')
    options.add_argument('--channel')
    options.add_argument('--season', default='summer')
    options.add_argument('--seconds', type=int, default=45)
    options.add_argument('--pages', type=int, default=4)
    options.add_argument('--seed', type=int, default=0)
    args = options.parse_args()
    script = (root / 'tools/solidHouses.js').read_text(encoding='utf-8')
    results = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel=args.channel, headless=True, args=['--mute-audio'])
        pages, errors = [], []
        for n in range(args.pages):
            page = browser.new_context(viewport={'width': 320, 'height': 200}, reduced_motion='reduce').new_page()
            ignore_real_mouse(page)
            page.on('pageerror', lambda error: errors.append(str(error)))
            handing_over(page, args.measure, 1000003 * args.seed)
            page.goto(f'{args.url}?season={args.season}#walk=61.1244270,29.8806717,300,0,74', wait_until='commit')
            pages.append(page)
        for page in pages:
            page.wait_for_function('window.render_game_to_text && !document.getElementById("loading")', timeout=120000)
        for n, page in enumerate(pages):
            page.evaluate('() => {' + script + '}')
            half = max(1, args.pages // 2)
            page.evaluate('job => { survey(job).then(done => { window.surveyed = done }) }',
                          {'checking': not args.measure, 'part': n % half, 'parts': half, 'open': n >= half, 'time': 1000 * args.seconds})
        end = time.time() + 3 * args.seconds + 30
        for page in pages:
            page.wait_for_function('window.surveyed', timeout=1000 * max(1, end - time.time()))
            results.append(page.evaluate('surveyed'))
        browser.close()
    assert not errors, errors
    print(sum(r['eyes'] for r in results), 'places')
    if not args.measure:
        wrong = [w for r in results for w in r['wrong']]
        print(sum(r['points'] for r in results), 'points in sight,', sum(w['count'] for w in wrong), 'of them counted as hidden')
        for w in wrong[:20]:
            print('  from', [round(v, 2) for v in w['from']], 'at', [round(v, 2) for v in w['at']], 'behind', w['houses'])
        sys.exit(bool(wrong))
    found = {}
    for house in (h for r in results for h in r['houses']):
        best = found.setdefault(house['id'], [math.inf, 0])
        best[0] = min(best[0], house['solid'])
        best[1] += house['seen']
    known = json.loads(numbers.read_text(encoding='utf-8')) if numbers.exists() else {}
    for id, (solid, seen) in found.items():
        if seen < 300:
            continue  # too little to go by, so it keeps the number it has, if any
        height = math.floor(10 * (solid - margin)) / 10
        # A nought stays, so that a later run that misses the gap does not bring the house back.
        known[str(id)] = min(height, known.get(str(id), height)) if height >= lowest else 0
    numbers.write_text(json.dumps(known, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')
    print(sum(map(bool, known.values())), 'houses hide what is behind them')


main()
