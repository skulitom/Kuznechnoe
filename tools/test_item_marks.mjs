import assert from 'node:assert/strict'
import test from 'node:test'
import { OrthographicCamera, PlaneGeometry, Mesh, Vector3 } from 'three'
import { ownKey, play } from '../src/gameMode.js'
import { fieldNotes } from '../src/fieldNotes.js'
import { english, toggleLanguage } from '../src/language.js'
import { pocket, stampPrice } from '../src/pocket.js'
import { clues, dayContext, dayPlan } from '../src/questTracker.js'
import { carbonNote, reversePage, reverseTab } from '../src/shiftCarbon.js'
import { completeSet, imprintDigits, matchingPunch } from '../src/imprintPlan.js'
import { paperPlate, visiblePlate } from '../src/inspectFace.js'

const gear = { neural: true, food: { karta: 1, pogoda: 1 }, clips: { watch: 'watch', map: 'karta' } }
const items = [...imprintDigits.keys()]
const bits = 1 | 4 | 32 | clues.receipt | clues.copy | clues.dispatch | clues.left | clues.developed | clues.weighed
const atHome = { x: 1191, z: 95, discoveries: bits, timeOfDay: 'morning' }
test.beforeEach(() => play('tuesday'))
test.afterEach(() => {
  if (english) toggleLanguage()
  play('explore')
})

function disk(seed = gear) {
  const data = new Map()
  const storage = {
    getItem: key => data.get(key) ?? JSON.stringify(seed),
    setItem(key, v) {
      if (storage.full) throw new Error('quota')
      data.set(key, v)
    },
  }
  return { storage, load: () => pocket(undefined, () => storage, null) }
}

test('the wrist mark can predate installation, but cannot skip a visit or expose the other symbols', () => {
  const { load } = disk({})
  const before = load()
  assert.equal(carbonNote(before), '')
  assert.ok(before.traceImprint('watch'))
  assert.equal(before.traceImprint('karta'), false)
  assert.equal(before.traceImprint('pogoda'), false)
  assert.equal(before.traceImprint('constructor'), false)
  before.nextDay()
  const bag = load()
  assert.deepEqual(bag.tracings, ['watch'])
  assert.doesNotMatch(carbonNote(bag), /Map needle|Storm|Стрелка|Гроза/)
  assert.equal(dayPlan(bits, atHome, bag).length, 0)
  assert.equal(reverseTab(bag), '')
  assert.equal(bag.punchRoll('286'), false)
  play('explore')
  const free = disk({ ...gear, tracings: items, weighbill: 3, counterfoil: true }).load()
  assert.ok(!free.tracingCount && !free.counterfoil)
  assert.equal(free.traceImprint('watch'), false)
  assert.equal(carbonNote(free), '')
})

test('tracings persist without the device, do not duplicate gear and stay with the individual save', () => {
  const { load } = disk()
  const solo = ownKey('pocket.v1')
  let bag = load()
  const worn = bag.wornTools()
  for (const id of ['pogoda', 'watch', 'pogoda', 'karta']) assert.ok(bag.traceImprint(id))
  assert.deepEqual(bag.state().food, gear.food)
  assert.deepEqual(bag.wornTools(), worn)
  assert.equal(bag.tracingCount, 3)
  bag.nextDay()
  bag = load()
  assert.equal(bag.portions('pogoda'), 0)
  assert.ok(completeSet(bag.tracings))
  assert.deepEqual(bag.tracings, ['pogoda', 'watch', 'karta'])
  assert.ok(!bag.punchRoll('286'))
  play('tuesday', 'abdcef123456')
  assert.notEqual(ownKey('pocket.v1'), solo)
  assert.equal(load().tracingCount, 0)
  play('tuesday')
  assert.equal(load().tracingCount, 3)
})

test('the waybill, actual rubbings and a matching order are all needed for one refund', () => {
  const { load, storage } = disk({ ...gear, currency: 2, roubles: 5, weighbill: 2 })
  const bag = load()
  const plan = () => dayPlan(bits, atHome, bag).find(row => row.task === 'imprint')
  assert.equal(plan(), undefined)
  assert.equal(reverseTab(bag), '')
  assert.ok(bag.fileWeighing(3))
  const front = dayContext(atHome, bag)
  assert.doesNotMatch(plan()?.text[1] ?? '', /stamps|reverse/i)
  assert.equal(carbonNote(bag), '')
  assert.match(reverseTab(bag), /data-carbon-roll/)
  assert.doesNotMatch(reverseTab(bag), /<svg|data-punch/)
  assert.ok(bag.learn('roll-back'))
  assert.notEqual(dayContext(atHome, bag), front)
  assert.match(plan().text[1], /stamps/)
  assert.match(reverseTab(bag), /<svg/)
  for (const id of items) {
    assert.equal(bag.punchRoll('286'), false)
    assert.doesNotMatch(reversePage(bag, '', false), /data-punch/)
    const old = dayContext(atHome, bag)
    assert.ok(bag.traceImprint(id))
    assert.notEqual(dayContext(atHome, bag), old)
  }
  assert.match(plan().text[1], /home/)
  for (const en of [false, true]) {
    if (english !== en) toggleLanguage()
    const page = reversePage(bag, '', false)
    assert.equal(page.match(/data-punch=/g).length, 3)
    assert.doesNotMatch(page, /data-impression/)
  }
  for (const code of ['28', '628', '2860', '682', 286, null]) {
    assert.equal(matchingPunch(code), false)
    assert.equal(bag.punchRoll(code), false)
  }
  storage.full = true
  assert.equal(bag.punchRoll('286'), false)
  assert.ok(!bag.counterfoil && !load().counterfoil)
  assert.equal(bag.roubles, 5)
  storage.full = false
  assert.ok(bag.punchRoll('286'))
  assert.equal(plan(), undefined)
  bag.nextDay()
  const after = load()
  assert.ok(after.counterfoil)
  assert.ok(!after.punchRoll('286'))
  assert.equal(after.roubles, 5 + stampPrice)
  const copy = reversePage(after, '', false)
  assert.match(copy, /data-impression/)
  assert.doesNotMatch(copy, /data-punch/)
})

