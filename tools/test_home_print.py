"""The real study printer before and after a trip outside. Add --friends for two independent trays."""
import sys

from playwright.sync_api import sync_playwright

from story_crew import saved, story_crew
from test_bin_route import at_printer, examine, tune_tv
from test_first_outing import ordinary
from test_strand import state, take, until
from test_thread_line import sleep


def desk(p):
    p.evaluate("location.hash='walk=61.12214801,29.88247039,315.70,18.22,65,25'")
    until(p, "s.apartment?.room==='computer' && s.computer.nearby")
    take(p, 'computer')
    until(p, "s.computer.using && s.computer.state==='on'")


def away(p):
    p.keyboard.press('Escape')
    until(p, '!s.computer.using')


def waiting(p, stage=None):
    p.click('.pcPrintActions button:first-child')
    p.wait_for_selector('.pcPrint', state='detached')
    assert state(p)['apartment']['printer'] == 'printout'
    claim = state(p)['phone'].get('claim')
    if stage is None:
        assert not claim
    else:
        assert claim['stage'] == stage


def printed(p, text, replace=False):
    at_printer(p)
    if replace:
        take(p, 'replace printout')
        until(p, "s.phone.held==='printout' && !s.apartment.printer")
        p.keyboard.press('r')
    else:
        examine(p, 'printout')
    page = p.locator('.looseSheet > svg')
    page.locator('[data-roller]').wait_for(state='attached')
    assert text in page.text_content()
    assert p.locator('#questTracker').is_hidden()
    assert text not in str(state(p))
    p.keyboard.press('r')
    p.wait_for_selector('[data-inspection]', state='detached')


def recipe(p):
    desk(p)
    p.locator('.pcIcons .pcTile').filter(has_text='My Documents').dblclick()
    p.locator('.pcBody .pcTile').filter(has_text='Blueberry pie').dblclick()
    p.locator('.pcWindow.front .pcMenubar button').filter(has_text='File').click()
    p.get_by_role('menuitem', name='Print…', exact=True).click()
    preview = p.locator('.pcProof svg')
    assert 'Flour, 2 cups' in preview.text_content()
    assert not preview.locator('[data-roller]').count()
    waiting(p)
    paper = p.locator('.pcWindow.front textarea')
    paper.press('Control+p')
    p.click('.pcPrintActions button:first-child')
    p.locator('.pcPrintStatus').filter(has_text='tray').wait_for()
    p.keyboard.press('Escape')
    p.wait_for_selector('.pcPrint', state='detached')
    away(p)


def note(p, stage=None):
    desk(p)
    p.locator('.pcIcons .pcTile').filter(has_text='Notepad').dblclick()
    paper = p.locator('.pcWindow.front textarea')
    words = 'Мука < сахара & чай'
    paper.fill('A shopping list\n' * 17 + words)
    paper.press('Control+p')
    p.locator('.pcPages button').last.click()
    assert words in p.locator('.pcProof svg').text_content()
    waiting(p, stage)
    paper.fill('Changed after printing')
    away(p)
    assert words not in str(state(p))
    return words


def leave_blank(p):
    # The TV is tuned, the carbon is here and we know the date repeats.
    # Neither a night at home nor another job in the tray supplies an address.
    sleep(p, 3)
    assert state(p)['phone']['claim']['stage'] == 'tuned'
    assert not state(p)['apartment']['printer']
    words = note(p, 'tuned')
    printed(p, words)
    pocket = saved(p)
    assert 'duplicate' in pocket['papers'] and 'fax' not in pocket['papers']
    assert 'addressed' not in pocket['learned']
    assert not state(p)['apartment']['calendar'] and not state(p)['apartment']['printer']
    print('Another morning, another shopping list. The address is still blank.', flush=True)


def exercise(pages):
    p = pages[0]
    ordinary(p)
    recipe(p)
    if len(pages) > 1:
        other = pages[1]
        ordinary(other)
        words = note(other)
        printed(p, 'Flour, 2 cups')
        assert state(other)['apartment']['printer'] == 'printout'
        printed(other, words)
        assert words not in str(saved(p)) and 'Blueberry pie' not in str(saved(other))
        print('Two people printed different pages from the same desk and read only their own.')
        return
    assert not saved(p).get('checkedDate')
    printed(p, 'Flour, 2 cups')
    assert saved(p)['checkedDate'] == 1 and not state(p)['watch']['noticed']
    words = note(p)
    printed(p, words, replace=True)
    assert 'Changed after printing' not in str(saved(p))
    ordinary(p)
    sleep(p, 2)
    ordinary(p)
    assert 'printout' not in state(p)['phone'].get('papers', [])
    assert 'queuedPrint' not in saved(p) and 'printout' not in saved(p)
    assert not state(p)['watch']['noticed']
    print('Two personal sheets and a clean tray at dawn. The service still has no address.', flush=True)

    words = note(p)
    assert not state(p)['watch']['noticed']
    printed(p, words)
    assert state(p)['watch']['noticed']
    ordinary(p)
    print('Read the same date on a fresh page. Still no claim, calendar or objective.', flush=True)

    tune_tv(p, draw=True, porch=True, before_feed=leave_blank)
    sleep(p, 4)
    pocket = saved(p)
    assert {'fax', 'duplicate'} <= set(pocket['papers']) and 'printout' not in pocket
    assert not state(p)['apartment']['calendar']
    print('The signed fax stayed in the folder. The ordinary sheet cleared at dawn.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        with story_crew(pw, {}, {} if '--friends' in sys.argv else None) as pages:
            exercise(pages)
