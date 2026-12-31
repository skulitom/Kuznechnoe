"""Opt-in online smoke test. Connect two temporary Chrome profiles, use --group for four, --playground to share the seesaw, swing and roundabout, --handoff to pass a chocolate bar both ways and pour tea, --gestures to high five and clink drinks, --refresh to reload both pages, --summits to sign a summit notebook with a late visitor, --water to jump off shoulders in a lake, --fishing to fish beside a friend, --ice to do so through holes in the ice, --leaf to tear a strip off a poster beside a friend and to lay a plantain leaf on their nettle sting, --snowman to build a big snowman that takes two, --pigeons to feed one flock on the square together, --fireworks to find the rare rockets of the day and light them together, or --music to take the cassette player to the beach and hear it together. Add --without-peerjs to any of them to meet through the public brokers alone, as players must where PeerJS is blocked."""
from pathlib import Path
from urllib.parse import urlsplit
import json
import math
import subprocess
import sys
from playwright.sync_api import TimeoutError, sync_playwright
from game_start import loaded
from pointer import ignore_real_mouse

base = next((arg for arg in sys.argv[1:] if not arg.startswith('--')), "http://127.0.0.1:5177/")
if base.endswith('.html'):
    base = Path(base).resolve().as_uri()
standalone = base.startswith('file:')
errors = []
sockets = []
out = Path('.cache/together')
out.mkdir(exist_ok=True, parents=True)


def open_game(url, mobile=False, motion='reduce', bag='{"food":{"alenka":4,"buratino":4}}'):
    browser = pw.chromium.launch(channel="chrome", chromium_sandbox=True, headless=True,
        args=['--mute-audio', '--disable-background-timer-throttling'] +
            (['--host-resolver-rules=MAP 0.peerjs.com ~NOTFOUND'] if '--without-peerjs' in sys.argv else []))
    p = browser.new_page(viewport={'width':390,'height':844} if mobile else {'width':1120,'height':695},
        has_touch=mobile, is_mobile=mobile, reduced_motion=motion, accept_downloads=False)
    p.set_default_timeout(38000)
    ignore_real_mouse(p)
    # Something to eat and drink in the bag.
    p.add_init_script(f"localStorage['kuznechnoe.pocket.v1'] ??= '{bag}'")
    p.on('pageerror', lambda exc: errors.append(str(exc)[:120]))
    p.on('websocket', lambda sock: sockets.append(urlsplit(sock.url).hostname))
    p.on('console', lambda msg: print(msg.text[:100]) if msg.type=='error' else None)
    if base.startswith("https://example.test/"):
        def built(req):
            file = (Path("dist") / urlsplit(req.request.url).path.removeprefix("/Kuznechnoe/")).resolve()
            if file == Path("dist").resolve():
                file = file / "index.html"
            assert file.is_relative_to(Path("dist").resolve())
            req.fulfill(path=file)
        p.route("https://example.test/Kuznechnoe/**",built)
    p.goto(url,timeout=120000)
    loaded(p)
    return p


def state(page):
    return page.evaluate("JSON.parse(render_game_to_text())")


def until(page, condition):
    page.wait_for_function("()=>{const s=JSON.parse(render_game_to_text()),t=s.together;return "+condition+"}")


def take(page, item):
    # Its own number, as the bar shows it.
    page.keyboard.press('1234567890'[state(page)['phone']['shortcuts'].index(item)])


def step(page, key, duration=450):
    page.keyboard.down(key)
    page.evaluate("n=>advanceTime(n)",duration)
    page.keyboard.up(key)


def shot(p,name):
    p.screenshot(path=out/(name+'.jpg'),quality=92)


def dist(a,b):
    return math.hypot(a['x']-b['x'],a['z']-b['z'])


def meet_on_square(pages, guest_x=1108.6, guest_bag='{"food":{"buratino":4}}',
                   host_bag='{"food":{"alenka":8,"thermos":4}}'):
    """Two players facing each other within arm's reach, one on a phone."""
    def square(x, bearing):
        return f"walk={61.123 + 124 / 111430:.7f},{29.86 + x / 53890:.7f},{bearing},12,65"
    host = open_game(base + '?lang=en&season=summer&time=daytime&sky=clear#' + square(1107, 90),
                     motion='no-preference', bag=host_bag)
    pages.append(host)
    host.click('#together')
    host.click('#hostWalk')
    host.wait_for_selector('#inviteLink')
    link = host.input_value('#inviteLink')
    host.click('#dismiss')
    guest = open_game(base if standalone else link, True, motion='no-preference', bag=guest_bag)
    pages.append(guest)
    if standalone:
        guest.click('#together')
        guest.fill('#invitation', link)
    guest.locator('#joinWalk').tap()
    for p in pages:
        until(p, "t.players?.length===1")
    guest.evaluate(f"location.hash='{square(guest_x, 270)}'")
    for p in pages:
        until(p, "Math.hypot(t.players[0].x-s.x,t.players[0].z-s.z)<2")
    return host, guest


def playground_walk():
    """Each person can drive. The guest can also give a push on foot."""
    pages = []
    try:
        host, guest = meet_on_square(pages, guest_bag='{"food":{"pail-blue":1,"myach":1}}',
                                     host_bag='{"food":{"myach":1}}')
        touch = guest.context.new_cdp_session(guest)

        def stand(p, link, label):
            p.evaluate('h=>{location.hash="walk="+h}', link)
            p.locator('#shopDoor').filter(has_text=label).wait_for()

        def share(ride):
            host.keyboard.press('e')
            until(guest, f"t.players[0]?.play?.key==='{ride}'")
            guest.locator('#shopDoor').filter(has_text='Join').tap()
            until(host, f"t.players[0]?.play?.key==='{ride}'")
            for p in pages:
                s = state(p)
                assert s['playground']['seat'] != s['together']['players'][0]['play']['seat']

        def let_go():
            host.keyboard.press('Space')
            until(guest, "!t.players[0]?.play && s.playground")
            guest.locator('#shopDoor.seated').tap()
            until(host, "!t.players[0]?.play && !s.playground")

        def stick(direction, received):
            r = guest.locator('#joystick').bounding_box()
            at = {'x': r['x'] + r['width'] * .5, 'y': r['y'] + r['height'] * (.5 + .36 * direction)}
            touch.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [at]})
            try:
                until(host, received)
            finally:
                touch.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})

        stand(host, '61.12659845,29.85499424,63.426,28,65', 'Ride seesaw')
        stand(guest, '61.12657630,29.85501715,63.426,28,65', 'Ride seesaw')
        share('seesaw')
        guest.locator('#status.rideTip').wait_for()
        tip = guest.locator('#status').bounding_box()
        button = guest.locator('#shopDoor').bounding_box()
        assert tip['height'] < 110 and tip['y'] + tip['height'] <= button['y'], tip
        stick(-1, "t.players[0]?.play?.input===1 && Math.abs(s.playground.v)>.08")
        shot(guest, 'seesaw')
        let_go()

        stand(host, '61.12667795,29.85492050,333.472,30,65', 'Ride swing')
        stand(guest, '61.12667795,29.85492050,333.472,30,65', 'Ride swing')
        host.keyboard.press('e')
        guest.locator('#shopDoor').filter(has_text='Push swing').tap()
        until(host, "Math.abs(s.playground?.v)>.08 || Math.abs(s.playground?.q)>.08")
        guest.locator('#shopDoor').filter(has_text='Push swing').wait_for()
        host.keyboard.press('e')
        until(guest, "!t.players[0]?.play")

        stand(host, '61.12654742,29.85503171,265.972,28,65', 'Ride roundabout')
        stand(guest, '61.12654475,29.85495334,85.972,28,65', 'Ride roundabout')
        share('roundabout')
        host.keyboard.down('d')
        until(guest, "s.playground?.v>.8 && t.players[0]?.play?.input===1")
        host.keyboard.up('d')
        stick(1, "t.players[0]?.play?.input===-1 && Math.abs(s.playground.v)<.25")
        shot(host, 'roundabout')
        let_go()

        stand(host, '61.12661535,29.85476839,63.472,21,65', 'Ride slide')
        host.keyboard.press('e')
        until(guest, "t.players[0]?.play?.key==='tower'")
        until(guest, "!t.players[0]?.play")
        stand(host, '61.12647137,29.85496719,333.472,38,65', 'Build a sand tower')
        stand(guest, '61.12650252,29.85493504,153.472,38,65', 'Build a sand tower')
        take(guest, 'pail-blue')
        for n in range(1, 6):
            if n % 2 == 0:
                guest.locator('#shopDoor').filter(has_text='bucket tower').tap()
            else:
                host.locator('#shopDoor').filter(has_text='Finish' if n == 5 else 'sand tower').wait_for()
                host.keyboard.press('e')
            for p in pages:
                until(p, f"s.sandcastles[0].filter(Boolean).length==={n}")
        cells = state(host)['sandcastles'][0]
        assert cells == state(guest)['sandcastles'][0] and cells.count(6) == 2, cells
        assert state(guest)['food']['bag']['pail-blue'] == 1
        shot(host, 'sandcastle')

        host.evaluate("location.hash='walk=61.11392146,29.87685018,310.509,-11.96,65'")
        guest.evaluate("location.hash='walk=61.11391510,29.87682150,335.363,-15.06,65'")
        until(guest, "s.z>1000 && t.players[0].z>1000")
        take(guest, 'myach')
        guest.locator('#shopDoor').filter(has_text='Shoot basket').tap()
        for p in pages:
            until(p, "s.baskets[0]===1 && s.toss.lying.filter(o=>o.k==='myach').length===1")
        # The school court is higher, with full-size rings. A point here
        # belongs to this end of this court, even after a long move together.
        host.evaluate("location.hash='walk=61.12657044,29.87685826,109.326,-17.259,65'")
        guest.evaluate("location.hash='walk=61.12658526,29.87686901,132.340,-15.958,65'")
        until(host, "s.z<-390 && t.players[0].z<-390")
        take(host, 'myach')
        host.locator('#shopDoor').filter(has_text='Shoot basket').wait_for()
        host.keyboard.press('e')
        for p in pages:
            until(p, "s.baskets.join(',')==='1,0,0,1'")

        # Follow a friend under the Gagarina frame. The next grip opens up
        # as soon as the other player drops, even when we are standing still.
        stand(host, '61.12347223,29.87828164,110.741,-11,65', 'Hang on')
        stand(guest, '61.12347671,29.87825717,110.741,-11,65', 'Hang on')
        host.keyboard.press('e')
        until(guest, '!!t.players[0]?.hang')
        guest.locator('#shopDoor').filter(has_text='Hang on').tap()
        guest.locator('#status.rideTip').filter(has_text='Stick forward or back').wait_for()
        guest.locator('#duck[data-pose=release]').filter(has_text='Let go').wait_for()
        reach = guest.locator('#jump[data-pose=rung]').filter(has_text='Next rung')
        for rung in [-2, -1]:
            reach.tap()
            until(guest, f's.pullUps?.rung==={rung}')
        guest.locator('#shopDoor').filter(has_text='Next rung occupied').wait_for()
        reach.tap()
        guest.evaluate('advanceTime(700)')
        assert state(guest)['pullUps']['rung'] == -1
        host.keyboard.press('Space')
        until(guest, '!t.players[0]?.hang')
        guest.locator('#shopDoor').filter(has_text='occupied').wait_for(state='hidden')
        for rung in range(5):
            reach.tap()
            until(guest, f's.pullUps?.rung==={rung}')
        guest.locator('#shopDoor').filter(has_text='Drop down').wait_for()
        guest.locator('#jump[data-pose=release]').filter(has_text='Let go').tap()
        until(guest, '!s.pullUps')
        until(host, '!t.players[0]?.hang')
        assert not errors, errors
        print('Playground passed', flush=True)
    finally:
        for page in pages:
            page.context.browser.close()


