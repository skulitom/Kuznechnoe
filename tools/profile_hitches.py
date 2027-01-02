"""Measure actual gameplay frame intervals and optionally compare to a saved run."""
import argparse
import json
import math
import statistics
import sys
from pathlib import Path

from playwright.sync_api import Error, sync_playwright

from pointer import ignore_real_mouse
from profile_walk import serve, views


default_cases = ('turn', 'sprint', 'shop', 'night')
stair_cases = ('stairs', 'stairs-inventory')
looking = ('turn', 'spins', 'power', 'weave', 'market', 'road-turn') + stair_cases
summer_outfit_cases = ('tuesday-summer-actions', 'tuesday-night-actions')
tuesday_snacks = ('tuesday-actions',) + summer_outfit_cases
snacks = ('actions', 'puffer-actions') + tuesday_snacks
returns = ('resume', 'pause-resume', 'resize-resume')
panel_keys = ('inventory-keys', 'stairs-inventory')
bags = ('inventory',) + panel_keys
stair_legs = [f'{trip}-{leg}' for trip in ('first', 'repeat') for leg in ('up', 'in', 'out')]
condition_cases = ('actions', 'puffer-actions', 'bottles', 'stairs', 'road-turn', 'arrivals', 'monuments') + returns + bags
summer_night = ('summer', 'overcast', 'night')
porch = '61.12222657,29.88245054,111.801,15.255,65'  # the missing-cat poster at the front door
street = '61.120568,29.881136,238,4,56'  # southwest walk after Settings
night_view = '61.12220847,29.88232697,206.7,4,72'
entrance = '61.12283027,29.88452301,311.6177,1.2,68'  # Pyaterochka
upstairs = '61.12212793,29.88260168,211.8,12,73,25'  # Nyusha’s room
starts = {
    **dict.fromkeys(snacks, porch),
    **dict.fromkeys(stair_cases, porch),
    'road-turn': '61.12193835,29.88254407,308.254,6,56',  # street southeast of the flat
    'arrivals': street,
    'monuments': street,
    **dict.fromkeys(returns, street),
    'inventory': street,
    'inventory-keys': street,
    'bottles': entrance.rsplit(',', 2)[0] + ',66,68',  # pavement outside the supermarket
    'swim': '61.13662290,29.84476526,180,9,67',  # Okunovka Beach
    'quarry': '61.12962299,29.83262015,295,8,72',  # upper rim
    'bridge': '61.12395962,29.86519540,239.7,4,72',  # marsh footbridge
    'stadium': '61.12681693,29.87570087,41,4,72',  # school stadium
    'church': '61.11887185,29.88939321,272,4,72',  # across town from the church ridge
    'power': '61.12407869,29.86998330,270.3903,4,72',  # west along the garage road
    'station': '61.11328590,29.87463406,144.7967,4,72',  # railPoint(20, 0)
    'storefront': '61.12280941,29.88457157,311.6177,4,72',
    'flat': '61.12220847,29.88232697,111.8,4,72',
    'spins': views['town'],
    # Start with the ordinary look sensitivity even on a portrait screen.
    'weave': views['pine'].rsplit(',', 1)[0] + ',74',
    'market': entrance.rsplit(',', 1)[0] + ',74',
    'turn': views['town'],
    'sprint': views['pine'],
    'shop': views['town'],
    'storm-shop': entrance,
    'night': night_view,
    'seasons': night_view,
}
season_changes = {
    'storm': ('Summer', 'thunderstorm', 'evening', 'none'),
    'freeze': ('Winter', 'snow', 'night', 'new-year'),
    'mist': ('Spring', 'mist', 'morning', 'none'),
    'rain': ('Summer', 'rain', 'evening', 'none'),
    'leaves': ('Autumn', 'overcast', 'daytime', 'none'),
    'repeat': ('Winter', 'snow', 'night', 'new-year'),
    'thaw': ('Summer', 'clear', 'daytime', 'none'),
}
arrivals = {name: starts[name] for name in ('station', 'storefront', 'power', 'church', 'swim', 'quarry')}
arrivals.update(upstairs=upstairs, porch=porch, street=street)
# Each group ends close to the model. Coming back tests the same
# sequence after the distant faces have had time to reach the renderer.
circuits = {
    'arrivals': arrivals,
    'monuments': {
        'square-west': '61.12380499,29.88675264,88.3404,0,66',
        'square-east': '61.12377448,29.88862683,274.0522,0,66',
        'square-path': '61.12362999,29.88784561,314.0559,0,66',
        'square-south': '61.12336435,29.88661718,41.8285,0,66',
        'square-north': '61.12432011,29.88807571,210.8844,0,66',
        'square-steps': '61.12381477,29.88726981,90.0000,-4,66',
        'club-road': '61.12397281,29.87960104,47.7423,0,66',
        'club-turn': '61.12410563,29.88055112,355.6435,0,66',
        'club-square': '61.12431383,29.88050919,0.0000,-6,66',
        'ruins-road': '61.12178861,29.88157042,221.9086,6,66',
        'ruins-close': '61.12109477,29.88078066,277.8712,3,66',
    },
}
screens = {'desktop': (1280, 720), 'mobile': (390, 844)}
frame_probe = Path(__file__).with_name('frameProbe.js').read_text(encoding='utf-8')
probe = Path(__file__).with_name('hitchProbe.js').read_text(encoding='utf-8')


def desktop_size(value):
    width, _, height = value.lower().partition('x')
    if not (width.isdecimal() and height.isdecimal() and int(width) > 0 and int(height) > 0):
        raise argparse.ArgumentTypeError('Use positive dimensions, for example 1920x1080')
    return int(width), int(height)


def walk_conditions(scenario, conditions):
    if scenario == 'tuesday-night-actions':
        return summer_night
    if scenario in condition_cases:
        return conditions or (('winter', 'snow', 'night') if scenario == 'puffer-actions' else summer_night)
    return 'summer', 'clear', 'morning' if scenario in tuesday_snacks else 'daytime'


def snack_bag(scenario):
    # An older save without clothing fields starts in a jacket and gloves.
    # Keep that comparison and exercise the bare summer hands separately.
    bag = {'food': {'stakan': 4, 'lakomka': 4}, 'slots': {'stakan': '1', 'lakomka': '2'}}
    if scenario in summer_outfit_cases:
        bag.update(homeKit='summer', hat=None, bareHands=True, outfit={'top': 'summerTee'}, shoes='trainers')
    elif scenario == 'puffer-actions':
        bag.update(wardrobe=['puffer'], outfit={'top': 'puffer'})
    return bag


def save_recording(page, path):
    # Stop before identifying the renderer. Even that query can wait
    # several seconds for the driver and show up as a spurious freeze.
    page.evaluate("""async () => {
      if (document.pointerLockElement) {
        document.exitPointerLock()
        for (let i = 0; i < 30 && document.pointerLockElement; i++) await new Promise(requestAnimationFrame)
        if (document.pointerLockElement) throw Error('Could not release the mouse')
      }
      const el = id => document.getElementById(id)
      if (el('settingsMenu').hidden) el('settings').click()
      el('tuning').click()
      el('tab-display').click()
      if (el('recordFreezes').getAttribute('aria-checked') !== 'true') throw Error('Recorder stopped')
      el('recordFreezes').click()
    }""")
    with page.expect_download() as download:
        page.locator('#saveFreezes').click()
    report = json.loads(download.value.path().read_text(encoding='utf-8'))
    require(isinstance(report, dict) and report.get('version') == 1 and isinstance(report.get('events'), list)
            and report.get('total', -1) >= len(report['events'])
            and all(isinstance(event, dict) and math.isfinite(event['durationMs']) and event['durationMs'] >= 0
                    for event in report['events']),
            'Invalid freeze report')
    # Keep the whole export, but do not grade the time spent changing settings.
    # A software draw can finish after several short animation callbacks.
    playing = [event for event in report['events'] if not event.get('settingsOpen')]
    longest = max(playing, key=lambda event: event['durationMs'], default=None)
    summary = {'file': path.name, 'retained': len(report['events']), 'total': report['total']}
    if longest:
        summary.update(maxRecordedMs=longest['durationMs'], kind=longest['kind'], frame=longest['frame'])
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('x', encoding='utf-8') as file:
        json.dump(report, file, indent=2)
    print(f"  Saved {len(report['events'])} freeze events to {path}", file=sys.stderr)
    return summary


