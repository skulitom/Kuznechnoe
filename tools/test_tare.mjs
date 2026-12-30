import assert from 'node:assert/strict'
import test from 'node:test'
import { fieldNotes, savedDiscoveries } from '../src/fieldNotes.js'
import { play } from '../src/gameMode.js'
import { nearHatch } from '../src/loadHatchPlan.js'
import { sameOffer, tappedOffer } from '../src/offers.js'
import { observationSheet } from '../src/paperLinks.js'
import { pocket } from '../src/pocket.js'
import { clues } from '../src/questTracker.js'
import { returnObstacle } from '../src/returnVisit.js'
import { datum } from '../src/stationPlan.js'
import { tareLabel, tarePlay, unloadAt, unloading } from '../src/tare.js'
import { latch, plate, plateEdge } from '../src/tarePlan.js'
import { worksPaper } from '../src/worksPaper.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const walker = {
  start: (x, z) => ({ x, z }), velocity: () => ({ up: 0 }), surface: () => datum,
}
const visitor = { x: latch.x, z: latch.z + 1.2 }
const peer = data => ({ ...plate, slot: 1, ...data })
function setup(data = {}, reduced = false, visit) {
  let stored = JSON.stringify({ neural: true, weighbill: 1 })
  const load = () => pocket(undefined, () => ({
    getItem: () => stored, setItem: (_, value) => { stored = value },
  }), null)
  const bag = load(), sounds = [], rides = []
  const s = { mode: 'walk', x: plate.x, z: plate.z, neural: bag.neural, weighbill: bag.weighbill,
    watch: { day: 5 }, arms: 1, flashlight: true, fov: 77, ...data }
  const scale = tarePlay({
    s, bag, visit, eye: () => plate.y + 1.77, offBy: () => s.off ?? 0,
    sound: (id, at) => sounds.push([id, at]),
    blocked: () => returnObstacle(s, walker, s.health ?? 100, false, 'freight'),
    travel(at) { rides.push(at); Object.assign(s, at) },
  })
  const tick = (time = .02, guests = [], dawn = false) => scale.step(time, guests, dawn, walker, reduced)
  const use = (peers = [], slot = 0) => scale.use(scale.target(), walker, peers, slot)
  tick(.6)
  return { s, scale, tick, sounds, rides, use, load, bag }
}

test('neither a shared cut, a fresh morning nor an unworn token is a personal rubbing', () => {
  const done = clues.left | clues.developed | clues.weighed
  for (const data of [{ weighbill: 0, discoveries: done }, { neural: false }, { watch: null }]) {
    const { s, scale, use } = setup(data)
    assert.ok(!s.tare && !scale.target() && !use())
  }
  const { s, tick, scale } = setup()
  assert.ok(scale.target())
  for (const key of ['jump', 'press', 'binoculars', 'onShoulders', 'offer', 'swimming', 'seat', 'seatMotion', 'climb', 'wave']) {
    s[key] = 1
    assert.ok(!scale.target(), key)
    delete s[key]
  }
  s.off = .15
  assert.ok(!scale.target())
  s.off = 0
  s.z = latch.z - .6
  assert.ok(!scale.target())
  play('explore')
  tick()
  assert.ok(!s.tare && !scale.target())
})

test('pressing a stuck ring tips it back, never boards, and a held tap cannot turn into a journey', () => {
  const { s, tick, scale, use, rides, sounds, load } = setup()
  const old = scale.target()
  assert.equal(old.what, 'pull')
  assert.equal(s.tare.needle, -.61)
  assert.equal(use(), true)
  assert.equal(use(), false)
  assert.equal(sounds.at(-1)[1], latch)
  tick(1)
  assert.equal(s.tare.pull, 0)
  s.jump = .043
  tick()
  assert.equal(s.tare.load, 1)
  s.jump = .164
  tick()
  assert.ok(s.tare.free && !scale.target())
  assert.deepEqual(sounds.at(-1), ['clink', latch])
  s.jump = 0
  tick(.5)
  const ready = scale.target()
  assert.equal(ready.what, 'ride')
  assert.match(tareLabel(ready.what), /61543963/)
  assert.equal(s.tare.swing, 1)
  assert.equal(s.tare.needle, 1)
  assert.ok(!sameOffer(old, ready) && !scale.use(old, walker, [], 0))
  const mark = { getBoundingClientRect: () => ({ left: 2, top: 2, width: 16, height: 16 }) }
  assert.equal(tappedOffer(ready, mark, { clientX: 10, clientY: 10 }), ready)
  assert.ok(!rides.length && !load().knows('zero-load'))
  s.health = 85
  assert.equal(typeof use(), 'string')
  delete s.health
  assert.equal(typeof use(unloading), 'string')
  assert.ok(s.tare.free && !rides.length)
  s.paper = 'rubbing'
  assert.equal(use(), true)
  assert.ok(!s.tare && !scale.target())
  assert.equal(rides.length, 1)
  assert.ok(nearHatch(s) && s.flashlight && s.fov === 77)
  const notes = fieldNotes(s, load(), 'shift').filter(n => n.id === 'zero-load')
  assert.deepEqual(notes, savedDiscoveries(['zero-load'])[0].notes)
  assert.equal(notes.length, 1)
  assert.equal(observationSheet(notes[0].id), 'rubbing')
})

