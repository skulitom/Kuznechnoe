"""Two players try to take the same current home on different flashlights."""
from playwright.sync_api import sync_playwright

from story_crew import saved, story_crew
from test_crew_direct_line import power
from test_crew_wake import morning
from test_feeder import meter
from test_strand import state, take, until


def observations(p):
    return {key for key in saved(p).get('learned', []) if key.startswith('flash-')}


def charge(p):
    meter(p)
    take(p, 'check return line')
    p.wait_for_selector('.relayPanel[data-live]')
    assert p.locator('[data-charge-light]').is_enabled()
    p.click('[data-charge-light]')
    p.locator('[data-charge-light] .flashStamp').wait_for()
    until(p, 's.phone.flashCell')
    assert observations(p) == {'flash-cell'}
    p.click('#dismiss')


def inspect(p, kept):
    assert not state(p)['feeder']['engaged']
    assert bool(state(p)['phone'].get('flashCell')) == kept
    p.keyboard.press('i')
    p.locator('[data-wear=light] [data-equipped=light]' if kept else '.slot[data-item=light]').hover()
    p.keyboard.press('r')
    panel = p.locator('[data-inspection][data-item=light]')
    note = 'flash-held' if kept else 'flash-faded'
    panel.locator(f'[data-fact={note}]').wait_for()
    assert observations(p) == {'flash-cell', note}
    assert not panel.locator('[data-fact=flash-faded]' if kept else '[data-fact=flash-held]').count()


def play(host, guest):
    power(host)
    until(guest, 's.feeder.engaged')
    charge(host)
    assert not observations(guest) and not state(guest)['phone'].get('flashCell')
    charge(guest)
    guest.keyboard.press('i')
    guest.click('[data-wear=light] summary')
    guest.click('[data-wear=light] [data-clip=""]')
    guest.wait_for_selector('.slot[data-item=light]')
    guest.keyboard.press('Escape')
    for p in (host, guest):
        assert observations(p) == {'flash-cell'} and state(p)['phone']['flashCell']
    host.click('#settings')
    host.click('#putBack')
    guest.wait_for_selector('#dawnNote[data-state=open]:not([hidden])')
    guest.keyboard.press('y')
    morning((host, guest), 2)
    inspect(host, True)
    inspect(guest, False)
    print('Two lights charged at one meter. Two observations, one charge left at six.')


if __name__ == '__main__':
    bag = dict(pack=True, neural=True, issued=True)
    with sync_playwright() as pw, story_crew(pw, bag, bag) as pages:
        play(*pages)