def visit(browser, base, scenario, device, cpu, timeout, diagnostics=False, require_gpu=False, viewport=None,
          *, recording=None, conditions=None, browser_input=False, hide_parallel_compile=False):
    mobile = device == 'mobile'
    width, height = viewport or screens[device]
    page = browser.new_page(viewport={'width': width, 'height': height},
                            is_mobile=mobile, has_touch=mobile, reduced_motion='no-preference')
    try:
        ignore_real_mouse(page)
        if hide_parallel_compile:
            # Simulate a browser without completion notifications. Keep the driver's
            # scheduling and the normal game build. This page is fresh for every run.
            page.add_init_script("""{
              const proto = WebGL2RenderingContext.prototype
              const get = proto.getExtension, list = proto.getSupportedExtensions
              const hidden = 'KHR_parallel_shader_compile'
              proto.getExtension = function(name) {
                if (name !== hidden) return get.call(this, name)
                window.walkAskedForParallel = true
                return null
              }
              proto.getSupportedExtensions = function() {
                return list.call(this)?.filter(name => name !== hidden) ?? null
              }
            }""")
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.set_default_timeout(timeout * 1000)
        cdp = page.context.new_cdp_session(page)
        if mobile:
            cdp.send('Emulation.setCPUThrottlingRate', {'rate': cpu})
        # Time the switch from the removal of the loading screen, even if a busy
        # first frame delays the next Playwright command.
        page.add_init_script("""{
          const observer = new MutationObserver(() => {
            if (!window.render_game_to_text || document.getElementById('loading')) return
            observer.disconnect()
            window.walkReady = performance.now()
          })
          observer.observe(document, {childList: true, subtree: true})
        }""")
        season, sky, hour = walk_conditions(scenario, conditions)
        query = f'season={season}&sky={sky}&time={hour}'
        if scenario in tuesday_snacks:
            query = 'game=tuesday'
        if scenario == 'tuesday-night-actions':
            # Story weather and time come from the save, not URL parameters.
            # Tick 2250 of the 2700-tick day is 21:00, the start of night.
            page.add_init_script("""if (self === top && location.protocol.startsWith('http')) {
              localStorage.setItem('kuznechnoe.tuesday.v2.watch.v1', '1 2250')
              localStorage.setItem('kuznechnoe.tuesday.v2.weather', 'overcast')
            }""")
        if scenario in bags:
            page.add_init_script("""if (self === top && location.protocol.startsWith('http')) {
              localStorage.setItem('kuznechnoe.pocket.v1', JSON.stringify({
                rockets:2, sparklers:3, food:{stakan:4, lakomka:4, alenka:2, pogoda:1, kopeek:4, lasunka:4},
                slots:{stakan:'1', lakomka:'2', alenka:'3', pogoda:'4', rockets:'5', sparklers:'6'}
              }))
            }""")
        if scenario == 'bottles':
            page.add_init_script("""if (self === top && location.protocol.startsWith('http')) {
              localStorage.setItem('kuznechnoe.pocket.v1', JSON.stringify({
                food:{pepsi:4, 'rest-pepsi':1}, slots:{pepsi:'1', rests:'2'}
              }))
            }""")
        if scenario in snacks:
            # A fresh browser context for each visit. Both packs must be
            # unopened on every run, including repeats of the benchmark.
            page.add_init_script("""if (self === top && location.protocol.startsWith('http')) {
              const story = new URLSearchParams(location.search).get('game') === 'tuesday'
              const pocket = 'kuznechnoe.' + (story ? 'tuesday.v2.' : '') + 'pocket.v1'
              localStorage.setItem(pocket, JSON.stringify(%s))
            }""" % json.dumps(snack_bag(scenario)))
        page.goto(base + '?' + query + '&lang=en#walk=' + starts[scenario], wait_until='commit')
        page.wait_for_function('window.walkReady !== undefined')
        finger = None
        if scenario in looking + snacks + ('bottles',) or (scenario in returns and not mobile):
            if mobile:
                page.evaluate("""() => document.querySelector('#world').addEventListener('pointerdown',
                  e => window.finger = {id:e.pointerId, x:e.clientX, y:e.clientY}, {once:true})""")
                cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': 195, 'y': 360}]})
                finger = page.wait_for_function('window.finger').json_value()
            else:
                # On a short screen the poster's E button can cover the
                # centre. Clicking it would take the strip before the test
                # and leave us waiting for the canvas to capture the mouse.
                point = page.evaluate("""() => {
                  const world = document.querySelector('#world')
                  for (const [u, v] of [[2,2], [2,1], [2,3], [1,2], [3,2]]) {
                    const x = innerWidth * u / 4, y = innerHeight * v / 4
                    if (world && document.elementFromPoint(x, y) === world) return [x, y]
                  }
                }""")
                require(point, 'Could not find an uncovered point in the walk view')
                page.mouse.click(*point)
                page.wait_for_function("document.pointerLockElement === document.querySelector('#world')")
        if diagnostics:
            page.evaluate("""() => { window.walkProfiler = (""" + frame_probe +
                          """)(document.querySelector('#world').getContext('webgl2')) }""")
        page.evaluate("""args => { (""" + probe + """)(args).then(
          result => window.measurement = result, error => window.measurement = {error:String(error)}) }""",
                      {'scenario': scenario, 'finger': finger, 'entrance': entrance,
                       'courtyard': starts['flat'], 'upstairs': upstairs,
                       'seasons': season_changes if scenario == 'seasons' else None,
                       'arrivals': circuits.get(scenario), 'browserInput': browser_input})
        if browser_input or scenario in panel_keys:
            # Browser Event Timing omits dispatchEvent. Let the page start
            # measuring each phase before sending its key or click to Chromium.
            if scenario in returns:
                button = page.wait_for_function("window.resumePoint || (window.measurement && 'done')",
                                                polling=10).json_value()
                if button != 'done':
                    page.mouse.click(*button)
                    # Direct Settings can leave the mouse free. Give the
                    # street the same click as at the start of the visit.
                    if page.wait_for_function("window.captureNeeded || ((window.measurement || window.inputCue) && 'done')",
                                              polling=10).json_value() is True:
                        page.mouse.click(*point)
                sequence = 'wsws'
            else:
                sequence = ('e', '1', 'click', 'click', '1', '2', 'click', 'click', '2') if browser_input else 'iiiizz'
            for number, key in enumerate(sequence, 1):
                cue = page.wait_for_function("n => window.measurement ? 'done' : window.inputCue === n",
                                             arg=number, polling=10)
                if cue.json_value() == 'done':
                    break
                if key == 'click':
                    page.mouse.down()
                    page.mouse.up()
                elif scenario in returns:
                    page.keyboard.down(key)
                    try:
                        page.wait_for_function("n => window.measurement || window.releaseCue === n",
                                               arg=number, polling=10)
                    finally:
                        page.keyboard.up(key)
                else:
                    page.keyboard.press(key)
        result = page.wait_for_function('window.measurement', polling=250).json_value()
        if errors or 'error' in result:
            raise ValueError(errors or result['error'])
        if recording:
            result['recording'] = save_recording(page, recording)
            if errors:
                raise ValueError(errors)
        # A query can wait for queued graphics work. Keep it out of the measured frames.
        result['renderer'] = page.evaluate('''requireGPU => {
          const gl = document.querySelector('#world').getContext('webgl2')
          if (!gl || gl.isContextLost()) throw Error('Lost WebGL context')
          const debug = gl.getExtension('WEBGL_debug_renderer_info')
          if (!debug && requireGPU) return null
          return gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
        }''', require_gpu)
        if hide_parallel_compile:
            require(page.evaluate('window.walkAskedForParallel === true'),
                    'The renderer did not check for KHR_parallel_shader_compile')
        if require_gpu:
            check_gpu(result['renderer'])
        return result
    finally:
        page.close()