def gesture_walk():
    """Start a high five on the desktop, then return the invitation with a toast from the phone."""
    pages = []
    try:
        host, guest = meet_on_square(pages, 1108.45)

        def interact(page, words):
            door = page.locator('#shopDoor').filter(has_text=words)
            if page is host:
                door.wait_for()
                page.keyboard.press('e')
            else:
                door.tap()

        def gesture(first, reply, words, badge):
            interact(first, words)
            until(reply, f"t.friend?.up==='{badge}'")
            before = state(reply)
            together = before['together']
            assert together['friend']['upTo'] == together['slot']
            assert badge not in before['phone']['earned']
            interact(reply, words + ' back')
            for page in pages:
                until(page, f"s.phone.earned.includes('{badge}') && t.friend && !t.friend.up")

        # The first request is withdrawn before the phone replies.
        interact(host, 'High five')
        until(guest, "t.friend?.up==='five'")
        interact(host, 'Lower hand')
        until(guest, "t.friend && !t.friend.up")
        for page in pages:
            assert 'five' not in state(page)['phone']['earned']

        gesture(host, guest, 'High five', 'five')
        take(host, 'thermos')
        take(guest, 'buratino')
        gesture(guest, host, 'Clink', 'clink')
        for page, drink in ((host, 'thermos'), (guest, 'buratino')):
            after = state(page)
            food = after['food']
            assert food['held'] == drink and food['left'] == food['bag'][drink] == 4, food
            assert not any(item['k'] in ('thermos', 'buratino') for item in after['toss']['lying'])
        assert not errors, errors
        print('High five and clink passed', flush=True)
    finally:
        for page in pages:
            page.context.browser.close()


def handoff_walk():
    """One packed bar from a desktop, the same bar back from a phone and tea from a thermos."""
    pages = []
    def check(page, portions):
        until(page, f"(s.food.bag.alenka??0)==={portions}")
        assert not any(item['k'] == 'alenka' for item in state(page)['toss']['lying'])
    try:
        host, guest = meet_on_square(pages)
        host.keyboard.press('i')
        host.locator('.slot[data-item=alenka]').click(button='right')
        host.locator('[data-give=alenka]').click()
        shot(host, 'give-chocolate')
        host.locator('[data-handoff] button[type=submit]').click()
        check(host, 4)
        check(guest, 4)
        until(guest, "s.food.held==='alenka'")
        for page in pages:
            page.evaluate('advanceTime(1600)')
        guest.locator('#shopDoor').filter(has_text='Give').tap()
        check(host, 8)
        check(guest, 0)
        for page in pages:
            page.evaluate('advanceTime(1600)')
        take(host, 'thermos')
        host.locator('#shopDoor').filter(has_text='Pour tea').wait_for()
        host.keyboard.press('e')
        until(guest, "s.food.held==='flask-tea' && s.food.left===3")
        until(host, "s.food.held==='thermos' && s.food.left===3")
        for page in pages:
            page.evaluate('advanceTime(1600)')
        take(host, 'alenka')
        host.locator('#shopDoor').filter(has_text='Give').wait_for()
        host.locator('#shopDoor > small:visible').wait_for()
        host.keyboard.down('e')
        host.wait_for_selector('.walkOptions')
        host.keyboard.up('e')
        host.locator('.walkOptions [data-intent=pour]').click()
        until(guest, "s.food.bag['flask-tea']===6")
        until(host, "s.food.held==='alenka' && s.food.left===4 && s.food.bag.thermos===2")
        check(host, 8)
        check(guest, 0)
        for page in pages:
            assert not any(item['k'] == 'flask-tea' for item in state(page)['toss']['lying'])
        assert not errors, errors
        print('Handed a bar both ways and poured tea from a held and a pocket thermos', flush=True)
    finally:
        for page in pages:
            page.context.browser.close()


def refresh_walk():
    """Reload the guest's page, then the host's. The walk and the invite carry on."""
    pages = []
    def reload(page):
        page.reload(timeout=120000)
        loaded(page, resume=('Resume game', 'Explore', 'Together'))
        for p in pages:
            until(p, "t.status==='connected' && t.players?.length===1")
    def unmoved(before):
        for p, old in zip(pages, before):
            new = state(p)
            assert dist(old, new) < .02 and new['together']['slot'] == old['together']['slot'], (old, new)
            assert new['season'] == 'Autumn'
    try:
        # An English link, whose invite is in English too.
        host = open_game(base + '?lang=en#walk=61.12222,29.8824,100,6,73')
        pages.append(host)
        assert host.locator('html').get_attribute('lang') == 'en'
        host.click('#together')
        host.click('#hostWalk')
        host.wait_for_selector('#inviteLink')
        link = host.input_value('#inviteLink')
        assert '?lang=en#together=' in link, link.split('#')[0]
        host.click('#dismiss')
        guest = open_game(link, True)
        pages.append(guest)
        assert guest.locator('html').get_attribute('lang') == 'en'
        guest.locator('#joinWalk').tap()
        for p in pages:
            until(p, "t.players?.length===1")
        guest.evaluate("location.hash='walk=61.1235,29.8802,280,3,73'")
        guest.locator('#season').tap()
        guest.locator('[data-season="2"]').tap()
        until(host, "s.season==='Autumn'")
        guest.locator('#season').tap()
        # With the map open, the walker still stands where they stood.
        guest.locator('button[data-mode=map]').tap()
        until(host, "Math.abs(t.players[0].x-1088.6)<1")
        before = [state(p) for p in pages]
        # Start another round while stationary, so losing the number on
        # reload would make an earlier find count again.
        guest.locator('#together').tap()
        for hiding in (True, False, True):
            guest.locator('#hide').tap()
            until(host, "!!t.players[0].hid===" + str(hiding).lower())
        guest.locator('#dismiss').tap()
        round_id = state(host)['together']['players'][0]['hideRound']
        assert round_id > 1
        reload(guest)
        unmoved(before)
        until(host, f"t.players[0]?.hideRound==={round_id}")
        guest.locator('#together').tap()
        guest.locator('#hide').tap()
        guest.locator('#dismiss').tap()
        until(host, "!t.players[0].hid")
        print('Guest refresh passed', flush=True)
        reload(host)
        unmoved(before)
        # On a slow reload the friend may already have taken over. Both
        # pages must agree on one host, and the original invite must survive.
        leaders = [p for p in pages if state(p)['together']['host']]
        assert len(leaders) == 1, 'Expected exactly one host after reload'
        leader = leaders[0]
        other = guest if leader is host else host
        print('Original host resumed' if leader is host else 'Guest took over during reload', flush=True)
        leader.click('#together')
        assert leader.input_value('#inviteLink') == link
        leader.click('#endWalk')
        until(other, "t.status==='ended'")
        assert not errors, errors
        print('Host refresh passed', flush=True)
    finally:
        for p in pages:
            p.context.browser.close()


def summit_walk():
    """Sign before a friend arrives and while they are solving a clue. Refresh the reader."""
    pages = []
    # Approach the school cairn from different sides, each with a clear view of the tin.
    def hill(x, z):
        yaw = math.degrees(math.atan2(963.5 - x, z + 543.5)) % 360
        return f'walk={61.123-z/111430:.8f},{29.86+x/53890:.8f},{yaw:.2f},39,65'

    def read(page):
        page.wait_for_function("""() => {
            const b = document.querySelector('#shopDoor')
            return !b.hidden && b.textContent.toLowerCase().includes('open the tin')
        }""")
        if page is host:
            page.keyboard.press('e')
        else:
            page.tap('#shopDoor')
        page.wait_for_selector('.notebook[data-top="school"] ol')

    def sign(page):
        if page is host:
            page.click('[data-sign]')
        else:
            page.tap('[data-sign]')
        page.wait_for_selector('.notebook li.yours')
        assert not page.locator('[data-sign]').count()

    def names(page, expected, mine):
        page.wait_for_function("""wanted => {
            const names = [...document.querySelectorAll('.notebook ol b')].map(b => b.textContent)
            return JSON.stringify(names.filter(n => ['Anya','Boris'].includes(n))) === JSON.stringify(wanted)
        }""", arg=expected)
        assert page.locator('.notebook li.yours b').all_text_contents() == mine

    try:
        host = open_game(base + '?lang=en&game=explore&season=summer&time=daytime&sky=clear#' + hill(962.15, -543.5), bag='{}')
        pages.append(host)
        host.click('#together')
        host.fill('#ownName', 'Anya')
        host.press('#ownName', 'Enter')
        host.click('#hostWalk')
        link = host.input_value('#inviteLink')
        host.click('#dismiss')
        read(host)
        sign(host)
        names(host, ['Anya'], ['Anya'])
        host.click('[data-sketch-toggle]')
        host.click('[data-sketch-answer="0"]')
        hint = host.inner_text('[data-sketch-note]').strip()
        assert hint
        choice = '[data-sketch-answer="1"]'
        host.focus(choice)
        guest = open_game(base if standalone else link, True, bag='{}')
        pages.append(guest)
        if standalone:
            guest.click('#together')
            guest.fill('#invitation', link)
        guest.fill('#ownName', 'Boris')
        guest.press('#ownName', 'Enter')
        guest.tap('#joinWalk')
        for page in pages:
            until(page, "t.status==='connected' && t.players?.length===1")
        guest.evaluate('place => { location.hash = place }', hill(963.5, -542.05))
        for page in pages:
            until(page, "Math.hypot(s.x-t.players[0].x,s.z-t.players[0].z)<2.5")
        read(guest)
        names(guest, ['Anya'], [])
        sign(guest)
        names(guest, ['Anya', 'Boris'], ['Boris'])
        names(host, ['Anya', 'Boris'], ['Anya'])
        assert host.inner_text('[data-sketch-note]').strip() == hint
        assert host.locator(choice).evaluate('e => document.activeElement === e')
        host.keyboard.press('Enter')
        host.wait_for_selector('[data-sketch-saved]')
        names(host, ['Anya', 'Boris'], ['Anya'])
        host.locator('.notebook li:last-child b').scroll_into_view_if_needed()
        shot(host, 'summit-host')
        shot(guest, 'summit-touch')
        print('Both readers see the two lines. The host kept the hint and answered with Enter.', flush=True)
        host.click('#dismiss')
        guest.tap('#dismiss')
        guest.reload(timeout=120000)
        loaded(guest, resume=('Resume game', 'Explore', 'Together'))
        for page in pages:
            until(page, "t.status==='connected' && t.players?.length===1")
        read(guest)
        names(guest, ['Anya', 'Boris'], ['Boris'])
        assert not guest.locator('[data-sign]').count()
        host.click('#together')
        host.click('#endWalk')
        until(guest, "t.status==='ended'")
        names(guest, ['Boris'], ['Boris'])
        assert not guest.locator('[data-sign]').count()
        assert not errors, errors
        print('Refresh kept both signatures. Ending the walk returned the open notebook to its reader.', flush=True)
    finally:
        for p in pages:
            p.context.browser.close()


