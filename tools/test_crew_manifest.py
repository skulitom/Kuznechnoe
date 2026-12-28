"""Two copies of the same gear, fastened differently, across one shared night."""
from playwright.sync_api import sync_playwright

from story_crew import saved, story_crew
from test_crew_wake import morning
from test_ridge_route import today

base = dict(neural=True, issued=True, pack=True, food=dict(karta=1, whistle=1))
host_bag = dict(base, parcels=[dict(id='home-pancakes', source='a', count=5, ready=False)])
guest_bag = dict(base, clips=dict(map=None, neck='whistle'), packedBag=True)


def compare(p, returned, missing, mail):
    today(p)
    card = p.locator('[data-record=morning]')
    card.locator('summary').click()
    for key, expected in [('worn', returned), ('missing', missing), ('kept', mail)]:
        actual = card.locator(f'[data-dawn={key}] span').all_inner_texts()
        assert sorted(actual) == sorted(expected), (actual, expected)
    assert not p.locator('[data-record=morning] button').count()
    assert {'carry', 'carry-worn', 'carry-loss'}.issubset(saved(p)['learned'])
    p.click('#dismiss')


def play(pages):
    host, guest = pages
    for p in pages:
        today(p)
        assert not p.locator('[data-record=morning]').count()
        p.click('#dismiss')
    host.click('#settings')
    host.click('#putBack')
    guest.wait_for_selector('#dawnNote[data-state=open]:not([hidden])')
    guest.keyboard.press('y')
    morning(pages, 2)
    compare(host, ['Backpack', 'Map of Tomorrow'], ['Whistle'], ['Plate of blini'])
    compare(guest, ['Whistle'], ['Backpack', 'Map of Tomorrow'], [])
    print('Two copies, two different lists at six. The pancakes travelled separately.', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw, story_crew(pw, host_bag, guest_bag) as crew:
        play(crew)
