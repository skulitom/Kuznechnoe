"""Soothe a sting with the last leaf in a pocket, without losing Q history."""
from test_strand import browser, errors, state, sync_playwright, take, until, visit


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                received:['leaves'], provisions:{leaves:1}, care:{sting:75}, food:{alenka:3, potato:2},
                slots:{potato:'1', alenka:'7'}})""")
            p = visit(c, '?lang=en&game=tuesday#walk=61.12626115,29.87894136,195,0,65')
            try:
                until(p, "s.remedy.sore==='sting' && s.forage.leaves===1")
                p.keyboard.press('1')
                p.keyboard.press('7')
                until(p, "s.phone.held==='alenka'")
                take(p, 'lay the plantain leaf')
                until(p, "s.forage.held==='leaves' && s.remedy.showing===3")
                p.evaluate('advanceTime(4100)')
                until(p, "s.remedy.healed===1 && !s.remedy.sore && !s.forage.leaves && s.phone.held==='alenka'")
                p.keyboard.press('q')
                until(p, "s.phone.held==='potato'")
                assert not errors, errors
                print('Last leaf applied. The sting is gone, and Q still recalls the potato.')
            except Exception:
                s = state(p)
                print(s['remedy'], s['forage']['leaves'], s['food'], p.locator('#shopDoor').text_content(), errors)
                raise
        finally:
            b.close()
