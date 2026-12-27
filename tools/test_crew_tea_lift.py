"""Ride from Bench 7 to the rim. Pass --friends for a warm guest at the other glass."""
import json
import math
import subprocess
import sys

from test_bin_route import get_up
from test_crew_carbon_door import seed
from test_crew_samovar import aim, station_plan
from test_crew_wake import morning
from test_strand import browser, errors, state, sync_playwright, take, until, visit


def plan():
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import { teaLower, teaUpper, teaLandings } from './src/teaLiftPlan.js'
        console.log(JSON.stringify({ lower: teaLower, upper: teaUpper, landings: teaLandings }))
    """], text=True))


def approach(p, lift, site, offset=0):
    glass = lift[site]
    # The guest can see the landing without standing on any of the arrival spots.
    x = glass['x'] + (1.3 if site == 'upper' else offset)
    eye = dict(x=x, z=glass['z'] + 1.5, y=glass['y'] - 1.2 + 1.77)
    aim(p, eye, glass)
    until(p, f"s.teaLift.site==='{site}' && !s.jump && !s.seated")


def learned(p):
    return p.evaluate("""() => Object.keys(localStorage).some(key =>
        key.endsWith('.pocket.v1') && JSON.parse(localStorage[key]).learned?.includes('tea-lift'))""")


def tap(p, listener=None):
    before = state(p)
    take(p, 'tap the spoon')
    until(p, 's.teaLift.knocking')
    if listener:
        until(listener, "s.teaLift.site==='upper' && s.teaLift.knocking")
        until(listener, '!s.teaLift.knocking')
    until(p, '!s.teaLift.knocking')
    after = state(p)
    assert after['teaLift']['site'] == before['teaLift']['site']
    assert math.hypot(after['x'] - before['x'], after['z'] - before['z']) < .03


def warm_up(p, station, pack=False):
    aim(p, station['host'], station['tap'])
    until(p, 's.ticketOffice.inside && !s.flashlight && !s.samovar.hot')
    p.keyboard.press('f')
    until(p, 's.flashlight && s.samovar.hot')
    if pack:
        take(p, 'fill flask with hot water')
        until(p, "s.flask?.kind==='hot' && s.flask.left===2 && !s.samovar.pouring")
        assert not state(p)['thermal']['drink']
    else:
        take(p, 'drink hot tea')
        until(p, "s.thermal.drink==='cold' && s.thermal.left>0 && !s.samovar.pouring")
    p.keyboard.press('f')
    until(p, '!s.flashlight')
    assert not learned(p)


def ride(p, lift):
    until(p, "s.teaLift.site==='lower' && s.teaLift.warm && s.phone.neural")
    assert not learned(p)
    take(p, 'ride up to the rim')
    until(p, "s.teaLift.site==='upper' && s.teaLift.arrived && !s.seated")
    s = state(p)
    assert any(math.hypot(s['x'] - at['x'], s['z'] - at['z']) < .04 for at in lift['landings']), s['teaLift']
    assert abs(s['elevation'] + 1.2 - lift['upper']['y']) < .5
    assert learned(p)
    return s


def alone(p, lift, station):
    get_up(p)
    warm_up(p, station, pack=True)
    approach(p, lift, 'lower')
    assert not state(p)['teaLift']['warm']
    tap(p)
    p.keyboard.press('f')
    until(p, 's.teaLift.lit && !s.teaLift.warm')
    tap(p)
    p.keyboard.press('f')
    until(p, '!s.teaLift.lit && !s.teaLift.warm')
    p.keyboard.press('Tab')
    p.click('[data-craft]')
    p.click('.craftLinks [data-read=flask]')
    p.click('[data-flask=drink]')
    until(p, "s.thermal.drink==='cold' && s.flask.left===1")
    p.click('#dismiss')
    ride(p, lift)
    assert state(p)['flask'] == {'kind': 'hot', 'left': 1}
    tap(p)
    print('The beam stopped halfway. One of two hot servings from the station powered the ascent.', flush=True)


def together(host, guest, lift, station):
    morning([host, guest], 1)
    approach(host, lift, 'lower')
    approach(guest, lift, 'upper')
    assert not state(guest)['phone']['neural']
    tap(host, guest)
    warm_up(guest, station)
    assert not state(host)['teaLift']['warm']
    approach(guest, lift, 'upper')
    for p in (guest, host):
        until(p, 's.teaLift.warm')
    before = state(guest)
    assert not state(host)['thermal']['drink']
    landed = ride(host, lift)
    until(guest, f"""t.players.some(q=>Math.hypot(q.x-{landed['x']}, q.y-{landed['elevation']},
                      q.z-({landed['z']})) < .05)""")
    after = state(guest)
    assert math.hypot(after['x'] - before['x'], after['z'] - before['z']) < .03
    assert after['thermal']['drink'] == 'cold' and not learned(guest)
    assert not landed['thermal']['drink']
    print('An unlinked guest warmed the upper glass and watched the host arrive without sharing the drink.', flush=True)

    host.click('#settings')
    host.click('#putBack')
    guest.wait_for_selector('#dawnNote[data-state=open]:not([hidden])')
    guest.keyboard.press('y')
    morning([host, guest], 2)
    for p in (host, guest):
        s = state(p)
        assert not s['thermal']['drink'] and not s['teaLift']['warm'] and not s['teaLift']['arrived']
    assert learned(host) and not learned(guest)
    # The previous day's #walk link can still be in the address bar.
    approach(host, lift, 'lower', offset=-.4)
    tap(host)
    print('The note stayed with the rider. Both glasses were cold again at dawn.', flush=True)


def exercise(pw, friends):
    lift, station = plan(), station_plan()
    b, town = browser(pw)
    pages = []
    try:
        if friends:
            host = visit(town, menu=True)
            seed(town, True)
            with host.expect_navigation(timeout=120000):
                host.click('#menuTogether')
            host.wait_for_selector('#loading', state='detached', timeout=120000)
            host.wait_for_selector('#inviteLink')
            code = host.input_value('#inviteLink').split('#')[1]
            host.click('#readyWalk')
            second = b.new_context()
            seed(second, False)
            guest = visit(second, '?game=tuesday&lang=en#' + code)
            pages.extend([host, guest])
            guest.click('#joinWalk')
            until(guest, 't.waiting===2 && (t.ready & 1)')
            guest.click('#readyWalk')
            together(host, guest, lift, station)
        else:
            town.add_init_script("""if (self === top && /^https?:$/.test(location.protocol)) {
                localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                    neural: true, clips: {light: 'light'}, crafts: {flask: 2}
                })
            }""")
            p = visit(town, '?game=tuesday&lang=en')
            pages.append(p)
            alone(p, lift, station)
        assert not errors, errors
    except Exception:
        for p in pages:
            s = state(p)
            print(s['x'], s['z'], s['elevation'], s['pitchDown'], s.get('teaLift'), s.get('thermal'),
                  s['phone']['neural'], p.locator('#shopDoor').text_content(), errors, flush=True)
        raise
    finally:
        b.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        exercise(pw, '--friends' in sys.argv)