def water_walk():
    """Duck under the lake, take a friend on the shoulders and throw them into a backflip. Both ways round."""
    deep, near = '61.1363714,29.84476526', '61.1363714,29.84478754'
    pages = []
    # Jump as soon as the friend comes up, as quickly as a person would.
    leap = """()=>{const look=()=>{
        if(JSON.parse(render_game_to_text()).together.players[0].crouch>=.55)return requestAnimationFrame(look)
        setTimeout(()=>document.querySelector('#jump').click(),40)};look()}"""
    def throw(low, rider, down, up):
        assert state(rider)['swimming'] and rider.locator('#jump').text_content() == 'Быстрее'
        down()
        until(low, "s.crouching && s.eyeHeight<.13")
        assert low.locator('#murk').is_visible()
        until(rider, "t.players[0].crouch>=.55 && document.querySelector('#jump').textContent==='Прыжок'")
        until(rider, "document.querySelector('.jumpCue').textContent.includes('Прыгай на плечи')")
        shot(rider, 'water-diver')
        rider.evaluate("document.querySelector('#jump').click()")
        until(rider, "s.onShoulders && s.eyeHeight<1.4")
        until(low, "t.players[0].onShoulders && t.players[0].depth>.25")
        until(low, "document.querySelector('.jumpCue').textContent.includes('Вынырни')")
        shot(low, 'water-below')
        shot(rider, 'water-riding')
        before = state(rider)
        rider.evaluate(leap)
        up()
        until(rider, "s.flip>0")
        until(low, "t.players[0].flip>0")
        shot(low, 'water-flip')
        until(rider, "s.swimming && !s.jump && !s.flip")
        after = state(rider)
        assert dist(before, after) > 2.5 and after['velocity']['up'] == 0, after
        until(low, "t.players[0].swimming && !s.crouching && s.eyeHeight>.3")
        assert not low.locator('#murk').is_visible()
    try:
        host = open_game(base + '#walk=' + deep + ',90,0,73')
        pages.append(host)
        host.click('#together')
        host.click('#hostWalk')
        host.wait_for_selector('#inviteLink')
        link = host.input_value('#inviteLink')
        host.click('#dismiss')
        guest = open_game(link, True)
        pages.append(guest)
        guest.locator('#joinWalk').tap()
        for p in pages:
            until(p, "t.players?.length===1")
        guest.evaluate("location.hash='walk=" + near + ",270,0,73'")
        until(host, "Math.abs(t.players[0].x-s.x-1.2)<.1 && t.players[0].swimming")
        throw(host, guest, lambda: host.keyboard.down('c'), lambda: host.keyboard.up('c'))
        print('A computer lifted a phone', flush=True)
        # The same address again would not move anyone.
        guest.evaluate("location.hash='walk=" + near + ",271,0,73'")
        until(host, "Math.abs(t.players[0].x-s.x-1.2)<.1 && t.players[0].swimming")
        box = guest.locator('#duck').bounding_box()
        def hold():
            guest.mouse.move(box['x'] + box['width']/2, box['y'] + box['height']/2)
            guest.mouse.down()
        throw(guest, host, hold, guest.mouse.up)
        print('A phone lifted a computer', flush=True)
        assert not errors, errors
    except Exception:
        for i, p in enumerate(pages):
            shot(p, 'water-failure-' + str(i))
            print(i, str(state(p))[:1500], flush=True)
        raise
    finally:
        for p in pages:
            p.context.browser.close()


def fishing_walk(ice=False):
    """Fish from the beach, or through the ice, on a computer, then on a phone, while a friend watches it all."""
    rod = '{"food":{"udochka":1}}'
    pages, kind = [], 'ice' if ice else 'fishing'
    # Where each stands with the rod, and where they watch the other from. On the
    # ice each stands at one of the holes off the beach.
    sand, shore = '61.13662290,29.84476526', '61.13664,29.84482'
    hosts, beside, looks, guests = f'{sand},180,4,60', f'{shore},238,8,66', f'{sand},150,8,60', f'{shore},180,4,66'
    if ice:
        hosts, beside, looks, guests = '61.13653597,29.84477559,350,38,62', '61.13653867,29.84480899,287,24,62', '61.13652778,29.84474671,236,24,62', '61.13652239,29.84470588,180,30,66'
    def catch(angler, friend, down, up, let_go, name):
        def seen(line):
            until(friend, f"t.players[0].line==='{line}'")
            assert not errors, errors
        until(angler, "s.phone.held==='udochka'")
        seen('ready')
        down()
        # Through the ice the line goes straight down.
        if not ice:
            seen('swing')
            angler.wait_for_timeout(700)
        up()
        until(angler, "s.fishing.stage==='waiting'")
        seen('waiting')
        friend.wait_for_timeout(500)
        shot(friend, f'{kind}-{name}-float')
        assert state(angler)['fishing'].get('ice', False) == ice
        # Pass the time until something bites. A cast that brings nothing is thrown again.
        for n in range(900):
            angler.evaluate("advanceTime(150)")
            now = state(angler)['fishing']
            if now['stage'] == 'bite':
                break
            if now['stage'] == 'ready':
                down()
                angler.wait_for_timeout(500)
                up()
            elif n % 260 == 259:
                down()
                up()
        assert now['stage'] == 'bite', now
        down()
        until(angler, "s.fishing.stage==='playing'")
        seen('playing')
        angler.wait_for_timeout(600)
        shot(friend, f'{kind}-{name}-playing')
        held = True
        for n in range(700):
            now = state(angler)['fishing']
            if now['stage'] != 'playing':
                break
            if now['running'] == held:
                (up if held else down)()
                held = not held
            angler.wait_for_timeout(60)
        if held:
            up()
        until(angler, "s.fishing.stage==='caught'")
        seen('caught')
        fish = state(angler)['fishing']['fish']
        assert state(friend)['together']['players'][0]['fish'] == fish, fish
        friend.wait_for_timeout(500)
        shot(friend, f'{kind}-{name}-fish')
        shot(angler, f'{kind}-{name}-hand')
        assert ('Отпустить' in angler.locator('#shopDoor').inner_text()), angler.locator('#shopDoor').inner_text()
        let_go()
        until(angler, "s.fishing.stage==='ready' && s.fishing.landed>0")
        seen('ready')
        print(name, 'caught', fish, 'and let it go', flush=True)
    try:
        host = open_game(base + f'?season={"winter" if ice else "summer"}&time=daytime&sky=clear#walk={hosts}', bag=rod)
        pages.append(host)
        host.click('#together')
        host.click('#hostWalk')
        host.wait_for_selector('#inviteLink')
        link = host.input_value('#inviteLink')
        host.click('#dismiss')
        guest = open_game(link, True, bag=rod)
        pages.append(guest)
        guest.locator('#joinWalk').tap()
        for p in pages:
            until(p, "t.players?.length===1")
        # Beside each other on the sand, the watcher turned a little towards the angler.
        guest.evaluate(f"location.hash='walk={beside}'")
        until(host, "Math.abs(t.players[0].x-s.x-%s)<.6" % (1.8 if ice else 3))
        host.mouse.move(560, 320)
        host.mouse.click(560, 320)
        # By day in winter the snow at one's feet has a number too.
        take(host, 'udochka')
        catch(host, guest, host.mouse.down, host.mouse.up, lambda: host.keyboard.press('e'), 'computer')
        touch = guest.context.new_cdp_session(guest)
        def finger(event):
            return lambda: touch.send('Input.dispatchTouchEvent', {'type': event, 'touchPoints': [{'x': 200, 'y': 330}] if event == 'touchStart' else []})
        host.evaluate(f"location.hash='walk={looks}'")
        guest.evaluate(f"location.hash='walk={guests}'")
        # The bar goes away by itself after six seconds, which a busy machine can
        # spend on the way to it. Then open it again.
        for n in range(6):
            if not guest.locator('#belt.show').count():
                guest.evaluate("document.querySelector('#bagButton').click()")
            try:
                guest.locator('#belt [data-item=udochka]').tap(timeout=6000)
                break
            except TimeoutError:
                assert n < 5, 'the rod could not be tapped'
        catch(guest, host, finger('touchStart'), finger('touchEnd'), lambda: guest.locator('#shopDoor').tap(), 'phone')
        assert not errors, errors
    except Exception:
        for i, p in enumerate(pages):
            shot(p, kind + '-failure-' + str(i))
            now = state(p)
            print(i, now['fishing'], str(now['together'])[:900], flush=True)
        print(errors, flush=True)
        raise
    finally:
        for p in pages:
            p.context.browser.close()


