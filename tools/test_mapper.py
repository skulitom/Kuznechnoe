"""The map of the story in a real browser: there is none at first, the device by the old television, what it
shows, putting it down, the next morning, and friends who share one. Build the game first, or give its address.
--alone, --friends and --teleport run individual checks."""
from io import BytesIO
import math
import sys

from PIL import Image

wanted, sys.argv = sys.argv, [sys.argv[0], *[a for a in sys.argv[1:] if not a.startswith('--')]]
exec(open('tools/test_games.py', encoding='utf8').read().split('with sync_playwright() as pw:')[0])

out = Path('.cache/mapper')
out.mkdir(exist_ok=True, parents=True)
# The cat sits right above the device, so look down at the foot of the television.
device, near, down = (1189.94, 114.79), (1190.3, 113.4), 46


def place(x, z, tx, tz, pitch=4):
    heading = math.degrees(math.atan2(tx - x, z - tz)) % 360
    return f'walk={61.123 - z / 111430:.8f},{29.86 + x / 53890:.8f},{heading:.1f},{pitch},72'


def go(p, x, z, tx, tz, pitch=4):
    p.evaluate('h=>{location.hash=h}', place(x, z, tx, tz, pitch))
    p.wait_for_function('([x,z])=>{const s=JSON.parse(render_game_to_text());return s.mode==="walk"&&Math.hypot(s.x-x,s.z-z)<2.5}', arg=[x, z])
    # The way is written down frame by frame.
    p.evaluate('async()=>{for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)}')


def blinks(p, x, y):
    """The lamp glows a little all the time and brightly every few seconds. Somewhere round this spot."""
    reds = [0]
    # A busy computer takes so few pictures a second that a flash may fall between two of them.
    while len(reds) < 80 and max(reds) - min(reds[1:] or [0]) < 20:
        spot = Image.open(BytesIO(p.screenshot(clip={'x': x - 5, 'y': y - 5, 'width': 10, 'height': 10}))).convert('RGB').resize((1, 1), Image.BOX)
        r, g, b = spot.getpixel((0, 0))
        reds.append(r - (g + b) / 2)
        p.wait_for_timeout(170)
    assert min(reds[1:]) > 25 and max(reds) - min(reds[1:]) >= 20, reds


def find(p):
    """Up to the device and pick it up."""
    go(p, *near, *device, down)
    p.wait_for_function("!document.querySelector('#shopDoor').hidden&&/device/.test(document.querySelector('#shopDoor').textContent)")
    shot(p, 'lies-there')
    p.keyboard.press('e')
    until(p, 's.mapper.mine')


def put_down(p):
    p.keyboard.press('i')
    if p.locator('[data-equipped=karta]').count():
        p.click('[data-equipped=karta]', button='right')
        p.click('[data-inspect=karta]')
    else:
        p.click('.slot[data-item=karta]', button='right')
    p.click('[data-put=karta]')
    p.click('#dismiss')


def modes(p):
    """The choice of views. While somebody walks, it is out of the way in any case."""
    return p.evaluate("document.querySelector('nav').hidden?0:document.querySelectorAll('nav button').length")


def colour(p, x, y):
    return p.evaluate("""([x,y])=>{const m=document.querySelector('#map'),d=m.width/innerWidth
        return [...m.getContext('2d').getImageData(x*d,y*d,1,1).data].slice(0,3)}""", [x, y])


def ahead(p):
    return p.evaluate("[innerWidth/2,innerHeight*.48]")


