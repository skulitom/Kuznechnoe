"""Opt-in online test of co-op on difficult networks, over the real servers.

Every part opens its own Chrome windows and prints what it measured:
  --joins    a guest gets in with no direct link, and with PeerJS or either MQTT server blocked
  --group    four players on mixed networks play for three minutes (--seconds N for less)
  --servers  the server carrying the play fails, and falls silent
  --returns  a 20 s cut, a refresh and a lost direct link, then a direct link again
  --words    what the Together menu says, in Russian and English

Networks are simulated inside each page. Nothing on this computer is changed.
Pass the address of the site, or https://example.test/Kuznechnoe/ for dist/.
--old=FOLDER holds a build from before play through a server, for a friend who has not reloaded."""
from pathlib import Path
from urllib.parse import urlsplit
import json
import math
import sys
import time
from playwright.sync_api import sync_playwright
from pointer import ignore_real_mouse

flags = [arg for arg in sys.argv[1:] if arg.startswith('--')]
base = next((arg for arg in sys.argv[1:] if not arg.startswith('--')), 'https://example.test/Kuznechnoe/')
option = lambda name, other=None: next((f.split('=', 1)[1] for f in flags if f.startswith(f'--{name}=')), other)
peerjs, hive, emqx = servers = ('0.peerjs.com', 'broker.hivemq.com', 'broker.emqx.io')
out = Path('.cache/network')
out.mkdir(exist_ok=True, parents=True)
errors = []

# Stands between the page and its network. `direct` false leaves the page
# without a single address for a direct link, as strict networks do, and makes
# an open one fall silent. `online` false swallows everything without a word.
# Servers in `down` refuse connections, those in `deaf` never answer, and
# those in `slow` take 16 seconds to let anybody in, as HiveMQ sometimes does.
# Those in `numb` answer, but pass nothing on to the first connection, as EMQX
# has been seen to do.
network = r"""(() => {
  const net = window.testNet = Object.assign({ direct: true, online: true, down: [], deaf: [], slow: [], numb: [] }, SETTINGS)
  const sockets = new Set(), links = new Set()
  net.said = []
  const cut = socket => !net.online || net.deaf.includes(socket.host)
  net.fail = host => {
    net.down.push(host)
    for (const s of [...sockets]) if (s.host === host) s.close()
  }
  net.links = () => [...links].filter(l => l.connectionState === 'connected').length
  const Real = window.WebSocket
  window.WebSocket = class extends Real {
    constructor(url, protocol) {
      const host = new URL(url).hostname, away = net.down.includes(host)
      super(away ? 'wss://' + host + '.blocked.invalid/' : url, protocol)
      this.host = host
      sockets.add(this)
      note('calls ' + host)
      for (const kind of ['open', 'close']) this.addEventListener(kind, () => note(kind + ' ' + host))
      this.addEventListener('close', () => sockets.delete(this))
      for (const kind of ['open', 'message']) this.addEventListener(kind, e => cut(this) && e.stopImmediatePropagation())
      if (net.numb.includes(host)) {
        net.numb = net.numb.filter(h => h !== host)
        this.addEventListener('message', e => {
          if (new Uint8Array(e.data)[0] >> 4 !== 3) return
          note('nothing passed on by ' + host)
          e.stopImmediatePropagation()
        })
      }
      const calledAt = Date.now()
      this.addEventListener('message', e => {
        const early = net.slow.includes(host) && calledAt + 16000 - Date.now()
        if (!(early > 0)) return
        e.stopImmediatePropagation()
        setTimeout(() => this.dispatchEvent(new MessageEvent('message', { data: e.data })), early)
      })
    }
    send(data) { if (!cut(this)) super.send(data) }
  }
  const silent = () => !net.online || !net.direct
  const watch = channel => channel.addEventListener('message', e => silent() && e.stopImmediatePropagation())
  const send = RTCDataChannel.prototype.send
  RTCDataChannel.prototype.send = function (data) { if (!silent()) send.call(this, data) }
  const Link = window.RTCPeerConnection
  window.RTCPeerConnection = class extends Link {
    constructor(config) {
      super({ ...config, ...(silent() && { iceServers: [], iceTransportPolicy: 'relay' }) })
      links.add(this)
      this.addEventListener('datachannel', e => watch(e.channel))
    }
    createDataChannel(...how) {
      const channel = super.createDataChannel(...how)
      watch(channel)
      return channel
    }
  }
  // The last things said through the servers, without steps and addresses.
  const say = (mark, bytes) => {
    const text = new TextDecoder().decode(bytes)
    if (text.includes('"candidate":') || /"m":\["(from . )?\{/.test(text)) return
    net.said.push((Date.now() % 1e6) + ' ' + mark + ' ' + text.replace(/(\d+\.){3}\d+/g, 'x').slice(0, 150))
    if (net.said.length > 150) net.said.shift()
  }
  const note = text => net.said.push((Date.now() % 1e6) + ' ' + text)
  // When the page itself stood still.
  net.frozen = []
  let beat = Date.now()
  setInterval(() => {
    const now = Date.now()
    if (now - beat > 120) net.frozen.push([beat, now])
    if (now - beat > 400) note('stood still for ' + (now - beat) + ' ms')
    beat = now
  }, 25)
  const { encrypt, decrypt } = SubtleCrypto.prototype
  SubtleCrypto.prototype.encrypt = function (way, key, bytes) {
    say('>', bytes)
    return encrypt.call(this, way, key, bytes)
  }
  SubtleCrypto.prototype.decrypt = async function (...how) {
    const bytes = await decrypt.apply(this, how)
    say('<', bytes)
    return bytes
  }
  // When each step of somebody's walk was made here, and when it got here.
  // Somebody can stand in the same place twice, so every place has a list.
  net.made = {}
  net.got = {}
  let made
  const write = JSON.stringify, read = JSON.parse
  // Over a direct link steps leave out what is usual, such as standing upright.
  const step = p => p && typeof p === 'object' && 'yaw' in p && 'pitch' in p && 'y' in p && [p.x, p.z, p.yaw].join()
  JSON.stringify = function (value) {
    const key = step(value)
    // The host writes down what it heard once more, for the others.
    if (key && key !== made && !net.got[key]) (net.made[made = key] ??= []).push(Date.now())
    return write.apply(this, arguments)
  }
  JSON.parse = function () {
    const value = read.apply(this, arguments), key = step(value)
    if (key && !(Date.now() - net.got[key]?.at(-1) < 1000)) (net.got[key] ??= []).push(Date.now())
    return value
  }
})()"""


