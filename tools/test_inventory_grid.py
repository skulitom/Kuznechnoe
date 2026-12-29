"""Move between quick slots, loose pockets and equipment on both input types."""
from game_start import loaded
from test_strand import browser, errors, sync_playwright, visit


def interrupt_drag(p):
    def center(selector):
        box = p.locator(selector).bounding_box()
        return box['x'] + box['width'] / 2, box['y'] + box['height'] / 2

    cells = p.locator('.slots > .slot')
    before = cells.evaluate_all('tiles => tiles.map(t => t.dataset.item)')
    for action in ('capture', 'blur', 'Escape', 'm'):
        if action == 'capture':
            tile = p.locator('.slots .slot[data-item=alenka]')
            tile.evaluate("b => b.addEventListener('pointerdown', e => b.testPointer = e.pointerId, {once: true})")
        p.mouse.move(*center('.slots .slot[data-item=alenka]'))
        p.mouse.down()
        try:
            if action == 'capture':
                tile.evaluate('b => b.releasePointerCapture(b.testPointer)')
            p.mouse.move(*center('.slots > .slot:last-child'), steps=4)
            if action != 'capture':
                assert p.locator('.movingItem').count() == 1
                if action == 'blur':
                    p.evaluate("window.dispatchEvent(new FocusEvent('blur'))")
                else:
                    p.keyboard.press(action)
            assert not p.locator('.movingItem, .slot.lifting, .slot.over').count()
        finally:
            p.mouse.up()
            if action == 'blur':
                p.evaluate("window.dispatchEvent(new FocusEvent('focus'))")
        assert cells.evaluate_all('tiles => tiles.map(t => t.dataset.item)') == before
        assert not p.locator('.itemMenu').count()
        if action == 'm':
            assert p.locator('.slots.placing').count() == 1
            p.keyboard.press('Escape')


def search_keys(p):
    cells = p.locator('.slots > .slot')
    layout = 'tiles => tiles.map(t => [t.dataset.item, t.dataset.key])'
    before = cells.evaluate_all(layout)
    p.focus('.slots > .slot[data-item=alenka]')
    p.keyboard.press('/')
    field = p.locator('.bagIndex input')
    field.fill('zzzz')
    p.locator('.bagEmpty').click()
    p.keyboard.press('8')
    assert field.input_value() == 'zzzz8'
    # With no results the close button is the last stop in the search.
    for key in ('Tab', 'Tab', '9'):
        p.keyboard.press(key)
    assert field.input_value() == 'zzzz89'
    field.fill('')
    p.keyboard.press('Shift+Tab')
    assert p.locator('.bagResults [data-result]').last.evaluate('b => b === document.activeElement')
    p.keyboard.press('Tab')
    assert p.locator('.bagIndex input:focus').count()
    field.blur()
    p.keyboard.press('8')
    assert p.locator('.bagIndex').count()
    assert cells.evaluate_all(layout) == before
    p.keyboard.press('Escape')
    assert not p.locator('.bagIndex').count()


