"""Recover an overnight parcel, follow the paper trail and return to a signed summit."""
from playwright.sync_api import sync_playwright
from game_start import loaded
from test_bin_route import exercise as collect_overnight, open_bin, seed_route
from test_strand import browser, errors, go, state, stow_paper, take, until, visit


def today(p):
    p.keyboard.press('i')
    p.click('[data-today]')
    p.wait_for_selector('.daySheet')


def slip(p, expected):
    paper = p.locator('dialog[open] .routeSlip')
    paper.wait_for()
    assert expected in paper.text_content()
    # The route number and bearing must print on the paper. Positioned
    # children beyond its edge would still appear in the DOM but be masked.
    assert paper.evaluate("""slip => {
        const box = slip.getBoundingClientRect()
        const parts = slip.querySelectorAll('.slipHead, .slipFoot')
        return parts.length === 2 && [...parts].every(part => {
            const r = part.getBoundingClientRect()
            return r.width && r.height && r.left >= box.left && r.right <= box.right &&
                r.top >= box.top && r.bottom <= box.bottom
        })
    }""")


def inspect_paper(p, item, *expected):
    until(p, f"s.phone.held==='{item}'")
    p.wait_for_selector('dialog[open]', state='hidden')
    p.keyboard.press('r')
    paper = p.locator('.looseSheet > svg')
    for phrase in expected:
        assert phrase in paper.text_content()
    p.keyboard.press('r')
    p.wait_for_selector('[data-inspection]', state='detached')
    stow_paper(p)


def arrival(p):
    until(p, "s.mode==='walk' && !s.phone.page && Math.hypot(s.x-1193,s.z+1498)<1.9")
    arrived = state(p)
    assert not (arrived['jump'] or arrived['swimming'] or arrived['wading'] or arrived['onRoof'])
    take(p, 'open the tin')
    p.wait_for_selector('[data-shut]')
    p.click('[data-shut]')


def exercise(p):
    collect_overnight(p)
    p.locator('#questList').filter(has_text='Examine the night receipt').wait_for(state='attached')
    assert 'departure point' not in p.text_content('#questList')
    inspect_paper(p, 'receipt', 'Passengers 1', '096°')
    today(p)
    slip(p, '096°')
    assert not p.locator('[data-return="top-cliff"]').count()
    p.click('#dismiss')

    go(p, 1191.65, -1498, 1193, -1498, 39)
    take(p, 'open the tin')
    assert 'Take a copy' in p.inner_text('[data-carbon]')
    p.click('[data-carbon]')
    p.locator('#questList').filter(has_text='Examine the insert from the tin').wait_for(state='attached')
    assert 'Sign the notebook' not in p.text_content('#questList')
    inspect_paper(p, 'summitCopy', 'Carbon copy')
    take(p, 'open the tin')
    assert 'Hold your copy' in p.inner_text('[data-carbon]')
    p.click('[data-sign]')
    until(p, "s.summits.signed.includes('cliff')")
    p.click('[data-shut]')
    today(p)
    slip(p, 'Summit pass')
    assert not p.locator('.daySheet .punched, .transferStub').count()
    assert not p.locator('[data-return="top-cliff"]').count()
    p.click('#dismiss')

    open_bin(p)
    assert state(p)['phone']['roubles'] == 2525
    assert '2,500 ₽' in p.inner_text('[data-stamp="cliff"]')
    p.click('[data-stamp="cliff"]')
    assert 'Cliff beyond the quarry' in p.text_content('.routePaid')
    assert '257°' in p.text_content('.stampDesk .transferNote')
    until(p, 's.phone.roubles===25')
    assert not p.locator('[data-stamp="cliff"]').count()
    p.click('#dismiss')
    inspect_paper(p, 'summitPass', '1 / 12', '257°')
    today(p)
    slip(p, '257°')
    assert p.locator('.transferStub svg').evaluate('svg => svg.getBoundingClientRect().width > 100')
    p.click('[data-return="top-cliff"]')
    arrival(p)

    p.reload(timeout=120000)
    loaded(p)
    until(p, "s.phone.roubles===25 && s.summits.signed.includes('cliff')")
    today(p)
    p.wait_for_selector('[data-return="top-cliff"]')
    assert p.locator('.daySheet .punched').count() == 1
    assert p.locator('.transferStub').count() == 1
    p.click('#dismiss')
    # Stand clear so the player's map marker doesn't cover the pin.
    go(p, 1050, -1520, 1193, -1498, 0)
    p.keyboard.press('m')
    until(p, "s.mode==='map'")
    p.click('#pin-top-cliff[data-teleport]')
    p.click('#returnHere')
    arrival(p)
    assert state(p)['phone']['roubles'] == 25
    assert not errors, errors
    print('Read both slips, signed the cliff notebook, paid once and returned to the tin. The stamp survived reload.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            seed_route(c)
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
