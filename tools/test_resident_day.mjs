import assert from 'node:assert/strict'
import test from 'node:test'
import { residentDay, yard } from '../src/residentDay.js'
import { courtyard } from '../src/courtyardPass.js'
import { park } from '../src/anglerPath.js'

const summer = { mode: 'walk', season: 1, timeOfDay: 'daytime', weather: 'clear', x: 0, z: 0 }
const outside = new Set(['errand', 'catch', 'fishing', 'sweeping'])

test('the neighbours spend most of each round indoors, even on a clear summer weekend', () => {
  for (const timeOfDay of ['morning', 'daytime', 'evening']) {
    const s = { ...summer, timeOfDay }, plan = residentDay(6)
    const seen = new Set(), counts = {}, first = []
    for (let t = 0; t < 720; t++) {
      const outing = plan.step(s, 1)
      if (t < 360) first.push(outing)
      else assert.equal(outing, first[t - 360])
      assert.ok(plan.elapsed >= 0 && plan.remaining >= 0)
      if (outing) seen.add(outing)
      let people = 0
      for (const [name, action] of Object.entries(plan.activities)) {
        assert.ok(action)
        if (!outside.has(action)) continue
        people += name === 'children' ? 2 : 1
        counts[name] = (counts[name] || 0) + 1
      }
      assert.ok(people <= 2)
      assert.equal(people > 0, !!outing)
    }
    for (const seconds of Object.values(counts)) assert.ok(seconds < 720 * .4)
    assert.ok(seen.has('shop') && seen.has('fishing') && seen.has('yard'))
    assert.equal(seen.has('school'), timeOfDay !== 'morning')
    assert.equal(!!counts.vera, timeOfDay === 'morning')
    assert.equal(!!counts.pavel && !!counts.tamara, timeOfDay !== 'morning')
  }
})

test('a new walk opens on the local outing and the map pauses the clock', () => {
  for (const [point, outing] of [[courtyard, 'school'], [park, 'fishing'], [yard, 'yard']]) {
    const s = { ...summer, ...point }, plan = residentDay(2)
    assert.equal(plan.step(s, 7), outing)
    const duration = plan.remaining
    s.mode = 'map'
    assert.equal(plan.step(s, 90), undefined)
    Object.assign(s, summer)
    assert.equal(plan.step(s, duration - 7), outing)
    assert.equal(plan.elapsed, 7)
    assert.equal(plan.step(s, 1), undefined)
    assert.equal(plan.remaining, 0)
  }
})

test('school hours, storms, nights and winter can all keep people in', () => {
  const s = { ...summer, ...courtyard, season: 3 }, plan = residentDay(2)
  assert.equal(plan.step(s, 1), undefined)
  assert.equal(plan.activities.children, 'class')
  s.timeOfDay = 'evening'
  assert.equal(plan.step(s, 1), 'school')
  assert.equal(plan.remaining, 56)
  for (let t = 1; t < 220; t++) {
    const outing = plan.step(s, 1)
    assert.ok(outing !== 'fishing' && outing !== 'yard')
  }
  for (const [timeOfDay, weather] of [['night', 'clear'], ['morning', 'thunderstorm']]) {
    Object.assign(s, summer, { timeOfDay, weather })
    for (let i = 0; i < 360; i++) {
      assert.equal(plan.step(s, 1), undefined)
      for (const activity of Object.values(plan.activities)) {
        assert.ok(!outside.has(activity))
        if (timeOfDay === 'night') assert.equal(activity, 'asleep')
      }
    }
  }
})

test('a closed flat has a task and only makes a sound nearby on a change of activity', () => {
  const plan = residentDay(3), heard = []
  const s = { ...summer, timeOfDay: 'morning', x: 1211, z: 88 }
  const ambience = { household: event => heard.push(event.kind) }
  plan.step(s, 101, ambience)
  plan.arrive({ id: 'vera', x: 1210, z: 88 }, s, ambience)
  plan.step(s, 34, ambience)
  assert.equal(plan.activities.vera, 'washing hands')
  for (let i = 0; i < 64; i++) plan.step(s, 1 / 64, ambience)
  assert.equal(plan.activities.vera, 'putting groceries away')
  assert.deepEqual(heard, ['door', 'steps'])
  s.x = 0
  for (let i = 0; i < 180; i++) plan.step(s, 1, ambience)
  assert.equal(plan.activities.vera, 'sewing')
  assert.deepEqual(heard, ['door', 'steps'])
})
