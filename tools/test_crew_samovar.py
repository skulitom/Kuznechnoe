"""Drink at the station on a fresh Tuesday. Pass --friends to heat a companion's flask."""
import json
import math
import subprocess
import sys

from test_bin_route import get_up
from test_context_home import choose
from test_crew_wake import morning
from test_paper_train import no_objectives
from test_strand import browser, errors, go, state, sync_playwright, take, until, visit


def station_plan():
    # The waiting room has a different eye height from the flat.
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import { stationPoint } from './src/railwayPath.js'
        import { samovarTap, samovarGlass } from './src/samovarPlan.js'
        import { hallLevel } from './src/ticketPlan.js'
        import { eyeHeight } from './src/walk.js'
        function approach(u, w) {
            const p = stationPoint(u, w)
            return { ...p, y: hallLevel + eyeHeight({...p, stairStep:0, crouch:0, bob:0}) }
        }
        console.log(JSON.stringify({ tap: samovarTap, glass: samovarGlass,
            host: approach(.67, .25), guest: approach(-.40, .06) }))
    """], text=True))


def aim(p, start, target):
    distance = math.hypot(start['x'] - target['x'], start['z'] - target['z'])
    pitch = math.degrees(math.atan2(start['y'] - target['y'], distance))
    go(p, start['x'], start['z'], target['x'], target['z'], pitch)


def approach(p, start, target):
    aim(p, start, target)
    until(p, "s.ticketOffice.inside && s.samovar?.hot===false && !s.flashlight")
    s = state(p)
    assert not s['phone']['neural'] and not s['phone'].get('claim')
    assert not s['thermal']['drink'] and not s.get('flask')
    no_objectives(p)


def cold_tap(p):
    take(p, 'turn the tap')
    until(p, 's.samovar.rattling')
    until(p, '!s.samovar.rattling')
    s = state(p)
    assert not s['samovar']['hot'] and not s['samovar']['pouring']
    assert not s['thermal']['drink'] and not s.get('flask')
    no_objectives(p)


def pour(p, label):
    take(p, label)
    until(p, 's.samovar.pouring')
    until(p, '!s.samovar.pouring')
    no_objectives(p)


def drink(p):
    cold = state(p)['phone']['resistance']['cold']
    pour(p, 'drink hot tea')
    until(p, "s.thermal.drink==='cold' && s.thermal.left>0")
    s = state(p)
    assert s['phone']['resistance']['cold'] == cold + 1, s['thermal']
    assert not s.get('flask')


def alone(p, plan):
    get_up(p)
    approach(p, plan['host'], plan['tap'])
    cold_tap(p)
    p.keyboard.press('f')
    until(p, 's.flashlight && s.samovar.hot')
    p.keyboard.press('7')
    until(p, "s.phone.held==='alenka'")
    p.locator('#shopDoor:visible', has_text='Fill flask with hot water').wait_for()
    choose(p).locator('[data-intent=thermos]').click()
    until(p, 's.samovar.pouring')
    until(p, '!s.samovar.pouring')
    assert state(p)['phone']['food'] == {'thermos': 7, 'alenka': 2}
    assert state(p)['phone']['held'] == 'alenka'
    assert not state(p).get('flask')
    p.keyboard.press('f')
    until(p, '!s.flashlight && s.samovar.hot')
    aim(p, plan['host'], plan['glass'])
    drink(p)
    until(p, '!s.samovar.hot')
    assert state(p)['thermal']['drink'] == 'cold'
    no_objectives(p)
    print('The cold tap rattled. Tea protected against cold even after the samovar cooled.', flush=True)


def together(host, guest, plan):
    morning([host, guest], 1)
    approach(host, plan['host'], plan['glass'])
    approach(guest, plan['guest'], plan['tap'])
    assert state(host)['phone']['crafts']['flask'] == 2
    cold_tap(host)
    guest.keyboard.press('f')
    until(guest, 's.flashlight && s.samovar.hot')
    until(host, '!s.flashlight && s.samovar.hot')
    # While the flask is empty, the separate glass still offers a drink.
    host.locator('#shopDoor:visible', has_text='Drink hot tea').wait_for()
    aim(host, plan['host'], plan['tap'])
    pour(host, 'fill flask with hot water')
    full = {'kind': 'hot', 'left': 2}
    assert state(host)['flask'] == full
    host.locator('#shopDoor:visible', has_text='Drink hot tea').wait_for()
    for p in (host, guest):
        assert not state(p)['thermal']['drink']
    drink(guest)
    assert state(host)['flask'] == full and not state(host)['thermal']['drink']
    assert state(guest)['flashlight'] and not state(host)['flashlight']
    print('One beam filled both portions of the host’s flask and let the guest drink.', flush=True)

    host.click('#settings')
    host.click('#putBack')
    guest.wait_for_selector('#dawnNote[data-state=open]:not([hidden])')
    guest.keyboard.press('y')
    morning([host, guest], 2)
    after = state(host)
    assert after['phone']['crafts']['flask'] == 2 and not after.get('flask')
    for p in (host, guest):
        assert not state(p)['thermal']['drink']
        no_objectives(p)
    print('The flask survived dawn. The water and tea effect cleared.', flush=True)


def exercise(pw, friends):
    plan = station_plan()
    b, town = browser(pw)
    pages = []
    try:
        if friends:
            host = visit(town, menu=True)
            town.add_init_script("""if (self === top && /^https?:$/.test(location.protocol)) {
                const crew = new URLSearchParams(location.search).get('crew')
                if (crew) localStorage['kuznechnoe.tuesday.v2.crew.' + crew + '.pocket.v1'] ??=
                    JSON.stringify({crafts:{flask:2}})
            }""")
            with host.expect_navigation(timeout=120000):
                host.click('#menuTogether')
            host.wait_for_selector('#loading', state='detached', timeout=120000)
            host.wait_for_selector('#inviteLink')
            code = host.input_value('#inviteLink').split('#')[1]
            host.click('#readyWalk')
            guest = visit(b.new_context(), '?game=tuesday&lang=en#' + code)
            pages.extend([host, guest])
            guest.click('#joinWalk')
            until(guest, 't.waiting===2 && (t.ready & 1)')
            guest.click('#readyWalk')
            together(host, guest, plan)
        else:
            town.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                crafts:{flask:2}, food:{thermos:2, alenka:2}, slots:{alenka:'7'}})""")
            p = visit(town, '?game=tuesday&lang=en')
            pages.append(p)
            alone(p, plan)
        assert not errors, errors
    except Exception:
        for p in pages:
            s = state(p)
            print(s['x'], s['z'], s['pitchDown'], s.get('samovar'), s.get('flashlight'), s.get('flask'),
                  s.get('thermal'), p.locator('#shopDoor').text_content(), errors, flush=True)
        raise
    finally:
        b.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        exercise(pw, '--friends' in sys.argv)
