import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera } from 'three'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { pocket } from '../src/pocket.js'
import { feederAt } from '../src/powerHousePlan.js'
import { clues, dayPlan, quarryStage } from '../src/questTracker.js'
import { benchDrop, dispatchPoint, scalePoint, trail } from '../src/quarryPath.js'
import { matchStep, nextPost, shiftRecord, spareJaw, syncSpareJaw, worksLabel, worksSheet, worksTarget } from '../src/quarryShift.js'
import { readPaper } from '../src/paperReading.js'
import { worksPaper } from '../src/worksPaper.js'
import { nextSheet } from '../src/worksTray.js'
import { sightReadings } from '../src/sightMarks.js'
import { returnStop } from '../src/returnVisit.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => {
  play('explore')
  if (english) toggleLanguage()
})
const route = 1 | 4 | clues.receipt | clues.copy
const order = route | clues.dispatch
const marked = order | clues.left
const morning = marked | clues.developed
const read = morning | clues.weighed
const ticket = { neural: true, issued: true, signed: ['school'], stamped: ['school'], food: { karta: 1 } }
function disk(seed = {}) {
  let data = JSON.stringify({ ...ticket, ...seed })
  const storage = {
    getItem: () => data,
    setItem(_, row) {
      if (storage.full) throw new Error('quota')
      data = row
    },
  }
  return { storage, load: () => pocket(undefined, () => storage, null) }
}

test('a real transfer is the first solo lead, and a crew can share the order without sharing a stamp', () => {
  const bag = disk().load(), friend = disk({ stamped: [] }).load(), newcomer = disk({ neural: false }).load()
  const base = { ...dispatchPoint, watch: { day: 1 } }
  const plan = (bits, who = bag) => dayPlan(bits, base, who).filter(x => x.task === 'quarry')
  for (const bits of [0, clues.receipt, clues.copy]) {
    assert.deepEqual(plan(bits), [])
    assert.equal(shiftRecord({ ...base, discoveries: bits }, bag), '')
  }
  assert.deepEqual(plan(route, friend), [])
  assert.deepEqual(plan(read, newcomer), [])
  assert.equal(quarryStage(route, bag), 'rim')
  assert.match(plan(route)[0].text[1], /transfer/)
  assert.equal(quarryStage(order, friend), 'down')
  assert.equal(plan(order, friend)[0].after, clues.dispatch)
  assert.match(worksSheet('dispatch', route, friend), /заперт|Locked/)
  const panel = bits => worksSheet('scale', bits, bag).match(/data-cuts="(\d+)"/)[1]
  assert.notEqual(panel(route), panel(order))
  assert.doesNotMatch(worksSheet('scale', route, bag), /data-chip/)
  assert.doesNotMatch(worksSheet('scale', marked, bag), /data-rubbing|data-chip/)
  assert.equal(quarryStage(marked, bag), 'wait')
  assert.equal(quarryStage(morning, friend), 'collect')
  assert.equal(quarryStage(read, friend), 'collect')
  assert.equal(returnStop('bench', friend), undefined)
})

test('each change of hands saves in order and failed writes leave the previous personal lead intact', () => {
  const { storage, load } = disk()
  let bag = load()
  assert.equal(bag.fileWeighing(2), false)
  for (const [i, stage] of ['collect', 'meter', 'printer'].entries()) {
    storage.full = true
    assert.equal(bag.fileWeighing(i + 1), false)
    assert.equal(quarryStage(read, bag), stage)
    assert.equal(quarryStage(read, load()), stage)
    storage.full = false
    assert.ok(bag.fileWeighing(i + 1))
    assert.ok(bag.fileWeighing())
    bag.nextDay()
    bag = load()
    assert.equal(bag.weighbill, i + 1)
    assert.ok(returnStop('bench', bag)?.bench)
  }
  assert.equal(quarryStage(read, bag), 'filed')
  assert.ok(!dayPlan(read, dispatchPoint, bag).some(row => row.task === 'quarry'))
  const lead = () => dayPlan(read, { x: 0, z: 0 }, bag, 99).find(row => row.task === 'imprint').text[1]
  assert.match(lead(), /blue smudge/)
  bag.learn('roll-back')
  assert.match(lead(), /matching stamps/)
  assert.equal(bag.fileWeighing(4), false)
  for (const invalid of [true, '2', 5, .5, null]) assert.equal(disk({ weighbill: invalid }).load().weighbill, 0)
  play('explore')
  assert.equal(load().weighbill, 0)
  assert.equal(bag.fileWeighing(), false)
})

