"""Use the tools with the chip installed. Optional --friends checks a second player."""
import math
import sys
pair = '--friends' in sys.argv
exec(open('tools/test_games.py', encoding='utf8').read().split('with sync_playwright() as pw:')[0])


def go(p, x, z, tx, tz, pitch):
    yaw = math.degrees(math.atan2(tx-x, z-tz)) % 360
    p.evaluate("h=>{location.hash=h}", f'walk={61.123-z/111430:.8f},{29.86+x/53890:.8f},{yaw:.2f},{pitch:.2f},65')
    until(p, f'Math.hypot(s.x-({x}),s.z-({z}))<.6 && !s.seated')


def take(p, item):
    p.wait_for_function("n=>{let b=document.querySelector('#shopDoor');return !b.hidden && b.textContent.toLowerCase().includes(n)}", arg=item)
    p.keyboard.press('e')


def stow_paper(p):
    phone = state(p)['phone']
    paper = phone['held']
    folder = 'fax' if paper == 'fax' else 'papers'
    if folder in phone['shortcuts']:
        p.keyboard.press('1234567890'[phone['shortcuts'].index(folder)])
    else:
        p.keyboard.press('i')
        p.click(f'.slot[data-item={folder}]', button='right')
        p.click(f'[data-hold={paper}]')
    until(p, '!s.phone.held')


def reel_plate(p):
    p.keyboard.press('r')
    tool = p.locator('[data-inspection][data-item=nitka]')
    tool.wait_for()
    assert 'wire-stamp' not in state(p)['phone'].get('learned', [])
    assert not p.locator('[data-trace]:visible').count()
    for _ in range(12):
        p.keyboard.press('ArrowRight')
    tool.locator('[data-fact=wire-stamp]').wait_for()
    assert 'opposite banks' in tool.inner_text()
    assert not p.locator('[data-trace]:visible').count()
    p.keyboard.press('r')
    tool.wait_for(state='detached')
    until(p, "s.phone.learned?.includes('wire-stamp') && s.phone.held==='nitka'")


def tools(p, guest=None, *, pockets=False):
    other = guest or p
    go(p, 435, -108.5, 435.5, -110, 20)
    take(p, 'rocket')
    until(p, "s.phone.held==='nitka'")
    if pockets:
        reel_plate(p)
        p.keyboard.press('7')
        until(p, "s.phone.held==='alenka'")
    go(p, 438, -99, 437, -100.6, 6)
    until(p, "s.strand.target==='wire'")
    p.keyboard.press('e')
    until(other, 's.strand.power')
    if pockets:
        until(p, "s.phone.held==='alenka'")
        p.keyboard.press('q')
        until(p, "s.phone.held==='nitka'")
    print('Power on', flush=True)
    go(other, 937.7, -159.9, 937.7, -161.4, 24)
    take(other, 'hook')
    until(other, "s.phone.held==='kryuk'")
    if pockets:
        other.keyboard.press('7')
        until(other, "s.phone.held==='alenka'")
    go(other, 418, -97, 421.15, -92.54, -13)
    until(other, "s.strand.target==='latch'")
    other.keyboard.press('e')
    until(p, 's.strand.opened')
    if pockets:
        until(other, "s.phone.held==='alenka'")
        assert 'hook-latch' in state(other)['phone']['learned']
        assert 'hook' not in state(other)['phone']['learned']
    print('Latch open', flush=True)
    go(other, 438, -99, 423, -97.4, -13)
    until(other, "s.strand.target==='anchor'")
    other.keyboard.press('e')
    until(other, "Math.hypot(s.x-423,s.z+98.6)<.2 && !s.strand.reeling")
    if pockets:
        until(other, "s.phone.held==='alenka'")
        assert 'hook' in state(other)['phone']['learned']
    print('Reeled up', flush=True)
    go(p, 423, -90.4, 423, -88.6, 18)
    until(p, "s.strand.target==='fold'")
    p.keyboard.press('e')
    until(other, 's.strand.on')
    assert not errors, errors
    print('Chamber on', flush=True)


def test(pw):
    b, c = browser(pw)
    c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
        neural:true, food:{alenka:2}, slots:{alenka:'7'}})""")
    p = visit(c, '?game=tuesday&lang=en')
    guest = None
    try:
        p.wait_for_function("document.querySelector('#eyelids').style.getPropertyValue('--shut')==='0'")
        p.keyboard.press('e')
        until(p, '!s.seated')
        if pair:
            b2, c2 = browser(pw)
            c2.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= '{"neural":true}'""")
            p.click('#together')
            p.click('#hostWalk')
            p.wait_for_selector('#inviteLink')
            code = p.input_value('#inviteLink').split('#')[1]
            p.click('#dismiss')
            guest = visit(c2, '?lang=en&game=tuesday#' + code)
            guest.click('#joinWalk')
            guest.wait_for_selector('dialog[open]', state='hidden')
        tools(p, guest, pockets=not pair)
        if not pair:
            p.reload(timeout=120000)
            loaded(p)
            until(p, "s.strand.on && s.strand.opened && s.food.bag.kryuk && s.food.bag.nitka")
            p.click('#settings')
            p.click('#putBack')
            until(p, "!s.strand.on && !s.strand.power && !s.strand.opened && !s.food.bag.kryuk && !s.food.bag.nitka")
            print('Reload and morning passed', flush=True)
    except Exception:
        for w in (p, guest):
            if w:
                s = state(w)
                print(errors, s['x'], s['z'], s.get('strand'), s['phone']['held'], w.locator('#shopDoor').text_content())
        raise
    finally:
        if guest:
            b2.close()
        b.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        test(pw)
    assert not errors, errors
