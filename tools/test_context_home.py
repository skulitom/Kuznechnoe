"""Tap and hold on shared kitchen equipment, using supplies in any pocket."""
import json
import subprocess
import sys

from test_crew_breakfast import at
from test_strand import browser, errors, state, sync_playwright, take, until, visit


def plan():
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import { spot, kettleAt, worktop } from './src/teaPlan.js'
        import { sink } from './src/waterPlan.js'
        import { stove, hob } from './src/cooking.js'
        console.log(JSON.stringify([spot([1.05,-4]), sink, spot(kettleAt,worktop + .12),
            spot([stove[0],-4.6]), spot(stove,hob)]))
    """], text=True))


def choose(p):
    p.locator('#shopDoor > small:visible').wait_for()
    p.keyboard.down('e')
    p.wait_for_selector('.walkOptions')
    p.keyboard.up('e')
    return p.locator('.walkOptions')


def slide_off_tap(p):
    button = p.locator('#shopDoor').filter(has_text='Turn on the tap')
    button.wait_for()
    assert not button.locator('small').is_visible()
    rect = button.bounding_box()
    x, y = rect['x'] + rect['width'] / 2, rect['y']
    finger = p.context.new_cdp_session(p)
    try:
        # A small drift can still produce a click on the captured button.
        for event, dy in [('touchStart', 2), ('touchMove', -4)]:
            finger.send('Input.dispatchTouchEvent', {'type': event, 'touchPoints': [{'x': x, 'y': y + dy}]})
        finger.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    finally:
        finger.detach()
    p.evaluate('advanceTime(100)')
    assert not state(p)['water']['sink']


def hold_touch(p):
    p.locator('#shopDoor > small:visible').wait_for()
    rect = p.locator('#shopDoor > span').bounding_box()
    point = {'x': rect['x'] + rect['width'] / 2, 'y': rect['y'] + rect['height'] / 2}
    finger = p.context.new_cdp_session(p)

    def touch(event, *points):
        finger.send('Input.dispatchTouchEvent', {'type': event, 'touchPoints': list(points)})

    try:
        touch('touchStart', point)
        touch('touchMove', {'x': point['x'], 'y': point['y'] - 100})
        p.wait_for_timeout(350)
        touch('touchEnd')
        assert not p.locator('.walkOptions').is_visible()
        # Touch capture keeps the original target across the divider.
        badge = p.locator('#shopDoor > small:visible').bounding_box()
        y = badge['y'] + badge['height'] / 2
        touch('touchStart', {'x': badge['x'] - 3, 'y': y})
        touch('touchMove', {'x': badge['x'] + 3, 'y': y})
        touch('touchEnd')
        p.wait_for_selector('.walkOptions')
        p.locator('#dismiss').tap()
        p.locator('#shopDoor > small:visible').wait_for()
        touch('touchStart', point)
        p.wait_for_selector('.walkOptions')
        touch('touchEnd')
    finally:
        finger.detach()
    assert p.locator('.walkOptions').is_visible()
    assert state(p)['water']['sink'] and not state(p)['flask']


def choose_on_pad(p):
    def button(index, pressed):
        p.evaluate('([i, pressed]) => window.testPad.buttons[i].pressed = pressed', [index, pressed])
        p.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))")

    def hold():
        p.locator('#shopDoor > small:visible').wait_for()
        button(2, True)
        p.wait_for_selector('.walkOptions[data-device=pad]')
        button(2, False)
        assert state(p)['phone']['food']['thermos'] == 2

    hold()
    button(1, True)
    button(1, False)
    p.wait_for_selector('.walkOptions', state='hidden')
    hold()
    for key in [13, 0]:
        button(key, True)
        button(key, False)


def exercise(p):
    approach, sink, kettle, by_pan, pan = plan()
    p.wait_for_function("document.querySelector('#eyelids').style.getPropertyValue('--shut')==='0'")
    # Stand before measuring eye height for the aim.
    at(p, approach)
    at(p, approach, sink)
    p.keyboard.press('7')
    until(p, "s.phone.held==='alenka'")
    if '--touch' in sys.argv:
        slide_off_tap(p)
    take(p, 'turn on the tap')
    if '--touch' in sys.argv:
        hold_touch(p)
        p.locator('#dismiss').tap()
    else:
        p.locator('#shopDoor > small:visible').wait_for()
        p.keyboard.press('F1')
        assert p.locator('[data-walk-action]').first.inner_text() == 'Fill flask · hold for other choices'
        p.locator('#dialog summary').filter(has_text='Things to try').click()
        assert p.locator('#tips-home').is_visible()
        p.keyboard.press('Escape')
        assert state(p)['water']['sink'] and not state(p)['flask']
        # A slight mouse drift across the divider must not fill the flask.
        badge = p.locator('#shopDoor > small:visible').bounding_box()
        y = badge['y'] + badge['height'] / 2
        p.mouse.move(badge['x'] + 3, y)
        p.mouse.down()
        p.mouse.move(badge['x'] - 3, y)
        p.mouse.up()
        p.wait_for_selector('.walkOptions')
        p.keyboard.press('Escape')
        choose(p)
        p.keyboard.press('Escape')
    until(p, '!s.flask')
    if '--touch' in sys.argv:
        p.locator('#shopDoor > span').filter(has_text='Fill flask').tap()
    else:
        take(p, 'fill flask')
    until(p, 's.flask?.left===2')
    if '--touch' in sys.argv:
        p.locator('#shopDoor > span').filter(has_text='Turn off the tap').tap()
    else:
        take(p, 'turn off the tap')
    until(p, "s.phone.held==='alenka' && !s.water.sink")
    print('Tap, cancel, fill and shut off the water.', flush=True)
    at(p, approach, kettle)
    if '--pad' in sys.argv:
        choose_on_pad(p)
    else:
        panel = choose(p)
        assert panel.locator('button[data-intent=boil]').count() == 1
        assert state(p)['phone']['food']['thermos'] == 2
        p.keyboard.press('End')
        assert panel.locator('button').last.evaluate('b=>b===document.activeElement')
        p.keyboard.press('Home')
        assert panel.locator('button').first.evaluate('b=>b===document.activeElement')
        p.keyboard.press('ArrowDown')
        p.keyboard.press('Enter')
    until(p, 's.tea.boil!==null')
    p.evaluate('advanceTime(6500)')
    p.locator('#shopDoor').filter(has_text='Heat flask water').wait_for()
    panel = choose(p)
    assert panel.locator('button').count() == 3
    p.keyboard.press('2')
    until(p, "s.phone.food.thermos===7 && s.flask.kind==='cool' && s.tea.hot")
    take(p, 'heat flask water')
    until(p, "s.flask.kind==='hot' && s.tea.hot")
    take(p, 'brew the tea')
    until(p, "s.tea.pot && s.phone.held==='alenka'")
    # The teapot is full at the start of the pour. The kettle keeps the
    # action prompt until it returns to the counter, even beside the pan.
    p.evaluate('advanceTime(3500)')
    until(p, "s.tea.pot && !s.tea.busy")
    print('Boil, refill a pocket thermos, heat water and make tea.', flush=True)
    at(p, by_pan, pan)
    if '--touch' in sys.argv:
        p.set_viewport_size({'width': 320, 'height': 600})
        badge = p.locator('#shopDoor > small:visible')
        badge.wait_for()
        assert badge.evaluate("""el => {
            const b = el.getBoundingClientRect(), prompt = el.parentElement
            return b.height >= 44 && b.width >= 44 && b.right <= innerWidth &&
                prompt.scrollWidth <= prompt.clientWidth && prompt.getBoundingClientRect().right - b.right <= 2
        }""")
        # Tapping the far edge of Hold should open the list, never cook the default dish.
        rect = p.locator('#shopDoor').bounding_box()
        p.touchscreen.tap(rect['x'] + rect['width'] - 3, rect['y'] + rect['height'] / 2)
        choices = p.locator('.walkOptions > div')
        choices.wait_for()
        assert choices.evaluate('el => el.scrollWidth <= el.clientWidth')
        p.locator('.walkOptions [data-intent=potato]').tap()
    else:
        p.locator('#shopDoor > small').click()
        p.locator('.walkOptions [data-intent=potato]').click()
    until(p, "s.kitchen.pot?.dish==='home-potatoes' && !s.phone.food.potato")
    assert state(p)['phone']['food']['muka'] == 1
    assert state(p)['phone']['held'] == 'alenka'
    assert not errors, errors
    print('Choose just the potato, leaving the flour and hand alone.', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            if '--touch' in sys.argv:
                c = b.new_context(viewport={'width': 390, 'height': 768}, has_touch=True, is_mobile=True)
            if '--pad' in sys.argv:
                c.add_init_script("""window.testPad = {mapping:'standard', connected:true, index:0, axes:[0,0,0,0],
                    buttons:Array.from({length:16},()=>({value:0,pressed:false}))}
                    navigator.getGamepads = () => [window.testPad]""")
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                crafts:{flask:2}, food:{thermos:2, alenka:2, potato:1, muka:1}, slots:{alenka:'7'}})""")
            p = visit(c, '?lang=en&game=tuesday')
            try:
                exercise(p)
            except Exception:
                s = state(p)
                print({k: s.get(k) for k in ('apartment','tea','kitchen','water','flask','food')},
                      p.locator('#shopDoor').text_content(), errors)
                raise
        finally:
            b.close()
