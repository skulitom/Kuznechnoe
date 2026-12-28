"""Rub two summit pages by hand and keys. Use --friends to sign during the drawing."""
import sys

from story_crew import saved, story_crew
from test_quarry_shift import close_sheet, read_sheet
from test_strand import go, stow_paper, sync_playwright, take, until


def point(page, x, y):
    return page.eval_on_selector('[data-graphite]', """(paper, p) => {
        const { x, y } = new DOMPoint(...p).matrixTransform(paper.getScreenCTM())
        return [x, y]
    }""", [x, y])


def tin(p):
    take(p, 'open the tin')
    p.click('[data-sketch-toggle]')
    p.wait_for_selector('[data-graphite]')
    assert p.locator('[data-sketch-answer]').count() == 0
    assert not p.locator('[data-keep-tracing]').is_visible()


def close(p):
    p.click('#dismiss')
    p.wait_for_selector('dialog[open]', state='hidden')


def trace(p, friend=None):
    go(p, 962.15, -543.5, 963.5, -543.5, 39)
    tin(p)
    p.mouse.click(*point(p, 52, 105))
    p.wait_for_selector('[data-patch="0"].marked', state='attached')
    if friend:
        go(friend, 963.5, -542.28, 963.5, -543.5, 37)
        take(friend, 'open the tin')
        friend.click('[data-sign]')
        until(p, 's.summits.lines>0')
        assert p.locator('[data-patch].marked').count() == 1
        assert not saved(friend).get('summitSketches')
        close(friend)
    p.click('[data-entries]')
    assert not saved(p).get('summitSketches')
    p.click('[data-sketch-toggle]')
    p.mouse.move(*point(p, 52, 105))
    p.mouse.down()
    p.mouse.move(*point(p, 169, 44), steps=7)
    assert not p.locator('[data-keep-tracing]').is_visible()
    p.mouse.move(*point(p, 285, 100), steps=7)
    p.mouse.up()
    p.click('[data-keep-tracing]')
    assert 'Okunovka' in p.inner_text('[data-sketch-saved]')
    assert saved(p)['summitSketches'] == ['school']
    close(p)
    first = read_sheet(p, 'summitSketch')
    assert '1 / 6' in first and 'Swim fins' not in first
    p.keyboard.press('f')
    p.locator('.looseSheet > svg').filter(has_text='292°').wait_for()
    close_sheet(p)
    stow_paper(p)

    go(p, -805.35, -1248, -804, -1248, 39)
    tin(p)
    for key in ('Space', 'ArrowRight', 'Space', 'ArrowRight', 'Space'):
        p.keyboard.press(key)
    p.click('[data-keep-tracing]')
    assert 'Swim fins' in p.inner_text('[data-sketch-recipe]')
    close(p)
    both = read_sheet(p, 'summitSketch')
    assert 'Swim fins' in both and '2 / 6' in both
    p.keyboard.press('f')
    p.locator('.looseSheet > svg').filter(has_text='112°').wait_for()
    close_sheet(p)
    if friend:
        assert not saved(friend).get('summitSketches')
    print('The two pencil trails met at the beach. Fins still require parts.', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw, story_crew(pw, {}, {} if '--friends' in sys.argv else None) as pages:
        trace(*pages)
