"""Opt-in online smoke test. Connect only two temporary Chrome profiles to each other."""
from pathlib import Path
from urllib.parse import urlsplit
import math
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5177/"
if base.endswith('.html'):
    base = Path(base).resolve().as_uri()
standalone = base.startswith('file:')
errors = []
sockets = []
out = Path('.cache/together')
out.mkdir(exist_ok=True, parents=True)


def open_game(url, mobile=False):
    browser = pw.chromium.launch(channel="chrome", chromium_sandbox=True, headless=True,
        args=['--mute-audio', '--disable-background-timer-throttling'])
    p = browser.new_page(viewport={'width':390,'height':844} if mobile else {'width':1120,'height':695},
        has_touch=mobile, is_mobile=mobile, reduced_motion='reduce', accept_downloads=False)
    p.set_default_timeout(38000)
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
    p.wait_for_selector('#loading', state='detached',timeout=120000)
    return p


def state(page):
    return page.evaluate("JSON.parse(render_game_to_text())")


def until(page, condition):
    page.wait_for_function("()=>{const s=JSON.parse(render_game_to_text()),t=s.together;return "+condition+"}")


def step(page, key, duration=450):
    page.keyboard.down(key)
    page.evaluate("n=>advanceTime(n)",duration)
    page.keyboard.up(key)


def shot(p,name):
    p.screenshot(path=out/(name+'.jpg'),quality=92)


def dist(a,b):
    return math.hypot(a['x']-b['x'],a['z']-b['z'])


with sync_playwright() as pw:
    host=open_game(base+'#walk=61.124382,29.88147,90')
    guest=None
    try:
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
        assert sockets.count('0.peerjs.com')==1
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
        shot(host,'after-wave')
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
        shot(guest,'meet')
        guest.click('#meetFriend')
        assert 1.0<dist(state(guest),state(host))<4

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
        guest.locator('#shopDoor.bench').tap()
        until(host, "Number.isFinite(t.friend?.seatYaw)")
        assert 0.5 < dist(state(host), state(guest)) < 1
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
        host.click('#together')
        host.click('#leaveWalk')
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