test('each paper preserves the matching mass and punch, and the two rolls line up in just one position', () => {
  const matches = new Set()
  for (const [cuts, mass, delta] of [[clues.left, '19.980', 20], [clues.right, '19.960', 40], [clues.left | clues.right, '19.940', 60]]) {
    const bits = order | cuts, after = bits | clues.developed
    const bag = disk().load()
    const solution = matchStep(bits)
    assert.notEqual(solution, 3)
    matches.add(solution)
    for (let i = 0; i < 2; i++) {
      const recorded = worksSheet('scale', bits, bag)
      assert.ok(recorded.includes(mass) && !recorded.includes('20.000'))
      const result = worksSheet('scale', after, bag)
      assert.ok(result.includes(mass) && result.includes('20.000') && result.includes('data-rubbing'))
      for (let pos = 0; pos <= 6; pos++) {
        const sheet = worksSheet('meter', after | clues.weighed, { weighbill: 1 }, pos)
        const [upper, lower] = [...sheet.matchAll(/M0 41H(\d+)/g)].map(m => m[1])
        assert.ok(upper && lower)
        assert.equal(upper === lower, pos === solution)
        assert.doesNotMatch(sheet, /data-aligned|06:00:00/)
      }
      assert.match(worksSheet('meter', after, { weighbill: 2 }), /data-aligned/)
      const copy = worksPaper('waybill', { discoveries: after }, { weighbill: 3 }).front
      assert.ok(copy.includes('+' + delta + ' ') && copy.includes('06:00:00'))
      toggleLanguage()
    }
  }
  assert.equal(matches.size, 3)
})

test('the fax uses the amounts paid for each brand and keeps the other sheet accessible', () => {
  const bag = disk({ weighbill: 3, earnings: [
    { id: 'rest-buratino', count: 2, amount: 14 }, { id: 'rest-baikal', count: 1, amount: 5 },
  ] }).load()
  const before = bag.state()
  for (const en of [false, true]) {
    if (english !== en) toggleLanguage()
    const report = worksPaper('earnings', {}, bag).front
    assert.ok(report.includes(en ? 'Buratino lemonade' : 'Лимонад «Буратино»'))
    assert.ok(report.includes(en ? 'Baikal herb soda' : 'Напиток «Байкал»'))
    assert.match(report, /2 × 7 ₽[^]*14 ₽/)
    assert.match(report, /19 ₽/)
    assert.doesNotMatch(report, /returnBonus|data-carbon-roll/)
    assert.equal(nextSheet({ neural: true, hasEarnings: true, weighbill: 3 }), 'earnings')
    const other = worksSheet('printer', read, bag)
    assert.match(other, /data-carbon-roll/)
    assert.equal(nextSheet({ neural: true, weighbill: 3 }), 'printer')
    assert.doesNotMatch(worksSheet('scale', read, bag), /data-next-sheet/)
  }
  assert.deepEqual(bag.state(), before)
  assert.ok(bag.clip('ear', null))
  assert.equal(nextSheet(bag), 'earnings')
})

test('the next bearing advances around the lip without pointing back midway between posts', () => {
  let last = 0
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1], b = trail[i]
    for (let j = 0; j < 20; j++) {
      const s = { x: a.x + j * (b.x - a.x) / 20, z: a.z + j * (b.z - a.z) / 20 }
      const n = nextPost(s)
      assert.ok(n >= last && n <= i + 1 && n >= i)
      last = n
    }
  }
  const bag = disk().load()
  const expect = (discoveries, at, target) => shiftRecord({ ...at, watch: {}, discoveries }, bag, p => {
    assert.equal(p, target)
    return 'waypoint'
  })
  assert.match(expect(route, scalePoint, trail.at(-2)), /waypoint/)
  assert.match(expect(order, dispatchPoint, trail[1]), /waypoint/)
  assert.match(expect(morning, { x: 1200, z: 100 }, dispatchPoint), /waypoint/)
  assert.match(expect(morning, scalePoint, scalePoint), /waypoint/)
  bag.fileWeighing()
  assert.equal(expect(read, scalePoint), '')
  assert.ok(readPaper('rubbing', bag, 3))
  assert.match(expect(read, scalePoint, trail.at(-2)), /waypoint/)
  assert.match(expect(read, { x: 458, z: -104.4 }, feederAt), /waypoint/)
})

