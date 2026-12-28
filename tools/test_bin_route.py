"""Activate bins at the old TV, recycle empties and collect an overnight delivery at a different bin."""
import sys
from playwright.sync_api import sync_playwright
from test_strand import browser, errors, go, state, stow_paper, take, until, visit


def seed_route(c):
    c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
        food:{alenka:2, buratino:3, 'rest-alenka':3, 'rest-buratino':2}, pack:true, noticedRepeat:true})""")


def get_up(p):
    p.wait_for_function("()=>document.querySelector('#eyelids').style.getPropertyValue('--shut')==='0'")
    p.keyboard.press('e')
    until(p, '!s.seated')


def at_desk(p):
    p.evaluate("location.hash='walk=61.12215401,29.88247935,309.27,30.67,65,25'")
    until(p, "s.stairStep===24 || Math.hypot(s.x-1211.4, s.z-94.27)<2")


def draw_mark(p):
    strip = p.locator('[data-pencil]')
    r = strip.bounding_box()
    star = [(.3, .18), (.36, .47), (.52, .43), (.4, .59), (.45, .85), (.29, .68), (.16, .8), (.2, .56), (.1, .38), (.24, .42), (.3, .18)]
    for i, (x, y) in enumerate(star):
        p.mouse.move(r['x'] + r['width'] * x, r['y'] + r['height'] * y)
        if i == 0:
            p.mouse.down()
    p.mouse.up()
    line = strip.locator('path').get_attribute('d')
    assert line.count('L') >= 8
    p.click('[data-pencil]', position={'x': 8, 'y': 10})
    p.click('[data-undo-pencil]')
    assert strip.locator('path').get_attribute('d') == line
    return line


def examine(p, paper):
    take(p, 'take ' + paper)
    until(p, f"s.phone.held==='{paper}'")
    assert not p.locator('#dialog[open]').count()
    p.keyboard.press('r')
    p.wait_for_selector('.looseSheet > svg')


def lay_reply(p):
    examine(p, 'reply')
    assert '06:01' in p.locator('.looseSheet > svg').text_content()
    p.click('[data-paper-action]')


def at_printer(p):
    p.evaluate("location.hash='walk=61.12214859,29.88247087,291.80,32.83,65,25'")
    until(p, "s.apartment?.room==='computer' && Math.abs(s.pitchDown - 32.83)<1")


def silent_printer(p):
    at_desk(p)
    assert p.locator('#shopDoor').filter(has_text='mine token').is_hidden()
    at_printer(p)
    p.evaluate('async () => {for(let i=0;i<4;i++) await new Promise(requestAnimationFrame)}')
    assert p.locator('#shopDoor').filter(has_text='fax').is_hidden()
    assert p.locator('#shopDoor').filter(has_text='duplicate').is_hidden()
    assert p.locator('#questTracker').is_hidden()
    assert not state(p)['phone'].get('claim')


def tune_tv(p, after_fax=None, draw=False, before_feed=None, pin=False, porch=False, pockets=False):
    silent_printer(p)
    if porch:
        go(p, 1207.183, 86.869, 1206.342, 87.437, 44)
    else:
        go(p, 1185.890, 112.987, 1185.412, 114.232, 17.55)
    if pockets:
        from test_context_home import choose
        take(p, 'take envelope')
        until(p, "s.phone.held==='envelope'")
        stow_paper(p)
        choose(p).locator('[data-intent=inspect]').click()
        p.wait_for_selector('.looseSheet > svg')
        p.keyboard.press('r')
        p.wait_for_selector('[data-inspection]', state='detached')
        assert not state(p)['phone']['held']
        take(p, 'mark and send')
        p.wait_for_selector('.claimEnvelope')
        assert not state(p)['phone'].get('claim')
    else:
        examine(p, 'envelope')
        p.click('[data-paper-action]')
    line = draw_mark(p) if draw else None
    p.click('.claimEnvelope [data-mark=pine]')
    p.locator('.claimDesk [role=status]').filter(has_text='another lid').wait_for()
    if porch:
        # The nearest bin is up the road. Head the other way, towards the TV.
        assert state(p)['answeringLid']['key'] == '119204,6425'
    p.click('[data-fold]')
    if porch:
        until(p, '!s.answeringLid')
        go(p, 1190.55, 109.88, 1188.306, 115.343, 10)
        until(p, "s.answeringLid?.key==='118831,11534' && !s.answeringLid.mail")
    go(p, 1188.055, 113.765, 1188.306, 115.343, 15.38)
    examine(p, 'duplicate')
    assert not state(p).get('answeringLid')
    assert 'Pine' in p.locator('.looseSheet > svg').text_content()
    if draw:
        assert p.get_attribute('.looseSheet .carbonLabel path', 'd') == line
    else:
        assert not p.locator('.looseSheet .carbonLabel').count()
    p.click('[data-paper-flip]')
    p.locator('.looseSheet > svg').filter(has_text='СОЛНЫШКО').wait_for()
    p.keyboard.press('r')
    p.wait_for_selector('[data-inspection]', state='detached')
    go(p, 1190.0, 113.816, 1189.498, 114.930, 40)
    take(p, 'tune the tv')
    assert p.locator('.claimCarbon').get_attribute('aria-label') == 'Pine'
    knob = p.locator('[data-tune]')
    lamp = p.locator('.claimTube [data-desk-lamp]')
    stamp = p.locator('.claimTube .deskStamp text')
    knob.click()
    assert knob.is_enabled() and 'Moon' in knob.get_attribute('aria-label')
    assert not lamp.count()
    assert state(p)['phone']['claim']['stage'] == 'copy'
    knob.press('ArrowRight')
    p.wait_for_selector('.claimTube.lockedOn [data-blank-address]')
    assert knob.is_disabled() and 'Pine' in knob.get_attribute('aria-label')
    assert 'Return address' in p.inner_text('.claimTube > small')
    assert not lamp.count() and not stamp.count()
    p.click('[data-fold]')
    until(p, "s.phone.claim?.stage==='tuned'")
    p.locator('#questList li').filter(has_text='Try the duplicate in a printer').wait_for()
    at_printer(p)
    if before_feed:
        before_feed(p)
    take(p, 'feed the duplicate')
    examine(p, 'fax')
    sheet = p.locator('.looseSheet > svg')
    assert '05:59' in sheet.text_content() and '06:01' in sheet.text_content()
    assert '4 Novostroyek' in sheet.locator('[data-address]').text_content()
    assert sheet.locator('[data-tear-off]').count()
    assert sheet.locator('[data-roller]').count() == 1
    if draw:
        assert sheet.locator('.carbonLabel path').get_attribute('d') == line
    if pin:
        p.click('[data-paper-action]')
    else:
        p.keyboard.press('r')
    p.wait_for_selector('[data-inspection]', state='detached')
    stow_paper(p)
    if after_fax:
        after_fax(p)
    go(p, 1190.0, 113.816, 1189.498, 114.930, 40)
    take(p, 'look at the tv screen')
    p.wait_for_selector('.claimTube.lockedOn .claimFlash', state='attached')
    assert not p.locator('[data-blank-address]').count()
    broadcast = p.inner_text('.claimTube > small')
    assert '05:59' in broadcast
    assert stamp.text_content() == '05:59' and lamp.get_attribute('aria-pressed') == 'false'
    lamp.click()
    until(p, "s.apartment.deskLamp")
    assert stamp.text_content() == '06:01' and p.inner_text('.claimTube > small') == broadcast
    assert lamp.get_attribute('aria-pressed') == 'true'
    p.click('[data-fold]')
    until(p, "s.phone.claim?.stage===(s.watch.noticed?'return':'pending')")
    if draw:
        take(p, 'look at the tv screen')
        assert p.locator('.claimTube.lockedOn').is_visible()
        assert p.locator('[data-tune]').is_disabled()
        assert p.get_attribute('.claimCarbon .carbonLabel path', 'd') == line
        assert stamp.text_content() == '06:01'
        lamp.press('Enter')
        until(p, "!s.apartment.deskLamp")
        assert stamp.text_content() == '05:59' and p.inner_text('.claimTube > small') == broadcast
        p.click('[data-fold]')
    return line


def take_token(p):
    at_desk(p)
    take(p, 'take the mine token')
    until(p, 's.phone.hasToken')
    assert not p.locator('dialog[open]').count()


def turn_token(p):
    p.locator('.slot[data-item=token]').hover()
    p.keyboard.press('r')
    p.wait_for_selector('[data-inspection][data-item=token]')
    assert not p.locator('[data-open-seal]').count()
    if not state(p)['phone'].get('tokenOpen'):
        assert not p.locator('[data-install-chip]').count()
        for _ in range(12):
            p.keyboard.press('ArrowRight')
        assert not p.locator('[data-open-seal]').count()
        p.keyboard.press('e')
        assert not state(p)['phone'].get('tokenOpen')
        catch = p.locator('.tagCatch').bounding_box()
        assert catch and catch['width'] > 8
        p.mouse.click(catch['x'] + catch['width'] / 2, catch['y'] + catch['height'] / 2)
    p.wait_for_selector('[data-install-chip]')


def install_chip(p):
    assert p.locator('#compass[hidden]').count() == 1
    p.keyboard.press('i')
    turn_token(p)
    p.click('[data-install-chip]')
    until(p, 's.phone.neural')
    p.wait_for_selector('.tagProfile', state='detached')
    p.click('[data-close-inspection]')
    p.wait_for_selector('[data-wear=ear] [data-equipped=token]')
    assert not p.locator('.slot[data-item=token]').count()
    p.click('#dismiss')
    p.wait_for_selector('#compass:not([hidden])', state='attached')


def open_bin(p):
    go(p, 1185.890, 112.987, 1185.412, 114.232, 17.55)
    take(p, 'collection')
    p.wait_for_selector('.collectionPanel')


def recycle(p):
    open_bin(p)
    assert state(p)['phone']['roubles'] == 0
    assert '+2,525 ₽' in p.inner_text('[data-tidy]')
    p.click('[data-tidy]')
    until(p, 's.phone.roubles===2525')
    food = state(p)['phone']['food']
    assert food['alenka'] == 2 and food['buratino'] == 3
    assert not any(item.startswith('rest-') for item in food)
    p.keyboard.press('i')
    assert p.inner_text('.packMeter .roubles').strip() == '2,525 ₽'
    p.click('#dismiss')


def send_stack(p, item):
    open_bin(p)
    count = state(p)['phone']['food'][item]
    p.click(f'[data-send-stack={item}]')
    p.wait_for_selector('dialog[open]', state='hidden')
    until(p, f"s.phone.parcel?.id==='{item}' && !s.phone.food?.['{item}']")
    shipped = state(p)
    assert shipped['phone']['parcel']['count'] == count
    assert shipped['phone']['parcels'] == [shipped['phone']['parcel']]
    assert shipped['watch']['kept'] == [item]


def collect_stack(p):
    # Approach the other opening from the left to clear the cardboard box.
    go(p, 1188.055, 113.765, 1188.306, 115.343, 15.38)
    take(p, 'collection')
    delivery = state(p)['phone']['parcel']
    assert delivery['ready']
    p.click(f"[data-reclaim={delivery['id']}]")
    until(p, "!s.phone.parcel && !s.phone.parcels?.length && !s.watch.kept.length")
    assert state(p)['phone']['food'][delivery['id']] == delivery['count']


def read_earnings(p, line=None):
    p.evaluate("location.hash='walk=61.12214859,29.88247087,291.80,32.83,65,25'")
    take(p, 'take earnings fax')
    until(p, "s.phone.held==='earnings'")
    for _ in range(2):
        p.keyboard.press('r')
        report = p.locator('.looseSheet > svg').text_content()
        for name, count, amount in [('Alyonka chocolate', 3, 15), ('Buratino lemonade', 2, 10)]:
            assert f'{name}{count} × 5 ₽{amount} ₽' in report
        assert '2,500 ₽' in report and '2,525 ₽' in report
        p.keyboard.press('r')
        p.wait_for_selector('[data-inspection]', state='detached')
        assert state(p)['phone']['roubles'] == 2525
    if line:
        take(p, 'take collection notice')
        until(p, "s.phone.held==='mail'")
        p.keyboard.press('r')
        assert p.get_attribute('.looseSheet .paperPencil path', 'd') == line
        arrival = p.locator('[data-arrived=alenka]').text_content()
        assert 'Alyonka chocolate' in arrival and '°' in arrival
        p.keyboard.press('r')
        p.wait_for_selector('[data-inspection]', state='detached')


def exercise(p):
    get_up(p)
    assert state(p)['timeOfDay'] == 'morning'
    assert state(p)['watch']['noticed']
    line = tune_tv(p, draw=True)
    if '--mouse' in sys.argv:
        # The browser helper emulates a desktop walk with the cursor captured.
        p.mouse.click(560, 347)
        p.wait_for_function('!!document.pointerLockElement')
        take(p, 'look at the tv screen')
        p.wait_for_function('!document.pointerLockElement')
        p.click('[data-desk-lamp]')
        until(p, 's.apartment.deskLamp')
        p.click('[data-fold]')
        p.wait_for_function('!!document.pointerLockElement')
        assert not errors, errors
        print('The TV freed the cursor and returned it to the walk.')
        return
    p.evaluate("location.hash='walk=61.12214859,29.88247087,291.80,32.83,65,25'")
    lay_reply(p)
    p.click('[data-lift-slip]')
    assert p.get_attribute('.returnUnder .carbonLabel path', 'd') == line
    p.click('[data-fold]')
    take_token(p)
    install_chip(p)
    go(p, 1190.3, 113.4, 1189.944, 114.790, 46)
    take(p, 'device')
    until(p, 's.mapper.mine')
    go(p, 1190.0, 113.816, 1189.498, 114.930, 40)
    take(p, 'activate bins')
    until(p, 's.phone.issued')

    p.locator('#questList li').filter(has_text='Check the lids that answered').wait_for()
    recycle(p)
    p.locator('#questList li').filter(has_text='Send a test parcel').wait_for()
    send_stack(p, 'alenka')
    p.locator('#questList li').filter(has_text='Check the morning post').wait_for()
    p.keyboard.press('i')
    p.click('[data-today]')
    assert 'Recall · №' in p.inner_text('.collectionNote')
    p.click('#dismiss')
    assert state(p)['phone']['food']['buratino'] == 3
    p.click('#settings')
    p.click('#putBack')
    until(p, 's.watch.day===2 && s.seated')
    morning = state(p)['phone']
    assert morning['parcel']['ready'] and not morning.get('food', {}).get('alenka'), morning
    assert morning['roubles'] == 2525
    get_up(p)
    p.locator('#questList li').filter(has_text='Collect your parcel').wait_for()
    p.keyboard.press('i')
    p.click('[data-today]')
    assert 'Collect · №' in p.inner_text('.collectionNote')
    p.click('#dismiss')
    read_earnings(p, line)
    collect_stack(p)
    after = state(p)['phone']
    assert after['neural'] and after['pack'] and not after['food'].get('buratino'), after
    assert after['roubles'] == 2525
    assert not errors, errors
    print('Activated bins, recycled five empties and recovered two portions of chocolate from another bin after sleeping.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            seed_route(c)
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
