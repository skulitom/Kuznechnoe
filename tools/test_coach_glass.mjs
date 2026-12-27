import assert from 'node:assert/strict'
import test from 'node:test'
import { readUse, writeUse } from '../src/busyPlan.js'
import { coachPlay } from '../src/coachGlass.js'
import { coachGlass } from '../src/coachGlassPlan.js'
import { discoveryList, fieldNotes, savedDiscoveries } from '../src/fieldNotes.js'
import { play } from '../src/gameMode.js'
import { sameOffer } from '../src/offers.js'
import { pocket } from '../src/pocket.js'
import { railwayNote, railwayTask } from '../src/railwayLead.js'
import { datum, deck, express, railLocal, railPoint } from '../src/stationPlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const [u] = railLocal(coachGlass.x, coachGlass.z)
function position(w) {
  const [x, z] = railPoint(u, w)
  return { x, z, y: datum + deck }
}
const inside = position(express.w), outside = position(.92)
const pass = { neural: true, issued: true, railway: 3 }
const paired = { ...pass, coachPrint: 3 }
const site = { x: 573, z: -1481, yaw: .3 }
const booked = { ...paired, seatReturn: { ...site, overnight: false } }
const flat = {
  stand: () => ({ level: 6, raised: 0 }), blockedAt: () => false, groundAt: () => 'grass',
  start: (x, z) => ({ x, z }), floor: () => 6, surface: () => 6, soil: () => 6, snowDepth: () => 0,
}
const notes = bag => fieldNotes({}, bag, 'rail').map(n => n.id)

function setup(seed = {}, at = outside) {
  let saved = JSON.stringify(seed)
  const disk = { getItem: () => saved, setItem(_, next) {
    if (disk.full) throw Error('quota')
    saved = next
  } }
  const load = () => pocket(undefined, () => disk, null)
  const s = { mode: 'walk', watch: { day: 1 }, flashlight: true, fov: 82, ...at }
  const bag = load(), sounds = [], rides = []
  const coach = coachPlay({ s, bag, eye: () => datum + deck + 1.77, offBy: () => 0,
    sound: id => sounds.push(id), travel: spot => rides.push(spot), blocked: () => s.problem })
  const tick = (dt = .02, others = [], turning = false) => coach.step(dt, others, turning)
  const use = (shown = coach.target(), player = flat, others = []) => coach.use(shown, player, others)
  tick()
  return { s, bag, disk, load, sounds, rides, coach, tick, use }
}

test('a cold window answers a touch, keeps one impression and waits for a real dawn', () => {
  const a = setup()
  const breath = a.coach.target()
  assert.equal(breath.act, 'breathe')
  assert.ok(a.use())
  const outsidePress = a.coach.target()
  assert.equal(outsidePress.act, 'press')
  assert.ok(!sameOffer(breath, outsidePress))
  assert.ok(!a.use(breath))
  assert.equal(a.bag.coachPrint, 0)
  assert.ok(a.use())
  a.tick(.5)
  assert.deepEqual(a.sounds, ['rustle', 'clink', 'clink'])
  assert.deepEqual(notes(a.bag), ['coach-print'])
  assert.deepEqual(discoveryList({}, a.bag), [])
  assert.equal(a.load().coachPrint, 1)
  Object.assign(a.s, inside)
  a.tick()
  assert.ok(!a.use(outsidePress))
  assert.equal(a.coach.target().act, 'knock')
  assert.ok(a.use())
  assert.equal(a.bag.coachPrint, 1)
  a.bag.nextDay()
  a.s.watch.day++
  a.tick()
  assert.equal(a.s.coachMist, false)
  assert.deepEqual(notes(a.load()), ['coach-print'])
  assert.equal(a.load().coachPrint, 2)
  assert.ok(a.use())
  const insidePress = a.coach.target()
  assert.equal(insidePress.act, 'match')
  assert.ok(!sameOffer(insidePress, outsidePress))
  assert.ok(a.use())
  assert.equal(a.load().coachPrint, 3)
  assert.equal(a.bag.railway, 0)
  assert.ok(!a.bag.reserveSeat(site))
  assert.deepEqual(notes(a.bag), ['coach-print', 'coach-pair'])
  assert.equal(a.bag.noticedRepeat, false)
  assert.equal(railwayTask(a.bag, a.s), null)
})

test('the glass shares warmth and gestures across the aisle, never progress', () => {
  play('tuesday', '000111222333')
  const a = setup(pass), b = setup({}, inside)
  b.use()
  const peer = { ...inside, use: readUse(writeUse(b.s.use), inside) }
  const near = [{ slot: 2, told: peer }]
  a.tick(.02, near)
  assert.equal(a.coach.target().act, 'press')
  a.use()
  assert.equal(a.bag.coachPrint, 1)
  assert.equal(b.bag.coachPrint, 0)
  a.tick(16, near)
  assert.equal(a.s.coachMist, false)
  for (const bad of [{ busy: true }, { hid: true }, { x: site.x }, { food: 'thermos', left: 1, warm: false }]) {
    a.tick(.02, [{ slot: 2, ...inside, warm: true, ...bad }])
    assert.equal(a.s.coachMist, false)
  }
  for (const heat of [{ warm: true }, { food: 'thermos', left: 2 }]) {
    a.tick(.02, [{ slot: 2, ...inside, ...heat }])
    assert.equal(a.s.coachMist, true)
    a.tick(.02, [], true)
    assert.equal(a.s.coachMist, false)
  }
  b.s.thermal = { drink: 'cold', left: 1 }
  b.tick()
  assert.equal(b.s.coachMist, true)
  assert.equal(b.coach.target().act, 'knock')
})

