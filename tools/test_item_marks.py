"""Inspect worn and packed items, then check a printer transaction across a reload."""
import math

from playwright.sync_api import sync_playwright
from game_start import loaded
from test_bin_route import get_up
from test_inspect_held import inspect
from test_quarry_shift import close_sheet, read_sheet, works
from test_strand import browser, errors, state, until, visit


def check_marks(p, expected):
    phone = state(p)['phone']
    assert sorted(phone.get('tracings', [])) == sorted(expected)
    assert phone['food'] == {'karta': 1, 'pogoda': 1}
    assert phone['clips']['watch'] == 'watch' and phone['clips']['map'] == 'karta'


def trace(p, item, found):
    worn = item != 'pogoda'
    tile = f'.mirrorWear summary[data-equipped="{item}"]' if worn else f'.slot[data-item="{item}"]'
    p.locator(tile).hover()
    panel = inspect(p, item)
    action = panel.locator('[data-trace]')
    assert not action.is_visible()
    check_marks(p, found)

    def zoom():
        for _ in range(3):
            panel.locator('[data-zoom-in]').click()
        assert float(panel.get_attribute('data-zoom')) > 1.9

    zoom()
    assert not action.is_visible()
    check_marks(p, found)
    p.keyboard.press('Home')
    axis, key, steps, angle = ('yaw', 'ArrowRight', 12, math.pi) if worn else ('pitch', 'ArrowUp', 6, -math.pi / 2)
    for _ in range(steps):
        p.keyboard.press(key)
    assert math.isclose(float(panel.get_attribute('data-' + axis)), angle)
    assert float(panel.get_attribute('data-zoom')) == 1
    assert not action.is_visible()
    check_marks(p, found)

    zoom()
    action.wait_for()
    check_marks(p, found)
    action.click()
    panel.locator('[data-traced]').wait_for()
    found.append(item)
    check_marks(p, found)
    p.keyboard.press('r')
    panel.wait_for(state='hidden')
    assert state(p)['phone']['page'] == 'inventory'


def exercise(p):
    get_up(p)
    p.keyboard.press('i')
    until(p, "s.phone.page==='inventory' && !s.mouseLocked")
    found = []
    for item in ['watch', 'karta', 'pogoda']:
        trace(p, item, found)
    p.click('#dismiss')
    until(p, '!s.phone.page')

    p.evaluate("location.hash='walk=61.12214859,29.88247087,291.80,32.83,65,25'")
    works(p, 'open the press', 'printer')
    tab = p.locator('[data-carbon-roll]')
    assert not tab.locator('svg').count()
    assert 'roll-back' not in state(p)['phone'].get('learned', [])
    tab.press('Enter')
    until(p, "s.phone.learned?.includes('roll-back')")
    pieces = p.locator('[data-rubbing]')
    assert pieces.evaluate_all('bs=>bs.map(b=>b.dataset.rubbing)') == found
    assert not p.locator('[data-die]:enabled').count()
    p.click('[data-face]')
    assert tab.evaluate('el => document.activeElement === el')
    tab.press('Enter')

    # Another control takes the press before the first move. Hovering
    # afterward must not leave the slip lifted and out of reach.
    pieces.first.scroll_into_view_if_needed()
    box = pieces.first.bounding_box()
    x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    pieces.first.evaluate("""slip => slip.closest('dialog').addEventListener('pointerdown',
        e => e.currentTarget.setPointerCapture(e.pointerId), {once:true})""")
    p.mouse.move(x, y)
    p.mouse.down()
    p.mouse.move(x, y - box['height'])
    p.mouse.up()
    p.mouse.move(x + 10, y)
    assert not p.locator('.carbonAssembly [data-lifted], .carbonAssembly [data-over]').count()

    # Mix dragging, a rejected tap and a keyboard retry on the same sheet.
    pieces.first.drag_to(p.locator('[data-die=watch]'))
    p.wait_for_selector('[data-die=watch].inked[data-fresh]')
    p.click('[data-rubbing=pogoda]')
    p.click('[data-die=karta]')
    assert 'pins missed' in p.inner_text('#punchFeed')
    assert p.locator('[data-rubbing=pogoda]').get_attribute('aria-pressed') == 'true'
    assert p.locator('[data-die=watch].inked').count()
    p.click('[data-die=pogoda]')
    assert p.locator('[data-press-carbon]').is_disabled()
    pieces.first.press('Enter')
    assert p.locator('[data-die=karta]:focus').count()
    p.keyboard.press('Enter')
    p.wait_for_selector('[data-press-carbon]:enabled:focus')
    assert not p.locator('[data-impression]').is_visible()
    phone = state(p)['phone']
    assert not phone.get('counterfoil') and phone['roubles'] == 5
    p.keyboard.press('Enter')
    until(p, 's.phone.counterfoil===true && s.phone.roubles===2505')
    until(p, "s.phone.held==='counterfoil'")
    assert 'counterfoil' not in state(p)['phone']['archive']
    assert 'carbon-copy' not in state(p)['phone']['archive']
    content = read_sheet(p, 'counterfoil')
    assert '+2,500 ₽' in content and '↑ 40.05 m' in content
    until(p, "s.phone.archive.includes('counterfoil')")
    close_sheet(p)
    p.wait_for_selector('dialog[open]', state='hidden')

    p.reload(timeout=120000)
    loaded(p)
    check_marks(p, found)
    phone = state(p)['phone']
    assert phone['counterfoil'] is True and phone['roubles'] == 2505
    assert phone['tracings'] == found and 'roll-back' in phone['learned']
    works(p, 'open the press', 'printer')
    if p.locator('[data-carbon-roll]').is_visible():
        p.click('[data-carbon-roll]')
    p.wait_for_selector('[data-impression]')
    assert not p.locator('[data-rubbing], [data-press-carbon]').count()
    assert state(p)['phone']['roubles'] == 2505
    assert not errors, errors
    print('Inspected three items, fitted the rubbings and reloaded the single payment.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""{
                const key = 'kuznechnoe.tuesday.v2.'
                localStorage[key+'discoveries.v2'] ??= String(1 | 4 | 32 | (1<<24) | (1<<25) |
                    (1<<26) | (1<<28) | (1<<29) | (1<<30))
                localStorage[key+'pocket.v1'] ??= JSON.stringify({
                    neural:true, issued:true, pack:true, food:{karta:1,pogoda:1},
                    clips:{map:'karta',watch:'watch'}, signed:['cliff'], stamped:['cliff'],
                    receipt:true, delivered:true, weighbill:3, currency:2, roubles:5})
            }""")
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
