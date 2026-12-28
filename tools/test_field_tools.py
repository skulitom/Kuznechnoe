"""Save two real number rows, recover a drop, and stop tracking it."""
import json
from test_strand import browser, errors, sync_playwright, until, visit


def field_tools(p):
    def click(selector):
        p.locator(selector).click()

    def read(book):
        click('[data-craft]')
        click(f'.craftLinks [data-read={book}]')

    def inventory():
        click('[data-craft-back]')
        click('[data-craft-back]')

    p.keyboard.press('Tab')
    click('[data-craft]')
    for tool in ('organizer', 'finder'):
        for grade in (1, 2):
            click(f'[data-make={tool}][data-grade="{grade}"]')
    click('.craftLinks [data-read=organizer]')
    click('[data-save-keys="1"]')
    inventory()
    chocolate = p.locator('.slot[data-item=alenka]')
    assert chocolate.get_attribute('data-key') == '1'
    chocolate.focus()
    p.keyboard.press('6')
    assert chocolate.get_attribute('data-key') == '6'
    read('organizer')
    click('[data-save-keys="2"]')
    p.screenshot(path='.cache/field-keys.png')
    click('[data-recall-keys="1"]')
    inventory()
    assert chocolate.get_attribute('data-key') == '1'
    p.keyboard.press('BracketRight')
    assert chocolate.get_attribute('data-key') == '6'
    p.keyboard.press('BracketLeft')
    assert chocolate.get_attribute('data-key') == '1'
    print('Both shortcut layouts restored.')
    p.keyboard.press('i')
    p.keyboard.press('1')
    until(p, "s.phone.held==='alenka'")
    p.keyboard.press('Tab')
    chocolate.click(button='right')
    click('[data-put=alenka]')
    until(p, "s.toss.lying.some(d=>d.k==='alenka' && !d.flying)")
    read('finder')
    p.screenshot(path='.cache/field-finder.png')
    click('[data-track]')
    p.wait_for_selector('#pocketSignal:visible')
    assert p.inner_text('#pocketSignal b')
    p.screenshot(path='.cache/field-dial.png')
    p.keyboard.press('Tab')
    read('finder')
    click('[data-stop-track]')
    p.keyboard.press('i')
    p.wait_for_selector('#pocketSignal[hidden]', state='attached')
    assert not errors, errors
    print('Tracked a dropped chocolate bar and stopped the dial.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            save = dict(slots={'alenka': '1'}, food={'alenka': 1, 'tetrad': 1, 'rest-sgush': 2,
                                                      'rest-prosto': 1, 'rest-alenka': 1, 'rest-smetana': 1})
            c.add_init_script("localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= " + json.dumps(json.dumps(save)))
            field_tools(visit(c, '?lang=en&game=tuesday#walk=61.12222077,29.88239896,0,61.6,65'))
        finally:
            b.close()
