"""Walk the survey line through the binoculars. Use --friends for a helper with a light."""
import json
import math
import subprocess
import sys

from test_bin_route import get_up
from test_context_home import choose
from test_crew_carbon_door import seed
from test_crew_samovar import aim
from test_crew_wake import morning
from test_strand import browser, errors, go, state, sync_playwright, take, until, visit


def line():
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import { floor } from './tools/land.mjs'
        import { staffs, crosshair } from './src/surveyStep.js'
        const eye = ({ x, z }) => ({ x, z, y: floor(x, z) + 1.77 })
        console.log(JSON.stringify(staffs.map(p => ({ foot: eye(p.foot), target: crosshair(p, floor),
          helper: eye({x:p.x, z:p.z+2.35}) }))))
    """], text=True))


def learned(p):
    return p.evaluate("""() => Object.keys(localStorage).some(key =>
        key.endsWith('.pocket.v1') && JSON.parse(localStorage[key]).learned?.includes('sight-step'))""")


def sight(p, source, to):
    aim(p, source, to['target'])
    until(p, '!s.jump && !s.seated && !s.phone.binoculars')
    p.keyboard.press('b')
    until(p, 's.phone.binoculars')


def no_step(p):
    p.wait_for_timeout(320)
    assert p.locator('#shopDoor:visible').filter(has_text='Take one step').count() == 0


def cross(p, to):
    take(p, 'take one step')
    target = to['foot']
    until(p, f"!s.phone.binoculars && Math.hypot(s.x-{target['x']},s.z-({target['z']})) < 2.5")
    assert learned(p)
    s = state(p)
    assert s['phone']['neural'] and not s['seated']
    return dict(x=s['x'], z=s['z'], y=s['elevation'] + 1.77)


def alone(p, sites):
    get_up(p)
    source = sites[0]['foot']
    for i in [1, 2, 3, 2, 1, 0]:
        target = sites[i]
        sight(p, source, target)
        length = math.hypot(source['x'] - target['foot']['x'], source['z'] - target['foot']['z'])
        if length > 100:
            no_step(p)
            p.locator('#shade .rangeMark:visible').first.wait_for()
            for _ in range(4):
                p.keyboard.press('=')
        source = cross(p, target)
    print('Six steps along the real line. The long measurement in both directions required zoom.', flush=True)


def together(host, guest, sites):
    morning([host, guest], 1)
    start, far = sites[2:]
    aim(guest, far['helper'], far['target'])
    sight(host, start['foot'], far)
    no_step(host)
    guest.keyboard.press('f')
    host.locator('#shopDoor:visible').filter(has_text='Take one step').wait_for()
    guest.keyboard.press('f')
    host.locator('#shopDoor:visible').filter(has_text='Take one step').wait_for(state='hidden')
    assert not learned(host)
    guest.keyboard.press('f')
    arrived = cross(host, far)
    until(guest, f"t.players.some(q=>Math.hypot(q.x-{arrived['x']}, q.z-({arrived['z']}))<.05)")
    g = state(guest)
    assert not learned(guest) and not g['phone']['neural']
    assert math.hypot(g['x'] - arrived['x'], g['z'] - arrived['z']) >= 1
    print('A helper supplied focus across the cut. Only the passenger moved and made a note.', flush=True)

    # A live workbench is shared, but its tooling is personal. An old
    # choice cannot switch the recorder back on or alter either player's gear.
    go(host, 948, -1523.15, 947, -1524, 32)
    take(host, 'start the recorder')
    until(guest, 's.strand.survey')
    go(guest, 948.38, -1524.24, 947, -1524, 31)
    panel = choose(guest)
    assert 'Etch the lenses' in panel.inner_text()
    take(host, 'stop the recorder')
    until(guest, '!s.strand.survey')
    panel.locator('[data-intent=retrofit]').click()
    until(guest, '!s.strand.survey && !s.sighted')
    take(host, 'start the recorder')
    until(guest, 's.strand.survey')
    choose(guest).locator('[data-intent=retrofit]').click()
    until(guest, "s.strand.survey && s.sighted && !s.phone.learned.includes('measured')")
    until(host, 's.strand.survey && !s.sighted')
    print('A stopped recorder rejected an old choice. Restarting let only the guest etch their lenses.', flush=True)


def exercise(pw, friends):
    sites = line()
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
            together(host, guest, sites)
        else:
            town.add_init_script("""if (self === top && /^https?:$/.test(location.protocol)) {
                localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                    neural: true, fitted: ['lens'], clips: {lens: 'lens'}
                })
            }""")
            p = visit(town, '?game=tuesday&lang=en')
            pages.append(p)
            alone(p, sites)
        assert not errors, errors
    except Exception:
        for page in pages:
            s = state(page)
            print(s['x'], s['z'], s['elevation'], s.get('pitchDown'), s.get('fov'), s['phone'].get('held'),
                  s['phone']['neural'], page.locator('#shopDoor').text_content(), errors, flush=True)
        raise
    finally:
        b.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        exercise(pw, '--friends' in sys.argv)
