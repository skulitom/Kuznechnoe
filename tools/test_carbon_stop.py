"""Use a personal map copy across dawn, from the map and from Objectives."""
from playwright.sync_api import sync_playwright
from test_bin_route import get_up
from test_ridge_route import today
from test_strand import browser, errors, go, state, until, visit


def paper(p):
    p.keyboard.press('m')
    p.click('#copyMenu')
    p.wait_for_selector('dialog[open].copyDesk .copyPaper')


def exercise(p):
    get_up(p)
    go(p, 573, -1481, 578, -1488, 16)
    paper(p)
    p.click('[data-copy-stop=copy]')
    until(p, 'Math.hypot(s.phone.carbonStop?.x-573,s.phone.carbonStop?.z+1481)<.1')
    mark = state(p)['phone']['carbonStop']
    p.click('[data-copy-stop=ride]')
    assert 'already here' in p.inner_text('.copyPaper [role=status]')
    p.click('[data-copy-stop=ask]')
    p.click('[data-copy-stop=cancel]')
    assert mark == state(p)['phone']['carbonStop']
    p.click('#dismiss')
    p.keyboard.press('m')
    until(p, "s.mode==='walk'")
    p.evaluate("advanceTime(JSON.parse(render_game_to_text()).watch.left * 1000)")
    until(p, 's.watch.day===2 && s.seated')
    get_up(p)
    assert mark == state(p)['phone']['carbonStop']
    go(p, 1203, 88, 1205, 91, 10)
    today(p)
    p.click('[data-copy-stop=ride]')
    assert not p.locator('dialog[open] .copyPaper').count(), p.inner_text('.copyPaper [role=status]')
    until(p, "s.mode==='walk' && !s.phone.page && !s.phone.carbonStop && Math.hypot(s.x-573,s.z+1481)<.1")
    assert 'carbon-ride' in state(p)['phone']['learned']
    today(p)
    p.click('[data-copy-stop=copy]')
    until(p, '!!s.phone.carbonStop')
    p.click('#dismiss')
    # Use a different walk link so the browser actually fires hashchange.
    go(p, 1050, -1520, 1193, -1498, 0)
    paper(p)
    assert p.locator('#pin-carbon[data-teleport]').count()
    p.click('[data-copy-stop=ride]')
    assert not p.locator('dialog[open] .copyPaper').count(), p.inner_text('.copyPaper [role=status]')
    until(p, "s.mode==='walk' && !s.phone.carbonStop && Math.hypot(s.x-573,s.z+1481)<.1")
    assert not p.locator('#pin-carbon').count()
    p.set_viewport_size({'width': 375, 'height': 700})
    paper(p)
    p.click('[data-copy-stop=copy]')
    p.click('[data-copy-stop=ask]')
    # The decorative punches straddle the edges of the sheet. Check the
    # actual scroll container and the two controls inside the perforation.
    assert p.locator('dialog[open].copyDesk').evaluate("""dialog => {
        const sheet = dialog.querySelector('.copyPaper').getBoundingClientRect()
        const buttons = [...dialog.querySelectorAll('[data-copy-stop]')]
        return dialog.scrollWidth <= dialog.clientWidth && sheet.left >= 0 && sheet.right <= innerWidth &&
            buttons.length === 2 && buttons.every(b => {
                const box = b.getBoundingClientRect()
                return box.left >= sheet.left && box.right <= sheet.right && box.top >= 0 && box.bottom <= innerHeight
            })
    }""")
    p.click('[data-copy-stop=tear]')
    until(p, '!s.phone.carbonStop')
    assert state(p)['phone']['roubles'] == 2500
    assert not errors, errors
    print('The copy kept overnight. Both return routes, the pin and tearing up a copy work.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""{
                localStorage['kuznechnoe.tuesday.v2.watch.v1'] ??= '1 2640'
                localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                    neural:true, issued:true, pack:true, food:{karta:1}, clips:{map:'karta'},
                    weighbill:3, counterfoil:true, tracings:['watch','pogoda','karta'], currency:2, roubles:2500})
            }""")
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
