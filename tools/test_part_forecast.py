"""From the red control in Inspect to a pickup and a second, selectable forecast."""
from test_bin_route import browser, errors, get_up, go, state, sync_playwright, take, until, visit


def inspect(p):
    p.keyboard.press('i')
    p.click('.slot[data-item=pogoda]', button='right')
    p.click('[data-examine=pogoda]')
    p.wait_for_selector('[data-test-dial]')


def close(p):
    p.keyboard.press('Escape')
    p.wait_for_selector('[data-inspection]', state='detached')
    p.click('#dismiss')
    p.wait_for_selector('#dialog[open]', state='detached')


def exercise(p):
    get_up(p)
    go(p, 457.059, -104.615, 456.734, -103.47, 39)
    p.keyboard.press('i')
    p.click('[data-today]')
    p.click('.leadInspect[data-examine=pogoda]')
    p.wait_for_selector('[data-test-dial]')
    p.click('[data-test-dial]')
    p.wait_for_selector('[data-result=rain]')
    assert not p.locator('[data-predict]').count()
    assert state(p)['partForecast']['id'] == 'kondensator'
    assert 'Right here' in p.inner_text('.weatherPrint')
    p.click('[data-fold-forecast]')
    close(p)
    p.locator('#questList li').filter(has_text='Find the capacitor in the rain').wait_for()
    take(p, 'capacitor')
    until(p, '!s.partForecast && s.food.bag.kondensator')
    p.click('#season')
    for i, part in enumerate(['kondensator', 'plata', 'transformator']):
        p.click(f'#menu [data-socket={part}]')
        until(p, f's.dial.mine==={i+1}')
    p.keyboard.press('Escape')
    inspect(p)
    p.keyboard.press('e')
    p.wait_for_selector('.weatherParts')
    assert p.locator('[data-predict]').count() == 9
    p.click('[data-predict=kondensator]')
    p.wait_for_selector('[data-result=dry]')
    assert not state(p).get('partForecast')
    p.click('[data-predict=plata]')
    p.wait_for_selector('[data-result=rain]')
    assert state(p)['partForecast']['id'] == 'plata'
    p.click('[data-predict=transformator]')
    assert state(p)['partForecast']['id'] == 'transformator'
    assert ' m · ' in p.inner_text('.weatherPrint')
    p.keyboard.press('Escape')
    p.wait_for_selector('.forecastPaper', state='detached')
    close(p)
    p.keyboard.press('i')
    p.click('[data-today]')
    p.click('.daySheet [data-examine=pogoda]')
    p.wait_for_selector('[data-test-dial]')
    assert state(p)['weather'] == 'clear'
    assert not errors, errors
    print('Found a real part, picked it up, chose a new part and re-opened the instrument from Objectives.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                food:{pogoda:1,plata:1,transformator:1},pack:true,neural:true,issued:true,
                dialParts:[],notes:{devices:['pogoda']}})""")
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
