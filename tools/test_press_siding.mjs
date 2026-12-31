import assert from 'node:assert/strict'
import test from 'node:test'
import { readUse, writeUse } from '../src/busyPlan.js'
import { discoveryList, fieldNotes } from '../src/fieldNotes.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { actionPrompt, sameOffer } from '../src/offers.js'
import { pocket } from '../src/pocket.js'
import { sidingLanding, sidingPlay, sidingLabel } from '../src/pressSiding.js'
import { pressBoard, pressExit, pressLandings, pressMachine, pressPoint } from '../src/pressSidingPlan.js'
import { controls } from '../src/roomProof.js'
import { standing } from '../src/walkView.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
test.beforeEach(() => play('tuesday'))
test.afterEach(() => {
  if (english) toggleLanguage()
  play('explore')
})

function visit(onProof) {
  const s = { mode: 'walk', watch: { day: 1 }, ...pressPoint(pressBoard, .45, 0, 1.08), yaw: pressBoard.yaw, pitch: .32 }
  let raw = '{}'
  const load = () => pocket(undefined, () => ({ getItem: () => raw, setItem: (_, next) => { raw = next } }), null)
  const bag = load(), sounds = []
  const eye = () => s.y + 1.77
  function offBy(p) {
    const x = s.x - p.x, y = eye() - p.y, z = s.z - p.z
    const dot = (x * Math.sin(s.yaw) + z * Math.cos(s.yaw)) * Math.cos(s.pitch) + y * Math.sin(s.pitch)
    return Math.acos(Math.min(1, dot / Math.hypot(x, y, z)))
  }
  const siding = sidingPlay({ s, bag, eye, offBy, sound: name => sounds.push(name), onProof })
  const player = {
    surface: (x, z) => x === s.x && z === s.z && s.seat ? s.seat.y : x > 1000 ? pressMachine.y : pressBoard.y,
    start: (x, z) => ({ x, z }),
    rest(seat) { s.seat = seat; Object.assign(s, { x: seat.x, z: seat.z, yaw: seat.lookYaw }) },
    toggleSeat() { Object.assign(s, s.seat.exit); s.seat = null },
  }
  const train = { perch: () => ({ x: 727, z: 1032, y: 14.4, yaw: 2, lookYaw: 3, pitch: .2 }) }
  const step = (dt = .1, others = [], turning = false) => siding.step(dt, train, player, others, 0, turning)
  const use = (part = siding.target(), others = []) => siding.use(part, train, player, others, 0)
  const peer = at => ({ ...at, use: readUse(writeUse(at), at), slot: 1 })
  step()
  return { s, bag, load, sounds, player, train, step, use, target: siding.target, peer }
}

test('ring and board are separate choices. A stale tap or an occupied seat cannot book a trip', () => {
  const { s, bag, player, target, step, use } = visit()
  const ring = target()
  assert.equal(ring.act, 'ring')
  assert.ok(use())
  assert.equal(target(), undefined)
  s.shunt.phase = 'boarding'
  step()
  assert.equal(target().act, 'board')
  assert.ok(!sameOffer(ring, target()))
  assert.ok(!use(ring))
  const start = standing(s, player)
  assert.ok(use())
  assert.equal(s.seat.wait, Infinity)
  assert.deepEqual(standing(s, player), start)
  const down = target()
  assert.ok(use(down))
  assert.ok(!s.seat && !bag.knows('granite-run'))
  assert.ok(use())
  s.shunt.phase = 'rolling'
  step()
  assert.ok(!use(down))
  assert.ok(s.seat.wagon)
  s.shunt.phase = 'arrived'
  step()
  assert.ok(!s.seat && bag.knows('granite-run') && !bag.knows('day-press'))
  assert.equal(target().act, 'print')
})

test('climbing back down avoids both the visible and latest positions of a friend on the step', () => {
  for (const moving of ['onto', 'off', 'clear']) {
    const { s, step, use, target } = visit()
    const start = { x: s.x, z: s.z }, away = pressLandings(-1)[5]
    assert.ok(use())
    s.shunt.phase = 'boarding'
    step()
    assert.ok(use())
    const friend = { slot: 1, ...(moving === 'off' ? start : away), told: moving === 'onto' ? start : away }
    assert.ok(use(target(), [friend]))
    assert.ok(!s.seat)
    assert.equal(Math.hypot(s.x - start.x, s.z - start.z) >= .75, moving !== 'clear')
    assert.ok(Math.hypot(s.x - away.x, s.z - away.z) >= .75)
  }
})

