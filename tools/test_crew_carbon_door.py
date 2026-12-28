"""Try both sides of the carbon door. Pass --friends for a guest holding the light."""
import json
import math
import subprocess
import sys

from test_bin_route import get_up
from test_crew_breakfast import at
from test_crew_wake import morning
from test_strand import browser, errors, go, state, sync_playwright, take, until, visit


def seed(context, linked):
    save = dict(neural=linked, noticedRepeat=True, learned=['door-sketch'], clips={'light': 'light'},
                claim={'stage': 'sent', 'mark': 'pine'} if linked else {'stage': 'return', 'mark': 'fish'})
    context.add_init_script("""if (self === top && /^https?:$/.test(location.protocol)) {
        const crew = new URLSearchParams(location.search).get('crew') || location.hash.split('~')[1]
        const prefix = 'kuznechnoe.tuesday.v2.' + (crew ? 'crew.' + crew + '.' : '')
        localStorage[prefix + 'pocket.v1'] ??= JSON.stringify(%s)
    }""" % json.dumps(save))


def plan():
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import { carbonDoors } from './src/carbonDoor.js'
        import { spot } from './src/teaPlan.js'
        import { stairBay, stairPoint } from './src/stairPlan.js'
        const [x, z] = stairPoint(-.78, 1.31)
        const [hall, porch] = carbonDoors
        console.log(JSON.stringify({
            hall: hall.at, porch: porch.at, host: spot([4.60, -.25]), guest: spot([4.94, .59]),
            outside: {x, z, y: stairBay.sill}
        }))
    """], text=True))


def check_side(p, side):
    upstairs = side == 'hall'
    until(p, f"s.stairwell.step==={24 if upstairs else 0} && !s.seated && !s.jump")
    s = state(p)
    assert s['apartment']['room'] == ('hall' if upstairs else None), s['apartment']
    assert not s['apartment']['deskLamp'], s['apartment']
    assert not s['mapper']['mine'] and not s['mapper']['opens'], s['mapper']
    return s


def tap(p, side, prompt='knock'):
    # Let the previous answer finish, even if the inventory was opened during it.
    until(p, 's.apartment.carbonTap===null')
    before = check_side(p, side)
    take(p, prompt)
    until(p, f"s.apartment.carbonTap==='{side}'")
    after = check_side(p, side)
    assert math.hypot(after['x'] - before['x'], after['z'] - before['z']) < .03


def cross(p, doors, target, torch):
    take(p, 'step through to the ' + target)
    s = check_side(p, target)
    tab = doors[target]
    assert math.hypot(s['x'] - tab['x'], s['z'] - tab['z']) < 3.8
    assert s['flashlight'] is torch and s['phone']['neural'], s['apartment']
    assert s['phone']['claim']['mark'] == 'pine'
    p.wait_for_function("""() => Object.keys(localStorage).some(key =>
        key.endsWith('.pocket.v1') && JSON.parse(localStorage[key]).archive?.includes('carbon-door'))""")


def alone(p, doors):
    get_up(p)
    at(p, doors['host'], doors['hall'])
    until(p, 's.apartment.carbonDoor===null && !s.flashlight')
    tap(p, 'hall')
    p.keyboard.press('f')
    until(p, "s.flashlight && s.apartment.carbonDoor==='hall'")
    cross(p, doors, 'porch', True)

    # A new ground-level walk link faces the outside tab, with the light off.
    start, tab = doors['outside'], doors['porch']
    distance = math.hypot(start['x'] - tab['x'], start['z'] - tab['z'])
    pitch = math.degrees(math.atan2(start['y'] + state(p)['eyeHeight'] - tab['y'], distance))
    go(p, start['x'], start['z'], tab['x'], tab['z'], pitch)
    until(p, 's.apartment.carbonDoor===null && !s.flashlight')
    tap(p, 'porch')
    p.keyboard.press('f')
    until(p, "s.flashlight && s.apartment.carbonDoor==='porch'")

    p.keyboard.press('i')
    p.click('[data-wear=ear] summary')
    p.click('[data-wear=ear] [data-clip=""]')
    until(p, '!s.phone.neural && s.phone.linked')
    p.click('#dismiss')
    tap(p, 'porch', 'pull the tab')
    p.keyboard.press('i')
    p.locator('.slot[data-item=token]').click(button='right')
    p.click('.itemMenu [data-clip=token]')
    until(p, 's.phone.neural')
    p.click('#dismiss')
    cross(p, doors, 'hall', True)
    print('Both dark tabs answered. The lit route needed the worn chip and preserved the torch.', flush=True)


def together(host, guest, doors):
    morning([host, guest], 1)
    for p, place in [(host, 'host'), (guest, 'guest')]:
        at(p, doors[place], doors['hall'])
        until(p, 's.apartment.carbonDoor===null && !s.flashlight')
    guest.keyboard.press('f')
    for p in (guest, host):
        until(p, "s.apartment.carbonDoor==='hall'")
    tap(guest, 'hall', 'pull the tab')
    guest.keyboard.press('f')
    until(host, 's.apartment.carbonDoor===null')
    tap(host, 'hall')
    guest.keyboard.press('f')
    until(host, "s.apartment.carbonDoor==='hall' && !s.flashlight")
    cross(host, doors, 'porch', False)
    landed = state(host)
    until(guest, f"""t.players.some(q=>Math.hypot(q.x-{landed['x']}, q.y-{landed['elevation']},
                     q.z-{landed['z']}) < .05)""")
    s = check_side(guest, 'hall')
    assert s['flashlight'] and not s['phone']['hasToken'] and not s['phone']['neural']
    assert s['phone']['claim']['mark'] == 'fish'
    print('The guest lit the tab and saw the host arrive outside. Both kept their own mark.', flush=True)


def exercise(pw, friends):
    doors = plan()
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
            together(host, guest, doors)
        else:
            seed(town, True)
            p = visit(town, '?game=tuesday&lang=en')
            pages.append(p)
            alone(p, doors)
        assert not errors, errors
    except Exception:
        for p in pages:
            s = state(p)
            print(s['x'], s['z'], s['stairwell'], s['apartment'], s['flashlight'], s['phone']['neural'],
                  p.locator('#shopDoor').text_content(), errors, flush=True)
        raise
    finally:
        b.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        exercise(pw, '--friends' in sys.argv)
