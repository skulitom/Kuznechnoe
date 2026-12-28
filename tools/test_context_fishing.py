"""A short cast from a pocket and an explicit choice to return a kept fish."""
from test_context_home import choose
from test_strand import browser, errors, go, state, sync_playwright, until, visit


def exercise(p, ice):
    label = 'Lower the line' if ice else 'Cast the line'
    prompt = p.locator('#shopDoor').filter(has_text=label)
    slots = state(p)['phone']['shortcuts']
    assert 'udochka' not in slots
    p.keyboard.press('1')
    p.keyboard.press('7')
    until(p, "s.phone.held === 'alenka'")
    prompt.wait_for(timeout=12000)
    if not ice:
        # Here a hook reaches the lake, but the shore is too far to release a fish.
        assert not p.locator('#shopDoor > small').is_visible()
        go(p, -821, -1516, -821, -1510, 4)
    panel = choose(p)
    assert panel.locator('[data-intent]').first.inner_text().endswith(label)
    assert panel.locator('[data-intent=return-plotva]').is_visible()
    p.keyboard.press('Escape')
    assert state(p)['phone']['food']['okun'] == 2
    choose(p).locator('[data-intent=return-okun]').click()
    until(p, "s.phone.food.okun===1 && s.phone.held==='alenka' && s.fishing.stage==='ready'")
    prompt.wait_for()
    if ice:
        prompt.locator('span').click()
    else:
        p.keyboard.press('e')
    until(p, "s.phone.held === 'udochka' && s.fishing.stage === 'waiting'")
    assert state(p)['fishing'].get('ice', False) == ice
    p.mouse.click(560, 348)
    until(p, "s.phone.held === 'alenka' && s.fishing.stage === 'ready'")
    after = state(p)['phone']
    assert after['shortcuts'] == slots and after['food'] == {'udochka': 1, 'alenka': 2, 'okun': 1, 'plotva': 1}
    p.keyboard.press('q')
    until(p, "s.phone.held === 'rockets'")
    prompt.wait_for()
    p.keyboard.press('e')
    until(p, "s.phone.held === 'udochka'")
    p.keyboard.press('7')
    until(p, "s.phone.held === 'alenka' && s.fishing.stage === 'ready'")
    p.evaluate('advanceTime(250)')
    assert state(p)['phone']['held'] == 'alenka'
    assert not errors, errors
    print(label, 'from a pocket, wind in, recall and switch mid-cast.', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.pocket.v1'] = JSON.stringify({
                rockets:2, food:{alenka:2, udochka:1, okun:2, plotva:1},
                slots:{rockets:'1', alenka:'7'}, layout:{udochka:13}})""")
            for season, at in [('summer', '61.13662290,29.84476526,180,4,60'),
                               ('winter', '61.13653597,29.84477559,350,38,62')]:
                p = visit(c, f'?lang=en&game=explore&season={season}#walk={at}')
                try:
                    exercise(p, season == 'winter')
                except Exception:
                    s = state(p)
                    print(s['x'], s['z'], s['fishing'], s['phone']['held'], p.locator('#shopDoor').text_content(), errors)
                    raise
                p.close()
        finally:
            b.close()
