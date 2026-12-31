"""Whatever lies about is solid, in a real browser: a tower of loaves, a sled to stand on, the stuck car,
and a friend who takes the lowest loaf. Build the game first, or give its address.
--alone, --car and --friends run one part."""
from pathlib import Path
from urllib.parse import urlsplit
import json
import sys
from playwright.sync_api import sync_playwright
from pointer import ignore_real_mouse

base = next((arg for arg in sys.argv[1:] if not arg.startswith('--')), 'https://example.test/Kuznechnoe/')
out = Path('.cache/solid')
out.mkdir(exist_ok=True, parents=True)
errors = []
# On the grass of a yard, looking east at the ground a step ahead.
yard, down = '61.124382,29.88147,90', ',64'
loaf_height = .133  # Full white tin loaf, five portions.
bag = {'food': {'kirpich': 40, 'sanki': 1}}


def visit(context, at, extra=''):
    p = context.new_page()
    p.set_default_timeout(20000)
    ignore_real_mouse(p)
    p.on('pageerror', lambda exc: errors.append(str(exc)[:200]))
    if base.startswith('https://example.test/'):
        def built(req):
            file = (Path('dist') / urlsplit(req.request.url).path.removeprefix('/Kuznechnoe/')).resolve()
            file = file / 'index.html' if file == Path('dist').resolve() else file
            assert file.is_relative_to(Path('dist').resolve())
            req.fulfill(path=file)
        p.route('https://example.test/Kuznechnoe/**', built)
    p.goto(base + '?lang=en' + (extra or '#walk=' + at), timeout=45000)
    p.wait_for_selector('#loading', state='detached', timeout=45000)
    return p


def state(p):
    return json.loads(p.evaluate('render_game_to_text()'))


def until(p, condition):
    p.wait_for_function('()=>{const s=JSON.parse(render_game_to_text()),t=s.together,L=s.toss.lying;return ' + condition + '}')


def shot(p, name):
    p.screenshot(path=out / (name + '.jpg'), quality=90)


def look(p, at):
    p.evaluate("at=>{location.hash='walk='+at}", at)
    p.wait_for_timeout(250)


def put_down(p, item):
    """Lay it on whatever is in front of the eyes, from the inventory."""
    n = len(state(p)['toss']['lying'])
    p.keyboard.press('i')
    p.click(f'.slot[data-item={item}]', button='right')
    p.click(f'[data-put={item}]')
    p.click('#dismiss')
    until(p, f'L.length==={n + 1}')


def heights(p):
    return sorted(round(thing['y'], 3) for thing in state(p)['toss']['lying'])


def rises(p):
    ys = heights(p)
    return [round(b - a, 3) for a, b in zip(ys, ys[1:])]


def hold(p, key, seconds):
    p.keyboard.down(key)
    p.wait_for_timeout(int(seconds * 1000))
    p.keyboard.up(key)


def browser(pw):
    b = pw.chromium.launch(channel='chrome', chromium_sandbox=True, headless=True, args=['--mute-audio', '--disable-background-timer-throttling'])
    c = b.new_context(viewport={'width': 1120, 'height': 695}, reduced_motion='no-preference', accept_downloads=False)
    c.add_init_script("localStorage['kuznechnoe.pocket.v1'] ??= " + json.dumps(json.dumps(bag)))
    return b, c


def alone(pw):
    b, c = browser(pw)
    p = visit(c, yard)
    look(p, yard + down)
    for _ in range(6):
        put_down(p, 'kirpich')
    assert all(abs(d - loaf_height) < .002 for d in rises(p)), heights(p)
    p.wait_for_timeout(400)
    shot(p, 'tower')
    # Taken with E where one looks at it, those above it come down.
    before = state(p)
    p.keyboard.press('e')
    until(p, 'L.length===5')
    p.wait_for_timeout(700)
    assert all(abs(d - loaf_height) < .002 for d in rises(p)), heights(p)
    assert abs(heights(p)[0] - min(t['y'] for t in before['toss']['lying'])) < .002, heights(p)
    # The tower is higher than a step. Whoever walks into it goes round it with their feet on the ground.
    ground, x = before['elevation'], before['x']
    p.click('#scene') if p.locator('#scene').count() else None
    hold(p, 'w', 1.6)
    now = state(p)
    assert now['x'] > x + 1.5 and abs(now['elevation'] - ground) < .3, (now['x'] - x, now['elevation'] - ground)
    # The next visit finds it as it was.
    left = heights(p)
    p.close(run_before_unload=True)
    p = visit(c, yard)
    assert heights(p) == left, (heights(p), left)
    shot(p, 'next-visit')
    # A sled to stand on, a little further on.
    there = yard.replace('29.88147', '29.88153')
    look(p, there + down)
    put_down(p, 'sanki')
    before = state(p)
    sled = next(t for t in before['toss']['lying'] if t['k'] == 'sanki')
    shot(p, 'sled')
    high = 0
    p.keyboard.down('w')
    for _ in range(40):
        now = state(p)
        high = max(high, now['elevation'] - before['elevation'])
        if abs(now['x'] - sled['x']) < .09:
            break
        p.wait_for_timeout(16)
    p.keyboard.up('w')
    p.wait_for_timeout(500)
    now = state(p)
    print('beside the middle of the sled by', round(now['x'] - sled['x'], 2), 'and up by', round(now['elevation'] - before['elevation'], 3), 'at most', round(high, 3), flush=True)
    assert high > .2, high
    shot(p, 'on-the-sled')
    b.close()
    print('Alone passed', flush=True)


