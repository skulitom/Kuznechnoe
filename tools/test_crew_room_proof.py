"""Print two mornings. With --friends each traveller can file a different answer."""
import json
import subprocess
import sys

from story_crew import saved, story_crew
from test_breakfast import finish
from test_crew_breakfast import at, table_plan
from test_crew_press_siding import use
from test_crew_samovar import aim
from test_crew_wake import morning
from test_strand import state, sync_playwright, take, until
from test_thread_line import sleep

line = [234, 15181, 7151, -1, 7311, 7121]
other = [15031, 5011, 1211, -1, 8091]
start = dict(neural=True, issued=True, weighbill=3, learned=['direct-line'], loadInk=line)


def plan():
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import { pressLandings } from './src/pressSidingPlan.js'
        import { controls } from './src/roomProof.js'
        import { replyPoint } from './src/roomReply.js'
        import { spot } from './src/teaPlan.js'
        console.log(JSON.stringify({ controls, stops:pressLandings(1).map(p=>({...p,y:p.y+1.77})),
            home:[spot([4.42,-2.26]),spot([5.37,-2.5])],reply:replyPoint({}) }))
    """], text=True))


def turn(p, site, slot, tuck, torch=None, signature=None, sugar=None):
    def look(key):
        aim(p, site['stops'][slot], site['controls'][key])

    def press(key, act):
        look(key)
        use(p, act)

    press('lever', 'print')
    until(p, 's.pressSiding.proof?.stamps===0')
    p.wait_for_selector('#questTracker', state='hidden')
    if torch:
        aim(torch, site['stops'][1], site['controls']['lamp'])
        torch.keyboard.press('f')
        until(p, 's.pressSiding.proof?.beam>0')
        torch.wait_for_selector('#questTracker', state='hidden')
    else:
        press('lamp', 'light')
    press('wheel', 'wind')
    until(p, 's.pressSiding.proof?.stamps===2')
    if torch:
        torch.keyboard.press('f')
        until(p, 's.pressSiding.proof?.beam===0')
    else:
        press('lamp', 'dark')
    press('slip', 'fold')
    press('wheel', 'wind')
    until(p, 's.pressSiding.proof?.rise===1')
    assert {'proof-clock', 'proof-light', 'proof-fold'} <= set(saved(p)['learned'])
    assert not saved(p).get('roomOrder')
    if tuck:
        press('out', 'tuck')
        until(p, 's.pressSiding.proof?.slide===0')
    place = 'in' if tuck else 'out'
    press('lever', 'send-' + place)
    until(p, 's.pressSiding.proof?.seal===1')
    assert not p.locator('#questTracker').is_visible()
    expected = signature or (other if slot else line)
    order = dict(place=place, line=expected, seen=False)
    if sugar is not None and not tuck:
        order['sugar'] = sugar
    assert saved(p)['roomOrder'] == order
    print('Filed', place, 'in slot', slot, flush=True)


def come_home(p, site, slot, *, revisit=False):
    aim(p, site['stops'][slot], site['controls']['bed'])
    use(p, 'home')
    until(p, "s.apartment?.room==='computer' && !s.seated && !s.pressSiding.proof")
    if revisit:
        p.wait_for_selector('#questTracker', state='hidden')
    else:
        p.locator('#questList').filter(has_text='Check the chair in the morning').wait_for(state='attached')
        assert p.locator('#questList li').count() == 1


def read(p, site, slot, tuck, signature, words='Tea?', address=None):
    at(p, site['home'][slot], site['reply'])
    p.locator('#questList').filter(has_text='Compare the chair').wait_for(state='attached')
    assert p.locator('#questList li').count() == 1
    take(p, 'read the slip on the chair')
    p.wait_for_selector('dialog.roomCard[open] [data-turn-reply]')
    button = p.locator('[data-turn-reply]')
    assert '05:58' in button.text_content() and '4 Novostroyek' in button.text_content()
    mark = button.locator('.carbonLabel path').get_attribute('d')
    assert mark.startswith(f'M{signature[0] % 256} {signature[0] >> 8}h.01')
    assert not p.locator('[data-fold-reply]').is_visible()
    assert not saved(p)['roomPrint']['seen']
    if slot:
        button.click()
    else:
        p.keyboard.press('f')
    p.wait_for_selector('[data-fold-reply]')
    assert ('Go back to sleep.' if tuck else words) in button.text_content()
    assert button.locator('.returnSignature .carbonLabel path').get_attribute('d') == (address or mark)
    assert button.locator('.returnSignature circle').count() == int(bool(address))
    if address:
        assert address != mark
    assert saved(p)['roomPrint']['seen'] and saved(p)['roomPrint']['line'] == signature
    assert ('quiet-room' if tuck else 'spare-place') in saved(p)['learned']
    p.keyboard.press('r')
    p.wait_for_selector('dialog.roomCard[open]', state='detached')
    p.wait_for_selector('#questTracker', state='hidden')
    take(p, 'read the slip on the chair')
    p.click('[data-fold-reply]')
    dest = site['stops'][slot]
    until(p, f"Math.hypot(s.x-{dest['x']},s.z-{dest['z']})<.1 && !s.seated")
    p.wait_for_selector('#questTracker', state='hidden')
    use(p, 'print')
    until(p, 's.pressSiding.proof?.stamps===0')
    come_home(p, site, slot, revisit=True)
    until(p, "s.pressSiding.print && document.querySelector('#shopDoor').textContent.includes('slip on the chair')")
    assert not saved(p).get('roomOrder')
    print('Read a signed reply, folded to the press and took a step back to the chair.', slot, flush=True)


def play(pages):
    site = plan()
    host = pages[0]
    guest = pages[1] if len(pages) > 1 else None
    if guest:
        # Only the guest drinks. The host can lend a beam without gaining a
        # memory of how the other walker takes their tea.
        place = table_plan()[state(guest)['together']['slot']]
        at(guest, place['approach'], place['cup'])
        take(guest, 'take your tea')
        finish(guest, 'home-tea', 4)
        until(guest, 's.phone.lastTea===0')
        assert 'lastTea' not in saved(host)
    turn(host, site, 0, True, guest)
    if guest:
        assert not saved(guest).get('roomOrder')
        assert {'proof-clock', 'proof-light', 'proof-fold'}.isdisjoint(saved(guest)['learned'])
        turn(guest, site, 1, False, sugar=0)
        assert state(host)['pressSiding']['proof']['sealed']
        host.click('#settings')
        host.click('#putBack')
        guest.wait_for_selector('#dawnNote[data-state=open]:not([hidden])')
        guest.keyboard.press('y')
        morning(pages, 2)
    else:
        sleep(host, 2)
    for i, p in enumerate(pages):
        assert not saved(p).get('roomOrder')
        expected = dict(place='out', line=other, seen=False, sugar=0) if i else dict(place='in', line=line, seen=False)
        assert saved(p)['roomPrint'] == expected
        assert saved(p).get('lastTea') == (0 if i else None)
    print('The originals survived the night in their own handwriting.', flush=True)
    read(host, site, 0, True, line)
    if guest:
        assert not saved(guest)['roomPrint']['seen']
        assert 'quiet-room' not in saved(guest)['learned']
        read(guest, site, 1, False, other, 'Still no sugar?')
        assert 'spare-place' not in saved(host)['learned']


if __name__ == '__main__':
    with sync_playwright() as pw:
        with story_crew(pw, start, dict(start, loadInk=other) if '--friends' in sys.argv else None) as crew:
            play(crew)
