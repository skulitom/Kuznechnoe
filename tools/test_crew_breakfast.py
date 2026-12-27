"""Take turns at Grandma's shared table, then wake to a fresh breakfast. Pass --four for a full crew."""
import json
import math
import subprocess
import sys

from test_crew_wake import morning
from test_strand import browser, errors, state, sync_playwright, take, until, visit


def table_plan():
    # Approach the table between the counter and the bench. Aim at the actual model positions.
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import { breakfastPlaces, spot, tableTop } from './src/teaPlan.js'
        console.log(JSON.stringify(breakfastPlaces.map(({cup, bun}, i) => ({
            approach: spot([1.95, -4.4 - .08 * i]),
            cup: spot(cup, tableTop + .06), bun: spot(bun, tableTop + .035),
        }))))
    """], text=True))


def at(p, place, target=None):
    x, z = place['x'], place['z']
    yaw = pitch = 0
    if target:
        dx, dz = target['x'] - x, target['z'] - z
        yaw = math.degrees(math.atan2(dx, -dz)) % 360
        pitch = math.degrees(math.atan2(place['y'] + state(p)['eyeHeight'] - target['y'], math.hypot(dx, dz)))
    p.evaluate("h => {location.hash=h}", f'walk={61.123-z/111430:.8f},{29.86+x/53890:.8f},{yaw:.3f},{pitch:.3f},65,25')
    until(p, f'Math.hypot(s.x-{x},s.z-{z})<.03 && !s.seated && Math.abs(s.pitchDown-{pitch})<.1')


def check_table(pages, expected):
    settings = json.dumps(expected, separators=(',', ':'))
    for p in pages:
        until(p, f"t.status==='connected' && JSON.stringify(s.tea.settings)==='{settings}'")
        s = state(p)
        mine = expected[s['together']['slot']]
        assert s['tea'].get('breakfast', 0) == mine, s['tea']
        for item, bit in [('home-tea', 1), ('vatrushka', 2)]:
            assert s['food']['bag'].get(item, 0) == (0 if mine & bit else 4), s['food']['bag']


def breakfast(pages, plan):
    fresh = [None] * 4
    for p in pages:
        fresh[state(p)['together']['slot']] = 3
    assert fresh.count(3) == len(pages)
    remaining = fresh.copy()
    check_table(pages, remaining)
    # A guest goes first so the host must see a remote change before taking anything.
    for p in reversed(pages):
        start = state(p)
        slot = start['together']['slot']
        place = plan[slot]
        for target, action, prompt, bit in [('cup', 'take', 'take your tea', 1), ('bun', 'bun', 'curd bun', 2)]:
            at(p, place['approach'], place[target])
            until(p, f"s.apartment?.room==='kitchen' && s.tea.offer?.act==='{action}'")
            take(p, prompt)
            remaining[slot] &= ~bit
            check_table(pages, remaining)
        print(f'Walker {slot + 1} collected both servings. All tables agree.', flush=True)
        at(p, start)
    return fresh


def exercise(pw, count):
    plan = table_plan()
    b, town = browser(pw)
    pages = []
    try:
        host = visit(town, menu=True)
        with host.expect_navigation(timeout=120000):
            host.click('#menuTogether')
        host.wait_for_selector('#loading', state='detached', timeout=120000)
        host.wait_for_selector('#inviteLink')
        if count == 4:
            host.click('[data-size="4"]')
        code = host.input_value('#inviteLink').split('#')[1]
        host.click('#readyWalk')
        pages.append(host)
        for _ in range(count - 1):
            guest = visit(b.new_context(), '?game=tuesday&lang=en#' + code)
            guest.click('#joinWalk')
            until(guest, f't.waiting==={count} && (t.ready & 1)')
            guest.click('#readyWalk')
            pages.append(guest)
        morning(pages, 1)
        fresh = breakfast(pages, plan)
        host.click('#settings')
        host.click('#putBack')
        for guest in pages[1:]:
            guest.wait_for_selector('#dawnNote[data-state=open]:not([hidden])')
            guest.keyboard.press('y')
        morning(pages, 2)
        check_table(pages, fresh)
        assert not errors, errors
        print('Fresh servings for each walker on the second morning.', flush=True)
    except Exception:
        for p in pages:
            s = state(p)
            print('Walker', s['together']['slot'], s['x'], s['z'], s['heading'], s['pitchDown'],
                  s['tea'], s['food']['bag'], p.locator('#shopDoor').text_content(), errors, flush=True)
        raise
    finally:
        b.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        exercise(pw, 4 if '--four' in sys.argv else 2)
