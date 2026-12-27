"""Pin two projects, use a saved serving, and take the upgraded lens into town."""
import json
from test_strand import browser, errors, sync_playwright, until, visit


def tools(page):
    page.keyboard.press('Tab')
    page.locator('[data-craft]').click()
    for item, grade in [('roll', 1), ('roll', 2), ('viewer', 1), ('viewer', 2), ('flask', 2)]:
        page.locator(f'[data-make="{item}"][data-grade="{grade}"]').click()
    page.locator('.craftLinks [data-read=roll]').click()
    for name in ('wraps', 'tracker'):
        pin = page.locator(f'[data-pin-project={name}]')
        pin.click()
        assert pin.get_attribute('aria-pressed') == 'true'
    assert page.locator('[data-pin-project=pouch]').is_disabled()
    assert page.locator('.keptPart').count() == 3
    page.screenshot(path='.cache/pinned-roll.png')
    page.locator('[data-craft-back]').click()
    assert page.locator('.craftCards article').first.get_attribute('data-project') == 'wraps'
    page.locator('.craftLinks [data-read=flask]').click()
    assert page.locator('[data-flask=fill]').is_disabled()
    assert page.locator('[data-flask=heat]').is_disabled()
    page.locator('[data-flask=drink]').click()
    assert page.locator('[data-flask=drink]').is_disabled()
    assert 'Heat resistance +1' in page.locator('.flaskTool [role=status]').inner_text()
    page.locator('[data-craft-back]').click()
    page.locator('.craftLinks [data-viewer]').click()
    until(page, "s.viewerGrade === 2 && !s.flask && s.thermal.drink === 'heat' && s.phone.partPins.join() === 'wraps,tracker'")
    assert not errors, errors
    print('Two pins, one drink and the wide-angle lens verified.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            save = dict(crafts={'flask': 1}, flask=dict(kind='cool', left=1),
                        food={'tetrad': 2, 'rest-prosto': 3, 'rest-sgush': 1, 'rest-buratino': 2,
                              'rest-alenka': 1, 'rest-smetana': 1})
            c.add_init_script("localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= " + json.dumps(json.dumps(save)))
            tools(visit(c, '?lang=en&game=tuesday#walk=61.12222077,29.88239896,0,61.6,65'))
        finally:
            b.close()
