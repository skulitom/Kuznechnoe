// The page's own side of a shared walk: src/together.js with just enough of a browser around it.
import assert from 'node:assert/strict'
import { beforeEach } from 'node:test'
import { catchUp } from '../src/gameLoop.js'
import { internet, until, wait } from './coopNetwork.mjs'
import { ownTime } from './ownTime.mjs'
import { installPageImports } from './pageParts.mjs'

const { test } = ownTime()

const nothing = () => {}
const pen = new Proxy({}, { get: (_, k) => /Gradient$/.test(k) ? () => ({ addColorStop: nothing }) : k === 'measureText' ? words => ({ width: words.length }) : nothing, set: () => true })
// Whatever is asked of an element, it takes without a word.
const element = () => new Proxy({ style: { setProperty: nothing }, dataset: {}, classList: { add: nothing, remove: nothing, toggle: nothing, contains: () => false }, querySelector: element, querySelectorAll: () => [], get children() { return Array.from({ length: 9 }, element) }, getContext: () => pen, getBoundingClientRect: () => ({}) }, { get: (o, k) => k in o ? o[k] : k === 'parentNode' ? element() : typeof k === 'string' && !/^on/.test(k) ? nothing : undefined })
const kept = new Map(), page = element(), heard = {}
beforeEach(() => kept.clear())
Object.assign(globalThis, {
  Path2D: class { constructor() { return pen } },
  requestAnimationFrame: run => setTimeout(run, 16),
  document: { createElement: element, getElementById: () => page, addEventListener: nothing, hidden: false, body: element() },
  MutationObserver: class { observe() {} },
  location: new URL('https://example.test/'),
  window: { addEventListener: (what, then) => { heard[what] = then }, removeEventListener: nothing, performance: { getEntriesByType: () => [{ type: 'reload' }] }, sessionStorage: { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: k => kept.delete(k) } },
})
window.document = document

const net = internet()
installPageImports(net.on('host'))
const { together } = await import('../src/together.js')
const { keepForLater, keepGroup, resumeGame, takeResume } = await import('../src/resume.js')
const { position, walkParty } = await import('../src/walkParty.js')
const { walkPeer } = await import('../src/walkPeer.js')
const { sketchMap } = await import('../src/sketch.js')

const code = 'K1-' + 'a'.repeat(32) + '-' + 'b'.repeat(32)
const player = { surface: () => 10, climbing: false, onRoof: false, giveWay: () => false, beside: p => ({ x: p.x + 1, z: p.z }) }
const stands = more => ({ mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, jump: 0, immersion: 0, season: 1, weather: 'clear', timeOfDay: 'daytime', event: 'none', planted: [], worn: [], ...more })
// A map to draw on, a metre to the pixel. What is drawn stays in the page's own browser.
function paper(s, friends, shelf = {}) {
  const sketch = sketchMap({ s, icon: () => '', bar: element(), reduced: true, mouse: () => true, padded: () => false, friends, walker: () => null, tell: nothing, hint: nothing, refresh: nothing,
    chart: { view: { x: 0, z: 0, scale: 1 }, unproject: (x, z) => [x, z], point: (x, z) => [x, z], onto: nothing, people: nothing }, browser: { localStorage: shelf, addEventListener: nothing } })
  return Object.assign(sketch, {
    line(x, z) {
      const at = (clientX, clientY) => ({ pointerId: 1, pointerType: 'mouse', button: 2, buttons: 2, clientX, clientY })
      sketch.down(at(x, z))
      for (let i = 1; i < 30; i++) sketch.move(at(x + 9 * i, z + 20 * (i % 2)))
      sketch.up(at(x, z))
    },
    // How many lines there are of each number.
    count: () => sketch.status().by.join(),
  })
}
const quiet = known => () => new Proxy(known, { get: (o, k) => o[k] ?? nothing })
// This page comes back from a refresh and carries on as the host, or as a guest.
function open(slot = 0, shelf) {
  const s = stands(), seen = { asked: 0, figures: [], s, sketch: paper(s, () => friends, shelf) }
  const friends = together({ s, player, sketch: seen.sketch, reduced: false, invalidate: () => seen.asked++, icon: () => '', tell: nothing, dialog: nothing, startHost: () => true, travel: at => Object.assign(s, at), onConditions: nothing,
    modal: { open: false, classList: page.classList, close: nothing }, points: { arm: () => null, forget: nothing, receive: nothing },
    world: { addVisitor: root => seen.figures.push(root.userData.slot), cats: { hear: nothing, news: () => [], at: () => null }, tv: { study: { elapsed: null }, lounge: { elapsed: null } } },
    ...Object.fromEntries(['fires', 'heavy', 'angels', 'tea', 'ropes', 'belaying', 'summits'].map(k => [k, quiet({ news: () => [], row: () => '' })])) })
  friends.mount()
  if (slot !== null) keepGroup({ code, host: !slot, slot, me: 'c'.repeat(32), at: position(s, player) })
  assert.ok(resumeGame().together)
  friends.resume()
  return Object.assign(seen, { friends })
}
// A friend on another page.
async function friend(name, more, hosts) {
  const { Peer, Socket } = net.on(name), g = { s: stands(more), seen: new Map() }
  g.sketch = paper(g.s, () => ({ nameOf: () => '', shown: [] }))
  g.sketch.begin(!!hosts)
  g.party = walkParty({ makePeer: (id, pass, lead) => walkPeer(Peer, id, pass, { Socket, ...lead }), clock: () => performance.now(), sample: () => ({ ...position(g.s, player), ...g.also }), receive: (p, first, slot) => g.seen.set(slot, p), changed: state => { g.state = state },
    onSketch: (...news) => g.sketch.receive(...news), nextSketch: (...link) => g.sketch.next(...link), removed: slot => hosts && g.sketch.left(slot) })
  if (hosts) g.party.start(code, { host: true, code, slot: 0, me: 'd'.repeat(32) })
  else g.party.start(code)
  await until(() => hosts ? g.state === 'waiting' : g.seen.size, 8000)
  return g
}
// How often the friends ask for the whole picture in so many steps of the game.
async function asked(page, steps, each = nothing) {
  page.asked = 0
  let count = 0
  for (let i = 0; i < steps; i++) {
    const before = page.asked
    each(i)
    await wait(16)
    page.friends.update(1 / 60)
    count += page.asked > before
  }
  return count / steps
}

