"""Two different watch movements keep the same minute, with personal discoveries."""
from playwright.sync_api import sync_playwright
from story_crew import saved, story_crew
from test_strand import until


def readings(page):
    return {key for key in saved(page).get('learned', [])
            if key in ('watch-two', 'watch-three', 'watch-together')}


def look(page, count, note):
    page.keyboard.down('t')
    try:
        clock = page.locator('#wristGlance:not([hidden]) time')
        clock.wait_for()
        assert count in clock.get_attribute('aria-label')
        until(page, f"(s.phone.learned||[]).includes('{note}')")
    finally:
        page.keyboard.up('t')
    page.wait_for_selector('#wristGlance', state='hidden')


def exercise(host, guest):
    for p in (host, guest):
        until(p, 's.watch.tier===2')
        assert not readings(p)
    look(guest, 'Three bars', 'watch-together')
    assert not readings(host)
    look(host, 'Three bars', 'watch-three')
    assert readings(host) == {'watch-three'}
    assert readings(guest) == {'watch-together'}
    host.keyboard.press('i')
    host.click('[data-wear=watch] summary')
    host.click('[data-wear=watch] [data-clip=""]')
    for p in (host, guest):
        until(p, 's.watch.tier===1')
    look(guest, 'Two bars', 'watch-two')
    assert readings(guest) == {'watch-two', 'watch-together'}
    assert readings(host) == {'watch-three'}
    print('The watches shared a pace. Each player recorded the rhythms they watched.')


if __name__ == '__main__':
    with sync_playwright() as pw, story_crew(pw, dict(neural=True, watchGrade=2),
                                            dict(neural=True, watchGrade=1)) as players:
        exercise(*players)
