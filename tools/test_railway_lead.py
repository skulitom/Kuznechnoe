"""Read a station ticket on the platform and use the resulting pass without a map."""
from playwright.sync_api import sync_playwright
from test_strand import browser, errors, go, state, take, until, visit


def today(p):
    p.keyboard.press('i')
    p.click('[data-today]')
    p.wait_for_selector('.daySheet')


def file_ticket(p):
    p.click('.railPage [data-file]')
    p.wait_for_selector('dialog[open]', state='hidden')


def exercise(p):
    p.wait_for_function("document.querySelector('#eyelids').style.getPropertyValue('--shut')==='0'")
    if state(p)['seated']:
        p.keyboard.press('e')
        until(p, '!s.seated')
    today(p)
    assert not p.locator('.daySheet [data-return], .daySheet .railOverlay').count()
    p.click('#dismiss')

    go(p, 803.596, 1071.358, 804.617, 1070.637, 29.6)
    take(p, 'ticket in the tray')
    assert '23:59' in p.inner_text('.railTicket')
    assert p.locator('.railSketch circle').count() == 3
    assert 'red train' in p.get_attribute('.railSketch', 'aria-label')
    file_ticket(p)

    go(p, 782.519, 1073.781, 784.521, 1072.368, -18.7)
    take(p, 'hold ticket up to sign')
    p.wait_for_selector('[data-slide]')
    assert not p.locator('.railOverlay').count()
    p.click('[data-right]')
    assert p.get_attribute('[data-slide]', 'aria-valuenow') == '-1'
    p.locator('[data-slide]').press('ArrowRight')
    assert '06:00' in p.inner_text('.railTicket')
    assert '←' in p.inner_text('.railReturn')
    holes = p.locator('.railOverlay b').all_text_contents()
    assert len(holes) == 3
    file_ticket(p)
    today(p)
    assert holes == p.locator('.daySheet .railOverlay b').all_text_contents()
    p.click('#dismiss')

    go(p, 805.061, 1073.433, 806.082, 1072.712, 29.6)
    take(p, 'punch the return ticket')
    p.wait_for_selector('.railDies')
    assert p.locator('.railDies').evaluate('el => el.scrollWidth <= el.clientWidth')
    buttons = p.locator('.railTicket [data-punch]')
    assert buttons.all_text_contents() == holes
    assert buttons.evaluate_all('buttons => buttons.every(b => b.offsetWidth >= 44 && b.offsetHeight >= 44)')
    buttons.first.click()
    assert buttons.first.get_attribute('aria-disabled') == 'true'
    assert p.locator('.railCatch i:not(:empty)').all_text_contents() == holes[:1]
    p.click('.railPage [data-clear]')
    assert not p.locator('.railCatch i:not(:empty)').count()
    for glyph in holes:
        p.click(f'[data-punch="{glyph}"]')
    assert 'Wrong' in p.inner_text('.railPage [role=status]')
    buttons.last.focus()
    p.keyboard.press('Enter')
    p.keyboard.press('ArrowLeft')
    p.keyboard.press('Space')
    assert p.locator('.railCatch i:not(:empty)').all_text_contents() == holes[:0:-1]
    p.keyboard.press('ArrowLeft')
    p.keyboard.press('Enter')
    p.wait_for_selector('.railPage [data-file]')
    assert 'Lifetime rail pass' in p.inner_text('.railPage')
    file_ticket(p)

    go(p, 438, -99, 437, -100.6, 6)
    today(p)
    assert p.locator('.daySheet [data-return]').count() == 2
    p.click('[data-return=home]')
    until(p, "s.mode === 'walk' && !s.phone.page && Math.hypot(s.x-1206.25,s.z-86.5) < 2.1")
    today(p)
    p.click('[data-return=station]')
    until(p, "s.mode === 'walk' && !s.phone.page && Math.hypot(s.x-797.46,s.z-1088.534) <= 2.1")
    assert not errors, errors
    print('Ticket windows, platform rubbing, second try and two map-free rides passed.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??=
                JSON.stringify({neural:true, issued:true})""")
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