test('friends who stand still or are far away do not make the page draw all the time', async t => {
  const page = open()
  // Their figure is made while nobody has to wait for it.
  await until(() => page.figures.length)
  assert.equal(page.friends.others.length, 0)
  const one = await friend('one', { x: 6, z: -4 })
  t.after(() => {
    one.party.leave()
    heard.pagehide()
  })
  await until(() => page.friends.others.length === 1)
  assert.deepEqual(page.figures, [1])
  await asked(page, 60)
  assert.equal(await asked(page, 140), 0, 'though they say every two seconds that they are there')
  const walk = i => {
    one.s.x += .05
    one.party.moved()
  }
  assert.ok(await asked(page, 40, walk) > .9)
  one.s.x = 300
  await asked(page, 60)
  assert.equal(await asked(page, 30, walk), 0)
  assert.ok(page.friends.others[0].x > 300)
  // Looked at through binoculars, or from above.
  page.s.fov = 12
  assert.ok(await asked(page, 30, walk) > .9)
  page.s.fov = 73
  page.s.mode = 'aerial'
  assert.ok(await asked(page, 30, walk) > .9)
})

test('while the map camera moves, changes to clips and hats reach friends at the last walking position', async t => {
  const page = open(), one = await friend('one')
  t.after(() => {
    one.party.leave()
    heard.pagehide()
  })
  const me = () => one.seen.get(0)
  const { x, z } = me()
  Object.assign(page.s, { mode: 'map', x: 805, z: 925, gear: { neck: 'whistle' }, hat: 'cap' })
  page.friends.moved(true)
  await until(() => me().gear?.neck === 'whistle')
  assert.deepEqual([me().x, me().z, me().hat], [x, z, 'cap'])
  Object.assign(page.s, { gear: {}, hat: null })
  page.friends.moved(true)
  await until(() => me().hat === null)
  assert.deepEqual([me().x, me().z, me().gear], [x, z, undefined])
})

test('a friend who stops is drawn where they stopped, on the map and in the water too', async t => {
  const page = open(), one = await friend('one', { x: 6, z: -4 })
  t.after(() => {
    one.party.leave()
    heard.pagehide()
  })
  await until(() => page.friends.others.length === 1)
  // The last picture asked for shows them where they are.
  let drawn
  page.s.mode = 'map'
  await asked(page, 80, i => {
    if (page.asked) drawn = page.friends.others[0].x
    page.asked = 0
    if (i > 30) return
    one.s.x += .05
    one.party.moved()
  })
  assert.ok(Math.abs(drawn - one.s.x) < .001, `${drawn} instead of ${one.s.x}`)
  // Far out in the lake, and the mirror still follows, only not as often as nearby.
  page.s.mode = 'walk'
  const swim = async () => {
    const seen = new Set()
    await asked(page, 30, () => {
      one.s.x += .02
      one.party.moved()
      seen.add(page.friends.stirring)
    })
    return Math.max(...seen)
  }
  Object.assign(one.s, { x: 6, immersion: .5 })
  assert.equal(await swim(), 2)
  one.s.x = 200
  await swim()
  assert.equal(await swim(), 1)
  await asked(page, 60)
  assert.equal(page.friends.stirring, 0)
})

