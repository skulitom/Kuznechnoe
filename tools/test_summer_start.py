"""Wake on a new Tuesday, inspect the summer outfit and collect the spare clothes."""
from test_bin_route import browser, errors, get_up, state, sync_playwright, take, until, visit


def morning(p):
    start = state(p)
    assert start['watch']['day'] == 1 and start['watch']['time'].startswith('06:')
    assert start['phone']['outfit']['top'] == 'summerTee'
    get_up(p)
    p.keyboard.press('Tab')
    p.wait_for_selector('.slots')
    if p.evaluate('Boolean(window.Worker && window.OffscreenCanvas)'):
        p.wait_for_selector('canvas.equipmentPortrait')
    for place in ['head', 'hands']:
        assert not p.locator(f'[data-wear={place}] summary').get_attribute('data-equipped')
    p.screenshot(path='.cache/summer-start.png')
    for place, item, label in [('coat', 'summerTee', 'Summer T-shirt'), ('feet', 'trainers', 'Canvas trainers')]:
        worn = p.locator(f'[data-wear={place}] summary')
        assert worn.get_attribute('data-equipped') == item
        cell = p.locator('.slots > .slot:nth-child(8)')
        worn.drag_to(cell, steps=8)
        assert cell.get_attribute('data-item') == item
        cell.hover()
        p.keyboard.press('r')
        assert p.inner_text('[data-inspection] .inspectTitle') == label
        p.keyboard.press('Escape')
        cell.drag_to(worn, steps=8)
        assert worn.get_attribute('data-equipped') == item
    p.keyboard.press('Tab')
    p.wait_for_selector('.slots', state='hidden')
    # Look at the coats inside the front door of the flat.
    p.evaluate("location.hash='walk=61.12217004,29.88255037,291.80,25.5,65,25'")
    take(p, 'take warm clothes')
    until(p, 's.phone.outfit.top==="summerTee" && !s.phone.held')
    p.keyboard.press('Tab')
    p.wait_for_selector('.slots')
    for item in ['starterJacket', 'starterGloves', 'starterBoots', 'pompom']:
        assert p.locator(f'.slot[data-item={item}]').count() == 1
    assert p.locator('[data-wear=feet] summary').get_attribute('data-equipped') == 'trainers'
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            morning(visit(c, '?game=tuesday&lang=en'))
            print('Summer outfit, inspection and hall clothes passed.')
        finally:
            b.close()
