"""Take the missing seat from the school notebook, alone or with --friends."""
import math
import sys

from story_crew import saved, story_crew
from test_strand import go, state, sync_playwright, take, until


def open_page(p, side=0):
    go(p, 962.27 + 1.23 * side, -543.5 + 1.22 * side, 963.5, -543.5, 37)
    take(p, 'open the tin')
    p.click('[data-roll-open]')
    assert not p.locator('[data-register]').is_visible()


def sign(p):
    p.click('[data-register]')
    until(p, "s.summits.signed.includes('school')")
    assert 'Take seat 24' in p.inner_text('[data-register]')
    assert 'class-seat' not in saved(p).get('learned', [])


def seat(p):
    p.click('[data-register]')
    until(p, 'Math.hypot(s.x-1000,s.z+1488)<3')
    assert 'class-seat' in saved(p)['learned']
    assert 'quarry' not in saved(p).get('visited', [])


def school_ride(p, friend=None):
    open_page(p)
    if friend:
        open_page(friend, 1)
    p.click('[data-desk="15"]')
    assert 'late' in p.inner_text('.rollLine')
    assert not p.locator('[data-register]').is_visible()
    p.drag_and_drop('[data-desk="15"]', '[data-desk="8"]')
    p.wait_for_selector('.inRegister')
    if friend:
        for key in ['f', 'End', 'ArrowLeft', 'ArrowDown']:
            friend.keyboard.press(key)
        friend.wait_for_selector('.rightLamp.inRegister')
        sign(friend)
        until(p, "s.summits.lines>0")
        # A friend's signature never switches our page or signs for us.
        assert 'Sign the notebook' in p.inner_text('.inRegister [data-register]')
    sign(p)
    seat(p)
    if friend:
        assert 'class-seat' not in saved(friend).get('learned', [])
        seat(friend)
        a, b = state(p), state(friend)
        assert math.hypot(a['x'] - b['x'], a['z'] - b['z']) > 1
    p.keyboard.down('w')
    try:
        # On software graphics the whole descent can take over a minute.
        # Give each stretch time to finish while still catching a stuck walker.
        for radius in (45, 25, 10):
            until(p, f'Math.hypot(s.x-947,s.z+1524)<{radius}')
    finally:
        p.keyboard.up('w')
    assert 'quarry' in saved(p)['visited']
    print('Number 24 arrived above Rovnoye. The last walk earned the map pin.', flush=True)


if __name__ == '__main__':
    guest = {'neural': True} if '--friends' in sys.argv else None
    with sync_playwright() as pw, story_crew(pw, {'receipt': True, 'neural': True, 'issued': True}, guest) as pages:
        school_ride(*pages)