def leaf_walk():
    """A phone is stung by nettles and a friend lays a plantain leaf on it. Then the phone does it by itself."""
    pages = []
    # By the fence on Molodyozhnaya: a plantain by the path and a bed of nettles behind it.
    plantain, nettles = (1028.02, -360.25, 180, 52), (1020.75, -363.38, 195, 18)
    def go(page, x, z, bearing, tilt):
        page.evaluate(f"location.hash='walk={61.123 - z / 111430:.7f},{29.86 + x / 53890:.7f},{bearing},{tilt},65'")
        until(page, f"Math.hypot(s.x-({x}),s.z-({z}))<.6")
        page.wait_for_timeout(400)
    def stung(page, friend, times):
        go(page, *nettles)
        page.evaluate("advanceTime(9500)")
        page.keyboard.down('w')
        for _ in range(60):
            page.evaluate("advanceTime(50)")
            if state(page)['remedy']['stung'] == times:
                break
        page.keyboard.up('w')
        until(page, f"s.remedy.sore==='sting'&&s.remedy.stung==={times}")
        until(friend, "t.players[0].sore>0")
    def door(page, words):
        page.wait_for_function("words=>{const d=document.querySelector('#shopDoor');return !d.hidden&&d.innerText.includes(words)}", arg=words)
    try:
        host = open_game(base + '?season=summer&time=daytime&sky=clear#walk=61.1262329,29.8790763,180,52,65')
        pages.append(host)
        host.click('#together')
        host.click('#hostWalk')
        host.wait_for_selector('#inviteLink')
        link = host.input_value('#inviteLink')
        host.click('#dismiss')
        guest = open_game(link, True)
        pages.append(guest)
        guest.locator('#joinWalk').tap()
        for p in pages:
            until(p, "t.players?.length===1")
        # The strip that is gone from the notice board is gone for the friend too, whose phone learns nothing.
        go(host, -142.523, -251.022, .796, 33)
        until(guest, "Math.hypot(t.players[0].x+142.5,t.players[0].z+251)<.6")
        door(host, 'Оторвать листочек')
        host.keyboard.press('e')
        until(guest, "s.posters.taken.Vintik===1")
        until(host, "!s.posters.tearing")
        assert not state(host)['posters']['taken']
        assert guest.evaluate("!Object.values(localStorage).some(v => v.includes('Vintik'))")
        assert host.evaluate("Object.values(localStorage).some(v => v.includes('Vintik'))")
        print('A strip off a poster passed', flush=True)
        go(host, *plantain)
        door(host, 'Сорвать подорожник')
        host.keyboard.press('e')
        until(host, "s.forage.held==='leaves'")
        until(guest, "t.players[0].finds==='leaves'")
        stung(guest, host, 1)
        # Face to face on the path.
        go(guest, 1028.02, -358.85, 0, 6)
        go(host, 1028.02, -360.25, 180, 8)
        door(host, 'Приложить подорожник')
        shot(host, 'leaf-friend-hurt')
        host.keyboard.press('e')
        until(guest, "s.remedy.showing===3||s.remedy.healed===1")
        until(host, "t.players[0].sore===3")
        guest.wait_for_timeout(700)
        shot(host, 'leaf-friend-laid')
        shot(guest, 'leaf-own-hand')
        until(guest, "s.remedy.healed===1&&!s.remedy.sore")
        until(host, "!t.players[0].sore&&!s.forage.held")
        print('A leaf from a friend passed', flush=True)
        # The phone picks one and lays it on without a keyboard.
        stung(guest, host, 2)
        go(guest, *plantain)
        door(guest, 'Сорвать подорожник')
        guest.locator('#shopDoor').tap()
        until(guest, "s.forage.held==='leaves'")
        go(guest, 1028.02, -360.25, 0, 8)
        door(guest, 'Приложить подорожник')
        guest.locator('#shopDoor').tap()
        until(host, "t.players[0].sore===3")
        until(guest, "s.remedy.healed===2&&!s.remedy.sore")
        assert not errors, errors
        print('A leaf on a phone passed', flush=True)
    except Exception:
        for i, p in enumerate(pages):
            shot(p, 'leaf-failure-' + str(i))
            now = state(p)
            print(i, now['remedy'], now['forage'], p.inner_text('#shopDoor'), str(now['together'])[:900], flush=True)
        print(errors, flush=True)
        raise
    finally:
        for p in pages:
            p.context.browser.close()


def pigeon_walk():
    """A computer and a phone feed the same pigeons on the square. Somebody runs at them, and they come back."""
    pages = []
    meal = "s.birds.meals?.[0]"
    try:
        spot = lambda x, z, bearing, tilt: f"walk={61.123 - z / 111430:.7f},{29.86 + x / 53890:.7f},{bearing},{tilt},65"
        host = open_game(base + '?season=summer&time=daytime&sky=clear#' + spot(1107, -124, 0, 28), motion='no-preference', bag='{"food":{"semechki":12}}')
        pages.append(host)
        host.click('#together')
        host.click('#hostWalk')
        host.wait_for_selector('#inviteLink')
        link = host.input_value('#inviteLink')
        host.click('#dismiss')
        guest = open_game(link, True, motion='no-preference', bag='{"food":{"semechki":6}}')
        pages.append(guest)
        guest.locator('#joinWalk').tap()
        for p in pages:
            until(p, "t.players?.length===1")
        guest.evaluate(f"location.hash='{spot(1103.9, -128, 100, 22)}'")
        until(host, "Math.hypot(t.players[0].x-1103.9,t.players[0].z+128)<1")
        take(host, 'semechki')
        guest.locator('#bagButton').tap()
        guest.locator('#belt [data-item=semechki]').tap()
        for p in pages:
            until(p, "t.players[0].food==='semechki'&&s.food.held==='semechki'")
            p.wait_for_function("()=>{const d=document.querySelector('#shopDoor');return !d.hidden&&d.innerText.includes('Насыпать семечек')}")
        host.keyboard.press('e')
        until(host, "s.seeds.handfuls===1&&s.food.left===5")
        # The same seeds in the same place, and the arm of whoever throws them.
        until(guest, f"{meal}?.handfuls===1&&s.birds.seeds>20&&s.seeds.handfuls===0")
        a, b = (state(p)['birds']['meals'][0] for p in pages)
        assert dist(a, b) < .01, (a, b)
        for p in pages:
            until(p, f"{meal}.birds>=6")
        host.wait_for_timeout(600)
        shot(host, 'pigeons-host')
        shot(guest, 'pigeons-guest')
        for p in pages:
            until(p, f"{meal}.left<16")
        # The phone throws the next handful for the same flock.
        guest.locator('#shopDoor').tap()
        until(guest, "s.seeds.handfuls===1&&s.food.left===5")
        for p in pages:
            until(p, f"{meal}?.handfuls===2&&s.birds.meals.length===1")
        shot(host, 'pigeons-friend-throws')
        counts = [state(p)['birds']['meals'][0] for p in pages]
        print('at the seeds', [(m['birds'], m['coming'], m['left']) for m in counts], flush=True)
        # The computer runs right through them.
        host.keyboard.press('e')
        for p in pages:
            until(p, f"{meal}?.handfuls===3")
        host.keyboard.down('Shift')
        host.keyboard.down('w')
        host.wait_for_timeout(700)
        host.keyboard.up('w')
        host.keyboard.up('Shift')
        for p in pages:
            until(p, f"!{meal}||{meal}.birds<=2")
        shot(guest, 'pigeons-scattered')
        host.evaluate(f"location.hash='{spot(1107, -124, 0, 28)}'")
        for p in pages:
            until(p, f"{meal}?.birds>=5")
        assert not errors, errors
        print('Feeding pigeons together passed', flush=True)
    except Exception:
        for i, p in enumerate(pages):
            shot(p, 'pigeons-failure-' + str(i))
            now = state(p)
            print(i, now['birds'], now['seeds'], now['food'], str(now['together'])[:600], flush=True)
        print(errors, flush=True)
        raise
    finally:
        for p in pages:
            p.context.browser.close()


