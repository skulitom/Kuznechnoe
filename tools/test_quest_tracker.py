"""Follow a fresh Tuesday through the first new morning. Check both lists along the way."""
import sys
from test_bin_route import at_desk, browser, errors, get_up, go, install_chip, lay_reply, state, stow_paper, sync_playwright, take, take_token, tune_tv, turn_token, until, visit


def objectives(p, expected):
    if expected:
        p.locator('#questList li').filter(has_text=expected[0]).wait_for()
    assert p.locator('#questTracker').is_visible() == bool(expected)
    assert p.locator('#questList li:not(.done)').all_inner_texts() == expected
    p.keyboard.press('i')
    inventory = p.inner_text('.inventoryBag')
    assert p.locator('[data-today]').inner_text().strip() == 'Objectives'
    p.click('[data-today]')
    p.wait_for_selector('.daySheet')
    assert p.locator('.phoneTitle h2').inner_text() == 'Objectives'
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
    # The tally one flight up belongs to someone else. It gives no evidence of the date.
    p.evaluate("location.hash='walk=61.12220763,29.88248256,201.80,10.81,51,33'")
    take(p, 'read scribble')
    writing = p.locator('[data-wall-writing=knock]')
    writing.filter(has_text='I hid the spoon. It still taps. Twice.').wait_for()
    assert writing.locator('canvas').is_visible() and not writing.locator('button').count()
    p.click('#dismiss')
    assert not state(p)['watch']['noticed']
    objectives(p, [])
    p.keyboard.press('z')
    date = p.inner_text('.phoneClock b')
    assert date == 'Tue, 14 Jun'
    assert not p.locator('[data-app=notebook]').count()
    p.click('#dismiss')
    tv = (1190.3, 113.4, 1189.944, 114.790, 46)
    go(p, *tv)
    p.evaluate('async () => {for (let n = 0; n < 4; n++) await new Promise(requestAnimationFrame)}')
    assert p.locator('#shopDoor').filter(has_text='device').is_hidden()
    # Walking into the neighbourhood alone shouldn't reveal the lead.
    assert p.locator('#questTracker').is_hidden()
    assert not p.locator('#questList li').count()
    def read_fax(page):
        page.locator('#questTracker').wait_for()
        assert page.locator('#questTracker button span').inner_text() == 'Objectives'
        # Reread a stowed paper directly without swapping out the binoculars.
        page.keyboard.press('i')
        page.click('[data-equipped=lens]')
        page.click('[data-inspect=lens]')
        page.click('[data-hold=lens]')
        until(page, "s.phone.held==='lens'")
        page.keyboard.press('i')
        page.locator('.slot[data-item=fax]').hover()
        page.keyboard.press('r')
        page.locator('.looseSheet > svg').wait_for()
        page.keyboard.press('Escape')
        page.wait_for_selector('[data-inspection]', state='detached')
        assert state(page)['phone']['held'] == 'lens'
        page.click('#dismiss')
        page.keyboard.press('0')
        until(page, "!s.phone.held")
        objectives(page, ['Check the date tomorrow'])

    line = tune_tv(p, read_fax, draw=True, pockets=True)
    assert not state(p)['watch']['noticed']
    objectives(p, ['Check the date tomorrow'])
    p.click('#settings')
    p.click('#putBack')
    until(p, 's.watch.day===2 && s.seated')
    get_up(p)
    p.locator('#questList li').filter(has_text='Compare the dates on the slips').wait_for()
    at_desk(p)
    assert not state(p)['watch']['noticed']
    assert p.locator('#shopDoor').filter(has_text='mine token').is_hidden()
    if '--phone' in sys.argv:
        p.keyboard.press('z')
        assert p.inner_text('.phoneClock b') == date
        p.click('#dismiss')
        until(p, "s.watch.noticed && s.phone.claim.stage==='return'")
        objectives(p, ['Check the tray again'])
        assert p.locator('#shopDoor').filter(has_text='mine token').is_hidden()
    elif '--objectives' in sys.argv:
        p.keyboard.press('i')
        p.click('[data-today]')
        p.locator('.dayLeads li b').filter(has_text='Check the tray again').wait_for()
        p.click('#dismiss')
        until(p, "s.watch.noticed && s.phone.claim.stage==='return'")
    p.evaluate("location.hash='walk=61.12214859,29.88247087,291.80,32.83,65,25'")
    lay_reply(p)
    assert 'Pine' in p.get_attribute('[data-lift-slip]', 'aria-label')
    assert p.locator('.returnUnder').is_hidden()
    p.click('[data-fold]')
    assert state(p)['watch']['noticed'] == ('--phone' in sys.argv or '--objectives' in sys.argv)
    assert not state(p)['phone'].get('hasToken')
    p.wait_for_selector('#dialog[open]', state='detached')
    stow_paper(p)
    take(p, 'lay on desk')
    p.wait_for_selector('[data-lift-slip]')
    assert not state(p)['phone']['held']
    p.click('[data-lift-slip]')
    until(p, "s.watch.noticed && s.phone.claim.stage==='sent'")
    assert '05:59' in p.inner_text('.returnUnder')
    assert p.get_attribute('.returnUnder .carbonLabel path', 'd') == line
    assert p.locator('.unfolded .mineToken').is_visible()
    p.click('[data-fold]')
    p.keyboard.press('z')
    assert p.inner_text('.phoneClock b') == date
    p.click('#dismiss')
    objectives(p, ['Look beside the printer'])
    take_token(p)
    p.locator('#questList li').filter(has_text='Inspect the warm seam on the token').wait_for()
    objectives(p, ['Inspect the warm seam on the token'])
    p.keyboard.press('i')
    turn_token(p)
    assert 'midnight' not in p.inner_text('[data-inspection]').lower()
    p.keyboard.press('Escape')
    p.wait_for_selector('[data-inspection]', state='detached')
    assert not state(p)['phone']['neural']
    p.click('#dismiss')
    objectives(p, ['Try on the insert'])
    install_chip(p)
    p.keyboard.press('z')
    p.click('[data-app=notebook]')
    assert p.locator('[data-observation]').first.get_attribute('data-observation') == 'install'
    assert p.locator('[data-observation=duplicate]').count() == 1
    assert p.locator('[data-observation=fold]').count() == 1
    assert not p.locator('[data-observation=carry]').count()
    p.click('#dismiss')
    p.keyboard.press('i')
    p.click('[data-wear=ear] summary')
    p.click('[data-wear=ear] [data-clip=""]')
    until(p, '!s.phone.neural && s.phone.linked')
    p.wait_for_selector('.slot[data-item=token]')
    assert p.locator('#compass[hidden]').count()
    p.click('#dismiss')
    objectives(p, ['Put the token back on'])
    p.keyboard.press('z')
    p.click('[data-app=notebook]')
    p.wait_for_selector('[data-notebook-offline]')
    assert p.locator('[data-observation=duplicate]').count() == 1
    assert p.locator('[data-observation=fold]').count() == 1
    bin_notes = p.locator('[data-note-item=bin]')
    if bin_notes.get_attribute('open') is None:
        bin_notes.locator('summary').click()
    before = state(p)['phone'].get('held')
    bin_notes.locator('[data-observation=duplicate] [data-examine=duplicate]').click()
    p.wait_for_selector('.looseSheet > svg')
    assert p.locator('[data-paper-action]').is_hidden()
    p.keyboard.press('f')
    p.wait_for_selector('[data-paper-side=back]')
    p.keyboard.press('Escape')
    p.wait_for_selector('[data-inspection]', state='detached')
    assert state(p)['phone'].get('held') == before
    p.click('#dismiss')
    viewport = p.viewport_size
    p.set_viewport_size({'width': 800, 'height': 540})
    p.keyboard.press('i')
    p.locator('.slot[data-item=token]').click(button='right')
    assert p.locator('.itemMenu .mineToken').bounding_box()['width'] < 60
    assert not p.locator('.itemMenu .cardNav').is_visible()
    p.click('.itemMenu [data-clip=token]')
    until(p, 's.phone.neural')
    p.click('#dismiss')
    p.set_viewport_size(viewport)
    clock_in = 'Check the stamp on the old TV'
    p.locator('#questList li').filter(has_text=clock_in).wait_for()
    objectives(p, [clock_in])
    # A meter reading and a repair slip don't set new objectives.
    p.evaluate("location.hash='walk=61.12220753,29.88247808,201.80,2.63,65,17'")
    p.locator('#shopDoor').filter(has_text='Read note').wait_for()
    assert p.locator('#questList li:not(.done)').all_inner_texts() == [clock_in]
    p.keyboard.press('e')
    reading = p.locator('[data-wall-writing=air]').filter(has_text='00481')
    reading.wait_for()
    assert reading.evaluate('el => el.querySelector("canvas").getBoundingClientRect().bottom <= el.querySelector("figcaption").getBoundingClientRect().top')
    reading.get_by_role('button', name='Take tracing').click()
    until(p, "s.phone.held==='tracing-air'")
    p.keyboard.press('i')
    p.click('.slot[data-item=papers]')
    p.click('[data-filter-papers]')
    assert p.locator('[data-variant=duplicate]').is_hidden()
    p.click('[data-variant=tracing-air] [data-examine]')
    p.wait_for_selector('.looseSheet image')
    p.click('[data-paper-index]')
    p.keyboard.press('Home')
    p.keyboard.press('ArrowDown')
    assert p.get_attribute('[data-inspection]', 'data-item') == 'tracing-air'
    assert p.get_attribute('[data-inspection]', 'data-pitch') == '0'
    p.click('.paperRows [data-examine=duplicate]')
    p.wait_for_selector('[data-inspection][data-item=duplicate]')
    surface = p.locator('.inspectStage canvas')
    surface.dblclick()
    p.keyboard.press('f')
    p.wait_for_selector('[data-zoom="2"][data-paper-side=back]')
    surface.dblclick()
    p.wait_for_selector('[data-zoom="1"][data-paper-side=back]')
    assert state(p)['phone']['held'] == 'tracing-air'
    p.keyboard.press('r')
    p.wait_for_selector('[data-inspection]', state='detached')
    p.wait_for_selector('.slot[data-item=papers]')
    assert not p.locator('.slot[data-item=papers] [data-unread]').count()
    p.click('#dismiss')
    stow_paper(p)
    objectives(p, [clock_in])
    go(p, *tv)
    p.locator('#shopDoor').filter(has_text='device').wait_for()
    p.keyboard.press('e')
    until(p, 's.mapper.mine')
    objectives(p, [clock_in])
    p.keyboard.press('i')
    p.wait_for_selector('[data-wear=map] [data-equipped=karta]')
    assert not p.locator('.slot[data-item=karta]').count()
    p.click('#dismiss')
    # Looking at a note is different from reading it.
    go(p, 1211.8369, 87.6145, 1212.2083, 86.6860, 14.09)
    p.locator('#shopDoor').filter(has_text='Read note').wait_for()
    assert p.locator('#questList li:not(.done)').all_inner_texts() == [clock_in]
    p.keyboard.press('e')
    reading = p.locator('[data-wall-writing=call]').filter(has_text='Lights flickered')
    reading.get_by_role('button', name='Take tracing').click()
    until(p, "s.phone.held==='tracing-call'")
    p.keyboard.press('r')
    p.wait_for_selector('[data-inspection][data-item=tracing-call]')
    assert p.locator('[data-paper-compare]').is_hidden()
    p.click('[data-paper-index]')
    bulbs = p.locator('.paperRows [data-variant]:has([data-paper-bulb])')
    assert bulbs.evaluate_all('rows => rows.map(r => r.dataset.variant)') == ['duplicate', 'tracing-call']
    p.click('.paperRows [data-examine=duplicate]')
    p.click('[data-inspect-light]')
    p.keyboard.press('f')
    p.wait_for_selector('[data-paper-side=back] .showThrough')
    assert 'Solnishko' in p.get_attribute('.looseSheet > svg', 'aria-label')
    assert p.locator('[data-paper-compare]').is_visible()
    p.click('[data-paper-index]')
    p.click('.paperRows [data-examine=tracing-call]')
    p.click('[data-inspect-light]')
    p.click('[data-zoom-in]')
    p.click('[data-paper-compare]')
    p.wait_for_selector('[data-overlay=open][data-zoom="1"]')
    p.keyboard.press('ArrowLeft')
    p.keyboard.press('Escape')
    p.wait_for_selector('[data-lit][data-zoom="1.25"]')
    assert 'door-sketch' not in state(p)['phone'].get('learned', [])
    p.keyboard.press('c')
    # Use the two marks a player sees, independent of the starting offset.
    def centre(selector):
        box = p.locator('.looseSheet ' + selector).first.bounding_box()
        return box['x'] + box['width'] / 2, box['y'] + box['height'] / 2

    p.mouse.move(*centre('[data-cross]'))
    p.mouse.down()
    p.mouse.move(*centre('[data-ring]'), steps=6)
    p.mouse.up()
    p.wait_for_selector('[data-overlay=matched]')
    until(p, "s.phone.learned.includes('door-sketch')")
    p.wait_for_function("getComputedStyle(document.querySelector('[data-overlay-reveal]')).opacity === '1'")
    assert p.locator('[data-overlay-reveal] [data-door-tag]').count() == 2
    assert state(p)['phone']['held'] == 'tracing-call'
    p.click('[data-paper-compare]')
    p.wait_for_selector('[data-inspection][data-zoom="1.25"]')
    p.click('[data-paper-index]')
    p.wait_for_selector('.paperRows')
    assert not bulbs.count()
    p.keyboard.press('Escape')
    p.keyboard.press('r')
    p.wait_for_selector('[data-inspection]', state='detached')
    objectives(p, [clock_in])
    assert not errors, errors
    print('Both lists followed the envelope, tuning, repeated date and token. Neither note added an objective.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            exercise(visit(c, '?game=tuesday&lang=en', menu=True))
        finally:
            b.close()
