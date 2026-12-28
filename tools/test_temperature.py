"""In a Story with the season switch, visit the clothes shop and both powered cabinets."""
from playwright.sync_api import sync_playwright
from test_bin_route import get_up
from test_strand import browser, errors, go, state, take, tools, until, visit


def seek(p, link):
    p.evaluate("a=>{location.hash='walk='+a}", link)


def exercise(p):
    get_up(p)
    assert not state(p)['phone']['resistance']['affected']
    p.click('#season')
    p.click('#menu [data-season="3"]')
    p.keyboard.press('Escape')
    seek(p, '61.12352108,29.88316228,291.17,4.05,65')
    until(p, "s.season==='Winter' && s.phone.resistance.affected && s.thermal.strain<0")
    p.evaluate('advanceTime(8000)')
    until(p, 's.thermal.strain < -10')
    assert p.locator('#firstAid .cold').is_visible()
    p.keyboard.press('i')
    until(p, "s.phone.page==='inventory'")
    before = state(p)['thermal']['strain']
    p.evaluate('advanceTime(1000)')
    assert state(p)['thermal']['strain'] == before
    p.click('.mirrorStatus summary')
    assert 'Needed here · Cold 6' in p.inner_text('.statusPane')
    p.click('#dismiss')
    seek(p, '61.12356087,29.88299655,111.17,-18.80,65')
    take(p, 'sun hat')
    until(p, "s.phone.hat==='brim' && !s.phone.resistance.affected")
    seek(p, '61.12356363,29.88299876,111.17,30.42,65')
    take(p, 'pom-pom')
    until(p, "s.phone.hat==='pompom'")
    seek(p, '61.12357395,29.88298324,21.17,19.93,65')
    take(p, 'canvas jacket')
    until(p, 's.canvas')
    seek(p, '61.12354025,29.88295098,291.17,54.27,65')
    take(p, 'work gloves')
    until(p, 's.gloves && s.phone.resistance.cold===6')
    p.evaluate('advanceTime(3000)')
    until(p, 's.thermal.strain===0')
    seek(p, '61.12352108,29.88316228,291.17,4.05,65')
    until(p, "s.phone.resistance.exposure==='cold' && !s.phone.resistance.affected")
    p.click('#season')
    p.click('#menu [data-season="1"]')
    p.click('#menu [data-time=daytime]')
    p.keyboard.press('Escape')
    until(p, "s.phone.resistance.exposure==='heat' && s.phone.resistance.affected")
    print('Shop, clothing, shelter, heat, cold and inventory pause passed.', flush=True)
    tools(p)
    go(p, 420.75, -87.95, 420.75, -86.52, 20.69)
    take(p, 'brass ticket')
    until(p, "s.thermal.zone==='cold' && s.phone.resistance.affected && s.phone.learned.includes('cuff')")
    assert not state(p)['thermal']['hatchMask']
    p.keyboard.press('i')
    p.locator('[data-equipped=coat]').hover()
    p.keyboard.press('r')
    panel = p.locator('[data-inspection][data-item=coat]')
    panel.locator('[data-fact=cuff]').wait_for()
    assert 'copper wire' in panel.inner_text()
    assert 'four-stitches' not in state(p)['phone']['learned']
    for _ in range(12):
        p.keyboard.press('ArrowRight')
    panel.locator('[data-fact=four-stitches]').wait_for()
    assert 'pale-stitches' not in state(p)['phone']['learned']
    panel.locator('[data-combine]').click()
    row = panel.locator('[data-pair=katushka]')
    assert row.is_enabled()
    row.click()
    panel.locator('[data-join]').click()
    until(p, "s.thermal.lined && !s.phone.resistance.affected")
    p.click('#dismiss')
    money = state(p)['phone']['roubles']
    take(p, 'brass ticket')
    until(p, 's.thermal.hatchMask===1')
    assert state(p)['phone']['roubles'] == money + 2500
    go(p, 425.25, -87.95, 425.25, -86.52, 20.69)
    take(p, 'brass ticket')
    until(p, "s.thermal.zone==='heat' && !s.phone.resistance.affected && s.thermal.hatchMask===3")
    assert state(p)['phone']['roubles'] == money + 5000
    p.click('#settings')
    p.click('#putBack')
    until(p, 's.watch.day===2 && s.seated')
    assert state(p)['thermal']['hatchMask'] == 3 and state(p)['thermal']['lined']
    assert state(p)['thermal']['strain'] == 0
    assert not errors, errors
    print('Lining, both tickets and wake-up passed.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
          neural:true, food:{pogoda:1,katushka:1}, notes:{devices:['pogoda']},
          dialParts:['kondensator','plata','transformator']})""")
        try:
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
