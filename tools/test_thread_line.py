"""Return to the open back of the old TV over five mornings in a fresh Story."""
from playwright.sync_api import sync_playwright
from test_bin_route import get_up
from test_strand import browser, errors, go, state, take, until, visit
from test_watch_rate import inspect_pair, fit

packets = [(1189.9084, 114.9194, 49.38), (1189.7349, 114.8419, 50.80), (1189.5614, 114.7644, 51.01)]
parts = ['rezistory', 'tranzistor', 'ferrit']
labels = ['resistors', 'transistor', 'ferrite aerial']


def at_tv(p, i):
    # Waking moves us back to bed without changing the previous walk link.
    p.evaluate("history.replaceState(history.state,'',location.pathname+location.search)")
    go(p, 1190, 113.816, *packets[i])
    p.evaluate("async () => {for(let i=0;i<5;i++)await new Promise(requestAnimationFrame)}")


def check_absent(p, i):
    at_tv(p, i)
    p.locator('#shopDoor').filter(has_text=labels[i]).wait_for(state='hidden', timeout=3000)


def open_packet(p, i, mask):
    at_tv(p, i)
    take(p, labels[i])
    until(p, f"s.phone.threadMask==={mask} && s.phone.food?.{parts[i]}===1")
    p.locator('#shopDoor').filter(has_text=labels[i]).wait_for(state='hidden', timeout=3000)


def sleep(p, day):
    p.click('#settings')
    p.click('#putBack')
    until(p, f's.watch.day==={day} && s.seated')
    get_up(p)


def fit_watch(p, i):
    p.keyboard.press('i')
    note = ('watch-pads', 'watch-pins')[i]
    assert note not in state(p)['phone'].get('learned', [])
    panel = inspect_pair(p, '[data-equipped=watch]', 'watch')
    assert note in state(p)['phone']['learned']
    fit(p, panel, parts[i], i+1)
    p.click('#dismiss')


def exercise(p):
    p.click('#menuNewGame')
    p.wait_for_selector('#loading', state='detached', timeout=200000)
    get_up(p)
    check_absent(p, 0)
    p.keyboard.press('z')
    p.click('#dismiss')
    sleep(p, 2)
    check_absent(p, 1)
    open_packet(p, 0, 1)
    assert not state(p)['watch']['noticed']
    p.keyboard.press('t')
    until(p, 's.watch.noticed')
    fit_watch(p, 0)
    sleep(p, 3)
    check_absent(p, 0)
    check_absent(p, 2)
    at_tv(p, 1)
    p.locator('#shopDoor').filter(has_text=labels[1]).wait_for()
    sleep(p, 4)
    open_packet(p, 1, 3)
    fit_watch(p, 1)
    open_packet(p, 2, 7)
    sleep(p, 5)
    assert state(p)['watch']['tier'] == 2
    assert state(p)['phone']['threadMask'] == 7
    for i in range(3):
        check_absent(p, i)
    assert not errors, errors
    print('Torn tabs persisted, a missed packet waited, and both watch fittings survived.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            exercise(visit(c, '?game=tuesday&lang=en', menu=True))
        finally:
            b.close()
