"""Cycle a stack in R, preview a pair and fit a part without leaving the inventory."""
from playwright.sync_api import sync_playwright
from test_bin_route import get_up
from test_strand import browser, errors, state, until, visit


def exercise(p):
    get_up(p)
    p.keyboard.press('7')
    until(p, "s.phone.held==='tapes'")
    first = state(p)['food']['held']
    other = ({'tape-cat', 'tape-moon'} - {first}).pop()
    p.keyboard.press('r')
    panel = p.locator('[data-inspection]')
    panel.locator('[data-inspect-next]').click()
    assert panel.get_attribute('data-item') == other
    p.keyboard.press('PageDown')
    assert panel.get_attribute('data-item') not in (first, other)
    p.keyboard.press('PageUp')
    assert panel.get_attribute('data-item') == other
    p.keyboard.press('[')
    assert panel.get_attribute('data-item') == first
    assert state(p)['food']['held'] == first
    p.keyboard.press('c')
    panel.locator('[data-pair]').first.wait_for()
    assert not panel.locator('[data-pair]:enabled').count()
    p.keyboard.press('Escape')
    panel.locator('[data-combine]').wait_for()
    assert not panel.locator('.combineShade').count()
    p.keyboard.press('r')
    panel.wait_for(state='detached')
    p.keyboard.press('i')
    until(p, "s.phone.page==='inventory'")
    p.locator('.slot[data-item=pogoda]').hover()
    p.keyboard.press('r')
    panel.locator('[data-combine]').click()
    right = panel.locator('[data-pair=kondensator]')
    wrong = panel.locator('[data-pair=plata]')
    confirm = panel.locator('[data-join]')
    right.wait_for()
    assert right.is_enabled() and wrong.is_disabled() and confirm.is_disabled()
    assert wrong.locator('small').inner_text()
    right.click()
    assert confirm.is_enabled()
    assert state(p)['dial']['mine'] == 0
    panel.locator('[data-pair-close]').click()
    assert state(p)['food']['bag']['kondensator'] == 1
    p.set_viewport_size({'width': 390, 'height': 730})
    panel.locator('[data-combine]').click()
    right.click()
    assert panel.locator('.combineBox').evaluate('el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight')
    confirm.click()
    panel.wait_for(state='detached')
    until(p, "s.dial.mine===1 && s.phone.page==='inventory'")
    result = state(p)['food']['bag']
    assert 'kondensator' not in result
    assert result['plata'] == result['tape-cat'] == result['tape-moon'] == 1
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
              neural: true, notes: {devices: ['pogoda']}, slots: { tapes: '7' },
              food: {pogoda: 1, kondensator: 1, plata: 1, 'tape-cat': 1, 'tape-moon': 1}
            })""")
            exercise(visit(c, '?game=tuesday&lang=en'))
            print('Stack cycling, unavailable pairs, cancellation and fitting passed.')
        finally:
            b.close()