def serve(page, place, root):
    def built(route):
        file = (root / urlsplit(route.request.url).path.removeprefix('/Kuznechnoe/')).resolve()
        if file == root:
            file = file / 'index.html'
        assert file.is_relative_to(root)
        route.fulfill(path=file)
    page.route(place + '**', built)


def open_game(url, mobile=False, size=(800, 500), **net):
    browser = pw.chromium.launch(channel='chrome', chromium_sandbox=True, headless=True,
        args=['--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'])
    p = browser.new_page(viewport={'width': 390, 'height': 700} if mobile else {'width': size[0], 'height': size[1]},
        has_touch=mobile, is_mobile=mobile, reduced_motion='reduce', accept_downloads=False)
    p.set_default_timeout(45000)
    ignore_real_mouse(p)
    p.add_init_script(network.replace('SETTINGS', json.dumps(net)))
    p.add_init_script("localStorage['kuznechnoe.pocket.v1'] ??= '{\"rockets\":30}'")
    p.on('pageerror', lambda exc: errors.append(str(exc)[:160]))
    for place, folder in (('https://example.test/Kuznechnoe/', 'dist'), ('https://old.test/Kuznechnoe/', option('old', ''))):
        if url.startswith(place):
            serve(p, place, Path(folder).resolve())
    p.goto(url, timeout=120000)
    p.wait_for_selector('#loading', state='detached', timeout=120000)
    return p


def state(page):
    return page.evaluate('JSON.parse(render_game_to_text())')


def until(page, condition, seconds=45):
    """Waits for it and says how long that took."""
    start = time.time()
    page.wait_for_function('()=>{const s=JSON.parse(render_game_to_text()),t=s.together;return ' + condition + '}', timeout=seconds * 1000, polling=50)
    return time.time() - start