test('the prompts require a clear approach to the front and the rangefinder follows actual discoveries', () => {
  for (const p of [dispatchPoint, scalePoint]) {
    const s = { x: p.x, z: p.z + 1.5, mode: 'walk', neural: true }
    const target = (extra = {}, miss = 0) => worksTarget({ ...s, ...extra }, () => p.y + .5, () => miss)
    assert.equal(target().at, p)
    for (const blocked of [{ neural: false }, { z: p.z - 1 }, { z: p.z + 3 }, { mode: 'map' }, { jump: 1 }, { ride: {} }, { hold: {} }])
      assert.equal(target(blocked), undefined)
    assert.equal(target({}, .75), undefined)
  }
  const camera = new PerspectiveCamera(30, 1.6, .1, 360)
  const sees = (p, discoveries, stampCount, kind) => {
    camera.position.set(p.x, p.y, p.z + 25)
    return sightReadings({ discoveries, stampCount, neural: true, sighted: true, binoculars: true, mode: 'walk' },
      camera, [], 1200, 780, () => p.y - 1).some(r => r.kind === kind)
  }
  assert.ok(!sees(dispatchPoint, route, 0, 'order'))
  assert.ok(sees(dispatchPoint, route, 1, 'order'))
  assert.ok(!sees(scalePoint, route, 1, 'scale'))
  assert.ok(sees(scalePoint, order, 0, 'scale'))
  assert.notEqual(worksLabel('scale', morning, {}), worksLabel('scale', morning, { weighbill: 1 }))
})

test('a second pair of hands can make a double trace before the clamp is reset', () => {
  const helper = { x: scalePoint.x + 1, z: scalePoint.z + 1 }
  const paired = [helper]
  assert.equal(spareJaw(order, paired), undefined)
  assert.equal(spareJaw(marked, []), undefined)
  for (const changes of [{ x: helper.x + 5 }, { jumping: true }, { onShoulders: true }, { hid: true }])
    assert.equal(spareJaw(marked, [{ ...helper, ...changes }]), undefined)
  assert.equal(spareJaw(marked, paired), 'right')
  assert.equal(spareJaw(order | clues.right, paired), 'left')
  play('tuesday', '123abc123abc')
  assert.doesNotMatch(worksSheet('scale', marked, {}, 3, false), /data-second/)
  assert.match(worksSheet('scale', marked, {}, 3, true), /data-second data-chip="right"/)
  assert.doesNotMatch(worksSheet('scale', marked | clues.right, {}, 3, true), /data-second/)
  assert.doesNotMatch(worksSheet('scale', morning, {}, 3, true), /data-second/)
  assert.equal(spareJaw(marked | clues.right, paired), undefined)
  assert.equal(spareJaw(morning, paired), undefined)
})

test('an open crew panel offers the other jaw only while a friend stands beside it', () => {
  const button = { dataset: { chip: 'right' }, disabled: true, textContent: '' }
  const friend = { x: scalePoint.x, z: scalePoint.z + 1 }
  syncSpareJaw(button, marked, [])
  assert.ok(button.disabled && button.textContent)
  const hint = button.textContent
  syncSpareJaw(button, marked, [friend])
  assert.equal(button.disabled, false)
  assert.notEqual(button.textContent, hint)
  syncSpareJaw(button, marked, [{ ...friend, hid: true }])
  assert.ok(button.disabled)
  assert.equal(button.textContent, hint)
})

