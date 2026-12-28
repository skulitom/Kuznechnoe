"""Open a Tuesday collection point with a free cursor and while using mouse-look."""
from test_bin_route import get_up, open_bin
from test_strand import browser, errors, sync_playwright, take, until, visit


def exercise(p):
    get_up(p)
    open_bin(p)
    assert not p.evaluate('!!document.pointerLockElement')
    p.click('#dismiss')
    p.wait_for_selector('dialog[open]', state='hidden')
    assert not p.evaluate('!!document.pointerLockElement')

    p.mouse.click(560, 347)
    p.wait_for_function('!!document.pointerLockElement')
    take(p, 'collection')
    p.wait_for_selector('.collectionPanel')
    p.wait_for_function('!document.pointerLockElement')
    assert not p.locator('#mainMenu:visible, #goOn:visible').count()
    assert p.locator('#dialog').evaluate('d => d.scrollHeight <= d.clientHeight && d.scrollWidth <= d.clientWidth')
    p.check('.binSort input[value=night]')
    p.keyboard.press('Escape')
    p.wait_for_function('!!document.pointerLockElement')

    # Buying a stamp redraws the open panel. Sending should still return to mouse-look.
    take(p, 'collection')
    p.wait_for_function('!document.pointerLockElement')
    p.check('.binSort input[value=night]')
    p.click('[data-stamp=cliff]')
    p.wait_for_selector('.routePaid')
    assert p.is_checked('.binSort input[value=night]')
    p.click('[data-send-stack=alenka]')
    until(p, 's.phone.parcel?.nightOnly')
    p.wait_for_function('!!document.pointerLockElement')
    assert not errors, errors
    print('Collection point accepted the first click and restored mouse-look after Escape and dispatch.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""{
                const key = 'kuznechnoe.tuesday.v2.'
                localStorage[key+'discoveries.v2'] = String(1 | (1<<24) | (1<<25))
                localStorage[key+'pocket.v1'] = JSON.stringify({
                    neural:true, issued:true, receipt:true, signed:['cliff'], currency:2, roubles:2500,
                    food:{alenka:2, buratino:3, pryanik:1, borodinsky:2, sushki:4, sayany:1}})
            }""")
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
