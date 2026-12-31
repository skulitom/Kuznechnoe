"""The two games in a real browser: the switch in the menu, a morning in bed, saves of their own, old links,
and a friend who comes into the game of whoever invites. Build the game first, or give its address.
Choose a single case with --title, --alone, --links or --friends."""
from pathlib import Path
from urllib.parse import urlsplit
import json
import sys
from playwright.sync_api import sync_playwright
from game_start import loaded
from pointer import ignore_real_mouse

base = next((arg for arg in sys.argv[1:] if not arg.startswith('--')), 'https://example.test/Kuznechnoe/')
out = Path('.cache/games')
out.mkdir(exist_ok=True, parents=True)
errors = []


def visit(context, rest='?lang=en', *, menu=False):
    p = context.new_page()
    p.set_default_timeout(60000)
    ignore_real_mouse(p)
    p.on('pageerror', lambda exc: errors.append((exc.stack or str(exc))[:500]))
    if base.startswith('https://example.test/'):
        def built(req):
            file = (Path('dist') / urlsplit(req.request.url).path.removeprefix('/Kuznechnoe/')).resolve()
            file = file / 'index.html' if file == Path('dist').resolve() else file
            assert file.is_relative_to(Path('dist').resolve())
            req.fulfill(path=file)
        p.route('https://example.test/Kuznechnoe/**', built)
    p.goto(base + rest, timeout=120000)
    if menu:
        p.wait_for_selector('#mainMenu', timeout=120000)
    else:
        loaded(p)
    return p


def state(p):
    return json.loads(p.evaluate('render_game_to_text()'))


def until(p, condition):
    p.wait_for_function('()=>{const s=JSON.parse(render_game_to_text()),t=s.together;return ' + condition + '}')


def shot(p, name):
    p.screenshot(path=out / (name + '.jpg'), quality=90)


def game(p):
    """What the menu says, which stays open after that."""
    if p.locator('#settingsMenu').is_hidden():
        p.click('#settings')
    return p.locator('[data-game][aria-pressed=true]').get_attribute('data-game')


def switch(p, to):
    game(p)
    with p.expect_navigation(timeout=120000):
        p.click(f'[data-game={to}]')
    loaded(p)


def reopen_walk(p, *labels):
    """Close the tab, then use the site's plain address in the same browser."""
    context, before = p.context, state(p)
    with p.expect_event('close'):
        p.close(run_before_unload=True)
    p = visit(context, '', menu=True)
    loaded(p, resume=('Продолжить игру', 'В одиночку', *labels))
    after = state(p)
    assert before['mode'] == after['mode'] == 'walk'
    for key in ('x', 'z', 'heading', 'verticalFov'):
        assert abs(before[key] - after[key]) < .02, (key, before[key], after[key])
    return p


def browser(pw):
    b = pw.chromium.launch(channel='chrome', headless=True, args=['--mute-audio', '--disable-background-timer-throttling'])
    c = b.new_context(viewport={'width': 1120, 'height': 695})
    c.add_init_script("""localStorage['kuznechnoe.pocket.v1'] ??= '{"food":{"alenka":4}}'""")
    return b, c


