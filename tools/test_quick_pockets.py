"""Take exact items from shared slots in a walk. Uses the protected browser from test_games."""
from test_strand import browser, errors, state, sync_playwright, until, visit

walk = '?lang=en&game=explore#walk=61.12222077,29.88239896,0,61.6,65'


def exercise(p):
    def held(item):
        until(p, f's.phone.heldId === "{item}"' if item else 's.phone.heldId === null')

    def show():
        p.keyboard.down('1')
        p.wait_for_selector('.quickSheet[data-stack=mushrooms]')
        p.keyboard.up('1')

    def pad(index, down=True):
        p.evaluate('([i, pressed]) => window.testPad.buttons[i].pressed = pressed', [index, down])
        # Let the game read both edges even on a slow software renderer.
        p.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))")

    def tap(index):
        # The next sample sees the release, even below four frames a second.
        p.evaluate('''i=>new Promise(done=>{
          const b = window.testPad.buttons[i]
          b.pressed = true
          requestAnimationFrame(()=>{
            b.pressed = false
            requestAnimationFrame(()=>done())
          })
        })''', index)

    until(p, "s.mode==='walk' && s.phone.shortcuts[0]==='mushrooms'")
    show()
    held(None)
    choices = p.locator('[data-draw]').evaluate_all('all=>all.map(b=>b.dataset.draw)')
    assert len(choices) == 3
    p.keyboard.press('3')
    held(choices[2])
    p.keyboard.press('1')
    held(None)
    p.keyboard.press('1')
    held(choices[2])
    print('Tap, hold and direct draw passed.', flush=True)
    show()
    assert p.evaluate("document.activeElement.dataset.draw") == choices[2]
    p.keyboard.press('Home')
    p.keyboard.press('Escape')
    held(choices[2])
    p.keyboard.press(']')
    held(choices[0])
    p.keyboard.press('q')
    held(choices[2])
    p.keyboard.press('q')
    held(choices[0])
    print('Cancellation, wrap and exact Q recall passed.', flush=True)

    # With a mixed stack in hand a single wheel notch still changes slots.
    p.mouse.move(p.viewport_size['width'] * .5, p.viewport_size['height'] * .4)
    p.mouse.wheel(0, 120)
    until(p, "s.phone.held==='fish'")
    p.mouse.wheel(0, -120)
    held(choices[0])
    print('Wheel passed.', flush=True)
    pad(5)
    p.wait_for_selector('.quickSheet[data-device=pad]')
    pad(5, False)
    tap(15)
    tap(0)
    held(choices[1])
    print('D-pad and confirmation passed.', flush=True)
    # A controller in another window must not open this phone, rotate the
    # camera, or switch pockets on a shoulder release after focus returns.
    before = state(p)['heading']
    p.evaluate("""() => {
      window.dispatchEvent(new FocusEvent('blur'))
      window.testPad.axes[2] = 1
    }""")
    tap(3)
    pad(5)
    p.evaluate("""() => {
      window.testPad.axes[2] = 0
      window.dispatchEvent(new FocusEvent('focus'))
    }""")
    pad(5, False)
    assert not p.locator('dialog[open]').count()
    assert state(p)['heading'] == before
    held(choices[1])
    tap(5)
    until(p, "s.phone.held==='fish'")
    tap(4)
    held(choices[1])
    print('Wheel, shoulders, D-pad and confirmation passed.', flush=True)

    # Opening another panel cancels a pending press, including on key-up.
    p.keyboard.down('1')
    p.keyboard.press('Tab')
    p.keyboard.up('1')
    tile = '.slot[data-item=mushrooms]'
    p.wait_for_selector(tile)
    assert p.get_attribute(tile, 'data-front') == choices[1]
    p.click(tile)
    assert p.get_attribute('[data-variant][aria-pressed=true]', 'data-variant') == choices[1]
    p.keyboard.press('Home')
    assert p.get_attribute('[data-variant][aria-pressed=true]', 'data-variant') == choices[0]
    p.click(f'[data-set-front="{choices[0]}"]')
    assert state(p)['phone']['stackPicks']['mushrooms'] == choices[0]
    held(choices[1])
    p.click(f'[data-hold="{choices[0]}"]')
    held(choices[0])
    assert state(p)['phone']['stackPicks']['mushrooms'] == choices[0]
    # Placing is reversible until confirmed. The held variant survives an
    # unnumbered destination, a cancellation, and a return to the belt.
    p.keyboard.press('Tab')
    p.wait_for_selector(tile)
    p.focus(tile)
    p.keyboard.press('m')
    p.wait_for_selector('.slots.placing')
    p.keyboard.press('End')
    p.keyboard.press('Enter')
    assert p.locator('.slots > .slot:last-child[data-item=mushrooms]').count()
    assert not p.get_attribute(tile, 'data-key')
    p.keyboard.press('m')
    p.keyboard.press('Escape')
    assert not p.locator('.slots.placing').count()
    assert p.locator('.slots > .slot:last-child[data-item=mushrooms]').count()
    p.keyboard.press('m')
    p.keyboard.press('1')
    assert p.get_attribute(tile, 'data-key') == '1'
    assert p.get_attribute(tile, 'data-front') == choices[0]
    held(choices[0])
    print('Move, cancel and return to a shortcut passed.', flush=True)
    p.keyboard.press('/')
    p.wait_for_selector('.bagIndex input:focus')
    p.keyboard.type('1 chan')
    assert p.locator('[data-result]:visible').count() == 1
    p.keyboard.press('Enter')
    assert p.locator('[data-variant=lisichka][aria-pressed=true]').count()
    assert state(p)['phone']['stackPicks']['mushrooms'] == choices[0]
    held(choices[0])
    p.keyboard.press('Escape')
    assert p.locator('[data-result=lisichka]:focus').count()
    assert p.input_value('.bagIndex input') == '1 chan'
    p.keyboard.press('Escape')
    assert not p.locator('.bagIndex').count()
    assert p.get_attribute(tile, 'data-key') == '1'
    print('Inventory search, exact match and Back passed.', flush=True)

    # Losing a controller is not a command to let go of the item.
    p.keyboard.press('Escape')
    p.keyboard.press('3')
    held('alenka')
    before = state(p)['toss']['thrown']
    pad(6)
    assert state(p)['toss']['charging']
    p.evaluate('testPad.connected = false')
    until(p, '!s.toss.charging')
    held('alenka')
    assert state(p)['toss']['thrown'] == before
    p.evaluate('testPad.connected = true')
    pad(6, False)

    # A second pad takes over while the first is aiming with RT.
    p.keyboard.press('4')
    held('myach')
    p.evaluate("""() => {
      window.otherPad = { ...structuredClone(testPad), index: 1 }
      navigator.getGamepads = () => [testPad, otherPad]
    }""")
    pad(7)
    assert state(p)['toss']['charging']
    p.evaluate('otherPad.buttons[10].pressed = true')
    until(p, '!s.toss.charging')
    pad(7, False)
    held('myach')
    assert state(p)['toss']['thrown'] == before
    # A new press and release on the original pad still launches once.
    pad(7)
    pad(7, False)
    assert state(p)['toss']['thrown'] == before + 1
    print('Unplugging or switching pads cancelled aiming. A deliberate release threw once.', flush=True)
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""{
              localStorage['kuznechnoe.pocket.v1'] = JSON.stringify({
                food: {bely:1, lisichka:2, openok:1, okun:1, shchuka:1, alenka:3, myach:1},
                slots: {mushrooms:'1', fish:'2', alenka:'3', myach:'4'}
              })
              window.testPad = {mapping:'standard', connected:true, index:0, axes:[0,0,0,0],
                buttons:Array.from({length:16},()=>({value:0,pressed:false}))}
              navigator.getGamepads = () => [window.testPad]
            }""")
            exercise(visit(c, walk))
            print('Inventory handoff and saved picks passed.')
        finally:
            b.close()