test('a page that draws seldom says every step once, though the timeline of Safari runs on between two pictures', async t => {
  const page = open(), one = await friend('one', { x: 6, z: -4 }), places = []
  let picture
  document.timeline = { get currentTime() { return picture ?? performance.now() } }
  t.after(() => {
    delete document.timeline
    one.party.leave()
    heard.pagehide()
  })
  await until(() => page.friends.others.length === 1)
  one.seen = { set: (_, p) => places.push(p.x) }
  for (let i = 0; i < 7; i++) {
    picture = performance.now()
    page.s.x++
    page.friends.moved()
    page.friends.update(.1)
    picture = null
    await wait(160)
  }
  assert.deepEqual(places.filter(Boolean), [1, 2, 3, 4, 5, 6, 7])
})

test('whoever replaces a rider is drawn where they joined', async t => {
  const page = open(), one = await friend('one', { x: .9, z: 0, onShoulders: true, jump: 1.5 })
  let two
  t.after(() => {
    one.party.leave()
    two?.party.leave()
    heard.pagehide()
  })
  await until(() => page.friends.others.length === 1)
  await asked(page, 20)
  const [rider] = page.friends.others
  assert.ok(rider.onMe && Math.abs(rider.x) < .01)
  one.party.leave()
  await until(() => !page.friends.others.length)
  two = await friend('two', { x: 20, z: 0 })
  await until(() => page.friends.others.length === 1)
  page.friends.update(1 / 60)
  const [arrival] = page.friends.others
  assert.equal(arrival.slot, rider.slot)
  assert.equal(arrival.x, 20)
  assert.ok(!arrival.onMe)
})

test('whoever stands on my shoulders can rest there, and falls asleep on the ground when I walk off', async t => {
  const page = open(), one = await friend('one', { x: 0, z: 0, onShoulders: true, jump: 1.5 })
  t.after(() => {
    one.party.leave()
    heard.pagehide()
  })
  await until(() => page.friends.others.length === 1)
  const [they] = page.friends.others, up = () => page.friends.others[0].y - 10
  await asked(page, 80)
  assert.ok(they.onShoulders && up() > 1)
  assert.equal(await asked(page, 60), 0)
  assert.equal(page.friends.stirring, 0)
  // Their page is in the background and says the same as before.
  one.s.busy = 'away'
  one.party.moved()
  await asked(page, 30)
  assert.ok(up() > 1)
  await asked(page, 60, () => { page.s.x += .06 })
  assert.equal(up(), 0)
  Object.assign(one.s, { onShoulders: false })
  one.party.moved()
  await asked(page, 30)
  assert.equal(up(), 0, 'nor in the middle of a jump')
  // But on a rock they hold on.
  one.also = { climbing: true }
  one.party.moved()
  await asked(page, 30)
  assert.equal(up(), 1.5)
})

test('a page in the background catches up once a second without seeing anybody run', async t => {
  const page = open(), one = await friend('one', { x: 6, z: -4 })
  t.after(() => {
    one.party.leave()
    heard.pagehide()
  })
  await until(() => page.friends.others.length === 1)
  let fastest = 0, caught = performance.now(), was = 6
  const start = caught, walk = setInterval(() => {
    one.s.x = 6 + (performance.now() - start) * .003
    one.party.moved()
  }, 16)
  t.after(() => clearInterval(walk))
  for (let i = 0; i < 4; i++) {
    await wait(1000)
    const now = performance.now()
    catchUp(caught, now, (dt, stamp) => {
      page.friends.update(dt, stamp)
      const { x } = page.friends.others[0]
      if (i) fastest = Math.max(fastest, (x - was) / dt)
      was = x
    })
    caught = now
  }
  assert.ok(was > 14 && fastest < 5, `${fastest} m/s instead of 3, up to ${was}`)
})

