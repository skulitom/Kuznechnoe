"""Solve the two summit notebook clues and check the hidden recipe in Craft."""
from test_strand import browser, errors, go, sync_playwright, take, until, visit


def exercise(p):
    go(p, 962.15, -543.5, 963.5, -543.5, 39)
    take(p, 'open the tin')
    p.click('[data-sketch-toggle]')
    p.wait_for_selector('[data-sketch-answer="0"]')
    p.screenshot(path='.cache/riddle-page.png')
    p.click('[data-sketch-answer="0"]')
    assert p.inner_text('[data-sketch-note]').strip()
    assert not p.locator('[data-sketch-saved]').is_visible()
    p.click('[data-sketch-answer="1"]')
    p.wait_for_selector('[data-sketch-saved]')
    assert not p.locator('[data-sketch-recipe]').is_visible()
    p.click('#dismiss')
    p.wait_for_selector('dialog[open]', state='hidden')

    # Use the same walk link as go(). Its distance check emits a double
    # minus for a negative x, so check the western summit explicitly.
    walk = f'walk={61.123 + 1248 / 111430:.8f},{29.86 - 805.35 / 53890:.8f},90,39,65'
    p.evaluate('h => { location.hash = h }', walk)
    until(p, 'Math.hypot(s.x+805.35, s.z+1248)<.6 && !s.seated')
    take(p, 'open the tin')
    p.click('[data-sketch-toggle]')
    p.click('[data-sketch-answer="2"]')
    assert 'Swim fins' in p.inner_text('[data-sketch-recipe]')
    p.screenshot(path='.cache/riddle-solved.png')
    p.click('#dismiss')
    p.wait_for_selector('dialog[open]', state='hidden')

    p.keyboard.press('Tab')
    p.click('[data-craft]')
    make = p.locator('[data-project=fins] [data-make]')
    make.wait_for()
    assert make.is_disabled()
    assert not errors, errors
    print('Both notebook clues revealed the swim fins. Craft still requires their parts.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            walk = f'walk={61.123 + 543.5 / 111430:.8f},{29.86 + 958 / 53890:.8f},90,39,65'
            exercise(visit(c, '?lang=en&game=explore#' + walk))
        finally:
            b.close()