test('walking past, hopping onto the plate or opening a menu cannot register zero', () => {
  for (const props of [{ x: plate.x + .57 }, { x: plate.x + 1, crouch: .67 }, { mode: 'map' }]) {
    const { s, tick } = setup()
    Object.assign(s, props)
    tick()
    Object.assign(s, { x: plate.x, mode: 'walk', jump: .16 })
    tick()
    assert.ok(!s.tare.free)
  }
  const { s, tick } = setup({ jump: .025 })
  s.jump = .35
  tick()
  assert.ok(!s.tare.free)
})

test('press down and step off still crouching to take the same route without jumping', () => {
  for (const reduced of [true, false]) {
    const { s, scale, tick } = setup({ crouch: .67 }, reduced)
    assert.equal(s.tare.needle, -1)
    s.x -= plateEdge + .03
    tick()
    assert.ok(s.tare.free)
    if (reduced) assert.equal(s.tare.swing, 1)
    else assert.ok(s.tare.swing < 1)
    assert.equal(scale.target().what, 'ride')
    s.mode = 'map'
    tick()
    assert.ok(!scale.target())
    s.mode = 'walk'
    tick()
    assert.equal(scale.target().what, 'ride')
    s.watch.day++
    tick()
    assert.ok(!s.tare.free)
    tick(.5)
    assert.equal(scale.target().what, 'pull')
    tick(.1, [], true)
    assert.ok(!s.tare)
  }
})

test('a partner may operate the treadle, never the passenger’s ring', () => {
  const { s, tick, use, rides } = setup(visitor)
  const airborne = peer({ y: plate.y + .2, jumping: true })
  for (const gone of [[], [peer({ busy: 'away' })], [peer({ y: plate.y - 1 })],
    [peer({ onShoulders: true })], [peer({ climbing: true })]]) {
    tick(.1, [peer()])
    tick(.1, gone)
    tick(.1, [airborne])
    assert.ok(!s.tare.free)
  }
  tick(.1, [peer()])
  tick(.1, [peer({ told: airborne })])
  assert.ok(s.tare.free)
  tick(.6)
  assert.ok(!rides.length)
  assert.ok(use([peer()]))
  assert.ok(nearHatch(s))
  const guest = setup(visitor)
  guest.tick(.1, [peer({ crouch: .67 })])
  guest.tick(.1, [peer({ crouch: .67, x: plate.x + .61 })])
  assert.ok(guest.s.tare.free)
  guest.s.z += 8
  guest.tick()
  assert.ok(!guest.s.tare)
})

test('a new partner cannot release the scales with the previous visitor’s step', () => {
  for (const arrival of [peer({ y: plate.y + .2, jumping: true }), peer({ crouch: .8, x: plate.x + .61 })]) {
    let visit = {}
    const { s, tick, sounds } = setup(visitor, false, () => visit)
    tick(.1, [peer({ crouch: .8 })])
    // Both the departure and the replacement can arrive before the next frame.
    visit = {}
    tick(.1, [peer({ told: arrival })])
    assert.ok(!s.tare.free)
    assert.ok(!sounds.some(([sound]) => sound === 'clink'))
    tick(.1, [peer({ crouch: .8 })])
    tick(.1, [arrival])
    assert.ok(s.tare.free)
  }
})

test('the unloading places serve four simultaneous arrivals including two obstructed first choices', () => {
  const [a, b] = unloading
  const others = [0, 1, 2, 3].map(slot => peer({ slot }))
  for (const p of others) assert.equal(unloadAt(walker, others.filter(q => q !== p), p.slot), unloading[p.slot])
  const blocked = { ...walker, start: (x, z) => ({ x: x === a.x ? x + .1 : x, z }),
    surface: x => x === b.x ? datum + .26 : datum }
  assert.equal(unloadAt(blocked, others.slice(1), 0), unloading[4])
  assert.equal(unloadAt(blocked, others.filter(q => q.slot !== 1), 1), unloading[5])
  // The first two places are occupied. The next two still belong to
  // the other riders, even before their approach has been reported.
  const moving = [{ ...a, told: b, slot: 1 }]
  assert.equal(unloadAt(walker, moving, 0), unloading[4])
  assert.equal(unloadAt(walker, moving, 2), unloading[2])
  assert.equal(unloadAt(walker, [...unloading], 0), undefined)
})

test('a walker between the first unloading places leaves separate spares even before the next two poses', () => {
  const [a, b] = unloading
  const friend = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, slot: 3 }
  const first = unloadAt(walker, [friend], 0)
  const second = unloadAt(walker, [friend, peer({ slot: 0, z: plate.z + 8 })], 1)
  const third = unloadAt(walker, [friend, peer({ slot: 1, z: plate.z + 8 })], 2)
  assert.ok(first && second && third)
  assert.equal(new Set([first, second, third]).size, 3)
  assert.equal(unloadAt(walker, [friend, { ...first, slot: 0 }], 1), second)
})

test('only the underside carries the same wagon number as the scale ring', () => {
  const { front, back } = worksPaper('rubbing', { discoveries: clues.left }, {})
  assert.match(front, /19[.]980/)
  assert.doesNotMatch(front, /61543963/)
  assert.match(back, /61543963/)
  assert.doesNotMatch(back, /jump|crouch|прыж|присед/i)
})