def title(pw):
    """Start a second save, then load the original walk from the menu."""
    b, c = browser(pw)
    try:
        c.add_init_script("""{
            const old = 'kuznechnoe.tuesday.'
            localStorage[old+'watch.v1'] = '9 1100'
            localStorage[old+'crew.a001b002c003.pocket.v1'] = '{"pack":true}'
            sessionStorage[old+'place'] = '{}'
            localStorage[old+'computer.v1'] = 'notes'
        }""")
        p = visit(c, menu=True)
        assert p.is_disabled('#menuLoad') and not p.locator('#menuContinue').count()
        assert not p.locator('#menuResume').count()
        assert 'Leningrad Oblast' not in p.inner_text('#mainMenu')
        p.focus('#menuExplore')
        p.keyboard.press('ArrowDown')
        assert p.locator('#menuSettings:focus').count()
        p.keyboard.press('ArrowDown')
        assert p.locator('#menuLanguage:focus').count()
        assert p.evaluate("""() => {
            const old = 'kuznechnoe.tuesday.'
            return !localStorage[old+'watch.v1'] && !localStorage[old+'crew.a001b002c003.pocket.v1']
              && !sessionStorage[old+'place'] && localStorage[old+'computer.v1'] === 'notes'
              && JSON.parse(localStorage['kuznechnoe.pocket.v1']).food.alenka === 4
        }""")
        # A different window can remove the original story after Continue appears.
        p.evaluate("localStorage['kuznechnoe.tuesday.v2.watch.v1'] = '2 750'")
        p.click('#menuLanguage')
        assert 'Новая игра' in p.inner_text('#menuNewGame')
        assert 'Ленинградская область' not in p.inner_text('#mainMenu')
        p.evaluate("localStorage.removeItem('kuznechnoe.tuesday.v2.watch.v1')")
        p.click('#menuContinue')
        assert p.locator('#mainMenu [role=alert]:focus').count()
        assert p.is_disabled('#menuLoad') and not p.locator('#menuContinue').count()
        p.click('#menuLanguage')
        p.click('#menuSettings')
        p.fill('[data-tune=name]', 'Lida')
        p.click('#tab-display')
        duration = p.locator('[data-tune=subtitles]')
        duration.press('ArrowRight')
        assert duration.get_attribute('aria-valuetext') == '150%'
        p.click('[data-tune=compass]')
        p.click('[data-tune=labels]')
        p.focus('[data-tune=resolution]')
        p.keyboard.press('Home')
        p.focus('#tab-display')
        p.keyboard.press('ArrowRight')
        p.click('[data-tune=enabled]')
        p.keyboard.press('Escape')
        assert p.locator('#mainMenu').is_visible() and not p.locator('#dialog').is_visible()
        # A late winter save must not set the sky or the watch on a new walk.
        p.evaluate("""() => {
            const key = 'kuznechnoe.tuesday.v2.'
            localStorage[key+'watch.v1'] = '4 1800'
            localStorage[key+'season'] = 'winter'
            localStorage[key+'weather'] = 'snow'
            localStorage[key+'pocket.v1'] = '{"food":{"buratino":3}}'
        }""")
        p.reload(timeout=120000)
        assert 'Tue, 14 Jun · 18:00' in p.inner_text('#menuContinue')
        assert not p.locator('#menuResume').count(), 'Refreshing the title alone must not invent a session'
        # The language and settings row still fits below Explore on a short phone.
        p.set_viewport_size({'width': 568, 'height': 320})
        assert p.evaluate("""() => {
            const box = id => document.getElementById(id).getBoundingClientRect()
            const walk = box('menuExplore')
            return ['menuSettings', 'menuLanguage'].every(id => {
                const b = box(id)
                return b.left >= walk.left && b.right <= walk.right && b.top >= walk.bottom && b.bottom <= innerHeight
            })
        }""")
        p.set_viewport_size({'width': 1120, 'height': 695})
        with p.expect_navigation(timeout=120000):
            p.click('#menuNewGame')
        p.wait_for_selector('#loading', state='detached', timeout=120000)
        fresh = state(p)
        assert 'crew=' in p.url and fresh['watch']['day'] == 1 and fresh['watch']['time'].startswith('06:')
        assert [fresh[k] for k in ('season', 'weather', 'timeOfDay', 'event')] == ['Summer', 'clear', 'morning', 'none']
        assert not fresh['food']['bag']
        # Together keeps its closed dialog in the page. The pause
        # menu must still update its own invite preview and Back button.
        p.click('#together')
        p.fill('#invitation', 'K2-incomplete')
        p.click('#dismiss')
        p.click('#settings')
        p.click('#goMainMenu')
        p.wait_for_selector('#mainMenu')
        paused = state(p)
        p.click('#menuJoin')
        p.fill('#joinCode', 'K1-' + 'a' * 32 + '-' + 'b' * 32)
        assert 'Explore' in p.inner_text('#mainMenu #joinTarget')
        assert p.input_value('#invitation') == 'K2-incomplete'
        p.go_back(wait_until='commit')
        p.wait_for_selector('#menuJoin')
        p.evaluate('advanceTime(2000)')
        assert state(p)['watch'] == paused['watch']
        p.click('#menuSave')
        p.click('#saveStory')
        assert p.inner_text('#saveStory') == 'Saved here'
        p.click('#copyStory')
        assert 'Copy saved' in p.inner_text('#dialog')
        copied = p.locator('.saveRow').first.get_attribute('data-resume')
        assert copied and copied not in p.url
        p.click('#dismiss')
        p.click('#menuLoad')
        # The closed Save dialog also lists the copy. Use the active Load menu.
        erase = p.locator(f'#mainMenu [data-erase="{copied}"]')
        size = p.viewport_size
        p.set_viewport_size({'width': 240, 'height': 380})
        trash = erase.bounding_box()
        erase.click()
        assert p.locator('.keepSave:focus').count()
        confirm = p.locator('#mainMenu .confirmErase').bounding_box()
        assert confirm['x'] + confirm['width'] < trash['x'], (trash, confirm)
        p.keyboard.press('Escape')
        assert erase.is_visible()
        p.set_viewport_size(size)
        erase.click()
        p.click('.confirmErase')
        assert not erase.count() and p.locator('[data-slot]').count() == 2
        assert state(p)['watch'] == paused['watch']
        p.click('#menuBack')
        p.keyboard.press('Escape')
        assert not p.locator('#mainMenu').count()
        p.wait_for_function('!!document.pointerLockElement')
        # Opening the phone frees the mouse without pausing the story.
        p.keyboard.press('z')
        p.wait_for_selector('#dialog[open]')
        p.wait_for_function('!document.pointerLockElement')
        assert not p.locator('#mainMenu').count()
        p.keyboard.press('Escape')
        p.wait_for_function('!!document.pointerLockElement')
        # One Esc works whether the game receives the key or the browser
        # consumes it and only reports a lost pointer lock.
        p.keyboard.press('Escape')
        p.wait_for_selector('#menuContinue')
        p.wait_for_function('!document.pointerLockElement')
        p.click('#menuContinue')
        p.wait_for_function('!!document.pointerLockElement')
        p.evaluate('document.exitPointerLock()')
        p.wait_for_selector('#menuContinue')
        p.click('#menuLoad')
        rows = p.locator('.savedGames [data-slot]').all_inner_texts()
        assert len(rows) == 2 and 'Tue, 14 Jun · 06:' in rows[0] and 'Tue, 14 Jun · 18:00' in rows[1], rows
        p.keyboard.press('Escape')
        assert 'Tue, 14 Jun · 06:' in p.inner_text('#menuContinue')
        p.click('#menuLoad')
        p.locator('.savedGames [data-slot]').filter(has_text='Original story').click()
        p.wait_for_selector('#loading', state='detached', timeout=120000)
        old = state(p)
        assert 'crew=' not in p.url and old['watch']['day'] == 4 and old['watch']['time'].startswith('18:')
        assert [old[k] for k in ('season', 'weather', 'timeOfDay')] == ['Winter', 'snow', 'evening']
        assert old['food']['bag'] == {'buratino': 3}
        p.click('#settings')
        p.click('#tuning')
        assert p.input_value('[data-tune=name]') == 'Lida'
        assert p.input_value('[data-tune=resolution]') == '0.6'
        assert p.input_value('[data-tune=subtitles]') == '1.5'
        for key in ('enabled', 'compass', 'labels'):
            assert p.get_attribute(f'[data-tune={key}]', 'aria-checked') == 'false'
        print('Title settings, retired progress and two independent story saves passed.', flush=True)
    finally:
        b.close()