def alone(pw):
    b, c = browser(pw)
    c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= '{"neural":true}'""")
    p = visit(c, '?lang=en&game=tuesday')
    # In bed there is no other way to look at the town, however one asks for it.
    assert modes(p) == 0
    for ask in (lambda: p.keyboard.press('m'), lambda: p.click('#brand'), lambda: p.evaluate("location.hash='map'"), lambda: p.evaluate("location.hash='view=station'")):
        ask()
        p.wait_for_timeout(150)
        assert state(p)['mode'] == 'walk'
    before = state(p)['mapper']
    assert before['squares'] > 5 and not before['mine'] and not before['opens'], before
    # The walk is written down all the same.
    for x, z in ((1203.3, 88), (1215, 125), (1196, 108)):
        go(p, x, z, x + 1, z)
    walked = state(p)['mapper']['squares']
    assert walked > before['squares'] + 5
    find(p)
    p.wait_for_timeout(700)
    shot(p, 'first-look')
    assert modes(p) == 2, modes(p)
    p.wait_for_timeout(3800)
    shot(p, 'in-the-hand')
    blinks(p, 940, 460)
    # Pressing it opens the map: what has been walked in the middle, and nothing round it.
    p.keyboard.press('m')
    until(p, "s.mode==='map'")
    p.wait_for_timeout(1200)
    shot(p, 'map')
    x, y = ahead(p)
    assert sum(colour(p, x - 40, y - 60)) > 330, colour(p, x - 40, y - 60)
    assert sum(colour(p, 60, 200)) < 200, colour(p, 60, 200)
    assert p.locator('#mapQuery').is_hidden() and p.locator('#pick').count() == 0
    # A click does not start a walk there, and a place only tells about itself.
    p.mouse.click(300, 420)
    p.wait_for_timeout(150)
    assert state(p)['mode'] == 'map' and not state(p)['picking']
    pins = p.locator('.pin:visible')
    assert 0 < pins.count() < 6, pins.count()
    pins.first.click()
    p.wait_for_selector('#bottom.detail')
    shot(p, 'place')
    assert p.locator('#walkHere').count() == 0
    p.keyboard.press('Escape')
    p.keyboard.press('Escape')
    until(p, "s.mode==='walk'")
    # Taking it off and clipping it back on keeps a single map.
    p.keyboard.press('i')
    assert not p.locator('.slot[data-item=karta]').count()
    p.click('[data-wear=map] [data-equipped=karta]')
    p.click('[data-wear=map] [data-clip=""]')
    p.click('.slot[data-item=karta]', button='right')
    p.click('[data-equip=map]')
    assert not p.locator('.slot[data-item=karta]').count()
    if not p.locator('[data-wear=map][open]').count():
        p.click('[data-wear=map] summary')
    p.wait_for_selector('[data-wear=map] [data-use=map]')
    shot(p, 'in-the-bag')
    p.click('[data-wear=map] [data-use=map]')
    until(p, "s.mode==='map'")
    p.keyboard.press('Escape')
    until(p, "s.mode==='walk'")
    # Put down, it is gone from the menu, and picked up it is back.
    put_down(p)
    until(p, '!s.mapper.opens')
    assert modes(p) == 0
    p.wait_for_timeout(500)
    shot(p, 'put-down')
    p.keyboard.press('m')
    assert state(p)['mode'] == 'walk'
    p.keyboard.press('e')
    until(p, 's.mapper.opens')
    # It is there after a refresh and after the night, with everything on it.
    squares = state(p)['mapper']['squares']
    p.reload(timeout=120000)
    loaded(p)
    now = state(p)['mapper']
    assert now['mine'] and now['squares'] >= squares, (now, squares)
    p.click('#settings')
    p.click('#putBack')
    until(p, "s.timeOfDay==='morning'")
    p.wait_for_timeout(4200)
    now = state(p)['mapper']
    assert now['mine'] and now['squares'] >= squares, (now, squares)
    p.close()
    # In the other game nothing lies there, and everything is as it was.
    p = visit(c, '?lang=en#' + place(*near, *device, down))
    p.wait_for_timeout(500)
    shot(p, 'explore')
    assert p.locator('#shopDoor').is_hidden() or 'device' not in p.locator('#shopDoor').inner_text()
    assert modes(p) == 3 and 'mapper' not in state(p)
    p.keyboard.press('m')
    until(p, "s.mode==='map'")
    p.wait_for_timeout(300)
    assert sum(colour(p, 60, 200)) > 450 and p.locator('#mapQuery').is_visible() and p.locator('#bezel').is_hidden()
    b.close()
    print('Alone passed', flush=True)


def teleport(pw):
    b, c = browser(pw)
    c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??=
        '{"neural":true,"food":{"karta":1},"visited":["novostroyek","station"]}'""")
    p = visit(c, '?lang=en&game=tuesday#' + place(*near, *device, down))
    until(p, 's.mapper.mine && s.mode === "walk" && !s.seated')
    p.keyboard.press('m')
    until(p, 's.mode === "map"')
    p.click('#pin-novostroyek[data-teleport]')
    p.click('#returnHere')
    until(p, 's.mode === "walk" && Math.hypot(s.x - 1221.76, s.z - 6.62) <= 2.1')
    p.keyboard.press('i')
    p.click('[data-wear=map] [data-equipped=karta]')
    p.click('[data-wear=map] [data-clip=""]')
    assert not p.locator('[data-wear=map][open]').count()
    p.click('[data-today]')
    assert not p.locator('[data-return]').count()
    assert 'Equip the map' in p.inner_text('.dayRides')
    p.click('[data-today]')
    p.click('.slot[data-item=karta]', button='right')
    p.click('[data-equip=map]')
    p.click('[data-today]')
    assert not p.locator('[data-return=quarry]').count()
    p.click('[data-return=station]')
    until(p, 's.mode === "walk" && !s.phone.page && Math.hypot(s.x - 797.46, s.z - 1088.534) <= 2.1')
    b.close()
    print('Visited pins and inventory teleport passed', flush=True)


