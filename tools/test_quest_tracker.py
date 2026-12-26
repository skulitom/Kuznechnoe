"""Start a fresh Tuesday. Check the HUD and Inventory before and after a first find."""
from test_bin_route import browser, errors, get_up, go, install_chip, state, sync_playwright, take_token, until, visit


def today(p, expected):
    assert p.locator('#questTracker').is_visible() == bool(expected)
    assert p.locator('#questList li:not(.done)').all_inner_texts() == expected
    p.keyboard.press('i')
    inventory = p.inner_text('.inventoryBag')
    p.click('[data-today]')
    p.wait_for_selector('.daySheet')
    assert p.locator('.dayLeads li b').all_inner_texts() == expected
    if not expected:
        text = (inventory + p.inner_text('.daySheet')).lower()
        assert not any(hint in text for hint in ('bins', 'old tv', 'repair the clock', 'substation')), text
    p.click('#dismiss')


def exercise(p):
    assert not p.locator('#menuContinue').is_visible()
    p.click('#menuNewGame')
    p.wait_for_selector('#loading', state='detached', timeout=120000)
    start = state(p)
    assert start['seated'] and start['watch']['day'] == 1 and start['watch']['time'].startswith('06:')
    assert [start[key] for key in ('season', 'weather', 'timeOfDay', 'event')] == ['Summer', 'clear', 'morning', 'none']
    get_up(p)
    today(p, [])
    tv = (1190.3, 113.4, 1189.944, 114.790, 46)
    go(p, *tv)
    p.evaluate('async () => {for (let n = 0; n < 4; n++) await new Promise(requestAnimationFrame)}')
    assert p.locator('#shopDoor').filter(has_text='device').is_hidden()
    # Walking into the neighbourhood alone shouldn't reveal the lead.
    assert p.locator('#questTracker').is_hidden()
    assert not p.locator('#questList li').count()
    take_token(p)
    p.locator('#questList li').filter(has_text='Turn the token over').wait_for()
    today(p, ['Turn the token over'])
    p.keyboard.press('i')
    p.click('[data-inspect-token]')
    assert not p.locator('[data-install-chip]').count()
    assert 'tomorrow' in p.inner_text('#tokenNote').lower()
    p.click('[data-turn-token]')
    p.click('[data-open-seal]')
    p.wait_for_selector('[data-install-chip]')
    p.keyboard.press('Escape')
    p.wait_for_selector('[data-token-scene]', state='detached')
    assert not state(p)['phone']['neural']
    p.click('#dismiss')
    install_chip(p)
    clock_in = 'Clock in at the TV'
    p.locator('#questList li').filter(has_text=clock_in).wait_for()
    today(p, [clock_in])
    # Read the sketch on the second-floor landing, then follow it back to the TV.
    p.evaluate("location.hash='walk=61.12220753,29.88247808,201.80,2.63,65,17'")
    p.locator('#shopDoor').filter(has_text='Read note').wait_for()
    assert p.locator('#questList li:not(.done)').all_inner_texts() == [clock_in]
    p.keyboard.press('e')
    p.locator('#questList li').filter(has_text='Look by the bins').wait_for()
    today(p, [clock_in, 'Look by the bins'])
    go(p, *tv)
    p.locator('#shopDoor').filter(has_text='device').wait_for()
    p.keyboard.press('e')
    until(p, 's.mapper.mine')
    today(p, [clock_in])
    p.keyboard.press('i')
    p.wait_for_selector('[data-wear=map] [data-equipped=karta]')
    assert not p.locator('.slot[data-item=karta]').count()
    p.click('#dismiss')
    # Looking at a note is different from reading it.
    go(p, 1211.8369, 87.6145, 1212.2083, 86.6860, 14.09)
    p.locator('#shopDoor').filter(has_text='Read note').wait_for()
    assert p.locator('#questList li:not(.done)').all_inner_texts() == [clock_in]
    p.keyboard.press('e')
    p.locator('#questList li').filter(has_text='Find the old substation').wait_for()
    today(p, [clock_in, 'Find the old substation'])
    assert not errors, errors
    print('Both lists followed the desk token, installation, landing note, map and mailbox note.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            exercise(visit(c, '?game=tuesday&lang=en', menu=True))
        finally:
            b.close()
