"""Check that two builds draw the same town, pixel for pixel.

  python tools/compare_views.py ../before/dist dist

Opens the walks and views linked from the README and the street references in
both builds with the clock stopped and the same random numbers. Prints every
picture that differs and saves it to .cache/compare as before, after and the
difference made brighter. Even one build does not draw everything twice alike:
edges that share a depth can fall either way. So the first build is drawn twice
and only what differs from both counts. Look at everything listed here.
"""
import argparse
import ast
import base64
import hashlib
import io
import pickle
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageChops
from playwright.sync_api import TimeoutError, sync_playwright
from pointer import ignore_real_mouse
from profile_walk import serve

# Time stands still, so nothing sways or walks between two pictures. The
# pictures may depend on the order of random numbers, not on their values.
still = """(() => {
  let seed = 7
  Math.random = () => {
    seed = seed + 0x6D2B79F5 | 0
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
  performance.now = () => 1000
  Date.now = () => Date.UTC(2026, 5, 21, 9)
  const next = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = draw => next(() => draw(1000))
})()"""

take = """async mark => {
  if (location.hash !== mark) {
    location.hash = mark
    await new Promise(done => setTimeout(done, 30))
  }
  for (let i = 0; i < 3; i++) advanceTime(1)
  await new Promise(done => setTimeout(done, 30))
  advanceTime(1)
  return document.getElementById('world').toDataURL('image/png').slice(22)
}"""

# Every link in the summer, a part of them in other conditions.
conditions = {
    'summer': ('?season=summer', 1),
    'winter': ('?season=winter&sky=overcast', 4),
    'night': ('?season=autumn&time=night', 4),
    'rain': ('?season=spring&sky=rain&time=evening', 7),
    'phone': ('?season=summer', 5),
}


def places():
    text = Path('README.md').read_text(encoding='utf-8')
    found = dict.fromkeys(re.findall(r'#(?:walk|view|route)=[\w.,-]+', text))
    streets = Path('tools/check_streets.py').read_text(encoding='utf-8')
    for node in ast.parse(streets).body:
        if isinstance(node, ast.Assign) and node.targets[0].id == 'views':
            for _, lat, lon, heading, tilt in ast.literal_eval(node.value):
                found[f'#walk={lat:.7f},{lon:.7f},{heading},{tilt}'] = None
            break
    return [mark.rstrip('.,') for mark in found]


def pictures(base, name, marks, channel):
    query, _ = conditions[name]
    phone = name == 'phone'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, channel=channel, args=['--mute-audio'])
        try:
            context = browser.new_context(
                viewport={'width': 390, 'height': 844} if phone else {'width': 1120, 'height': 700},
                is_mobile=phone, has_touch=phone, reduced_motion='reduce')
            page = context.new_page()
            errors = []
            ignore_real_mouse(page)
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.add_init_script(still)
            page.goto(base + query + marks[0], wait_until='commit')
            try:
                page.wait_for_function('window.render_game_to_text && !document.getElementById("loading")', timeout=90000)
            except TimeoutError as late:
                text = page.evaluate('document.getElementById("loading")?.textContent')
                raise RuntimeError(f'{base} {name}: still at "{text}", errors {errors}') from late
            page.wait_for_timeout(1500)
            shots = [base64.b64decode(page.evaluate(take, mark)) for mark in marks]
            assert not errors, errors
            return shots
        finally:
            browser.close()


def compare(before, again, after, tolerance):
    """Count the pixels that look like neither picture of the first build."""
    old, twin, new = (Image.open(io.BytesIO(data)).convert('RGB') for data in (before, again, after))
    if old.size != new.size:
        return old.width * old.height, 255, old, new, old
    gaps = []
    for image in (old, twin):
        red, green, blue = ImageChops.difference(image, new).split()
        gaps.append(ImageChops.lighter(ImageChops.lighter(red, green), blue))
    gap = ImageChops.darker(*gaps)
    counts = gap.histogram()
    return sum(counts[tolerance + 1:]), max(i for i, n in enumerate(counts) if n), old, new, gap.point(lambda v: min(255, v * 8)).convert('RGB')


def remembered(build, base, name, marks, channel, turn=0):
    """Keep the pictures of a built folder, because one build is compared with many."""
    if build.startswith('http'):
        return pictures(base, name, marks, channel)
    files = sorted((str(file.relative_to(build)), file.stat().st_size) for file in Path(build).rglob('*') if file.is_file())
    key = hashlib.sha256(repr((files, name, marks, channel, still, take, turn)).encode()).hexdigest()[:20]
    kept = Path('.cache/compare/shots') / key
    if kept.exists():
        return pickle.loads(kept.read_bytes())
    shots = pictures(base, name, marks, channel)
    kept.parent.mkdir(parents=True, exist_ok=True)
    kept.write_bytes(pickle.dumps(shots))
    return shots


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('before')
    parser.add_argument('after')
    parser.add_argument('--channel', default='chrome')
    parser.add_argument('--only', action='append', choices=conditions)
    parser.add_argument('--every', type=int, default=1, help='Take every n-th place for a quicker look')
    parser.add_argument('--tolerance', type=int, default=2, help='Ignore smaller differences in a colour, out of 255')
    parser.add_argument('--least', type=int, default=30, help='Only count pictures with fewer different pixels, without listing them')
    args = parser.parse_args()
    out = Path('.cache/compare')
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob('*.png'):
        old.unlink()
    began, marks = time.time(), places()
    jobs = []
    for name, (_, step) in conditions.items():
        if args.only and name not in args.only:
            continue
        some = marks[::step * args.every]
        share = max(1, round(len(some) / 75))
        jobs += [(name, some[i::share]) for i in range(share)]
    names = (args.before, args.after)
    bases = [name if name.startswith('http') else serve(name) for name in names]
    # Pictures do not depend on speed, so several pages may share the computer.
    with ThreadPoolExecutor(5) as pool:
        tasks = [[pool.submit(remembered, names[i], bases[i], *job, args.channel, turn) for i, turn in ((0, 0), (0, 1), (1, 0))] for job in jobs]
        results = {name: [0, [], 0] for name, _ in jobs}
        for (name, some), both in zip(jobs, tasks):
            for mark, before, again, after in zip(some, *(task.result() for task in both)):
                results[name][0] += 1
                if after in (before, again):
                    continue
                count, most, *images = compare(before, again, after, args.tolerance)
                if count < args.least:
                    results[name][2] += count > 0
                    continue
                sheet = Image.new('RGB', (images[0].width * 3, images[0].height))
                for i, image in enumerate(images):
                    sheet.paste(image, (i * images[0].width, 0))
                file = f'{name}-{marks.index(mark):03}.png'
                sheet.save(out / file)
                results[name][1].append((count, most, file, mark))
    for name, (total, worst, slight) in results.items():
        print(f'{name}: {total - len(worst)} of {total} pictures are the same' + (f', {slight} of them but for a few pixels' if slight else ''))
        for count, most, file, mark in sorted(worst, reverse=True)[:15]:
            print(f'  {file}  {count} pixels, up to {most} of 255  {mark}')
    print(f'{time.time() - began:.0f} s')
    sys.exit(any(worst for _, worst, _ in results.values()))
