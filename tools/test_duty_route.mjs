import assert from 'node:assert/strict'
import test from 'node:test'
import { daySheet } from '../src/daySheet.js'
import { buzzerGate, dutyApproach, dutyBearing } from '../src/dutyRoute.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { pocket } from '../src/pocket.js'
import { angle, entry, feederAt, feederTarget, level, powerHouse } from '../src/powerHousePlan.js'
import { clues, questBits } from '../src/questTracker.js'
import { powerAction, powerEntry, powerPoint } from '../src/substationPlan.js'

const point = ([x, z]) => ({ x, z })
const house = (x, d) => point(powerHouse.point(x, d))
const home = { x: 1188, z: 114 }
const porch = house(entry.x, -1.58)
const precise = (at, near) => at === buzzerGate && near ? 'front-bearing' : at === feederAt && near ? 'meter-bearing' : ''
test.beforeEach(() => play('tuesday'))
test.afterEach(() => {
  play('explore')
  if (english) toggleLanguage()
})

test('the bearing waits for a turned postmark and follows the live meter lead when the yard gets power', () => {
  let data = JSON.stringify({ neural: true, issued: true, food: { alenka: 2 } })
  const bag = pocket(undefined, () => ({ getItem: () => data, setItem(_, row) { data = row } }), null)
  bag.deposit('alenka', '118541,11423')
  bag.nextDay()
  bag.collect('118830,11534')
  const s = { ...home, watch: { day: 2 }, neural: true, overnight: { gear: true, limit: 0 }, mode: 'walk', timeOfDay: 'morning' }
  function leads() {
    s.discoveries |= questBits(s, bag)
    return daySheet(s, bag, () => '', precise, []).split('class="dayLeads"')[1].split('</details>')[0]
  }
  assert.doesNotMatch(leads(), /front-bearing/)
  bag.learn('post-line')
  assert.match(leads(), /front-bearing/)
  s.discoveries |= clues.meter
  assert.doesNotMatch(leads(), /front-bearing/)
  s.strandWire = true
  assert.match(leads(), /front-bearing/)
  Object.assign(s, house(3, 2))
  assert.match(leads(), /meter-bearing/)
  s.feederOn = true
  assert.doesNotMatch(leads(), /meter-bearing/)
})

test('the front approach reaches the buzzer from the garage lane in both languages', () => {
  const lane = dutyApproach({ x: 568, z: -78 }).at
  assert.ok(lane.x > 537 && lane.z < -116.9)
  for (const from of [home, lane]) {
    assert.equal(dutyApproach(from).at, buzzerGate)
    assert.match(dutyBearing(from, precise), /Калитка со звонком · front-bearing/)
  }
  toggleLanguage()
  const bench = { x: 573, z: -1483 }
  assert.match(dutyBearing(bench, () => '23 m'), /Yellow post 10 · 23 m/)
  const outside = point(powerPoint(0, 1.4))
  assert.match(dutyBearing(outside, precise), /Buzzer gate · front-bearing/)
  assert.equal(powerAction({ ...outside, mode: 'walk', yaw: -powerEntry.angle }), 'buzz')
  assert.equal(dutyApproach({ x: 435, z: -108.5 }).at.z, -99)
})

// A bearing can line up on screen yet point straight through a wall.
function follow(from) {
  const { at } = dutyApproach(from)
  const open = { powerHouseSwing: 1, powerHouseMainSwing: 1 }
  const length = Math.hypot(at.x - from.x, at.z - from.z)
  const to = at === feederAt ? length - 1 : length
  for (let d = 0; d <= to; d += .04) {
    assert.ok(!powerHouse.blocked(from.x + (at.x - from.x) * d / length, from.z + (at.z - from.z) * d / length, open))
  }
  return at
}

test('the cable route rounds the wall and both doorways lead through open gaps to the actual dial', () => {
  const corner = follow(point(powerPoint(0, -1.5)))
  assert.deepEqual(follow(corner), porch)
  assert.deepEqual(follow(follow({ x: 435, z: -108.5 })), porch)
  assert.equal(powerHouse.doors[0].action({ ...porch, mode: 'walk', yaw: -angle }), 'open')
  const threshold = follow(follow(house(entry.x, .1)))
  assert.deepEqual(follow(follow(follow(house(31.4, 2.75)))), threshold)
  assert.equal(follow(threshold), feederAt)
  const at = house(3.62, 2.89), dx = at.x - feederAt.x, dz = at.z - feederAt.z
  const hit = feederTarget({ ...at, mode: 'walk', yaw: Math.atan2(dx, dz), pitch: 0 }, level + 1.84)
  assert.equal(hit.at, feederAt)
})
