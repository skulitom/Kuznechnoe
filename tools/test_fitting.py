"""A part is put into the cassette player in a real browser, what that makes of it, and a friend who
sees and hears the same. Build the game first, or give its address. --alone and --friends run one half."""
from pathlib import Path
from urllib.parse import urlsplit
import json
import math
import sys
from playwright.sync_api import sync_playwright
from pointer import ignore_real_mouse
from test_context_home import choose

base = next((arg for arg in sys.argv[1:] if not arg.startswith('--')), 'https://example.test/Kuznechnoe/')
out = Path('.cache/fitting')
out.mkdir(exist_ok=True, parents=True)
errors = []
# In front of the desk with the cassette player.
desk = '61.12213793,29.88254999,259.1,40,66,25'
bag = {'food': {'ferrit': 1, 'katushka': 1, 'dinamik': 1, 'lampa': 1}}


def visit(context, at=desk, code=None):
    p = context.new_page()
    p.set_default_timeout(60000)
    ignore_real_mouse(p)
    p.on('pageerror', lambda exc: errors.append((exc.stack or str(exc))[:500]))
    if base.startswith('https://example.test/'):
        def built(req):
            file = (Path('dist') / urlsplit(req.request.url).path.removeprefix('/Kuznechnoe/')).resolve()
            file = file / 'index.html' if file == Path('dist').resolve() else file
            assert file.is_relative_to(Path('dist').resolve())
            req.fulfill(path=file)
        p.route('https://example.test/Kuznechnoe/**', built)
    # An invitation leads to the published page, so only its code is used.
    p.goto(base + ('?lang=en#' + code if code else '?lang=en&game=tuesday&season=summer&time=daytime&sky=clear#walk=' + at), timeout=120000)
    p.wait_for_selector('#loading', state='detached', timeout=120000)
    return p


def state(p):
    return json.loads(p.evaluate('render_game_to_text()'))


def until(p, condition):
    p.wait_for_function('()=>{const s=JSON.parse(render_game_to_text()),t=s.together,m=s.music;return ' + condition + '}')


def shot(p, name):
    p.screenshot(path=out / (name + '.jpg'), quality=90)


def stand(p, x, z, to, tilt):
    turn = math.degrees(math.atan2(to[0] - x, z - to[1])) % 360
    p.evaluate("at=>{location.hash='walk='+at}", f'{61.123 - z / 111430:.8f},{29.86 + x / 53890:.8f},{turn:.2f},{tilt},66')
    # On a busy computer the page takes a while to get there. Beside something solid it is a step away.
    until(p, f'Math.hypot(s.x-({x}),s.z-({z}))<1.5&&Math.cos((s.heading-({turn}))*Math.PI/180)>.999')
    p.wait_for_timeout(300)


def in_hand(p, item):
    """Straight from the inventory. The parts share one place there."""
    p.keyboard.press('i')
    p.click(f'.slot[data-item={"parts" if item != "magnitofon" else item}]', button='right')
    if item != 'magnitofon':
        p.click(f'.phoneList [data-variant={item}]')
    p.click(f'.phoneList [data-hold={item}]')
    until(p, f"s.food.held==='{item}'")


def browser(pw):
    b = pw.chromium.launch(channel='chrome', headless=True, args=['--mute-audio', '--disable-background-timer-throttling'])
    c = b.new_context(viewport={'width': 1120, 'height': 695})
    c.add_init_script(f"localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({json.dumps(bag)})")
    return b, c