def grid(p, touch=False):
    def slot(n):
        return f'.slots > .slot:nth-child({n})'

    def item(name):
        return f'.slot[data-item={name}]'

    def worn(name):
        return f'[data-wear={name}] summary'

    def move(source, target):
        start, end = p.locator(source), p.locator(target)
        if not touch:
            start.drag_to(end, steps=8)
            return

        def center(locator):
            rect = locator.bounding_box()
            return {key: rect[key] + rect[dim] / 2 for key, dim in [('x', 'width'), ('y', 'height')]}
        a, b = center(start), center(end)
        def send(kind, *points):
            session.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': list(points)})
        send('touchStart', a)
        send('touchMove', {key: (a[key] + b[key]) / 2 for key in a})
        send('touchMove', b)
        send('touchEnd')

    if touch:
        session = p.context.new_cdp_session(p)
        p.set_viewport_size({'width': 390, 'height': 730})
    p.wait_for_selector('.slots')
    portrait = p.locator('canvas.equipmentPortrait')
    if not touch and p.evaluate('Boolean(window.Worker && window.OffscreenCanvas)'):
        # The paper portrait remains visible until the worker delivers a frame.
        portrait.wait_for()
        portrait.focus()
        p.keyboard.press('Home')
        p.keyboard.press('ArrowRight')
        assert portrait.get_attribute('aria-valuenow') == '30'
        assert portrait.evaluate("""canvas => {
          const box = canvas.getBoundingClientRect()
          return [...document.querySelectorAll('.mirrorWear summary')].every(item => {
            const slot = item.getBoundingClientRect()
            // The ear fitting sits below the preview, the other slots flank it.
            if (item.closest('[data-wear=ear]')) return slot.top >= box.bottom
            return slot.right <= box.left || slot.left >= box.right
          })
        }""")
        p.keyboard.press('Shift+Tab')
    assert p.locator('.slots > .slot').count() == 20
    assert p.locator('.slots > .slot[data-key]').count() <= 10
    if not touch:
        interrupt_drag(p)
        search_keys(p)
    for name in ['rockets', 'alenka', 'sparklers']:
        p.click(item(name))
        if p.locator('.itemMenu').is_visible():
            p.keyboard.press('Escape')
        assert p.evaluate("""() => ['.inventoryBag','.inventoryMirror','.phoneList'].every(k => {
          const e = document.querySelector(k)
          return e.scrollTop === 0 && e.scrollLeft === 0 && e.scrollHeight <= e.clientHeight + 1
        })"""), name
    # Moving a stack must not tear down the other controls or the preview.
    untouched = p.query_selector(item('sparklers'))
    preview = p.query_selector('canvas.equipmentPortrait')
    move(item('alenka'), slot(20))
    assert p.get_attribute(slot(20), 'data-item') == 'alenka'
    assert not p.get_attribute(slot(20), 'data-key')
    move(item('rockets'), slot(20))
    assert p.get_attribute(slot(20), 'data-item') == 'rockets'
    assert untouched.evaluate('node => node.isConnected')
    if preview:
        assert preview.evaluate('node => node.isConnected')
    assert p.locator('.slot[aria-pressed=true]').count() == 1
    assert p.get_attribute(slot(20), 'aria-pressed') == 'true'
    move(worn('light'), slot(18))
    assert p.get_attribute(slot(18), 'data-item') == 'light'
    assert not p.get_attribute(worn('light'), 'data-equipped')
    move(slot(18), worn('feet'))
    assert p.get_attribute(slot(18), 'data-item') == 'light'
    move(slot(18), worn('light'))
    assert p.get_attribute(worn('light'), 'data-equipped') == 'light'
    assert p.locator(item('light')).count() == 0
    for name, garment in [('coat', 'starterJacket'), ('legs', 'starterTrousers'),
                          ('feet', 'starterBoots'), ('hands', 'starterGloves')]:
        assert p.get_attribute(worn(name), 'data-equipped') == garment
        move(worn(name), slot(18))
        assert p.get_attribute(slot(18), 'data-item') == garment
        assert not p.get_attribute(worn(name), 'data-equipped')
        move(slot(18), worn(name))
        assert p.get_attribute(worn(name), 'data-equipped') == garment
        assert not p.locator(item(garment)).count()
    assert p.get_attribute(worn('head'), 'data-equipped') == 'pompom'
    assert p.locator('[data-wear=head] [data-put=pompom]').is_enabled()
    move(worn('head'), slot(18))
    assert p.get_attribute(slot(18), 'data-item') == 'pompom'
    assert not p.get_attribute(worn('head'), 'data-equipped')
    p.click(item('pompom'), button='right')
    assert p.locator('.itemMenu [data-put=pompom]').is_enabled()
    p.click('.itemMenu [data-close-actions]')
    move(slot(18), worn('head'))
    assert p.get_attribute(worn('head'), 'data-equipped') == 'pompom'
    assert not p.locator(item('pompom')).count()
    move(item('pogoda'), worn('watch'))
    assert p.get_attribute(worn('watch'), 'data-equipped') == 'pogoda'
    assert p.locator(item('watch')).count() == 1
    move(worn('watch'), item('watch'))
    assert p.get_attribute(worn('watch'), 'data-equipped') == 'watch'
    assert p.locator(item('pogoda')).count() == 1
    move(item('rockets'), slot(7))
    if not touch:
        assert p.get_attribute(item('rockets'), 'data-key') == '7'
    assert not p.locator('.movingItem').count() and not errors, errors