def alone(pw):
    b, c = browser(pw)
    p = visit(c)
    assert state(p)['mode'] == 'aerial' and game(p) == 'explore' and p.url == base + '?lang=en'
    shot(p, 'menu')
    # The story begins in bed, with the eyes shut and then open, in a bag of its own.
    switch(p, 'tuesday')
    shot(p, 'eyes')
    now = state(p)
    assert now['mode'] == 'walk' and now['seated'], now['mode']
    # That is the sofa bed in the computer room.
    assert abs(now['x'] - 1210.7) < 1 and abs(now['z'] - 93.8) < 1, (now['x'], now['z'])
    assert now['food']['bag'] == {} and 'game=tuesday' in p.url and 'lang=en' in p.url and '#' not in p.url
    assert 'Tuesday Again' in p.title()
    p.wait_for_function("getComputedStyle(document.querySelector('#eyelids')).getPropertyValue('--shut')==0||document.querySelector('#eyelids').style.getPropertyValue('--shut')==='0'")
    p.wait_for_timeout(2600)
    shot(p, 'morning')
    # Up again and somewhere else. A refresh stays there, and in the story.
    p.keyboard.press('e')
    until(p, '!s.seated')
    p.wait_for_timeout(900)
    shot(p, 'beside-the-bed')
    stood = state(p)
    assert p.locator('#season').is_hidden()
    # Another tab's more recent story must not take over the reload.
    p.evaluate("""() => {
        const prefix = 'kuznechnoe.tuesday.v2.'
        localStorage[prefix+'season'] = 'winter'
        localStorage[prefix+'groups.v1'] = JSON.stringify([
            {id:'12345678cafe', at:Date.now()+60000, bits:0, revision:2, together:false}
        ])
    }""")
    p.wait_for_timeout(600)
    p.reload(timeout=120000)
    loaded(p, resume=('Resume game', 'Tuesday Again', 'Solo'))
    now = state(p)
    assert now['mode'] == 'walk' and not now['seated'] and abs(now['x'] - stood['x']) + abs(now['z'] - stood['z']) < .3, (now['x'], now['z'])
    assert 'game=tuesday' in p.url and 'crew=' not in p.url
    p.evaluate("localStorage.removeItem('kuznechnoe.tuesday.v2.groups.v1')")
    assert p.locator('#season').is_hidden() and now['season'] == 'Winter'
    # The other town has its own season and bag.
    switch(p, 'explore')
    now = state(p)
    assert now['mode'] == 'aerial' and 'game' not in p.url and now['food']['bag'] == {'alenka': 4}, (p.url, now['food'])
    p.click('#season')
    assert p.locator('#menu [data-season="1"]').get_attribute('aria-pressed') == 'true'
    # Start a numbered story alongside the original one. Neither the story
    # number nor its walk coordinates will be in the address of the new tab.
    game(p)
    p.click('#goMainMenu')
    with p.expect_navigation(timeout=120000):
        p.click('#menuNewGame')
    p.wait_for_selector('#loading', state='detached', timeout=120000)
    crew = p.evaluate("new URL(location.href).searchParams.get('crew')")
    assert crew and state(p)['seated']
    p.evaluate("location.hash='walk=61.124382,29.88147,90,5,58'")
    until(p, '!s.seated && s.verticalFov===58')
    p = reopen_walk(p, 'Снова вторник', crew[-4:].upper())
    assert 'crew=' + crew in p.url and game(p) == 'tuesday'
    p.close()
    # Place links still open Explore directly.
    p = visit(c, '?lang=en#walk=61.12213793,29.88254999,259.1,40,66,25')
    assert game(p) == 'explore' and state(p)['food']['bag'] == {'alenka': 4}
    # Whoever turns away from the television at once leaves nothing behind.
    p.evaluate("location.hash='walk=61.12215143,29.88246122,128.8,20,64,25'")
    until(p, "s.tv==='nearby'")
    p.wait_for_timeout(300)
    p.evaluate("location.hash='walk=61.12213793,29.88254999,259.1,40,66,25'")
    until(p, "s.tv!=='nearby'")
    p = reopen_walk(p, 'Просто гулять')
    assert game(p) == 'explore' and state(p)['food']['bag'] == {'alenka': 4}
    b.close()
    print('Alone passed', flush=True)