test('failed tracing writes are retryable and malformed saved rubbings cannot print', () => {
  const { storage, load } = disk({ ...gear, weighbill: 3, tracings: ['watch', null, 'watch', 'light'], counterfoil: true })
  const bag = load()
  assert.deepEqual(bag.tracings, ['watch'])
  assert.ok(!bag.counterfoil)
  storage.full = true
  assert.ok(!bag.traceImprint('karta'))
  assert.equal(bag.tracingCount, 1)
  storage.full = false
  assert.ok(bag.traceImprint('karta'))
  assert.equal(load().tracingCount, 2)
})

test('the hidden impressions belong to the walker who turned the sheet and last through the next morning', () => {
  const { load } = disk({ ...gear, weighbill: 3, tracings: ['watch'] })
  const bag = load()
  const observed = b => fieldNotes({}, b, 'shift').some(note => note.id === 'roll-back')
  assert.equal(observed(bag), false)
  assert.doesNotMatch(carbonNote(bag), /carbonOrder|Map needle|Storm|Стрелка|Гроза/)
  bag.learn('roll-back')
  bag.nextDay()
  const after = load()
  assert.ok(observed(after))
  assert.match(carbonNote(after), /carbonOrder/)
  assert.doesNotMatch(carbonNote(after), /Inventory|инвентар|<b>[28]<\/b>/i)
  play('tuesday', 'abdcef123456')
  assert.equal(observed(load()), false)
})

test('the active die gives a pattern but the press never highlights the matching rubbing', () => {
  const bag = disk({ ...gear, weighbill: 3, tracings: ['watch'], learned: ['roll-back'] }).load()
  const pins = html => html.match(/<svg class="pinHoles".*?<\/svg>/g)
  const partial = reversePage(bag, '', false)
  assert.equal(pins(partial).length, 4)
  assert.doesNotMatch(partial, /data-punch|aria-current|<b>[28]<\/b>/)
  for (const id of ['pogoda', 'karta']) assert.ok(bag.traceImprint(id))
  for (const en of [false, true]) {
    if (english !== en) toggleLanguage()
    for (const [typed, next] of [['', 'Map needle|Стрелка'], ['2', 'Storm|Гроза'], ['28', 'Clock|Часы']]) {
      const page = reversePage(bag, typed, false)
      const holes = pins(page)
      assert.deepEqual([holes[2], holes[1], holes[0]], holes.slice(3))
      assert.equal(new Set(holes).size, 3)
      assert.deepEqual([...page.matchAll(/data-punch="(\d)"/g)].map(m => m[1]), ['6', '8', '2'])
      assert.doesNotMatch(page, /aria-current|Inventory|инвентар/i)
      assert.match(page, new RegExp('class="feeding"><svg [^>]*aria-label="(' + next + ')'))
      assert.equal((page.match(/data-fresh/g) ?? []).length, typed ? 1 : 0)
      assert.match(page, /aria-describedby="punchFeed"/)
      assert.doesNotMatch(page, /\/ 3|left to right|слева направо/)
    }
    assert.match(reversePage(bag, '6', false), /class="smudged" data-fresh/)
    assert.match(reversePage(bag, '6', false), en ? /carbon slipped/ : /Копирка съехала/)
    assert.match(reversePage(bag, '2', false), en ? /clean impression/ : /Чёткий оттиск/)
    assert.match(reversePage(bag, '', true), en ? /didn’t line up/ : /не совпали/)
  }
})

test('a rotated plate must still face the lens and fit in the zoomed and panned view', () => {
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 30)
  camera.position.set(0, 0, 5)
  camera.updateMatrixWorld()
  const plane = new Mesh(new PlaneGeometry(.5, .24))
  for (const [x, yaw, clear] of [[0, 0, true], [.5, .4, true], [.9, 0, false], [0, Math.PI, false], [0, 1.2, false]]) {
    plane.position.copy(new Vector3(x, 0, 0))
    plane.rotation.y = yaw
    plane.updateMatrixWorld()
    assert.equal(visiblePlate(plane, camera), clear)
  }
  for (const id of items) {
    const state = { yaw: 0, pitch: 0, panX: 0, panY: 0, zoom: 1.953125 }
    assert.equal(paperPlate(id, state, 310, 450).clear, false)
    if (id === 'pogoda') state.pitch = -Math.PI / 2
    else state.yaw = Math.PI
    assert.ok(paperPlate(id, state, 310, 450).clear)
    state.panX = .47
    assert.ok(!paperPlate(id, state, 310, 450).clear)
  }
})
