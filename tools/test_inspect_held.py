"""Inspect things in the hand while the walk, its camera and the quick slots stay put."""
from test_bin_route import browser, errors, get_up, go, state, sync_playwright, until, visit


def inspect(p, item, key='r'):
    if key:
        p.keyboard.press(key)
    panel = p.locator(f'#dialog[open] [data-inspection][data-item="{item}"]')
    panel.locator('canvas').wait_for()
    panel.locator('.inspectPaper[hidden]').wait_for(state='attached')
    until(p, '!s.mouseLocked')
    assert float(panel.get_attribute('data-zoom')) == 1
    assert float(panel.get_attribute('data-yaw')) == 0
    return panel


def close(p, key='r'):
    p.keyboard.press(key)
    p.wait_for_selector('#dialog[open]', state='detached')


def right_click(p, target):
    # The browser menu must never replace a game action or cover the model.
    p.evaluate("""() => {
      window.lastMenu = null
      document.addEventListener('contextmenu', e => window.lastMenu = e, {once: true, capture: true})
    }""")
    target.click(button='right')
    assert p.evaluate('window.lastMenu?.defaultPrevented')


def chocolate(p):
    p.keyboard.press('7')
    until(p, "s.phone.held==='alenka'")
    assert p.locator('#belt [data-item=alenka][aria-pressed=true]').count() == 1
    assert not p.locator('#belt .uses').count()
    before = state(p)
    panel = inspect(p, 'alenka')
    canvas = panel.locator('canvas')
    right_click(p, canvas)
    box = canvas.bounding_box()
    x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    p.mouse.move(x, y)
    p.mouse.down()
    p.mouse.move(x + 60, y - 20, steps=5)
    p.mouse.up()
    yaw = float(panel.get_attribute('data-yaw'))
    assert yaw != 0
    lamp = panel.locator('[data-inspect-light]')
    p.keyboard.press('l')
    assert lamp.get_attribute('aria-pressed') == 'true'
    assert float(panel.get_attribute('data-yaw')) == yaw
    lamp.click()
    assert lamp.get_attribute('aria-pressed') == 'false'
    p.mouse.move(x, y)
    p.keyboard.press('ArrowRight')
    assert float(panel.get_attribute('data-yaw')) != yaw
    p.mouse.wheel(0, -120)
    p.wait_for_function("Number(document.querySelector('[data-inspection]').dataset.zoom) > 1")
    panel.locator('[data-reset-view]').click()
    assert float(panel.get_attribute('data-yaw')) == 0
    p.keyboard.press('Shift+=')
    zoom = float(panel.get_attribute('data-zoom'))
    assert zoom > 1
    p.keyboard.press('-')
    assert float(panel.get_attribute('data-zoom')) < zoom
    panel.locator('[data-zoom-in]').click()
    zoom = float(panel.get_attribute('data-zoom'))
    panel.locator('[data-zoom-out]').click()
    assert float(panel.get_attribute('data-zoom')) < zoom
    p.keyboard.press('Home')
    assert float(panel.get_attribute('data-zoom')) == 1
    # Even a real quick key cannot switch the inspected item in the background.
    p.keyboard.press('8')
    close(p)
    until(p, 's.mouseLocked')
    after = state(p)
    for field in ('heading', 'pitchDown', 'verticalFov', 'x', 'z'):
        assert before[field] == after[field], field
    assert after['phone']['held'] == 'alenka'
    assert before['food']['bag'] == after['food']['bag'] == {'alenka': 2}
    assert not after['food']['eating'] and not after['toss']['lying']


