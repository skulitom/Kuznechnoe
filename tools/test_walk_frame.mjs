import assert from 'node:assert/strict'
import test from 'node:test'
import { walkFrame } from '../src/walkFrame.js'
import { flatDepth, flatStep } from '../src/flatPlan.js'
import { halfWidth, rise, stairBay, stairBlocked, stairPoint } from '../src/stairPlan.js'
import { phoneAt } from '../src/powerHousePlan.js'
import { powerPoint } from '../src/substationPlan.js'
import { express, railPoint } from '../src/stationPlan.js'
import { axis, doorPlanes, shopPosition } from '../src/marketPlan.js'
import { shopFloor } from '../src/novostroyekPlan.js'
import { shopPoint } from '../src/shopPlan.js'
import { counter, doorX, rise as shopRise, sill, sunBlocked } from '../src/sunPlan.js'

const dt = .05
function frame(s, options) {
  const idle = { step() {} }
  return walkFrame({
    s, surfaces: { prepareNear() {} }, friends: { others: [] }, ambience: {}, bag: { earned: new Set() },
    snowmen: {}, player: idle, helping: idle, teacher: idle, climbing: idle, stepped() {}, outing: idle,
    ...options,
  })
}

test('doors, windows and lights all settle before a stationary walker checks for gaps', () => {
  const [x, z] = powerPoint(0, 2)
  const doors = ['sun', 'ticket', 'grocer', 'clothes', 'power', 'stair', 'apartment', 'dutyPhone']
  const s = {
    x: 0, z: 0, doorOpen: true, windows: { living: { open: true, swing: 0 } },
    lamps: { living: true }, lampsFor: { timeOfDay: 'daytime' }, timeOfDay: 'night',
  }
  for (const name of doors) s[name + 'Open'] = true
  const walk = frame(s, {
    reduced: true, friends: { others: [{ x, z }, phoneAt] },
    player: { step() {
      assert.equal(s.doorSlide, 1)
      for (const name of doors) assert.equal(s[name + 'Swing'], 1, name)
      assert.equal(s.windows.living.swing, 1)
      assert.equal(s.lamps.living, false)
    } },
  })
  assert.equal(walk(dt, 0, 0, false, false), true)
  assert.equal(walk(dt, 0, 0, false, false), false)
})

test('both Solnishko leaves stop even if the handle would finish clear of the walker', () => {
  for (const reduced of [false, true]) for (const sunOut of [false, true]) for (const local of [false, true]) {
    const [x, z] = shopPoint(doorX, sunOut ? .46 : -.46)
    const person = { x, z, y: sill }
    assert.ok(!sunBlocked(x, z, { sunOut, sunSwing: 1 }, false))
    const s = { x: 0, z: 0, sunOpen: true, sunSwing: 0, sunOut }
    if (local) Object.assign(s, person)
    const friend = { x: 0, z: 0, told: person }
    const walk = frame(s, { reduced, friends: { others: local ? [] : [friend] } })
    const settle = () => { for (let i = 0; i < 15; i++) walk(dt, 0, 0, false, false) }
    settle()
    assert.ok(s.sunSwing < 1 && !sunBlocked(x, z, s, false))
    s.x = 0
    person.y += shopRise
    settle()
    assert.equal(s.sunSwing, 1)
  }
})

test('a friend under the counter hatch holds it up even between updates', () => {
  const [x, z] = shopPoint((counter.left + counter.right) / 2, -(counter.front + counter.back) / 2)
  for (const reduced of [false, true]) {
    const s = { x: 0, z: 0, sunLift: 1, sunHatch: false }
    const friend = { x, z, y: sill }
    const walk = frame(s, { reduced, friends: { others: [friend] } })
    const lower = () => { s.sunHatch = false; walk(dt, 0, 0, false, false) }
    lower()
    assert.equal(s.sunLift, 1)
    friend.told = { ...friend }
    friend.x = 0
    lower()
    assert.equal(s.sunLift, 1)
    friend.told.y += shopRise
    lower()
    assert.ok(s.sunLift < 1)
  }
})

test('walking through a door held by a shopper leaves no permanent open command', () => {
  const s = { x: 0, z: 0, sunPassing: true }
  const walk = frame(s, { reduced: true })
  walk(dt, 0, 0, false, false)
  ;[s.x, s.z] = shopPoint(doorX, 0)
  walk(dt, 0, 0, false, false)
  s.sunPassing = false
  walk(dt, 0, 0, false, false)
  assert.equal(s.sunSwing, 1)
  s.x = 0
  walk(dt, 0, 0, false, false)
  assert.ok(!s.sunOpen && !s.sunSwing)
})

