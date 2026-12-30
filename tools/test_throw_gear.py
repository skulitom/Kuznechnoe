"""Take off everything one wears, throw what is in the hand, and let a friend pick up a backpack, a helmet and the
cassette player.
Build the game first, or give its address. --alone and --friends run one part."""
import json
import math
import sys
from game_start import loaded
from test_bin_route import get_up
from test_strand import browser, errors, go, state, sync_playwright, until, visit

yard = 'walk=61.124382,29.88147,'
lying = 's.toss.lying'
story = {
    'neural': True, 'issued': True, 'tokenOpen': True, 'pack': True, 'roubles': 90000,
    'layers': ['coat'], 'wearing': ['coat'], 'pairs': ['felt'], 'shoes': 'felt',
    'wardrobe': ['teal'], 'papers': ['workOrder'], 'food': {'alenka': 1},
}


def seed(context, key, bag):
    # Only once, so that a reload finds what the game has saved.
    context.add_init_script(f"if (!localStorage.seeded) {{ localStorage.seeded = 1; localStorage[{json.dumps(key)}] = JSON.stringify({json.dumps(bag)}) }}")


def look(p, pitch, heading=90):
    p.evaluate("at => { location.hash = at }", f'{yard}{heading},{pitch}')
    p.wait_for_timeout(400)


def things(p):
    return [i['k'] for i in state(p)['toss']['lying']]


def take_off(p, place, item, name=None):
    """Drop it from the slot on the figure."""
    n = len(things(p))
    p.keyboard.press('i')
    slot = p.locator(f'.inventoryMirror .mirrorWear[data-wear={place}]')
    if slot.get_attribute('open') is None:
        slot.locator('summary').click()
    slot.locator(f'[data-put={item}]').click()
    until(p, f'{lying}.length==={n + 1}')
    assert things(p)[-1] == (name or item), things(p)
    p.keyboard.press('i')
    p.wait_for_selector('.inventoryMirror', state='hidden')


def hold(p, item):
    p.keyboard.press('i')
    p.click(f'.slot[data-item={item}]', button='right')
    p.click(f'[data-hold={item}]')
    until(p, f"s.toss.hand==={json.dumps(item)}")


def throw(p, item):
    n = len(things(p))
    p.mouse.move(560, 340)
    p.mouse.down(button='right')
    until(p, 's.toss.charging && s.toss.force>.5')
    p.mouse.up(button='right')
    until(p, f"{lying}.length==={n + 1} && !{lying}.some(i=>i.flying) && s.toss.hand!=={json.dumps(item)}")


def alone(pw):
    b, c = browser(pw)
    seed(c, 'kuznechnoe.tuesday.v2.pocket.v1', story)
    try:
        p = visit(c, '?game=tuesday&lang=en')
        get_up(p)
        p.set_default_timeout(20000)
        for i, (place, item) in enumerate((('coat', 'coat'), ('feet', 'felt'), ('watch', 'watch'), ('light', 'light'), ('ear', 'token'), ('back', 'backpack'))):
            look(p, 50, 20 + 28 * i)
            take_off(p, place, item)
            print('Dropped', item, flush=True)
        for heading in (48, 132):
            look(p, 42, heading)
            p.screenshot(path=f'.cache/games/gear-down-{heading}.jpg', quality=90)
        look(p, 5)
        for item in ('teal', 'workOrder'):
            if item == 'workOrder':
                p.keyboard.press('i')
                p.click('.slot[data-item=papers]', button='right')
                p.click('[data-hold=workOrder]')
                until(p, "s.toss.hand==='workOrder'")
            else:
                hold(p, item)
            p.wait_for_timeout(700)
            p.screenshot(path=f'.cache/games/hold-{item}.jpg', quality=90)
            throw(p, item)
            print('Threw', item, flush=True)
        before = sorted(things(p))
        assert len(before) == 8, before
        # What lies about and what is gone are both still so after a reload.
        p.reload()
        loaded(p)
        until(p, f'{lying}.length===8')
        assert sorted(things(p)) == before
        saved = p.evaluate("JSON.parse(localStorage['kuznechnoe.tuesday.v2.pocket.v1'])")
        assert not saved.get('pack') and 'teal' not in saved.get('wardrobe', []), saved
        assert not errors, errors
    finally:
        b.close()


