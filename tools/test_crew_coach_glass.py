"""Follow an impression through dawn. Pass --friends to breathe on the other side of the glass."""
import json
import math
import subprocess
import sys

from test_bin_route import get_up
from test_crew_samovar import aim
from test_crew_wake import morning
from test_railway_lead import today
from test_strand import browser, errors, go, state, sync_playwright, take, until, visit


def seed(context, mark):
    save = dict(neural=True, issued=True, railway=3, claim={'stage': 'sent', 'mark': mark})
    context.add_init_script("""if (self === top && /^https?:$/.test(location.protocol)) {
        const crew = new URLSearchParams(location.search).get('crew') || location.hash.split('~')[1]
        const prefix = 'kuznechnoe.tuesday.v2.' + (crew ? 'crew.' + crew + '.' : '')
        localStorage[prefix + 'pocket.v1'] ??= JSON.stringify(%s)
    }""" % json.dumps(save))


def plan():
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import { coachGlass } from './src/coachGlassPlan.js'
        import { datum, deck, express, railLocal, railPoint } from './src/stationPlan.js'
        const [u] = railLocal(coachGlass.x, coachGlass.z)
        function approach(w) {
            const [x, z] = railPoint(u, w)
            return {x, z, y: datum + deck + 1.77}
        }
        console.log(JSON.stringify({ pane: coachGlass, outside: approach(.92), inside: approach(express.w) }))
    """], text=True))


def approach(p, glass, side):
    aim(p, glass[side], glass['pane'])
    until(p, f"s.coachGlass.side==='{side}' && !s.seated && !s.jump")


def check_pass(p, label):
    p.keyboard.press('i')
    p.click('.slot[data-item=papers]')
    p.click('[data-variant=railTicket] [data-examine]')
    sheet = p.locator('.looseSheet > svg')
    assert 'Lifetime rail pass' in sheet.text_content()
    p.keyboard.press('f')
    p.wait_for_selector('[data-paper-side=back]')
    reverse = sheet.text_content()
    assert 'COACH 01' in reverse and 'SEAT 7–20' in reverse and label in reverse, reverse
    p.keyboard.press('Escape')
    p.wait_for_selector('[data-inspection]', state='detached')
    p.click('#dismiss')


def breathe(p, other=None):
    take(p, 'breathe on glass')
    until(p, 's.coachGlass.mist')
    if other:
        until(other, 's.coachGlass.mist')
    until(p, '!s.coachGlass.touching && s.coachGlass.mist')


def both_mornings(host, glass, guest=None):
    if guest:
        morning([host, guest], 1)
        approach(guest, glass, 'inside')
    else:
        get_up(host)
        check_pass(host, 'Passengers · 1')
    approach(host, glass, 'outside')
    assert state(host)['coachGlass']['print'] == 0
    if guest:
        breathe(guest, host)
    else:
        breathe(host)
    take(host, 'leave a handprint')
    until(host, 's.coachGlass.print===1 && !s.coachGlass.touching')
    if guest:
        assert state(guest)['coachGlass']['print'] == 0
    print('The first impression stayed with the passenger on the platform.', flush=True)

    host.click('#settings')
    host.click('#putBack')
    if guest:
        guest.wait_for_selector('#dawnNote[data-state=open]:not([hidden])')
        guest.keyboard.press('y')
        morning([host, guest], 2)
        assert state(guest)['coachGlass']['print'] == 0
        approach(guest, glass, 'outside')
    else:
        until(host, 's.watch.day===2 && s.seated && s.lying')
        get_up(host)
    until(host, 's.coachGlass.print===2 && !s.coachGlass.mist')
    approach(host, glass, 'inside')
    breathe(host, guest)
    take(host, 'match the handprint')
    until(host, 's.coachGlass.print===3 && !s.coachGlass.touching')
    assert not state(host)['coachGlass']['reservation']
    if guest:
        s = state(guest)
        assert s['coachGlass']['print'] == 0 and s['phone']['claim']['mark'] == 'fish'
        assert state(host)['phone']['claim']['mark'] == 'pine'
        print('Breath crossed the window both ways. The prints and pass stayed personal.', flush=True)
    else:
        check_pass(host, 'RETURN STUB')


def station_trip(p):
    today(p)
    p.click('[data-rail][data-return=station]')
    until(p, "s.mode==='walk' && !s.phone.page && Math.hypot(s.x-797.46,s.z-1088.534)<=2.1")


def ride(p, glass):
    # Dry, level ground by the quarry scales. This walk has no map.
    go(p, 573, -1481, 578, -1488, 16)
    before = state(p)
    assert not before['mapper']['mine']
    station_trip(p)
    stub = state(p)['coachGlass']['reservation']
    assert stub and math.hypot(stub['x'] - before['x'], stub['z'] - before['z']) < .05, stub
    check_pass(p, 'From the platform')
    p.click('#settings')
    p.click('#putBack')
    until(p, 's.watch.day===3 && s.seated && s.lying')
    get_up(p)
    check_pass(p, 'Until dawn')
    go(p, 1206.25, 86.5, 1209, 85, 10)
    station_trip(p)
    assert state(p)['coachGlass']['reservation'] == {**stub, 'overnight': True}
    print('A morning trip from home left the original reservation intact.', flush=True)
    approach(p, glass, 'outside')
    take(p, 'take the return train')
    until(p, 's.coachGlass.used && !s.coachGlass.reservation && Math.hypot(s.x-573,s.z+1481)<.1')
    check_pass(p, 'USED')
    station_trip(p)
    assert not state(p)['coachGlass']['reservation']
    print('The pass kept the boarding spot and returned once. A second trip gave no new stub.', flush=True)


def exercise(pw, friends):
    glass = plan()
    b, town = browser(pw)
    pages = []
    try:
        if friends:
            host = visit(town, menu=True)
            seed(town, 'pine')
            with host.expect_navigation(timeout=120000):
                host.click('#menuTogether')
            host.wait_for_selector('#loading', state='detached', timeout=120000)
            host.wait_for_selector('#inviteLink')
            code = host.input_value('#inviteLink').split('#')[1]
            host.click('#readyWalk')
            second = b.new_context()
            seed(second, 'fish')
            guest = visit(second, '?game=tuesday&lang=en#' + code)
            pages.extend([host, guest])
            guest.click('#joinWalk')
            until(guest, 't.waiting===2 && (t.ready & 1)')
            guest.click('#readyWalk')
            both_mornings(host, glass, guest)
        else:
            seed(town, 'pine')
            p = visit(town, '?game=tuesday&lang=en')
            pages.append(p)
            both_mornings(p, glass)
            ride(p, glass)
        assert not errors, errors
    except Exception:
        for p in pages:
            s = state(p)
            print(s['x'], s['z'], s['pitchDown'], s.get('coachGlass'), s['phone']['neural'],
                  p.locator('#shopDoor').text_content(), errors, flush=True)
        raise
    finally:
        b.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        exercise(pw, '--friends' in sys.argv)
