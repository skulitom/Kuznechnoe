"""Visit Grandma, inspect both sides and check personal supplies. Add --friends to visit as a guest."""
import math
import sys
from playwright.sync_api import sync_playwright
from test_strand import browser, errors, go, state, until, visit


def face(p, pitch=16, action='greet'):
    x, z = 1211.041, 94.120
    g = state(p)['grandma']
    yaw = math.degrees(math.atan2(g['x'] - x, z - g['z'])) % 360
    p.evaluate("h => {location.hash=h}", f'walk={61.123-z/111430:.8f},{29.86+x/53890:.8f},{yaw:.2f},{pitch},65,25')
    until(p, f"s.grandma.visible && s.grandma.offer==='{action}'")


def carry(p, item):
    keys = state(p)['phone']['shortcuts']
    p.keyboard.press('1234567890'[keys.index(item)])
    until(p, f"s.phone.held==='{item}'")


def wake(p):
    p.wait_for_function("document.querySelector('#eyelids').style.getPropertyValue('--shut')==='0'")
    if state(p)['seated']:
        assert not state(p)['grandma']['offer']
        p.keyboard.press('e')
        until(p, '!s.seated')
        p.wait_for_timeout(700)


def exercise(p, host=None):
    wake(p)
    face(p)
    if host:
        # She may have greeted the host moments before the guest arrived.
        since = state(host)['grandma']['time']
        until(host, f's.grandma.time > {since + .35}')
    p.keyboard.press('e')
    until(p, "s.grandma.offer==='read'")
    p.keyboard.press('e')
    card = p.locator('.kerchief')
    card.wait_for()
    before = card.locator('.linen:visible').text_content()
    card.locator('[data-kerchief]').click()
    assert card.locator('.linen:visible').text_content() != before
    p.keyboard.press('Escape')
    print('Both sides visible', flush=True)
    face(p, 32, 'farm')
    p.keyboard.press('e')
    until(p, 's.grandma.farm.open')
    game = p.locator('.farmGame')
    game.wait_for()
    farm = state(p)['grandma']['farm']
    assert farm['day'] == 1
    stage = farm['plots'][2]
    for expected in {3: [0, 1, 2], 0: [1, 2], 1: [2]}[stage]:
        game.locator('[data-plot="2"]').click()
        for who in [p, host] if host else [p]:
            until(who, f's.grandma.farm.plots[2]==={expected}')
    assert game.locator('[data-plot="2"]').is_disabled()
    assert state(p)['grandma']['farm']['harvest'] == farm['harvest'] + int(stage == 3)
    game.locator('[data-farm-close]').click()
    until(p, '!s.grandma.farm.open')
    print('Farm replanted and watered', flush=True)
    for item, act, flag in [('home-tea', 'tea', 'tea'), ('kryuk', 'show', 'pocket')]:
        carry(p, item)
        until(p, f"s.grandma.offer==='{act}'")
        since = state(p)['grandma']['time']
        until(p, f's.grandma.time > {since + .8}')
        p.keyboard.press('e')
        until(p, f's.grandma.cloth?.{flag}')
        if host:
            until(host, "s.grandma.act==='" + ('offer' if act == 'tea' else 'point') + "'")
    assert state(p)['condition']['dressings'] == 3
    p.keyboard.press('i')
    card.wait_for()
    card.scroll_into_view_if_needed()
    assert card.locator('.itemActions small').is_visible()
    print('Pocket enlarged', flush=True)


def invite(pw, c):
    b, town = browser(pw)
    try:
        host = visit(town, '?game=tuesday&lang=en')
        wake(host)
        go(host, 435, -108.5, 435, -106.7, 15)
        host.click('#together')
        host.click('#hostWalk')
        host.wait_for_selector('#inviteLink')
        code = host.input_value('#inviteLink').split('#')[1]
        host.click('#dismiss')
        guest = visit(c, '?lang=en&game=tuesday#' + code)
        guest.click('#joinWalk')
        guest.wait_for_selector('dialog[open]', state='hidden')
        for w in (host, guest):
            until(w, "t.status==='connected' && !!t.friend")
        exercise(guest, host)
        assert not state(host)['grandma']['cloth']
        assert state(host)['condition']['dressings'] == 2
        print('Independent progress', flush=True)
    finally:
        b.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.pocket.v1'] ??= JSON.stringify({
                food:{'home-tea':4, kryuk:1}})""")
            if '--friends' in sys.argv:
                invite(pw, c)
            else:
                p = visit(c, '?game=tuesday&lang=en')
                assert state(p)['seated']
                exercise(p)
            assert not errors, errors
        finally:
            b.close()
