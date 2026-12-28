"""From the study recipe to four slices. Only the pavement note layout is fixed."""
import json
import subprocess
import sys

from playwright.sync_api import TimeoutError, sync_playwright
from story_crew import saved, story_crew
from test_crew_breakfast import at
from test_home_print import printed, recipe
from test_strand import go, state, take, until
from test_thread_line import sleep


def kitchen():
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import { stove, serving, hob } from './src/cooking.js'
        import { spot } from './src/teaPlan.js'
        console.log(JSON.stringify([spot([stove[0], -4.6]),spot(serving.pan,hob + .03)]))
    """], text=True))


def outing(p):
    assert state(p)['phone']['roubles'] == 0
    p.evaluate("location.hash='walk=61.12222077,29.88239896,0,61.6,65'")
    take(p, 'pick up 5,000')
    until(p, 's.phone.roubles===5000')
    go(p, 1190.184, 55.199, 1190.184, 54.599, 68.68)
    take(p, 'flour')
    until(p, "s.food.held==='muka' && s.phone.roubles===4916")
    assert saved(p)['food']['muka'] == 3
    go(p, 1131.61, 83.3, 1130.194, 83.474, 46.3)
    for n in [3, 6]:
        take(p, 'pick blueberries')
        until(p, f's.forage.blueberries==={n}')
    print('From an empty wallet to flour at Solnishko and six wild berries.', flush=True)


def inspect(p, by_pan):
    p.keyboard.press('r')
    panel = p.locator('[data-inspection][data-item=blueberries]')
    panel.wait_for()
    p.keyboard.press('c')
    flour = panel.locator('[data-pair=muka]')
    flour.wait_for()
    if by_pan:
        assert flour.is_enabled()
        flour.click()
        assert '4 slices' in panel.locator('.combineShade [role=status]').inner_text()
        panel.locator('[data-join]').click()
    else:
        assert flour.is_disabled() and 'stove' in flour.inner_text()
        p.keyboard.press('Escape')
        p.keyboard.press('r')
    panel.wait_for(state='detached')


def bake(p, combine=True):
    inspect(p, False)
    at(p, *kitchen())
    until(p, "s.kitchen.offer?.dish==='home-pie'")
    if combine:
        inspect(p, True)
    else:
        take(p, 'bake a blueberry pie')
    until(p, "s.kitchen.pot?.dish==='home-pie'")
    assert saved(p)['food']['muka'] == 2
    assert state(p)['forage']['blueberries'] == 0
    until(p, "s.kitchen.pot?.ready && s.kitchen.pot.pieces===4")
    for left in [3, 2, 1, 0]:
        take(p, 'slice of blueberry pie')
        until(p, f"(s.kitchen.pot?.pieces ?? 0)==={left} && s.food.held==='home-pie'")
        assert saved(p)['food']['home-pie'] == (4-left) * 3
    assert not saved(p).get('pie')
    assert not state(p)['phone'].get('claim') and not state(p)['apartment']['printer']
    assert p.locator('#questTracker').is_hidden()
    print('One pie, four separate slices. No address, fax or objective.', flush=True)


def share(cook, friend):
    # Meet in the living room with room for both hands, clear of the stove.
    a, b = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import { grandmaStops as p } from './src/grandmaPaths.js'
        console.log(JSON.stringify([p.cactus, p.chest]))
    """], text=True))
    at(friend, b, {**a, 'y': a['y'] + 1.25})
    at(cook, a, {**b, 'y': b['y'] + 1.25})
    take(cook, 'give a slice of blueberry pie')
    until(friend, "s.food.held==='home-pie'")
    assert saved(cook)['food']['home-pie'] == 9
    assert saved(friend)['food']['home-pie'] == 3
    at(cook, *kitchen())
    print('One piece for the guest, three left with the cook.', flush=True)


def give(p, cook=None):
    # Grandma follows her own routine during the shopping trip. Approach
    # along a free aisle, and try the next one if she turns the corner.
    for _ in range(6):
        g = state(p)['grandma']
        place = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
            import { grandmaSees, grandmaStops } from './src/grandmaPaths.js'
            const g = JSON.parse(process.argv[1])
            const score = a => Math.abs(Math.hypot(a.x - g.x, a.z - g.z) - 1.28)
            const approaches = Object.values(grandmaStops).filter(a => score(a) < .92 && grandmaSees(a,g))
            console.log(JSON.stringify(approaches.sort((a,b) => score(a) - score(b))[0] ?? null))
        """, json.dumps(g)], text=True))
        if not place:
            p.wait_for_timeout(300)
            continue
        at(p, place, {**g, 'y': g['y'] + 1.31})
        try:
            p.wait_for_function("JSON.parse(render_game_to_text()).grandma.offer==='pie'", timeout=1800)
            break
        except TimeoutError:
            continue
    else:
        raise AssertionError((state(p)['grandma'], p.locator('#shopDoor').inner_text()))
    take(p, 'give grandma a slice')
    until(p, "s.grandma.act==='taste' && !s.grandma.offer")
    if cook:
        until(cook, "s.grandma.act==='taste'")
        assert saved(cook)['food']['home-pie'] == 9 and not saved(cook).get('gaveCorner')
    assert saved(p).get('food', {}).get('home-pie', 0) == (0 if cook else 9)
    assert saved(p).get('gaveCorner') and not saved(p).get('visits')
    assert p.locator('#questTracker').is_hidden()
    until(p, "s.grandma.act!=='taste'")
    print('Grandma finished a corner. No dialogue or quest.', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        with story_crew(pw, {'noteSeed': 136}, {} if '--friends' in sys.argv else None) as pages:
            p = pages[0]
            recipe(p)
            printed(p, 'I get a corner!')
            outing(p)
            bake(p, '--hand' not in sys.argv)
            if len(pages) > 1:
                share(p, pages[1])
                give(pages[1], p)
            else:
                give(p)
                sleep(p, 2)
                assert not (saved(p).get('food', {}).keys() & {'home-pie', 'muka'})
                assert not saved(p).get('gaveCorner')
                assert state(p)['phone']['roubles'] == 4916
                print('The shopping expired overnight. The change stayed in the wallet.')