test('both sliding screens protect a walker in the tracks or between them', () => {
  for (const d of [...doorPlanes, doorPlanes[0] / 2]) for (const reduced of [false, true]) {
    const [x, z] = shopPosition(axis, d)
    const s = { x: 0, z: 0, doorSlide: 1, doorOpen: false }
    const friend = { x, z, y: shopFloor }
    const walk = frame(s, { reduced, friends: { others: [friend] } })
    const tick = () => walk(dt, 0, 0, false, false)
    tick()
    assert.equal(s.doorSlide, 1)
    friend.told = { ...friend }
    friend.x = 0
    s.doorOpen = false
    tick()
    assert.equal(s.doorSlide, 1)
    friend.told.y += 6
    s.doorOpen = false
    tick()
    assert.ok(s.doorSlide < 1)
    Object.assign(s, { x, z, doorSlide: 1 })
    tick()
    assert.ok(s.doorOpen && s.doorSlide === 1)
  }
})

test('the power gate stays open for a friend reaching the threshold between updates', () => {
  const [x, z] = powerPoint(0, 2)
  const s = { x: 0, z: 0, powerOpen: true, powerSwing: 1 }
  const friend = { x: 0, z: 0, told: { x, z } }
  const walk = frame(s, { reduced: true, friends: { others: [friend] } })
  walk(dt, 0, 0, false, false)
  assert.ok(s.powerOpen && s.powerSwing === 1)
  friend.told = null
  walk(dt, 0, 0, false, false)
  assert.ok(!s.powerOpen && s.powerSwing === 0)
})

test('a door opened from the other side stops before its corner passes a stationary walker', () => {
  for (const [name, step, point] of [
    ['stair', 0, stairPoint(-.05, .45)],
    ['apartment', flatStep, stairPoint(halfWidth - .6, -flatDepth - .65)],
  ]) for (const reduced of [false, true]) {
    const [x, z] = point, swing = name + 'Swing'
    const s = { x, z, stairStep: step, [name + 'Open']: true, [name + 'Out']: true, [swing]: 0 }
    // Both end positions are clear. The tip grazes the walker in between.
    assert.ok(!stairBlocked(x, z, s))
    assert.ok(!stairBlocked(x, z, { ...s, [swing]: 1 }))
    const walk = frame(s, { reduced })
    for (let i = 0; i < 12; i++) walk(dt, 0, 0, false, false)
    assert.ok(s[swing] < 1, name)
    assert.ok(!stairBlocked(x, z, s))
    s.x = s.z = 0
    for (let i = 0; i < 12; i++) walk(dt, 0, 0, false, false)
    assert.equal(s[swing], 1)
  }
})

test('the balcony window waits for a friend who arrived after it started moving', () => {
  const [x, z] = stairPoint(halfWidth + 4.75, -flatDepth - 7.78)
  const y = stairBay.sill + flatStep * rise
  for (const reduced of [true, false]) {
    const sash = { open: true, swing: .35 }
    const friend = { x, y, z }
    const s = { x: 0, z: 0, windows: { balcony: sash } }
    const walk = frame(s, { reduced, friends: { others: [friend] } })
    const settle = () => { for (let i = 0; i < 24; i++) walk(dt, 0, 0, false, false) }
    settle()
    assert.ok(sash.swing < 1)
    friend.told = { x, y, z }
    friend.x = 0
    settle()
    assert.ok(sash.swing < 1)
    friend.told.y += 16 * rise
    settle()
    assert.equal(sash.swing, 1)
  }
})

test('a shared door waits for both the visible and reported positions, only on the same floor', () => {
  for (const [name, step, point] of [
    ['stair', 0, stairPoint(-.05, .45)],
    ['apartment', flatStep, stairPoint(halfWidth - .6, -flatDepth - .65)],
  ]) for (const reduced of [false, true]) {
    const [x, z] = point, y = stairBay.sill + step * rise, swing = name + 'Swing'
    const friend = { x, y, z }
    const s = { x: 0, z: 0, [name + 'Open']: true, [name + 'Out']: true, [swing]: 0 }
    const walk = frame(s, { reduced, friends: { others: [friend] } })
    const settle = () => { for (let i = 0; i < 12; i++) walk(dt, 0, 0, false, false) }
    settle()
    assert.ok(s[swing] < 1, name)
    friend.told = { x, y, z }
    friend.x = 0
    settle()
    assert.ok(s[swing] < 1, name)
    friend.told.y += 16 * rise
    settle()
    assert.equal(s[swing], 1, name)
  }
})

