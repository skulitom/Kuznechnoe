"""Choose a ride at the hill, then change cleats on the ice without opening Craft."""
from test_context_home import choose
from test_strand import browser, errors, go, state, sync_playwright, take, until, visit


def exercise(p):
    p.keyboard.press('1')
    p.keyboard.press('7')
    until(p, "s.phone.held==='alenka'")
    panel = choose(p)
    assert panel.locator('[data-intent=ledyanka]').count() == 1
    panel.locator('[data-intent=sanki]').click()
    until(p, "s.sledding.riding?.own && !s.sledding.riding.disc && s.phone.held==='sanki'")
    p.evaluate('advanceTime(400)')
    assert state(p)['sledding']['held']
    p.keyboard.press('e')
    until(p, "!s.sledding.riding && s.phone.held==='alenka'")
    print('Chose the wooden sled, stayed still and stood up with the original item.', flush=True)

    go(p, 104.8, -74, 104.8, -76, 70)
    take(p, 'fit cleats')
    until(p, 's.cleatsGrade===2')
    take(p, 'remove cleats')
    until(p, "s.cleatsGrade===0 && s.phone.held==='alenka'")
    p.keyboard.press('q')
    until(p, "s.phone.held==='rockets'")
    assert not errors, errors
    print('Fitted and removed cleats at the rink and kept both quick selections.', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.pocket.v1'] = JSON.stringify({
                crafts:{cleats:2}, cleatsOff:true, rockets:2, food:{alenka:2,ledyanka:1,sanki:1},
                slots:{rockets:'1', alenka:'7'}, layout:{ledyanka:14,sanki:15}})""")
            p = visit(c, '?lang=en&game=explore&season=winter&time=daytime&sky=clear'
                         '#walk=61.114797541,29.879224346,231.08,32,66')
            try:
                exercise(p)
            except Exception:
                s = state(p)
                print({k: s.get(k) for k in ('x','z','heading','pitchDown','tread','sledding','cleatsGrade','food')},
                      p.locator('#shopDoor').inner_text(), errors)
                raise
        finally:
            b.close()
