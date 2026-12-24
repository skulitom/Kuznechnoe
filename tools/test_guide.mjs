import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bearings, lead, leads, wayfinder } from '../src/guide.js'
import { keepGoal, lastGoal } from '../src/resume.js'

const walker = (x = 0, z = 0) => ({ mode: 'walk', x, z, yaw: 0, goal: null })
// What the badge was asked to show, one entry a frame.
function hike(s, { feet = () => 0, cats = () => [] } = {}) {
  const seen = [], said = [], way = wayfinder({ s, feet, cats, show: now => seen.push(now), say: say => said.push(say()) })
  return { seen, said, step(seconds = .1) { for (let t = 0; t < seconds - 1e-9; t += .1) way.step(.1) }, get now() { return seen.at(-1) ?? null } }
}

test('asked for the same place again, it stops showing the way', () => {
  const s = walker(), top = { x: 10, z: 20, y: 60, name: 'Обрыв' }
  assert.equal(lead(s, top), true)
  assert.deepEqual(s.goal, top)
  assert.notEqual(s.goal, top, 'a goal of its own')
  assert.ok(leads(s, { x: 10, z: 20 }))
  assert.equal(lead(s, { ...top }), false)
  assert.equal(s.goal, null)
  lead(s, top)
  assert.equal(lead(s, { x: 500, z: 20, name: 'Пляж' }), true, 'another place takes over')
  assert.equal(s.goal.x, 500)
  assert.equal(lead(s, null), false)
  assert.equal(s.goal, null)
})

test('a cat stays the same goal wherever it goes, and is no place on the map', () => {
  const s = walker()
  lead(s, { x: 1, z: 1, cat: 'Luna', name: ['Луна', 'Luna'] })
  assert.ok(leads(s, { cat: 'Luna' }))
  assert.ok(!leads(s, { cat: 'Busya' }) && !leads(s, { place: 'Luna' }) && !leads(s, { x: 1, z: 1 }))
})

test('the arrow points the way relative to the view, as on a compass', () => {
  const s = walker(), feet = () => 0
  // Straight ahead is north while the walker looks north.
  assert.equal(bearings(s, { x: 0, z: -50, name: 'a' }, feet).turn, 0)
  assert.equal(bearings(s, { x: 50, z: 0, name: 'a' }, feet).turn, 90)
  s.yaw = -Math.PI / 2
  assert.equal(bearings(s, { x: 50, z: 0, name: 'a' }, feet).turn, 0)
  // Metres nearby, tens of metres farther away, so the number keeps still.
  assert.equal(bearings(s, { x: 57.4, z: 0, name: 'a' }, feet).metres, 57)
  assert.equal(bearings(s, { x: 1237, z: 0, name: 'a' }, feet).metres, 1240)
})

test('a place with a height shows whether it is above or below', () => {
  const s = walker(), at = y => bearings(s, { x: 90, z: 0, y, name: 'a' }, () => 10).mark
  assert.deepEqual([16, 14, 6, 4, undefined].map(at), ['up', '', '', 'down', ''])
})

test('it goes when somebody arrives, but not at the foot of the cliff they want to be on', () => {
  const s = walker()
  let height = 0
  const { step, ...trip } = hike(s, { feet: () => height }), seen = trip.seen
  lead(s, { x: 0, z: -60, y: 12, name: 'Скала' })
  step()
  assert.equal(seen.at(-1).metres, 60)
  s.z = -48
  step()
  assert.ok(!seen.at(-1).there && s.goal, 'twelve metres below it')
  height = 11
  step()
  assert.ok(seen.at(-1).there)
  assert.equal(s.goal, null)
  // The good news stays for a moment.
  step(1)
  assert.ok(seen.at(-1).there)
  step(3)
  assert.equal(seen.at(-1), null)
})

test('a look at the place from above is no arrival', () => {
  const s = walker(), trip = hike(s)
  lead(s, { x: 0, z: -300, name: 'Пляж' })
  trip.step()
  s.mode = 'aerial'
  s.z = -300
  trip.step(5)
  assert.equal(s.goal?.name, 'Пляж')
})

test('a new goal right after an arrival is not taken away again', () => {
  const s = walker(), trip = hike(s)
  lead(s, { x: 0, z: -10, name: 'Фонтан' })
  trip.step()
  lead(s, { x: 0, z: -300, name: 'Пляж' })
  trip.step(5)
  assert.equal(trip.now.metres, 300)
})

test('a cat on the move is followed, and one that has gone home is no longer looked for', () => {
  const s = walker()
  let cats = [{ name: 'Luna', x: 0, z: -80 }]
  const trip = hike(s, { cats: () => cats })
  lead(s, { x: 0, z: -80, cat: 'Luna', name: ['Луна', 'Luna'] })
  trip.step(.3)
  assert.equal(trip.now.metres, 80)
  cats = [{ name: 'Luna', x: 0, z: -50 }]
  trip.step(1.2)
  assert.equal(trip.now.metres, 50)
  cats = []
  trip.step(1.2)
  assert.equal(s.goal, null)
  assert.equal(trip.now, null)
  assert.deepEqual(trip.said, ['Луна сейчас не гуляет'])
})

test('back from a refresh, a guest gives the host time to say who is out', () => {
  const s = walker(), goal = () => ({ x: 0, z: -80, cat: 'Luna', name: ['Луна', 'Luna'] })
  // By their own clock it is day, and Luna only comes out at night.
  let cats = []
  const trip = hike(s, { cats: () => cats })
  s.goal = goal()
  trip.step(12)
  assert.equal(trip.now.metres, 80)
  cats = [{ name: 'Luna', x: 0, z: -60 }]
  trip.step(1.2)
  assert.equal(trip.now.metres, 60)
  assert.deepEqual(trip.said, [])
  // Known to be out, it is missed at once.
  cats = []
  trip.step(1.2)
  assert.equal(s.goal, null)
  // Nobody waits for ever.
  s.goal = goal()
  trip.step(40)
  assert.equal(s.goal, null)
  assert.equal(trip.said.length, 2)
})

test('the goal survives a refresh, and a broken one does not come back', () => {
  const store = new Map()
  const tab = type => ({ sessionStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) },
    performance: { getEntriesByType: () => [{ type }] }, document: {} })
  const goal = { x: 1, z: 2, place: 'fountain', name: ['Фонтан', 'Fountain'] }
  keepGoal(goal, tab('navigate'))
  assert.equal(lastGoal(tab('navigate')), null, 'a new visit starts afresh')
  assert.deepEqual(lastGoal(tab('reload')), goal)
  for (const broken of [{ ...goal, x: null }, { ...goal, name: 5 }, { ...goal, name: [1, 2] }, { x: 1, z: 2 }]) {
    keepGoal(broken, tab('reload'))
    assert.equal(lastGoal(tab('reload')), null)
  }
  keepGoal(null, tab('reload'))
  assert.equal(store.size, 0)
})
