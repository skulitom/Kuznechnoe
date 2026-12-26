"""Visit Grandma, check personal supplies and spend time with Nyusha. Add --friends to visit as a guest."""
import math
import sys
from playwright.sync_api import sync_playwright
from test_strand import browser, errors, go, state, until, visit


def face(p):
    x, z = 1211.041, 94.120
    g = state(p)['grandma']
    yaw = math.degrees(math.atan2(g['x'] - x, z - g['z'])) % 360
    p.evaluate("h => {location.hash=h}", f'walk={61.123-z/111430:.8f},{29.86+x/53890:.8f},{yaw:.2f},16,65,25')
    until(p, "s.grandma.visible && s.grandma.offer==='greet'")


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
    card.wait_for(state='hidden')
    assert state(p)['phone']['page'] == 'inventory'
    p.keyboard.press('Escape')
    print('Both sides visible', flush=True)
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
    p.click('.mirrorStatus summary')
    unfold = p.locator('[data-mirror-cloth]')
    unfold.focus()
    unfold.click()
    card.wait_for()
    card.scroll_into_view_if_needed()
    assert card.locator('.itemActions small').is_visible()
    print('Pocket enlarged', flush=True)


def nyusha(p, host=None):
    p.keyboard.press('Escape')
    p.wait_for_selector('.kerchief', state='hidden')
    p.keyboard.press('Escape')
    p.wait_for_selector('dialog[open]', state='hidden')
    # Leave the path from the sofa clear. The room has three separate targets.
    p.evaluate("location.hash='walk=61.12212421,29.88263138,256.22,33.94,65,25'")
    until(p, "s.cat?.name==='Nyusha' && s.cat.canPet")
    p.wait_for_function("""() => {
        const g = JSON.parse(render_game_to_text()).grandma
        return g.stop === 'cat' && Math.hypot(g.x-1218.5484, g.z-97.1339) < .01 && g.walk < .1
    }""", timeout=180000)
    print('Grandma at the bedside', flush=True)
    p.locator('#shopDoor.pet').wait_for()
    p.keyboard.press('e')
    until(p, 's.cat?.petting')
    until(p, "!s.cat.petting && s.grandma.act==='stroke'")
    if host:
        until(host, "s.grandma.act==='stroke'")
    until(p, "s.grandma.stop==='cat' && s.grandma.act==='knit'")
    print('Taking turns with Nyusha', flush=True)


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
        nyusha(guest, host)
    finally:
        b.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                neural:true, food:{'home-tea':4, kryuk:1}})""")
            if '--friends' in sys.argv:
                invite(pw, c)
            else:
                p = visit(c, '?game=tuesday&lang=en')
                assert state(p)['seated']
                exercise(p)
                nyusha(p)
            assert not errors, errors
        finally:
            b.close()