def firework_walk():
    """A computer finds every rare rocket of the day and a phone finds two of them. Then they light them for each other."""
    pages = []
    plan = subprocess.run(['node', '--input-type=module', '-e', """
        const [{ rareSpots, rareNumber }, { tuesday }, { field }] = await Promise.all(['rarePlan', 'partField', 'stadiumPlan'].map(f => import('./src/' + f + '.js')))
        console.log(JSON.stringify({ spots: rareSpots(tuesday).map(p => ({ ...p, rare: rareNumber(p.id) })), open: field.point(0, 0) }))"""],
        capture_output=True, text=True, check=True).stdout
    plan = json.loads(plan)
    spots, (open_x, open_z) = plan['spots'], plan['open']
    def go(page, x, z, bearing, tilt):
        page.evaluate(f"location.hash='walk={61.123 - z / 111430:.7f},{29.86 + x / 53890:.7f},{bearing:.1f},{tilt},65'")
        # Consecutive approaches can be less than .8 m apart. Wait for
        # the new direction too, including turns across north.
        until(page, f"Math.hypot(s.x-({x}),s.z-({z}))<.8 && Math.cos((s.heading-({bearing}))*Math.PI/180)>.9998 && Math.abs(s.pitchDown-({tilt}))<1")
    def find(page, spot):
        # From a step away, facing the way that it leans.
        for turn in (0, .5, -.5, 1, -1):
            a = spot['a'] + turn
            go(page, spot['x'] - math.sin(a) * 1.6, spot['z'] - math.cos(a) * 1.6, 180 - math.degrees(a), 36)
            # The new pose can be reported before the pickup prompt is drawn.
            # Give it a few frames at this angle, even on a busy renderer.
            prompt = page.wait_for_function("""async () => {
                for (let i = 0; i < 4; i++) {
                    await new Promise(requestAnimationFrame)
                    const d = document.querySelector('#shopDoor')
                    if (!d.hidden && d.checkVisibility({visibilityProperty:true}) &&
                        d.innerText.includes('Взять ракету «')) return 'ready'
                }
                return 'try another angle'
            }""")
            if prompt.json_value() == 'ready':
                return
        raise AssertionError('nothing at ' + str(spot))
    def burst(lighter, friend, spot, name, light):
        # On a busy machine one player can see the entire flight while
        # the other is still on the fuse. Watch both before lighting it.
        def watch(p):
            return p.evaluate_handle("""rare => {
                const active = () => JSON.parse(render_game_to_text()).fireworks.active
                const before = new Set(active().map(a => a.seed)), seen = {}
                function frame() {
                    seen.burst = active().find(a => a.rare === rare && !before.has(a.seed) && a.age > 2.5)
                    if (!seen.burst) requestAnimationFrame(frame)
                }
                requestAnimationFrame(frame)
                return seen
            }""", spot['rare'])
        own, other = watch(lighter), watch(friend)
        light()
        b = friend.wait_for_function('seen => seen.burst', arg=other).json_value()
        shot(friend, 'firework-' + name)
        a = lighter.wait_for_function('seen => seen.burst', arg=own).json_value()
        assert a['seed'] == b['seed'] and a['peak'] == b['peak'], (a, b)
    try:
        host = open_game(base + '?season=winter&time=night&sky=clear#walk=61.12224616,29.88216738,0,3,60', motion='no-preference', bag='{}')
        pages.append(host)
        host.click('#together')
        host.click('#hostWalk')
        host.wait_for_selector('#inviteLink')
        link = host.input_value('#inviteLink')
        host.click('#dismiss')
        guest = open_game(link, True, motion='no-preference', bag='{}')
        pages.append(guest)
        guest.locator('#joinWalk').tap()
        for p in pages:
            until(p, "t.players?.length===1")
        for i, spot in enumerate(spots):
            find(host, spot)
            if not i:
                shot(host, 'firework-find')
            host.keyboard.press('e')
            until(host, f"s.food.held==='{spot['id']}'")
            until(guest, f"t.players[0].food==='{spot['id']}'")
            # The next one is another day's.
            host.wait_for_function("()=>{const d=document.querySelector('#shopDoor');return d.hidden||!d.innerText.includes('Взять ракету «')}")
        print('Every rare rocket of the day was found', flush=True)
        # The same ones are still there for the friend, on a touchscreen.
        for spot in spots[:2]:
            find(guest, spot)
            guest.locator('#shopDoor').tap()
            until(guest, f"s.food.held==='{spot['id']}'")
        # A little apart on the stadium, facing the same way.
        go(guest, open_x + 5, open_z + 9, 0, -52)
        go(host, open_x + 2.5, open_z + 5, 148, 5)
        host.wait_for_timeout(700)
        shot(host, 'firework-friend')
        go(host, open_x, open_z, 0, 20)
        shot(host, 'firework-hand')
        for i, spot in enumerate(reversed(spots)):
            if i:
                # The number draws or stows the pictured rocket. Brackets
                # cycle through the remaining rockets in that same pocket.
                take(host, 'rares')
                until(host, "s.food.held?.startsWith('raketa-')")
                for _ in range(len(spots) - i - 1):
                    if state(host)['food']['held'] == spot['id']:
                        break
                    host.keyboard.press(']')
            until(host, f"s.food.held==='{spot['id']}'")
            host.mouse.click(560, 340)
            until(host, f"s.fireworks.planted.length===1&&s.fireworks.planted[0].rare==={spot['rare']}&&!s.food.held")
            until(guest, f"t.players[0].planted?.[0]?.rare==={spot['rare']}")
            host.wait_for_timeout(500)
            burst(host, guest, spot, spot['id'], lambda: host.mouse.click(560, 340))
        go(guest, open_x + 5, open_z + 9, 0, 20)
        guest.touchscreen.tap(195, 330)
        until(guest, f"s.fireworks.planted[0]?.rare==={spots[1]['rare']}&&!s.food.held")
        go(host, open_x, open_z + 20, 0, -52)
        until(guest, "!s.fireworks.active.length")
        burst(guest, host, spots[1], 'from-phone', lambda: guest.touchscreen.tap(195, 330))
        assert not errors, errors
        print('Rare fireworks passed', flush=True)
    except Exception:
        print('errors', errors[:3], flush=True)
        for i, page in enumerate(pages):
            if not page.is_closed():
                print(json.dumps({k: state(page)[k] for k in ('fireworks', 'food')})[:900], flush=True)
                shot(page, 'firework-failed' + str(i))
        raise
    finally:
        for p in pages:
            p.context.browser.close()


def popper_walk():
    """A computer and a phone pop a party popper at each other, and the paper stays on the friend."""
    pages = []
    popped = lambda page: state(page)['poppers']['popped']
    try:
        host = open_game(base + '?season=winter&time=evening&sky=clear#walk=61.12224616,29.88216738,0,3,60', motion='no-preference', bag='{"food":{"hlopushka":2}}')
        pages.append(host)
        host.click('#together')
        host.click('#hostWalk')
        host.wait_for_selector('#inviteLink')
        link = host.input_value('#inviteLink')
        host.click('#dismiss')
        guest = open_game(link, True, motion='no-preference', bag='{"food":{"hlopushka":1}}')
        pages.append(guest)
        guest.locator('#joinWalk').tap()
        for p in pages:
            until(p, "t.players?.length===1")
        # Face to face on the snow, two and a half metres apart.
        guest.evaluate("location.hash='walk=61.12226861,29.88216738,180,3,60'")
        until(host, "Math.hypot(t.players[0].x-s.x,t.players[0].z-s.z)<3")
        take(host, 'hlopushka')
        until(host, "s.food.held==='hlopushka'")
        guest.locator('#bagButton').tap()
        guest.locator('#belt [data-item=hlopushka]').tap()
        until(guest, "s.food.held==='hlopushka'")
        for p in pages:
            until(p, "t.players[0].food==='hlopushka'")
        host.mouse.click(560, 340)
        until(host, "s.poppers.popped===1")
        until(guest, "s.poppers.popped===1")
        guest.wait_for_timeout(250)
        shot(guest, 'popper-friend')
        until(host, "s.poppers.dusted>3")
        guest.touchscreen.tap(195, 330)
        until(guest, "s.poppers.popped===2")
        until(host, "s.poppers.popped===2")
        host.wait_for_timeout(250)
        shot(host, 'popper-phone')
        until(guest, "s.poppers.dusted>3")
        # The last one leaves the empty tube, and the friend sees that too.
        until(guest, "s.food.held==='rest-hlopushka'")
        until(host, "t.players[0].food==='rest-hlopushka'")
        until(host, "s.food.held==='hlopushka'&&s.food.bag.hlopushka===1")
        assert popped(host) == popped(guest) == 2
        assert not errors, errors
        print('Party poppers passed', flush=True)
    except Exception:
        for i, p in enumerate(pages):
            shot(p, 'popper-failure-' + str(i))
            now = state(p)
            print(i, now['poppers'], now['food'], str(now['together'])[:900], flush=True)
        print(errors, flush=True)
        raise
    finally:
        for p in pages:
            p.context.browser.close()