def place(x, z, heading, pitch):
    return f'{61.123 - z / 111430:.7f},{29.86 + x / 53890:.7f},{heading},{pitch}'


def car(pw):
    b, c = browser(pw)
    p = visit(c, yard)
    # Follow a walk link without first letting go. Neither the grip nor
    # its action prompt should follow a walker across town.
    door = p.locator('#shopDoor')
    for label, at in [('Push', place(514.602, 488.256, 207.1, 15)),
                      ('Lift one end', place(646.585, -138.082, 118.6, 54)),
                      ('Lift the stone', place(1165.401, 62.801, 100.3, 54))]:
        look(p, at)
        door.filter(has_text=label).wait_for()
        p.keyboard.press('e')
        door.filter(has_text='Let go').wait_for()
        look(p, yard + down)
        until(p, 'Math.hypot(s.x-1157,s.z+154)<4')
        p.evaluate('advanceTime(300)')
        assert not door.filter(has_text='Let go').is_visible(), label
    # Beside the bonnet of the car in its rut. It is first seen from far away.
    look(p, place(511.05, 491.9, 108.9, 20))
    p.wait_for_timeout(2500)
    ground = state(p)['elevation']
    p.keyboard.down('w')
    p.wait_for_timeout(700)
    beside = state(p)
    assert beside['x'] < 511.9 and abs(beside['elevation'] - ground) < .2, 'it is in the way'
    p.keyboard.press('Space')
    # Let go in the page itself, the moment the feet are over the bonnet.
    p.evaluate("""ground => new Promise(done => {
      const began = performance.now(), look = () => {
        if (JSON.parse(render_game_to_text()).elevation - ground < .7 && performance.now() - began < 4000) return requestAnimationFrame(look)
        dispatchEvent(new KeyboardEvent('keyup', { key: 'w', code: 'KeyW' }))
        done()
      }
      look()
    })""", ground)
    p.keyboard.up('w')
    # A jump alone goes higher than the bonnet. What counts is standing there afterwards.
    p.wait_for_timeout(2500)
    now = state(p)
    assert now['jump'] == 0 and now['elevation'] - ground > .6, (now['elevation'] - ground, now['jump'])
    shot(p, 'on-the-car')
    b.close()
    print('Car passed', flush=True)


def friends(pw):
    (b1, c1), (b2, c2) = browser(pw), browser(pw)
    host = visit(c1, yard)
    look(host, yard + down)
    for _ in range(4):
        put_down(host, 'kirpich')
    host.click('#together')
    host.click('#hostWalk')
    host.wait_for_selector('#inviteLink')
    link = host.input_value('#inviteLink')
    host.click('#dismiss')
    guest = visit(c2, yard, '#' + link.split('#')[1])
    guest.click('#joinWalk')
    for p in (host, guest):
        until(p, "t.status==='connected'&&!!t.friend")
    until(guest, 'L.length===4')
    assert heights(guest) == heights(host)
    # The guest puts one more on the same tower, and then takes one out of it.
    look(guest, yard + down)
    put_down(guest, 'kirpich')
    until(host, 'L.length===5')
    host.wait_for_timeout(500)
    assert heights(guest) == heights(host) and all(abs(d - loaf_height) < .002 for d in rises(host)), (heights(host), heights(guest))
    low = heights(host)[0]
    shot(host, 'host-five')
    guest.keyboard.press('e')
    for p in (host, guest):
        until(p, 'L.length===4&&!L.some(i=>i.flying)')
    guest.wait_for_timeout(600)
    assert heights(guest) == heights(host) and abs(heights(host)[0] - low) < .002 and all(abs(d - loaf_height) < .002 for d in rises(guest)), (heights(host), heights(guest))
    shot(guest, 'guest-four')
    b1.close()
    b2.close()
    print('Friends passed', flush=True)


with sync_playwright() as pw:
    only = [part for part in ('alone', 'car', 'friends') if '--' + part in sys.argv]
    for part in (alone, car, friends):
        if not only or part.__name__ in only:
            part(pw)
    assert not errors, errors
print('Solid things passed', flush=True)
