"""Make all six outdoor upgrades with Ready selected and verify the grip reserve."""
import json
from test_strand import browser, errors, sync_playwright, until, visit


def outdoor_gear(page):
    page.keyboard.press('Tab')
    page.locator('[data-craft]').click()
    pole = page.locator('[data-project=pole]')
    tin = pole.locator('[data-ingredient=tin]')
    tin.click()
    assert tin.get_attribute('aria-expanded') == 'true'
    assert 'peas' in pole.locator('.craftClue').inner_text()
    assert not pole.locator('ol').is_visible()
    tin.press('Enter')
    assert tin.get_attribute('aria-expanded') == 'false'
    assert not pole.locator('.craftClue').inner_text()
    ready = page.locator('[data-ready-only]')
    ready.click()
    for project in ('wraps', 'pads', 'sling'):
        for grade in (1, 2):
            available = page.locator('.craftCards article:visible')
            assert ready.get_attribute('aria-pressed') == 'true'
            assert int(ready.locator('b').inner_text()) == available.count()
            assert available.locator('[data-make]:enabled').count() == available.count()
            card = page.locator(f'[data-project={project}]')
            assert card.locator('.craftPart.supplied > span > svg').count() == 2
            assert card.locator('.craftBenefit').is_visible()
            details = card.locator('details')
            assert not details.locator('ol').is_visible()
            details.locator('summary').click()
            assert details.locator('ol').is_visible()
            details.locator('summary').click()
            assert not details.locator('ol').is_visible()
            if grade == 2:
                page.screenshot(path=f'.cache/outdoor-{project}.png')
            page.locator(f'[data-make={project}][data-grade="{grade}"]').click()
        print('Upgraded', project)
    assert ready.is_disabled()
    assert ready.get_attribute('aria-pressed') == 'false'
    for tool in ('wraps', 'pads', 'sling'):
        assert 'Fully upgraded' in page.locator(f'[data-project={tool}]').inner_text()
    page.locator('[data-project=sling]').scroll_into_view_if_needed()
    page.screenshot(path='.cache/outdoor-gear.png')
    page.keyboard.press('i')
    until(page, 's.gripsLeft===2')
    assert not errors, errors
    print('Ready filter and both grip reserves verified.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            save = dict(received=['sticks'], provisions={'sticks': 1},
                        food={'tetrad': 1, 'rest-smetana': 1, 'rest-prosto': 2, 'rest-buratino': 2, 'rest-kirieshki': 2})
            c.add_init_script("localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= " + json.dumps(json.dumps(save)))
            outdoor_gear(visit(c, '?lang=en&game=tuesday#walk=61.12222077,29.88239896,0,61.6,65'))
        finally:
            b.close()
