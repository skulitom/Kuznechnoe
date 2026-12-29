import assert from 'node:assert/strict'
import test from 'node:test'
import { household } from '../src/household.js'
import { advanceKitchen, kitchenStores } from '../src/kitchenStore.js'
import { townBook } from '../src/resume.js'
import { spot } from '../src/teaPlan.js'
import { yardGate } from '../src/yardGate.js'
import { play } from '../src/gameMode.js'
import { pocket } from '../src/pocket.js'

const gate = side => ({ x: yardGate.x + side, y: 10, z: yardGate.z })
const open = index => ({ act: 'open', index }), close = index => ({ act: 'close', index }), take = index => ({ act: 'take', index })
function walker(slot = 0, options = {}) {
  const s = spot([1.48, -3.81])
  const sent = [], requests = [], bag = [], dropped = [], heard = [], nearby = []
  const play = household({
    s, reduced: true, terrain: () => 10, guest: () => !!slot, slot: () => slot,
    others: () => nearby, send: text => sent.push(text), ask: text => !!requests.push(text),
    fits: () => !s.full, take: id => bag.push(id), overflow: id => dropped.push(id),
    refuse: () => { s.refused = true }, sound: kind => heard.push(kind), ...options,
  })
  const request = host => host.requested(requests.shift(), s, slot)
  return { ...play, s, sent, requests, bag, dropped, heard, nearby, request }
}

test('the kitchen checks the moving drawer, cupboard clearance and reach before handing over anything', () => {
  const a = walker(0, { reduced: false })
  assert.ok(!a.use(take(0)))
  assert.ok(a.use(open(0)))
  assert.ok(!a.use(take(0)))
  advanceKitchen(a.s, 1)
  assert.ok(a.use(take(0)))
  assert.ok(!a.use(take(0)))
  assert.ok(a.use(open(2)))
  advanceKitchen(a.s, 1)
  assert.ok(!a.use(take(2)), 'the drawer above still covers the juice')
  assert.ok(a.use(close(0)))
  assert.ok(!a.use(take(2)))
  advanceKitchen(a.s, 1)
  assert.ok(a.use(take(2)))
  a.s.full = true
  assert.ok(a.use(open(1)))
  advanceKitchen(a.s, 1)
  assert.ok(!a.use(take(1)) && a.s.refused)
  a.s.full = false
  assert.ok(a.use(take(1)))
  assert.deepEqual(a.bag, [0, 2, 1].map(i => kitchenStores[i].item))
  a.fresh()
  assert.equal(a.row(), '0000000')
  assert.ok(a.use(open(1)))
  advanceKitchen(a.s, 1)
  assert.ok(a.use(take(1)))
})

test('returning to a saved walk or joining late settles every front and never repeats a pickup', () => {
  const host = walker()
  host.use(open(0))
  host.use(take(0))
  host.use(open(1))
  Object.assign(host.s, gate(1))
  assert.ok(host.use({ act: 'gate', open: false }))
  const storage = () => {
    const map = new Map()
    return { getItem: key => map.get(key), setItem: (key, val) => map.set(key, val) }
  }
  const browser = { localStorage: storage(), sessionStorage: storage() }
  assert.ok(townBook(browser).keep({ home: { household: host.row() } }))
  for (const slot of [0, 1]) {
    const late = walker(slot, { reduced: false })
    assert.ok(late.match(townBook(browser).last(!!slot).home.household))
    assert.equal(late.row(), host.row())
    assert.equal(late.s.yardGateSwing, 1)
    assert.equal(late.s.yardGateOut, host.s.yardGateOut)
    assert.equal(late.s[kitchenStores[1].at], 1)
    assert.ok(!late.use(take(0)))
    assert.deepEqual(late.bag, [])
    assert.deepEqual(late.heard, [])
  }
})

