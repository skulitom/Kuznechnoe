"""Open the press stop from the walk, leave and use both ways back."""
import json
import subprocess

from story_crew import story_crew
from test_crew_press_siding import use
from test_crew_samovar import aim
from test_strand import go, state, sync_playwright, until


def sites():
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import { pressLandings, pressMachine, pressPoint } from './src/pressSidingPlan.js'
        const spot = pressLandings(1)[0]
        console.log(JSON.stringify({ spot:{ ...spot, y:spot.y + 1.77 },
          lever:pressPoint(pressMachine,.4,1.24,.294) }))
    """], text=True))


def trip(p, place):
    target = place['spot']
    assert p.locator('#pin-press').count() == 0
    aim(p, target, place['lever'])
    use(p, 'print')
    until(p, 's.pressSiding.printed')
    assert p.locator('#pin-press').count() == 1
    for pin in [True, False]:
        # Vary the heading so the second visit changes the URL hash too.
        go(p, 797.46, 1088.534, 798.46, 1088.534 if pin else 1089.534, 0)
        if pin:
            p.keyboard.press('m')
            until(p, "s.mode==='map'")
            for _ in range(10):
                if p.locator('#pin-press:visible').count():
                    break
                p.keyboard.press('-')
                p.wait_for_timeout(180)
            p.click('#pin-press[data-teleport]')
            p.click('#returnHere')
        else:
            p.keyboard.press('i')
            p.click('[data-today]')
            p.click('[data-return=press]')
        until(p, f"s.mode==='walk' && !s.phone.page && Math.hypot(s.x-{target['x']},s.z-{target['z']})<.2")
        until(p, "s.pressSiding.act==='print'")
        assert not state(p)['pressSiding']['riding']
    print('Both the personal map and the phone brought the printer back within reach.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        with story_crew(pw, dict(neural=True, food={'karta': 1})) as crew:
            trip(crew[0], sites())
