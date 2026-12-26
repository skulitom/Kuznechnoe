"""One near-midnight save. Use the real watch, light and Forecast storage, then wake up."""
from playwright.sync_api import sync_playwright
from test_strand import browser, errors, go, until, visit
from test_strand import state


def exercise(p):
    p.wait_for_function("document.querySelector('#eyelids').style.getPropertyValue('--shut')==='0'")
    p.keyboard.press('i')
    assert not p.locator('.slot[data-item=lens], .slot[data-item=nitka], .slot[data-item=kryuk]').count()
    used = p.locator('.packMeter progress')
    n = int(used.get_attribute('value'))
    p.click('[data-wear=neck] summary')
    p.click('[data-wear=neck] [data-clip=""]')
    assert int(used.get_attribute('value')) == n + 1 and p.locator('.slot[data-item=lens]').count() == 1
    p.click('[data-wear=neck] [data-clip=lens]')
    assert int(used.get_attribute('value')) == n and not p.locator('.slot[data-item=lens]').count()
    p.click('[data-wear=watch] summary')
    p.wait_for_selector('.watchFace strong')
    before = state(p)['watch']
    assert before['day'] == 3 and before['gear'] and before['limit'] == 1, before
    assert 'Day 3' in p.inner_text('.watchFace')
    p.click('[data-wear=light] summary')
    p.click('[data-light]')
    until(p, 's.flashlight')
    p.click('[data-wear=hip] summary')
    p.click('[data-wear=hip] [data-clip=kryuk]')
    assert 'Hook' in p.get_attribute('[data-wear=hip] summary', 'title')
    p.click('.slot[data-item=alenka]')
    p.click('[data-protect=alenka]')
    p.wait_for_selector('[data-protect=alenka][aria-pressed=true]')
    p.click('.slot[data-item=rockets]')
    assert p.is_disabled('[data-protect=rockets]')
    assert state(p)['watch']['left'] == before['left']
    p.keyboard.press('Escape')
    go(p, 435, -108.5, 435.5, -110, 20)
    until(p, 's.watch.day === 4 && s.seated')
    after = state(p)
    assert [after[k] for k in ('season', 'weather', 'timeOfDay', 'event')] == ['Summer', 'clear', 'morning', 'none']
    assert after['watch']['time'].startswith('06:') and after['watch']['kept'] == ['alenka']
    assert not after['flashlight'] and after['shoes'] == 'rubber'
    assert after['phone']['food'] == {'alenka': 2, 'pogoda': 1, 'kryuk': 1, 'nitka': 1}
    assert not after['fireworks']['rockets'] and not after['fireworks']['sparklers']
    assert after['phone']['pack'] and after['phone']['clips']['hip'] == 'kryuk'
    assert after['condition']['health'] == 100 and not errors, errors
    print('The watch, flashlight, swapped clips, paused inventory, storage limit and morning reset passed.')

    p.wait_for_function("document.querySelector('#eyelids').style.getPropertyValue('--shut')==='0'")
    if state(p)['seated']:
        p.keyboard.press('e')
        until(p, '!s.seated')
    go(p, 438, -99, 437, -100.6, 6)
    p.keyboard.press('i')
    p.click('[data-equipped=lens]')
    p.click('[data-inspect=lens]')
    p.click('[data-put=lens]')
    until(p, "s.phone.lenses===0")
    assert not errors, errors
    print('Equipped binoculars put down from their neck slot.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""const key = 'kuznechnoe.tuesday.'
                localStorage[key+'watch.v1'] ??= '3 2689'
                localStorage[key+'season'] ??= 'winter'
                localStorage[key+'pocket.v1'] ??= JSON.stringify({
                    care:{injury:{health:72,cut:true},dressings:1}, pack:true, kerchief:{met:true},
                    food:{alenka:2, buratino:3, pogoda:1, kryuk:1, nitka:1}, dialParts:['kondensator'],
                    pairs:['rubber'], shoes:'rubber', rockets:2, sparklers:3})""")
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