def require(condition, message):
    if not condition:
        raise ValueError(message)


def check_gpu(renderer):
    software = ('llvmpipe', 'softpipe', 'swiftshader', 'software rasterizer', 'microsoft basic render', 'lavapipe')
    require(renderer and not any(s in renderer.lower() for s in software),
            f'Hardware renderer required, got {renderer or "unknown renderer"}')


def breakdown(row):
    frames, gaps = row['frames'], row['gaps']
    require(len(frames) == len(gaps), 'Incomplete frame diagnostics')
    # A driver can take seconds on a different draw from the callback
    # with the largest gap. Use the same queries, read after the route.
    gpu = {i: f['gpu'] for i, f in enumerate(frames) if f['gpu'] is not None}
    require(all(math.isfinite(t) and t >= 0 for t in gpu.values()), 'Invalid GPU timer sample')
    peak = max(gpu, key=gpu.get, default=None)
    draws = {i: f['drawMs'] for i, f in enumerate(frames) if f.get('drawMs') is not None}
    shadows = [f['shadows'] for f in frames if 'shadows' in f]
    reflections = [f['reflection'] for f in frames if 'reflection' in f]
    waits = {i: f['uniformWaitMs'] for i, f in enumerate(frames) if f.get('uniformReads')}
    slow = max(waits, key=waits.get, default=None)
    reads = {i: f['readbackWaitMs'] for i, f in enumerate(frames) if f.get('readbacks')}
    read = max(reads, key=reads.get, default=None)
    worst = max(range(len(gaps)), key=gaps.__getitem__)
    parts = ('update', 'prepare', 'render', 'finish')
    frame = frames[worst]
    return {'index': worst, 'gap': gaps[worst], **frame,
            'outside': max(0, gaps[worst] - sum(frame[p] for p in parts)),
            'phaseShadows': sum(shadows) if shadows else None,
            'phaseReflections': sum(r is not None for r in reflections) if reflections else None,
            'phaseUniformReads': sum(f.get('uniformReads', 0) for f in frames),
            'uniformIndex': slow, 'maxUniformWaitMs': waits.get(slow),
            'phaseReadbacks': sum(f.get('readbacks', 0) for f in frames),
            'readbackIndex': read, 'maxReadbackWaitMs': reads.get(read),
            'drawIndex': max(draws, key=draws.get, default=None),
            'gpuSamples': len(gpu), 'gpuIndex': peak, 'maxGpuMs': gpu.get(peak)}


def at_frame(row, index):
    # The camera may already have turned by the time the result arrives.
    label = f'at frame index {index}'
    frame = row['frames'][index]
    pose = frame.get('pose')
    if pose:
        label += f" (x {pose['x']}, z {pose['z']}, heading {pose['heading']}°)"
    passes = []
    if frame.get('shadows'):
        passes.append('shadow refresh')
    if frame.get('reflection'):
        passes.append('water reflection')
    if passes:
        label += ' with ' + ' and '.join(passes)
    return label


def motion_gap(row):
    # Updates can continue while the renderer waits for an earlier draw.
    # Count through the next submission or the end of continuous input.
    elapsed = longest = 0
    for gap, frame in zip(row['gaps'], row['frames']):
        if not frame.get('motionInput'):
            elapsed = 0
            continue
        elapsed += gap
        longest = max(longest, elapsed)
        if frame['calls']:
            elapsed = 0
    return round(longest, 3) if longest else None


def draw_times(row):
    # Software frames reuse the game's completion fence. A standard GPU
    # or an older build may expose only timer queries or no timing at all.
    frames = row['frames']
    times = [frame['drawMs'] for frame in frames if 'drawMs' in frame]
    if times:
        require(all('drawMs' in frame for frame in frames if frame['calls'])
                and all(t is not None and math.isfinite(t) and t >= 0 for t in times),
                'Incomplete draw completion timings')
    return times


def metrics(gaps):
    # Nearest-rank percentiles. Round off sub-microsecond subtraction noise
    # before counting strict thresholds such as 50.00000000001 ms.
    ordered = sorted(round(gap, 3) for gap in gaps)
    require(ordered and all(math.isfinite(x) and x > 0 for x in ordered), 'Invalid frame interval')
    return {
        'median': statistics.median(ordered),
        'p95': ordered[math.ceil(len(ordered) * .95) - 1],
        'p99': ordered[math.ceil(len(ordered) * .99) - 1],
        'max': ordered[-1],
        'over33': sum(x > 33.34 for x in ordered),
        'over50': sum(x > 50 for x in ordered),
    }


def distance(a, b):
    return math.hypot(a['x'] - b['x'], a['z'] - b['z'])


def check_redraw(row, first, submit, redraw, name, offset=0):
    # A slow draw may finish after the next input. Only submission must
    # fall inside the interval that contains the requested picture.
    require(first is not None and sum(row['gaps'][:first]) - 1 <= offset + submit <= sum(row['gaps'][:first + 1]) + 1
            and 0 <= submit <= redraw and math.isfinite(redraw) and redraw > 0,
            f'Invalid {name} redraw timing')


def check_first_step(start, opening):
    # Older builds did not supply camera positions to the profiler.
    frames = opening.get('frames', [])
    if any(f.get('pose') for f in frames) or 'firstStepMs' in opening:
        step = next((i for i, f in enumerate(frames)
                     if f['calls'] and f.get('pose') and distance(start, f['pose']) > .02
                     and ('browserEvent' not in opening or f['pose'].get('afterPress'))), None)
        check_redraw(opening, step, opening.get('stepSubmitMs', -1), opening.get('firstStepMs', -1), 'first step')


def check_view(state, link):
    lat, lon, heading, *_ = map(float, link.split(','))
    target = {'x': (lon - 29.86) * 53890, 'z': (61.123 - lat) * 111430}
    require(distance(state, target) < 2 and abs(state['heading'] - heading) < 1, f'Wrong walk location: {state}')


def check_press(name, row):
    press = row.get('browserEvent', {})
    kind = 'pointerdown' if name.startswith(('open-', 'bite-')) else 'keydown'
    require(press.get('type') == kind, f'Missed browser input for {name}')
    # A frame sent during the round trip to Playwright cannot show this action.
    first = next((i for i, f in enumerate(row['frames']) if f['calls'] and f.get('pose', {}).get('afterPress')), None)
    lead = press['leadMs']
    check_redraw(row, first, press['submitMs'], press['responseMs'], name, lead)
    require(-1 <= lead and abs(lead + press['submitMs'] - row['submitMs']) < .001
            and abs(lead + press['responseMs'] - row['redrawMs']) < .001, f'Invalid {name} input timing')
    if name.startswith('hold-'):
        hand = next((i for i, f in enumerate(row['frames']) if f['calls'] and f.get('pose', {}).get('afterPress')
                     and f['pose'].get('hand')), None)
        check_redraw(row, hand, press.get('handSubmitMs', -1), press.get('handDrawMs', -1), name + ' hand', lead)
        require(press['handSubmitMs'] >= press['submitMs'], f'Early hand draw for {name}')
    if 'longestMs' in press:
        duration = press['longestMs']
        require(math.isfinite(duration) and duration >= 0, f'Invalid {name} event duration')


