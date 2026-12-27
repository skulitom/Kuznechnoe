"""Build the laser in the pocket, try it on a path, then put it away."""
from test_strand import browser, errors, state, sync_playwright, until, visit


def pointer(p):
    p.keyboard.press('Tab')
    p.locator('[data-craft]').click()
    for grade in (1, 2):
        p.locator(f'[data-make=laser][data-grade="{grade}"]').click()
    use = p.locator('[data-project=laser] [data-laser]')
    assert use.get_attribute('aria-pressed') == 'false'
    assert use.evaluate('b => document.activeElement === b')
    p.screenshot(path='.cache/laser-menu.png')
    use.click()
    until(p, 's.laser===2')
    if not p.evaluate('!!document.pointerLockElement'):
        p.mouse.click(560, 347)
        p.wait_for_function('!!document.pointerLockElement')
    p.mouse.click(560, 347)
    until(p, 's.pointing.marks.some(m=>m.grade===2)')
    p.wait_for_timeout(420)
    p.screenshot(path='.cache/laser-walk.png')
    p.keyboard.press('Shift+KeyF')
    until(p, '!s.laser && !s.pointing.marks.length')
    # Before the chip, the ordinary pointing gesture has no projected circle.
    # F still operates the flashlight independently of Shift+F.
    light = state(p)['flashlight']
    p.keyboard.press('f')
    until(p, 's.flashlight !== ' + str(light).lower() + ' && !s.laser')
    p.keyboard.press('Shift+KeyF')
    until(p, 's.laser===2')
    p.keyboard.press('Tab')
    p.locator('[data-craft]').click()
    assert use.get_attribute('aria-pressed') == 'true'
    use.click()
    until(p, '!s.laser')
    assert not errors, errors
    print('Both pointer grades crafted. Laser aim, stowing and flashlight controls passed.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= '{"food":{"rest-jam":1,"rest-sgush":1}}'""")
            pointer(visit(c, '?lang=en&game=tuesday#walk=61.12222077,29.88239896,0,61.6,65'))
        finally:
            b.close()