test('a guest who closed the tab can resume the same shared walk in a new one', async t => {
  const previous = window, storage = new Map()
  globalThis.window = { ...previous, location, localStorage: {
    getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k),
  } }
  const host = await friend('other', {}, true)
  t.after(() => {
    host.party.leave()
    heard.pagehide()
    globalThis.window = previous
  })
  const page = open(1)
  await until(() => page.friends.others.length === 1, 8000)
  const slot = page.friends.slot
  heard.pagehide()
  keepForLater(page.s)
  kept.clear()
  window.performance = { getEntriesByType: () => [{ type: 'navigate' }] }
  await wait(500)
  const choice = resumeGame()
  assert.ok(choice?.together && takeResume(choice))
  const fresh = open(null)
  await until(() => fresh.friends.others.length === 1, 12000)
  assert.equal(fresh.friends.slot, slot)
  assert.equal(host.party.guests.length, 1)
})

test('whoever hides stays hidden while the host refreshes the page', async t => {
  let host = await friend('other', {}, true)
  const page = open(1)
  t.after(() => {
    host.party.leave()
    heard.pagehide()
  })
  await until(() => host.seen.has(1) && page.friends.others.length === 1, 8000)
  assert.deepEqual(page.figures, [0])
  page.s.hid = true
  page.friends.moved()
  await until(() => host.seen.get(1).hid)
  host.party.pause()
  await until(() => page.friends.state().status === 'returning')
  assert.ok(page.s.hid)
  await wait(500)
  host = await friend('other', {}, true)
  await until(() => host.seen.has(1), 12000)
  assert.ok(host.seen.get(1).hid)
})

test('everybody has the same drawings on the map: friends, whoever comes later, and a page after a refresh', async t => {
  const shelf = {}
  let page = open(0, shelf)
  const one = await friend('one', { x: 6, z: -4 }), people = [one]
  t.after(() => {
    for (const { party } of people) party.leave()
    heard.pagehide()
  })
  page.sketch.line(100, 100)
  one.sketch.line(100, 200)
  one.sketch.line(100, 300)
  await until(() => page.sketch.count() === '1,2,0,0' && one.sketch.count() === '1,2,0,0', 5000)
  const two = await friend('two', { x: -6, z: -4 })
  people.push(two)
  await until(() => two.sketch.count() === '1,2,0,0', 5000)
  two.sketch.line(100, 400)
  await until(() => [page, one, two].every(p => p.sketch.count() === '1,2,1,0'), 5000)
  // The host loads the page again, and draws on.
  heard.pagehide()
  await wait(300)
  page = open(0, shelf)
  await until(() => one.state === 'connected' && two.state === 'connected' && page.friends.others.length === 2, 12000)
  page.sketch.line(100, 500)
  await until(() => [page, one, two].every(p => p.sketch.count() === '2,2,1,0'), 5000)
  // Undone, it is gone for everybody.
  page.sketch.undo()
  await until(() => [page, one, two].every(p => p.sketch.count() === '1,2,1,0'), 5000)
})

test('whoever leads on after the host has all the drawings, and anybody may rub out those of the one who left', async t => {
  const host = await friend('other', {}, true), people = [host]
  const page = open(1)
  t.after(() => {
    for (const { party } of people) party.leave()
    heard.pagehide()
  })
  await until(() => host.seen.has(1) && page.friends.others.length === 1, 8000)
  const one = await friend('one', { x: 6, z: -4 })
  people.push(one)
  host.sketch.line(100, 100)
  page.sketch.line(100, 200)
  one.sketch.line(100, 300)
  await until(() => [host, page, one].every(p => p.sketch.count() === '1,1,1,0'), 5000)
  const rub = sketch => {
    for (const [what, y] of [['down', 80], ['move', 140], ['up', 140]]) sketch[what]({ pointerId: 1, pointerType: 'pen', button: 5, buttons: 32, clientX: 150, clientY: y })
  }
  rub(page.sketch)
  await wait(300)
  assert.equal(page.sketch.count(), '1,1,1,0', 'not while they are here')
  host.party.handOver()
  await until(() => page.friends.state().host && page.friends.others.length === 1, 12000)
  const two = await friend('two', { x: -6, z: -4 })
  people.push(two)
  await until(() => two.sketch.status().lines === 3, 5000)
  assert.equal(two.sketch.status().mine, 0)
  rub(two.sketch)
  await until(() => [page, one, two].every(p => p.sketch.status().lines === 2), 5000)
  assert.deepEqual([page, one, two].map(p => p.sketch.status().mine), [1, 1, 0])
})