test('carrying takes priority over rolling, then the belay steers the remaining movement', () => {
  const s = { x: 2, z: 3, autoLens: true, hold: true, offer: 'belay' }
  const seen = []
  const walk = frame(s, {
    heavy: { steer: (x, z) => [x / 2, z] },
    snowmen: { rolling: true, steer: (x, z) => [x, z / 2] },
    belaying: { steer: (x, z) => [x, z + x] },
    helping: { step(time, forward, moving) { seen.push(['help', time, forward, moving]) } },
    player: { step(time, x, z, fast, footfall, duck) { seen.push(['walk', x, z, fast, duck]) } },
    teacher: { step(time, x, z, fast, duck) { seen.push(['lesson', x, z, fast, duck]) } },
  })
  walk(dt, 1, -1, true, false)
  s.hold = false
  s.offer = 'hand'
  walk(dt, 1, -1, true, false)
  assert.deepEqual(seen, [
    ['help', dt, .5, true], ['walk', .5, -.5, false, false], ['lesson', .5, -.5, true, false],
    ['help', dt, .5, true], ['walk', 1, -.5, false, true], ['lesson', 1, -.5, true, false],
  ])
})

test('the sled consumes both axes even when it stops, and only movement is shared', () => {
  const s = { x: 1, z: 2, fov: 35, walkLens: 70 }
  const seen = []
  const walk = frame(s, {
    reduced: true,
    surfaces: { prepareNear(x, z) { seen.push(['near', x, z]) } },
    sledding: { active: true, drive(time, x, z) { seen.push(['sled', x, z]); return x > 0 } },
    friends: { others: [], moved() { seen.push('moved') } },
    player: { step(time, x, z) { seen.push(['walk', x, z]) } },
  })
  assert.equal(walk(dt, 1, -1, false, false), true)
  assert.equal(s.fov, s.walkLens)
  assert.equal(walk(dt, 0, 1, false, false), false)
  assert.deepEqual(seen, [
    ['near', 1, 2], ['sled', 1, -1], 'moved', ['walk', 0, 0],
    ['near', 1, 2], ['sled', 0, 1], ['walk', 0, 0],
  ])
})

test('landings sound without counting a pace, and progress uses the new position', () => {
  const s = { x: 0, z: 0, autoLens: true }
  const seen = [], others = [{ x: 2, z: 3 }]
  const walk = frame(s, {
    friends: { others, slot: 2, sound: 'company', moved() { seen.push('moved') } },
    ambience: { footfall(...args) { seen.push(args) } },
    bag: { earned: new Set(), step() { seen.push('pace') }, unlock(name) { seen.push(name) } },
    player: { stand: () => 'deck', onRoof: false, step(time, x, z, fast, footfall, duck, nearby, slot) {
      assert.equal(nearby, others)
      assert.equal(slot, 2)
      footfall(1, false, .7)
      footfall(2, true)
      ;[s.x, s.z] = railPoint(20, express.w)
      return true
    } },
    teacher: { step() { seen.push('lesson') } },
    climbing: { step() { seen.push('climb'); s.swimming = true } },
    stepped() { seen.push('controls') },
    outing: { step(time) { seen.push(['outing', time]) } },
  })
  assert.equal(walk(dt, 0, -1, true, false), true)
  assert.deepEqual(seen, [
    'pace', [1, false, 'deck', 'company', false, .7], [2, true, 'deck', 'company', false, 0],
    'moved', 'lesson', 'train', 'climb', 'controls', 'swim', ['outing', dt],
  ])
})

test('only boots on the ground stir the mud below, even with footsteps muted', () => {
  const contacts = []
  const player = {
    onRoof: false, stand: () => 'earth',
    step(time, x, z, fast, footfall) {
      footfall(4, false)
      footfall(2, true)
      this.onRoof = true
      footfall(6, false)
    },
  }
  frame({ x: 2, z: 3 }, {
    player, bag: { earned: new Set(), step() {} }, ambience: { footfall() {} }, groundStep(...args) { contacts.push(args) },
  })(dt, 1, 0, false, false)
  assert.deepEqual(contacts, [[4, false, 'earth'], [2, true, 'earth']])
})
