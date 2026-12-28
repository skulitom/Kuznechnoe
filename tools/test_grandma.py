"""Visit Grandma and Nyusha. Add --friends for a guest visit or --touch for phone subtitles."""
import json
import subprocess
import sys
from playwright.sync_api import TimeoutError, sync_playwright
from test_crew_breakfast import at
from test_strand import browser, errors, go, state, until, visit


def face(p, act='greet'):
    # Grandma follows her own routine during the shopping trip. Approach
    # along a free aisle, and try the next one if she turns the corner.
    for _ in range(6):
        g = state(p)['grandma']
        place = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
            import { grandmaSees, grandmaStops } from './src/grandmaPaths.js'
            const g = JSON.parse(process.argv[1])
            const score = a => Math.abs(Math.hypot(a.x - g.x, a.z - g.z) - 1.28)
            const approaches = Object.values(grandmaStops).filter(a => score(a) < .92 && grandmaSees(a,g))
            console.log(JSON.stringify(approaches.sort((a,b) => score(a) - score(b))[0] ?? null))
        """, json.dumps(g)], text=True))
        if not place:
            p.wait_for_timeout(300)
            continue
        at(p, place, {**g, 'y': g['y'] + 1.31})
        try:
            p.wait_for_function("act=>JSON.parse(render_game_to_text()).grandma.offer===act", arg=act, timeout=1800)
            break
        except TimeoutError:
            continue
    else:
        raise AssertionError((state(p)['grandma'], p.locator('#shopDoor').inner_text()))


def carry(p, item):
    keys = state(p)['phone']['shortcuts']
    p.keyboard.press('1234567890'[keys.index(item)])
    until(p, f"s.phone.held==='{item}'")


def wake(p):
    p.wait_for_function("document.querySelector('#eyelids').style.getPropertyValue('--shut')==='0'")
    if state(p)['seated']:
        assert not state(p)['grandma']['offer']
        p.keyboard.press('e')
        until(p, '!s.seated')
        p.wait_for_timeout(700)


def greet(p, touch=False):
    if touch:
        p.locator('#shopDoor').tap()
    else:
        p.keyboard.press('e')
    # A packed cup or device can immediately take the greeting's place.
    until(p, "s.grandma.visits?.met && s.grandma.offer !== 'greet'")
    assert not p.locator('dialog[open]').count()


def subtitles(p):
    wake(p)
    face(p)
    greet(p, touch=True)
    caption = p.locator('#grandmaCaption')

    def read():
        caption.wait_for()
        # Keep the speaker's face clear and the next action tappable.
        visible, text = caption.evaluate('''el => {
            const r = el.getBoundingClientRect()
            const action = document.getElementById('shopDoor')
            return [r.height > 0 && r.top >= 0 && r.bottom <= innerHeight * .4 &&
                (action.hidden || action.getBoundingClientRect().top >= innerHeight * .55), el.innerText]
        }''')
        assert visible and text
        return text

    reply = read()
    p.locator('#settings').tap()
    p.locator('#menuDialogue').tap()
    history = p.locator('dialog.transcript[open]')
    assert history.locator('p').first.inner_text() in reply
    history.locator('[data-tune=subtitles]').press('End')
    assert p.evaluate("localStorage['kuznechnoe.subtitles']") == '3'
    p.locator('#dismiss').tap()
    assert read() == reply
    p.set_viewport_size({'width': 568, 'height': 320})
    assert read() == reply
    # Sample the line on the same frame as each simulated time step.
    assert caption.evaluate('el => { advanceTime(12200); return el.innerText }') == reply
    assert caption.evaluate('el => { advanceTime(26000); return el.hidden }')
    print('The greeting stays readable through the menu and a rotation.', flush=True)


def exercise(p, host=None):
    wake(p)
    face(p)
    if host:
        # She may have greeted the host moments before the guest arrived.
        since = state(host)['grandma']['time']
        until(host, f's.grandma.time > {since + .35}')
    greet(p)
    for item, act, flag in [('home-tea', 'tea', 'tea'), ('kryuk', 'show', 'pocket')]:
        carry(p, item)
        until(p, f"s.grandma.offer==='{act}'")
        since = state(p)['grandma']['time']
        until(p, f's.grandma.time > {since + .8}')
        p.keyboard.press('e')
        until(p, f's.grandma.visits?.{flag}')
        if host:
            until(host, "s.grandma.act==='" + ('offer' if act == 'tea' else 'point') + "'")
    assert state(p)['condition']['dressings'] == 3
    caption = p.locator('#grandmaCaption')
    assert 'quarry' in caption.inner_text()
    if not host:
        p.keyboard.press('F2')
        history = p.locator('dialog.transcript[open]')
        history.wait_for()
        assert 'quarry' in history.locator('p').first.inner_text()
        assert 'hook' in history.inner_text() and 'Grandma' in history.inner_text()
        history.locator('[data-tune=subtitles]').press('ArrowRight')
        p.keyboard.press('F2')
        history.wait_for(state='detached')
        caption.wait_for()
        assert 'quarry' in caption.inner_text()
        p.keyboard.press('Escape')
        p.click('#pauseDialogue')
        history.wait_for()
        assert history.locator('[data-tune=subtitles]').get_attribute('aria-valuetext') == '150%'
        p.keyboard.press('F2')
        p.click('#menuContinue')
        caption.wait_for()
        assert 'quarry' in caption.inner_text()
    p.keyboard.press('i')
    caption.wait_for(state='hidden')
    p.click('.mirrorStatus summary')
    assert not p.locator('[data-mirror-cloth], [data-kerchief]').count()
    print('Grandma remembers the visit, with no gift or extra menu', flush=True)


def nyusha(p, host=None):
    p.keyboard.press('Escape')
    p.wait_for_selector('dialog[open]', state='hidden')
    caption = p.locator('#grandmaCaption')
    caption.wait_for()
    assert 'quarry' in caption.inner_text()
    # Leave the path from the sofa clear. The room has three separate targets.
    p.evaluate("location.hash='walk=61.12212421,29.88263138,256.22,33.94,65,25'")
    until(p, "s.cat?.name==='Nyusha' && s.cat.canPet")
    p.wait_for_function("""() => {
        const g = JSON.parse(render_game_to_text()).grandma
        return g.stop === 'cat' && Math.hypot(g.x-1218.5484, g.z-97.1339) < .01 && g.walk < .1
    }""", timeout=180000)
    print('Grandma at the bedside', flush=True)
    p.locator('#shopDoor.pet').wait_for()
    p.keyboard.press('e')
    until(p, 's.cat?.petting')
    until(p, "!s.cat.petting && s.grandma.act==='stroke'")
    if host:
        until(host, "s.grandma.act==='stroke'")
    until(p, "s.grandma.stop==='cat' && s.grandma.act==='knit'")
    print('Taking turns with Nyusha', flush=True)


def invite(pw, c):
    b, town = browser(pw)
    try:
        host = visit(town, '?game=tuesday&lang=en')
        wake(host)
        go(host, 435, -108.5, 435, -106.7, 15)
        host.click('#together')
        host.click('#hostWalk')
        host.wait_for_selector('#inviteLink')
        code = host.input_value('#inviteLink').split('#')[1]
        host.click('#dismiss')
        guest = visit(c, '?lang=en&game=tuesday#' + code)
        guest.click('#joinWalk')
        guest.wait_for_selector('dialog[open]', state='hidden')
        for w in (host, guest):
            until(w, "t.status==='connected' && !!t.friend")
        exercise(guest, host)
        assert not state(host)['grandma']['visits']
        assert state(host)['condition']['dressings'] == 2
        print('Independent progress', flush=True)
        nyusha(guest, host)
    finally:
        b.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            if '--touch' in sys.argv:
                c = b.new_context(has_touch=True, is_mobile=True, viewport={'width': 360, 'height': 640})
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                neural:true, food:{'home-tea':4, kryuk:1}})""")
            if '--touch' in sys.argv:
                subtitles(visit(c, '?game=tuesday&lang=en'))
            elif '--friends' in sys.argv:
                invite(pw, c)
            else:
                p = visit(c, '?game=tuesday&lang=en')
                assert state(p)['seated']
                exercise(p)
                nyusha(p)
            assert not errors, errors
        finally:
            b.close()