def snowman_walk():
    """A computer and a phone roll three balls on the lawn by the school, lift the heavy one together and dress the snowman. It is there for both after a refresh."""
    pages = []
    snowy = '?season=winter&time=daytime&sky=clear#walk='
    place = lambda x, z, bearing, tilt: f'{61.123 - z / 111430:.7f},{29.86 + x / 53890:.7f},{bearing:.2f},{tilt},65'
    def go(page, x, z, bearing, tilt):
        page.evaluate("at=>{location.hash='walk='+at}", place(x, z, bearing, tilt))
        until(page, f"Math.hypot(s.x-({x}),s.z-({z}))<.3")
        page.wait_for_timeout(350)
    def door(page, words):
        page.wait_for_function("words=>{const d=document.querySelector('#shopDoor');return !d.hidden&&d.innerText.includes(words)}", arg=words)
    def press(page):
        page.locator('#shopDoor').tap() if page is guest else page.keyboard.press('e')
    def heaps(page):
        return state(page)['snowmen']['list']
    def heap(page, id):
        return next(h for h in heaps(page) if h['id'] == id)
    def bearing(a, b):
        return math.degrees(math.atan2(b['x'] - a['x'], a['z'] - b['z'])) % 360
    def start(page, x, z, towards):
        go(page, x, z, towards, 42)
        until(page, "s.snow.action==='scoop'")
        page.touchscreen.tap(195, 330) if page is guest else page.mouse.click(560, 340)
        door(page, 'Катить ком')
        press(page)
        until(page, "s.snowmen.rolling?.leads")
        return state(page)['snowmen']['rolling']['id']
    def push(page, done, seconds=30):
        page.keyboard.down('w')
        try:
            page.wait_for_function("()=>{const s=JSON.parse(render_game_to_text()),m=s.snowmen,t=s.together;return " + done + "}", timeout=seconds * 1000)
        finally:
            page.keyboard.up('w')
    def let_go(page):
        door(page, 'Отпустить')
        press(page)
        until(page, "!s.snowmen.rolling")
        page.wait_for_timeout(400)
    def behind(page, ball, target, side=0):
        """Stand where it can be pushed towards the target, or at the shoulder of whoever does."""
        a = math.radians(bearing(ball, target)) + side
        far = ball['balls'][0] + .55
        x, z = ball['x'] - far * math.sin(a), ball['z'] + far * math.cos(a)
        go(page, x, z, bearing({'x': x, 'z': z}, ball), 38)
    def same():
        for _ in range(40):
            a, b = [[{k: v for k, v in h.items()} for h in heaps(p)] for p in pages]
            if a == b:
                return a
            host.wait_for_timeout(100)
        raise AssertionError((a, b))
    try:
        # Start on the powder just west of the packed path.
        host = open_game(base + snowy + place(1021.5, -349, 0, 42), motion='no-preference', bag='{"food":{"carrot":4,"tarelka":1}}')
        pages.append(host)
        guest = None
        host.click('#together')
        host.click('#hostWalk')
        host.wait_for_selector('#inviteLink')
        link = host.input_value('#inviteLink')
        host.click('#dismiss')
        guest = open_game(link, True, motion='no-preference', bag='{"food":{"carrot":4,"alenka":4}}')
        pages.append(guest)
        guest.locator('#joinWalk').tap()
        for p in pages:
            until(p, "t.players?.length===1")
        # A ball stops at a person's feet, and goes on when they step aside.
        low = start(host, 1021.5, -349, 0)
        go(guest, 1021.5, -352, 180, 20)
        push(host, "s.z<-350&&Math.hypot(t.players[0].x-s.x,t.players[0].z-s.z)<1.6")
        host.keyboard.down('w')
        host.wait_for_timeout(700)
        host.keyboard.up('w')
        assert heap(host, low)['z'] > -351.9, heap(host, low)
        go(guest, 1025.5, -352, 250, 20)
        # The big one, which the phone helps to push.
        push(host, "m.rolling.r>.3")
        until(guest, f"s.snowmen.list.some(h=>h.id==={low}&&h.by[0]===0)")
        ball, me = heap(host, low), state(host)
        go(guest, me['x'] + .7, me['z'], bearing({'x': me['x'] + .7, 'z': me['z']}, ball), 30)
        door(guest, 'Помочь катить')
        press(guest)
        until(host, "s.snowmen.rolling.crew===2")
        host.keyboard.down('w')
        host.wait_for_timeout(1500)
        shot(guest, 'snowman-side-by-side')
        host.keyboard.up('w')
        push(host, "m.rolling.r>.36")
        print('Pushed together', heap(host, low), flush=True)
        let_go(host)
        # Whoever helped has it alone now, or has lost hold of it if they were a step behind.
        guest.wait_for_timeout(600)
        if state(guest)['snowmen']['rolling']:
            let_go(guest)
        until(host, "s.snowmen.list[0].by.every(n=>n<0)")
        base_ball = same()[0]
        # The phone rolls the middle one. It is too heavy for one.
        from_ = {'x': base_ball['x'] - 1.5, 'z': base_ball['z'] + 11.6}
        middle = start(guest, from_['x'], from_['z'], bearing(from_, base_ball))
        go(host, base_ball['x'] + 2.4, base_ball['z'] + 2, 200, 14)
        guest.keyboard.down('w')
        until(guest, "s.snowmen.rolling?.r>.24")
        shot(host, 'snowman-phone-rolls')
        push(guest, "/сверху/.test(document.querySelector('#shopDoor').innerText)")
        assert .3 < heap(guest, middle)['balls'][0] < .33, heaps(guest)
        press(guest)
        guest.wait_for_function("()=>document.body.innerText.includes('Тяжёлый')")
        me, ball = state(guest), heap(guest, middle)
        at = {'x': me['x'] + .6 * math.cos(math.radians(me['heading'])), 'z': me['z'] + .6 * math.sin(math.radians(me['heading']))}
        # The two balls touch, so the one in the friend's hands is looked at squarely.
        go(host, at['x'], at['z'], bearing(at, ball), round(math.degrees(math.atan2(1.4, math.dist((at['x'], at['z']), (ball['x'], ball['z']))))))
        door(host, 'Помочь катить')
        press(host)
        until(guest, "s.snowmen.rolling.crew===2")
        shot(host, 'snowman-lift')
        press(guest)
        until(host, "s.snowmen.list.length===1&&s.snowmen.list[0].balls.length===2")
        same()
        print('Lifted together', heaps(host), flush=True)
        # The head is light enough for one.
        from_ = {'x': base_ball['x'] + 1.3, 'z': base_ball['z'] + 5}
        top = start(host, from_['x'], from_['z'], bearing(from_, base_ball))
        push(host, "m.rolling.r>.2")
        let_go(host)
        behind(host, heap(host, top), base_ball)
        door(host, 'Катить ком')
        press(host)
        until(host, "s.snowmen.rolling?.leads")
        push(host, "!m.rolling||/сверху/.test(document.querySelector('#shopDoor').innerText)")
        press(host)
        until(guest, "s.snowmen.list.length===1&&s.snowmen.list[0].balls.length===3")
        man = same()[0]
        # A nose from a pocket on the phone, a held hat from the computer.
        front = {'x': man['x'] + .5, 'z': man['z'] + 1.25}
        go(guest, front['x'], front['z'], bearing(front, man), 0)
        guest.locator('#bagButton').tap()
        guest.locator('#belt [data-item=alenka]').tap()
        until(guest, "s.food.held==='alenka'")
        door(guest, 'Приделать нос')
        press(guest)
        until(host, "s.snowmen.list[0].nose===1")
        until(guest, "!s.food.bag.carrot && s.food.held==='alenka' && s.food.left===4")
        # Keep both visitors on the open side of the trees.
        go(guest, man['x'] + 2.4, man['z'] + 2, 200, 14)
        go(host, front['x'], front['z'], bearing(front, man), 2)
        take(host, 'tarelka')
        until(host, "s.food.held==='tarelka'")
        door(host, 'Надеть на голову')
        press(host)
        until(guest, "s.snowmen.list[0].hat===2")
        finished = same()
        go(host, man['x'] + .6, man['z'] + 3.2, bearing({'x': man['x'] + .6, 'z': man['z'] + 3.2}, man), 2)
        shot(host, 'snowman-finished')
        for page in (guest, host):
            page.reload(timeout=120000)
            loaded(page)
            for p in pages:
                until(p, "t.status==='connected'&&t.players?.length===1&&s.snowmen.list.length===1")
            assert same() == finished
        assert not errors, errors
        print('A snowman together passed', flush=True)
    except Exception:
        for i, p in enumerate(pages):
            shot(p, 'snowman-failure-' + str(i))
            now = state(p)
            print(i, now['x'], now['z'], now['heading'], now['snowmen'], p.inner_text('#shopDoor'), now['food'], str(now['together'])[:500], flush=True)
        print(errors, flush=True)
        raise
    finally:
        for p in pages:
            p.context.browser.close()


def music_walk():
    """A computer brings the cassette player to the beach, and a phone and a third player hear the
    same tape. It goes on when a page is loaded anew, and when whoever carries it or leads the walk goes."""
    pages = []
    def spot(x, z, to, tilt):
        return f"walk={61.123 - z / 111430:.8f},{29.86 + x / 53890:.8f},{math.degrees(math.atan2(to[0] - x, z - to[1])) % 360:.2f},{tilt},66"
    def stand(page, *where):
        page.evaluate("hash=>{location.hash=hash}", spot(*where))
    def music(page):
        return state(page)['music']
    def beside(page):
        """Walk up to the player on the sand and look at its handle."""
        x, y, z = music(page)['place']
        stand(page, x + 1, z - .3, (x, z), 50)
        page.wait_for_timeout(300)
        # The walk may have begun a little to the side.
        me = state(page)
        stand(page, me['x'], me['z'], (x, z), round(math.degrees(math.atan2(1.36, math.dist((me['x'], me['z']), (x, z)))), 1))
        until(page, "s.music.offer==='take'")
    def same(*those, tape, by, playing=True):
        """The same tape at the same second, in the same hands or at the same place."""
        for p in those:
            until(p, f"s.music.tape==={tape}&&s.music.playing==={json.dumps(playing)}&&s.music.by==={json.dumps(by)}")
        # All pages are asked at nearly the same moment, and once more if a slow one held up the round.
        for _ in range(6):
            heard = [music(p) for p in those]
            if max(m['at'] for m in heard) - min(m['at'] for m in heard) <= 1:
                break
        else:
            raise AssertionError(heard)
        for m in heard[1:]:
            assert math.dist(m['place'], heard[0]['place']) < (1 if by is not None else .05), heard
        return heard[0]
    def reload(page):
        page.reload(timeout=120000)
        loaded(page)
        for p in pages:
            until(p, f"t.status==='connected' && t.players?.length==={len(pages) - 1}")
    try:
        # In front of the desk in the flat, with two more cassettes in the bag.
        host = open_game(base + '?lang=en&season=summer&time=daytime&sky=clear#walk=61.12213793,29.88254999,259.1,40,66,25', motion='no-preference', bag='{"food":{"tape-waltz":1,"tape-dance":1}}')
        pages.append(host)
        host.click('#together')
        host.click('#hostWalk')
        host.wait_for_selector('#inviteLink')
        link = host.input_value('#inviteLink')
        host.click('#dismiss')
        guest = open_game(link, True, motion='no-preference')
        pages.append(guest)
        guest.locator('#joinWalk').tap()
        for p in pages:
            until(p, "t.players?.length===1")
        until(host, "s.music.offer==='take'")
        host.keyboard.press('e')
        until(host, "s.food.held==='magnitofon'")
        until(guest, "s.music.by===0&&t.players[0].food==='magnitofon'")
        # On the sand, a few steps apart. The friend sees it in the hand.
        x, z = -828, -1515.5
        stand(host, x, z, (x - 8, z + 20), -4)
        stand(guest, x - 1.6, z + 2.4, (x, z), 8)
        until(host, "Math.hypot(t.players[0].x-s.x,t.players[0].z-s.z)<4")
        host.mouse.click(560, 340)
        same(host, guest, tape=0, by=0)
        shot(guest, 'music-carried')
        # Another cassette: look through them, choose, and it is put in before the friend's eyes.
        host.keyboard.press('k')
        until(host, "s.music.stage==='look'&&s.music.choosing===1")
        host.keyboard.press('ArrowRight')
        until(host, "s.music.choosing===2")
        host.wait_for_timeout(500)
        shot(host, 'music-choose')
        host.mouse.click(560, 340)
        until(guest, "s.music.swap>0&&!s.music.playing")
        host.wait_for_timeout(1100)
        shot(host, 'music-insert')
        shot(guest, 'music-friend-inserts')
        same(host, guest, tape=2, by=0)
        until(host, "!s.music.stage")
        # Put away it plays on in the bag, and P stops it there for everybody.
        take(host, 'magnitofon')
        until(host, "!s.food.held")
        same(host, guest, tape=2, by=0)
        host.keyboard.press('p')
        until(guest, "s.music.by===0&&!s.music.playing")
        assert not state(host)['food']['held']
        host.keyboard.press('p')
        same(host, guest, tape=2, by=0)
        take(host, 'magnitofon')
        until(host, "s.food.held==='magnitofon'")
        host.mouse.click(560, 340, button='right')
        same(host, guest, tape=2, by=None)
        assert not music(guest)['home']
        shot(host, 'music-beach')
        print('Carried, changed and put down together', flush=True)
        # Somebody joins in the middle of the tape.
        late = open_game(link, motion='no-preference')
        pages.append(late)
        late.click('#joinWalk')
        for p in pages:
            until(p, "t.players?.length===2")
        same(host, guest, late, tape=2, by=None)
        print('A late joiner hears the same place on the tape', flush=True)
        # The phone takes it with a tap, and its page is loaded anew with the player in the hand.
        beside(guest)
        guest.locator('#shopDoor').tap()
        until(guest, "s.food.held==='magnitofon'")
        same(host, guest, late, tape=2, by=1)
        reload(guest)
        same(host, guest, late, tape=2, by=1)
        until(guest, "s.food.held==='magnitofon'")
        print('It is still in the hand after a refresh', flush=True)
        reload(host)
        same(host, guest, late, tape=2, by=1)
        print('It plays on after the host has refreshed', flush=True)
        # Whoever carries it leaves, and it stands there for the others.
        guest.locator('#together').tap()
        guest.locator('#leaveWalk').tap()
        guest.context.browser.close()
        pages.remove(guest)
        same(host, late, tape=2, by=None)
        assert not music(late)['home']
        # The host goes too, and the last one leads on and can take it.
        host.click('#together')
        host.click('#leaveWalk')
        until(host, "t.status==='idle'")
        host.wait_for_timeout(1500)
        host.context.browser.close()
        pages.remove(host)
        late.set_default_timeout(75000)
        until(late, "t.host&&!t.players?.length")
        now = music(late)
        assert now['tape'] == 2 and now['by'] is None and not now['home'], now
        beside(late)
        late.keyboard.press('e')
        until(late, "s.food.held==='magnitofon'")
        assert not errors, errors
        print('Shared music passed', flush=True)
    except Exception:
        for i, p in enumerate(pages):
            shot(p, 'music-failure-' + str(i))
            now = state(p)
            print(i, now['music'], now['food'], now.get('x'), now.get('z'), str(now['together'])[:700], flush=True)
        print(errors, flush=True)
        raise
    finally:
        for p in pages:
            p.context.browser.close()


