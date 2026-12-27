"""Buy at Одежда +, change from Inventory, and check the result in a saved story."""
from game_start import loaded
from test_strand import browser, errors, state, sync_playwright, until, visit

rail = '#walk=61.1235437,29.8830423,316.902,12.2,65'


def wardrobe(p):
    p.wait_for_selector('[data-page=wardrobe]')
    return p.locator('[data-dress]')


def shop(p):
    before = state(p)['phone']['resistance']
    p.wait_for_function("""() => {
        const b = document.querySelector('#shopDoor')
        return !b.hidden && b.textContent.includes('Red puffer · 200 ₽')
    }""")
    p.keyboard.press('e')
    buy = wardrobe(p)
    assert '200 ₽' in buy.inner_text()
    assert 'Cold +2 · Heat −2' in p.inner_text('.fittingDetail')
    p.click('[data-garment=teal]')
    assert '50 ₽' in buy.inner_text()
    assert state(p)['phone']['roubles'] == 275
    assert state(p)['phone']['resistance'] == before
    p.keyboard.press('Escape')
    assert 'wardrobe' not in state(p)['phone']
    p.keyboard.press('e')
    buy = wardrobe(p)
    buy.click()
    until(p, 's.phone.outfit?.top==="puffer" && s.phone.roubles===75')
    assert buy.is_disabled()
    p.click('[data-garment=jeans]')
    assert '75 ₽' in buy.inner_text()
    assert p.inner_text('.fittingDetail strong') == 'Cold +1'
    buy.click()
    until(p, 's.phone.outfit.bottom==="jeans" && s.phone.roubles===0')
    after = state(p)['phone']['resistance']
    assert after['cold'] == before['cold'] + 3 and after['heat'] == before['heat'] - 2
    p.click('[data-garment=hoodieOrange]')
    assert buy.is_disabled() and '50 ₽' in p.inner_text('.fittingDetail')
    p.keyboard.press('Escape')
    p.keyboard.press('i')
    p.click('[data-wardrobe]')
    wear = wardrobe(p)
    p.click('[data-garment=teal]')
    assert wear.is_disabled()
    p.click('[data-garment=top]')
    wear.click()
    until(p, '!s.phone.outfit.top && s.phone.outfit.bottom==="jeans"')
    p.click('[data-garment=puffer]')
    wear.click()
    until(p, 's.phone.outfit.top==="puffer" && s.phone.roubles===0')
    p.click('[data-unfit]')
    p.wait_for_selector('.inventoryMirror .equipmentPortrait')
    p.click('[data-wardrobe]')
    p.keyboard.press('Escape')
    p.wait_for_selector('.inventoryMirror .equipmentPortrait')
    assert not errors, errors
    print('Preview, cancel, purchases, balance and changing outfits passed.', flush=True)


def explore(p):
    p.wait_for_function("document.querySelector('#shopDoor').innerText.includes('Синие джинсы')")
    p.click('#shopDoor')
    wear = wardrobe(p)
    assert not p.locator('.fittingHead .balance').count()
    assert not p.inner_text('.fittingDetail strong')
    assert wear.inner_text() == 'Надеть'
    wear.click()
    until(p, 's.phone.outfit?.bottom==="jeans"')
    p.click('[data-garment=stripeKnit]')
    wear.click()
    until(p, 's.phone.outfit.top==="stripeKnit" && s.phone.outfit.bottom==="jeans"')
    assert not errors, errors
    print('Free outfit, trousers display and Russian labels passed.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= '{"neural":true,"roubles":275}'""")
            p = visit(c, '?lang=en&game=tuesday' + rail)
            shop(p)
            p.reload(timeout=120000)
            loaded(p)
            until(p, 's.phone.outfit?.top==="puffer" && s.phone.outfit.bottom==="jeans" && s.phone.roubles===0')
            assert not errors, errors
            print('Outfit restored after reload.')
            p.close()
            explore(visit(c, '?lang=ru&game=explore#walk=61.1235314,29.8830682,258.507,31.15,65'))
        finally:
            b.close()
