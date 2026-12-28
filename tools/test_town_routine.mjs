import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { flatStep, studySleepers } from '../src/flatPlan.js'
import { grandmaModel } from '../src/grandmaModel.js'
import { grandmaPlay } from '../src/grandmaPlay.js'
import { grandmaStops } from '../src/grandmaPaths.js'
import { play } from '../src/gameMode.js'
import { cartonPoint } from '../src/kitchenStore.js'
import { oldSet } from '../src/litterPlan.js'
import { powerCut, powered } from '../src/powerCut.js'
import { storyClock } from '../src/storyClock.js'
import { spot, tableTop, teapotAt } from '../src/teaPlan.js'
import { townRoutine } from '../src/townRoutine.js'
import { calendarAt } from '../src/wallCalendar.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const table = spot(teapotAt, tableTop)
const bins = [6, 1, 3, 12].map(dx => ({ x: oldSet.x + dx, z: oldSet.z }))
const yard = { x: oldSet.x + 10, z: oldSet.z, stairStep: null }

function town({ tier = 0, host = true, reduced = false, row } = {}) {
  const watch = storyClock({ localStorage: { getItem: () => row, setItem() {} } }, () => tier)
  const s = { watch, pinnedDate: true, mode: 'walk', stairStep: flatStep, ...table, weather: 'clear', mains: 1 }
  const heard = [], shots = []
  let seconds = 0
  const sound = (name, at) => heard.push({ name, at, seconds })
  const quarry = { scheduled() { shots.push(watch.time); routine.shudder() } }
  const routine = s.routine = townRoutine(s, bins, sound, quarry, reduced)
  const power = powerCut({ state: s, reduced, send() {} })
  function step(dt) {
    seconds += dt
    watch.step(dt, false)
    routine.step(dt, host)
    power.step(dt)
  }
  // Move only the hands between frames, as when catching up to the host.
  function to(hour, minute = 0) {
    watch.step((hour * 60 + minute - watch.minutes) * watch.duration / (18 * 60), false)
    step(0)
  }
  return { watch, s, routine, power, heard, shots, step, to }
}

test('06:14 follows the watch but the taps and the answering knock keep real time', () => {
  const taps = [['glassTap', 1.12], ['glassTap', 1.45]]
  const mornings = [taps, [...taps, ['knock', 2.12]], [['knock', .45], ...taps]]
  for (const tier of [0, 1, 2]) {
    const { watch, step, heard, routine } = town({ tier })
    const frames = 700 * (tier + 1) // 14 town minutes at 60 frames per second
    for (const [day, expected] of mornings.entries()) {
      if (day) { watch.dawn(false); step(0) }
      heard.length = 0
      for (let i = 0; i < frames; i++) step(1 / 60)
      assert.equal(watch.time, '06:14')
      assert.equal(routine.status().rings, day + 1)
      assert.deepEqual(heard, [])
      for (let i = 0; i < 180; i++) step(1 / 60)
      assert.deepEqual(heard.map(e => e.name), expected.map(([name]) => name))
      const start = (day * (frames + 180) + frames) / 60
      for (const [i, [name, beat]] of expected.entries()) {
        assert.ok(Math.abs(heard[i].seconds - start - beat) < .02)
        assert.deepEqual(heard[i].at, name === 'knock' ? calendarAt : table)
      }
    }
  }
})

test('ordinary mornings repeat the two taps, even after the third dawn, without any answering knock', () => {
  const { watch, step, to, heard, routine, s } = town()
  s.pinnedDate = false
  for (const day of [1, 2, 3, 4]) {
    if (day > 1) { watch.dawn(false); step(0) }
    to(6, 14)
    heard.length = 0
    for (let i = 0; i < 330; i++) step(1 / 60)
    assert.deepEqual(heard.map(hit => hit.name), ['glassTap', 'glassTap'])
    assert.ok(!routine.knocked && !routine.lift && !routine.inkTravel)
  }
})

test('the sheet lifts on the knock, with a still version for reduced motion', () => {
  for (const reduced of [false, true]) {
    const { watch, step, to, heard, routine } = town({ reduced })
    for (const day of [1, 2, 3]) {
      if (day > 1) { watch.dawn(false); step(0) }
      to(6, 14)
      let moved = false
      const start = heard.length
      assert.equal(routine.knocked, false)
      for (let frame = 0; frame < 180; frame++) {
        step(1 / 60)
        assert.equal(routine.knocked, heard.slice(start).some(hit => hit.name === 'knock'))
        if (routine.lift > 0 && !moved) {
          assert.equal(heard.at(-1).name, 'knock')
          moved = true
        }
      }
      assert.equal(moved, day > 1 && !reduced)
      assert.equal(routine.lift, 0)
    }
  }
})

