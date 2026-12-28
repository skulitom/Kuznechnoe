"""Tuesday controls on a walk, in the bag and between friends. Run after npm run build.
--alone, --touch and --friends select one part. Pass an optional dev URL."""
import math
import sys

wanted, sys.argv = sys.argv, [sys.argv[0], *[a for a in sys.argv[1:] if not a.startswith('--')]]
exec(open('tools/test_games.py', encoding='utf8').read().split('with sync_playwright() as pw:')[0])
out = Path('.cache/dial')
out.mkdir(exist_ok=True, parents=True)
parts = ['kondensator', 'plata', 'transformator']


def experiments(p):
    return set(p.evaluate("""() => Object.keys(localStorage)
        .filter(k => k.endsWith('.pocket.v1'))
        .flatMap(k => JSON.parse(localStorage[k]).learned || [])
        .filter(k => k.startsWith('dial-'))"""))


def carry(context, stage=None):
    food = {part: 1 for part in parts}
    saved = {'food': food, 'neural': True}
    if stage is not None:
        saved['dialParts'] = parts[:stage]
        saved['notes'] = {'devices': ['pogoda']}
        food['pogoda'] = 1
        for part in parts[:stage]:
            del food[part]
    context.add_init_script("localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= " + json.dumps(json.dumps(saved)))


def find(p):
    p.wait_for_function("document.querySelector('#eyelids').style.getPropertyValue('--shut')==='0'")
    p.keyboard.press('e')
    until(p, '!s.seated')
    x, z = 457.059, -104.615
    turn = math.degrees(math.atan2(457.013 - x, z + 103.443)) % 360
    p.evaluate("h=>{location.hash=h}", f'walk={61.123-z/111430:.8f},{29.86+x/53890:.8f},{turn:.2f},34,65')
    until(p, f'Math.hypot(s.x-{x},s.z+104.615)<1')
    p.wait_for_function("!document.querySelector('#shopDoor').hidden && /device/.test(document.querySelector('#shopDoor').textContent)")
    shot(p, 'find')
    p.keyboard.press('e')
    until(p, 's.dial.mine===0')
    shot(p, 'hand')


def alone(pw):
    b, c = browser(pw)
    carry(c)
    p = visit(c, '?game=tuesday&lang=en&season=winter&time=night&sky=rain&event=new-year')
    try:
        s = state(p)
        assert [s[k] for k in ('season', 'timeOfDay', 'weather', 'event')] == ['Summer', 'morning', 'clear', 'none']
        assert p.locator('#season').is_hidden()
        p.evaluate("document.querySelector('[data-season=\"3\"]').click()")
        assert state(p)['season'] == 'Summer'
        find(p)
        p.click('#season')
        for i, part in enumerate(parts):
            for j, attr in enumerate(['time', 'weather', 'season', 'event']):
                assert p.locator(f'#menu [data-{attr}]').first.is_visible() == (i > j)
            p.click(f'#menu [data-socket={part}]')
            until(p, f's.dial.mine==={i+1}')
            assert part not in state(p)['food']['bag']
            shot(p, f'stage-{i+1}')
        assert not experiments(p)
        p.click('#menu [data-time=night]')
        p.click('#menu [data-weather=mist]')
        p.click('#menu [data-season="3"]')
        p.click('#menu [data-event=new-year]')
        assert experiments(p) == {'dial-hour', 'dial-sky', 'dial-leaf', 'dial-year'}
        assert p.locator('#visitTree').is_hidden()
        p.keyboard.press('Escape')
        p.keyboard.press('i')
        p.click('.slot[data-item=pogoda]', button='right')
        p.click('.itemActions [data-clip=pogoda]')
        p.wait_for_selector('.slot[data-item=watch]')
        assert not p.locator('.slot[data-item=pogoda]').count()
        p.click('[data-wear=watch] [data-equipped=pogoda]')
        p.wait_for_selector('[data-wear=watch] [data-watch] strong')
        p.click('[data-inspect=pogoda]')
        p.click('dialog [data-socket=""]')
        until(p, 's.dial.mine===2 && s.food.bag.transformator===1')
        p.click('dialog [data-socket=transformator]')
        p.click('.itemActions [data-use=dial]')
        p.wait_for_selector('#menu')
        shot(p, 'night')
        p.keyboard.press('Escape')
        p.reload(timeout=120000)
        loaded(p)
        until(p, "s.dial.mine===3 && s.timeOfDay==='night' && s.season==='Winter' && s.weather==='mist' && s.event==='new-year'")
        p.click('#settings')
        p.click('#putBack')
        until(p, "s.timeOfDay==='morning' && s.dial.mine===3 && s.season==='Winter' && s.weather==='clear' && s.event==='none' && s.watch.day===2")
        assert not errors, errors
    except Exception:
        print(errors, state(p).get('dial'), state(p)['x'],state(p)['z'], p.locator('#shopDoor').text_content(), flush=True)
        shot(p, 'failed')
        raise
    finally:
        b.close()
    print('Alone passed', flush=True)