def links(pw):
    """A partial link needs a safe start. Clipboard permission may arrive a walk later."""
    b, c = browser(pw)
    try:
        c.add_init_script("""Object.defineProperty(navigator, 'clipboard', {value: {
            writeText: text => new Promise((resolve, reject) => {
                window.copied = text
                window.finishCopy = resolve
                window.denyCopy = reject
            })
        }})""")
        p = visit(c, '?lang=en&game=tuesday&crew=aabbcc113355#walk=61.12,29.')
        start = state(p)
        assert start['mode'] == 'walk' and start['seated']
        for lens, finish in [(58, 'finishCopy'), (60, 'denyCopy')]:
            p.evaluate("n => { location.hash = 'walk=61.124382,29.88147,90,5,' + n }", lens)
            until(p, f's.verticalFov === {lens}')
            p.click('#copySpot')
            link = p.evaluate('window.copied')
            assert '#walk=' in link and 'crew=' not in link and 'game=' not in link, link
            p.evaluate("n => { location.hash = 'walk=61.124382,29.88147,45,5,' + n }", lens + 1)
            until(p, f's.verticalFov === {lens + 1}')
            button = p.locator('#copySpot')
            label = button.get_attribute('aria-label')
            p.evaluate(f'window.{finish}()')
            assert button.get_attribute('aria-label') == label
            assert not p.evaluate('getSelection().toString()')
        print('Walk links and delayed clipboard responses passed.', flush=True)
    finally:
        b.close()


