"""An errand you can invent. Use --friends for two pockets or --letter to reach past the carton."""
import json
import subprocess
import sys

from story_crew import saved, story_crew
from test_bin_route import examine, silent_printer
from test_context_home import choose
from test_crew_breakfast import at
from test_strand import go, state, sync_playwright, take, until


def carton_route():
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import { spot } from './src/teaPlan.js'
        import { cartonPoint } from './src/kitchenStore.js'
        const path = [[2.63, -.88], [2.62, -2.8], [2.47, -3.46], [2.23, -3.87],
                      [2.045, -4.04], [1.48, -4.18]]
        console.log(JSON.stringify({
            path: path.map(pair => { const { x, z } = spot(pair); return [x, z] }),
            aisle: [spot(path.at(-1)), spot([1.7, -4.55])], carton: cartonPoint()
        }))
    """], text=True))


def collect(p, *, first=True):
    take(p, 'take the empty milk carton')
    until(p, "s.food.held==='rest-petmol' && s.phone.food?.['rest-petmol']===1")
    pocket = saved(p)
    assert 'milk-carton' in pocket['swept']
    assert 'pouch' in pocket['recipes']
    if first:
        assert not state(p)['phone'].get('claim') and p.locator('#questTracker').is_hidden()
    p.locator('#shopDoor:visible').filter(has_text='Take the empty milk carton').wait_for(state='hidden')
    p.evaluate('async () => {for (let i=0; i<5; i++) await new Promise(requestAnimationFrame)}')
    if first:
        assert not p.locator('#status:visible').filter(has_text='New recipe').count()


def discard(p):
    take(p, 'bin the empty carton')
    until(p, "!s.food.held && !s.phone.food?.['rest-petmol']")
    assert p.locator('#questTracker').is_hidden()
    phone = state(p)['phone']
    assert not phone.get('claim') and not phone.get('roubles') and not phone.get('held')
    p.locator('#shopDoor:visible').filter(has_text='Take envelope').wait_for()


def letter_first(p):
    choose(p).locator('[data-intent=take-envelope]').click()
    until(p, "s.phone.held==='envelope' && s.phone.food['rest-petmol']===1")
    assert not state(p)['phone'].get('claim')
    panel = choose(p)
    assert panel.locator('[data-intent=inspect]').count() == 1
    panel.locator('[data-intent^=tidy-]').click()
    until(p, "s.phone.held==='envelope' && !s.phone.food?.['rest-petmol']")
    p.keyboard.press('r')
    p.wait_for_selector('.looseSheet > svg')
    assert not state(p)['phone'].get('claim')
    print('Took the letter, binned the spare carton and inspected the letter without sending it.')


def exercise(pages):
    plan = carton_route()
    for p, aisle in zip(pages, plan['aisle']):
        at(p, aisle, plan['carton'])
        p.locator('#shopDoor:visible').filter(has_text='Take the empty milk carton').wait_for()
    for p in pages:
        collect(p)
        until(p, "!s.apartment.printer && !s.apartment.calendar")
    if len(pages) == 1:
        p = pages[0]
        p.keyboard.press('Tab')
        p.click('[data-craft]')
        p.wait_for_selector('[data-project=pouch] [data-new-recipe]')
        p.click('[data-craft-back]')
        p.keyboard.press('i')
        p.wait_for_selector('dialog[open]', state='hidden')
    for i, p in enumerate(pages):
        go(p, 1207.183, 86.869, 1206.342, 87.437, 44)
        if len(pages) == 1:
            panel = choose(p)
            assert panel.locator('button').first.get_attribute('data-intent') == 'discard-rest-petmol'
            assert panel.locator('[data-intent=take-envelope]').count() == 1
            p.keyboard.press('Escape')
            assert state(p)['phone']['heldId'] == 'rest-petmol' and not saved(p).get('claim')
            if '--letter' in sys.argv:
                return letter_first(p)
        discard(p)
        if i + 1 < len(pages):
            assert state(pages[i+1])['food']['held'] == 'rest-petmol'
        silent_printer(p)
        at(p, plan['aisle'][i], plan['carton'])
        p.evaluate('async () => {for(let i=0;i<5;i++) await new Promise(requestAnimationFrame)}')
        assert not p.locator('#shopDoor:visible').filter(has_text='empty milk carton').count()
    p = pages[0]
    go(p, 1207.183, 86.869, 1206.342, 87.437, 44)
    examine(p, 'envelope')
    assert not state(p)['phone'].get('claim')
    if len(pages) > 1:
        silent_printer(pages[1])
    print('Each person discarded one carton. Only the reader took the envelope.')


if __name__ == '__main__':
    pair = '--friends' in sys.argv
    with sync_playwright() as pw, story_crew(pw, {} if pair else None, {} if pair else None) as crew:
        exercise(crew)
