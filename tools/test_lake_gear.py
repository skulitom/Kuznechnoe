"""Craft two grades of lake gear. Follow the saved flag, then a feeding spot."""
import json
from test_strand import browser, errors, sync_playwright, until, visit


def inventory(page):
    page.keyboard.press('Tab')
    page.locator('[data-craft]').click()


def tools(page):
    inventory(page)
    for item in ('bite', 'beacon', 'diary'):
        for grade in (1, 2):
            page.locator(f'[data-make="{item}"][data-grade="{grade}"]').click()
    page.locator('.craftLinks [data-read=beacon]').click()
    page.locator('[data-mark=camp]').click()
    assert page.locator('[data-flag=share]').is_disabled()
    page.screenshot(path='.cache/lake-flag.png')
    page.locator('.flagTool [data-track]').click()
    until(page, "s.following?.kind==='beacon' && s.following.tag==='camp'")
    inventory(page)
    page.locator('.craftLinks [data-read=diary]').click()
    assert 'Trust 22' in page.locator('.catPage').inner_text()
    page.screenshot(path='.cache/lake-diary.png')
    page.locator('[data-meal=Ryzhik]').click()
    until(page, "s.following?.kind==='meal' && s.following.name==='Ryzhik'")
    page.locator('#pocketSignal').wait_for()
    assert 'Ryzhik' in page.locator('#pocketSignal').inner_text()
    inventory(page)
    page.locator('.craftLinks [data-read=diary]').click()
    page.locator('[data-stop-track]').click()
    until(page, '!s.following')
    page.locator('[data-craft-back]').click()
    page.locator('.craftLinks [data-read=beacon]').click()
    page.locator('[data-flag=clear]').click()
    assert page.locator('.flagTool [data-track]').count() == 0
    assert not errors, errors
    print('Six crafting steps, private flag, feeding directions, stop and clear verified.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            save = dict(received=['sticks'], provisions={'sticks': 2}, petted=['Ryzhik'], catTrust={'Ryzhik': 22},
                        catMeals={'Ryzhik': dict(x=1204.108, z=84.638, when='morning', count=1)},
                        food={'tetrad': 1, 'rest-alenka': 1, 'rest-smetana': 1, 'rest-sgush': 1,
                              'rest-honey': 2, 'rest-kirieshki': 1})
            c.add_init_script("localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= " + json.dumps(json.dumps(save)))
            tools(visit(c, '?lang=en&game=tuesday#walk=61.12222077,29.88239896,0,61.6,65'))
        finally:
            b.close()
