"""A toast and a slice straight from the bag, without changing either quick selection."""
from test_context_home import choose
from test_grandma import face, wake
from test_strand import browser, errors, state, sync_playwright, until, visit


def exercise(p):
    wake(p)
    p.keyboard.press('7')
    until(p, "s.food.held==='alenka'")
    face(p)
    panel = choose(p)
    assert panel.locator('[data-intent=greet]').count()
    assert panel.locator('[data-intent=pie-home-pie]').count()
    assert state(p)['phone']['food']['home-pie'] == 3
    panel.locator('[data-intent=tea-flask-tea]').click()
    until(p, "s.grandma.visits?.tea && s.food.held==='alenka'")
    assert state(p)['phone']['food']['flask-tea'] == 3
    face(p, 'show')
    choose(p).locator('[data-intent=pie-home-pie]').click()
    until(p, "s.grandma.act==='taste' && !s.phone.food['home-pie']")
    assert state(p)['food']['held'] == 'alenka'
    p.keyboard.press('q')
    until(p, '!s.phone.held')
    p.keyboard.press('q')
    until(p, "s.food.held==='alenka'")
    assert not errors, errors
    print('A toast kept all the tea. One whole slice went to Grandma and Q still returned to chocolate.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                food:{alenka:4,'home-pie':3,'flask-tea':3,kryuk:1}, slots:{alenka:'7'}})""")
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
