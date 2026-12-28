"""Share a timetable and a lamp, pin different pages and use the same pair of lids."""
import json
import subprocess

from test_bin_route import at_printer, examine
from test_crew_breakfast import at
from test_crew_wake import morning
from test_paper_train import no_objectives
from test_recurring import calendar_plan, tear_page
from test_strand import browser, errors, go, state, sync_playwright, take, until, visit


def advance(host, guest, minute, event):
    # Only the host advances time. Give the last second's watch packet time to reach the guest.
    host.evaluate("""target => {
        const { time, duration } = JSON.parse(render_game_to_text()).watch
        const [h, m] = time.split(':').map(Number)
        advanceTime((target - h * 60 - m) * duration * 1000 / (18 * 60))
    }""", minute + 1)
    for p in (host, guest):
        until(p, f"t.status==='connected' && s.routine.{event}")
        assert state(p)['phone']['claim']['stage'] in ('copy', 'pending')
    watches = [state(p)['watch'] for p in (host, guest)]
    times = [int(w['time'][:2]) * 60 + int(w['time'][3:]) for w in watches]
    assert all(w['day'] == 1 and not w['noticed'] for w in watches), watches
    assert min(times) >= minute and abs(times[0] - times[1]) <= 2, watches
    print(event, [w['time'] for w in watches], flush=True)


def marks(host, guest):
    players = [(host, 'pine'), (guest, 'fish')]
    for p, mark in players:
        go(p, 1185.890, 112.987, 1185.412, 114.232, 17.55)
        if p is host:
            take(p, 'take envelope')
            until(p, "s.phone.held==='envelope'")
            take(p, 'mark and send')
            p.wait_for_selector('.claimEnvelope')
            assert not state(p)['phone'].get('claim')
        else:
            examine(p, 'envelope')
            p.click('[data-paper-action]')
        p.click(f'.claimEnvelope [data-mark={mark}]')
        p.locator('.claimDesk [role=status]').filter(has_text='another lid').wait_for()
        p.click('[data-fold]')
        until(p, f"s.phone.claim?.stage==='posted' && s.phone.claim.mark==='{mark}'")
        if p is host:
            assert not state(guest)['phone'].get('claim')
            no_objectives(guest)
    for p, mark in reversed(players):
        go(p, 1188.055, 113.765, 1188.306, 115.343, 15.38)
        examine(p, 'duplicate')
        assert mark.title() in p.locator('.looseSheet > svg').text_content()
        p.keyboard.press('r')
        p.wait_for_selector('[data-inspection]', state='detached')
        until(p, f"s.phone.claim?.stage==='copy' && s.phone.claim.mark==='{mark}'")
        if p is guest:
            assert state(host)['phone']['claim']['stage'] == 'posted'
    print('Both players recovered their own mark from the second lid.', flush=True)


