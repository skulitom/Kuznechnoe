"""Recognise the day by inspecting a worn watch, then fit both radio parts."""
from playwright.sync_api import sync_playwright
from test_bin_route import get_up
from test_strand import browser, errors, state, until, visit


def inspect_pair(p, tile, item):
    p.locator(tile).hover()
    p.keyboard.press('r')
    panel = p.locator(f'[data-inspection][data-item="{item}"]')
    panel.locator('[data-combine]').click()
    panel.locator('[data-pair]').first.wait_for()
    return panel


def fit(p, panel, part, tier):
    pair = panel.locator(f'[data-pair="{part}"]')
    assert pair.is_enabled(), pair.inner_text()
    assert 'Watch movement' in pair.inner_text()
    pair.click()
    assert state(p)['watch']['grade'] == tier - 1
    panel.locator('[data-join]').click()
    panel.wait_for(state='detached')
    until(p, f"s.phone.page==='inventory' && s.watch.grade==={tier} && s.watch.tier==={tier}")


def glance(p, tier):
    fact = 'watch-two' if tier == 1 else 'watch-three'
    assert fact not in state(p)['phone'].get('learned', [])
    if tier == 1:
        p.click('[data-wear=watch] summary')
        p.click('button[data-use=wrist]')
    else:
        p.keyboard.press('i')
        p.keyboard.press('t')
    p.wait_for_selector('#wristGlance:not([hidden]) time')
    label = p.locator('#wristGlance time').get_attribute('aria-label')
    assert ('Two bars' if tier == 1 else 'Three bars') in label
    until(p, f"(s.phone.learned||[]).includes('{fact}')")
    p.wait_for_selector('#wristGlance', state='hidden')
    p.keyboard.press('i')
    until(p, "s.phone.page==='inventory'")


def rate(p, grade, tier):
    # Make the two clock readings in the same JavaScript turn so slow
    # rendering cannot introduce an extra step between them.
    watch = state(p)['watch']
    assert (watch['grade'], watch['tier'], watch['duration']) == (grade, tier, 900 * (tier + 1)), watch
    p.keyboard.press('i')
    until(p, '!s.phone.page')
    delta = p.evaluate("""() => {
        const minutes = () => {
            const [h, m] = JSON.parse(render_game_to_text()).watch.time.split(':').map(Number)
            return h * 60 + m
        }
        const start = minutes()
        advanceTime(5000)
        return minutes() - start
    }""")
    assert delta == [6, 3, 2][tier], (delta, watch)
    p.keyboard.press('i')
    until(p, "s.phone.page==='inventory'")


def exercise(p):
    get_up(p)
    watch = '[data-wear=watch] summary[data-equipped=watch]'
    parts = '.slot[data-item=parts]'
    p.keyboard.press('i')
    p.locator(watch).wait_for()
    assert state(p)['watch']['day'] == 2 and not state(p)['watch']['noticed']
    assert p.locator(parts).get_attribute('data-front') in ('rezistory', 'tranzistor')
    assert all(state(p)['food']['bag'][part] == 1 for part in ('rezistory', 'tranzistor'))
    panel = inspect_pair(p, watch, 'watch')
    assert 'Tue, 14 Jun' in panel.locator('h2').inner_text()
    until(p, 's.watch.noticed')
    assert panel.locator('[data-pair=tranzistor]').is_disabled()
    fit(p, panel, 'rezistory', 1)
    # The open grid must now contain exactly the transistor, no stale stack.
    assert 'rezistory' not in state(p)['food']['bag']
    assert 'transistor' in p.locator(parts).get_attribute('title').lower()
    glance(p, 1)
    rate(p, 1, 1)
    fit(p, inspect_pair(p, parts, 'tranzistor'), 'watch', 2)
    assert not p.locator(parts).count()
    glance(p, 2)
    rate(p, 2, 2)
    p.click(watch)
    p.click('[data-wear=watch] [data-clip=""]')
    p.locator('.slot[data-item=watch]').wait_for()
    rate(p, 2, 0)
    p.click('.slot[data-item=watch]', button='right')
    p.click('.itemMenu [data-clip=watch]')
    until(p, 's.watch.tier===2 && s.watch.duration===2700')
    p.locator(watch).wait_for()
    assert not p.locator('.slot[data-item=watch]').count()
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""{
                const key = 'kuznechnoe.tuesday.v2.'
                localStorage[key + 'watch.v1'] ??= '2 120'
                localStorage[key + 'pocket.v1'] ??= JSON.stringify({
                    checkedDate: 1, food: {rezistory: 1, tranzistor: 1}
                })
            }""")
            exercise(visit(c, '?game=tuesday&lang=en'))
            print('Watch recognition, both fittings, immediate inventory updates and worn/stowed rates passed.')
        finally:
            b.close()