def tell(pages, name):
    """What there is to know about a failure."""
    print('page errors', errors[:3], flush=True)
    for i, page in enumerate(pages):
        if not page:
            continue
        try:
            s = state(page)
            print(name, i, [s.get(k) for k in ('mode', 'x', 'z', 'yaw')], s['together'], flush=True)
            print('\n'.join(page.evaluate('testNet.said')), flush=True)
            shot(page, f'{name}{i}')
        except Exception as e:
            print(name, i, 'cannot say:', str(e)[:80], flush=True)


def dist(a, b):
    return math.hypot(a['x'] - b['x'], a['z'] - b['z'])


def shot(page, name):
    page.screenshot(path=out / (name + '.jpg'), quality=90)


def close(*pages):
    for p in pages:
        if p:
            p.context.browser.close()


def host_walk(spot='walk=61.124382,29.88147,90', **net):
    page = open_game(base + '#' + spot, **net)
    page.click('#together')
    page.click('#hostWalk')
    page.wait_for_selector('#inviteLink')
    link = page.input_value('#inviteLink')
    page.click('#dismiss')
    return page, link


def join(page, host, players=1, seconds=30):
    """Seconds from the button to both seeing each other."""
    start = time.time()
    page.evaluate("document.querySelector('#joinWalk').addEventListener('click',()=>testNet.said.push(Date.now()%1e6+' clicked'),true)")
    page.click('#joinWalk')
    until(page, "t.status==='connected'", seconds)
    page.joined = time.time() - start
    until(page, 't.players?.length===' + str(players), seconds)
    if page.joined > 9:
        tell([host, page], 'slow-join')
    until(host, 't.players?.length===' + str(players), seconds)
    return time.time() - start


def way(page, slot=0):
    return state(page)['together'].get('ways', {}).get(str(slot))


def walks_on(mover, watcher, slot):
    """Somebody takes steps, and the other sees them."""
    before = state(watcher)['together']['players']
    x = next(p for p in before if p['slot'] == slot)
    # Back and forth, so that nobody ends up against a wall.
    mover.key = 'w' if getattr(mover, 'key', 'w') == 's' else 's'
    mover.keyboard.down(mover.key)
    mover.evaluate('advanceTime(500)')
    mover.keyboard.up(mover.key)
    after = state(mover)
    assert math.hypot(after['x'] - x['x'], after['z'] - x['z']) > .3, ('did not move', after['x'], after['z'], x)
    until(watcher, f"Math.hypot(t.players.find(p=>p.slot==={slot}).x-({x['x']}),t.players.find(p=>p.slot==={slot}).z-({x['z']}))>.3", 10)


def joins():
    cases = [
        ('no direct link for the guest', {}, dict(direct=False), 'server'),
        ('no direct link for the host', dict(direct=False), {}, 'server'),
        ('no direct link for both, PeerJS blocked for both', dict(direct=False, down=[peerjs]), dict(direct=False, down=[peerjs]), 'server'),
        ('PeerJS blocked for the guest', {}, dict(down=[peerjs]), 'direct'),
        ('PeerJS down', dict(down=[peerjs]), dict(down=[peerjs]), 'direct'),
        ('HiveMQ down', dict(down=[hive]), dict(down=[hive]), 'direct'),
        ('EMQX down', dict(down=[emqx]), dict(down=[emqx]), 'direct'),
        ('HiveMQ down, no direct link', dict(down=[hive], direct=False), dict(down=[hive]), 'server'),
        ('EMQX down, no direct link', dict(down=[emqx], direct=False), dict(down=[emqx]), 'server'),
        ('HiveMQ down and EMQX passes nothing on, no direct link', dict(down=[hive], numb=[emqx], direct=False), dict(down=[hive]), 'server'),
        ('HiveMQ silent, no direct link', dict(deaf=[hive], direct=False), dict(deaf=[hive]), 'server'),
        ('HiveMQ slow to let in, no direct link', dict(slow=[hive], direct=False), dict(slow=[hive]), 'server'),
        ('HiveMQ slow to let in and EMQX down, no direct link', dict(slow=[hive], down=[emqx], direct=False), dict(slow=[hive], down=[emqx]), 'server'),
    ]
    part = option('part')
    if part:
        i, n = map(int, part.split('/'))
        cases = cases[i - 1::n]
    # The same two windows play every case, each with a fresh page.
    for name, mine, theirs, expected in cases:
        host = guest = None
        try:
            host, link = host_walk(**mine)
            guest = open_game(link, **theirs)
            took = join(guest, host)
            until(guest, f"t.ways?.[0]==='{expected}'", 5)
            until(host, f"t.ways?.[1]==='{expected}'", 5)
            walks_on(guest, host, 1)
            walks_on(host, guest, 0)
            if '--said' in flags: tell((host, guest), 'said')
            print(f'{name}: let in after {guest.joined:.1f} s, both drawn after {took:.1f} s, {expected}', flush=True)
            # Without one of the servers it has to work, however long the other
            # takes to let people in. HiveMQ sometimes needs a quarter of a minute.
            assert took < (30 if {hive, emqx} & {*mine.get('down', []), *mine.get('deaf', [])} else 10), took
        except Exception:
            tell((host, guest), 'join-failed')
            raise
        finally:
            close(host, guest)
    print('Joining passed', flush=True)


