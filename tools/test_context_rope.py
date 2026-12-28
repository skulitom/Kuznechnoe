"""Tie an unnumbered pocket rope at the quarry without changing the selected item."""
from test_strand import browser, errors, state, sync_playwright, until, visit


def exercise(p):
    prompt = p.locator('#shopDoor')
    tie = prompt.filter(has_text='Tie the rope')
    tie.wait_for()
    before = state(p)['phone']
    assert before['food']['verevka'] == 1 and 'verevka' not in before['shortcuts']
    assert before['held'] is None

    p.keyboard.press('1')
    p.keyboard.press('7')
    until(p, "s.phone.held === 'alenka'")
    tie.wait_for()
    p.keyboard.press('e')
    until(p, 's.ropes.hanging.length === 1')
    prompt.filter(has_text='Go down the rope').wait_for(timeout=10000)
    after = state(p)['phone']
    assert after['held'] == 'alenka' and after['shortcuts'] == before['shortcuts']
    assert after['food'] == {'alenka': 2}
    p.keyboard.press('q')
    until(p, "s.phone.held === 'rockets'")
    p.keyboard.press('e')
    until(p, 's.climbing')
    assert len(state(p)['ropes']['hanging']) == 1
    assert not errors, errors
    print('Tied a pocket rope, kept the held item, recalled the previous selection and climbed down.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.pocket.v1'] = JSON.stringify({
                rockets:2, food:{alenka:2, verevka:1},
                slots:{rockets:'1', alenka:'7'}, layout:{verevka:13}})""")
            # A shared tree above the quarry wall, with a clear drop in front.
            page = visit(c, '?lang=en&game=explore#walk=61.13638163,29.88542120,312,20,65')
            try:
                exercise(page)
            except Exception:
                s = state(page)
                print(s['x'], s['z'], s['heading'], s['ropes'], s['phone']['held'],
                      page.locator('#shopDoor').text_content(), errors, flush=True)
                raise
        finally:
            b.close()