def sledding_walk():
    """Use --sledding to ride a sled and two discs. Add --pocket-disc to join with E."""
    pages = []
    top, behind = '61.114797541,29.879224346,231.08', '61.114803460,29.879239506,231.08'
    def riding(page):
        return state(page)['sledding']['riding']
    def close(driver, passenger, far):
        # Reading the other profile can take several frames downhill.
        # Bracket its position with the driver's path during that read.
        first, rider, last = state(driver), state(passenger), state(driver)
        dx, dz = last['x'] - first['x'], last['z'] - first['z']
        x, z = rider['x'] - first['x'], rider['z'] - first['z']
        along = (x * dx + z * dz) / (dx * dx + dz * dz) if dx or dz else 0
        t = min(1, max(0, along))
        gap = math.hypot(x - t * dx, z - t * dz)
        assert gap < far, (gap, x, z, dx, dz)
        # Check the actual seat and the length of the grip in each scene.
        for scene, driving in ((first, True), (rider, False), (last, True)):
            ride, sleds = scene['sledding']['riding'], scene['sledding']['sleds']
            assert ride['own'] == driving, ride
            if driving and not ride['disc']:
                continue
            other = next(p for p in sleds if p['key'] != 'me' and p['ridden'])
            lead, tail = (next(p for p in sleds if p['key'] == 'me'), other) if driving else (other, scene)
            offset = .16 if ride['disc'] else .37
            x = tail['x'] - lead['x'] - offset * math.sin(lead['yaw'])
            z = tail['z'] - lead['z'] - offset * math.cos(lead['yaw'])
            reach = math.hypot(x, z)
            if ride['disc']:
                assert abs(reach - .43) < .01, (ride, reach)
            else:
                assert reach < .01, (ride, reach)
    try:
        season = '?season=winter&time=daytime&sky=clear'
        host = open_game(base + season + '#walk=' + top + ',10,66', bag='{"food":{"ledyanka":1,"sanki":1}}')
        pages.append(host)
        host.click('#together')
        host.click('#hostWalk')
        host.wait_for_selector('#inviteLink')
        link = host.input_value('#inviteLink')
        host.click('#dismiss')
        guest = open_game(link, True, bag='{"food":{"ledyanka":1}}')
        pages.append(guest)
        guest.locator('#joinWalk').tap()
        for p in pages:
            until(p, "t.players?.length===1")
        guest.evaluate("location.hash='walk=" + behind + ",24,66'")
        until(host, "Math.hypot(t.players[0].x-s.x,t.players[0].z-s.z)<1.6")
        host.mouse.move(560, 320)
        host.mouse.click(560, 320)
        take(host, 'sanki')
        until(host, "s.sledding.sleds.length")
        assert state(host)['sledding']['sleds'][0]['make'] == 'sanki'
        host.mouse.click(560, 320)
        until(host, "s.sledding.riding?.own && !s.sledding.riding.disc")
        guest.wait_for_function("document.querySelector('#shopDoor').innerText.includes('Сесть сзади')")
        guest.locator('#shopDoor').tap()
        until(host, "s.sledding.train.length===1")
        until(guest, "s.sledding.riding.at===0 && !s.sledding.riding.own")
        shot(guest, 'sledding-behind')
        host.mouse.click(560, 320)
        until(guest, "s.sledding.riding.speed>2.5")
        close(host, guest, 1.2)
        shot(guest, 'sledding-ride')
        # Whoever sits behind can stop it.
        guest.keyboard.down('s')
        until(host, "s.sledding.riding.speed<.1")
        guest.keyboard.up('s')
        print('Two rode one sled, and the phone braked', flush=True)
        for p in pages:
            p.evaluate("document.querySelector('#shopDoor').click()")
            until(p, "!s.sledding.riding")
        # Now the phone goes first, on a disc.
        guest.evaluate("location.hash='walk=" + top + ",11,66'")
        for n in range(6):
            if not guest.locator('#belt.show').count():
                guest.evaluate("document.querySelector('#bagButton').click()")
            try:
                guest.locator('#belt [data-item=ledyanka]').tap(timeout=6000)
                break
            except TimeoutError:
                assert n < 5, 'the disc could not be tapped'
        guest.touchscreen.tap(200, 330)
        until(guest, "s.sledding.riding?.disc && s.sledding.riding.own")
        host.evaluate("location.hash='walk=" + behind + ",23,66'")
        # E can offer the disc while it is still in a pocket. A mouse
        # click uses the item in hand, which may still be the wooden sled.
        pocket = '--pocket-disc' in sys.argv
        if pocket:
            until(host, "s.phone.held==='sanki'")
        else:
            if state(host)['phone']['held'] != 'ledyanka':
                take(host, 'ledyanka')
            until(host, "s.phone.held==='ledyanka'")
        host.wait_for_function("document.querySelector('#shopDoor:not([hidden])')?.innerText.includes('Прицепиться сзади')")
        if pocket:
            host.keyboard.press('e')
        else:
            host.mouse.click(560, 320)
        until(host, "s.phone.held==='ledyanka' && s.sledding.riding?.disc && !s.sledding.riding.own")
        until(guest, "s.sledding.train.length===1")
        guest.touchscreen.tap(200, 330)
        until(host, "s.sledding.riding.speed>2.5 && !s.sledding.riding.own")
        close(guest, host, 1.5)
        shot(host, 'sledding-train')
        host.mouse.click(560, 320)
        until(host, "s.sledding.riding.own")
        until(guest, "s.sledding.train.length===0 && s.sledding.riding.own")
        print('They held on in a train and let go', flush=True)
        assert not errors, errors
    except Exception:
        for i, p in enumerate(pages):
            shot(p, 'sledding-failure-' + str(i))
            now = state(p)
            print(i, now['sledding'], str(now['together'])[:900], flush=True)
        print(errors, flush=True)
        raise
    finally:
        for p in pages:
            p.context.browser.close()


def group_walk():
    pages = []
    def count(page, n):
        until(page, f"t.status==='connected' && t.players?.length==={n-1}")
        assert len({p['slot'] for p in state(page)['together']['players']}) == n-1

    try:
        host = open_game(base+'#walk=61.124382,29.88147,90')
        pages.append(host)
        host.click('#settings')
        host.click('#language')
        host.click('#together')
        host.click('#hostWalk')
        host.wait_for_selector('#inviteLink')
        link = host.input_value('#inviteLink')
        host.click('#dismiss')
        for slot in range(1, 4):
            page = open_game(base if standalone else link, slot == 3)
            pages.append(page)
            if standalone:
                page.click('#together')
                page.fill('#invitation', link)
            page.click('#joinWalk')
            for member in pages:
                count(member, len(pages))
            assert state(page)['together']['slot'] == slot
            print('Walkers connected', len(pages), flush=True)
            if slot == 1:
                host.click('#together')
                assert host.input_value('#inviteLink') == link
                host.click('#dismiss')
        start = [state(p) for p in pages]
        for i, s in enumerate(start):
            assert all(dist(s, other) > 0.9 for other in start[:i])
            for mate in s['together']['players']:
                assert mate['slot'] != i and dist(mate, start[mate['slot']]) < .03
        shot(host, 'four-host')
        shot(pages[3], 'four-mobile')
        host.click('[data-mode=map]')
        until(host, "s.mode==='map'")
        step(pages[1], 's', 440)
        for p in (host, pages[2], pages[3]):
            until(p, f"Math.abs(t.players.find(p=>p.slot===1).x-({start[1]['x']}))>.3")
        shot(host, 'four-map')
        host.click('[data-mode=walk]')
        # A moving guest offers their shoulders and stands up again. Check
        # both directions of the threshold on the host and both other guests.
        mover = pages[1]
        mover.keyboard.down('w')
        try:
            mover.keyboard.down('c')
            mover.evaluate('advanceTime(200)')
            for p in (host, pages[2], pages[3]):
                until(p, 't.players.find(p=>p.slot===1).crouch>=.55')
            mover.keyboard.up('c')
            mover.evaluate('advanceTime(200)')
            for p in (host, pages[2], pages[3]):
                until(p, 't.players.find(p=>p.slot===1).crouch<.55')
        finally:
            mover.keyboard.up('c')
            mover.keyboard.up('w')
        print('All three partners saw the crouch and release', flush=True)
        pages[1].keyboard.press('v')
        for p in (host, pages[2], pages[3]):
            until(p, 't.friendWaving')
        pages[2].click('#season')
        pages[2].click('[data-time=evening]')
        for p in pages:
            until(p, "s.timeOfDay==='evening'")
        print('Movement, map, waves and shared conditions passed', flush=True)
        pages[3].click('#together')
        # The list says who is here and how far off. Getting there is up to the walker.
        assert pages[3].locator('.companion').count() == 4 and not pages[3].locator('.companion button').count()
        shot(pages[3], 'four-list')
        pages[3].click('#dismiss')
        pages[2].click('#together')
        pages[2].click('#leaveWalk')
        for p in (host, pages[1], pages[3]):
            count(p, 3)
            assert all(mate['slot'] != 2 for mate in state(p)['together']['players'])
        pages[2].click('#together')
        pages[2].fill('#invitation', link)
        pages[2].click('#joinWalk')
        for p in pages:
            count(p, 4)
        host.evaluate('document.exitPointerLock()')
        until(host, '!s.mouseLocked')
        host.click('#together')
        shot(host, 'four-full')
        host.click('#endWalk')
        for p in pages[1:]:
            until(p, "t.status!=='connected' && !t.friend")
        assert not errors, errors
        print('Departure, rejoin and end passed',flush=True)
    except Exception:
        print('errors', errors[:3], flush=True)
        for i, page in enumerate(pages):
            if page.is_closed():
                continue
            t = state(page)['together']
            print('status', i, t['status'], len(t.get('players', [])), flush=True)
            shot(page,'four-failed'+str(i))
        raise
    finally:
        for p in pages:
            p.context.browser.close()