def alone(pw):
    b, c = browser(pw)
    p = visit(c)
    until(p, "m.offer==='take'||m.offer==='play'||m.offer==='choose'")
    shot(p, 'empty-clips')
    # A valve does not fit, and stays in the hand.
    in_hand(p, 'lampa')
    until(p, "m.offer==='fit'")
    p.keyboard.press('e')
    p.wait_for_timeout(600)
    now = state(p)
    assert now['music']['fit'] is None and now['music']['home'] and now['food']['held'] == 'lampa', now['music']
    # Fit the aerial from a pocket. Both hands are at it, then the valve
    # comes back and Q still returns to the previous empty selection.
    choose(p).locator('[data-intent=fit-ferrit]').click()
    until(p, "m.stage==='fit'")
    for i in range(4):
        p.wait_for_timeout(260)
        shot(p, f'goes-in-{i}')
    until(p, "m.fit==='ferrit'&&!m.stage&&m.by===null")
    until(p, "s.food.held==='lampa'")
    p.keyboard.press('q')
    until(p, "!s.food.held && m.offer!=='fit'")
    p.wait_for_timeout(500)
    shot(p, 'on-the-desk')
    assert 'ferrit' not in p.evaluate("Object.keys(JSON.parse(localStorage['kuznechnoe.tuesday.v2.pocket.v1']).food)")
    # It is one thing to carry, with its own name.
    in_reach = state(p)['music']['offer']
    p.keyboard.press('e') if in_reach == 'take' else p.evaluate("location.hash='walk=" + desk.replace(',40,', ',30,') + "'")
    if in_reach != 'take':
        until(p, "m.offer==='take'")
        p.keyboard.press('e')
    until(p, "s.food.held==='magnitofon'")
    p.wait_for_timeout(700)
    shot(p, 'in-the-hand')
    p.keyboard.press('i')
    p.click('.slot[data-item=magnitofon]', button='right')
    assert p.inner_text('.phoneList .item .entry b') == 'Receiver'
    shot(p, 'inventory')
    p.click('#dismiss')
    # By the bins it ticks. Towards the substation it hears more than the other way.
    stand(p, 1205, 90, (1205.75, 87.8), 10)
    until(p, 'm.air?.bin>.2')
    phone = (457.8, -103.3)
    stand(p, 1180, 120, phone, 5)
    ahead = state(p)['music']['air']['call']
    stand(p, 1180, 120, (1180 + 700, 120 + 200), 5)
    behind = state(p)['music']['air']['call']
    assert ahead > .1 and ahead > 5 * behind, (ahead, behind)
    shot(p, 'outside')
    # The part comes out again in the inventory, and the coil takes its place.
    p.keyboard.press('i')
    p.click('.slot[data-item=magnitofon]', button='right')
    p.click('[data-fit=""]')
    until(p, 'm.fit===null&&m.air===null')
    p.keyboard.press('Escape')
    # A fitted part leaves the stack, so its own action sheet closes.
    # Re-open the stack and deliberately choose the next picture.
    for item in ('katushka', 'dinamik', 'ferrit'):
        p.click('.slot[data-item=parts]', button='right')
        p.click(f'.phoneList [data-variant={item}]')
        p.click(f'.phoneList [data-fit={item}]')
        until(p, f"m.fit==='{item}'")
        if item == 'dinamik':
            until(p, 'm.air===null')
    p.click('#dismiss')
    # In the duty room somebody answers.
    p.evaluate("at=>{location.hash='walk='+at}", at_phone())
    p.wait_for_timeout(1200)
    shot(p, 'by-the-telephone')
    until(p, 'm.air?.call>.8')
    p.keyboard.press('e')
    until(p, 's.line?.group>=0')
    assert state(p)['music']['air']['call'] == 0
    until(p, 'm.air.line===1')
    shot(p, 'on-the-line')
    # It is still in there on the next visit.
    p.wait_for_timeout(2500)
    p.close()
    p = visit(c, at_phone())
    until(p, "m.fit==='ferrit'")
    b.close()
    print('Alone passed', flush=True)


def at_phone():
    """At the duty desk, looking down at the telephone."""
    x, z = 454.9 + 3.3, -102.3 - 1.75
    dx, dz = 458.21 - x, -103.3 - z
    return f'{61.123 - z / 111430:.8f},{29.86 + x / 53890:.8f},{math.degrees(math.atan2(dx, -dz)) % 360:.1f},38,66'


def friends(pw):
    (b1, c1), (b2, c2) = browser(pw), browser(pw)
    host = visit(c1)
    host.click('#together')
    host.click('#hostWalk')
    host.wait_for_selector('#inviteLink')
    code = host.input_value('#inviteLink').split('#')[1]
    host.click('#dismiss')
    guest = visit(c2, code=code)
    guest.click('#joinWalk')
    for p in (host, guest):
        until(p, "t.status==='connected'&&!!t.friend")
    for p in (host, guest):
        p.evaluate("at=>{location.hash='walk='+at}", desk)
    host.wait_for_timeout(500)
    # The guest chooses a packed aerial, and the host has the same
    # receiver on the desk. Leave the guest's hands as they were.
    before = state(guest)['food']['held']
    choose(guest).locator('[data-intent=fit-ferrit]').click()
    until(guest, "m.stage==='fit'")
    host.wait_for_timeout(500)
    shot(host, 'a-friend-at-it')
    for p in (host, guest):
        until(p, "m.fit==='ferrit'&&m.by===null&&!m.stage")
    assert state(guest)['food']['held'] == before
    host.wait_for_timeout(400)
    shot(host, 'the-same-for-the-host')
    # The host puts the coil in instead, and gets the aerial. The guest has lost it for good.
    in_hand(host, 'katushka')
    until(host, "m.offer==='fit'")
    host.keyboard.press('e')
    for p in (host, guest):
        until(p, "m.fit==='katushka'&&m.by===null&&!m.stage")
    parts = lambda p: p.evaluate("JSON.parse(localStorage['kuznechnoe.tuesday.v2.pocket.v1']).food.ferrit??0")
    assert (parts(host), parts(guest)) == (2, 0), (parts(host), parts(guest))
    b1.close()
    b2.close()
    print('Friends passed', flush=True)


with sync_playwright() as pw:
    only = [part for part in ('alone', 'friends') if '--' + part in sys.argv]
    for part in (alone, friends):
        if not only or part.__name__ in only:
            part(pw)
assert not errors, errors
print('Fitting passed')