test('the writer’s mark waits on the leaf for late arrivals, including after a reload', () => {
  const outside = town()
  outside.watch.dawn(false)
  outside.step(0)
  Object.assign(outside.s, yard)
  outside.to(6, 14)
  assert.equal(outside.routine.knocked, false)
  outside.step(2.2)
  assert.ok(outside.routine.knocked)
  assert.deepEqual(outside.heard, [])
  const resumed = town({ row: outside.watch.row() })
  assert.ok(resumed.routine.knocked)
  assert.deepEqual(resumed.heard, [])
  resumed.watch.dawn(false)
  resumed.step(0)
  assert.equal(resumed.routine.knocked, false)
})

test('skipping past events or resuming on their minute plays no backlog', () => {
  for (const [hour, minute] of [[6, 14], [8, 30], [10, 0], [12, 20]]) {
    const jumped = town()
    if (hour === 8) Object.assign(jumped.s, yard)
    jumped.to(hour, minute + 5)
    const saved = town()
    saved.to(hour, minute)
    const resumed = town({ row: saved.watch.row() })
    if (hour === 8) Object.assign(resumed.s, yard)
    for (const local of [jumped, resumed]) {
      for (let i = 0; i < 80; i++) {
        local.step(.05)
        assert.equal(local.s.mains, 1)
      }
      assert.deepEqual(local.heard, [])
      assert.deepEqual(local.shots, [])
      assert.ok(!local.s.lidResponse)
    }
  }
})

test('08:30 taps the two lids nearest the old set unless a lid is already needed', () => {
  const { s, to } = town()
  Object.assign(s, yard)
  to(8, 29)
  assert.ok(!s.lidResponse)
  to(8, 30)
  assert.deepEqual(s.lidResponse.taps.map(t => t.bin), [bins[1], bins[2]])
  for (const busy of [{ lidResponse: { taps: [] } }, { replyFrom: '1,2' }, { knock: {} },
    { benchFare: 'held' }, { mode: 'map' }, { x: oldSet.x + 30 }]) {
    const local = town()
    Object.assign(local.s, yard, busy)
    local.to(8, 30)
    assert.equal(local.s.lidResponse, busy.lidResponse)
  }
})

test('only the host schedules the 10:00 shot, and rewinding does not schedule it twice', () => {
  const host = town(), guest = town({ host: false })
  for (const local of [host, guest]) {
    local.to(9, 59)
    assert.equal(local.routine.slide, 0)
    assert.deepEqual(local.shots, [])
    local.to(10)
  }
  assert.deepEqual(host.shots, ['10:00'])
  assert.deepEqual(guest.shots, [])
  assert.equal(guest.routine.status().shake, 0)
  guest.routine.shudder()
  for (const local of [host, guest]) {
    local.step(.5)
    assert.ok(local.routine.slide > 0 && local.routine.slide < 1)
    assert.notEqual(local.routine.jolt, 0)
    local.step(.3)
    assert.equal(local.routine.slide, 1)
    assert.deepEqual(local.heard.map(e => e.name), ['clink', 'clink'])
    local.step(1.3)
    assert.equal(local.routine.jolt, 0)
  }
  host.watch.set('daytime')
  host.step(0)
  host.watch.set('morning')
  host.step(0)
  assert.equal(host.routine.slide, 1)
  host.to(10)
  assert.deepEqual(host.shots, ['10:00'])
  host.watch.dawn(false)
  host.step(0)
  assert.equal(host.routine.slide, 0)
  host.to(10)
  assert.deepEqual(host.shots, ['10:00', '10:00'])
})

test('the paper is already in place on a late visit or with reduced motion', () => {
  const late = town(), still = town({ reduced: true })
  late.to(11)
  still.to(10)
  const resumed = town({ row: still.watch.row() })
  for (const local of [late, still, resumed]) assert.equal(local.routine.slide, 1)
})

