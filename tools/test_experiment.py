"""Try two unlabelled combinations in Inspect, then upgrade the discovered fins."""
import json
from test_strand import browser, errors, state, sync_playwright, visit


lens_parts = {'rest-sgush': 1, 'rest-honey': 1, 'rest-alenka': 1}
parts = {'rest-kirieshki': 1, 'rest-buratino': 2, **lens_parts}


def saved(p):
    return p.evaluate("JSON.parse(localStorage['kuznechnoe.pocket.v1'])")


def exercise(p):
    p.keyboard.press('Tab')
    p.click('[data-craft]')
    assert not p.locator('[data-project=fins]').count()
    p.click('[data-craft-back]')

    # All empties share a slot. Cycle to the bottle in case another part is first.
    p.locator('.slot[data-item=rests]').hover()
    p.keyboard.press('r')
    panel = p.locator('[data-inspection]')
    for _ in range(len(parts) - 1):
        if panel.get_attribute('data-item') == 'rest-buratino':
            break
        panel.locator('[data-inspect-next]').click()
    assert panel.get_attribute('data-item') == 'rest-buratino'
    panel.locator('[data-combine]').click()
    box = panel.locator('.combineBox')
    join = box.locator('[data-join]')
    status = box.locator('[role=status]')
    for part in ('rest-alenka', 'rest-kirieshki'):
        pair = box.locator(f'[data-pair="{part}"]')
        assert pair.locator('small').inner_text() == 'Experiment'
        pair.click()
        assert 'swim fins' not in box.inner_text().lower()
        assert join.is_enabled() and join.inner_text() == 'Try'
        if part == 'rest-alenka':
            preview = status.inner_text()
            join.click()
            assert 'No materials used' in status.inner_text()
            assert saved(p)['food'] == parts
        else:
            assert status.inner_text() == preview
            p.screenshot(path='.cache/riddle-combine.png')
            join.click()

    panel.wait_for(state='detached')
    assert saved(p)['food'] == {**lens_parts, 'rest-buratino': 1}
    p.click('[data-craft]')
    card = p.locator('[data-project=fins]')
    assert 'Swim fins' in card.inner_text()
    card.locator('[data-make=fins][data-grade="2"]').click()
    assert 'Fully upgraded' in card.inner_text()
    assert saved(p)['food'] == lens_parts
    assert saved(p)['crafts']['fins'] == 2
    # Build a previously learned sketch and verify both the new zoom stop
    # and the ordinary view after the binoculars are put away.
    for grade in (1, 2):
        p.click(f'[data-make=scope][data-grade="{grade}"]')
    p.click('[data-craft-back]')
    p.keyboard.press('i')
    p.wait_for_selector('dialog[open]', state='hidden')
    wide = state(p)['verticalFov']
    p.keyboard.press('b')
    assert abs(state(p)['verticalFov'] - max(6, wide / 5)) < .01
    for _ in range(5):
        p.keyboard.press('=')
    assert state(p)['verticalFov'] == 6
    p.keyboard.press('b')
    assert abs(state(p)['verticalFov'] - wide) < .01
    assert not errors, errors
    print('The failed experiment kept both parts. The successful one made fins and unlocked the upgrade.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            initial = {'food': parts, 'recipes': ['scope']}
            c.add_init_script("localStorage['kuznechnoe.pocket.v1'] = " + json.dumps(json.dumps(initial)))
            exercise(visit(c, '?lang=en&game=explore#walk=61.12222077,29.88239896,0,61.6,65'))
        finally:
            b.close()
