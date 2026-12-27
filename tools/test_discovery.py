"""Learn the Explore stick recipes on a real forest pickup and read them once."""
from test_strand import browser, errors, go, state, sync_playwright, take, until, visit


def discovery(page):
    craft = page.locator('[data-craft]')
    badge = craft.locator('[data-new-recipes]')
    cards = page.locator('[data-project]')
    expected = {'pole', 'sling', 'bite', 'beacon'}

    page.keyboard.press('Tab')
    craft.click()
    assert page.locator('.craftEmpty').is_visible() and cards.count() == 0
    page.screenshot(path='.cache/learn-empty.png')
    page.locator('[data-craft-back]').click()
    page.keyboard.press('i')
    page.wait_for_selector('dialog[open]', state='hidden')

    branch = state(page)['forage']['nearest']['branch']
    x, z = branch['x'], branch['z']
    go(page, x, z + .8, x, z, 62)
    take(page, 'stick')
    until(page, 's.forage.sticks > 0')
    # Learning happens on pickup, before the inventory is opened.
    assert set(page.evaluate("JSON.parse(localStorage['kuznechnoe.pocket.v1']).recipes")) == expected
    page.keyboard.press('Tab')
    assert badge.inner_text().strip() == '4'
    craft.click()
    assert set(cards.evaluate_all('cards => cards.map(c => c.dataset.project)')) == expected
    assert page.locator('[data-new-recipe]').count() == len(expected)
    page.screenshot(path='.cache/learn-cards.png')

    page.locator('[data-craft-back]').click()
    assert badge.count() == 0
    craft.click()
    assert page.locator('[data-new-recipe]').count() == 0 and cards.count() == len(expected)
    assert not errors, errors
    print('A stick revealed four recipes, saved them and marked them new on the first visit.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            # Near the forest camp used by the multiplayer campfire test.
            walk = f'walk={61.123 + 480 / 111430:.8f},{29.86 + 1403.2 / 53890:.8f},90,20,65'
            discovery(visit(c, '?lang=en&game=explore#' + walk))
        finally:
            b.close()