test('a race between two guests awards one item to the confirmed visitor only', () => {
  const host = walker(), one = walker(1), two = walker(2)
  assert.ok(one.use(open(0)) && one.request(host))
  assert.ok(!host.requested('open 0', one.s, 1), 'a repeated open cannot close the drawer')
  for (const guest of [one, two]) {
    assert.ok(guest.match(host.sent[0]))
    assert.ok(guest.use(take(0)))
  }
  assert.ok(two.request(host))
  assert.ok(!one.request(host))
  assert.ok(!host.use(take(0)) && !host.use(close(0)))
  const offer = host.sent.at(-1)
  assert.ok(!one.match(offer))
  assert.ok(two.match(offer))
  assert.ok(!two.match(offer))
  const accept = two.requests[0]
  assert.ok(!host.requested(accept, one.s, 1))
  assert.ok(two.request(host))
  assert.ok(!host.requested(accept, two.s, 2))
  const receipt = host.sent.at(-1)
  two.step(8)
  for (const guest of [one, two]) {
    assert.ok(guest.match(receipt))
    assert.ok(!guest.match(receipt))
    assert.equal(guest.row(), host.row())
    assert.ok(!guest.use(take(0)))
  }
  assert.deepEqual(two.bag, [kitchenStores[0].item])
  assert.deepEqual(one.bag, [])
  assert.deepEqual(host.bag, [])
})

test('a full bag releases the offer, and a bag filled after confirmation leaves one physical item', () => {
  const host = walker(), guest = walker(1)
  host.use(open(1))
  guest.match(host.row())
  assert.ok(guest.use(take(1)) && guest.request(host))
  guest.s.full = true
  assert.ok(guest.match(host.sent.at(-1)) && guest.s.refused)
  assert.ok(guest.request(host))
  assert.ok(!host.s[kitchenStores[1].taken])
  guest.s.full = false
  assert.ok(guest.use(take(1)) && guest.request(host))
  assert.ok(guest.match(host.sent.at(-1)))
  guest.s.full = true
  assert.ok(guest.request(host))
  guest.match(host.sent.at(-1))
  guest.match(host.sent.at(-1))
  assert.deepEqual(guest.dropped, [kitchenStores[1].item])
  assert.deepEqual(guest.bag, [])
  assert.ok(!host.use(take(1)))
})

test('invalid requests, obstructed sweeps, expired offers and moving out of reach leave the contents intact', () => {
  const host = walker(), guest = walker(1)
  for (const text of ['open 5', 'take 0', 'gate 2', 'close 1 9', 'accept 2 8', 'offer 2 1 999', 'open 0 extra'])
    assert.ok(!host.requested(text, guest.s, 1))
  for (const text of [undefined, '', '2000000', '0000003', '00000000', '1000000 live 0 1 1'])
    assert.ok(!guest.match(text))
  assert.ok(!host.requested('open 0', { ...guest.s, y: guest.s.y + 2.96 }, 1))
  host.nearby.push({ ...spot([1, -3.94]), slot: 2 })
  assert.ok(!host.requested('open 0', guest.s, 1))
  host.nearby.pop()
  assert.ok(host.requested('open 0', guest.s, 1))
  guest.match(host.row())
  assert.ok(guest.use(take(0)) && guest.request(host))
  guest.step(5)
  host.step(5)
  assert.ok(!guest.match(host.sent.at(-1)))
  assert.ok(guest.use(take(0)) && guest.request(host))
  assert.ok(guest.match(host.sent.at(-1)))
  Object.assign(guest.s, spot([4, 0]))
  assert.ok(!guest.request(host))
  assert.ok(host.use(take(0)))
})

for (const mode of ['explore', 'tuesday']) test(mode + ' kitchen supplies reveal useful recipes and make both tools', () => {
  play(mode)
  let saved
  const storage = { getItem: () => saved, setItem: (_, data) => { saved = data } }
  const load = () => pocket(() => {}, () => storage, null)
  const bag = load()
  const player = walker(0, { take: id => bag.buyFood(id) })
  for (const i of [0, 1, 2]) {
    assert.ok(player.use(open(i)))
    assert.ok(player.use(take(i)))
    assert.ok(player.use(close(i)))
  }
  assert.ok(bag.knowsRecipe('light') && bag.knowsRecipe('tracker'))
  assert.ok(bag.craft('light', 1, 'rest-alenka'))
  assert.ok(bag.craft('tracker', 1, 'rest-smetana', 'rest-juice-apple'))
  assert.deepEqual(load().state().crafts, { light: 1, tracker: 1 })
  assert.deepEqual(load().rests(), [])
  assert.equal(player.row(), '0101010')
})

