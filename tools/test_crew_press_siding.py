"""Ride the loaded train to the press. --friends lets a second player call it and stay behind."""
import json
import math
import subprocess
import sys

from story_crew import saved
from test_bin_route import tune_tv
from test_crew_load_hatch import scratch, wagon_plan
from test_crew_samovar import aim
from test_crew_wake import morning
from test_strand import browser, errors, state, sync_playwright, take, until, visit


def plan():
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import { pressBoard, pressExit, pressLandings, pressPoint } from './src/pressSidingPlan.js'
        import { controls } from './src/roomProof.js'
        function site(at, direction) {
            const landings = pressLandings(direction)
            const eye = x => pressPoint(at, x, 1.77 + (at === pressBoard ? .165 : 0), 1.08)
            return {bell:pressPoint(at,.45,1.35,-.21), host:eye(.45), guest:eye(-.65), landings, lever:controls.lever}
        }
        console.log(JSON.stringify([site(pressBoard,-1), site(pressExit,1)]))
    """], text=True))


def distance(a, b):
    return math.hypot(a['x'] - b['x'], a['z'] - b['z'])


def use(p, act):
    until(p, f"s.pressSiding?.act==='{act}'")
    p.keyboard.press('e')


def wait_for_train(p, direction):
    cargo = 'gravel' if direction == 1 else 'empty'
    until(p, f"s.pressSiding.direction==={direction} && s.pressSiding.phase==='boarding' && "
             f"s.freight?.cargo==='{cargo}' && !s.freight.speed && !s.pressSiding.riding")


def look_while_moving(p, before):
    # Walking gets you up from a bench. On a moving wagon the view must still turn.
    p.keyboard.down('w')
    p.keyboard.down('l')
    try:
        until(p, f"(s.heading-{before['heading']}+360)%360>14 && (s.heading-{before['heading']}+360)%360<120")
    finally:
        p.keyboard.up('l')
        p.keyboard.up('w')
    after = state(p)
    assert after['seated'] and after['pressSiding']['riding']
    assert distance(after, before) > 1 and 20 < distance(after, after['freight']) < 29
    print('Looking right worked. Walking forward kept the rider aboard.', flush=True)


def journey(host, route, direction, guest=None):
    departure = state(host)['watch']['day']
    start, destination = route if direction == 1 else reversed(route)
    aim(host, start['host'], start['bell'])
    if guest:
        aim(guest, start['guest'], start['bell'])
        until(host, "s.pressSiding.act==='ring'")
        observer = state(guest)
    use(guest or host, 'ring')
    wait_for_train(host, direction)
    if guest:
        wait_for_train(guest, direction)
    use(host, 'board')
    until(host, 's.pressSiding.riding')
    if not guest and direction == 1:
        use(host, 'down')
        until(host, '!s.pressSiding.riding')
        assert not state(host)['pressSiding']['visited']
        use(host, 'board')
        until(host, 's.pressSiding.riding')
        print('Stepped down and boarded again while the wagons were stationary.', flush=True)
    origin = state(host)
    until(host, f"s.pressSiding.phase==='rolling' && s.pressSiding.riding && s.freight?.speed>0 && "
                f"Math.hypot(s.x-{origin['x']},s.z-{origin['z']})>100")
    halfway = state(host)
    assert halfway['pressSiding']['act'] != 'down'
    # The rider travels on the first wagon, a locomotive and half a wagon behind the buffers.
    assert 20 < distance(halfway, halfway['freight']) < 29
    assert distance(halfway, destination['bell']) > 50
    if guest:
        until(guest, f"s.pressSiding.phase==='rolling' && !s.pressSiding.riding && "
                     f"t.players.some(q=>q.y>s.elevation+2 && Math.hypot(q.x-{origin['x']},q.z-{origin['z']})>80)")
    elif direction == 1:
        look_while_moving(host, halfway)
    print('Travelling with the', halfway['freight']['cargo'], 'wagons.', flush=True)
    until(host, f"!s.pressSiding.riding && !s.seated && !s.jump && "
                f"Math.hypot(s.x-{destination['bell']['x']},s.z-{destination['bell']['z']})<10")
    landed = state(host)
    assert any(distance(landed, at) < .08 for at in destination['landings']), landed['pressSiding']
    assert landed['pressSiding']['visited'] and landed['watch']['day'] == departure
    if guest:
        until(guest, f"t.players.some(q=>Math.hypot(q.x-{landed['x']},q.z-{landed['z']})<.08)")
        assert distance(observer, state(guest)) < .08


def print_sample(host, guest=None):
    assert not state(host)['pressSiding']['printed']
    use(host, 'print')
    until(host, 's.pressSiding.printed')
    printed = state(host)
    assert printed['pressSiding']['mark'] == (guest is None)
    assert printed['pressSiding']['blank'] and not printed['pressSiding'].get('proof')
    if guest:
        other = state(guest)['pressSiding']
        assert not other['visited'] and not other['printed'] and not other['riding']
        print('The guest called one train and watched the rider arrive. Only the rider printed.', flush=True)
    else:
        assert printed['loadHatch']['pending']
        print('The press picked up the engraving before the first dawn.', flush=True)


def address_later(p, destination, engraving):
    # The same stone and lever may learn a destination. Neither gets the
    # address from the train ride, or a first walk back into the study.
    assert {'blank-granite', 'blank-press'} <= set(saved(p)['learned'])
    assert not {'day-press', 'granite'}.intersection(saved(p)['learned'])
    tune_tv(p)
    assert not state(p)['phone'].get('neural')
    wagon = wagon_plan()
    aim(p, wagon['host'], wagon['hatch'])
    take(p, 'open sample hatch')
    take(p, 'examine granite')
    p.click('[data-layer="2"]')
    assert 'Home fax' in p.get_attribute('[data-rock] svg', 'aria-label')
    assert p.get_attribute('[data-engrave] .carbonLabel path', 'd') == engraving
    p.click('#dismiss')
    stop = dict(destination['landings'][0])
    stop['y'] += 1.77
    aim(p, stop, destination['lever'])
    use(p, 'print')
    until(p, 's.pressSiding.proof?.stamps===0 && s.pressSiding.mark && !s.pressSiding.blank')
    assert {'blank-press', 'day-press', 'granite', 'addressed'} <= set(saved(p)['learned'])
    print('The same load now has an address. It kept the original scratch.', flush=True)


def exercise(pw, friends):
    route = plan()
    b, town = browser(pw)
    pages = []
    try:
        guest = None
        if friends:
            host = visit(town, menu=True)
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
            morning(pages, 1)
        else:
            host = visit(town, '?game=tuesday&lang=en')
            pages.append(host)
            engraving = scratch(host)
        for p in pages:
            p.set_default_timeout(90000)
        journey(host, route, 1, guest)
        print_sample(host, guest)
        if not guest:
            journey(host, route, -1)
            assert state(host)['pressSiding']['printed']
            print('Returned on the empty train without a pass or implant.', flush=True)
            address_later(host, route[1], engraving)
        assert not errors, errors
    except Exception:
        for p in pages:
            s = state(p)
            print(s['x'], s['z'], s['elevation'], s['watch']['time'], s.get('pressSiding'),
                  s.get('freight'), p.locator('#shopDoor').text_content(), errors, flush=True)
        raise
    finally:
        b.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        exercise(pw, '--friends' in sys.argv)
