"""Let Stepan listen to a pocket mushroom without taking it or changing Q."""
from test_context_home import choose
from test_grandma import wake
from test_strand import browser, errors, go, state, sync_playwright, until, visit


def exercise(p):
    wake(p)
    p.keyboard.press('7')
    until(p, "s.phone.held==='alenka'")
    go(p, 591.45, -110.2, 589, -109, 9.7)
    until(p, 's.picker && !s.picker.item')
    panel = choose(p)
    assert panel.locator('[data-intent$="-kryuk"]').count() == 1
    assert panel.locator('[data-intent$="-muhomor"]').count() == 0
    assert state(p)['phone']['held'] == 'alenka'
    p.keyboard.press('Escape')
    until(p, 's.picker && !s.picker.item')
    choose(p).locator('[data-intent$="-lisichka"]').click()
    until(p, "s.picker?.item==='lisichka' && s.picker.pointing")
    until(p, "s.phone.held==='alenka' && s.phone.food.lisichka===1")
    p.keyboard.press('q')
    until(p, "!s.phone.held")
    p.keyboard.press('q')
    until(p, "s.phone.held==='alenka'")
    assert not errors, errors
    print('Stepan listened, pointed and left the bag and quick selection intact.', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                neural:true,food:{alenka:4,lisichka:1,muhomor:1,kryuk:1},slots:{alenka:'7'}})""")
            p = visit(c, '?lang=en&game=tuesday&season=summer&time=daytime')
            try:
                exercise(p)
            except Exception:
                s = state(p)
                print(s['x'], s['z'], s.get('picker'), s['food'], p.locator('#shopDoor').text_content(), errors)
                raise
        finally:
            b.close()
