"""One receipt and one cliff insert, in two folders. Each walker reads a different sheet."""
from story_crew import saved, story_crew
from test_ridge_route import slip, today
from test_strand import state, sync_playwright

base = dict(neural=True, issued=True, delivered=True, learned=['bin'])
host_bag = dict(base, receipt=True, postmarks=dict(night=dict(id='alenka', source='a', dest='b')))
guest_bag = dict(base, papers=['summitCopy'])


def read_lead(p, paper, words, turn=False):
    before = state(p)['phone'].get('held')
    link = p.locator(f'.daySheet [data-examine="{paper}"]').first
    link.click()
    p.locator('.looseSheet > svg').filter(has_text=words).wait_for()
    if turn:
        p.keyboard.press('f')
        p.wait_for_selector('[data-paper-side=back]')
    p.keyboard.press('Escape')
    p.wait_for_selector('[data-inspection]', state='detached')
    assert state(p)['phone'].get('held') == before
    p.click('#dismiss')
    p.wait_for_selector('dialog[open]', state='hidden')


def play(host, guest):
    for p in [host, guest]:
        today(p)
        assert not p.locator('.routeSlip').count()
        p.click('#dismiss')
    today(host)
    read_lead(host, 'receipt', 'Passengers 1')
    assert saved(host)['paperSeen']['receipt'] == 1
    today(host)
    slip(host, 'empty chair')
    assert 'Four dents' not in host.inner_text('.routeSlip')
    read_lead(host, 'receipt', '096°', turn=True)
    today(host)
    slip(host, 'Four dents')
    host.click('#dismiss')
    print('Turning my receipt over changed my own reading.', flush=True)

    today(guest)
    slip(guest, 'crew read the receipt')
    assert 'Four dents' not in guest.inner_text('.routeSlip')
    assert not guest.locator('.daySheet [data-examine=receipt]').count()
    read_lead(guest, 'summitCopy', 'Carbon copy')
    host.locator('#questList').filter(has_text='Crew found the carbon copy').wait_for(state='attached')
    for p in [host, guest]:
        today(p)
        slip(p, 'Summit pass')
        assert not p.locator('.daySheet .punched, .transferStub').count()
        assert bool(p.locator('.daySheet [data-examine=summitCopy]').count()) == (p is guest)
        p.click('#dismiss')
    assert saved(guest)['paperSeen']['summitCopy'] == 1
    assert 'summitCopy' not in saved(host)['paperSeen']
    assert 'receipt' not in saved(guest)['paperSeen']
    print('Two different readings opened one route. Each folder kept its own sheets.', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw, story_crew(pw, host_bag, guest_bag) as pages:
        play(*pages)
