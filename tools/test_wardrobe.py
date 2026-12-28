"""Pick up a banknote, spend it at Одежда + and check the saved outfit."""
from game_start import loaded
from test_strand import browser, errors, state, sync_playwright, until, visit

rail = '#walk=61.1235437,29.8830423,316.902,12.2,65'
path = '#walk=61.12222077,29.88239896,0,61.6,65'


def wardrobe(p):
    p.wait_for_selector('[data-page=wardrobe]')
    return p.locator('[data-dress]')


def landscape_labels(p):
    p.wait_for_selector('.inventoryMirror .mirrorWear summary')
    original = p.viewport_size
    for width in (390, 480, 568):
        p.set_viewport_size({'width': width, 'height': 320})
        assert p.evaluate("""() => {
            const figure = document.querySelector('.inventoryMirror .equipmentPortrait')
            if (figure.getBoundingClientRect().width < 20) return false
            return [...document.querySelectorAll('.inventoryMirror .mirrorWear summary')].every(slot => {
                const label = slot.querySelector('span')
                const box = slot.getBoundingClientRect(), text = label.getBoundingClientRect()
                if (!slot.getAttribute('aria-label')?.includes(label.textContent)) return false
                if (!text.width) return innerWidth < 480 && slot.querySelector('svg').getBoundingClientRect().width > 0
                return text.left >= box.left - 1 && text.right <= box.right + 1
            })
        }"""), width
    p.set_viewport_size(original)


def pick_up_note(p):
    p.wait_for_function("""() => {
        const b = document.querySelector('#shopDoor')
        return !b.hidden && b.textContent.includes('Pick up 5,000 ₽')
    }""")
    assert state(p)['phone']['roubles'] == 63750
    p.keyboard.press('e')
    until(p, 's.phone.roubles===68750')
    p.keyboard.press('e')
    assert state(p)['phone']['roubles'] == 68750
    p.evaluate("h => { location.hash = h }", rail)


def shop(p):
    p.wait_for_function("""() => {
        const b = document.querySelector('#shopDoor')
        return !b.hidden && b.textContent.includes('Red puffer · 50,000 ₽')
    }""")
    before = state(p)['phone']['resistance']
    p.keyboard.press('e')
    buy = wardrobe(p)
    assert '50,000 ₽' in buy.inner_text()
    assert 'Cold +2 · Heat −2' in p.inner_text('.fittingDetail')
    assert 'wardrobe' in p.inner_text('.fittingDetail') and 'midnight' not in p.inner_text('.fittingDetail')
    p.click('[data-garment=teal]')
    assert '12,500 ₽' in buy.inner_text()
    assert state(p)['phone']['roubles'] == 68750
    assert state(p)['phone']['resistance'] == before
    p.keyboard.press('Escape')
    assert 'wardrobe' not in state(p)['phone']
    p.keyboard.press('e')
    buy = wardrobe(p)
    buy.click()
    until(p, 's.phone.outfit?.top==="puffer" && s.phone.roubles===18750')
    assert buy.is_disabled()
    p.click('[data-garment=jeans]')
    assert '18,750 ₽' in buy.inner_text()
    assert p.inner_text('.fittingDetail strong') == 'Cold +1'
    buy.click()
    until(p, 's.phone.outfit.bottom==="jeans" && s.phone.roubles===0')
    after = state(p)['phone']['resistance']
    assert after['cold'] == before['cold'] + 3 and after['heat'] == before['heat'] - 2
    p.click('[data-garment=hoodieOrange]')
    assert buy.is_disabled() and '12,500 ₽' in p.inner_text('.fittingDetail')
    assert 'empties' not in p.inner_text('.fittingDetail')
    p.keyboard.press('Escape')
    p.keyboard.press('i')
    p.wait_for_selector('.inventoryMirror .equipmentPortrait')
    landscape_labels(p)
    assert not p.locator('[data-wardrobe], .fittingMirror').count()
    portrait = p.query_selector('.inventoryMirror canvas')
    p.click('[data-wear=coat] summary')
    assert not p.locator('[data-piece=teal]').count()
    p.click('[data-piece=puffer]')
    until(p, 's.phone.outfit.top==="baseTop" && s.phone.outfit.bottom==="jeans"')
    puff = p.locator('.slot[data-item=puffer]')
    assert puff.count() == 1 and puff.get_attribute('aria-label') == 'Red puffer'
    assert state(p)['phone']['resistance']['cold'] == before['cold'] + 1
    puff.hover()
    p.keyboard.press('r')
    assert p.inner_text('[data-inspection] .inspectTitle') == 'Red puffer'
    p.keyboard.press('Escape')
    puff.click(button='right')
    p.click('.itemMenu [data-clip=puffer]')
    until(p, 's.phone.outfit.top==="puffer" && s.phone.roubles===0')
    assert not puff.count()
    assert p.locator('.slot[data-item=starterJacket]').count() == 1
    assert p.locator('.slot[data-item=starterTrousers]').count() == 1
    legs = p.locator('[data-wear=legs] summary')
    cell = p.locator('.slots > .slot:nth-child(20)')
    legs.drag_to(cell, steps=8)
    until(p, 's.phone.outfit.top==="puffer" && s.phone.outfit.bottom==="baseBottom"')
    assert cell.get_attribute('data-item') == 'jeans'
    assert not legs.get_attribute('data-equipped')
    cell.drag_to(legs, steps=8)
    until(p, 's.phone.outfit.bottom==="jeans" && s.phone.roubles===0')
    assert legs.get_attribute('data-equipped') == 'jeans' and not p.locator('.slot[data-item=jeans]').count()
    assert state(p)['phone']['resistance'] == after
    if portrait:
        assert portrait.evaluate("node => node === document.querySelector('.inventoryMirror canvas')")
    p.keyboard.press('Escape')
    p.wait_for_selector('.inventoryMirror', state='hidden')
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
    p.keyboard.press('Escape')
    p.keyboard.press('i')
    landscape_labels(p)
    p.click('[data-wear=coat] summary')
    p.click('[data-piece=stripeKnit]')
    jumper = p.locator('.slot[data-item=stripeKnit]')
    assert jumper.get_attribute('aria-label') == 'Джемпер в полоску'
    assert jumper.locator('.garmentArt').count() == 1
    jumper.dblclick()
    until(p, 's.phone.outfit.top==="stripeKnit"')
    assert not errors, errors
    print('Free outfit, trousers display and Russian labels passed.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            # Seed 136 puts the 5,000 ₽ note on the path outside the flat on day one.
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= '{"currency":2,"roubles":63750,"noteSeed":136}'""")
            p = visit(c, '?lang=en&game=tuesday' + path)
            pick_up_note(p)
            shop(p)
            p.reload(timeout=120000)
            loaded(p)
            until(p, 's.phone.outfit?.top==="puffer" && s.phone.outfit.bottom==="jeans" && s.phone.roubles===0')
            p.evaluate("h => { location.hash = h }", path)
            until(p, 'Math.hypot(s.x - 1207.08, s.z - 86.83) < .2')
            p.keyboard.press('e')
            assert state(p)['phone']['roubles'] == 0
            assert not errors, errors
            print('Outfit restored after reload.')
            p.close()
            explore(visit(c, '?lang=ru&game=explore#walk=61.1235314,29.8830682,258.507,31.15,65'))
        finally:
            b.close()
