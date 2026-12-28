"""Play, pet or feed Ryzhik, then scatter the last seeds on the square."""
from test_context_home import choose
from test_strand import browser, errors, go, state, sync_playwright, take, until, visit


def exercise(p):
    until(p, "s.cat?.canPet && s.cat.name==='Ryzhik'")
    p.keyboard.press('1')
    p.keyboard.press('7')
    until(p, "s.phone.held==='alenka'")
    panel = choose(p)
    panel.locator('[data-intent=laser]').click()
    until(p, 's.laser===1 && !s.cat?.petting && !s.phone.held')
    take(p, 'stow laser')
    until(p, "!s.laser && s.phone.held==='alenka' && !s.cat?.petting")
    assert state(p)['phone']['food']['sosiski'] == 2
    print('Took out the pointer and put it away without feeding or petting Ryzhik.', flush=True)
    take(p, 'pet ryzhik')
    until(p, 's.cat?.petting')
    p.evaluate('advanceTime(4000)')
    until(p, 's.cat?.canPet')
    assert state(p)['phone']['food']['sosiski'] == 2
    panel = choose(p)
    assert panel.locator('button').count() == 4
    panel.locator('[data-intent=sosiski]').click()
    until(p, "s.cat?.petting && s.phone.food.sosiski===1 && s.phone.held==='alenka'")
    p.evaluate('advanceTime(5400)')
    until(p, '!s.cat?.petting')
    assert state(p)['phone']['food']['okun'] == 1
    print('Pet first, then share a specific snack and keep the fish.', flush=True)
    go(p, 1107, -124, 1107, -131, 14)
    until(p, "s.birds.nearest.pigeon?.mode==='stand' && s.birds.nearest.pigeon.d<12")
    bird = state(p)['birds']['nearest']['pigeon']
    go(p, 1107, -124, bird['x'], bird['z'], 14)
    take(p, 'scatter seeds')
    until(p, "s.seeds.handfuls===1 && s.phone.held==='alenka' && !s.phone.food.semechki")
    assert state(p)['phone']['food']['rest-semechki'] == 1
    p.keyboard.press('q')
    until(p, "s.phone.held==='rockets'")
    assert not errors, errors
    print('One handful, the empty packet, and both Q selections kept.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.pocket.v1'] = JSON.stringify({
                crafts:{laser:1}, rockets:2, food:{alenka:2, sosiski:2, okun:1, semechki:1}, slots:{rockets:'1', alenka:'7'}})""")
            p = visit(c, '?lang=en&game=explore&season=summer&time=daytime&sky=clear#walk=61.12223066,29.88235983,321.612,43,55')
            try:
                exercise(p)
            except Exception:
                s = state(p)
                print(s['cat'], s['birds']['nearest'].get('pigeon'), s['seeds'], s['food'],
                      p.locator('#shopDoor').text_content(), errors)
                raise
        finally:
            b.close()