test('the garden gate opens away from the caller and stays clear of the host and other walkers', () => {
  for (const side of [-1, 1]) {
    const host = walker(), guest = walker(1)
    Object.assign(guest.s, gate(side))
    Object.assign(host.s, gate(-side))
    assert.ok(guest.use({ act: 'gate', open: false }))
    assert.ok(!guest.request(host), 'the host is in the swept area')
    Object.assign(host.s, spot([1.48, -3.81]))
    assert.ok(!host.requested('gate 1', { ...guest.s, y: 20 }, 1))
    assert.ok(guest.use({ act: 'gate', open: false }) && guest.request(host))
    assert.ok(guest.match(host.sent.at(-1)))
    assert.equal(guest.s.yardGateOut, yardGate.outward(guest.s.x, guest.s.z))
    assert.equal(guest.s.yardGateSwing, 1)
    assert.ok(!guest.use({ act: 'gate', open: false }))
    assert.ok(guest.use({ act: 'gate', open: true }) && guest.request(host))
    assert.ok(guest.match(host.sent.at(-1)))
    assert.equal(guest.s.yardGateSwing, 0)
  }
})

test('a late drawer or cupboard stops for anybody who stepped in before a reduced-motion update', () => {
  for (const [index, store] of kitchenStores.entries()) for (const visitor of [false, true]) {
    const host = walker(), guest = walker(1)
    assert.ok(host.use(open(index)))
    const person = visitor ? {} : guest.s
    if (visitor) guest.nearby.push(person)
    Object.assign(person, spot([1, store.d]))
    assert.ok(guest.match(host.sent.at(-1)))
    assert.equal(guest.row(), host.row())
    assert.equal(guest.s[store.at], 0)
    assert.ok(!guest.use(take(index)))
    Object.assign(person, spot([1.53, -4.15]))
    assert.ok(advanceKitchen(guest.s, .01, true, guest.nearby))
    assert.equal(guest.s[store.at], 1)
  }
})

test('a late reduced-motion gate waits for a visitor in either swing before opening or closing', () => {
  for (const side of [-1, 1]) for (const opening of [false, true]) {
    const host = walker(), guest = walker(1)
    Object.assign(host.s, gate(side))
    assert.ok(host.use({ act: 'gate', open: false }))
    if (!opening) {
      assert.ok(guest.match(host.row()))
      assert.ok(host.use({ act: 'gate', open: true }))
    }
    const [x, z] = yardGate.point(0, host.s.yardGateOut ? .9 : -.9)
    guest.nearby.push({ x, z, y: 10 })
    assert.ok(guest.match(host.sent.at(-1)))
    assert.equal(guest.row(), host.row())
    assert.equal(guest.s.yardGateSwing, +!opening)
    guest.nearby.length = 0
    assert.ok(yardGate.advance(guest.s, .01, true))
    assert.equal(guest.s.yardGateSwing, +opening)
  }
})

test('a gate reopened from the other side waits for both arcs after a late close', () => {
  const point = (u, d) => {
    const [x, z] = yardGate.point(u, d)
    return { x, y: 10, z }
  }
  for (const reduced of [true, false]) for (const side of [-1, 1]) {
    const host = walker(), guest = walker(1, { reduced })
    Object.assign(host.s, point(.77, -side * 1.45))
    assert.ok(host.use({ act: 'gate', open: false }))
    assert.ok(guest.match(host.row()))
    const original = yardGate.rotation(guest.s)
    // The host's close and second open arrive while we are still crossing.
    Object.assign(guest.s, point(0, 0))
    guest.nearby.push(point(-yardGate.width / 2, -side))
    assert.ok(host.use({ act: 'gate', open: true }))
    assert.ok(guest.match(host.sent.at(-1)))
    Object.assign(host.s, point(.77, side * 1.45))
    assert.ok(host.use({ act: 'gate', open: false }))
    assert.ok(guest.match(host.sent.at(-1)))
    assert.equal(guest.row(), host.row(), 'share the intended side')
    assert.equal(yardGate.rotation(guest.s), original, 'keep the leaf where it is')
    const step = () => yardGate.advance(guest.s, 1, reduced, guest.nearby)
    assert.ok(!step())
    Object.assign(guest.s, point(0, 4))
    assert.ok(step())
    assert.equal(guest.s.yardGateSwing, 0)
    assert.ok(!step(), 'a second friend is in the opposite arc')
    guest.nearby.length = 0
    assert.ok(step())
    assert.equal(yardGate.rotation(guest.s), yardGate.rotation(host.s))
  }
})
