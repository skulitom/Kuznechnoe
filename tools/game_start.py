"""Enter the requested game in browser tests."""


def loaded(page, timeout=120000, *, resume=()):
    # Invites and direct links can go straight into the town.
    page.wait_for_selector('#mainMenu:visible, body:not(:has(#loading))', state='attached', timeout=timeout)
    action = page.locator('#mainMenu #menuResume')
    if resume:
        assert action.is_visible(), page.url.split('#')[0]
        assert action.evaluate("""button => button.classList.contains('primary') &&
            button === document.activeElement && button === document.querySelector('#mainMenu .menuActions button')""")
        text = action.inner_text()
        assert all(label in text for label in resume), text
    if page.locator('#mainMenu').is_visible():
        if action.is_visible():
            action.click()
        elif 'game=tuesday' in page.url:
            page.click('#menuContinue' if page.locator('#menuContinue').is_visible() else '#menuNewGame')
        else:
            page.click('#menuExplore')
    page.wait_for_selector('#loading', state='detached', timeout=timeout)