def friends(pw):
    b, c = browser(pw)
    b2, c2 = browser(pw)
    seed(c, 'kuznechnoe.pocket.v1', {'pack': True, 'food': {'alenka': 1}})
    try:
        host = visit(c, '?lang=en#' + yard + '90,58')
        host.click('#together')
        host.click('#hostWalk')
        host.wait_for_selector('#inviteLink')
        code = host.input_value('#inviteLink').split('#')[1]
        host.click('#dismiss')
        guest = visit(c2, '?lang=en#' + code)
        guest.click('#joinWalk')
        guest.wait_for_selector('dialog[open]', state='hidden')
        until(host, "t.status==='connected' && !!t.friend")
        for p in (host, guest):
            p.set_default_timeout(20000)
        look(host, 58)
        take_off(host, 'back', 'backpack')
        until(guest, f"{lying}.some(i=>i.k==='backpack')")
        look(guest, 58)
        guest.wait_for_function("(document.querySelector('#shopDoor')?.textContent ?? '').toLowerCase().includes('backpack')")
        guest.screenshot(path='.cache/games/friend-pack.jpg', quality=90)
        guest.keyboard.press('e')
        until(host, f"!{lying}.some(i=>i.k==='backpack')")
        until(guest, 's.phone.pack')
        assert not state(host)['phone'].get('pack')
        print('The backpack changed hands', flush=True)
        # From the desk in the flat to the street.
        host.evaluate("location.hash='walk=61.12213793,29.88254999,259.1,40,66,25'")
        until(host, "s.music.offer==='take'")
        host.keyboard.press('e')
        until(host, "s.toss.hand==='magnitofon' && s.music.by===0")
        look(host, 0)
        until(guest, "s.music.by===0 && !s.music.home")
        me = state(host)
        host.mouse.move(560, 340)
        host.mouse.down(button='right')
        until(host, 's.toss.charging && s.toss.force>.5')
        host.mouse.up(button='right')
        until(host, "s.music.by===null && s.toss.hand===null")
        until(guest, "s.music.by===null")
        host.wait_for_timeout(2000)
        x, y, z = state(host)['music']['place']
        assert state(guest)['music']['place'] == [x, y, z]
        assert math.dist((x, z), (me['x'], me['z'])) > 3, (x, z, me['x'], me['z'])
        host.screenshot(path='.cache/games/thrown-player.jpg', quality=90)
        print('The cassette player flew', round(math.dist((x, z), (me['x'], me['z'])), 1), 'm', flush=True)
        go(host, 484.3, -106.3, 484.33, -107.9, -8)
        host.wait_for_function("(document.querySelector('#shopDoor')?.textContent ?? '').toLowerCase().includes('helmet')")
        host.keyboard.press('e')
        host.wait_for_timeout(600)
        look(host, 58)
        take_off(host, 'head', 'helmet')
        until(guest, f"{lying}.some(i=>i.k==='helmet')")
        colour = [i['r'] for i in state(host)['toss']['lying'] if i['k'] == 'helmet']
        assert colour == [i['r'] for i in state(guest)['toss']['lying'] if i['k'] == 'helmet'], colour
        guest.wait_for_function("(document.querySelector('#shopDoor')?.textContent ?? '').toLowerCase().includes('helmet')")
        guest.screenshot(path='.cache/games/friend-helmet.jpg', quality=90)
        guest.keyboard.press('e')
        until(host, f"!{lying}.some(i=>i.k==='helmet')")
        print('Helmet', colour, 'changed hands', flush=True)
        assert not errors, errors
    finally:
        b.close()
        b2.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        if '--friends' not in sys.argv:
            alone(pw)
        if '--alone' not in sys.argv:
            friends(pw)
    print('ok')
