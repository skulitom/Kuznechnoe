"""Start together before the terrain arrives. Use --play to finish loading both worlds too."""
from collections import defaultdict
import os
import re
import sys
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright
from pointer import ignore_real_mouse
from test_crew_wake import morning
from test_strand import state

base = next((arg for arg in sys.argv[1:] if not arg.startswith('--')), 'http://127.0.0.1:5177/')


def exercise(browser, play):
    topics, errors = defaultdict(set), []

    # Relay only inside these browser contexts. The game still has to
    # validate the invite, assign seats and exchange its real messages.
    def relay(socket):
        if not urlsplit(socket.url).hostname.startswith('broker.'):
            return  # Leave PeerJS disconnected, without opening a real socket.

        def receive(packet):
            end = 1
            while packet[end] & 128:
                end += 1
            body, kind = packet[end + 1:], packet[0] >> 4
            if kind == 1:
                socket.send(b'\x20\x02\x00\x00')
            elif kind == 12:
                socket.send(b'\xd0\x00')
            elif kind in (3, 8, 10):
                at = 0 if kind == 3 else 2
                length = int.from_bytes(body[at:at + 2], 'big')
                subscribers = topics[socket.url, body[at + 2:at + 2 + length]]
                if kind == 8:
                    subscribers.add(socket)
                    socket.send(b'\x90\x03' + body[:2] + b'\x00')
                elif kind == 10:
                    subscribers.discard(socket)
                    socket.send(b'\xb0\x02' + body[:2])
                else:
                    for other in list(subscribers):
                        other.send(packet)
        socket.on_message(receive)

    def visit(query, phone=False):
        p = browser.new_page(viewport={'width': 390, 'height': 844} if phone else {'width': 1120, 'height': 740},
                             has_touch=phone, is_mobile=phone)
        ignore_real_mouse(p)
        p.on('pageerror', lambda exc: errors.append((exc.stack or str(exc))[:500]))
        p.set_default_timeout(60000)
        p.route_web_socket(re.compile('^wss://'), relay)
        p.route('https://*.peerjs.com/**', lambda route: route.abort())
        p.add_init_script("""(() => {
            window.RTCPeerConnection = undefined
            localStorage['kuznechnoe.resolution'] = '0.6'
            // No real clipboard or share sheet, even on a phone.
            Object.defineProperty(navigator, 'share', {value: async data => { window.sharedInvite = data }})
            Object.defineProperty(navigator, 'clipboard', {value: {
                readText: async () => window.clipped,
                writeText: async text => {
                    if (window.denyCopy) throw Error('Clipboard disabled')
                    window.clipped = text
                },
            }})
            const load = window.fetch.bind(window)
            window.fetch = (...args) => {
                if (!String(args[0]).includes('geo/town.json')) return load(...args)
                return new Promise(done => { window.releaseTown = () => done(load(...args)) })
            }
        })()""")
        p.goto(base + query)
        return p

    host = visit('?lang=en')
    host.focus('#menuTogether')
    host.keyboard.press('ArrowRight')
    assert host.evaluate("document.activeElement.id === 'menuJoin'")
    host.keyboard.press('ArrowLeft')
    assert host.evaluate("document.activeElement.id === 'menuTogether'")
    host.click('#menuTogether')
    host.wait_for_selector('#crewLobby #inviteLink')
    host.wait_for_function('!!window.releaseTown')
    link = host.input_value('#inviteLink')
    assert re.fullmatch('together=K2-[0-9a-f]{32}-[0-9a-f]{32}~[0-9a-f]{12}', urlsplit(link).fragment)
    ticket = urlsplit(link).fragment.split('=')[1]
    assert host.evaluate('!window.sharedInvite && !window.clipped')
    host.click('#shareInvite')
    if host.is_visible('#showInviteQR'):
        assert host.evaluate('sharedInvite.url') == link
        host.click('#showInviteQR')
        host.wait_for_selector('#inviteQR div svg path')
        host.keyboard.press('Escape')
        host.wait_for_selector('#inviteQR', state='detached')
        assert host.is_visible('#crewLobby')
        host.click('#showInviteQR')
        host.go_back(wait_until='commit')
        host.wait_for_selector('#inviteQR', state='detached')
        assert host.is_visible('#crewLobby') and host.input_value('#inviteLink') == link
    else:
        assert host.evaluate('sharedInvite.text') == ticket
    host.click('#copyInvite')
    assert host.evaluate('window.clipped') == link
    host.evaluate('window.denyCopy = true')
    host.click('#copyInvite')
    assert host.evaluate("""() => {
        const field = document.getElementById('inviteLink')
        return field === document.activeElement && field.selectionStart === 0 && field.selectionEnd === field.value.length
    }""")
    host.evaluate("""() => {
        navigator.clipboard.writeText = () => new Promise((resolve, reject) => window.denyLater = reject)
    }""")
    host.click('#copyInvite')
    host.fill('#ownName', 'Max')
    host.evaluate("() => denyLater(Error('Denied after typing'))")
    assert host.evaluate("document.activeElement.id === 'ownName'")
    host.click('#readyWalk')
    host.click('[data-size="4"]')
    assert host.get_attribute('#readyWalk', 'aria-pressed') == 'false'
    for width, height in [(320, 568), (360, 690), (568, 320), (844, 390), (1366, 768)]:
        host.set_viewport_size({'width': width, 'height': height})
        assert host.evaluate("""() => {
            const lobby = document.getElementById('crewLobby')
            return lobby.scrollWidth <= innerWidth && lobby.scrollHeight <= innerHeight + 1
        }"""), (width, height)
    host.set_viewport_size({'width': 960, 'height': 650})
    host.click('[data-size="2"]')
    host.click('#readyWalk')
    assert not host.is_visible('#waveLobby')

    if not play:
        # A pasted invite is a deliberate Join action. Opening a friend's
        # link directly (below) must still wait for consent.
        joiner = visit('?lang=en', phone=True)
        joiner.click('#menuJoin')
        joiner.go_back(wait_until='commit')
        joiner.wait_for_selector('#menuJoin')
        assert joiner.evaluate("document.activeElement.id === 'menuJoin'")
        joiner.click('#menuJoin')
        joiner.fill('#joinCode', 'K2-incomplete')
        joiner.click('#acceptInvite')
        assert joiner.get_attribute('#joinCode', 'aria-invalid') == 'true'
        joiner.keyboard.press('Escape')
        assert joiner.evaluate("document.activeElement.id === 'menuJoin'")
        joiner.keyboard.press('Enter')
        joiner.fill('#joinCode', 'K1-' + ticket[3:].split('~')[0])
        assert 'Explore' in joiner.inner_text('#joinTarget')
        # A permission prompt can outlive an edit or a second Paste. The
        # older invitation must never win or take focus back from the name.
        joiner.evaluate("""() => {
            window.pending = []
            navigator.clipboard.readText = () => new Promise(done => pending.push(done))
        }""")
        joiner.click('#pasteInvite')
        joiner.fill('#joinCode', 'x')
        joiner.fill('#joinCode', 'K1-' + ticket[3:].split('~')[0])
        joiner.evaluate('code => pending[0](code)', ticket)
        assert 'Explore' in joiner.inner_text('#joinTarget')
        assert joiner.is_enabled('#acceptInvite')
        joiner.fill('#joinCode', '')
        joiner.click('#pasteInvite')
        joiner.click('#pasteInvite')
        joiner.evaluate('code => pending[1](code)', 'K1-' + ticket[3:].split('~')[0])
        assert not joiner.input_value('#joinCode') and joiner.is_disabled('#acceptInvite')
        joiner.fill('#joinName', 'Alex')
        joiner.evaluate('code => pending[2](code)', ticket)
        assert joiner.input_value('#joinCode') == ticket and joiner.is_enabled('#acceptInvite')
        assert joiner.evaluate("document.activeElement.id === 'joinName'")
        joiner.evaluate('() => { navigator.clipboard.readText = async () => window.clipped }')
        joiner.evaluate('text => window.clipped = text', ticket)
        joiner.click('#pasteInvite')
        assert 'Tuesday Again' in joiner.inner_text('#joinTarget')
        joiner.fill('#joinName', 'Alex')
        assert not host.locator('.lobbySeat[data-slot]').count()
        joiner.keyboard.press('Enter')
        host.wait_for_selector('.lobbySeat[data-slot="1"]:has-text("Alex")')
        assert not urlsplit(joiner.url).fragment
        joiner.click('#leaveWalk')
        joiner.wait_for_selector('#mainMenu')
        joiner.close()
        host.wait_for_selector('.lobbySeat.vacant')
        print('Pasting a code on the title screen joined the right lobby in one step.')

    guest = visit('#' + urlsplit(link).fragment, phone=True)
    guest.wait_for_selector('#crewLobby #joinWalk')
    assert not host.locator('.lobbySeat[data-slot]').count()
    guest.fill('#ownName', 'Вера')
    guest.click('#joinWalk')
    host.wait_for_selector('.lobbySeat[data-slot="1"]:has-text("Вера")')
    guest.wait_for_selector('.lobbySeat[data-slot="0"]:has-text("Max") b.confirmed')
    host.wait_for_selector('#lobbyStatus:has-text("Waiting for Вера")')
    assert host.inner_text('#lobbyReady b') == '1'
    portrait = host.query_selector('.lobbySeat[data-slot="1"] i')
    host.focus('#ownName')
    host.keyboard.press('End')
    host.keyboard.press('v')
    assert host.input_value('#ownName') == 'Maxv' and not host.inner_text('.lobbyGreeting')
    host.keyboard.press('Backspace')
    guest.click('#readyWalk')
    host.wait_for_selector('.lobbySeat[data-slot="1"] b.confirmed')
    assert host.inner_text('#lobbyReady b') == '2'
    assert portrait.evaluate("p => p.isConnected && document.activeElement.id === 'ownName'")
    assert 'still loading' in host.inner_text('#lobbyStatus')
    host.keyboard.press('Escape')
    assert host.is_visible('#crewLobby') and host.input_value('#ownName') == 'Max'
    guest.emulate_media(reduced_motion='reduce')
    host.keyboard.press('v')
    guest.wait_for_selector('.lobbySeat[data-slot="0"] .lobbyHello')
    assert guest.eval_on_selector('.lobbyHello svg', 'el => getComputedStyle(el).animationName === "none"')
    assert 'Max' in guest.inner_text('.lobbyGreeting')
    guest.emulate_media(reduced_motion='no-preference')
    host.focus('#ownName')
    guest.click('#waveLobby')
    host.wait_for_selector('.lobbySeat[data-slot="1"] .lobbyHello')
    assert host.evaluate("document.activeElement.id === 'ownName'")
    assert host.inner_text('#lobbyReady b') == '2' and 'Вера' in host.inner_text('.lobbyGreeting')
    host.keyboard.press('Escape')
    host.wait_for_selector('.lobbyHello', state='detached')
    for p in (host, guest):
        p.keyboard.press('i')
        assert p.evaluate("""() => !!window.releaseTown && !document.pointerLockElement &&
            document.getElementById('app').inert && !document.querySelector('dialog[open]') &&
            document.querySelector('#crewLobby [role=progressbar]').ariaValueNow < 100""")
    print('Host and guest exchanged names and readiness while both town downloads were held.', flush=True)

    if play:
        host.evaluate('releaseTown()')
        host.wait_for_selector('#loading', state='detached', timeout=480000)
        assert host.is_visible('#crewLobby') and state(host)['watch']['time'] == '06:00'
        host.wait_for_selector('#lobbyStatus:has-text("Вера")')
        print('The host finished loading and the clock remained at 06:00.', flush=True)
        # Finishing the download alone cannot release the group. The
        # guest's early Ready should count, and the host can still undo.
        host.click('#readyWalk')
        guest.evaluate('releaseTown()')
        guest.wait_for_selector('#loading', state='detached', timeout=480000)
        host.wait_for_function("JSON.parse(render_game_to_text()).together.ready === 2")
        for p in (host, guest):
            assert p.is_visible('#crewLobby') and state(p)['watch']['time'] == '06:00'
        print('Both towns loaded. Tuesday still waited for the host to confirm again.', flush=True)
        host.click('#readyWalk')
        for p in (host, guest):
            p.wait_for_selector('#crewLobby', state='detached')
            assert not p.evaluate("document.getElementById('app').inert")
        morning([host, guest], 1)
        # An invite can outlive the lobby. A late friend must not be
        # asked for a vote or be told to wait for the host to arrive.
        late = visit('?lang=en#' + urlsplit(link).fragment, phone=True)
        late.click('#crewLobby #joinWalk')
        late.wait_for_selector('#lobbyStatus:has-text("already playing")')
        assert not late.is_visible('#readyWalk') and not late.is_visible('#waveLobby') and not late.is_visible('.lobbyPlan')
        assert not late.locator('.lobbySeat.vacant').count()
        late.click('#leaveWalk')
        late.wait_for_selector('#mainMenu')
        late.close()
        print('A late arrival saw the walk in progress and left before loading the town.')
        host.keyboard.press('Escape')
        host.wait_for_selector('#settingsMenu #currentGroup')
        assert host.inner_text('#groupCount') == '2 / 4'
        assert not host.is_visible('#goMainMenu')
        host.click('#currentGroup')
        host.wait_for_selector('#dialog.together[open] #heir')
        assert host.input_value('#inviteLink') == link
        assert host.locator('.companion .partyFace svg').count() == 2
        assert 'Вера' in host.inner_text('#heir')
        if host.is_visible('#showInviteQR'):
            host.click('#showInviteQR')
            host.wait_for_selector('#inviteQR div svg')
            host.go_back(wait_until='commit')
            host.wait_for_selector('#inviteQR', state='detached')
            assert host.is_visible('#dialog.together[open] #heir')
        guest.click('#together')
        guest.wait_for_selector('#dialog.together[open] #hide')
        assert not guest.is_visible('#endWalk') and not guest.is_visible('#inviteLink')
        host.focus('#ownName')
        guest.click('#hide')
        host.wait_for_selector('.companion[data-slot="1"] b:has-text("hiding")')
        assert host.evaluate("document.activeElement.id === 'ownName'")
        assert not guest.inner_text('.companion[data-slot="0"] b')
        guest.click('#hide')
        host.wait_for_selector('.companion[data-slot="1"] b:has-text(" m")')
        print('Current group kept the invite and respected hiding while the host was editing their name.')
        host.click('#leaveWalk')
        guest.wait_for_function("JSON.parse(render_game_to_text()).together.status === 'waiting'")
        guest.wait_for_selector('#inviteLink')
        assert urlsplit(guest.input_value('#inviteLink')).fragment == urlsplit(link).fragment
        assert not host.is_visible('#currentGroup')
        host.keyboard.press('Escape')
        host.wait_for_selector('#mainMenu #menuContinue')
        guest.click('#leaveWalk')
        print('Leaving handed over the same invitation and restored the solo Esc menu.')
    else:
        # The planned size is a minimum. Two more friends can arrive
        # before launch, and everyone should see the same numbered wave.
        extra = []
        for slot, name in [(2, 'Nat'), (3, 'Шура')]:
            friend = visit('#' + urlsplit(link).fragment, phone=slot == 3)
            friend.fill('#ownName', name)
            friend.click('#joinWalk')
            host.wait_for_selector(f'.lobbySeat[data-slot="{slot}"]:has-text("{name}")')
            extra.append(friend)
        for p in (host, guest, *extra):
            p.wait_for_selector('#lobbyCount:has-text("4 / 4")')
            assert not p.is_visible('#inviteLink')
        # Watch all three screens at once. The two-second badge can be
        # gone by the time a busy browser gets to the last screen.
        watchers = (host, guest, extra[0])
        for p in watchers:
            p.evaluate("""() => {
                const news = document.querySelector('.lobbyGreeting')
                const observer = new MutationObserver(() => {
                    const badge = document.querySelector('.lobbySeat[data-slot="3"] .lobbyHello')
                    if (!badge?.checkVisibility()) return
                    window.fourthGreeting = news.innerText
                    observer.disconnect()
                })
                observer.observe(news, {childList: true})
            }""")
        extra[-1].fill('#ownName', 'Саша')
        extra[-1].click('#waveLobby')
        for p in watchers:
            p.wait_for_function('window.fourthGreeting !== undefined')
            assert 'Саша' in p.evaluate('window.fourthGreeting')
        for friend in extra:
            friend.click('#leaveWalk')
            friend.wait_for_selector('#mainMenu')
            friend.close()
        host.wait_for_selector('#lobbyCount:has-text("2 / 2")')
        assert host.input_value('#inviteLink') == link
        print('Four players shared a wave. The original invite came back when a seat opened.')
        guest.click('#leaveWalk')
        guest.wait_for_selector('#mainMenu')
        host.wait_for_selector('.lobbySeat.vacant')
        assert not host.locator('.lobbySeat[data-slot]').count()
        # Simulate a graphics context failure on the next visit only.
        host.add_init_script("""(() => {
            if (sessionStorage.triedGraphics) return
            sessionStorage.triedGraphics = '1'
            const canvas = HTMLCanvasElement.prototype, get = canvas.getContext
            canvas.getContext = function(kind, ...args) {
                return kind === 'webgl2' ? null : get.call(this, kind, ...args)
            }
        })()""")
        host.reload()
        assert 'Return to lobby' in host.inner_text('#menuResume')
        host.click('#menuResume')
        host.wait_for_selector('#retryLobby')
        assert 'WebGL 2' in host.inner_text('#lobbyStatus') and not host.is_visible('#readyWalk')
        host.click('#retryLobby')
        host.wait_for_selector('#crewLobby #inviteLink')
        assert host.input_value('#inviteLink') == link
        assert host.get_attribute('#readyWalk', 'aria-pressed') == 'false'
        host.click('#leaveWalk')
        host.wait_for_selector('#mainMenu')
        assert host.is_disabled('#menuLoad') and not host.locator('#menuResume').count()
        print('The invitation survived refresh and retry. Leaving created no save.')
        # A browser may refuse to carry a local choice through navigation.
        # The address can request a lobby, but even reloading it cannot host.
        host.evaluate("""() => {
            Object.defineProperty(window, 'sessionStorage', {
                get() { throw new DOMException('Storage blocked', 'SecurityError') }
            })
        }""")
        host.click('#menuTogether')
        host.wait_for_selector('#crewLobby #joinWalk:has-text("Create invite")')
        host.evaluate("sessionStorage.removeItem('triedGraphics')")
        host.reload()
        host.wait_for_selector('#retryLobby')
        host.click('#retryLobby')
        host.wait_for_selector('#crewLobby #joinWalk:has-text("Create invite")')
        assert not host.is_visible('#inviteLink') and not host.is_visible('#readyWalk')
        host.click('#joinWalk')
        host.wait_for_selector('#inviteLink')
        assert 'play=' not in host.url and host.input_value('#inviteLink') != link
        host.click('#leaveWalk')
        host.wait_for_selector('#mainMenu')
        print('Without tab storage, Start together waited in the lobby for host confirmation.')
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as pw:
        path = os.environ.get('CHROME')
        chrome = {'executable_path': path} if path else {'channel': 'chrome'}
        browser = pw.chromium.launch(**chrome, headless=True, args=['--mute-audio', '--disable-background-timer-throttling'])
        try:
            exercise(browser, '--play' in sys.argv)
        finally:
            browser.close()
