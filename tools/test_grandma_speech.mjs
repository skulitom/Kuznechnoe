import assert from 'node:assert/strict'
import test from 'node:test'
import { flatStep } from '../src/flatPlan.js'
import { foodIds } from '../src/foodPlan.js'
import { play } from '../src/gameMode.js'
import { grandmaTrail } from '../src/grandmaOutdoors.js'
import { grandmaPlay } from '../src/grandmaPlay.js'
import { pocket } from '../src/pocket.js'
import { breakfastDishes, glass, spot } from '../src/teaPlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function visit(options = {}) {
  const s = { ...spot([4.5, -2.7]), mode: 'walk', stairStep: flatStep, pitch: .28,
    timeOfDay: 'morning', season: 1, weather: 'clear' }
  const lines = [], bag = pocket(() => {}, () => null, null)
  const aid = { status: () => ({ bleeding: s.bleeding }), receive: () => true, enlarge() {} }
  const grandma = grandmaPlay({ s, bag, aid, sound() {}, changed() {}, eye: () => s.y + 1.66,
    speak: key => lines.push(key), ...options })
  s.yaw = Math.atan2(s.x - s.grandma.x, s.z - s.grandma.z)
  function run(seconds) {
    for (let n = 0; n < seconds * 20; n++) grandma.step(.05)
  }
  return { grandma, s, lines, run, bag }
}

test('a first morning greeting gets one invitation, and a sip in company counts as one toast', () => {
  const { grandma, s, bag, lines, run } = visit()
  s.watch = { day: 1 }
  s.tea = { breakfast: 3, boil: null }
  assert.ok(grandma.use('greet'))
  run(1)
  assert.deepEqual(lines, ['breakfast'])
  assert.ok(bag.visits.met && !bag.visits.tea)
  assert.ok(bag.takeBreakfast(glass))
  s.tea.breakfast = 2
  s.food = glass
  grandma.tasted(glass)
  grandma.tasted(glass)
  assert.ok(bag.visits.tea)
  assert.deepEqual(lines, ['breakfast', 'toast'])
  assert.ok(!bag.knows('hook-knot'))
  assert.ok(bag.learn('addressed'))
  run(.8)
  assert.ok(grandma.use('tea'))
  assert.deepEqual(lines, ['breakfast', 'toast', 'askHook'])
  assert.ok(bag.knows('hook-knot'))
})

test('Grandma points out the folded napkin only when greeted over a shared breakfast', () => {
  for (const [breakfast, cue] of [[3, 'forEveryone'], [1, 'byNapkin'], [2, 'plate']]) {
    const { grandma, s, lines, run } = visit()
    s.watch = { day: 1 }
    s.tea = { breakfast, settings: [breakfast, 3, null, null], boil: null }
    run(1)
    assert.deepEqual(lines, [])
    assert.ok(grandma.use('greet'))
    run(1)
    assert.deepEqual(lines, [cue])
  }
})

test('later breakfasts get no announcement but a missed first toast is still possible', () => {
  const { grandma, s, bag, lines, run } = visit()
  s.watch = { day: 4 }
  s.tea = { breakfast: 3, boil: null }
  assert.ok(grandma.use('greet'))
  run(1)
  assert.deepEqual(lines, [])
  assert.ok(bag.takeBreakfast(glass))
  s.food = glass
  grandma.tasted(glass)
  assert.ok(bag.visits.tea)
  run(1)
  grandma.tasted(glass)
  assert.deepEqual(lines, ['toast'])
})

test('the breakfast reply follows the plate and does not toast a walker in another room', () => {
  const { grandma, s, bag, lines } = visit()
  s.watch = { day: 1 }
  s.tea = { breakfast: 1, boil: null, dish: breakfastDishes[s.season] }
  assert.ok(bag.takeBreakfast(s.tea.dish))
  s.food = s.tea.dish
  assert.ok(grandma.use('greet'))
  assert.deepEqual(lines, ['poured'])
  s.food = glass
  assert.ok(bag.takeBreakfast(glass))
  Object.assign(s, spot([2.1, -4.2]))
  grandma.tasted(glass)
  assert.ok(!bag.visits.tea)
})

test('personal answers take precedence over the gesture and repeated toasts stay quiet', () => {
  const { grandma, s, lines, run, bag } = visit()
  bag.learn('addressed')
  assert.ok(!grandma.use('show'))
  assert.ok(grandma.use('greet'))
  run(.8)
  assert.deepEqual(lines, ['askKettle'])
  s.food = glass
  assert.ok(grandma.use('tea'))
  run(.8)
  assert.ok(grandma.use('tea'))
  run(.8)
  s.food = 'kryuk'
  assert.ok(grandma.use('show'))
  run(.8)
  s.surveyOn = true
  assert.ok(grandma.use('sew'))
  run(.8)
  s.bleeding = true
  assert.ok(grandma.use('help'))
  assert.deepEqual(lines, ['askKettle', 'askHook', 'askQuarry', 'sew', 'help'])
})

