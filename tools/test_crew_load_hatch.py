"""Carry a scratch on the wagon into the next morning's calendar. --friends shares the hatch."""
import json
import subprocess
import sys

from test_bin_route import draw_mark, get_up
from test_crew_breakfast import at
from test_crew_samovar import aim
from test_crew_wake import morning
from test_recurring import calendar_plan
from test_strand import browser, errors, state, sync_playwright, take, until, visit


def seed(context):
    context.add_init_script("""if (self === top && /^https?:$/.test(location.protocol)) {
        const crew = new URLSearchParams(location.search).get('crew') || location.hash.split('~')[1]
        const prefix = 'kuznechnoe.tuesday.v2.' + (crew ? 'crew.' + crew + '.' : '')
        localStorage[prefix + 'pocket.v1'] ??= JSON.stringify({neural:true, issued:true, weighbill:1})
    }""")


def wagon_plan():
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import { loadHatch as hatch, loadYaw } from './src/loadHatchPlan.js'
        import { datum } from './src/stationPlan.js'
        const c = Math.cos(loadYaw), s = Math.sin(loadYaw)
        const stand = dx => ({ x: hatch.x + c * dx + 1.4 * s, y: datum + 1.77, z: hatch.z - s * dx + 1.4 * c })
        console.log(JSON.stringify({ hatch, host: stand(-.6), guest: stand(.6) }))
    """], text=True))


def scratch(host, guest=None):
    wagon = wagon_plan()
    if guest:
        morning([host, guest], 1)
        aim(guest, wagon['guest'], wagon['hatch'])
        until(guest, 's.loadHatch.near && !s.loadHatch.open')
    else:
        get_up(host)
    aim(host, wagon['host'], wagon['hatch'])
    until(host, 's.loadHatch.near && !s.loadHatch.open')
    take(guest or host, 'open sample hatch')
    until(host, 's.loadHatch.open')
    take(host, 'examine granite')
    host.click('[data-layer="2"]')
    if not state(host)['phone'].get('neural'):
        assert 'Unaddressed envelope' in host.get_attribute('[data-rock] svg', 'aria-label')
    host.locator('[data-pencil]').scroll_into_view_if_needed()
    line = draw_mark(host)
    host.click('[data-load-send]')
    host.wait_for_selector('dialog[open]', state='hidden')
    until(host, 's.loadHatch.pending && !s.loadHatch.printed && !s.loadHatch.ready')
    if guest:
        assert not state(guest)['loadHatch']['pending']
    print('Marked one sample in the open wagon.', flush=True)
    return line


def next_morning(host, guest=None):
    host.click('#settings')
    host.click('#putBack')
    if guest:
        guest.wait_for_selector('#dawnNote[data-state=open]:not([hidden])')
        guest.keyboard.press('y')
        morning([host, guest], 2)
        assert not state(guest)['loadHatch']['printed']
    else:
        until(host, 's.watch.day===2 && s.seated && s.lying')
        get_up(host)
    until(host, 's.loadHatch.printed && !s.loadHatch.pending && !s.loadHatch.ready')


def ride(p, line):
    plan = calendar_plan()
    at(p, plan['approach'][1], plan['target'])
    take(p, 'tear off the page')
    until(p, "s.phone.held==='calendarLeaf' && s.loadHatch.ready")
    p.keyboard.press('r')
    sheet = p.locator('.looseSheet > svg')
    assert sheet.locator('.paperPencil path').get_attribute('d') == line
    p.keyboard.press('f')
    p.wait_for_selector('[data-paper-side=back]')
    assert 'Bench 7' in sheet.text_content()
    assert sheet.locator('.paperPencil path').get_attribute('d') == line
    p.wait_for_selector('[data-paper-action]')
    p.keyboard.press('e')
    until(p, 's.loadHatch.used && !s.loadHatch.ready && Math.hypot(s.x-573,s.z+1483)<2.15')
    print('Matched both sides of the page and punched the ticket at the quarry scales.', flush=True)


def exercise(pw, friends):
    b, town = browser(pw)
    pages = []
    try:
        guest = None
        if friends:
            host = visit(town, menu=True)
            seed(town)
            with host.expect_navigation(timeout=120000):
                host.click('#menuTogether')
            host.wait_for_selector('#loading', state='detached', timeout=120000)
            host.wait_for_selector('#inviteLink')
            code = host.input_value('#inviteLink').split('#')[1]
            host.click('#readyWalk')
            guest = visit(b.new_context(), '?game=tuesday&lang=en#' + code)
            pages.extend([host, guest])
            guest.click('#joinWalk')
            until(guest, 't.waiting===2 && (t.ready & 1)')
            guest.click('#readyWalk')
        else:
            seed(town)
            host = visit(town, '?game=tuesday&lang=en')
            pages.append(host)
        line = scratch(host, guest)
        next_morning(host, guest)
        ride(host, line)
        if guest:
            s = state(guest)
            assert s['apartment']['room'] == 'computer'
            assert not s['loadHatch']['printed'] and not s['loadHatch']['used']
            print('The hatch opened for both passengers. Only the author rode.', flush=True)
        assert not errors, errors
    except Exception:
        for p in pages:
            s = state(p)
            print(s['x'], s['z'], s['watch']['time'], s.get('loadHatch'), s['phone']['held'],
                  p.locator('#shopDoor').text_content(), errors, flush=True)
        raise
    finally:
        b.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        exercise(pw, '--friends' in sys.argv)