def check_inventory(start, rows, keys):
    expected = {'first': 'inventory', 'repeat': 'inventory', 'phone': 'home'}
    require(list(rows) == [phase for name in expected for phase in (name, name + '-close')],
            'Incomplete inventory visit or wrong order')
    require(start['page'] is None, 'Expected to start with the bag closed')
    for name, page in expected.items():
        opened, closed = rows[name]['end'], rows[name + '-close']['end']
        require(opened['page'] == page and closed['page'] is None, f'Missed {name} toggle')
        require(max(distance(start, point) for point in (opened, closed)) < .5, 'Moved while checking the bag')
        if keys:
            for row in (rows[name], rows[name + '-close']):
                require(row.get('shortcut') == ('i' if page == 'inventory' else 'z'), f'Missed {name} key')
                if 'keyEventMs' in row:
                    duration = row['keyEventMs']
                    require(math.isfinite(duration) and duration >= 0, f'Invalid {name} input timing')
        if page == 'inventory':
            require(opened['packed'] >= 6, 'Expected a populated inventory')


def validate(scenario, data, conditions=None, browser_input=False):
    start, rows = data['start'], data['results']
    season, sky, hour = walk_conditions(scenario, conditions)
    require(start['mode'] == 'walk' and start['timeOfDay'] == hour, f'Expected {hour} walk: {start}')
    check_view(start, starts[scenario])
    if scenario in condition_cases or scenario in tuesday_snacks:
        for point in [start, *(row['end'] for row in rows.values())]:
            require(point['season'] == season.title() and point['weather'] == sky and point['timeOfDay'] == hour,
                    f'Changed test conditions: {point}')
            if scenario == 'tuesday-night-actions':
                require(point.get('storyDay') == 1, f'Expected first Tuesday night: {point}')
            if scenario in summer_outfit_cases:
                require(point.get('bareHands') and point.get('top') == 'summerTee', f'Expected summer outfit: {point}')
            if scenario == 'puffer-actions':
                require(point.get('bareHands') is False and point.get('top') == 'puffer', f'Expected puffer: {point}')
    for name, row in rows.items():
        require(row['end']['mode'] == 'walk' and len(row['gaps']) >= 10, f'Incomplete {name} sample')
        if browser_input:
            check_press(name, row)
        elif 'frames' in row and (
            scenario in ('swim', 'quarry', 'stadium', 'church', 'night', 'seasons', 'storm-shop', 'road-turn') + snacks + returns
            or scenario in stair_cases and name in stair_legs
        ):
            first = next((i for i, frame in enumerate(row['frames']) if frame['calls']), None)
            check_redraw(row, first, row.get('submitMs', -1), row.get('redrawMs', -1), name)
    if scenario == 'turn':
        for name in ('first', 'repeat'):
            row = rows[name]
            require(len(row['headings']) == 3 and len(row['gaps']) == 60, f'Incomplete {name} sweep')
            # A stationary view would also finish a full revolution facing
            # the original direction. Check both halves independently.
            for angle, heading in zip((180, 360, 540, 540), [*row['headings'], row['end']['heading']]):
                error = (heading - start['heading'] - angle + 180) % 360 - 180
                require(abs(error) < 3, f'{name} turn missed {angle} degrees: {heading}')
    elif scenario in ('spins', 'power'):
        row = rows['spins']
        if scenario == 'power':
            road = rows['road']
            stop = road['end']
            # Heat resistance changes the summer sprint from eight to
            # seven metres per second. Both routes pass the gate.
            along = start['x'] - stop['x']
            reached = any(abs(along - speed * 7.2) < 2 for speed in (7, 8))
            require(len(road['gaps']) >= 76 and reached and abs(stop['z'] + 120.59) < .5
                    and abs(stop['heading'] - start['heading']) < 1, f'Missed the substation road: {stop}')
            require(distance(row['start'], stop) < .2 and distance(row['end'], stop) < .2,
                    'Left the road during the turns')
            require(len(row['gaps']) == 72 and len(row['headings']) == 8, 'Incomplete substation spins')
            angles = [-90, -180, -270, -360, 90, 180, 270, 360, 0]
        else:
            require(len(row['gaps']) == 120 and len(row['headings']) == 20, 'Incomplete spins')
            angles = [90, 180, 270, 360] + [-90, -180, -270, -360, 90, 180, 270, 360] * 2 + [0]
        # Check every quarter so that a stationary view or a turn in the
        # wrong direction cannot pass by ending on the original heading.
        headings = [*row['headings'], row['end']['heading']]
        for angle, heading in zip(angles, headings):
            error = (heading - start['heading'] - angle + 180) % 360 - 180
            require(abs(error) < 3, f'Spins missed {angle} degrees: {heading}')
    elif scenario in ('weave', 'market'):
        row = rows[scenario]
        weave = scenario == 'weave'
        if weave:
            require(distance(start, row['end']) > 18, 'Weave covered too little ground')
        else:
            require(start['shop']['action'] == 'open' and start['shop']['door'] == 0
                    and not start['shop']['inside'], 'Market did not start at the closed door')
            require(row['end']['shop']['inside'] and distance(start, row['end']) > 5,
                    'Market turns did not finish inside')
        angle, repeats = (30, 4) if weave else (90, 1)
        targets = [angle, 0, -angle, 0] * repeats
        require(len(row['headings']) == len(targets) and len(row['gaps']) >= (60 if weave else 68),
                f'Incomplete {scenario} turns')
        for expected, actual in zip([*targets, 0], [*row['headings'], row['end']['heading']]):
            error = (actual - start['heading'] - expected + 180) % 360 - 180
            require(abs(error) < 3, f'{scenario} missed {expected} degrees: {actual}')
    elif scenario == 'sprint':
        metres = distance(start, rows['sprint']['end'])
        require(metres > 25, f'Sprint advanced only {metres:.1f} m')
    elif scenario == 'shop':
        require(list(rows) == ['arrival', 'entry'], 'Incomplete shop visit')
        outside, inside = rows['arrival']['end'], rows['entry']['end']
        check_view(outside, entrance)
        require(outside['shop']['action'] == 'open' and not outside['shop']['inside']
                and outside['shop']['door'] == 0, f'Expected closed shop door: {outside}')
        require(inside['shop']['door'] == 1 and inside['shop']['inside'] and distance(outside, inside) > 5,
                f'Did not walk through the shop door: {inside}')
        for name, row in rows.items():
            if 'frames' in row:
                # A final draw at the old location cannot satisfy arrival.
                first = next((i for i, frame in enumerate(row['frames']) if frame['calls'] and (
                    name == 'entry' or frame.get('pose') and distance(frame['pose'], outside) < 2)), None)
                check_redraw(row, first, row.get('submitMs', -1), row.get('redrawMs', -1), name)
    elif scenario == 'storm-shop':
        require(list(rows) == ['storm', 'entry', 'light-on', 'light-off', 'clear'], 'Incomplete storm shop visit')
        require(start['weather'] == 'clear' and not start['flashlight'] and start['shop']['action'] == 'open'
                and start['shop']['door'] == 0 and not start['shop']['inside'], 'Expected clear weather at the door')
        previous = start
        for name, row in rows.items():
            end = row['end']
            require(end['weather'] == ('clear' if name == 'clear' else 'thunderstorm')
                    and end['flashlight'] == (name == 'light-on'), f'{name} missed the requested lighting')
            require(end['shop']['inside'] == (name != 'storm'), f'{name} on wrong side of the door')
            if name == 'entry':
                require(distance(previous, end) > 5 and end['shop']['door'] == 1, 'Did not cross the threshold')
            else:
                require(distance(previous, end) < .5, f'{name} moved the player')
            if name in ('storm', 'clear'):
                require(0 <= row['submitMs'] <= row['redrawMs'] <= sum(row['gaps']) + 1
                        and row['redrawMs'] > 0, f'Invalid {name} redraw timing')
            previous = end
    elif scenario == 'swim':
        require(list(rows) == ['enter', 'dive', 'surface', 'ashore'], 'Incomplete swim route')
        enter, dive, surface, ashore = rows.values()
        shallows, deep = enter['shallows'], enter['end']
        require(not start['wading'] and not start['swimming'] and shallows['wading']
                and deep['swimming'] and distance(start, deep) > 9, 'Missed the beach or shallows')
        require(dive['end']['swimming'] and dive['end']['diving'] and dive['end']['eye'] < .2,
                'Did not dive below the surface')
        require(surface['end']['swimming'] and not surface['end']['diving'] and surface['end']['eye'] > .25,
                'Did not resurface')
        beach = ashore['end']
        require(not beach['wading'] and not beach['swimming'] and beach['eye'] > 1.5
                and beach['z'] < shallows['z'], 'Did not return to dry land')
    elif scenario in ('quarry', 'bridge', 'stadium', 'church'):
        gestures = ['watch', 'wave', 'watch-again', 'wave-again']
        phases = {'quarry': ['zoom', 'wide', 'zoom-again', 'wide-again'],
                  'bridge': ['first', 'repeat'], 'stadium': gestures, 'church': gestures}
        require(list(rows) == phases[scenario], f'Incomplete {scenario} actions')
        for name, row in rows.items():
            end = row['end']
            require(distance(start, end) < .5 and abs(end['heading'] - start['heading']) < 1,
                    f'{name} did not return to the same view')
            if scenario == 'quarry':
                zoom = name.startswith('zoom')
                require(not start['lens'] and end['lens'] == zoom and
                        (end['fov'] < start['fov'] / 2 if zoom else abs(end['fov'] - start['fov']) < .01),
                        f'{name} missed the binocular view change')
            elif scenario == 'bridge':
                require(row['opened']['mode'] == 'map', f'{name} did not open the map')
                if 'frames' in row:
                    close = row.get('closeAfterMs', -1)
                    require(0 < close < sum(row['gaps']), f'Invalid {name} map close')
                    elapsed, first = 0, None
                    for i, (gap, frame) in enumerate(zip(row['gaps'], row['frames'])):
                        elapsed += gap
                        if elapsed > close and frame['calls']:
                            first = i
                            break
                    check_redraw(row, first, row.get('submitMs', -1), row.get('redrawMs', -1), name, close)
            else:
                pose = 'wrist' if name.startswith('watch') else 'waving'
                require(row['pose'][pose] and not end['wrist'] and not end['waving'],
                        f'{name} did not complete the gesture')
    elif scenario == 'station':
        switches = [('storm', 'thunderstorm'), ('clear', 'clear'), ('storm-repeat', 'thunderstorm')]
        require(list(rows) == ['outbound', 'return', 'storm', 'clear', 'storm-repeat'], 'Incomplete station route')
        require(start['weather'] == 'clear', 'Expected clear weather at the station')
        # Follow the middle of the upper deck, about 15 m along the
        # platform and back. Keep a full step of slack for slow frames.
        angle = math.radians(start['heading'])
        turn = {'x': start['x'] + 15.2 * math.sin(angle), 'z': start['z'] - 15.2 * math.cos(angle)}
        for name, row in rows.items():
            for key in ('start', 'end'):
                point = row[key]
                far = (name, key) in (('outbound', 'end'), ('return', 'start'))
                require(point['mode'] == 'walk' and abs(point['elevation'] - 11.55) < .1
                        and abs(point['heading'] - start['heading']) < 1 and distance(point, turn if far else start) < 1,
                        f'{name} missed the upper platform at {key}: {point}')
            if name in ('outbound', 'return'):
                require(len(row['gaps']) >= 44 and row['start']['weather'] == row['end']['weather'] == 'clear',
                        f'Incomplete {name} platform walk')
        previous = 'clear'
        for name, weather in switches:
            row = rows[name]
            require(row['start']['weather'] == previous and row['end']['weather'] == weather
                    and distance(row['start'], row['end']) < .1, f'{name} weather did not switch in place')
            require(len(row['gaps']) >= 12 and 0 <= row['submitMs'] <= row['redrawMs'] <= sum(row['gaps']) + 1
                    and row['redrawMs'] > 0, f'Invalid {name} redraw timing')
            previous = weather
    elif scenario == 'storefront':
        # In town coordinates, clockwise from north. A 100 ms movement
        # step can carry the walker up to 38 cm past the requested turn.
        require(set(rows) == {'first', 'repeat'}, 'Expected two storefront passes')
        angle = math.radians(start['heading'])
        for name in ('first', 'repeat'):
            row = rows[name]
            origin, turn, end = row['start'], row['turnaround'], row['end']
            require(len(row['gaps']) >= 84, f'Incomplete {name} storefront pass')
            for point in (origin, turn, end):
                require(point['mode'] == 'walk' and not point['shop']['inside'] and point['shop']['door'] == 0
                        and abs(point['heading'] - start['heading']) < 1, f'{name} left the storefront view: {point}')
            dx, dz = turn['x'] - origin['x'], turn['z'] - origin['z']
            along = dx * math.cos(angle) + dz * math.sin(angle)
            depth = dx * math.sin(angle) - dz * math.cos(angle)
            require(14 < along < 16 and abs(depth) < .5, f'{name} missed the storefront turnaround: {turn}')
            require(distance(origin, start) < 1 and distance(end, start) < 1,
                    f'{name} did not return to the entrance: {end}')
    elif scenario == 'road-turn':
        trips = ('first', 'repeat')
        expected = [f'{trip}-{leg}' for trip in trips for leg in ('poster', 'road', 'turn')]
        require(list(rows) == expected, 'Incomplete courtyard walk or wrong leg order')
        check_first_step(start, rows['first-poster'])
        for trip in trips:
            poster, road, turn = (rows[f'{trip}-{leg}'] for leg in ('poster', 'road', 'turn'))
            require(min(len(poster['gaps']), len(road['gaps'])) >= 100, f'Incomplete {trip} walk')
            check_view(poster['end'], porch)
            back, turned = road['end'], turn['end']
            require(distance(back, start) < .6 and abs((back['heading'] - start['heading']) % 360 - 180) < 2,
                    f'Missed the {trip} return to the road: {back}')
            require(distance(turned, back) < .4 and abs((turned['heading'] - start['heading'] + 180) % 360 - 180) < 1,
                    f'Missed the {trip} turn in place: {turned}')
    elif scenario in stair_cases:
        require(list(rows)[:len(stair_legs)] == stair_legs, 'Incomplete stair route')
        if scenario == 'stairs-inventory':
            panels = {key: row for key, row in rows.items() if key not in stair_legs}
            check_inventory(rows['repeat-out']['end'], panels, keys=True)
        else:
            require(len(rows) == len(stair_legs), 'Unexpected phases after the stairs')
        require(not start['front'] and not start['door'], 'Expected two closed doors')
        check_first_step(start, rows['first-up'])
        for trip in ('first', 'repeat'):
            up, inside, yard = (rows[f'{trip}-{leg}']['end'] for leg in ('up', 'in', 'out'))
            require(up['front'] and up['step'] == 24 and not up['room'], f'Missed the top landing: {up}')
            require(inside['door'] and inside['room'] == 'hall' and
                    distance(inside, dict(x=1213.54, z=95.195)) < .6, f'Missed the study doorway: {inside}')
            require(not yard['step'] and not yard['room'] and distance(yard, dict(x=1204.94, z=86.38)) < .6,
                    f'Did not walk back outside: {yard}')
    elif scenario in circuits:
        visits = {f'{visit}-{name}': link for visit in ('first', 'repeat') for name, link in circuits[scenario].items()}
        require(list(rows) == list(visits), 'Incomplete arrivals or wrong visit order')
        previous = starts[scenario]
        for name, link in visits.items():
            row = rows[name]
            require(len(row['gaps']) >= 14, f'Incomplete {name} arrival')
            submit, redraw = row.get('submitMs'), row.get('redrawMs')
            require(submit is not None and redraw is not None and 0 <= submit <= redraw <= sum(row['gaps']) + 1
                    and redraw > 0, f'Invalid {name} redraw timing')
            check_view(row['start'], previous)
            check_view(row['end'], link)
            room = 'nyusha' if link == upstairs else None
            require(row['end']['room'] == room, f'Wrong room at {name}')
            previous = link
    elif scenario == 'flat':
        for visit in ('first', 'repeat'):
            inside, outside = rows[visit], rows[visit + '-return']
            require(len(inside['gaps']) == len(outside['gaps']) == 12, f'Incomplete {visit} flat visit')
            check_view(inside['end'], upstairs)
            check_view(outside['end'], starts['flat'])
            require(inside['end']['room'] == 'nyusha' and inside['end']['flashlight'],
                    f'{visit} missed the flat or flashlight')
            require(not outside['end']['room'] and not outside['end']['flashlight'],
                    f'{visit} did not return to the courtyard with the light off')
    elif scenario in returns:
        require(set(rows) == {'first', 'first-return', 'repeat', 'repeat-return'}, 'Incomplete walk after Settings')
        opening = rows['first']
        check_first_step(start, opening)
        if scenario == 'resize-resume':
            resize = opening.get('resize', {})
            require(0 < resize.get('reduced', 0) < min(resize.get('before', 0), resize.get('restored', 0))
                    and all(0 <= resize.get(k, -1) < math.inf for k in ('reduceMs', 'restoreMs')),
                    'Expected a lower 3D resolution in Settings and a higher one on the first walk')
        if browser_input:
            require(-1 <= opening.get('resumeLeadMs', -2) <= opening['browserEvent']['leadMs']
                    and 0 <= opening.get('controlMs', -1) <= opening['browserEvent']['leadMs'] - opening['resumeLeadMs'] + 1
                    and opening.get('stepSubmitMs', -1) >= opening['submitMs']
                    and opening.get('firstStepMs', -1) >= opening['redrawMs'], 'Invalid walk after Resume')
        pitch, fov = map(float, starts[scenario].split(',')[-2:])
        # A walk link sets the starting lens. The first steps ease back
        # to the normal lens for the viewport (mouseLook.widen).
        require(abs(start['fov'] - fov) < .1 and abs(start['pitch'] - pitch) < 1,
                f'Unexpected opening view before Settings: {start}')
        angle = math.radians(start['heading'])
        for visit in ('first', 'repeat'):
            turn, end = rows[visit]['end'], rows[visit + '-return']['end']
            dx, dz = turn['x'] - start['x'], turn['z'] - start['z']
            forward = dx * math.sin(angle) - dz * math.cos(angle)
            side = dx * math.cos(angle) + dz * math.sin(angle)
            require(6 < forward < 9 and abs(side) < .5 and distance(start, end) < 1.25,
                    f'Wrong {visit} route after Settings: {turn}, {end}')
            for point in (turn, end):
                require(abs(point['heading'] - start['heading']) < 1 and abs(point['pitch'] - pitch) < 1,
                        'Unexpected turn after Settings')
    elif scenario in bags:
        check_inventory(start, rows, scenario in panel_keys)
    elif scenario == 'bottles':
        expected = [f'{part}-{kind}' for kind in ('full', 'empty') for part in ('hold', 'aim', 'break')]
        require(list(rows) == expected and not start['thrown'] and not start['broken'], 'Expected two fresh bottles')
        broken = []
        for kind, item in (('full', 'pepsi'), ('empty', 'rest-pepsi')):
            for part in ('hold', 'aim', 'break'):
                name = f'{part}-{kind}'
                row = rows[name]
                end = row['end']
                if part == 'break':
                    broken.append(item)
                require(end['hand'] == (None if part == 'break' else item) and end['charging'] == (part == 'aim')
                        and (part != 'aim' or end['force'] >= .99), f'Missed {name}: {end}')
                require(end['thrown'] == len(broken) and end['broken'] == broken, f'Wrong impact at {name}: {end}')
                require(distance(start, end) < .5 and abs(end['pitch'] - 66) < 1, f'Wrong aim in {name}')
                if 'frames' in row:
                    first = next((i for i, frame in enumerate(row['frames']) if frame['calls'] and
                                  (part != 'break' or frame.get('pose', {}).get('broken') == item)), None)
                    check_redraw(row, first, row.get('submitMs', -1), row.get('redrawMs', -1), name)
    elif scenario in snacks:
        expected = {'poster'} | {f'{phase}-{food}' for phase in ('hold', 'open', 'bite', 'stow')
                                 for food in ('stakan', 'lakomka')}
        require(set(rows) == expected, 'Incomplete poster and food actions')
        require(not start['heard'] and not start['held'] and rows['poster']['pose']['tearing'] == 'Tishka',
                'Did not tear off a Tishka strip')
        for name, row in rows.items():
            end = row['end']
            require(distance(start, end) < .5 and end['heard'] and not end['tearing'] and not end['eating'],
                    f'Unfinished {name} at the poster: {end}')
            if name == 'poster':
                continue
            phase, food = name.split('-')
            held = None if phase == 'stow' else food
            left = {'hold': 4, 'open': 3, 'bite': 2, 'stow': 0}[phase]
            require(end['held'] == held and end['left'] == left, f'Missed {name}: {end}')
            if phase in ('open', 'bite'):
                require(row['pose']['eating'] and row['pose']['held'] == food, f'Missing {name} animation')
    elif scenario == 'seasons':
        require(list(rows) == list(season_changes), 'Incomplete sequence of seasons')

        def conditions_at(point):
            return tuple(point[key] for key in ('season', 'weather', 'timeOfDay', 'event'))

        previous = season_changes['thaw']
        require(conditions_at(start) == previous, f'Expected a clear summer day: {start}')
        for name, expected in season_changes.items():
            row = rows[name]
            require(conditions_at(row['start']) == previous and conditions_at(row['end']) == expected
                    and distance(start, row['end']) < .1, f'{name} did not switch in place')
            require(0 <= row['submitMs'] <= row['redrawMs'] <= sum(row['gaps']) + 1
                    and row['redrawMs'] > 0, f'Invalid {name} redraw timing')
            previous = expected
    elif scenario == 'night':
        require(rows['night']['inputAfterReadyMs'] >= 3000, 'Premature night switch')
        end = rows['night']['end']
        require(end['timeOfDay'] == 'night' and distance(start, end) < .5, f'Night did not start in place: {end}')


