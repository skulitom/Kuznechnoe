// Walks with friends, seen from src/together.js itself. What each page shows and keeps.
// tools/test_handover.mjs has the town and the links, and tools/test_rejoin.mjs the rules.
import assert from 'node:assert/strict'
import { after, afterEach } from 'node:test'
import { ownTime } from './ownTime.mjs'
import { internet, until, wait } from './coopNetwork.mjs'
import { element, found, installWalkPage } from './pageParts.mjs'

const { test } = ownTime()
const net = internet()
const kept = []
const sessionStorage = { getItem: () => null, removeItem() {}, setItem: (key, text) => key.endsWith('group') && kept.push(JSON.parse(text)) }
const document = installWalkPage(net.on('here'), { sessionStorage, removeEventListener() {} })
// The chat overlay measures the status bar and projects each speaker's label.
Object.assign(globalThis, { innerWidth: 800, innerHeight: 600 })
document.createElement = () => Object.assign(element(), { getBoundingClientRect: () => ({ left: 0, right: 0, bottom: 0 }) })
document.createElement().id = 'status'
const { together } = await import('../src/together.js')
const { boneNames } = await import('../src/bodyShape.js')

const pages = []
afterEach(() => {
  for (const p of pages.splice(0)) p.stop()
  kept.length = 0
  document.hidden = false
})
after(() => net.close())
const nothing = () => {}, quiet = things => new Proxy(things, { get: (_, key) => key in things ? things[key] : nothing })
function page(x, reduced) {
  const s = { mode: 'walk', x, z: 0, yaw: 0, pitch: 0, fov: 73, crouch: 0, immersion: 0, jump: 0, bob: 0, season: 1, weather: 'clear', timeOfDay: 'daytime', event: 'none', fling: Infinity, mealAge: Infinity, eating: Infinity, blowing: Infinity }
  const modal = element(), said = [], town = () => quiet({})
  const player = quiet({ surface: () => 10, footing: () => 10, sliding: false, climbing: false, onRoof: false, beside: p => ({ x: p.x + 1, z: 0 }) })
  const figures = new Map()
  const world = quiet({ addVisitor: root => figures.set(root.userData.slot, root), software: false, residents: town(), sight: () => ({ distance: 0 }),
    cats: quiet({ news: () => [], petting: false, stirred: false, visiting: false }), tv: { study: { elapsed: null }, lounge: { elapsed: null } } })
  const friends = together(quiet({ world, s, player, modal, reduced, indoors: () => false, icon: () => '', tell: text => said.push(text), startHost: () => true, travel: at => Object.assign(s, at),
    fires: town, heavy: town, angels: town, tea: town, ropes: town, belaying: town, summits: town, home: () => ({}), sledding: nothing, points: quiet({}), sketch: quiet({}),
    dialog(html, kind) {
      modal.classList.add(kind)
      Object.assign(modal, { innerHTML: html, open: true, close: () => { modal.open = false } })
    } }))
  friends.mount()
  const timer = setInterval(() => friends.update(.03), 30), open = found.get('together').onclick
  const me = { s, said, friends, figures, modal, get news() { return friends.state().news }, sees: () => friends.others.map(p => p.slot), open: () => (open(), modal.innerHTML),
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
async function walk(count, reduced = true) {
  const all = Array.from({ length: count }, (_, i) => page(10 * i, reduced)), [host, ...guests] = all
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

test('a late find cannot reveal a friend who has started hiding again', async () => {
  const { all } = await walk(3)
  for (const [a, b] of [[0, 1], [1, 0], [1, 2]]) {
    const finder = all[a].friends, hider = all[b]
    const other = () => finder.others.find(p => p.slot === hider.friends.slot)
    hider.press('hide')
    await until(() => other()?.hid)
    const round = other().hideRound
    finder.sign('found', hider.friends.slot)
    hider.press('hide')
    hider.press('hide')
    await wait(450)
    assert.equal(hider.s.hid, true, 'only the previous round was found')
    await until(() => other()?.hid && other().hideRound !== round)
    finder.sign('found', hider.friends.slot)
    await until(() => !hider.s.hid)
  }
})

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

// The listener faces between two friends, both beyond the reach of a casual glance.
async function listenTogether(count, reduced = false) {
  const { all } = await walk(count, reduced)
  for (const [i, p] of all.entries()) {
    p.modal.close()
    Object.assign(p.s, { x: 4 * i, z: i === 1 ? 4 : 0, pitch: 0, yaw: (i - 1) * 3 * Math.PI / 4 })
    p.friends.moved(true)
  }
  await wait(1600)
  return all
}

function looking(page) {
  const root = page.figures.get(1)
  assert.ok(root.visible)
  assert.equal(page.friends.others.find(p => p.slot === 1).yaw, 0, 'the listener keeps the same heading')
  // Measure the whole turn, including shoulders and neck. The face points along local −Z.
  const [hips] = root.children, [chest] = hips.children, [head] = chest.children
  return head.getWorldDirection(head.position.clone()).negate()
}

test('a wave and a whistle turn a friend’s head on both the caller’s and the observer’s page', async () => {
  const [host, listener, other] = await listenTogether(3)
  for (const p of [host, other]) assert.ok(Math.abs(looking(p).x) < .1)
  host.friends.wave()
  await wait(600)
  for (const p of [host, other]) assert.ok(looking(p).x < -.2)
  await wait(1800)
  other.friends.sign('whistle')
  await wait(600)
  for (const p of [host, other]) assert.ok(looking(p).x > .2)
  await wait(1600)
  for (const p of [host, other]) assert.ok(Math.abs(looking(p).x) < .1)
  assert.equal(listener.s.yaw, 0)
})

test('the listener looks from the pointing friend to the spot, ignoring laser marks', async () => {
  const [host, , other] = await listenTogether(3)
  const spot = { x: -2, y: 14.5, z: -2 }
  other.friends.point(spot)
  await wait(420)
  for (const page of [other, host]) assert.ok(looking(page).x > .12, 'first watch the raised hand on the right')
  await wait(920)
  for (const page of [other, host]) {
    const face = looking(page)
    assert.ok(face.x < -.25 && face.y > .08, 'then look up and to the left')
  }
  await wait(1600)
  for (const page of [other, host]) assert.ok(Math.abs(looking(page).x) < .1)
  other.friends.point({ ...spot, grade: 1, y: 10 })
  await wait(1200)
  for (const page of [other, host]) assert.ok(Math.abs(looking(page).x) < .1)
})

function speak(page) {
  const { talk } = page.friends
  assert.ok(talk.key({ target: document.body }, 'u'))
  assert.ok(talk.key({ target: document.body, code: 'Digit1' }, '1'))
}

// Measure separation on the rendered face, independent of head rotation.
function mouth(page, slot) {
  const root = page.figures.get(slot)
  root.updateMatrixWorld(true)
  const { bones } = root.getObjectByName('body').skeleton
  const lip = name => root.position.clone().setFromMatrixPosition(bones[boneNames.indexOf(name)].matrixWorld)
  return lip('lipT').distanceTo(lip('lipB'))
}

test('a nearby speaker articulates a phrase and draws the listener’s gaze', async () => {
  const [host, listener, other] = await listenTogether(3)
  speak(other)
  let opening = 0
  for (let i = 0; i < 12; ++i) {
    await wait(50)
    opening = Math.max(opening, Math.min(mouth(host, 2), mouth(listener, 2)))
  }
  assert.ok(opening > .003, 'both host and guest see the speaker’s lips part')
  assert.equal(listener.friends.talk.state().lines.at(-1).slot, 2)
  for (const page of [host, other]) assert.ok(looking(page).x > .2)
  await wait(2500)
  for (const page of [host, listener]) assert.ok(mouth(page, 2) < .001)
  for (const page of [host, other]) assert.ok(Math.abs(looking(page).x) < .1)
})

test('a friend looks up at a burst, ducks at a hit and settles back', async () => {
  const [host] = await listenTogether(2)
  host.friends.notice('firework', { x: 4, y: 60, z: -10 })
  await wait(600)
  assert.ok(looking(host).y > .2)
  assert.equal(host.s.friendMotion, true)
  host.friends.notice('snow', { x: 4, y: 11.4, z: 3.8, by: 0, target: 1 })
  await wait(300)
  assert.ok(looking(host).y < -.1)
  await wait(1600)
  assert.ok(Math.abs(looking(host).y) < .1)
  assert.equal(host.s.friendMotion, false)
})

test('reduced motion keeps friends still through greetings, words, pointing and bursts', async () => {
  const [host, listener] = await listenTogether(2, true)
  speak(host)
  await wait(450)
  assert.ok(mouth(listener, 0) < .001)
  assert.ok(Math.abs(looking(host).x) < .1)
  host.friends.point({ x: 12, y: 12, z: -2 })
  await wait(1300)
  assert.ok(Math.abs(looking(host).x) < .1)
  host.friends.wave()
  await wait(600)
  assert.ok(Math.abs(looking(host).x) < .1)
  await wait(1800)
  host.friends.notice('firework', { x: 4, y: 60, z: -10 })
  await wait(600)
  assert.ok(Math.abs(looking(host).y) < .1)
  assert.equal(host.s.friendMotion, false)
})