test('reduced motion keeps the sounds and softens the 12:20 dip, which never cuts power', () => {
  for (const reduced of [false, true]) {
    const { s, routine, power, step, to, heard } = town({ reduced })
    to(6, 14)
    step(1.2)
    assert.equal(routine.jolt === 0, reduced)
    step(.4)
    to(10)
    step(.5)
    assert.equal(routine.jolt === 0, reduced)
    step(.3)
    assert.deepEqual(heard.map(e => e.name), ['glassTap', 'glassTap', 'clink', 'clink'])
    to(12, 19)
    assert.equal(s.mains, 1)
    to(12, 20)
    step(1.6)
    assert.ok(Math.abs(s.mains - (reduced ? .83 : .59)) < 1e-6)
    assert.ok(powered(s))
    s.weather = 'thunderstorm'
    power.receive(60, 2)
    step(.1)
    assert.equal(s.mains, 0, 'a real outage still wins during the dip')
    s.weather = 'clear'
    step(1.6)
    assert.equal(s.mains, 1)
  }
})

test('a knock lands on the sheet that was actually torn, including with reduced motion', () => {
  for (const reduced of [false, true]) {
    const { watch, s, step, to, heard, routine } = town({ reduced })
    watch.dawn(false)
    step(0)
    to(6, 14)
    s.calendar = { day: 2, count: 2 }
    routine.turnPage()
    for (let i = 0; i < 135; i++) step(1 / 60)
    const knock = heard.at(-1)
    assert.equal(knock.name, 'knock')
    assert.deepEqual(knock.at, spot([6.28 + .019, -1.602 + .43], 1.73 - .028))
    assert.equal(routine.lift === 0, reduced)
  }
})

test('ink follows the same departure on every watch and late arrivals find the paper without a replay', () => {
  for (const tier of [0, 1, 2]) {
    const { s, watch, routine, step, to } = town({ tier })
    to(7, 14)
    assert.ok(!routine.departed && !routine.collection)
    to(7, 15)
    assert.ok(routine.departed && !routine.collection)
    assert.equal(routine.inkTravel, 0)
    step(1.725)
    assert.equal(routine.inkTravel, .5)
    step(2)
    assert.equal(routine.inkTravel, 1)
    Object.assign(s, yard)
    to(8, 30)
    assert.ok(s.lidResponse.scheduled && routine.collection)
    assert.equal(watch.time, '08:30')
    const resumed = town({ row: watch.row(), tier })
    assert.equal(resumed.routine.inkTravel, 1)
    assert.ok(resumed.routine.collection && !resumed.s.lidResponse)
    watch.set('daytime')
    step(0)
    watch.set('morning')
    step(0)
    assert.ok(routine.departed && routine.collection)
    watch.dawn(false)
    step(0)
    assert.ok(!routine.collection && !routine.departed && !routine.inkTravel)
  }
  const still = town({ reduced: true })
  still.to(7, 15)
  assert.equal(still.routine.inkTravel, 1)
})

test('after dawn the six radio keys answer the spoon on the current page, with rests intact', () => {
  for (const reduced of [false, true]) for (const tier of [0, 2]) {
    const { watch, s, routine, to, step, heard } = town({ reduced, tier, row: '3 0' })
    s.wallChalk = { signal: { day: 3, keys: 37 } } // keys 1, 3 and 6
    to(6, 14)
    for (let i = 0; i < 300; i++) step(1 / 60)
    assert.equal(routine.signalKeys, 0)
    assert.equal(heard.length, 3)
    watch.dawn(false)
    step(0)
    heard.length = 0
    to(6, 14)
    assert.equal(routine.signalKeys, 0)
    s.calendar = { day: 4, count: 1 }
    const moved = new Set()
    for (let i = 1; i <= 300; i++) {
      step(1 / 60)
      const beat = (i / 60 - 2.12) / .33
      if (beat >= 0 && routine.lift > 1e-6) moved.add(Math.floor(beat) + 1)
    }
    assert.deepEqual([...moved], reduced ? [] : [1, 3, 6])
    assert.equal(routine.signalKeys, 37)
    assert.deepEqual(heard.map(hit => hit.name), ['knock', 'glassTap', 'glassTap', 'knock', 'knock', 'knock'])
    for (const [i, expected] of [2.12, 2.78, 3.77].entries()) {
      const note = heard[i + 3]
      assert.ok(Math.abs(note.seconds - 5 - expected) < .02)
      assert.deepEqual(note.at, heard[0].at)
    }
    const late = town({ row: watch.row() })
    late.s.wallChalk = s.wallChalk
    late.step(.1)
    assert.equal(late.routine.signalKeys, 37)
    assert.deepEqual(late.heard, [])
    watch.dawn(false)
    step(0)
    assert.equal(routine.signalKeys, 0)
    Object.assign(s, yard)
    to(6, 14)
    step(5)
    assert.equal(heard.length, 6)
    assert.equal(routine.signalKeys, 37)
  }
})