with sync_playwright() as pw:
    if '--playground' in sys.argv:
        playground_walk()
        sys.exit(0)
    if '--gestures' in sys.argv:
        gesture_walk()
        sys.exit(0)
    if '--handoff' in sys.argv:
        handoff_walk()
        sys.exit(0)
    if '--refresh' in sys.argv:
        refresh_walk()
        sys.exit(0)
    if '--fishing' in sys.argv or '--ice' in sys.argv:
        fishing_walk('--ice' in sys.argv)
        sys.exit(0)
    if '--leaf' in sys.argv:
        leaf_walk()
        sys.exit(0)
    if '--fireworks' in sys.argv:
        firework_walk()
        sys.exit(0)
    if '--pigeons' in sys.argv:
        pigeon_walk()
        sys.exit(0)
    if '--poppers' in sys.argv:
        popper_walk()
        sys.exit(0)
    if '--snowman' in sys.argv:
        snowman_walk()
        sys.exit(0)
    if '--music' in sys.argv:
        music_walk()
        sys.exit(0)
    if '--sledding' in sys.argv:
        sledding_walk()
        sys.exit(0)
    if '--summits' in sys.argv:
        summit_walk()
        sys.exit(0)
    if '--water' in sys.argv:
        water_walk()
        sys.exit(0)
    if '--group' in sys.argv:
        group_walk()
        sys.exit(0)
    host=open_game(base+'#walk=61.124382,29.88147,90')
    guest=None
    try:
        host.click('#settings')
        host.click('#language')
        for width in (768, 900, 1024, 1200, 1240, 1280, 1440, 1120):
            host.set_viewport_size({'width':width,'height':695})
            overlap=host.evaluate("""()=>{let nav=document.querySelector('nav').getBoundingClientRect()
            return [...document.querySelectorAll('#tools button,#brand')].filter(b=>{const r=b.getBoundingClientRect()
              return r.width>0&&r.right>nav.left&&r.left<nav.right&&r.y<nav.bottom&&r.bottom>nav.top}).map(b=>b.id)}""")
            assert not overlap, (width, overlap)
        assert host.locator('#wave').is_hidden()
        host.click('#together')
        shot(host,'open')
        assert '0.peerjs.com' not in sockets
        host.click('#hostWalk')
        host.wait_for_selector('#inviteLink')
        link=host.input_value('#inviteLink')
        assert ('#together=K1-' in link and not standalone) or (standalone and link.startswith('K1-'))
        assert 'file:' not in link
        host.click('#dismiss')
        step(host,'d',210)
        print('host waiting', flush=True)
        guest=open_game(base if standalone else link,True)
        # Opening the link connects nothing yet. A host PeerJS refuses keeps knocking.
        assert sockets.count('0.peerjs.com')==1 or '--without-peerjs' in sys.argv
        if standalone:
            guest.click('#together')
            guest.fill('#invitation',link)
        guest.click('#joinWalk')
        until(host,"t.status==='connected'&&!!t.friend")
        until(guest,"t.status==='connected'&&!!t.friend")
        host.wait_for_timeout(750)
        h,g=state(host),state(guest)
        assert 1.0 < dist(h,g) < 4 and dist(h['together']['friend'],g)<.02
        assert dist(g['together']['friend'],h)<.02 and g['mode']==h['mode']=='walk'
        assert dist(h,{'x':(29.88147-29.86)*53890,'z':(61.123-61.124382)*111430})>.15
        print('joined at distance',dist(h,g),flush=True)
        shot(host,'host')
        shot(guest,'guest')
        host.keyboard.press('v')
        until(guest,"t.friendWaving")
        guest.wait_for_selector('#walkFriend.reply')
        shot(guest, 'wave')
        guest.locator('#wave').tap()
        until(host,"t.friendWaving")
        assert dist(state(host),h)<.02 and dist(state(guest),g)<.02
        for page in (host,guest):
            page.evaluate('advanceTime(2200)')
            until(page,"!t.waving&&!t.friendWaving")
        for page in (host,guest):
            until(page,"s.phone.earned.includes('waves')")
        shot(host,'after-wave')

        # An empty hand points: a click for one, a tap on the spot for the other.
        def same_spot(page, friend, slot):
            until(page, "s.pointing.marks.some(m=>m.who==='me')")
            until(friend, f"s.pointing.marks.some(m=>m.who==={slot})")
            mine = next(m for m in state(page)['pointing']['marks'] if m['who']=='me')
            theirs = next(m for m in state(friend)['pointing']['marks'] if m['who']==slot)
            assert all(abs(mine[k]-theirs[k]) < .001 for k in 'xyz'), (mine, theirs)
            return mine
        if not state(host)['mouseLocked']:
            host.mouse.click(560, 347)
            until(host, 's.mouseLocked')
        host.mouse.click(560, 347)
        same_spot(host, guest, 0)
        shot(guest, 'pointing-host')
        guest.touchscreen.tap(120, 300)
        left = same_spot(guest, host, 1)
        shot(host, 'pointing-guest')
        guest.wait_for_timeout(200)
        guest.touchscreen.tap(270, 300)
        guest.wait_for_timeout(200)
        assert dist(same_spot(guest, host, 1), left) > .05
        for page in (host, guest):
            page.evaluate('advanceTime(3200)')
            until(page, '!s.pointing.marks.length')
        host.evaluate('document.exitPointerLock()')
        until(host, '!s.mouseLocked')
        print('Pointing passed', flush=True)
        host.click('[data-mode=map]')
        until(host,"s.mode==='map'")
        assert host.locator('#wave').is_hidden()
        step(guest,'a',360)
        until(host,"Math.hypot(t.friend.x-"+str(g['x'])+", t.friend.z-("+str(g['z'])+"))>.32")
        assert state(guest)['mode']=='walk'
        assert dist(state(guest)['together']['friend'],h)<.02
        shot(host,'map')
        host.click('[data-mode=walk]')
        assert dist(state(host),h)<.02
        host.keyboard.down('c')
        host.evaluate('advanceTime(320)')
        until(guest,"t.friend.crouch>.6")
        host.keyboard.up('c')
        step(host,'s',560)
        until(guest,"Math.hypot(t.friend.x-"+str(h['x'])+",t.friend.z-("+str(h['z'])+"))>.5")
        assert dist(state(guest),g)>.32
        guest.click('#together')
        shot(guest,'companions')
        assert not guest.locator('.companion button').count()
        guest.click('#dismiss')

        # Approach the same spot. The second walker should sit alongside the first.
        for page in (host, guest):
            page.evaluate("location.hash='walk=61.12383367,29.88747387,31.513,34,62'")
            until(page, "s.canSit")
        host.keyboard.press('e')
        until(guest, "Number.isFinite(t.friend?.seatYaw)")
        guest.wait_for_timeout(450)
        shot(guest, 'seated-host')
        host.keyboard.press('v')
        until(guest,"t.friendWaving&&Number.isFinite(t.friend?.seatYaw)")
        assert state(host)['seated']
        shot(guest, 'seated-wave')
        # The free place goes first, with a friend in view and food in hand.
        until(guest, "!t.friendWaving")
        take(guest, 'alenka')
        until(host, "!!t.friend?.food")
        guest.locator('#shopDoor.bench').tap()
        until(host, "Number.isFinite(t.friend?.seatYaw)")
        assert 0.5 < dist(state(host), state(guest)) < 1
        for page in (host, guest):
            until(page, "s.phone.earned.includes('sideBySide')")
        # Both have something without getting up.
        take(host, 'alenka')
        until(guest, "!!t.friend?.food")
        for page, friend in ((host, guest), (guest, host)):
            before = state(page)['food']
            touch = page.context.new_cdp_session(page) if page == guest else None
            if touch:
                touch.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': 195, 'y': 330}]})
            else:
                page.mouse.move(560, 300)
                page.mouse.down()
            until(friend, "t.friend?.eating&&Number.isFinite(t.friend.seatYaw)")
            if touch:
                shot(page, 'seated-meal')
                touch.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            else:
                page.mouse.up()
            until(page, "!s.food.eating")
            after = state(page)
            assert after['seated'] and after['food']['goes'] > before['goes'], after['food']
        for page in (host, guest):
            while state(page)['food']['held']:
                take(page, 'alenka')
                page.wait_for_timeout(300)
        print('Seated meal passed', flush=True)
        host.keyboard.press('Space')
        until(guest, "t.friend && t.friend.seatYaw===undefined")
        assert state(guest)['seated']
        guest.locator('#shopDoor.seated').tap()
        until(host, "t.friend && t.friend.seatYaw===undefined")
        guest.click('#together')
        guest.click('#leaveWalk')
        until(host,"t.status==='waiting'&&!t.friend")
        assert state(guest)['together']['status']=='idle'
        assert guest.locator('#wave').is_hidden() and host.locator('#wave').is_hidden()
        guest.click('#together')
        guest.fill('#invitation',link)
        guest.click('#joinWalk')
        until(host,"!!t.friend")
        host.evaluate('document.exitPointerLock()')
        until(host, '!s.mouseLocked')
        host.click('#together')
        host.click('#endWalk')
        until(guest,"!t.friend&&t.status!=='connected'")
        guest.click('#together')
        assert guest.locator('#hostWalk').is_visible()
        assert guest.input_value('#invitation')==link.split('#together=')[-1]
        assert not errors, errors
        print('Together passed',flush=True)
    except Exception:
        print('errors',errors[:3],sockets[:6],flush=True)
        for i,page in enumerate([host,guest]):
            if page:
                print('state',state(page)['together'],flush=True)
                shot(page,'failed'+str(i))
        raise
    finally:
        if guest:guest.context.browser.close()
        host.context.browser.close()
