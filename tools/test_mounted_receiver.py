"""Use Inspect to mount a receiver, play and swap tapes, then take it off the backpack."""
from playwright.sync_api import sync_playwright
from test_strand import browser, errors, state, until, visit


def combine(p, item, other, label):
    panel = p.locator(f'[data-inspection][data-item="{item}"]')
    panel.locator('[data-combine]').click()
    pair = panel.locator(f'[data-pair="{other}"]')
    pair.wait_for()
    assert pair.is_enabled(), pair.inner_text()
    pair.click()
    confirm = panel.locator('[data-join]')
    assert confirm.inner_text().strip() == label
    confirm.click()
    panel.wait_for(state='detached')
    until(p, "s.phone.page==='inventory'")


def back_action(p, action):
    back = p.locator('[data-wear=back]')
    if back.get_attribute('open') is None:
        back.locator('summary').click()
    back.locator(action).click()


def one_deck(p, mounted):
    now = state(p)
    assert now['music']['by'] == 0 and not now['music']['home']
    assert now['music']['fit'] == 'ferrit' and now['music']['receiver'] == mounted
    assert now['food']['bag']['magnitofon'] == 1
    assert 'magnitofon' not in now['phone'].get('food', {})
    assert p.locator('.slot[data-item=magnitofon]').count() == int(not mounted)
    assert p.locator('[data-wear=back] [data-inspect=magnitofon]').count() == int(mounted)


def exercise(p):
    until(p, "s.mode==='walk' && !s.seated && s.music.by===0 && s.music.fit==='ferrit'")
    p.keyboard.press('i')
    player = p.locator('.slot[data-item=magnitofon]')
    player.wait_for()
    cells = p.locator('.inventoryBag .slot[data-item]')
    before = cells.count()
    one_deck(p, False)

    player.hover()
    p.keyboard.press('r')
    combine(p, 'magnitofon', 'backpack', 'Attach')
    until(p, 's.music.receiver && !s.phone.held')
    player.wait_for(state='detached')
    one_deck(p, True)
    assert cells.count() == before - 1

    back_action(p, '[data-inspect=magnitofon]')
    p.keyboard.press('z')
    one_deck(p, True)
    assert not p.locator('.itemMenu [data-put=magnitofon]').count()
    toggle = p.locator('.itemMenu [data-music="0"]')
    toggle.click()
    until(p, 's.music.playing && !s.phone.held')
    toggle.click()
    until(p, '!s.music.playing && !!s.music.air')
    p.click('.itemMenu [data-examine=magnitofon]')
    combine(p, 'magnitofon', 'tape-cat', 'Play')
    until(p, 's.music.tape===5 && s.music.playing && !s.phone.held')
    one_deck(p, True)
    items = state(p)['food']['bag']
    assert items['tape-guitar'] == 1 and 'tape-cat' not in items

    back_action(p, '[data-examine=backpack]')
    combine(p, 'backpack', 'magnitofon', 'Detach')
    until(p, '!s.music.receiver && s.music.playing && !s.phone.held')
    player.wait_for()
    one_deck(p, False)
    assert cells.count() == before
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""{
                const saved = 'kuznechnoe.tuesday.v2.'
                localStorage[saved + 'pocket.v1'] ??= JSON.stringify({
                    neural: true, issued: true, pack: true, food: {'tape-cat': 1}
                })
                localStorage[saved + 'town.v1'] ??= JSON.stringify({
                    items: [], home: {tape: '0 0 0 b0 f0'}
                })
            }""")
            exercise(visit(c, '?game=tuesday&lang=en#walk=61.12192309,29.88189646,287.2,5,66'))
            print('Receiver attached, played, changed tapes and detached without an extra deck.')
        finally:
            b.close()
