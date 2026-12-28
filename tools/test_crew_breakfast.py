"""Take turns at Grandma's table, then wake to a fresh breakfast. Use --four for a full crew,
--seasons to have the host switch to winter before anyone eats."""
import json
import math
import subprocess
import sys

from test_breakfast import fit_dial, turn_dial
from test_crew_wake import morning
from test_strand import browser, errors, state, sync_playwright, take, until, visit

meals = {'Summer': ('home-pancakes', 'take your pancakes', 5), 'Winter': ('home-olivier', 'take your olivier salad', 6)}


def table_plan():
    # Approach the table between the counter and the bench. Aim at the actual model positions.
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import { breakfastPlaces, spot, tableTop } from './src/teaPlan.js'
        console.log(JSON.stringify(breakfastPlaces.map(({cup, meal}, i) => ({
            approach: spot([1.95, -4.4 - .08 * i]),
            cup: spot(cup, tableTop + .06), meal: spot(meal, tableTop + .035),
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
    until(p, f'Math.hypot(s.x-{x},s.z-{z})<.03 && !s.seated && Math.abs(s.pitchDown-({pitch}))<.1')


def check_table(pages, expected, season):
    dish, _, portions = meals[season]
    settings = json.dumps(expected, separators=(',', ':'))
    for p in pages:
        until(p, f"t.status==='connected' && s.season==='{season}' && JSON.stringify(s.tea.settings)==='{settings}'")
        s = state(p)
        mine = expected[s['together']['slot']]
        assert s['tea'].get('breakfast', 0) == mine, s['tea']
        if mine & 2:
            assert s['tea']['dish'] == dish, s['tea']
        for item, bit, count in [('home-tea', 1, 4), (dish, 2, portions)]:
            assert s['food']['bag'].get(item, 0) == (0 if mine & bit else count), s['food']['bag']


def by_kettle(pages):
    for p in pages:
        until(p, "s.grandma.stop==='kettle' && s.grandma.act==='spoon'")
        s = state(p)
        g = s['grandma']
        assert math.hypot(s['x'] - g['x'], s['z'] - g['z']) > 2
    print('The sleepers have room and Grandma has her own glass by the kettle.', flush=True)


def interrupt(pages, approach):
    guest = pages[-1]
    g = state(guest)['grandma']
    at(guest, approach, {**g, 'y': g['y'] + 1.31})
    until(guest, "s.grandma.act==='spoon' && s.watch.time==='06:14'")
    guest.keyboard.press('v')
    for p in pages:
        until(p, "s.grandma.act==='wave'")
        assert not state(p)['grandma']['visits']
    print('The last guest waved. Everyone saw her leave her tea to wave back.', flush=True)


def breakfast(pages, plan, season):
    fresh = [None] * 4
    for p in pages:
        fresh[state(p)['together']['slot']] = 3
    assert fresh.count(3) == len(pages)
    remaining = fresh.copy()
    check_table(pages, remaining, 'Summer')
    if season == 'Winter':
        until(pages[0], 's.dial.mine===3')
        for guest in pages[1:]:
            until(guest, 's.dial.mine===-1')
        turn_dial(pages[0], 3)
        check_table(pages, remaining, season)
    _, meal_prompt, _ = meals[season]
    # A guest goes first so the host must see a remote change before taking anything.
    for p in reversed(pages):
        start = state(p)
        slot = start['together']['slot']
        place = plan[slot]
        for target, action, prompt, bit in [('cup', 'take', 'take your tea', 1), ('meal', 'meal', meal_prompt, 2)]:
            at(p, place['approach'], place[target])
            until(p, f"s.apartment?.room==='kitchen' && s.tea.offer?.act==='{action}'")
            take(p, prompt)
            remaining[slot] &= ~bit
            check_table(pages, remaining, season)
        print(f'Walker {slot + 1} collected both servings. All tables agree.', flush=True)
        at(p, start)
    return fresh


def exercise(pw, count, season):
    plan = table_plan()
    b, town = browser(pw)
    pages = []
    try:
        host = visit(town, menu=True)
        if season == 'Winter':
            fit_dial(town)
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
        by_kettle(pages)
        fresh = breakfast(pages, plan, season)
        host.click('#settings')
        host.click('#putBack')
        for guest in pages[1:]:
            guest.wait_for_selector('#dawnNote[data-state=open]:not([hidden])')
            guest.keyboard.press('y')
        morning(pages, 2)
        by_kettle(pages)
        check_table(pages, fresh, season)
        interrupt(pages, plan[0]['approach'])
        assert not errors, errors
        print(f'{season} · Fresh servings for each walker on the second morning.', flush=True)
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
        exercise(pw, 4 if '--four' in sys.argv else 2, 'Winter' if '--seasons' in sys.argv else 'Summer')
