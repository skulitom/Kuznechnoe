"""The town stays as it was left, in a real browser: another season, another visit, a night in the flat
and a morning that a friend agrees to. Give the address of the game, or build it first and leave that out.
--alone and --friends run one half."""
from pathlib import Path
from urllib.parse import urlsplit
import json
import sys
from playwright.sync_api import sync_playwright
from pointer import ignore_real_mouse

base = next((arg for arg in sys.argv[1:] if not arg.startswith('--')), 'https://example.test/Kuznechnoe/')
out = Path('.cache/saved-town')
out.mkdir(exist_ok=True, parents=True)
errors = []
yard, bed = '61.124382,29.88147,90', '61.12212593,29.88260802,203.2,25,66,25'


def visit(context, at, extra=''):
    """A new tab in the same browser: what it kept is there, and nothing else."""
    p = context.new_page()
    p.set_default_timeout(38000)
    ignore_real_mouse(p)
    p.on('pageerror', lambda exc: errors.append(str(exc)[:200]))
    if base.startswith('https://example.test/'):
        def built(req):
            file = (Path('dist') / urlsplit(req.request.url).path.removeprefix('/Kuznechnoe/')).resolve()
            file = file / 'index.html' if file == Path('dist').resolve() else file
            assert file.is_relative_to(Path('dist').resolve())
            req.fulfill(path=file)
        p.route('https://example.test/Kuznechnoe/**', built)
    p.goto(base + '?lang=en' + (extra or '#walk=' + at), timeout=120000)
    p.wait_for_selector('#loading', state='detached', timeout=120000)
    return p


def state(p):
    return json.loads(p.evaluate('render_game_to_text()'))


def until(p, condition):
    p.wait_for_function('()=>{const s=JSON.parse(render_game_to_text()),t=s.together;return ' + condition + '}')


def shot(p, name):
    p.screenshot(path=out / (name + '.jpg'), quality=90)


def lying(p):
    return sorted(thing['k'] for thing in state(p)['toss']['lying'])


def put_down(p, item):
    """Lay it on the ground from the inventory."""
    p.keyboard.press('i')
    if p.locator(f'[data-equipped={item}]').count():
        p.click(f'[data-equipped={item}]')
        p.click(f'[data-inspect={item}]')
    else:
        p.click(f'.slot[data-item={item}]', button='right')
    p.click(f'[data-put={item}]')
    p.click('#dismiss')


def lenses(p):
    # The save omits the default one pair. Worn binoculars do not need a number.
    return state(p)['phone'].get('lenses', 1)


def conditions(p, season, sky, hour):
    p.click('#season')
    for key, value in [('season', season), ('weather', sky), ('time', hour)]:
        p.click(f'#menu [data-{key}="{value}"]')
    p.click('#season')


def browser(pw, mobile=False, motion='reduce'):
    b = pw.chromium.launch(channel='chrome', chromium_sandbox=True, headless=True, args=['--mute-audio', '--disable-background-timer-throttling'])
    c = b.new_context(viewport={'width': 390, 'height': 844} if mobile else {'width': 1120, 'height': 695}, has_touch=mobile, is_mobile=mobile, reduced_motion=motion, accept_downloads=False)
    c.add_init_script("localStorage['kuznechnoe.pocket.v1'] ??= '{\"food\":{\"alenka\":4,\"buratino\":4}}'")
    return b, c


def alone(pw):
    b, c = browser(pw, motion='no-preference')
    p = visit(c, yard)
    for item in ('lens', 'alenka'):
        put_down(p, item)
    until(p, 's.toss.lying.length===2')
    assert lying(p) == ['alenka', 'lens'] and lenses(p) == 0, state(p)['phone']
    p.click('#settings')
    shot(p, 'menu')
    p.keyboard.press('Escape')
    conditions(p, 3, 'snow', 'evening')
    until(p, "s.season==='Winter' && s.weather==='snow' && s.timeOfDay==='evening'")
    p.close(run_before_unload=True)

    p = visit(c, yard)
    now = state(p)
    assert (now['season'], now['weather'], now['timeOfDay']) == ('Winter', 'snow', 'evening')
    assert lying(p) == ['alenka', 'lens'] and lenses(p) == 0, 'the next visit'
    conditions(p, 1, 'clear', 'daytime')
    until(p, "s.season==='Summer' && s.weather==='clear' && s.timeOfDay==='daytime'")
    assert lying(p) == ['alenka', 'lens'] and lenses(p) == 0, 'after the thaw'
    p.evaluate("location.hash='walk=" + bed + "'")
    p.wait_for_selector('#shopDoor.bench')
    print('beside the bed:', p.inner_text('#shopDoor'), flush=True)
    p.keyboard.press('e')
    until(p, 's.lying')
    p.wait_for_function("document.querySelector('#shopDoor').innerText.includes('Sleep until morning')")
    shot(p, 'bed')
    p.keyboard.press('Space')
    until(p, '!s.lying')
    p.evaluate("location.hash='walk=" + bed.replace('203.2', '203.3') + "'")
    p.wait_for_function("document.querySelector('#shopDoor').innerText.includes('Lie')")
    p.keyboard.press('e')
    until(p, 's.lying')
    p.wait_for_function("document.querySelector('#shopDoor').innerText.includes('Sleep until morning')")
    # Any key wakes them up again before they are asleep, and nothing has happened.
    p.keyboard.press('e')
    p.wait_for_selector('#app.asleep')
    p.wait_for_timeout(500)
    p.keyboard.press('e')
    p.wait_for_selector('#app:not(.asleep)')
    p.wait_for_timeout(3500)
    assert lying(p) == ['alenka', 'lens'] and state(p)['lying'] and state(p)['timeOfDay'] == 'daytime'
    p.keyboard.press('e')
    p.wait_for_timeout(1100)
    shot(p, 'closing')
    until(p, "s.timeOfDay==='morning'")
    p.wait_for_selector('#app:not(.asleep)')
    p.wait_for_timeout(900)
    shot(p, 'opening')
    p.wait_for_timeout(1400)
    now = state(p)
    assert not lying(p) and now['lying'] and lenses(p) == 1, now['toss']
    assert 'lens' not in now['phone']['shortcuts']
    assert not now['line'] and not p.locator('dialog[open]').count(), 'it is shown and not told'
    shot(p, 'morning')
    p.close(run_before_unload=True)
    p = visit(c, yard)
    assert not lying(p) and lenses(p) == 1
    b.close()
    print('Alone passed', flush=True)


