"""Prepare a mushroom and a slice of bread in the inventory, away from a fire."""
import json
from test_strand import browser, errors, state, sync_playwright, until, visit


def combine(p, item):
    p.locator(f'.slot[data-item="{item}"]').hover()
    p.keyboard.press('r')
    panel = p.locator(f'[data-inspection][data-item="{item}"]')
    panel.locator('[data-combine]').click()
    panel.locator('[data-pair]').first.wait_for()
    return panel


def skewer(p, panel, other, result):
    panel.locator(f'[data-pair="{other}"]').click()
    panel.locator('[data-join]').click()
    panel.wait_for(state='detached')
    until(p, f"s.phone.page==='inventory' && s.food.held==='{result}'")
    p.locator(f'.slot[data-item="{result}"]').wait_for()
    now = state(p)
    assert now['food']['bag'][result] == now['food']['left'] == 3
    assert now['campfire']['toasts'][result] == 0
    return now


def exercise(p):
    p.keyboard.press('Tab')
    panel = combine(p, 'sticks')
    for mushroom in ('maslenok', 'osinovik'):
        row = panel.locator(f'[data-pair="{mushroom}"]')
        assert row.is_enabled() and 'гриб на палке' in row.locator('small').inner_text().lower()
    assert panel.locator('[data-pair=muhomor]').is_disabled()
    now = skewer(p, panel, 'maslenok', 'fire-mushroom')
    assert now['forage']['sticks'] == 1
    assert now['food']['bag']['maslenok'] == 4 and now['food']['bag']['osinovik'] == 3

    # Starting from the food uses the last stick and leaves the first skewer alone.
    now = skewer(p, combine(p, 'borodinsky'), 'sticks', 'fire-bread')
    assert now['forage']['sticks'] == 0 and not p.locator('.slot[data-item=sticks]').count()
    assert now['food']['bag']['borodinsky'] == 4 and now['food']['bag']['fire-mushroom'] == 3
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            save = dict(received=['sticks'], provisions={'sticks': 2},
                        food={'maslenok': 5, 'osinovik': 3, 'muhomor': 1, 'borodinsky': 5})
            c.add_init_script("localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= " + json.dumps(json.dumps(save)))
            exercise(visit(c, '?lang=ru&game=tuesday#walk=61.12222077,29.88239896,0,61.6,65'))
            print('Skewered a mushroom and bread from both ends of the inventory pairing.')
        finally:
            b.close()