test('a later glass gets a toast instead of repeating the old hook clue', () => {
  const { grandma, s, lines, run, bag } = visit()
  bag.learn('addressed')
  s.food = glass
  assert.ok(grandma.use('tea'))
  run(13)
  s.yaw = Math.atan2(s.x - s.grandma.x, s.z - s.grandma.z)
  assert.ok(grandma.use('tea'))
  assert.deepEqual(lines, ['askHook', 'toast'])
})

test('showing a device before tea never starts an unsolicited follow-up', () => {
  for (const food of ['karta', 'kryuk']) {
    const { grandma, s, lines, run } = visit()
    s.food = food
    assert.ok(grandma.use('show'))
    run(5)
    assert.deepEqual(lines, ['askQuarry'])
    run(1)
    assert.deepEqual(lines, ['askQuarry'])
    s.food = glass
    assert.ok(grandma.use('tea'))
    run(2)
    assert.deepEqual(lines, ['askQuarry', 'toast'])
  }
})

test('no second line after a quick toast, leaving or a new morning', () => {
  for (const next of ['tea', 'leave', 'reset']) {
    const { grandma, s, lines, run } = visit()
    s.food = 'kryuk'
    assert.ok(grandma.use('show'))
    run(1)
    if (next === 'tea') {
      s.food = glass
      assert.ok(grandma.use('tea'))
    } else if (next === 'leave') s.stairStep--
    else grandma.fresh()
    run(8)
    assert.equal(lines[0], 'askQuarry')
    assert.ok(!lines.includes('askKettle') && !lines.includes('askHook') && !lines.includes('toast'))
  }
})

test('the workshop and a wound both allow a first visit without a greeting', () => {
  for (const act of ['sew', 'help']) {
    const { grandma, s, lines, run } = visit({
      bag: pocket(undefined, () => ({ getItem: () => JSON.stringify({ linked: act === 'sew' }), setItem() {} }), null),
    })
    s.bleeding = act === 'help'
    s.workshopKnown = act === 'sew'
    assert.ok(grandma.use(act))
    run(8.5)
    assert.deepEqual(lines, [act])
    s.bleeding = false
    s.food = glass
    assert.ok(grandma.use('tea'))
    assert.equal(lines.at(-1), act === 'sew' ? 'askHook' : 'toast')
  }
})

test('only the guest whose request was confirmed hears the answer, even on a repeated frame', () => {
  let request, frame
  const host = visit({ send: text => { frame = text } })
  const guest = visit({ guest: () => true, slot: () => 1, ask: text => !!(request = text) })
  const other = visit({ guest: () => true, slot: () => 2 })
  guest.s.food = 'kryuk'
  assert.ok(guest.grandma.use('show'))
  assert.deepEqual(guest.lines, [])
  assert.ok(host.grandma.requested(request, { ...guest.s, food: foodIds.indexOf('kryuk') }, 1))
  for (const visitor of [guest, other, guest]) {
    assert.ok(visitor.grandma.match(frame))
    visitor.run(.25)
  }
  host.run(.25)
  assert.deepEqual(guest.lines, ['askQuarry'])
  for (const visitor of [guest, other, host]) visitor.run(6)
  assert.deepEqual(guest.lines, ['askQuarry'])
  assert.deepEqual(other.lines, [])
  assert.deepEqual(host.lines, [])
})

test('a passing wave stays silent for every walker', () => {
  const guest = visit({ guest: () => true, slot: () => 1 })
  const host = visit({ friends: () => [{ ...guest.s, slot: 1 }], send: guest.grandma.match })
  host.s.stairStep--
  for (let n = 0; n < 6; n++) {
    host.run(.5)
    guest.run(.5)
  }
  assert.deepEqual(guest.lines, [])
  assert.deepEqual(host.lines, [])
})

test('quiet company for the cat and only one comment on the quarry', () => {
  let mood = 'asleep'
  const { grandma, lines, run, s } = visit({ nyusha: () => mood })
  assert.ok(grandma.match('cat'))
  Object.assign(s, spot([4.54, 6.54]))
  run(6)
  mood = 'ready'
  run(8)
  for (let i = 0; i < 2; i++) {
    s.quarryPulse = true
    run(1)
    s.quarryPulse = false
    run(5)
  }
  assert.deepEqual(lines, ['pulse'])
})

test('foraging stays quiet even when someone is close enough to hear', () => {
  for (const [distance, picked] of [[2, true], [2, false], [12, true]]) {
    const { grandma, lines, run, s } = visit({ terrain: () => 26, gather: () => picked })
    Object.assign(s, grandmaTrail.at(-1), { stairStep: 0, y: 26 })
    s.x += distance
    assert.ok(grandma.match('gather'))
    run(6)
    assert.deepEqual(lines, [])
  }
})
