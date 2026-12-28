"""One player at the dial, the other looking at a canvas jacket."""
from playwright.sync_api import sync_playwright
from story_crew import saved, story_crew
from test_strand import until


def exercise(host, guest):
    until(guest, 's.dial.shared===2 && s.dial.mine===-1')
    guest.keyboard.press('i')
    guest.locator('[data-equipped=coat]').hover()
    guest.keyboard.press('r')
    panel = guest.locator('[data-inspection][data-item=coat]')
    panel.wait_for()
    assert not panel.locator('.inspectFacts:visible').count()
    for _ in range(12):
        guest.keyboard.press('ArrowRight')
    panel.locator('[data-fact=pale-stitches]').wait_for()
    assert 'four-stitches' not in saved(guest)['learned']
    host.click('#season')
    host.click('#menu [data-socket=transformator]')
    panel.locator('[data-fact=four-stitches]').wait_for()
    assert 'Red, yellow, blue, green' in panel.inner_text()
    assert 'four-stitches' not in saved(host).get('learned', [])
    panel.locator('[data-combine]').click()
    wire = panel.locator('[data-pair=katushka]')
    wire.click()
    assert panel.locator('[data-join]').is_enabled()

    host.keyboard.press('Escape')
    host.keyboard.press('i')
    host.click('.slot[data-item=pogoda]', button='right')
    # Keyboard focus turns the card to the action on smaller screens.
    equip = host.locator('.itemActions [data-clip=pogoda]')
    equip.focus()
    equip.click()
    host.click('[data-wear=watch] [data-equipped=pogoda]')
    host.click('[data-inspect=pogoda]')
    host.click('dialog [data-socket=""]')
    until(guest, 's.dial.shared===2')
    panel.locator('[data-pair=katushka]:disabled').wait_for()
    assert 'pale' in wire.inner_text() and panel.locator('[data-join]').is_disabled()
    assert saved(guest)['food']['katushka'] == 1
    host.click('dialog [data-socket=transformator]')
    wire.click()
    panel.locator('[data-join]').click()
    until(guest, 's.thermal.lined')
    assert 'katushka' not in saved(guest).get('food', {})
    host.click('dialog [data-socket=""]')
    until(guest, 's.dial.shared===2 && s.thermal.lined')
    print('The thread answered a shared dial. The coil and both observations stayed personal.')


if __name__ == '__main__':
    forecast = dict(neural=True, food=dict(pogoda=1, transformator=1), notes=dict(devices=['pogoda']),
                    dialParts=['kondensator', 'plata'])
    jacket = dict(neural=True, food=dict(katushka=1), layers=['coat'], wearing=['coat'])
    with sync_playwright() as pw, story_crew(pw, forecast, jacket) as pages:
        exercise(*pages)