test('the first eligible boarding spot survives a reload and one dawn, and expires at the next', () => {
  const a = setup(paired, site)
  a.coach.reserve(flat, { ...site, x: site.x + 29 })
  a.coach.reserve({ ...flat, groundAt: () => 'bog' }, outside)
  assert.equal(a.bag.seatReturn, null)
  a.coach.reserve(flat, outside)
  const booked = a.bag.seatReturn
  assert.deepEqual(booked, { ...site, overnight: false })
  assert.equal(a.bag.reserveSeat({ ...site, x: site.x - 2 }), false)
  const bag = a.load()
  assert.ok(Object.isFrozen(bag.seatReturn))
  assert.ok(!bag.punchSeat(booked))
  bag.nextDay()
  assert.deepEqual(a.load().seatReturn, { ...site, overnight: true })
  assert.ok(!bag.reserveSeat(site))
  bag.nextDay()
  assert.equal(a.load().seatReturn, null)
  assert.equal(a.load().coachPrint, 3)
  assert.ok(a.load().reserveSeat(site))
})

test('a blocked arrival keeps the reservation, a clear ride punches only the passenger’s stub', () => {
  const a = setup(booked)
  const ride = a.coach.target()
  assert.equal(ride.act, 'ride')
  Object.assign(a.s, inside)
  a.tick()
  assert.ok(!a.use(ride))
  Object.assign(a.s, outside)
  a.tick()
  a.s.problem = 'hurt'
  assert.equal(a.use(), 'hurt')
  a.s.problem = null
  assert.equal(typeof a.use(ride, { ...flat, blockedAt: () => true }), 'string')
  assert.equal(a.rides.length, 0)
  assert.deepEqual(a.load().seatReturn, booked.seatReturn)
  assert.ok(!notes(a.bag).includes('seat-ride'))
  assert.ok(a.use(ride, flat, [{ ...outside, told: site }]))
  const [at] = a.rides
  assert.ok(Math.abs(Math.hypot(at.x - site.x, at.z - site.z) - 1.2) < .001)
  assert.equal(at.flashlight, true)
  assert.equal(at.yaw, site.yaw)
  assert.ok(!a.use(ride))
  assert.equal(a.rides.length, 1)
  const bag = a.load()
  assert.equal(bag.seatUsed, true)
  assert.equal(bag.seatReturn, null)
  assert.ok(notes(bag).includes('seat-ride'))
  assert.equal(savedDiscoveries(notes(bag))[0].notes.length, notes(bag).length)
  assert.ok(!bag.reserveSeat(site))
  bag.nextDay()
  assert.ok(bag.reserveSeat(site))
  assert.ok(!bag.punchSeat(ride.seat))
  assert.ok(!sameOffer(ride, { ...ride, seat: bag.seatReturn }))
})

test('no phantom knock, reservation, discovery or ride on a failed save', () => {
  const a = setup()
  a.disk.full = true
  a.use()
  assert.equal(typeof a.use(), 'string')
  assert.equal(a.bag.coachPrint, 0)
  assert.deepEqual(a.sounds, ['rustle'])
  const b = setup(paired, site)
  b.disk.full = true
  assert.equal(typeof b.coach.reserve(flat, outside), 'string')
  assert.equal(b.bag.seatReturn, null)
  const c = setup(booked)
  c.disk.full = true
  assert.equal(typeof c.use(), 'string')
  assert.equal(c.bag.seatUsed, false)
  assert.deepEqual(c.bag.seatReturn, booked.seatReturn)
  assert.equal(c.rides.length, 0)
  assert.ok(!notes(c.bag).includes('seat-ride'))
})

test('ticket eligibility, stale saves, removed chip and Explore', () => {
  for (const corrupt of [{ coachPrint: '3' }, { railway: 2 }, { seatUsed: true },
    { seatReturn: site }, { seatReturn: { ...site, x: 1e8, overnight: false } }]) {
    const { bag } = setup({ ...booked, ...corrupt })
    assert.equal(bag.seatReturn, null)
  }
  const off = setup({ ...booked, neural: false, linked: true })
  assert.ok(off.bag.seatReturn)
  assert.equal(off.coach.target().act, 'breathe')
  assert.ok(!off.bag.punchSeat(off.bag.seatReturn))
  const a = setup(pass)
  const visible = () => railwayNote(a.s, a.bag, () => '250 m')
  assert.match(visible(), /data-rail data-return="station"/)
  assert.doesNotMatch(visible(), /Вагон 01/)
  a.bag.pressCoach('outside')
  a.bag.nextDay()
  assert.doesNotMatch(visible(), /Вагон 01/)
  a.bag.pressCoach('inside')
  assert.match(visible(), /Вагон 01/)
  a.bag.reserveSeat(site)
  assert.match(visible(), /250 m/)
  play('explore')
  const explore = setup(booked)
  assert.equal(explore.coach.target(), undefined)
  assert.equal(explore.bag.coachPrint, 0)
  assert.ok(!explore.bag.pressCoach('outside'))
  assert.equal(explore.bag.seatReturn, null)
})
