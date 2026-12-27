"""Use the craft book and sell a mixed catch at the station grocery."""
import json
from test_strand import browser, errors, sync_playwright, until, visit


def tools(page):
    until(page, 's.grocery.inside')
    page.keyboard.press('Tab')
    page.locator('[data-craft]').click()
    for item in ('creel', 'cleats', 'cookbook'):
        for grade in (1, 2):
            page.locator(f'[data-make="{item}"][data-grade="{grade}"]').click()
    until(page, 's.cleatsGrade === 2')
    page.locator('.craftLinks [data-cleats]').click()
    until(page, 's.cleatsGrade === 0')
    page.locator('.craftLinks [data-cleats]').click()
    until(page, 's.cleatsGrade === 2')
    page.locator('.craftLinks [data-read=cookbook]').click()
    page.locator('[data-dish=home-tea]').click()
    until(page, "s.markedDish === 'home-tea'")
    page.screenshot(path='.cache/box-recipes.png')
    page.locator('[data-craft-back]').click()
    page.locator('.craftLinks [data-read=creel]').click()
    for species in ('shchuka', 'okun'):
        page.locator(f'[data-fish={species}]').click()
    assert page.locator('[data-sell-fish]').is_disabled()
    page.locator('[data-fish=plotva]').click()
    page.screenshot(path='.cache/box-price.png')
    page.locator('[data-sell-fish="220"]').click()
    until(page, 's.phone.roubles===230 && s.phone.ledger.fish===220')
    assert 'Received 220' in page.locator('.creelTool [role=status]').inner_text()
    assert page.locator('[data-fish=shchuka]').is_disabled()
    page.locator('[data-craft-back]').click()
    page.locator('.craftLinks [data-read=ledger]').click()
    assert 'Fish sales' in page.locator('.ledgerTotals').inner_text()
    page.locator('[data-craft-back]').click()
    page.locator('.craftLinks [data-read=cookbook]').click()
    page.locator('[data-dish=home-coffee]').click()
    page.locator('#dismiss').click()
    page.evaluate("location.hash='walk=61.12218484,29.88245888,111.8,22,65,25'")
    until(page, "s.kitchen.offer?.missing && s.markedDish==='home-coffee'")
    page.keyboard.press('e')
    page.locator('[data-dish=home-tea]').click()
    page.locator('#dismiss').click()
    until(page, "s.kitchen.offer?.dish==='home-tea'")
    page.keyboard.press('e')
    until(page, "s.kitchen.pot?.dish==='home-tea' && s.phone.food.slon===3 && s.phone.food.ris===2")
    assert not errors, errors
    print('Verified six steps, cleats, mixed sale, ledger, missing ingredients and cooking a bookmarked dish.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            save = dict(received=['sticks'], provisions={'sticks': 1}, crafts={'ledger': 1}, currency=2, roubles=10,
                        food={'rest-honey': 1, 'rest-prosto': 2, 'rest-sgush': 2, 'rest-alenka': 2,
                              'rest-kirieshki': 1, 'slon': 4, 'ris': 2, 'shchuka': 1, 'okun': 1, 'plotva': 1})
            c.add_init_script("localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= " + json.dumps(json.dumps(save)))
            tools(visit(c, '?lang=en&game=tuesday#walk=61.11395893,29.87493312,233,10,65'))
        finally:
            b.close()
