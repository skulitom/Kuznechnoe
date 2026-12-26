"""Enter the requested game in browser tests."""


def loaded(page, timeout=120000):
    # Invites, direct links and reloads can go straight into the town.
    page.wait_for_selector('#mainMenu:visible, body:not(:has(#loading))', state='attached', timeout=timeout)
    if page.locator('#mainMenu').is_visible():
        if 'game=tuesday' in page.url:
            page.click('#menuContinue' if page.locator('#menuContinue').is_visible() else '#menuNewGame')
        else:
            page.click('#menuExplore')
    page.wait_for_selector('#loading', state='detached', timeout=timeout)