def group():
    seconds, players = int(option('seconds', 180)), int(option('players', 4))
    pages = []
    kinds = ['host, with a direct link', 'without PeerJS', 'no direct link', 'no direct link, phone']
    grocery = 'walk=61.11395299,29.87504886,233,0,66'
    camp = (1398.2, -480)
    def place(p, x, z, heading, pitch=0):
        p.evaluate('hash=>{location.hash=hash}', f'walk={61.123 - z / 111430},{29.86 + x / 53890},{heading},{pitch},66')
        until(p, f"Math.hypot(s.x-({x}),s.z-({z}))<.4&&Math.abs((s.heading-({heading})+540)%360-180)<.5", 15)
    def use(p, *words):
        """Presses E once the prompt offers this, and says which it was."""
        p.wait_for_function("words=>words.some(w=>document.querySelector('#shopDoor').innerText.includes(w))", arg=words, timeout=8000)
        text = p.inner_text('#shopDoor')
        p.keyboard.press('e')
        return next(w for w in words if w in text)
    def everybody(condition, wait=8):
        return max(until(p, condition, wait) for p in pages)
    def lying(p):
        return sorted(t['id'] for t in state(p)['toss']['lying'])
    try:
        host, link = host_walk('walk=61.122,29.8745,90', size=(560, 380))
        pages.append(host)
        for i, net in enumerate([dict(down=[peerjs]), dict(direct=False), dict(direct=False)][:players - 1], 1):
            p = open_game(link, mobile=i == 3, size=(560, 380), **net)
            pages.append(p)
            took = join(p, host, i)
            print(f'{kinds[i]}: player {i} let in after {p.joined:.1f} s, everybody drawn after {took:.1f} s', flush=True)
        for p in pages:
            until(p, f't.players?.length==={players - 1}', 20)
        if players == 4:
            until(host, "t.ways[1]==='direct'&&t.ways[2]==='server'&&t.ways[3]==='server'", 15)
            print('Ways seen by the host', state(host)['together']['ways'], 'by guest 3', state(pages[3])['together']['ways'], flush=True)
        slots = [state(p)['together']['slot'] for p in pages]
        # Everybody has a few sticks for the fire.
        for i, p in enumerate(pages):
            # Each near a camp of their own, out of one another's way.
            x, z = [camp, (631.7, -140), (1158, 926.3), (1262.5, -1000.3)][i]
            place(p, x + 5, z, 90)
            for _ in range(3):
                have = state(p)['forage']['sticks']
                near = state(p)['forage']['nearest']['branch']
                place(p, near['x'], near['z'] + .8, 0, 62)
                use(p, 'Поднять палку')
                until(p, f's.forage.sticks>{have}', 5)
        def stroll(p, i, on=True):
            for key in ('w', 'j' if i % 2 else 'l'):
                (p.keyboard.down if on else p.keyboard.up)(key)
        homes = [(780 + 9 * i, 105) for i in range(4)]
        for i, p in enumerate(pages):
            place(p, *homes[i], 90 * i)
            stroll(p, i)
        for p in pages:
            p.evaluate('testNet.made={},testNet.got={},testNet.frozen=[]')
        sent = [{s['name']: (s['parcels'], s['bytes']) for s in state(p)['together']['servers']} for p in pages]
        done = {'throws': 0, 'pickups': 0, 'doors': 0, 'fires': 0}
        slow = {k: [] for k in done}
        door, start, turn = state(host)['grocery']['door'] > .5, time.time(), 0
        added, lit = 0, False
        while time.time() - start < seconds or turn % players:
            i, kind = turn % players, ['throws', 'pickups', 'doors', 'fires'][(turn // 4 + turn) % 4]
            p = pages[i]
            stroll(p, i, False)
            before = lying(host)
            if kind == 'throws' or kind == 'pickups' and not before:
                kind = 'throws'
                place(p, homes[i][0], homes[i][1] + 2, 180)
                if not state(p)['fireworks']['held']:
                    p.keyboard.press('x')
                    until(p, 's.fireworks.held', 5)
                if p is pages[-1] and players == 4:
                    p.locator('#throw').tap()
                else:
                    p.mouse.move(280, 190)
                    p.mouse.down(button='right')
                    p.wait_for_timeout(120)
                    p.mouse.up(button='right')
                slow[kind].append(everybody(f's.toss.lying.length==={len(before) + 1}'))
                assert all(lying(q) == lying(host) for q in pages)
            elif kind == 'pickups':
                everybody("s.toss.lying.every(t=>!t.flying)")
                thing = state(p)['toss']['lying'][-1]
                rockets = state(p)['fireworks']['rockets']
                place(p, thing['x'], thing['z'] + .8, 0, 55)
                until(p, 's.fireworks.pickup', 8)
                taken = state(p)['fireworks']['pickup']
                use(p, 'Поднять ракету')
                slow[kind].append(everybody(f"!s.toss.lying.some(t=>t.id==={json.dumps(taken)})&&s.toss.lying.length==={len(before) - 1}"))
                until(p, f"s.fireworks.rockets==={rockets + 1}", 5)
            elif kind == 'doors':
                # A small turn, so that the address is a new one each time.
                p.evaluate('hash=>{location.hash=hash}', grocery.replace('233', f'{233 + (turn % 50) / 100}'))
                until(p, f"s.grocery.action==='{'close' if door else 'open'}'", 15)
                use(p, 'Закрыть дверь' if door else 'Открыть дверь')
                door = not door
                slow[kind].append(everybody(f"(s.grocery.door>.5)==={'true' if door else 'false'}"))
            elif kind == 'fires':
                place(p, camp[0], camp[1] + 1.5, 0, 45)
                sticks = state(p)['forage']['sticks']
                if not sticks and added != 4:
                    kind = None
                elif use(p, 'Разжечь костёр', 'Добавить палку', 'Подбросить палку') == 'Разжечь костёр':
                    lit = True
                    slow[kind].append(everybody('s.campfire.fires.find(f=>f.id===1).lit'))
                else:
                    until(p, f's.forage.sticks==={sticks - 1}', 5)
                    added += 1
                    # It burns down once it is lit, so count exactly before that.
                    slow[kind].append(everybody(f's.campfire.fires.find(f=>f.id===1).sticks{">=" if lit else "==="}{1 if lit else added}'))
                now = [next(f for f in state(q)['campfire']['fires'] if f['id'] == 1) for q in pages]
                assert all(f['lit'] == lit for f in now) and max(f['sticks'] for f in now) - min(f['sticks'] for f in now) <= (1 if lit else 0), now
            if kind:
                done[kind] += 1
            place(p, *homes[i], 90 * i)
            stroll(p, i)
            turn += 1
            assert all(len(state(q)['together'].get('players', [])) == players - 1 for q in pages), 'somebody was dropped'
        for i, p in enumerate(pages):
            stroll(p, i, False)
        lasted = time.time() - start
        assert [state(p)['together']['slot'] for p in pages] == slots
        made = [p.evaluate('testNet.made') for p in pages]
        print(f'Played {lasted:.0f} s, nobody dropped. {done}', flush=True)
        # Four games on one computer hold each other up. Tell that apart from the network.
        frozen = [p.evaluate('testNet.frozen') for p in pages]
        print('Time the pages stood still:', [f'{sum(b - a for a, b in f) / lasted / 10:.0f}%' for f in frozen], flush=True)
        stuck = sorted(span for f in frozen for span in f)
        def free(a, b):
            return not any(x < b and a < y for x, y in stuck)
        enough, served = 1, []
        for i, p in enumerate(pages):
            got = p.evaluate('testNet.got')
            spans = []
            for j, steps in enumerate(made):
                for key, times in steps.items() if j != i else ():
                    # The first time it was heard after each time it was so.
                    for at, then in zip(times, times[1:] + [math.inf]):
                        heard = [(at, t) for t in got.get(key, []) if at <= t < then][:1]
                        spans += heard
                        # Only the host and the player without PeerJS are linked directly.
                        served += heard if max(i, j) > 1 else []
            took = sorted(b - a for a, b in spans)
            smooth = [b - a for a, b in spans if free(a, b)]
            within = sum(t <= 250 for t in took) / len(took)
            print(f'{kinds[i]}: {len(took) / lasted / (players - 1):.1f} steps a second from each friend, median {took[len(took) // 2]} ms, 95% {took[int(len(took) * .95)]} ms, within 250 ms {within:.2%}; {sum(t <= 250 for t in smooth) / len(smooth):.2%} of the {len(smooth) / len(took):.0%} sent and received while no page stood still', flush=True)
            enough = min(within, enough)
        if served:
            print(f'Through a server in all: {sum(b - a <= 250 for a, b in served) / len(served):.2%} of {len(served)} steps within 250 ms', flush=True)
        for p, was in zip(pages, sent):
            now = state(p)['together']
            print(now['slot'], {s['name']: f"{(s['parcels'] - was[s['name']][0]) / lasted:.1f}/s {(s['bytes'] - was[s['name']][1]) / lasted / 1024:.1f} KB/s" for s in now['servers']}, flush=True)
        final = [lying(p) for p in pages]
        assert all(f == final[0] for f in final), final
        have = sum(state(p)['fireworks']['rockets'] for p in pages) + len(final[0])
        print(f'Rockets in all: {have} of {30 * players}. Slowest to reach everybody:', {k: round(max(v), 2) for k, v in slow.items() if v}, flush=True)
        assert have == 30 * players
        assert enough >= .95, enough
        shot(host, 'group-host')
        pages[-1].click('#together')
        shot(pages[-1], 'group-list')
        assert not errors, errors
        print('Group passed', flush=True)
    except Exception:
        tell(pages, 'group-failed')
        raise
    finally:
        close(*pages)


def failing_servers():
    host = guest = None
    try:
        host, link = host_walk(direct=False)
        guest = open_game(link)
        join(guest, host)
        until(guest, "t.ways[0]==='server'", 5)
        for how in ('fail', 'deaf'):
            before = {s['name']: s['parcels'] for s in state(guest)['together']['servers']}
            for page in (host, guest):
                page.evaluate(f"testNet.fail('{hive}')" if how == 'fail' else f"testNet.deaf.push('{hive}')")
            start = time.time()
            # They keep walking all the while.
            guest.keyboard.down('w')
            guest.keyboard.down('j')
            until(guest, f"t.ways[0]==='server'&&t.servers.find(s=>s.name==='{emqx}').parcels>{before[emqx] + 8}", 20)
            took = time.time() - start
            guest.keyboard.up('w')
            guest.keyboard.up('j')
            walks_on(guest, host, 1)
            walks_on(host, guest, 0)
            print(f"HiveMQ {'refused' if how == 'fail' else 'fell silent'}: play goes through EMQX after {took:.1f} s", flush=True)
            assert took < 10
            parcels = next(s['parcels'] for s in state(guest)['together']['servers'] if s['name'] == hive)
            for page in (host, guest):
                page.evaluate('testNet.down=[],testNet.deaf=[]')
            guest.keyboard.down('w')
            guest.keyboard.down('j')
            took = until(guest, f"t.ways[0]==='server'&&t.servers.find(s=>s.name==='{hive}').parcels>{parcels + 20}", 60)
            guest.keyboard.up('w')
            guest.keyboard.up('j')
            print(f'HiveMQ works again: back on it after {took:.0f} s', flush=True)
        assert not errors, errors
        print('Failing servers passed', flush=True)
    except Exception:
        tell((host, guest), 'servers-failed')
        raise
    finally:
        close(host, guest)


def returns():
    host = guest = None
    both = lambda: (host, guest)
    try:
        host, link = host_walk()
        guest = open_game(link)
        join(guest, host)
        until(guest, "t.ways[0]==='direct'", 5)
        def same(before, what, took):
            for page, old in zip(both(), before):
                new = state(page)
                assert new['together']['slot'] == old['together']['slot'] and dist(old, new) < .05, (what, old, new)
                assert len(new['together']['players']) == 1
            walks_on(guest, host, 1)
            walks_on(host, guest, 0)
            print(f'{what}: back after {took:.1f} s, same place and number, {way(guest)}', flush=True)
            assert took < 15, took
        # Three parts that do not depend on each other: --part=1/3 and so on.
        part = option('part', '')[:1]
        if part in ('', '1'):
            # As when a VPN is switched on.
            before = [state(p) for p in both()]
            links = guest.evaluate('testNet.links()')
            assert links == 1
            for p in both():
                p.evaluate('testNet.direct=false')
            start = time.time()
            for p in both():
                until(p, "Object.values(t.ways??{})[0]==='server'", 20)
            same(before, 'Direct link lost', time.time() - start)
            for who, page in (('Guest', guest), ('Host', host)):
                before = [state(p) for p in both()]
                page.evaluate('testNet.online=false')
                for p in both():
                    until(p, "Object.values(t.ways??{})[0]==='searching'", 15)
                page.wait_for_timeout(20000)
                page.evaluate('testNet.online=true')
                start = time.time()
                for p in both():
                    until(p, "Object.values(t.ways??{})[0]==='server'", 20)
                same(before, who + ' offline for 20 s, through a server', time.time() - start)
        if part in ('', '2'):
            if part:
                for p in both():
                    p.evaluate('testNet.direct=false')
                until(guest, "t.ways[0]==='server'", 20)
            # A refresh keeps the simulated network only if the page is told again.
            for p in both():
                p.add_init_script('testNet.direct=sessionStorage.testDirect!=="no"')
                p.evaluate('sessionStorage.testDirect="no"')
            for who, page in (('Guest', guest), ('Host', host)):
                before = [state(p) for p in both()]
                start = time.time()
                page.reload(timeout=120000)
                page.wait_for_selector('#loading', state='detached', timeout=120000)
                loading = time.time() - start
                start = time.time()
                for p in both():
                    until(p, "t.status==='connected'&&t.players?.length===1&&Object.values(t.ways??{})[0]==='server'", 20)
                same(before, f'{who} refreshed the page, which took {loading:.0f} s to load', time.time() - start)
            # The VPN is off again.
            for p in both():
                p.evaluate('sessionStorage.testDirect="yes",testNet.direct=true')
            took = until(guest, "t.ways[0]==='direct'", 90)
            until(host, "t.ways[1]==='direct'", 10)
            walks_on(guest, host, 1)
            walks_on(host, guest, 0)
            parcels = [sum(s['parcels'] for s in state(p)['together']['servers']) for p in both()]
            guest.wait_for_timeout(4000)
            after = [sum(s['parcels'] for s in state(p)['together']['servers']) for p in both()]
            print(f'A direct link became possible: play moved to it after {took:.0f} s. Parcels through servers in the next 4 s: {[b - a for a, b in zip(parcels, after)]}', flush=True)
        if part in ('', '3'):
            for who, page in (('Guest', guest), ('Host', host)):
                before = [state(p) for p in both()]
                page.evaluate('testNet.online=false')
                page.wait_for_timeout(20000)
                page.evaluate('testNet.online=true')
                start = time.time()
                for p in both():
                    until(p, "['direct','server'].includes(Object.values(t.ways??{})[0])", 20)
                same(before, who + ' offline for 20 s, direct link', time.time() - start)
        assert not errors, errors
        print('Returning passed', flush=True)
    except Exception:
        tell(both(), 'returns-failed')
        raise
    finally:
        close(host, guest)


def words():
    pages = []
    def problem(page):
        page.wait_for_function("document.querySelector('.together [role=alert]')?.textContent.trim()", timeout=60000)
        return page.locator('.together [role=alert]').first.inner_text()
    try:
        host, link = host_walk(direct=False)
        pages.append(host)
        guest = open_game(link)
        pages.append(guest)
        join(guest, host)
        # How little goes through the servers while everybody stands still.
        guest.wait_for_timeout(5000)
        sent = lambda: [[sum(x[k] for x in state(p)['together']['servers']) for k in ('parcels', 'bytes')] for p in pages]
        before = sent()
        guest.wait_for_timeout(15000)
        print('Standing still:', ', '.join(f"{who} {(b[0] - a[0]) / 15:.1f} parcels and {(b[1] - a[1]) / 15 / 1024:.2f} KB a second" for who, a, b in zip(('host', 'guest'), before, sent())), flush=True)
        for page, english in ((guest, False), (host, False), (guest, True)):
            if english:
                page.click('#settings')
                page.click('#language')
            page.click('#together')
            page.wait_for_timeout(300)
            text = page.locator('.companion').all_inner_texts()
            print(' / '.join(' '.join(t.split()) for t in text), flush=True)
            assert any(('through a server' if english else 'через сервер') in t.lower() for t in text), text
            shot(page, 'list-' + ('en' if english else 'ru') + ('-host' if page is host else ''))
            page.click('#dismiss')
        if option('old'):
            # A friend with the previous version. Directly it still works.
            stale = open_game('https://old.test/Kuznechnoe/#' + link.split('#')[1], direct=False)
            pages.append(stale)
            stale.click('#joinWalk')
            host.wait_for_function("/старая версия/.test(document.body.innerText)", timeout=45000)
            print('Host told:', host.evaluate("[...document.querySelectorAll('*')].filter(e=>!e.children.length&&/старая версия/.test(e.textContent)).map(e=>e.textContent)[0]"), flush=True)
            shot(host, 'old-version')
            # And a new page visiting an old one.
            other = open_game('https://old.test/Kuznechnoe/#walk=61.124382,29.88147,90', direct=False)
            pages.append(other)
            other.click('#together')
            other.click('#hostWalk')
            other.wait_for_selector('#inviteLink')
            visitor = open_game(base + '#' + other.input_value('#inviteLink').split('#')[1])
            pages.append(visitor)
            visitor.click('#joinWalk')
            text = problem(visitor)
            print('Guest told:', text, flush=True)
            assert 'старая версия' in text
            for page in (stale, other, visitor):
                pages.remove(page)
                close(page)
        close(guest)
        pages.remove(guest)
        # Nobody can be reached, each for its own reason.
        cases = [
            ('the servers are blocked', dict(down=list(servers)), ('мобильный интернет', 'mobile data')),
            ('no way to the friend', dict(direct=False, down=[hive, emqx]), ('мобильный интернет', 'mobile data')),
        ]
        for name, net, advice in cases:
            page = open_game(link, **net)
            pages.append(page)
            page.click('#joinWalk')
            text = problem(page)
            print(f'{name}: {text}', flush=True)
            assert advice[0] in text and 'VPN' not in text
            shot(page, name.replace(' ', '-'))
            page.click('#dismiss')
            page.click('#settings')
            page.click('#language')
            page.click('#together')
            page.click('#joinWalk')
            text = problem(page)
            print(f'{name}: {text}', flush=True)
            assert advice[1] in text and 'VPN' not in text
            close(page)
            pages.remove(page)
        assert not errors, errors
        print('Words passed', flush=True)
    except Exception:
        tell(pages, 'words-failed')
        raise
    finally:
        close(*pages)


parts = {'--joins': joins, '--group': group, '--servers': failing_servers, '--returns': returns, '--words': words}
with sync_playwright() as pw:
    for flag, part in parts.items():
        if flag in flags or not set(parts) & set(flags):
            part()
