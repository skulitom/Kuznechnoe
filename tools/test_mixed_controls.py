"""Keep a throw, a cast or a bite with the control that started it."""
from test_strand import browser, errors, state, sync_playwright, until, visit


def exercise(p):
    def pad(trigger, down):
        p.evaluate('''([button, down]) => {
          testPad.buttons[button].pressed = down
          return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
        }''', [trigger, down])

    def hold(number, item):
        p.keyboard.press(number)
        until(p, f"s.phone.heldId === '{item}'")

    def cancel(pointer='mouse'):
        p.evaluate("""pointer => document.querySelector('#world').dispatchEvent(
          new PointerEvent('pointercancel', {bubbles:true, pointerId:pointer === 'mouse' ? 1 : 7, pointerType:pointer})
        )""", pointer)

    until(p, "s.mode === 'walk' && s.phone.shortcuts[0] === 'udochka'")
    p.mouse.click(560, 348)
    p.wait_for_function("document.pointerLockElement?.id === 'world'")

    # Releasing a different button must not spend a ball. The opposite
    # chord (left while aiming with right) deliberately cancels the throw.
    hold('2', 'myach')
    # The browser may interrupt the gesture without a mouseup. Even if a
    # release follows it later, the ball must stay in the bag.
    for button in ('left', 'right'):
        p.mouse.down(button=button)
        until(p, 's.toss.charging')
        cancel('touch')
        assert state(p)['toss']['charging']
        cancel()
        assert not state(p)['toss']['charging']
        p.mouse.up(button=button)
        assert state(p)['toss']['thrown'] == 0
    p.mouse.down()
    until(p, 's.toss.charging')
    p.mouse.click(560, 348, button='right')
    assert state(p)['toss']['charging']
    p.mouse.up()
    until(p, 's.toss.thrown === 1')
    hold('3', 'alenka')
    p.mouse.down(button='right')
    until(p, 's.toss.charging')
    pad(6, True)
    pad(6, False)
    assert state(p)['toss']['charging']
    p.mouse.click(560, 348)
    p.mouse.up(button='right')
    assert not state(p)['toss']['charging'] and state(p)['toss']['thrown'] == 1
    print('Mouse chords and trigger during a throw passed.', flush=True)

    # A spare mouse release, or a second complete press, can happen while
    # the trigger is down. Only the trigger can cast or end the meal.
    pad(7, True)
    until(p, 's.food.holding')
    cancel()
    assert state(p)['food']['holding']
    p.evaluate("window.dispatchEvent(new MouseEvent('mouseup', {button: 0}))")
    assert state(p)['food']['holding']
    pad(7, False)
    assert not state(p)['food']['holding']
    hold('1', 'udochka')
    p.mouse.down()
    until(p, "s.fishing.stage === 'swing'")
    cancel()
    assert state(p)['fishing']['stage'] == 'ready'
    p.mouse.up()
    assert state(p)['fishing']['casts'] == 0
    pad(7, True)
    until(p, "s.fishing.stage === 'swing'")
    p.mouse.click(560, 348)
    assert state(p)['fishing']['stage'] == 'swing'
    pad(7, False)
    until(p, "s.fishing.casts === 1 && s.fishing.stage === 'waiting'")
    p.mouse.click(560, 348)
    until(p, "s.fishing.stage === 'ready'")
    print('Mouse releases during a meal and a cast passed.', flush=True)

    # A chord has a mouseup for each button but only one final pointerup.
    hold('8', 'sprayRed')
    p.mouse.down()
    until(p, 's.spray.spraying')
    p.mouse.down(button='middle')
    p.mouse.up()
    assert not state(p)['spray']['spraying']
    p.mouse.up(button='middle')
    pad(7, True)
    until(p, 's.spray.spraying')
    p.mouse.click(560, 348)
    assert state(p)['spray']['spraying']
    pad(7, False)
    assert not state(p)['spray']['spraying']
    assert not errors, errors
    print('Mouse and trigger paint strokes ended on the intended release.', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""{
              localStorage['kuznechnoe.pocket.v1'] = JSON.stringify({
                food:{udochka:1, myach:2, alenka:16}, cans:['sprayRed'],
                slots:{udochka:'1', myach:'2', alenka:'3', sprayRed:'8'}
              })
              window.testPad = {mapping:'standard', connected:true, index:0, axes:[0,0,0,0],
                buttons:Array.from({length:16}, () => ({value:0, pressed:false}))}
              navigator.getGamepads = () => [window.testPad]
            }""")
            exercise(visit(c, '?lang=en&game=explore&season=summer#walk=61.13662290,29.84476526,180,4,60'))
        finally:
            b.close()