test('pressing E between siding prompts cannot board, step down or board again', () => {
  const { s, target, step, use } = visit()
  const prompt = actionPrompt(s, target)
  // The button is cleared after every move, even when the train is
  // still waiting and the opposite action is immediately available.
  function press(now, act) {
    assert.equal(target().act, act)
    assert.equal(prompt.action(), undefined)
    assert.equal(prompt.update(now).act, act)
    const choice = prompt.action()
    assert.equal(choice.act, act)
    assert.ok(use(choice))
    prompt.clear()
  }
  press(0, 'ring')
  s.shunt.phase = 'boarding'
  step()
  press(100, 'board')
  assert.ok(s.seat.wagon)
  press(200, 'down')
  assert.ok(!s.seat)
  press(300, 'board')
})

test('ringing for a friend shares one train, with no automatic boarding or discoveries', () => {
  const { s, sounds, target, step, peer, bag } = visit()
  const p = { ...peer(target().at), x: s.x, z: s.z }
  step(.1, [{ ...p, busy: 'away' }])
  assert.ok(!s.shunt)
  step(.1, [p])
  step(.1, [p])
  assert.equal(s.shunt.direction, 1)
  assert.deepEqual(sounds, ['clink'])
  assert.ok(!s.seat && !bag.knows('granite-run'))
  s.watch.day++
  step()
  assert.ok(!s.shunt)
  assert.equal(target().act, 'ring')
})

test('a neighbour can ring and pull the lever in either order without lowering their hand first', () => {
  for (const bellFirst of [true, false]) {
    const { s, sounds, step, peer, bag } = visit()
    Object.assign(s, pressLandings(1)[0])
    const feet = pressPoint(pressExit, 1.95, 0, .9)
    const bell = pressPoint(pressExit, .45, 1.35, -.21)
    const visitor = {}
    for (const at of bellFirst ? [bell, controls.lever] : [controls.lever, bell]) {
      const hand = { ...peer(at), ...feet }
      for (let i = 0; i < 3; i++) step(.05, [{ slot: 1, visit: visitor, told: hand }])
    }
    assert.equal(s.shunt?.direction, -1)
    assert.ok(s.pressCycle > 0)
    assert.deepEqual(sounds.sort(), ['clink', 'clunk'])
    step(4)
    assert.ok(!bag.knows('blank-press') && !bag.knows('day-press'))
  }
})

test('a new visitor can ring even when the last person in that slot left with a hand on the bell', () => {
  const { s, step, peer, target, sounds } = visit()
  const hand = { ...peer(target().at), x: s.x, z: s.z }
  s.shunt = { phase: 'boarding', direction: 1 }
  const previous = { slot: 1, visit: {}, told: hand }
  step(.1, [previous])
  s.shunt.phase = 'rolling'
  step(.1, [{ ...previous }])
  assert.equal(s.shunt.next, undefined)
  step(.1, [{ ...previous, visit: {} }])
  assert.equal(s.shunt.next, 1)
  assert.equal(sounds.filter(name => name === 'clink').length, 1)
})

test('a proof carries the pending scratch before dawn, the same stroke afterwards and no free ticket', () => {
  const { s, step, load, bag, target, use } = visit()
  Object.assign(s, pressLandings(1)[0])
  const line = [10, 250, 300, -1, 279]
  assert.ok(bag.scratchLoad(line))
  assert.equal(target().act, 'print')
  const ru = sidingLabel(target())
  toggleLanguage()
  assert.notEqual(ru, sidingLabel(target()))
  assert.ok(use())
  assert.deepEqual(s.pressInk, line)
  assert.ok(!target() && !bag.knows('day-press'))
  for (let i = 0; i < 36; i++) step()
  assert.equal(s.pressCycle, 1)
  assert.ok(s.blankProof && !s.roomProof && !load().knows('day-press'))
  assert.ok(load().knows('blank-press'))
  assert.ok(fieldNotes({}, bag, 'rail').some(n => n.id === 'blank-press'))
  assert.ok(!fieldNotes({}, bag, 'rail').some(n => n.id === 'day-press'))
  assert.deepEqual(discoveryList({}, bag), [])
  assert.deepEqual(bag.loadPending, line)
  assert.ok(!bag.knows('granite-run') && !bag.trainReady(1))
  bag.nextDay()
  s.watch.day++
  step()
  assert.equal(s.pressCycle, undefined)
  assert.ok(use())
  assert.deepEqual(s.pressInk, line)
  assert.ok(!bag.loadPending)
})