function morning(tier, reduced = false) {
  const { s, step, watch, ...townState } = town({ tier, reduced })
  Object.assign(s, spot(studySleepers[0].exit), { timeOfDay: 'morning', pitch: 0,
    tea: { placemat: true, boil: null }, seat: { lying: true } })
  const grandma = grandmaPlay({ s, eye: () => s.y + 1.66, sound() {}, reduced,
    aid: { status: () => ({}) }, bag: { rememberGrandma() {} }, changed() {} })
  function advance(seconds) {
    for (let i = 0; i < Math.round(seconds * 60); i++) {
      step(1 / 60)
      grandma.step(1 / 60)
    }
  }
  return { s, grandma, watch, advance, step, ...townState }
}

test('both sides of the aisle have a clear view past the stirring hands to the last carton', () => {
  const model = grandmaModel(), carton = new Vector3().copy(cartonPoint())
  for (const at of [[1.48, -4.18], [1.7, -4.55]]) {
    const { s, advance } = morning(0)
    Object.assign(s, spot(at), { seat: null })
    const g = s.grandma
    for (const dt of [.2, 1, 3]) {
      advance(dt)
      assert.equal(g.act, 'spoon')
      model.root.position.copy(g)
      model.root.rotation.y = g.yaw
      model.pose(g)
      model.root.updateMatrixWorld(true)
      const pieces = []
      model.root.traverseVisible(m => { if (m.isMesh) pieces.push(m) })
      for (const height of [1.62, 1.1]) {
        const eye = new Vector3().copy(spot(at, height)), to = carton.clone().sub(eye)
        const ray = new Raycaster(eye, to.normalize(), 0, eye.distanceTo(carton))
        assert.equal(ray.intersectObjects(pieces, false).length, 0, at + ' at ' + height)
      }
    }
  }
})

test('both taps belong to her own spoon, for all three watch speeds and an unpinned wall', () => {
  for (const tier of [0, 1, 2]) {
    const { s, advance, heard, routine } = morning(tier)
    s.pinnedDate = false
    const g = s.grandma
    assert.equal(g.stop, 'kettle')
    advance((tier + 1) * 700 / 60)
    assert.equal(g.act, 'spoon')
    assert.equal(g.stop, 'kettle')
    assert.equal(routine.tap, 0)
    advance(1.12)
    assert.ok(routine.tap > .89)
    advance(.17)
    assert.equal(routine.tap, 0)
    advance(.16)
    assert.ok(routine.tap > .89)
    advance(.2)
    assert.deepEqual(heard.map(hit => hit.name), ['glassTap', 'glassTap'])
    for (const { at } of heard) {
      assert.ok(Math.hypot(at.x - g.x, at.z - g.z) < .4)
      assert.ok(Math.abs(at.y - g.y - 1.12) < .01)
    }
    advance(1)
    assert.notEqual(g.act, 'spoon')
  }
})

test('interrupt the teaspoon and only a calendar the player pinned can answer the silence', () => {
  for (const pinned of [true, false]) {
    const { s, grandma, watch, step, advance, heard, routine } = morning(0, true)
    s.pinnedDate = pinned
    // The household resets while the old night is still on the clock.
    s.timeOfDay = 'night'
    grandma.fresh()
    watch.dawn(false)
    s.timeOfDay = 'morning'
    step(0)
    advance(700 / 60)
    assert.equal(s.grandma.act, 'spoon')
    Object.assign(s, spot([1.95, -4.4]), { seat: null, pitch: .33 })
    s.yaw = Math.atan2(s.x - s.grandma.x, s.z - s.grandma.z)
    if (pinned) grandma.wave()
    else assert.ok(grandma.use('greet'))
    advance(1.12)
    assert.equal(routine.tap, 0)
    assert.equal(s.grandma.act, 'wave')
    advance(1.3)
    assert.deepEqual(heard.map(e => e.name), pinned ? ['knock'] : [])
  }
})

test('the spoon touches the glass in the audio frame at ordinary display rates', () => {
  for (const rate of [25, 30, 60, 90, 144]) {
    const { heard, routine, step, to } = town()
    to(6, 13)
    const taps = []
    for (let f = 0; f < rate * 3; f++) {
      step(1 / rate)
      if (heard.length > taps.length) taps.push(routine.tap)
    }
    assert.deepEqual(taps, [1, 1], rate + 'Hz')
  }
})
