"""One near-midnight save. Use the real watch, light and Forecast storage, then wake up."""
import math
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
    assert 'min' not in p.inner_text('.watchFace')
    p.click('[data-wear=watch] [data-clip=""]')
    assert not p.locator('[data-wear=watch] [data-watch]').count()
    p.click('[data-app=home]')
    assert p.inner_text('.phoneClock time') == before['time']
    assert p.inner_text('.phoneStatus time') == before['time']
    p.click('[data-app=inventory]')
    p.click('[data-today]')
    assert p.inner_text('.daySlip strong') == 'Night'
    p.click('[data-today]')
    p.click('.slot[data-item=watch]')
    p.click('.itemActions [data-clip=watch]')
    assert p.inner_text('.phoneStatus time') == before['time']
    assert not p.locator('.slot[data-item=watch]').count()
    p.click('[data-wear=light] summary')
    p.click('[data-light]')
    until(p, 's.flashlight')
    p.click('[data-wear=light] [data-clip=""]')
    until(p, '!s.flashlight')
    assert p.is_disabled('#flashlight') and p.is_disabled('#menuFlashlight')
    p.click('.slot[data-item=light]')
    p.click('.itemActions [data-clip=light]')
    assert p.is_enabled('#flashlight') and p.is_enabled('#menuFlashlight')
    assert not p.locator('.slot[data-item=light]').count()
    if not p.locator('[data-wear=light][open]').count():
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
    p.click('[data-today]')
    assert 'Protect supplies' not in p.inner_text('.dayLeads')
    assert 'min' not in p.inner_text('.daySlip')
    p.click('[data-save-stack=alenka]')
    assert not p.is_disabled('[data-save-stack=rockets]')
    p.click('[data-save-stack=alenka]')
    assert p.is_disabled('[data-save-stack=rockets]')
    assert not p.locator('[data-return=home]').count()
    p.click('[data-today]')
    assert state(p)['watch']['left'] == before['left']
    p.click('#dismiss')
    go(p, 435, -108.5, 435.5, -110, 20)
    until(p, 's.watch.day === 4 && s.seated')
    after = state(p)
    assert [after[k] for k in ('season', 'weather', 'timeOfDay', 'event')] == ['Summer', 'clear', 'morning', 'none']
    assert after['watch']['time'].startswith('06:') and after['watch']['kept'] == ['alenka']
    assert not after['flashlight'] and after['shoes'] == 'rubber'
    assert after['phone']['food'] == {'alenka': 2, 'karta': 1, 'pogoda': 1, 'kryuk': 1, 'nitka': 1}
    assert not after['fireworks']['rockets'] and not after['fireworks']['sparklers']
    assert after['phone']['pack'] and after['phone']['clips']['hip'] == 'kryuk'
    assert after['condition']['health'] == 100 and not errors, errors
    print('The watch, flashlight, swapped clips, paused inventory, storage limit and morning reset passed.')

    p.wait_for_function("document.querySelector('#eyelids').style.getPropertyValue('--shut')==='0'")
    if state(p)['seated']:
        p.keyboard.press('e')
        until(p, '!s.seated')
    assert after['tea']['cups'] == [4, 0, 0, 0, 0], after['tea']
    assert after['phone']['morning'] == {'lost': 3, 'kept': ['alenka']}
    x, z = 1211.041, 94.120
    g = state(p)['grandma']
    yaw = math.degrees(math.atan2(g['x'] - x, z - g['z'])) % 360
    p.evaluate("h => {location.hash=h}", f'walk={61.123-z/111430:.8f},{29.86+x/53890:.8f},{yaw:.2f},16,65,25')
    until(p, "s.grandma.visible && s.grandma.offer==='sew'")
    assert not state(p)['strand']['survey']
    p.keyboard.press('e')
    until(p, 's.grandma.cloth?.inside')
    p.keyboard.press('i')
    p.click('[data-today]')
    assert 'Alyonka' in p.locator('.lastDawn').first.inner_text()
    assert 'Tea on the kitchen table' in p.inner_text('.daySheet')
    p.click('[data-return=home]')
    assert 'outside' in p.inner_text('.dayRides [role=status]')
    p.click('#dismiss')
    go(p, 438, -99, 437, -100.6, 6)
    p.keyboard.press('i')
    p.click('[data-today]')
    p.click('[data-return=home]')
    until(p, 's.mode==="walk" && !s.phone.page && Math.hypot(s.x-1206.25,s.z-86.5)<2.1')
    print('Grandma recognised an earlier discovery. Returned to the front steps with the map.')
    go(p, 437, -99, 437, -100.6, 6)
    p.keyboard.press('i')
    p.click('[data-equipped=lens]')
    p.click('[data-inspect=lens]')
    p.click('[data-put=lens]')
    until(p, "s.phone.lenses===0")
    assert not errors, errors
    print('Equipped binoculars put down from their neck slot.')
    p.click('.slot[data-item=alenka]')
    p.click('[data-eat=alenka]')
    until(p, 's.condition.foodRecovery===12')
    assert not errors, errors
    print('A protected snack carried over and provided walking recovery.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""const key = 'kuznechnoe.tuesday.v2.'
                localStorage[key+'watch.v1'] ??= '3 2689'
                localStorage[key+'discoveries.v1'] ??= '16384'
                localStorage[key+'season'] ??= 'winter'
                localStorage[key+'pocket.v1'] ??= JSON.stringify({
                    neural:true, issued:true, care:{injury:{health:72,cut:true},dressings:1}, pack:true, kerchief:{met:true,tea:true},
                    food:{alenka:2, buratino:3, karta:1, pogoda:1, kryuk:1, nitka:1}, dialParts:['kondensator'],
                    pairs:['rubber'], shoes:'rubber', rockets:2, sparklers:3})""")
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
