"""One near-midnight save. Check the watch, stow a snack in a bin and collect it after waking."""
from test_grandma import face
from test_bin_route import browser, collect_stack, errors, go, send_stack, state, stow_paper, sync_playwright, until, visit


def exercise(p):
    p.wait_for_function("document.querySelector('#eyelids').style.getPropertyValue('--shut')==='0'")
    p.keyboard.press('i')
    assert not p.locator('.slot[data-item=lens]').count()
    assert p.locator('.slot[data-item=nitka], .slot[data-item=kryuk]').count() == 2
    assert p.locator('.slot[data-item=pogoda]').count() == 1
    assert 'felt' in state(p)['phone']['pairs']
    used = p.locator('.packMeter progress')
    n = int(used.get_attribute('value'))
    p.click('[data-wear=neck] summary')
    p.click('[data-wear=neck] [data-clip=""]')
    assert int(used.get_attribute('value')) == n + 1 and p.locator('.slot[data-item=lens]').count() == 1
    assert not p.locator('[data-wear=neck][open]').count()
    p.click('[data-wear=neck] summary')
    p.click('[data-wear=neck] [data-clip=lens]')
    assert int(used.get_attribute('value')) == n and not p.locator('.slot[data-item=lens]').count()
    p.click('[data-wear=watch] summary')
    p.wait_for_selector('.watchFace strong')
    before = state(p)['watch']
    assert before['day'] == 3 and before['gear'] and before['limit'] == 1, before
    assert 'Tue 14' in p.inner_text('.watchFace')
    assert 'min' not in p.inner_text('.watchFace')
    p.click('[data-wear=watch] [data-clip=""]')
    assert not p.locator('[data-wear=watch] [data-watch]').count()
    p.click('[data-app=home]')
    assert p.inner_text('.phoneClock time') == before['time']
    assert p.inner_text('.phoneClock b') == 'Tue, 14 Jun'
    assert p.inner_text('.phoneStatus time') == before['time']
    p.click('[data-app=inventory]')
    p.click('[data-today]')
    assert p.inner_text('.daySlip strong') == 'Night'
    p.click('[data-today]')
    p.click('.slot[data-item=watch]', button='right')
    p.click('.itemActions [data-clip=watch]')
    assert p.inner_text('.phoneStatus time') == before['time']
    assert not p.locator('.slot[data-item=watch]').count()
    p.click('[data-wear=light] summary')
    p.click('[data-light]')
    until(p, 's.flashlight')
    p.click('[data-wear=light] [data-clip=""]')
    until(p, '!s.flashlight')
    assert p.is_disabled('#flashlight') and p.is_disabled('#menuFlashlight')
    p.click('.slot[data-item=light]', button='right')
    p.click('.itemActions [data-clip=light]')
    assert p.is_enabled('#flashlight') and p.is_enabled('#menuFlashlight')
    assert not p.locator('.slot[data-item=light]').count()
    if not p.locator('[data-wear=light][open]').count():
        p.click('[data-wear=light] summary')
    p.click('[data-light]')
    until(p, 's.flashlight')
    if p.locator('[data-wear=light][open]').count():
        p.click('[data-wear=light] summary')
    for item in ['alenka', 'rockets', 'kryuk', 'nitka']:
        p.click(f'.slot[data-item={item}]', button='right')
        p.wait_for_selector(f'.itemMenu [data-hold={item}]')
        assert not p.locator('.itemMenu [data-clip]').count()
        assert not p.locator('[data-protect], [data-send-stack]').count()
        p.keyboard.press('Escape')
    p.click('[data-today]')
    assert 'Protect supplies' not in p.inner_text('.dayLeads')
    assert 'min' not in p.inner_text('.daySlip')
    assert not p.locator('[data-save-stack], [data-send-stack]').count()
    assert not p.locator('[data-return=home]').count()
    p.click('[data-today]')
    assert state(p)['watch']['left'] == before['left']
    p.click('#dismiss')
    send_stack(p, 'alenka')
    assert not state(p)['phone']['parcel']['ready']
    # Cross midnight by normal clock ticks, without using a manual morning reset.
    p.evaluate("advanceTime(JSON.parse(render_game_to_text()).watch.left * 1000)")
    until(p, 's.watch.day === 4 && s.seated')
    after = state(p)
    assert [after[k] for k in ('season', 'weather', 'timeOfDay', 'event')] == ['Summer', 'clear', 'morning', 'none']
    assert after['watch']['time'].startswith('06:') and after['phone']['parcel']['ready']
    assert not after['flashlight'] and after['shoes'] == 'rubber'
    # The chip preserves the worn boots and map. Both yard tools are loose supplies.
    assert after['phone']['pairs'] == ['rubber']
    assert after['phone']['food'] == {'karta': 1}
    assert after['dial']['mine'] == -1 and after['phone']['dialParts'] == ['kondensator']
    assert not after['fireworks']['rockets'] and not after['fireworks']['sparklers']
    assert after['phone']['pack']
    assert after['condition']['health'] == 100 and not errors, errors
    print('The watch, flashlight, swapped clips, paused inventory, bin collection and morning reset passed.')

    p.wait_for_function("document.querySelector('#eyelids').style.getPropertyValue('--shut')==='0'")
    if state(p)['seated']:
        p.keyboard.press('e')
        until(p, '!s.seated')
    assert after['tea']['breakfast'] == 3 and after['tea']['cups'] == [0, 0, 0, 0, 0], after['tea']
    assert after['phone']['morning']['kept'] == ['alenka']
    manifest = after['phone']['morning']
    assert set(manifest['worn']) == {'backpack', 'karta', 'rubber'}
    assert manifest['lost'] == 7
    assert set(manifest['missing']) == {'felt', 'pogoda', 'nitka', 'kryuk', 'rockets', 'sparklers', 'buratino'}
    face(p, 'sew')
    assert not state(p)['strand']['survey']
    p.keyboard.press('e')
    until(p, 's.grandma.visits?.inside')
    p.keyboard.press('i')
    p.click('[data-today]')
    p.click('[data-record=morning] summary')
    assert 'Alyonka' in p.inner_text('[data-dawn=kept]')
    assert 'Rubber boots' in p.inner_text('[data-dawn=worn]')
    assert 'Felt slippers' in p.inner_text('[data-dawn=missing]')
    assert 'Alyonka' in p.locator('.collectionNote').first.inner_text()
    assert p.inner_text('.daySlip b') == 'TUE, 14 JUN'
    p.click('[data-return=home]')
    assert 'outside' in p.inner_text('.dayRides [role=status]')
    p.click('#dismiss')
    go(p, 438, -99, 437, -100.6, 6)
    p.keyboard.press('i')
    p.click('[data-today]')
    p.click('[data-return=home]')
    until(p, 's.mode==="walk" && !s.phone.page && Math.hypot(s.x-1206.25,s.z-86.5)<2.1')
    print('Grandma recognised an earlier discovery. Returned to the front steps with the map.')
    collect_stack(p)
    until(p, "s.phone.held==='receipt'")
    stow_paper(p)
    p.wait_for_selector('dialog[open]', state='hidden')
    go(p, 437, -99, 437, -100.6, 6)
    p.keyboard.press('i')
    p.click('[data-equipped=lens]')
    p.click('[data-inspect=lens]')
    p.click('[data-put=lens]')
    until(p, "s.phone.lenses===0")
    assert not errors, errors
    print('Equipped binoculars put down from their neck slot.')
    p.click('.slot[data-item=alenka]', button='right')
    p.click('[data-eat=alenka]')
    until(p, 's.condition.foodRecovery===12')
    assert not errors, errors
    print('A snack delivered by the bin provided walking recovery.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""const key = 'kuznechnoe.tuesday.v2.'
                localStorage[key+'watch.v1'] ??= '3 2634'
                localStorage[key+'discoveries.v1'] ??= '16384'
                localStorage[key+'season'] ??= 'winter'
                localStorage[key+'pocket.v1'] ??= JSON.stringify({
                    neural:true, issued:true, care:{injury:{health:72,cut:true},dressings:1}, pack:true, visits:{met:true,tea:true}, breakfast:3,
                    food:{alenka:2, buratino:3, karta:1, pogoda:1, kryuk:1, nitka:1}, dialParts:['kondensator'],
                    pairs:['rubber','felt'], shoes:'rubber', rockets:2, sparklers:3})""")
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