def compare(report, baseline, fields, tolerance):
    require(baseline['schema'] == report['schema'], 'Incompatible baseline format')
    checks = {}
    for name, sample in report['samples'].items():
        require(name in baseline['samples'], f'Baseline missing {name}')
        previous = baseline['samples'][name]
        require(previous['settings'].get('conditions') == sample['settings'].get('conditions'),
                f'{name} baseline uses different walk conditions')
        require(previous['settings'] == sample['settings'], f'{name} baseline uses different renderer, viewport or CPU settings')
        defaults = ['p95', 'p99', 'max']
        if 'redrawMs' in sample['median']:
            defaults.append('redrawMs')
        for field in ('firstStepMs', 'keyEventMs', 'pressDrawMs', 'pressEventMs', 'pressStepMs', 'resumeStepMs',
                      'reduceMs', 'restoreMs', 'handDrawMs', 'maxMotionGapMs', 'maxDrawMs', 'maxGpuMs'):
            if field in sample['median'] and field in previous['median']:
                defaults.append(field)
        for field in fields or defaults:
            require(field in previous['median'], f'Baseline missing {name}/{field}')
            value, before = sample['median'][field], previous['median'][field]
            require(math.isfinite(before) and before >= 0, f'Invalid baseline for {name}/{field}')
            limit = before * (1 + tolerance / 100)
            checks[f'{name}/{field}'] = {'baseline': before, 'actual': value, 'limit': limit,
                                         'regression': value > limit}
    return checks


