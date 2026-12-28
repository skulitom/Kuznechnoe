"""Follow the clues at the flat with real walk prompts, then learn and craft the whistle."""
import sys

from test_strand import browser, errors, state, sync_playwright, until, visit

porch = '61.12222657,29.88245054,111.801,15.255,65'
trail = [
    ('61.12221749,29.88243102,104.76,63.78,60', 'pawprints', 1),
    ('61.12218974,29.88255397,-17.53,41.22,60,9', 'thread', 3),
    ('61.12221709,29.88249105,-134.54,52.15,60,49', 'spool', 7),
]
landing = '61.12219527,29.88255735,56.59,44.18,60,73'
forecourt = '61.12230790,29.88239458,200,15,60'


def inspect(p, label, at=None):
    if at:
        p.evaluate("at => location.hash = 'walk=' + at", at)
    p.wait_for_function("""label => {
        const prompt = document.querySelector('#shopDoor')
        return !prompt.hidden && prompt.textContent.toLowerCase().includes(label)
    }""", arg=label)
    p.screenshot(path=f'.cache/tishka-{label}.jpg')
    print('Found', label, flush=True)
    p.keyboard.press('e')


def mystery(p, outside):
    if not outside:
        follow(p)
    p.keyboard.press('z')
    p.locator('[data-app=cats]').click()
    p.locator('[data-tishka-answer=bell]').click()
    assert p.locator('[data-tishka] [role=status]').inner_text()
    assert 'signal' not in state(p)['phone'].get('recipes', [])
    p.screenshot(path='.cache/tishka-note.jpg')
    p.locator('[data-tishka-answer=wool]').click()
    until(p, "s.phone.recipes.includes('signal')")
    p.screenshot(path='.cache/tishka-reply.jpg')
    p.locator('[data-whistle-recipe]').click()
    card = p.locator('[data-project=signal]')
    assert card.locator('[data-new-recipe]').count() == 1
    for grade in [1, 2]:
        card.locator('[data-make=signal]').click()
        until(p, f's.phone.crafts?.signal === {grade}')
    card.locator('[data-call-album]').click()
    assert p.locator('[data-signal-cat]').count() == 1
    p.locator('[data-signal-cat=Ryzhik]').click()
    if outside:
        p.wait_for_selector('dialog[open]', state='hidden', timeout=10000)
        p.evaluate('advanceTime(4000)')
        until(p, "s.cat?.name === 'Ryzhik' && s.cat.visiting && s.cat.distance < 3")
        p.screenshot(path='.cache/tishka-walk.jpg')
        print('Returning player solved the mystery and called Ryzhik outdoors.', flush=True)
    else:
        assert p.locator('.callProblem').is_visible()
        p.screenshot(path='.cache/tishka-calls.jpg')
        print('Trail, owner reply, both crafts, and safe refusal indoors passed.', flush=True)
    assert not errors, errors


def follow(p):
    inspect(p, 'strip')
    p.evaluate('advanceTime(2500)')
    until(p, "s.phone.heard?.includes('Tishka') && !s.posters.tearing")
    for at, label, bits in trail:
        inspect(p, label, at)
        until(p, f's.phone.tishkaTrail === {bits}')
        assert 'signal' not in state(p)['phone'].get('recipes', [])
    inspect(p, 'tishka', landing)
    p.evaluate('advanceTime(4000)')
    until(p, "s.phone.petted.includes('Tishka') && !s.cat?.petting")


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            outside = '--call' in sys.argv
            c.add_init_script("""localStorage['kuznechnoe.pocket.v1'] = JSON.stringify({
                ...(%s ? {petted: ['Ryzhik', 'Tishka'], tishkaTrail: 7} : {petted: ['Ryzhik']}),
                food: {'rest-sgush': 1, 'rest-smetana': 1, 'rest-buratino': 1}
            })""" % ('true' if outside else 'false'))
            page = visit(c, '?lang=en&game=explore#walk=' + (forecourt if outside else porch))
            try:
                mystery(page, outside)
            except Exception:
                page.screenshot(path='.cache/tishka-problem.jpg')
                s = state(page)
                print(s.get('stairwell'), s.get('cat'), page.locator('#shopDoor').text_content(), errors)
                raise
        finally:
            b.close()
