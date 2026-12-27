import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { cats, visitors, neighbourhoodCats } from '../src/cats.js'
import { signalGrade, signalRange, signalTime } from '../src/catSignal.js'
import { doze, wash } from '../src/catNature.js'
import { hiders } from '../src/hiders.js'
import { readCats } from '../src/sharedCats.js'
import { shopPoint } from '../src/shopPlan.js'
import { dice } from '../src/synth.js'

const home = cats[0], dt = 1 / 30
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
function yard(land, seed = 4) {
  const s = { mode: 'walk', x: home.x, z: home.z + 10, yaw: 0, pitch: 0, jump: 0,
    season: 1, timeOfDay: 'daytime', weather: 'clear' }
  const pets = neighbourhoodCats(new Scene(), () => 0, undefined, dice(seed), dice(8))
  pets.explore({ open: () => true, ...land })
  function step(friends, lead) {
    const before = pets.at(0)
    pets.step(s, dt, friends, lead)
    assert.ok(distance(before, pets.at(0)) <= dt * 3.25)
    return pets.roaming[0]
  }
  return { pets, s, step }
}

test('a signal brings one street cat to the caller and it walks home after the visit', () => {
  for (const [sign, reach, seconds] of [['callone', 18, 30], ['calltwo', 32, 60]]) {
    const { pets, s, step } = yard(), grade = signalGrade(sign)
    assert.equal(signalRange(grade), reach)
    assert.equal(signalTime(grade), seconds)
    s.z = home.z + reach + .1
    assert.equal(pets.canSignal(home.name, grade, s), false)
    pets.signal(home.name, grade)
    assert.ok(!step().away)
    s.z -= .1
    assert.equal(pets.canSignal(home.name, grade, s), true)
    pets.signal(home.name, grade)
    const cat = step()
    assert.deepEqual(pets.words.map(w => w.kind), ['trill'])
    assert.deepEqual(pets.roaming.filter(c => c.away).map(c => c.name), [home.name])
    assert.equal(pets.canSignal(home.name, grade, s), false)
    for (let i = 1; i < 30 * seconds - 1; i++) step()
    assert.ok(distance(cat, s) < 1.4 && cat.mood === 1)
    assert.equal(pets.petting, false)
    step()
    assert.equal(step().mood, 0)
    for (let i = 0; i < 30 * 45 && cat.away; i++) step()
    assert.ok(!cat.away && distance(cat, home) < .01)
  }
})

test('no signal for a missing cat, a house cat, a visitor, or a cat that is busy', () => {
  const { pets, step, s } = yard()
  for (const cat of [...hiders, { name: 'Nyusha' }, ...visitors]) {
    assert.equal(pets.canSignal(cat.name, 2, s), false)
    pets.signal(cat.name, 2)
    assert.ok(!step().away)
  }
  for (const grade of [0, 3, '1', signalGrade('whistle')]) {
    assert.equal(pets.canSignal(home.name, grade, s), false)
    pets.signal(home.name, grade)
    assert.ok(!step().away)
  }
  for (const act of [doze, wash]) {
    pets.roaming[0].become(act)
    assert.equal(pets.canSignal(home.name, 2, s), false)
    pets.signal(home.name, 2)
    assert.equal(step().act, act)
  }
  const other = yard()
  other.pets.signal(home.name, 1)
  assert.ok(!other.step([{ slot: 1, x: home.x + .8, z: home.z, pet: 0 }]).away)
})

test('a cat already coming to greet this walker answers once and keeps its route back', () => {
  const { pets, step, s } = yard({}, 2)
  s.x = home.x + 2.736
  s.z = home.z - 7.518
  const cat = pets.roaming[0]
  for (let i = 0; i < 600 && !cat.visits(); i++) step()
  assert.ok(cat.visits())
  for (let i = 0; i < 20; i++) step()
  assert.ok(distance(home, cat) > .25)
  assert.ok(pets.canSignal(home.name, 2, s))
  const friend = { slot: 3, x: s.x + 4, z: s.z }
  pets.signal(home.name, 2, friend.slot)
  step([friend])
  assert.ok(pets.canSignal(home.name, 2, s))
  pets.signal(home.name, 2)
  step()
  assert.equal(pets.canSignal(home.name, 2, s), false)
  for (let i = 0; i < 30 * 55; i++) step()
  assert.ok(cat.visits() && distance(cat, s) < 1.5)
  for (let i = 0; i < 30 * 40 && cat.away; i++) step()
  assert.ok(!cat.away && distance(home, cat) < .01)
})

