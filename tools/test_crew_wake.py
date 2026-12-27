"""Start Together and wake again after a shared night. Pass --four for the two floor places."""
from itertools import combinations
import math
import sys

from test_bin_route import get_up
from test_strand import browser, errors, state, sync_playwright, until, visit


def separate(places):
    for a, b in combinations(places, 2):
        assert math.hypot(a['x'] - b['x'], a['z'] - b['z']) > .4, (a, b)


def morning(pages, day):
    for p in pages:
        until(p, f"t.status==='connected' && !t.waiting && s.watch.day==={day} && s.lying && s.seated")
        p.wait_for_selector('dialog[open]', state='hidden')
        p.wait_for_function("document.querySelector('#eyelids').style.getPropertyValue('--shut')==='0'")
    beds = [state(p) for p in pages]
    assert all(s['apartment']['room'] == 'computer' for s in beds)
    separate(beds)
    # Check what the other walkers actually see, including height above the floor.
    for p, own in zip(pages, beds):
        for other in beds:
            if other is not own:
                until(p, f"""t.players.some(q=>q.slot==={other['together']['slot']} && q.lying &&
                    Math.hypot(q.x-{other['x']},q.y-{other['elevation']},q.z-{other['z']}) < .03)""")
    for p in pages:
        get_up(p)
    for p in pages:
        until(p, 't.players.every(q=>!q.lying)')
    standing = [state(p) for p in pages]
    separate(standing)
    for start, end in zip(beds, standing):
        assert end['apartment']['room'] == 'computer'
        height = start['elevation'] - end['elevation']
        assert abs(height - (.5 if start['together']['slot'] < 2 else 0)) < .06, height
    print(f'Day {day} · {len(pages)} separate sleepers and exits in the computer room', flush=True)


def exercise(pw, count):
    b, town = browser(pw)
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
        pages = [host]
        for _ in range(count - 1):
            guest = visit(b.new_context(), '?game=tuesday&lang=en#' + code)
            guest.click('#joinWalk')
            until(guest, f't.waiting==={count} && (t.ready & 1)')
            guest.click('#readyWalk')
            pages.append(guest)
        morning(pages, 1)
        host.click('#settings')
        host.click('#putBack')
        for guest in pages[1:]:
            guest.wait_for_selector('#dawnNote[data-state=open]:not([hidden])')
            guest.keyboard.press('y')
        morning(pages, 2)
        assert not errors, errors
    finally:
        b.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        exercise(pw, 4 if '--four' in sys.argv else 2)