test('a taken waybill stays unread through dawn and failed writes, with separate proof on each side', () => {
  const { storage, load } = disk({ weighbill: 2 })
  let bag = load()
  const tray = () => nextSheet({ neural: true, weighbill: bag.weighbill, hasWaybill: bag.hasPaper('waybill') })
  assert.ok(bag.hasPaper('rubbing') && bag.hasPaper('meterStrip'))
  assert.equal(readPaper('waybill', bag, 1), false)
  storage.full = true
  assert.equal(bag.takePaper('waybill'), false)
  assert.equal(tray(), 'printer')
  storage.full = false
  assert.ok(bag.takePaper('waybill'))
  bag.nextDay()
  bag = load()
  assert.equal(tray(), undefined)
  assert.equal(bag.weighbill, 2)
  storage.full = true
  assert.equal(readPaper('waybill', bag, 2), false)
  assert.equal(load().weighbill, 2)
  storage.full = false
  assert.ok(readPaper('waybill', bag, 2))
  assert.equal(tray(), 'printer')
  assert.ok(!bag.knows('roll-back'))
  assert.ok(readPaper('waybill', bag, 2, true))
  assert.ok(load().knows('roll-back'))
  assert.ok(!bag.hasPaper('counterfoil'))
})

test('the order is personal until read and earnings expire without erasing other proof', () => {
  const { load } = disk({ earnings: [{ id: 'rest-baikal', count: 1, amount: 5 }], earningsBonus: 2500 })
  let bag = load(), shared = false
  const inspect = () => readPaper('workOrder', bag, 2, false, () => { shared = true })
  assert.ok(!inspect() && !shared)
  const pickup = worksLabel('dispatch', route, bag)
  assert.ok(bag.takePaper('workOrder') && bag.takePaper('earnings'))
  assert.notEqual(worksLabel('dispatch', route, bag), pickup)
  assert.ok(!shared)
  bag = load()
  const balance = bag.roubles
  assert.ok(readPaper('earnings', bag, 1))
  assert.ok(bag.hasPaper('earnings'))
  assert.equal(bag.roubles, balance)
  bag.nextDay()
  bag = load()
  assert.ok(!bag.hasPaper('earnings') && bag.hasPaper('workOrder'))
  assert.ok(inspect() && shared)
})

test('the order measures the actual descent, the lift slip measures the same distance upwards', () => {
  assert.equal(benchDrop, (dispatchPoint.y - scalePoint.y).toFixed(2))
  assert.equal(benchDrop, '40.05')
  for (const en of [false, true]) {
    if (english !== en) toggleLanguage()
    const depth = en ? '40.05 m' : '40,05 м'
    const order = worksPaper('workOrder', {}, {}).front
    const sent = worksPaper('counterfoil', {}, {}).front
    assert.ok(order.includes('−' + depth))
    assert.ok(!order.includes('↑ ' + depth))
    assert.ok(sent.includes('↑ ' + depth))
    assert.ok(sent.includes(en ? '0.00 m' : '0,00 м'))
  }
})

test('each proof has localized, self-contained artwork without awarding anything', () => {
  const bag = disk({ weighbill: 3, tracings: ['watch', 'pogoda', 'karta'], counterfoil: true,
    clips: { map: 'karta' }, carbonStop: { x: 573, z: -1481, yaw: 1.25 } }).load()
  const at = { x: 450, z: 25, discoveries: read }
  const before = bag.state()
  for (const id of ['workOrder', 'rubbing', 'meterStrip', 'waybill', 'counterfoil', 'carbonCopy']) {
    const ru = worksPaper(id, at, bag)
    toggleLanguage()
    const en = worksPaper(id, at, bag)
    toggleLanguage()
    assert.notEqual(ru.front, en.front)
    for (const svg of [...Object.values(ru), ...Object.values(en)]) {
      assert.match(svg, /^<svg [^]*<\/svg>$/)
      assert.doesNotMatch(svg, /NaN|undefined|<button|<script|href=/)
    }
  }
  assert.deepEqual(bag.state(), before)
  assert.ok(bag.hasPaper('carbonCopy'))
  assert.ok(bag.clearStop(bag.carbonStop))
  assert.ok(!bag.hasPaper('carbonCopy'))
  assert.equal(worksPaper('carbonCopy', at, bag), undefined)
})