def touch(pw):
    b, _ = browser(pw)
    c = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    carry(c, 0)
    p = visit(c, '?game=tuesday')
    p.tap('#season')
    for part in parts:
        p.tap(f'#menu [data-socket={part}]')
    p.tap('#menu [data-time=evening]')
    p.tap('#menu [data-weather=rain]')
    until(p, "s.dial.mine===3 && s.timeOfDay==='evening' && s.weather==='rain'")
    assert p.locator('#menu').evaluate('m=>m.scrollWidth<=m.clientWidth')
    shot(p, 'touch')
    b.close()
    print('Touch passed', flush=True)


def exchange(host, guest):
    def go(p, x, z, yaw, pitch):
        p.evaluate("h=>{location.hash=h}", f'walk={61.123-z/111430:.8f},{29.86+x/53890:.8f},{-math.degrees(yaw)%360:.2f},{math.degrees(pitch):.2f},64')
        until(p, f'Math.hypot(s.x-{x},s.z-({z}))<1 && !!s.picker')
    go(guest, 591.45, -110.2, 2.02, .17)
    go(host, 587.54, -108.15, 3.05, .85)
    host.wait_for_function("!document.querySelector('#shopDoor').hidden && /chanterelle/.test(document.querySelector('#shopDoor').textContent)")
    host.keyboard.press('e')
    for p in (host, guest):
        until(p, "s.picker?.item==='lisichka' && s.picker.pointing")
    assert state(host)['food']['bag']['lisichka'] == 1
    shot(guest, 'picker')


def friends(pw):
    (b1, c1), (b2, c2) = browser(pw), browser(pw)
    c2.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= '{"neural":true}'""")
    carry(c1, 1)
    host = visit(c1, '?lang=en&game=tuesday')
    host.click('#together')
    host.click('#hostWalk')
    host.wait_for_selector('#inviteLink')
    code = host.input_value('#inviteLink').split('#')[1]
    host.click('#dismiss')
    guest = visit(c2, '?lang=en&game=tuesday#' + code)
    guest.click('#joinWalk')
    until(guest, 's.dial.mine===-1 && s.dial.shared===1')
    guest.click('#season')
    assert guest.locator('#menu [data-weather=rain]').is_hidden()
    guest.click('#menu [data-time=evening]')
    until(host, "s.timeOfDay==='evening'")
    host.click('#season')
    host.click('#menu [data-socket=plata]')
    guest.click('#menu [data-weather=mist]')
    until(host, "s.weather==='mist'")
    until(guest, "s.weather==='mist'")
    assert experiments(guest) == {'dial-hour', 'dial-sky'}
    assert not experiments(host)
    guest.reload(timeout=120000)
    loaded(guest)
    until(guest, "s.dial.mine===-1 && s.dial.shared===2 && s.weather==='mist'")
    host.keyboard.press('Escape')
    exchange(host, guest)
    b1.close()
    b2.close()
    print('Friends passed', flush=True)


with sync_playwright() as pw:
    only = [part for part in ('alone', 'touch', 'friends') if '--' + part in wanted]
    for part in (alone, touch, friends):
        if not only or part.__name__ in only:
            part(pw)
assert not errors, errors