def hold_apparel(p):
    """Select from the number row or item actions without changing the outfit."""
    for place, piece in [('head', 'pompom'), ('coat', 'starterJacket')]:
        wear = p.locator(f'[data-wear={place}] summary')
        cell = p.locator('.slots > .slot:nth-child(8)')
        loose = p.locator('.slots > .slot:nth-child(18)')
        wear.drag_to(loose, steps=8)
        assert loose.get_attribute('data-item') == piece
        loose.focus()
        p.keyboard.press('8')
        assert cell.get_attribute('data-item') == piece
        assert cell.get_attribute('data-key') == '8'
        p.keyboard.press('Tab')
        p.keyboard.press('8')
        p.wait_for_selector(f'#belt [data-item={piece}][aria-pressed=true]')
        p.keyboard.press('7')
        p.wait_for_function("JSON.parse(render_game_to_text()).phone.held === 'rockets'")
        for target in (piece, 'rockets', piece):
            p.keyboard.press('q')
            p.wait_for_selector(f'#belt [data-item={target}][aria-pressed=true]')
        p.keyboard.press('r')
        p.wait_for_selector(f'[data-inspection][data-item={piece}]')
        p.keyboard.press('Escape')
        p.wait_for_selector('#dialog[open]', state='hidden')
        p.keyboard.press('0')
        p.wait_for_function("JSON.parse(render_game_to_text()).phone.held === null")
        p.keyboard.press('Tab')
        cell.click(button='right')
        p.click(f'.itemActions [data-hold={piece}]')
        p.wait_for_selector(f'#belt [data-item={piece}][aria-pressed=true]')
        p.keyboard.press('Tab')
        assert not wear.get_attribute('data-equipped')
        cell.dblclick()
        assert wear.get_attribute('data-equipped') == piece
        p.wait_for_function("JSON.parse(render_game_to_text()).phone.held === null")
        assert not cell.get_attribute('data-item')
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
              neural: true, food: {alenka: 2, pogoda: 1}, rockets: 2, sparklers: 3})""")
            p = visit(c, '?game=tuesday&lang=en')
            p.wait_for_function("document.querySelector('#eyelids').style.getPropertyValue('--shut')==='0'")
            p.keyboard.press('i')
            grid(p)
            hold_apparel(p)
            portrait = p.query_selector('canvas.equipmentPortrait')
            p.keyboard.press('Escape')
            p.keyboard.press('i')
            p.wait_for_selector('.slots')
            if portrait:
                assert portrait.evaluate("node => node === document.querySelector('.inventoryMirror canvas.equipmentPortrait')")
            p.keyboard.press('Escape')
            p.reload()
            loaded(p)
            # A resumed walk can skip the wake-up animation, leaving the
            # eyelids at their CSS default with no inline property.
            p.wait_for_function("""() => JSON.parse(render_game_to_text()).mode === 'walk' &&
                Number(getComputedStyle(document.querySelector('#eyelids')).getPropertyValue('--shut')) === 0""")
            p.keyboard.press('i')
            assert p.get_attribute('.slot[data-item=rockets]', 'data-key') == '7'
            grid(p, touch=True)
            print('Backpack swaps, wearables, touch, reload and fixed inventory passed.')
        finally:
            b.close()