test('a neighbour can operate the press without writing my notebook', () => {
  let updates = 0
  const { s, step, target, peer, bag, use } = visit(() => updates++)
  Object.assign(s, pressLandings(1)[0])
  const p = peer(target().at)
  step(.1, [p])
  assert.ok(s.pressCycle > 0)
  for (let i = 0; i < 36; i++) step()
  assert.equal(s.pressCycle, 1)
  assert.ok(!bag.knows('day-press'))
  assert.equal(target().act, 'print')
  assert.equal(updates, 0)
  assert.ok(use())
  step(4)
  assert.equal(updates, 1)
  assert.ok(use())
  step(4)
  assert.equal(updates, 1)
})

test('the back of the cast iron blocks a reach, including a remote hand', () => {
  const { s, step, target, peer, use } = visit()
  Object.assign(s, pressLandings(1)[0])
  const shown = target()
  const behind = pressPoint(pressMachine, .4, 0, -1.21)
  Object.assign(s, behind, { yaw: pressMachine.yaw + Math.PI, pitch: .31 })
  assert.ok(!target())
  assert.ok(!use(shown))
  step(.2, [{ ...peer(shown.at), ...behind }])
  assert.equal(s.pressCycle, undefined)
})

test('two displaced passengers take different spare exits before seeing each other arrive', () => {
  const { player } = visit()
  for (const direction of [1, -1]) {
    const spots = pressLandings(direction), from = pressLandings(-direction)
    const party = [
      { ...from[0], slot: 0, seatYaw: 0 }, { ...from[1], slot: 1, seatYaw: 0 },
      { ...spots[0], slot: 2 }, { ...from[3], slot: 3, told: spots[1] },
    ]
    const exit = who => sidingLanding(direction, player, party.filter(p => p.slot !== who), who)
    assert.equal(exit(0), spots[2])
    assert.equal(exit(1), spots[3])
    // The second passenger is now walking to the same place on a ticket.
    delete party[1].seatYaw
    party.pop()
    assert.equal(exit(0), spots[2])
    assert.equal(exit(1), spots[1])
  }
})

test('different seats have separate landing places and no one lands inside a blocked spot', () => {
  const { player } = visit()
  for (const direction of [1, -1]) {
    const spots = pressLandings(direction)
    for (let slot = 0; slot < 4; slot++) assert.equal(sidingLanding(direction, player, [], slot), spots[slot])
    const others = [{ ...spots[0], slot: 1, told: spots[1] }]
    assert.equal(sidingLanding(direction, player, others, 0), spots[2])
    const blocked = { ...player, start: () => ({ error: 'wall' }) }
    assert.equal(sidingLanding(direction, blocked, [], 0), undefined)
  }
})

test('approach from the platform, and call again after missing a departure', () => {
  const { s, target, step, use } = visit()
  Object.assign(s, pressPoint(pressBoard, .45, 0, -1.5), { yaw: pressBoard.yaw - Math.PI })
  assert.ok(!target())
  Object.assign(s, pressPoint(pressBoard, .45, 0, 1.08), { yaw: pressBoard.yaw })
  assert.ok(use())
  const active = s.shunt
  active.phase = 'rolling'
  assert.ok(use())
  assert.equal(active.next, 1)
  assert.equal(s.shunt, active)
  assert.ok(!target())
  step(.1, [], true)
  assert.equal(s.shunt, active)
  active.phase = 'leaving'
  step()
  assert.equal(s.shunt.phase, 'approach')
  assert.notEqual(s.shunt, active)
  assert.equal(s.shunt.direction, 1)
})
