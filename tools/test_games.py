"""The two games in a real browser: the switch in the menu, a morning in bed, saves of their own, old links,
and a friend who comes into the game of whoever invites. Build the game first, or give its address.
--alone and --friends run one half."""
from pathlib import Path
from urllib.parse import urlsplit
import json
import sys
from playwright.sync_api import sync_playwright
from pointer import ignore_real_mouse

base = next((arg for arg in sys.argv[1:] if not arg.startswith('--')), 'https://example.test/Kuznechnoe/')
out = Path('.cache/games')
out.mkdir(exist_ok=True, parents=True)
errors = []


def loaded(p):
    p.wait_for_selector('#loading', state='detached', timeout=120000)


def visit(context, rest='?lang=en'):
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


def browser(pw):
    b = pw.chromium.launch(channel='chrome', headless=True, args=['--mute-audio', '--disable-background-timer-throttling'])
    c = b.new_context(viewport={'width': 1120, 'height': 695})
    c.add_init_script("""localStorage['kuznechnoe.pocket.v1'] ??= '{"food":{"alenka":4}}'""")
    return b, c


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
    p.evaluate("localStorage.setItem('kuznechnoe.tuesday.season', 'winter')")
    p.wait_for_timeout(600)
    p.reload(timeout=120000)
    loaded(p)
    now = state(p)
    assert now['mode'] == 'walk' and not now['seated'] and abs(now['x'] - stood['x']) + abs(now['z'] - stood['z']) < .3, (now['x'], now['z'])
    assert 'game=tuesday' in p.url
    assert p.locator('#season').is_hidden() and now['season'] == 'Winter'
    # The other town has its own season and bag.
    switch(p, 'explore')
    now = state(p)
    assert now['mode'] == 'aerial' and 'game' not in p.url and now['food']['bag'] == {'alenka': 4}, (p.url, now['food'])
    p.click('#season')
    assert p.locator('#menu [data-season="1"]').get_attribute('aria-pressed') == 'true'
    switch(p, 'tuesday')
    p.close()
    # The bare address goes on with the last game. A link to a place is still what it always was.
    p = visit(c)
    assert game(p) == 'tuesday' and state(p)['seated']
    p.close()
    p = visit(c, '?lang=en#walk=61.12213793,29.88254999,259.1,40,66,25')
    assert game(p) == 'explore' and state(p)['food']['bag'] == {'alenka': 4}
    # Whoever turns away from the television at once leaves nothing behind.
    p.evaluate("location.hash='walk=61.12215143,29.88246122,128.8,20,64,25'")
    until(p, "s.tv==='nearby'")
    p.wait_for_timeout(300)
    p.evaluate("location.hash='walk=61.12213793,29.88254999,259.1,40,66,25'")
    until(p, "s.tv!=='nearby'")
    b.close()
    print('Alone passed', flush=True)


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
    guest.reload(timeout=120000)
    loaded(guest)
    for p in (host, guest):
        until(p, "t.status==='connected'&&!!t.friend")
    b1.close()
    b2.close()
    print('Friends passed', flush=True)


with sync_playwright() as pw:
    only = [part for part in ('alone', 'friends') if '--' + part in sys.argv]
    for part in (alone, friends):
        if not only or part.__name__ in only:
            part(pw)
assert not errors, errors
print('Games passed')