test('a signal names one cat and never takes it from a friend or gathers a second one', () => {
  const { pets, step, s } = yard()
  const [first, second] = pets.roaming
  Object.assign(second, { x: s.x + 4, z: s.z })
  assert.equal(pets.canSignal(second.name, 1, s), true)
  pets.signal(first.name, 1)
  step()
  assert.ok(first.away && !second.away)
  assert.equal(pets.canSignal(second.name, 1, s), false)
  pets.signal(second.name, 1)
  const friend = { slot: 3, x: home.x, z: home.z - 7 }
  pets.signal(first.name, 1, friend.slot)
  for (let i = 0; i < 45; i++) step([friend])
  assert.ok(first.z > home.z + 1 && !second.away)
})

test('the host checks the whole path and the walker again before answering', () => {
  const cross = (x, z) => z > home.z + 9.4
  for (const unsafe of [{ open: (x, z) => !cross(x, z) }, { iced: cross }, { thawed: cross },
    { level: (x, z) => cross(x, z) ? .5 : 0 }, { places: { low: cross } }, { aloft: () => true }]) {
    const { pets, s, step } = yard(unsafe)
    assert.equal(pets.canSignal(home.name, 1, s), false)
    pets.signal(home.name, 1)
    assert.ok(!step().away)
  }
  const [x, z] = shopPoint(10, -1)
  assert.ok(distance({ x, z }, home) < 32)
  for (const change of [{ hid: true }, { mode: 'map' }, { busy: 'away' }, { weather: 'thunderstorm' },
    { swimming: true }, { climbing: true }, { jump: .2 }, { x, z }]) {
    const { pets, s, step } = yard()
    assert.equal(pets.canSignal(home.name, 2, s), true)
    pets.signal(home.name, 2)
    Object.assign(s, change)
    assert.equal(pets.canSignal(home.name, 2, s), false)
    assert.ok(!step().away)
  }
})

test('a new obstacle on the way to the caller sends the cat back safely', () => {
  let closed = false
  const open = (x, z) => !closed || z < home.z + 5
  const { pets, step } = yard({ open })
  pets.signal(home.name, 2)
  const cat = step()
  for (let i = 0; i < 45; i++) step()
  assert.ok(cat.away && distance(cat, home) > 1)
  closed = true
  for (let i = 0; i < 300 && cat.away; i++) {
    step()
    assert.ok(open(cat.x, cat.z))
  }
  assert.ok(!cat.away && distance(cat, home) < .01)
})

test('a guest calls through the leader, sees the same cat and leaves it free on disconnect', () => {
  const host = yard(), guest = yard()
  host.s.z += 16
  const friend = { ...guest.s, slot: 2 }
  guest.pets.signal(home.name, 1)
  assert.ok(!guest.step([], false).away)
  host.pets.signal(home.name, 1, 2)
  for (let i = 0; i < 220; i++) {
    host.step([friend])
    if (i % 3 === 0) for (const msg of host.pets.news()) guest.pets.hear(readCats(msg), guest.s)
    guest.step([], false)
  }
  assert.ok(distance(host.pets.at(0), guest.pets.at(0)) < .3)
  assert.ok(distance(guest.pets.at(0), guest.s) < 1.4)
  assert.equal(guest.pets.canSignal(home.name, 2, guest.s), false)
  const cat = host.step()
  assert.equal(cat.mood, 0)
  for (let i = 0; i < 450 && cat.away; i++) host.step()
  assert.ok(!cat.away && distance(cat, home) < .01)
})
