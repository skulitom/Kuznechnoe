"""Leave the flat alone for three mornings. Claim a route, then send one named copy home.
Use --friends to leave a second player by the unregistered printer throughout.
"""
import sys
from playwright.sync_api import sync_playwright

from story_crew import story_crew, saved
from test_bin_route import at_printer, silent_printer, tune_tv
from test_crew_breakfast import at
from test_recurring import calendar_plan
from test_strand import state, take, until
from test_thread_line import sleep


def ordinary(p):
    silent_printer(p)
    s = state(p)
    assert not s['apartment']['printer'] and not s['apartment']['calendar']
    assert not s['phone'].get('claim') and not s['phone'].get('threadMask')
    assert not set(saved(p).get('learned', [])).intersection({'slip', 'tuned', 'addressed', 'pinned-date'})
    assert not s['routine']['pages'] and not s['apartment']['carbonDoor']


def exercise(pages):
    home = pages[-1]
    if len(pages) == 1:
        for day in range(1, 4):
            if day > 1:
                sleep(home, day)
            ordinary(home)
            assert not state(home)['watch']['noticed']
        print('Three ordinary mornings. No delivery, calendar, handle tags or objective.')
    else:
        ordinary(home)
    p = pages[0]

    def signed(player):
        assert state(player)['phone']['claim']['stage'] == 'tuned'
        assert not state(player)['apartment']['printer'] and not state(player)['apartment']['calendar']
        assert 'addressed' not in saved(player).get('learned', [])
        if home is not player:
            ordinary(home)

    def delivered(player):
        until(player, 's.apartment.calendar')
        mark = saved(player)
        assert {'addressed', 'tuned', 'slip', 'pinned-date'} <= set(mark['learned'])
        assert len(mark['pencil']) >= 8 and 'fax' in mark['papers']

    tune_tv(p, after_fax=delivered, before_feed=signed, draw=True, pin=True)
    plan = calendar_plan()
    at(p, plan['approach'][0], plan['target'])
    take(p, 'tear off the page')
    until(p, 's.routine.torn && s.routine.pages===1')
    if home is not p:
        ordinary(home)
        at(home, plan['approach'][1], plan['target'])
        assert home.locator('#shopDoor').filter(has_text='tear off').is_hidden()
        print('One player filed and hung a railway leaf. The other player still has a bare wall.')
    else:
        sleep(p, 4)
        at_printer(p)
        take(p, 'take reply')
        until(p, "s.phone.held==='reply'")
        assert not state(p)['phone'].get('hasToken')
        print('The addressed return waited for a fourth morning. The token is still under the fold.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        with story_crew(pw, {}, {} if '--friends' in sys.argv else None) as pages:
            exercise(pages)