def inventory(p):
    p.keyboard.press('i')
    until(p, "s.phone.page==='inventory' && !s.mouseLocked")
    slots = p.locator('.slots > .slot')
    before = slots.evaluate_all('tiles => tiles.map(tile => tile.dataset.item)')
    assert len(before) == 20
    right_click(p, p.locator('.slot:not([data-item])').first)
    assert not p.locator('.itemMenu').count()
    rockets = p.locator('.slot[data-item=rockets]')
    rockets.hover()
    panel = inspect(p, 'rockets')
    p.keyboard.press('Escape')
    panel.wait_for(state='hidden')
    assert state(p)['phone']['page'] == 'inventory'
    right_click(p, p.locator('.slot[data-item=sprayRed]'))
    p.click('.itemMenu [data-examine=sprayRed]')
    panel = inspect(p, 'sprayRed', None)
    p.keyboard.press('r')
    panel.wait_for(state='hidden')
    assert state(p)['phone']['page'] == 'inventory'
    assert slots.evaluate_all('tiles => tiles.map(tile => tile.dataset.item)') == before
    assert state(p)['phone']['held'] == 'alenka'
    assert state(p)['fireworks']['rockets'] == 2
    p.click('#dismiss')
    until(p, 's.mouseLocked')


def touch(p):
    # Let the phone release the cursor. Losing it directly pauses the story.
    p.keyboard.press('z')
    until(p, "s.phone.page==='home' && !s.mouseLocked")
    session = p.context.new_cdp_session(p)
    session.send('Emulation.setTouchEmulationEnabled', {'enabled': True, 'maxTouchPoints': 2})
    p.set_viewport_size({'width': 390, 'height': 730})
    p.keyboard.press('z')
    until(p, "!s.phone.page && !s.mouseLocked")
    p.keyboard.press('7')
    until(p, "s.phone.held==='alenka'")
    p.click('#inspectHeld')
    panel = inspect(p, 'alenka', None)
    box = panel.locator('canvas').bounding_box()
    x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    for event, radius in [('touchStart', 30), ('touchMove', 60), ('touchEnd', 0)]:
        points = [{'id': i, 'x': x + dx, 'y': y} for i, dx in enumerate([-radius, radius])] if radius else []
        session.send('Input.dispatchTouchEvent', {'type': event, 'touchPoints': points})
    assert float(panel.get_attribute('data-zoom')) > 1
    for action, item in [('next', 'sprayRed'), ('prev', 'alenka')]:
        box = p.locator(f'[data-inspect-{action}]').bounding_box()
        point = {'x': box['x'] + box['width'] / 2, 'y': box['y'] + box['height'] / 2}
        session.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [point]})
        session.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        p.wait_for_selector(f'[data-inspection][data-item={item}][data-zoom="1"]')
        assert state(p)['phone']['held'] == 'alenka'
    panel.locator('[data-close-inspection]').click()
    p.wait_for_selector('#dialog[open]', state='detached')
    assert state(p)['food']['bag'] == {'alenka': 2}


def exercise(p):
    get_up(p)
    # The centre of the pitch is clear enough to plant a rocket.
    go(p, 861.44, -459.61, 861.44, -461, 20)
    p.locator('#world').click()
    until(p, 's.mouseLocked')
    p.keyboard.press('r')
    assert not p.locator('#dialog[open]').count()
    assert not state(p)['fireworks']['planted']
    chocolate(p)
    inventory(p)
    p.keyboard.press('8')
    until(p, "s.phone.held==='sprayRed'")
    line = state(p)['spray']['line']
    inspect(p, 'sprayRed', 'Shift+r')
    close(p, 'Escape')
    assert state(p)['spray']['line'] == line
    p.keyboard.press('k')
    assert state(p)['spray']['line'] != line
    p.keyboard.press('x')
    until(p, 's.fireworks.held')
    inspect(p, 'rockets')
    close(p)
    rockets = state(p)['fireworks']
    assert rockets['held'] and rockets['rockets'] == 2 and not rockets['planted']
    p.keyboard.press('k')
    until(p, 's.fireworks.rockets === 1 && s.fireworks.planted.length === 1')
    touch(p)
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
              food: {alenka: 2}, rockets: 2, cans: ['sprayRed'], slots: {alenka: '7', sprayRed: '8'}})""")
            exercise(visit(c, '?game=tuesday&lang=en'))
            print('Inspection, camera, pinch and alternate actions passed.')
        finally:
            b.close()
