"""Run a shift from the quarry rim through the night, meter and home printer."""
import sys
from playwright.sync_api import sync_playwright
from test_bin_route import get_up, open_bin
from test_feeder import meter
from test_ridge_route import today
from test_strand import browser, errors, go, state, take, until, visit


def works(p, action, kind):
    take(p, action)
    p.wait_for_selector(f'dialog[open] [data-works="{kind}"]')
    until(p, '!s.mouseLocked')


def read_sheet(p, item):
    until(p, f"s.phone.held==='{item}'")
    p.keyboard.press('r')
    return p.locator('.looseSheet > svg').text_content()


def close_sheet(p):
    p.keyboard.press('r')
    p.wait_for_selector('[data-inspection]', state='detached')


def objective(p, text):
    p.locator('#questList li:not(.done)').filter(has_text=text).wait_for(state='attached')


def exercise(p, midnight=False):
    side, weight, delta, direction = ('left', '19.980 kg', '+20 g', -1) if midnight else ('right', '19.960 kg', '+40 g', 1)
    get_up(p)
    go(p, 583, -1324.5, 583, -1326, 21)
    objective(p, 'Check the transfer')
    take(p, 'take shift order')
    until(p, "s.phone.held==='workOrder'")
    objective(p, 'Inspect the work order')
    assert 'Yellow posts' in read_sheet(p, 'workOrder')
    assert p.locator('.pitSketch').evaluate("""svg => {
        const path = svg.querySelector('polyline').getBBox(), box = svg.viewBox.baseVal
        return path.width && path.height && path.x >= box.x && path.y >= box.y &&
            path.x + path.width <= box.x + box.width && path.y + path.height <= box.y + box.height
    }""")
    close_sheet(p)
    objective(p, 'Find the scales')

    go(p, 573, -1481.5, 573, -1483, 21)
    works(p, 'use the scales', 'scale')
    assert '20.000 kg' in p.text_content('[data-works=scale] output')
    p.click(f'[data-chip={side}]')
    assert weight in p.text_content('[data-works=scale] output')
    assert not p.locator('[data-chip], [data-rubbing]').count()
    p.click('[data-leave]')
    objective(p, 'Leave the sample overnight')
    today(p)
    p.wait_for_selector('[data-stage=wait]')
    assert not p.locator('[data-return=bench]').count()
    p.click('#dismiss')

    if midnight:
        p.evaluate("advanceTime(JSON.parse(render_game_to_text()).watch.left * 1000)")
    else:
        p.click('#settings')
        p.click('#putBack')
    until(p, 's.watch.day===2 && s.seated')
    get_up(p)
    if midnight:
        go(p, 573.15, -1481.5, 573, -1483, 21)
    else:
        p.evaluate("location.hash='walk=61.12214859,29.88247087,291.80,32.83,65,25'")
        take(p, 'take return ticket')
        slip = read_sheet(p, 'benchTicket')
        assert weight in slip and '20.000' not in slip
        assert not state(p)['phone'].get('benchTicket')
        p.click('[data-paper-action]')
        until(p, "s.phone.benchTicket==='held'")
        assert 'One ride' in read_sheet(p, 'benchTicket')
        assert not p.locator('[data-paper-action]').is_visible()
        close_sheet(p)
        take(p, 'take earnings fax')
        assert '5 ₽' in read_sheet(p, 'earnings')
        close_sheet(p)
        objective(p, 'Take the return ticket to a bin')
        today(p)
        assert not p.locator('[data-return=bench]').count()
        p.click('#dismiss')
        open_bin(p)
        p.click('[data-board-bench]')
        until(p, "s.phone.benchTicket==='used' && Math.hypot(s.x-573,s.z+1483)<2.2")
        assert state(p)['phone']['roubles'] == 5
    objective(p, 'Check the weight')
    works(p, 'take a rubbing', 'scale')
    assert '20.000 kg' in p.text_content('[data-works=scale] output')
    log = p.text_content('.scaleLog')
    assert weight in log and '20.000 kg' in log
    p.click('[data-rubbing]')
    until(p, 's.phone.weighbill===1')
    objective(p, 'Examine the scale strip')
    roll = read_sheet(p, 'rubbing')
    assert all(word in roll for word in (weight, '20.000 kg', 'Old substation', 'Duty room meter'))
    p.keyboard.press('f')
    p.locator('.looseSheet > svg').filter(has_text='61543963').wait_for()
    assert state(p)['phone']['weighbill'] == 1
    close_sheet(p)
    objective(p, 'Check the duty room meter')
    today(p)
    p.wait_for_selector('[data-stage=meter]')
    p.wait_for_selector('[data-return=bench]')
    p.click('#dismiss')

    meter(p)
    works(p, 'compare strips', 'meter')
    assert 'Look behind the garages' not in p.text_content('#questList')
    p.click(f'[data-shift="{direction}"]')
    assert not p.locator('[data-aligned]').count()
    assert state(p)['phone']['weighbill'] == 1
    p.click(f'[data-shift="{direction}"]')
    until(p, 's.phone.weighbill===2')
    objective(p, 'Examine the meter strip')
    assert p.locator('#questList li:not(.done)').all_text_contents() == ['Examine the meter strip']
    assert 'Home printer' in read_sheet(p, 'meterStrip')
    objective(p, 'Check the printer at home')
    assert 'meter contacts' not in p.text_content('#questList')
    p.keyboard.press('f')
    p.locator('.looseSheet .lineDrawing').wait_for()
    assert 'ivory' in p.get_attribute('.looseSheet .lineDrawing', 'aria-label')
    close_sheet(p)
    objective(p, 'Check the meter contacts')

    p.evaluate("location.hash='walk=61.12214859,29.88247087,291.80,32.83,65,25'")
    objective(p, 'Check the printer at home')
    take(p, 'take the waybill')
    until(p, "s.phone.held==='waybill' && s.phone.weighbill===2")
    roll = read_sheet(p, 'waybill')
    assert delta in roll and '+1 Tuesday' in roll
    assert p.get_attribute('.looseSheet .paperPencil path', 'd') == 'M16 9h.01L40 13L48 9'
    until(p, 's.phone.weighbill===3')
    assert 'roll-back' not in state(p)['phone'].get('learned', [])
    p.click('[data-paper-flip]')
    until(p, "s.phone.learned?.includes('roll-back')")
    close_sheet(p)
    go(p, 583, -1324.5, 583, -1326, 21)
    today(p)
    p.wait_for_selector('[data-stage=filed]')
    p.click('[data-return=bench]')
    until(p, "s.mode==='walk' && !s.phone.page && Math.hypot(s.x-573,s.z+1483)<2.2")
    works(p, 'use the scales', 'scale')
    assert not p.locator('[data-rubbing]').count()
    p.click('[data-leave]')
    assert state(p)['phone']['roubles'] == 5
    assert not errors, errors
    print('Weighed the sample twice, matched the meter, read the printout and returned to the scales.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            midnight = '--midnight' in sys.argv
            if midnight:
                c.add_init_script("localStorage['kuznechnoe.tuesday.v2.watch.v1'] ??= '1 2650'")
            c.add_init_script("""{
                const key = 'kuznechnoe.tuesday.v2.'
                localStorage[key+'discoveries.v2'] ??= String(1 | 4 | (1<<24) | (1<<25))
                localStorage[key+'pocket.v1'] ??= JSON.stringify({
                    neural:true, issued:true, pack:true, food:{karta:1}, clips:{map:'karta'},
                    claim:{stage:'sent',mark:'pine'}, pencil:[2320,3368,2352],
                    pendingEarnings:[{id:'rest-baikal',count:1,amount:5}], signed:['cliff'], stamped:['cliff'], receipt:true, delivered:true, currency:2, roubles:5})
            }""")
            exercise(visit(c, '?game=tuesday&lang=en'), midnight)
        finally:
            b.close()