def desk_plan():
    # Aim at the foot of the lamp from the space between the bed and the desk chair.
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import { lamps } from './src/flatLamps.js'
        import { deskPaper } from './src/deskCarbon.js'
        import { spot } from './src/teaPlan.js'
        const [x, y, d] = lamps.desk.key
        console.log(JSON.stringify([spot([4.52, -2.78]), spot([x, d], y), deskPaper]))
    """], text=True))


def claim(p, mark):
    go(p, 1190.0, 113.816, 1189.498, 114.930, 40)
    take(p, 'tune the tv')
    assert p.get_attribute('.claimCarbon', 'aria-label') == mark.title()
    knob = p.locator('[data-tune]')
    knob.click()
    knob.press('ArrowRight')
    if mark == 'fish':
        knob.press('ArrowRight')
    p.wait_for_selector('.claimTube [data-blank-address]')
    p.click('[data-fold]')
    at_printer(p)
    take(p, 'feed the duplicate')
    examine(p, 'fax')
    p.click('[data-paper-action]')
    until(p, "s.apartment.calendar && s.phone.claim?.stage==='pending'")


def desk_lamp(tv, study):
    place, switch, paper = desk_plan()
    at(study, place, switch)
    until(study, "s.apartment.room==='computer' && s.apartment.deskLamp===false")
    assert not state(study)['apartment']['calendar']
    go(tv, 1190.0, 113.816, 1189.498, 114.930, 40)
    take(tv, 'look at the tv screen')
    tv.wait_for_selector('.claimTube.lockedOn')
    lamp = '.claimTube [data-desk-lamp]'
    stamp = tv.inner_text('.claimTube > small')
    assert stamp.endswith('05:59'), stamp
    start = state(tv)['watch']['time']

    def check(pressed):
        until(study, f"s.apartment.room==='computer' && s.apartment.deskLamp==={pressed}")
        tv.wait_for_selector(f'{lamp}[aria-pressed="{pressed}"]')
        # Only the paper in the picture changes time. The broadcast stays put.
        paper = tv.text_content('.claimTube .deskStamp text')
        assert paper == ('06:01' if pressed == 'true' else '05:59'), paper
        assert tv.inner_text('.claimTube > small') == stamp
        for p, stage in [(tv, 'pending'), (study, 'copy')]:
            s = state(p)
            assert s['phone']['claim']['stage'] == stage, s['phone']['claim']
            assert not s['watch']['noticed'] and not s['phone'].get('hasToken'), s['watch']

    check('false')
    tv.click(lamp)
    check('true')
    take(study, 'turn off the light')
    check('false')
    # The guest has no paper of their own yet. Their beam can still
    # reach the host's copy without operating the switch in the picture.
    at(study, place, paper)
    study.keyboard.press('f')
    until(study, 's.flashlight && !s.apartment.deskLamp')
    tv.wait_for_selector('.claimTube .deskStamp.posted')
    assert tv.text_content('.claimTube .deskStamp text') == '06:01'
    assert tv.get_attribute(lamp, 'aria-pressed') == 'false'
    assert tv.inner_text('.claimTube > small') == stamp
    study.keyboard.press('f')
    tv.wait_for_selector('.claimTube .deskStamp.posted', state='detached')
    check('false')
    until(tv, f"s.watch.time!=='{start}'")
    assert tv.inner_text('.claimTube > small') == stamp
    tv.click('[data-fold]')
    print('The lamp responded in both directions. The TV stayed at 05:59 as the watch advanced.', flush=True)


def exercise(host, guest):
    plan = calendar_plan()
    morning([host, guest], 1)
    marks(host, guest)
    claim(host, 'pine')
    tear_page(host, plan, 1)
    assert state(host)['routine']['pinnedTrains'] == 1
    assert not state(guest)['routine']['torn']
    advance(host, guest, 7 * 60 + 15, 'departed')
    desk_lamp(host, guest)
    claim(guest, 'fish')
    tear_page(guest, plan, 1)
    for p, mask in [(host, 1), (guest, 0)]:
        r = state(p)['routine']
        assert r['pages'] == 1 and r['pinnedTrains'] == mask and not r['collection'], r
    advance(host, guest, 8 * 60 + 30, 'collection')
    host.click('#settings')
    host.click('#putBack')
    guest.wait_for_selector('#dawnNote[data-state=open]:not([hidden])')
    guest.keyboard.press('y')
    morning([host, guest], 2)
    for p, mask, mark in [(host, 1, 'pine'), (guest, 0, 'fish')]:
        s = state(p)
        r = s['routine']
        assert r['pages'] == 1 and r['pinnedTrains'] == mask and not r['torn'], r
        assert not r['departed'] and not r['collection'] and not s['watch']['noticed'], r
        assert s['phone']['claim']['mark'] == mark, s['phone']['claim']
    tear_page(guest, plan, 2)
    assert state(guest)['routine']['pinnedTrains'] == 2
    assert not state(host)['watch']['noticed']
    assert not errors, errors
    print('Shared dawn preserved both experiments. Only the second reader recognised the date.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, town = browser(pw)
        try:
            host = visit(town, menu=True)
            with host.expect_navigation(timeout=120000):
                host.click('#menuTogether')
            host.wait_for_selector('#loading', state='detached', timeout=120000)
            host.wait_for_selector('#inviteLink')
            code = host.input_value('#inviteLink').split('#')[1]
            host.click('#readyWalk')
            guest = visit(b.new_context(), '?game=tuesday&lang=en#' + code)
            guest.click('#joinWalk')
            until(guest, 't.waiting===2 && (t.ready & 1)')
            guest.click('#readyWalk')
            exercise(host, guest)
        finally:
            b.close()
