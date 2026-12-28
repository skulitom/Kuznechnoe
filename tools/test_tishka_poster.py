"""Track Tishka, then return to either real poster. Use --friends for two trails."""
import sys

from story_crew import story_crew
from test_quarry_shift import close_sheet, read_sheet
from test_strand import go, state, sync_playwright, take, until
from test_tishka import inspect, landing, porch, trail


def pet(p):
    inspect(p, 'tishka', landing)
    until(p, "s.phone.petted.includes('Tishka') && !s.cat?.petting")


def ready(p):
    assert 'signal' not in state(p)['phone'].get('recipes', [])
    p.keyboard.press('z')
    p.click('[data-app=cats]')
    p.wait_for_selector('[data-tishka]')
    assert p.locator('[data-tishka-answer]').count() == 0
    assert 'porch poster' in p.inner_text('[data-tishka]')
    assert p.locator('.trailFindings svg').count() == 3
    p.click('#dismiss')
    p.wait_for_selector('dialog[open]', state='hidden')


def mark(p, shop=False):
    if shop:
        go(p, -61.606, -262.596, -60.563, -263.372, 15)
    else:
        p.evaluate("at => location.hash = 'walk=' + at", porch)
    take(p, 'trace tishka')
    p.wait_for_selector('[data-knot=prints]')
    if shop:
        p.locator('[data-knot=cat]').focus()
        for key in ['Space', 'ArrowDown', 'Space', 'ArrowDown', 'Space', 'ArrowDown', 'Space']:
            p.keyboard.press(key)
    else:
        p.click('[data-knot=prints]')
        p.click('[data-knot=spool]')
        assert p.locator('[data-tishka-found]').is_hidden()
        assert 'caught' in p.inner_text('.threadEnd')
        p.keyboard.press('Escape')
        p.wait_for_selector('dialog[open]', state='hidden')
        assert 'signal' not in state(p)['phone'].get('recipes', [])
        take(p, 'trace tishka')
        p.drag_and_drop('[data-knot=prints]', '[data-knot=thread]')
        p.click('[data-knot=spool]')
        p.click('[data-knot=cat]')
    assert p.locator('[data-wool].drawn').count() == 3
    p.click('[data-tishka-found]')
    until(p, "s.phone.recipes.includes('signal')")
    assert 'Thanks for finding Tishka!' in read_sheet(p, 'ownerNote')
    p.keyboard.press('f')
    p.locator('.looseSheet > svg').filter(has_text='All the others came.').wait_for()
    close_sheet(p)


def exercise(p, guest=None):
    if guest:
        pet(guest)
        # The second player explores upstairs without having torn a strip.
        go(guest, -61.606, -262.596, -60.563, -263.372, 15)
    inspect(p, 'strip', porch)
    until(p, "s.phone.heard?.includes('Tishka') && !s.posters.tearing")
    for at, label, bits in trail:
        visitor = guest if guest and label == 'thread' else p
        inspect(visitor, label, at)
        for who in (p, guest) if guest else (p,):
            until(who, f's.phone.tishkaTrail === {bits}')
    pet(p)
    ready(p)
    mark(p, '--shop' in sys.argv)
    if guest:
        ready(guest)
        mark(guest, True)
    print('Shared marks, personal visits. Both sides of the owner’s note came from the poster.', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw, story_crew(pw, {}, {} if '--friends' in sys.argv else None) as pages:
        exercise(*pages)
