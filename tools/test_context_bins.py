"""Choose a single spare in Explore, then put just the held pack in a second bin."""
from test_context_home import choose
from test_strand import browser, errors, go, state, sync_playwright, take, until, visit


def exercise(p):
    go(p, 1207.183, 86.869, 1206.342, 87.437, 44)
    p.keyboard.press('1')
    p.keyboard.press('7')
    until(p, "s.phone.held==='alenka'")
    panel = choose(p)
    assert panel.locator('button').count() == 4
    assert '5' in panel.locator('button').first.inner_text()
    assert 'Pepsi' in panel.locator('[data-intent=single-rest-pepsi]').inner_text()
    p.keyboard.press('Escape')
    assert state(p)['phone']['food']['rest-pepsi'] == 1
    choose(p).locator('[data-intent=single-rest-pepsi]').click()
    until(p, """!s.phone.food['rest-pepsi'] && s.phone.food['rest-buratino']===2 &&
             s.phone.food['rest-petmol']===2 && s.phone.held==='alenka'""")
    p.keyboard.press('q')
    until(p, "s.phone.held==='potato'")
    print('Picked one bottle by its label and kept the other four empties and Q.', flush=True)
    go(p, 1185.890, 112.987, 1185.412, 114.232, 17.55)
    p.keyboard.press('3')
    until(p, "s.phone.held==='rests'")
    held = state(p)['phone']['heldId']
    other = 'rest-petmol' if held == 'rest-buratino' else 'rest-buratino'
    take(p, 'bin the empty')
    until(p, f"!s.phone.held && s.phone.food['{held}']===1 && s.phone.food['{other}']===2")
    print('An explicit pack discarded just one from its stack.', flush=True)
    take(p, 'bin the empties')
    until(p, "!s.phone.food['rest-petmol'] && !s.phone.food['rest-buratino']")
    print('The labelled bulk action took the remaining spares.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.pocket.v1'] = JSON.stringify({
                food:{alenka:3, potato:2, 'rest-petmol':2, 'rest-pepsi':1, 'rest-buratino':2},
                slots:{potato:'1', rests:'3', alenka:'7'}})""")
            p = visit(c, '?lang=en&game=explore#walk=61.12222,29.88239,0,20,65')
            try:
                exercise(p)
                assert not errors, errors
            except Exception:
                phone = state(p)['phone']
                print(phone['food'], phone.get('heldId'), p.locator('#shopDoor').text_content(), errors)
                raise
        finally:
            b.close()