def friends(pw):
    (b1, c1), (b2, c2) = browser(pw), browser(pw)
    for c in (c1, c2):
        c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= '{"neural":true}'""")
    host = visit(c1, '?lang=en&game=tuesday')
    for x, z in ((1100, 60), (1060, 60), (1203, 88)):
        go(host, x, z, x + 1, z)
    alone_ = state(host)['mapper']['squares']
    host.click('#together')
    host.click('#hostWalk')
    host.wait_for_selector('#inviteLink')
    link = host.input_value('#inviteLink')
    host.click('#dismiss')
    guest = visit(c2, '?lang=en&' + link.split('?')[-1] if '?' in link else '?lang=en&game=tuesday#' + link.split('#')[1])
    own = state(guest)['mapper']['squares']
    guest.click('#joinWalk')
    for p in (host, guest):
        until(p, "t.status==='connected'&&!!t.friend")
    # What the host has walked is on both maps now, and so is the way of each from here on.
    until(guest, f's.mapper.squares>={alone_}')
    assert own < alone_ and not state(guest)['mapper']['opens']
    go(guest, 1290, 150, 1291, 150)
    until(host, f's.mapper.squares>{alone_ + 10}')
    # One device is enough for the two of them.
    find(host)
    until(guest, 's.mapper.opens&&!s.mapper.mine')
    assert modes(guest) == 2
    go(guest, near[0] - 1.6, near[1] - 1.4, *near)
    guest.wait_for_timeout(1500)
    shot(guest, 'in-a-friends-hand')
    guest.keyboard.press('m')
    until(guest, "s.mode==='map'")
    guest.wait_for_timeout(1000)
    shot(guest, 'shared-map')
    # The host puts it down, and the map of the guest closes again.
    put_down(host)
    until(guest, "!s.mapper.opens&&s.mode==='walk'")
    # Each of them can find one.
    find(guest)
    until(host, 's.mapper.opens&&!s.mapper.mine')
    b1.close()
    b2.close()
    print('Friends passed', flush=True)


with sync_playwright() as pw:
    only = [part for part in ('alone', 'friends', 'teleport') if '--' + part in wanted]
    for part in (alone, friends, teleport):
        if not only or part.__name__ in only:
            part(pw)
assert not errors, errors
print('Mapper passed')