gap_metrics = ('max', 'redrawMs', 'firstStepMs', 'keyEventMs', 'pressDrawMs', 'pressEventMs', 'pressStepMs', 'resumeStepMs', 'handDrawMs',
               'reduceMs', 'restoreMs', 'maxMotionGapMs', 'maxDrawMs', 'maxGpuMs', 'maxRecordedMs')


def gap_failures(report, limit):
    # One pause matters even if the median of several runs stays low.
    failures = [{'sample': name, 'run': i, field: row['metrics'][field]}
                for name, sample in report['samples'].items()
                for i, row in enumerate(sample['runs'], 1)
                for field in gap_metrics if row['metrics'].get(field, 0) >= limit]
    for item in report.get('recordings', []):
        if item.get('maxRecordedMs', 0) >= limit:
            failures.append({key: item[key] for key in ('sample', 'run', 'maxRecordedMs')})
    return failures


def shader_lookups(report):
    # A cached driver response can be fast on this machine but block
    # the same draw on another one. Check every visit, even a 0 ms read.
    found = []
    for name, sample in report['samples'].items():
        for i, row in enumerate(sample['runs'], 1):
            phase = row['slowest']
            if phase['phaseUniformReads']:
                found.append(dict(sample=name, run=i, count=phase['phaseUniformReads'],
                                  index=phase['uniformIndex'], ms=phase['maxUniformWaitMs']))
    return found