def friends(pw):
    (b1, c1), (b2, c2) = browser(pw), browser(pw)
    host = visit(c1, '?lang=en&game=tuesday')
    host.click('#together')
    host.click('#hostWalk')
    host.wait_for_selector('#inviteLink')
    code = host.input_value('#inviteLink').split('#')[1]
    assert code.startswith('together=K2-')
    host.click('#dismiss')
    # A code that is pasted into the other game leads over there as well.
    guest = visit(c2)
    guest.click('#together')
    guest.fill('#invitation', code.removeprefix('together='))
    with guest.expect_navigation(timeout=120000):
        guest.click('#joinWalk')
    loaded(guest)
    guest.wait_for_selector('#joinWalk')
    shot(guest, 'invited')
    guest.click('#joinWalk')
    for p in (host, guest):
        until(p, "t.status==='connected'&&!!t.friend")
    assert 'game=tuesday' in guest.url and state(guest)['food']['bag'] == {}
    # That was for this walk. It does not change what they play by themselves.
    assert guest.evaluate("localStorage['kuznechnoe.game']??null") is None
    # Nobody changes the game on the way.
    game(guest)
    assert guest.locator('[data-game=explore]').is_disabled()
    shot(guest, 'on-a-walk')
    slot = state(guest)['together']['slot']
    guest.reload(timeout=120000)
    loaded(guest, resume=('Resume game', 'Tuesday Again', 'Together'))
    for p in (host, guest):
        until(p, "t.status==='connected'&&!!t.friend")
    assert state(guest)['together']['slot'] == slot
    b1.close()
    b2.close()
    print('Friends passed', flush=True)


with sync_playwright() as pw:
    cases = (title, alone, links, friends)
    only = [part for part in cases if '--' + part.__name__ in sys.argv]
    for part in only or cases:
        part(pw)
assert not errors, errors
print('Games passed')
