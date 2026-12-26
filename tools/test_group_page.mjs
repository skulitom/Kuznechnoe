// The host leaves, seen from src/together.js itself: what the pages of the others say and keep.
// tools/test_handover.mjs has the town and the links, and tools/test_rejoin.mjs the rules.
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { after, afterEach } from 'node:test'
import { ownTime } from './ownTime.mjs'
import { internet, until, wait } from './coopNetwork.mjs'
import { element, found, paint } from './pageParts.mjs'

const { test } = ownTime()
const net = internet(), { Peer, Socket } = net.on('here')
registerHooks({ resolve: (name, from, next) => name.endsWith('.css') ? { url: 'data:text/javascript,', shortCircuit: true }
  : name === 'peerjs' ? { url: 'data:text/javascript,export const Peer = globalThis.TestPeer', shortCircuit: true } : next(name, from) })

const kept = []
const listen = { addEventListener() {}, removeEventListener() {} }
const document = { ...listen, hidden: false, body: element(), createElement: element, getElementById: id => found.get(id) ?? (['app', 'tools', 'menu'].includes(id) ? element() : null) }
const sessionStorage = { getItem: () => null, removeItem() {}, setItem: (key, text) => key.endsWith('group') && kept.push(JSON.parse(text)) }
Object.assign(globalThis, { document, requestAnimationFrame: run => setTimeout(run, 16), window: { ...listen, document, performance, sessionStorage }, location: new URL('http://127.0.0.1/?lang=en'), history: {}, MutationObserver: class { observe() {} }, WebSocket: Socket, TestPeer: Peer })
const { together } = await import('../src/together.js')

const pages = []
afterEach(() => {
  for (const p of pages.splice(0)) p.stop()
  kept.length = 0
  document.hidden = false
})
after(() => net.close())
const nothing = () => {}, quiet = things => new Proxy(things, { get: (_, key) => key in things ? things[key] : nothing })
function page(x) {
  const s = { mode: 'walk', x, z: 0, yaw: 0, pitch: 0, crouch: 0, immersion: 0, jump: 0, season: 1, weather: 'clear', timeOfDay: 'daytime', event: 'none', fling: Infinity, mealAge: Infinity, eating: Infinity, blowing: Infinity }
  const modal = element(), said = [], town = () => quiet({})
  const player = quiet({ surface: () => 10, climbing: false, onRoof: false, beside: p => ({ x: p.x + 1, z: 0 }) })
  const world = quiet({ cats: quiet({ news: () => [], petting: false, stirred: false, visiting: false }), tv: { study: { elapsed: null }, lounge: { elapsed: null } } })
  const friends = together(quiet({ world, s, player, modal, reduced: true, icon: () => '', tell: text => said.push(text), startHost: () => true, travel: at => Object.assign(s, at),
    fires: town, heavy: town, angels: town, tea: town, ropes: town, belaying: town, summits: town, home: () => ({}), sledding: nothing, points: quiet({}), sketch: quiet({}),
    dialog(html, kind) {
      modal.classList.add(kind)
      Object.assign(modal, { innerHTML: html, open: true, close: () => { modal.open = false } })
    } }))
  friends.mount()
  const timer = setInterval(() => friends.update(.03), 30), open = found.get('together').onclick
  const me = { s, said, friends, get news() { return friends.state().news }, sees: () => friends.others.map(p => p.slot), open: () => (open(), modal.innerHTML),
    press(id) {
      assert.match(me.open(), new RegExp(`id="${id}"`))
      found.get(id).onclick()
      if (id === 'hide') modal.close()
    },
    join(link) {
      open()
      found.get('invitation').value = link
      found.get('inviteForm').onsubmit({ preventDefault() {} })
    },
    stop() {
      clearInterval(timer)
      if (friends.state().slot === undefined) return
      open()
      ;(found.get('endWalk') ?? found.get('leaveWalk')).onclick()
    } }
  Object.defineProperty(me, 'status', { get: () => friends.state().status })
  pages.push(me)
  return me
}
// A walk that is under way.
async function walk(count) {
  const all = Array.from({ length: count }, (_, i) => page(10 * i)), [host, ...guests] = all
  host.press('hostWalk')
  await until(() => host.status === 'waiting')
  host.open()
  const link = found.get('inviteLink').value
  for (const [i, guest] of guests.entries()) {
    guest.join(link)
    await until(() => all.slice(0, i + 2).every(p => p.sees().length === i + 1), 9000)
  }
  await wait(100)
  return { all, link }
}
// All of these see each other, and nobody else.
const reunited = (...friends) => until(() => friends.every(p => p.status === 'connected' && p.friends.state().players.length === friends.length - 1), 9000)

test('whoever takes over says so, and still leads after a phone has dropped the hidden tab', async () => {
  const { all: [host, heir, other] } = await walk(3)
  assert.match(host.open(), /Leave.*End for everyone/s)
  assert.equal(found.get('heir').textContent, 'If you leave, Player 2 leads on.')
  document.hidden = true
  host.press('leaveWalk')
  assert.equal(host.said.length, 0)
  await until(() => other.status === 'returning' && heir.said.length)
  const news = [heir, other].map(p => p.news)
  await reunited(heir, other)
  document.hidden = false
  assert.deepEqual(heir.said.map(sign => sign.words), ['You lead the walk now, with the same invite'], 'a crown on the line')
  assert.match(news[0], /Player 1 left/)
  assert.match(news[1], /Player 1 left.*Player 2 leads now/)
  assert.deepEqual([heir, other].map(p => p.friends.slot), [1, 2])
  assert.match(other.open(), /Player 2<small>Host/)
  const { code, faces } = kept.findLast(g => g.host)
  assert.ok(host.open().includes('invited') && found.get('invitation').value === code && faces === '1023')
})

test('what friends took off or picked up while nobody led is gone for the others too', async () => {
  const { all: [host, heir, other] } = await walk(3), looks = () => heir.friends.others.filter(p => p.slot === 2).map(p => [p.burs, p.planted?.length ?? 0])[0]
  Object.assign(other.s, { worn: [{ part: 0, x: .1, y: .1, z: .1 }], planted: [{ x: 21, y: 10, z: 1 }] })
  await until(() => looks()[1])
  assert.deepEqual(looks(), [1, 1])
  host.press('leaveWalk')
  await until(() => other.status === 'returning')
  // They still see each other, but nobody can be given anything now.
  assert.deepEqual([other, heir].map(p => [p.sees(), p.friends.awake]), [[[1], []], [[2], []]])
  Object.assign(other.s, { worn: [], planted: [] })
  await reunited(heir, other)
  await until(() => !looks()[0] && !looks()[1])
  assert.equal(other.friends.awake.length, 1)
})

test('whoever is left alone hides from nobody, and an ended walk invites nobody', async () => {
  const { all: [host, heir], link } = await walk(2)
  heir.press('hide')
  assert.equal(heir.s.hid, true)
  host.press('leaveWalk')
  await until(() => heir.status === 'waiting', 9000)
  assert.deepEqual([heir.s.hid, heir.sees()], [false, []])
  // The first host comes back as a guest, is left with the walk again, and ends it.
  host.join(link)
  await reunited(heir, host)
  heir.press('leaveWalk')
  await until(() => host.status === 'waiting', 9000)
  heir.join(link)
  await reunited(host, heir)
  await wait(100)
  host.press('endWalk')
  await until(() => heir.status === 'ended')
  assert.equal(heir.said.at(-1), 'The host ended the walk.')
  assert.doesNotMatch(host.open(), /invited/)
})