def measure(browser, base, args, freeze_reports=None, conditions=None, browser_input=False, hide_parallel_compile=False):
    samples = {}
    recordings = []
    for run in range(args.runs):
        for device in dict.fromkeys(args.device or screens):
            viewport = args.desktop_size if device == 'desktop' else screens[device]
            settings = {'viewport': list(viewport), 'cpu': args.mobile_cpu if device == 'mobile' else 1}
            # Keep default reports comparable with runs made before --conditions.
            if conditions and tuple(conditions) != summer_night:
                settings['conditions'] = dict(zip(('season', 'sky', 'time'), conditions))
            for scenario in dict.fromkeys(args.case or default_cases):
                label = f'{device}/{scenario}'
                recording = None
                if freeze_reports and scenario in returns:
                    recording = freeze_reports / f'{device}-{scenario}-{run + 1}.json'
                    require(not recording.exists(), f'Freeze report already exists at {recording}')
                    require(not args.output or recording.resolve() != args.output.resolve(),
                            'Write the benchmark and freeze report to different files')
                print(f'Run {run + 1}/{args.runs} {label}', file=sys.stderr, flush=True)
                data = visit(browser, base, scenario, device, settings['cpu'], args.timeout,
                             args.diagnostics, args.require_gpu, viewport, recording=recording,
                             conditions=conditions, browser_input=browser_input,
                             hide_parallel_compile=hide_parallel_compile)
                validate(scenario, data, conditions, browser_input)
                if recording:
                    recordings.append({'sample': label, 'run': run + 1, **data['recording']})
                current = {**settings, 'renderer': data['renderer']}
                if browser_input:
                    current['browserInput'] = True
                if hide_parallel_compile:
                    current['hideParallelCompile'] = True
                if args.diagnostics:
                    current['diagnostics'] = True
                for phase, row in data['results'].items():
                    name = label if phase == scenario else f'{label}/{phase}'
                    record = samples.setdefault(name, {'settings': current, 'runs': []})
                    require(record['settings'] == current, f'{name} renderer changed between runs')
                    timings = metrics(row['gaps'])
                    if 'resize' in row:
                        for field in ('reduceMs', 'restoreMs'):
                            timings[field] = row['resize'][field]
                        print(f"  Resolution slider down {timings['reduceMs']:.1f} ms, "
                              f"back up {timings['restoreMs']:.1f} ms", file=sys.stderr)
                    if 'priorDrawMs' in row:
                        print(f"  Earlier picture still pending for {row['priorDrawMs']:.1f} ms after input", file=sys.stderr)
                    if 'redrawMs' in row:
                        timings['redrawMs'] = row['redrawMs']
                        print(f"  First 3D frame submitted at {row['submitMs']:.1f} ms, "
                              f"completed by {row['redrawMs']:.1f} ms", file=sys.stderr)
                    if 'browserEvent' in row:
                        press = row['browserEvent']
                        timings['pressDrawMs'] = press['responseMs']
                        print(f"  Input to completed draw {press['responseMs']:.1f} ms", file=sys.stderr)
                        if 'resumeLeadMs' in row:
                            timings['controlMs'] = row['controlMs']
                            timings['pressStepMs'] = row['firstStepMs'] - press['leadMs']
                            timings['resumeStepMs'] = row['firstStepMs'] - row['resumeLeadMs']
                            delay = press['leadMs'] - row['resumeLeadMs'] - row['controlMs']
                            print(f"  Resume to controls {row['controlMs']:.1f} ms, "
                                  f"controls to W {delay:.1f} ms", file=sys.stderr)
                            print(f"  Resume to first step {timings['resumeStepMs']:.1f} ms, "
                                  f"W to first step {timings['pressStepMs']:.1f} ms", file=sys.stderr)
                        if 'handDrawMs' in press:
                            timings['handDrawMs'] = press['handDrawMs']
                            print(f"  Input to first hand draw {press['handDrawMs']:.1f} ms", file=sys.stderr)
                        if 'longestMs' in press:
                            timings['pressEventMs'] = press['longestMs']
                            print(f"  Longest browser event {press['longestMs']:.1f} ms", file=sys.stderr)
                    if 'shortcut' in row:
                        if 'keyEventMs' in row:
                            timings['keyEventMs'] = row['keyEventMs']
                            print(f"  Key to presentation {row['keyEventMs']:.1f} ms", file=sys.stderr)
                        else:
                            print('  No Event Timing entry for this key', file=sys.stderr)
                    if 'firstStepMs' in row:
                        timings['firstStepMs'] = row['firstStepMs']
                        print(f"  First step submitted at {row['stepSubmitMs']:.1f} ms, "
                              f"completed by {row['firstStepMs']:.1f} ms", file=sys.stderr)
                    if args.diagnostics:
                        times = draw_times(row)
                        worst = row['slowest'] = breakdown(row)
                        moving = motion_gap(row)
                        if moving is not None:
                            timings['maxMotionGapMs'] = moving
                            print(f"  Longest gap between draws during movement input {moving:.1f} ms", file=sys.stderr)
                        if times:
                            timings['maxDrawMs'] = max(times)
                            print(f"  {len(times)} completed software draws, slowest {max(times):.1f} ms "
                                  f"{at_frame(row, worst['drawIndex'])}", file=sys.stderr)
                        if worst['phaseUniformReads']:
                            print(f"  {worst['phaseUniformReads']} uniform lookups inside draws, slowest "
                                  f"{worst['maxUniformWaitMs']:.1f} ms {at_frame(row, worst['uniformIndex'])}", file=sys.stderr)
                        if worst['phaseReadbacks']:
                            print(f"  {worst['phaseReadbacks']} buffer readbacks, slowest "
                                  f"{worst['maxReadbackWaitMs']:.1f} ms {at_frame(row, worst['readbackIndex'])}", file=sys.stderr)
                        if worst['gpuSamples']:
                            timings['maxGpuMs'] = worst['maxGpuMs']
                            print(f"  Slowest measured GPU render {worst['maxGpuMs']:.1f} ms "
                                  f"{at_frame(row, worst['gpuIndex'])}", file=sys.stderr)
                        print("  Longest gap (ms) " + ' '.join(f"{part} {worst[part]:.1f}"
                              for part in ('update', 'prepare', 'render', 'finish', 'outside')) +
                              f"   GPU samples {worst['gpuSamples']}/{len(row['gaps'])}", file=sys.stderr)
                    record['runs'].append({**row, 'metrics': timings})
                    print(f"  {name}   p95 {timings['p95']:.1f}   p99 {timings['p99']:.1f}   "
                          f"max {timings['max']:.1f} ms   >33 ms {timings['over33']}   >50 ms {timings['over50']}",
                          file=sys.stderr)
    for sample in samples.values():
        runs = sample['runs']
        # A quiet phase can have no new software draws on one visit.
        common = set.intersection(*(set(r['metrics']) for r in runs))
        sample['median'] = {k: statistics.median(r['metrics'][k] for r in runs)
                            for k in runs[0]['metrics'] if k in common}
    report = {'schema': 1, 'browser': browser.version, 'build': args.build, 'samples': samples}
    if recordings:
        report['recordings'] = recordings
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('build', nargs='?', default='http://127.0.0.1:5177/', help='Build folder or URL')
    parser.add_argument('--case', choices=starts, action='append', help='Repeat to select cases. Defaults to turn, sprint, shop and night.')
    parser.add_argument('--conditions', nargs=3, metavar=('SEASON', 'SKY', 'TIME'),
                        help='Change the overcast summer night in ' + ', '.join(condition_cases))
    parser.add_argument('--device', choices=screens, action='append', help='By default both')
    parser.add_argument('--desktop-size', type=desktop_size, default=screens['desktop'], metavar='WIDTHxHEIGHT',
                        help='Desktop viewport in CSS pixels, default 1280x720')
    launch = parser.add_mutually_exclusive_group()
    launch.add_argument('--channel', help='Use chrome for the installed browser')
    launch.add_argument('--executable-path', help='Path to an installed Chromium executable')
    parser.add_argument('--mobile-cpu', type=float, default=4, help='Mobile CPU slowdown factor')
    capture = parser.add_mutually_exclusive_group()
    capture.add_argument('--diagnostics', action='store_true', help='Record frame details, software draw completions and selected action redraws')
    capture.add_argument('--freeze-reports', type=Path, metavar='DIR',
                         help='Save in-game JSON reports from Settings walks')
    parser.add_argument('--browser-input', action='store_true',
                        help='Send desktop poster, ice cream and Settings return inputs through the browser')
    parser.add_argument('--require-gpu', action='store_true', help='Reject known software or undisclosed renderers')
    parser.add_argument('--hide-parallel-compile', action='store_true',
                        help='Exercise the WebGL fallback by hiding KHR_parallel_shader_compile in the test page')
    parser.add_argument('--require-warm-shaders', action='store_true',
                        help='Fail on any first uniform lookup inside a measured render. Requires --diagnostics.')
    parser.add_argument('--runs', type=int, default=1)
    parser.add_argument('--timeout', type=int, default=180, help='Seconds per load or scenario')
    parser.add_argument('--output', type=Path, help='JSON report file, otherwise stdout')
    parser.add_argument('--baseline', type=Path, help='A previous JSON report')
    parser.add_argument('--tolerance', type=float, default=20, help='Allowed increase in percent')
    parser.add_argument('--gap-limit-ms', type=float, help='Require frame intervals, redraws, measured key events and GPU renders below this limit')
    parser.add_argument('--metric', action='append', choices=('median', 'p95', 'p99', 'max', 'over33', 'over50'),
                        help='Compare these fields, default p95, p99, max and measured redraws')
    args = parser.parse_args()
    if args.conditions:
        if not args.case or any(case not in condition_cases for case in args.case):
            parser.error('Use --conditions only with cases from ' + ', '.join(condition_cases))
        for value, choices in zip(args.conditions, ('spring summer autumn winter',
                                                   'clear overcast rain snow mist thunderstorm',
                                                   'morning daytime evening night')):
            if value not in choices.split():
                parser.error(f'Unknown condition {value!r}. Choose from {choices}')
    if args.browser_input:
        if not args.diagnostics or set(args.device or []) != {'desktop'}:
            parser.error('--browser-input needs --device desktop --diagnostics')
        if not args.case or any(case not in snacks + returns for case in args.case):
            parser.error('--browser-input needs --case ' + ', '.join(snacks + returns))
    if args.require_warm_shaders and not args.diagnostics:
        parser.error('--require-warm-shaders needs --diagnostics')
    if args.freeze_reports and not any(key in returns for key in args.case or ()):
        parser.error('--freeze-reports needs --case resume, pause-resume or resize-resume')
    if args.runs < 1 or args.timeout < 1 or not 1 <= args.mobile_cpu < math.inf or not 0 <= args.tolerance < math.inf:
        parser.error('Runs, timeout and CPU slowdown must be at least one. Tolerance must be non-negative.')
    if args.gap_limit_ms is not None and not 0 < args.gap_limit_ms < math.inf:
        parser.error('The gap limit must be positive and finite')
    if args.baseline and args.output and args.baseline.resolve() == args.output.resolve():
        parser.error('Write to a different file from the baseline.')
    try:
        baseline = json.loads(args.baseline.read_text()) if args.baseline else None
        base = args.build if args.build.startswith(('http://', 'https://')) else serve(args.build)
        with sync_playwright() as pw:
            with pw.chromium.launch(headless=True, channel=args.channel, executable_path=args.executable_path,
                                    args=['--mute-audio']) as browser:
                report = measure(browser, base, args, args.freeze_reports, args.conditions,
                                 args.browser_input, args.hide_parallel_compile)
        if args.baseline:
            report['comparison'] = compare(report, baseline, args.metric, args.tolerance)
        pauses = []
        if args.gap_limit_ms is not None:
            pauses = gap_failures(report, args.gap_limit_ms)
            report['gapLimit'] = {'ms': args.gap_limit_ms, 'failures': pauses}
        if args.require_warm_shaders:
            report['shaderLookups'] = shader_lookups(report)
        text = json.dumps(report, indent=2, allow_nan=False) + '\n'
        if args.output:
            args.output.write_text(text, encoding='utf-8')
        else:
            sys.stdout.write(text)
        failed = [name for name, item in report.get('comparison', {}).items() if item['regression']]
        if failed:
            print('Regressions:', ', '.join(failed), file=sys.stderr)
        for pause in pauses:
            field = next(key for key in gap_metrics if key in pause)
            print(f"{pause['sample']} run {pause['run']} reached the gap limit "
                  f"({field} {pause[field]} ms >= {args.gap_limit_ms} ms)", file=sys.stderr)
        for item in report.get('shaderLookups', []):
            print(f"{item['sample']} run {item['run']} made {item['count']} in-render uniform lookups "
                  f"(slowest {item['ms']:.1f} ms at index {item['index']})", file=sys.stderr)
        return int(bool(failed or pauses or report.get('shaderLookups')))
    except (Error, OSError, AssertionError, KeyError, ValueError, TypeError) as error:
        print(f'No valid benchmark: {error}', file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(main())