def friends(pw):
    (b1, c1), (b2, c2) = browser(pw, motion='no-preference'), browser(pw, True)
    host = visit(c1, yard)
    put_down(host, 'alenka')
    host.click('#together')
    host.click('#hostWalk')
    host.wait_for_selector('#inviteLink')
    link = host.input_value('#inviteLink')
    host.click('#dismiss')
    guest = visit(c2, yard, '#' + link.split('#')[1])
    guest.click('#joinWalk')
    for p in (host, guest):
        until(p, "t.status==='connected'&&!!t.friend")
    until(guest, 's.toss.lying.length===1')
    # The host asks from the menu, and the guest refuses with a tap.
    host.click('#settings')
    host.click('#putBack')
    guest.wait_for_selector('#dawnNote[data-state=open]:not([hidden])')
    host.wait_for_selector('#dawnNote[data-state=mine]:not([hidden])')
    guest.wait_for_timeout(1200)
    shot(guest, 'question-guest')
    shot(host, 'question-waiting')
    # Whatever else is said at that moment stays clear of the question, also on a phone on its side.
    for size in ((390, 844), (844, 390), (360, 640)):
        guest.set_viewport_size({'width': size[0], 'height': size[1]})
        guest.wait_for_timeout(200)
        clear = guest.evaluate("""()=>{const say=document.querySelector('#status'),was=say.hidden,words=say.textContent
          Object.assign(say,{hidden:false,textContent:'Stick to walk, all the way to run'})
          const a=say.getBoundingClientRect(),b=document.querySelector('#dawnNote').getBoundingClientRect()
          Object.assign(say,{hidden:was,textContent:words})
          return [a.right<b.left||a.left>b.right||a.top>b.bottom||a.bottom<b.top,a.toJSON(),b.toJSON()]}""")
        assert clear[0], (size, clear)
        shot(guest, f'question-{size[0]}')
    guest.set_viewport_size({'width': 390, 'height': 844})
    small = guest.evaluate("[...document.querySelectorAll('#dawnNote button')].map(b=>b.getBoundingClientRect().height)")
    assert min(small) >= 44, small
    guest.tap('#dawnNote .refuse')
    host.wait_for_selector('#dawnNote[data-state=over]:not([hidden])')
    assert host.inner_text('#dawnNote span') == '2' and not host.locator('#dawnNote button:visible').count()
    shot(host, 'refused')
    host.wait_for_selector('#dawnNote', state='hidden')
    assert lying(host) == ['alenka'] and not host.locator('#app.asleep').count()
    # The guest asks, and the host agrees with a key.
    guest.tap('#settings')
    guest.tap('#putBack')
    host.wait_for_selector('#dawnNote[data-state=open]:not([hidden])')
    host.wait_for_timeout(1000)
    shot(host, 'question-keys')
    host.keyboard.press('y')
    for p in (host, guest):
        until(p, "!s.toss.lying.length && s.timeOfDay==='morning'")
        p.wait_for_selector('#app:not(.asleep)')
        assert p.locator('#dawnNote').is_hidden()
    guest.wait_for_timeout(2300)
    shot(guest, 'morning-guest')
    b1.close()
    b2.close()
    print('Friends passed', flush=True)


with sync_playwright() as pw:
    if '--friends' not in sys.argv:
        alone(pw)
    if '--alone' not in sys.argv:
        friends(pw)
    assert not errors, errors
print('Saved town passed', flush=True)
