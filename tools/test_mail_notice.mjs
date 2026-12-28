import assert from 'node:assert/strict'
import test from 'node:test'
import { binKey } from '../src/claimPlan.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { copyCall, mailNotice, mailCall } from '../src/mailNotice.js'
import { pocket } from '../src/pocket.js'
import { worksPaper } from '../src/worksPaper.js'
import { nextSheet } from '../src/worksTray.js'
import { worksLabel } from '../src/quarryShift.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))
const bins = [{ i: 2, x: 1, z: 0, y: 1 }, { i: 9, x: 0, y: 1, z: -5 }, { i: 12, x: -7, y: 1, z: 2 }]
const [a, b] = bins.map(binKey)
const at = { x: 0, z: 0 }
function load(data = {}) {
  let row = JSON.stringify({ neural: true, issued: true, food: { alenka: 2, buratino: 3 },
    claim: { stage: 'sent', mark: 'fish' }, pencil: [215, 712, -1, 275, 556], ...data })
  return () => pocket(undefined, () => ({ getItem: () => row, setItem(_, v) { row = v } }), null)
}

test('only overnight mail awaiting this walker gets a collection notice, with one real alternative per sender', t => {
  const original = english
  t.after(() => { if (original !== english) toggleLanguage() })
  const reload = load(), one = reload()
  assert.ok(one.deposit('alenka', a, 2, true) && one.deposit('buratino', b, 2, true))
  assert.equal(one.hasMail, false)
  assert.deepEqual(mailNotice(one, bins, at), [])
  one.nextDay()
  const bag = reload(), before = bag.state()
  assert.equal(bag.mailFrom, '*')
  for (const en of [false, true]) {
    if (en !== english) toggleLanguage()
    const slip = worksPaper('mail', at, bag, bins).front
    assert.match(slip, /data-arrived="alenka"[^]*№003[^]*→ №010 · 5 [мm] · 000°/)
    assert.match(slip, /data-arrived="buratino"[^]*№010[^]*→ №003 · 1 [мm] · 090°/)
    assert.match(slip, /paperPencil/)
    assert.match(slip, en ? /Collection notice/ : /Извещение/)
    assert.match(worksLabel('mail'), en ? /notice/ : /извещение/)
    assert.doesNotMatch(slip, /returnTotal|data-next-sheet|data-reclaim/)
    assert.deepEqual(before, bag.state())
  }
  assert.deepEqual(mailNotice(load()(), bins, at), [])
  assert.ok(bag.takePaper('mail'))
  assert.ok(bag.clip('ear', null))
  assert.doesNotMatch(worksPaper('mail', at, bag, bins).front, /Collected|Выдано/)
  assert.ok(bag.clip('ear', 'token'))
  assert.equal(bag.collect(a, 'alenka', true), false)
  assert.ok(bag.collect(a, 'buratino', true))
  assert.equal(bag.mailFrom, a)
  assert.doesNotMatch(worksPaper('mail', at, bag, bins).front, /data-arrived="buratino"/)
  assert.ok(bag.collect(b, 'alenka', true))
  assert.match(worksPaper('mail', at, bag, bins).front, /Collected|Выдано/)
  assert.equal(reload().hasMail, false)
  assert.equal(reload().mailFrom, undefined)
})

test('payouts, mine paperwork and mail can share the tray without awarding anything', () => {
  const night = { id: 'alenka', count: 2, ready: true, source: a, overnight: true }
  for (const other of [{ overnight: false }, { overnight: null }, { ready: false }]) {
    const bag = load({ parcels: [{ ...night, ...other }] })()
    assert.ok(!bag.hasMail && !bag.mailFrom)
    assert.equal(nextSheet(bag), undefined)
  }
  const alone = load({ parcels: [night] })()
  assert.equal(nextSheet(alone), 'mail')
  const earnings = [{ id: 'rest-baikal', count: 1, amount: 5 }]
  const both = load({ earnings, parcels: [night] })()
  const before = both.state()
  assert.equal(nextSheet(both), 'earnings')
  assert.match(worksPaper('earnings', at, both).front, /5 ₽/)
  assert.match(worksPaper('mail', at, both, bins).front, /data-arrived/)
  assert.match(worksPaper('waybill', at, both).front, /paperPencil/)
  assert.doesNotMatch(worksPaper('waybill', at, load({ pencil: null })()).front, /paperPencil/)
  assert.deepEqual(both.state(), before)
  const filed = { neural: true, hasMail: true, weighbill: 3 }
  assert.equal(nextSheet(filed), 'mail')
  assert.equal(nextSheet({ ...filed, hasNotice: true }), 'printer')
  const off = load({ neural: false, linked: true, parcels: [night] })()
  assert.deepEqual(mailNotice(off, bins, at), [])
  assert.equal(off.mailFrom, undefined)
})

test('one pair of knocks on approach, never from the same lid, floor above, map or another walker', () => {
  const s = { ...at, mode: 'walk', watch: { day: 2 }, neural: true, overnight: { gear: true } }
  const near = () => 1.7
  let handsFree = false
  const call = mailCall(() => handsFree)
  assert.equal(call(s, bins, near, a), undefined)
  handsFree = true
  for (const props of [{ mode: 'map' }, { seat: true }, { neural: false }, { knock: {} }, { stairStep: 24 }, { overnight: {} }])
    assert.equal(call({ ...s, ...props }, bins, near, a), undefined)
  assert.equal(call(s, bins, near), undefined)
  assert.equal(call({ ...s, z: 5 }, bins, near, a), undefined)
  const answer = call(s, bins, near, a)
  assert.equal(answer.key, b)
  assert.equal(answer.z, bins[1].z)
  assert.equal(call({ ...s, z: -3 }, bins, near, a), undefined)
  s.watch.day++
  assert.equal(call(s, bins, near, '*').key, a)
  const second = mailCall()
  assert.equal(second(s, bins, () => 12, b), undefined)
  assert.equal(second({ ...s, x: 1 }, bins, near, b).key, a)
})

test('a real lid repeats the knock as it comes into view, only for a walker looking for a duplicate', () => {
  const sender = { x: 0, y: 1, z: 24 }, list = [sender, ...bins]
  const s = { x: 1, z: 6, yaw: 0, mode: 'walk', watch: { day: 1 }, claimStage: 'posted', replyFrom: binKey(sender) }
  const eye = () => 1.77
  let canOpen = false
  const call = copyCall(() => canOpen)
  assert.equal(call(s, list, eye), undefined)
  canOpen = true
  for (const other of [
    { watch: null }, { claimStage: '' }, { claimStage: 'slip' }, { claimStage: 'copy' },
    { replyFrom: undefined }, { hasDuplicate: true }, { hasToken: true }, { yaw: Math.PI },
    { mode: 'map' }, { stairStep: 24 }, { sheltered: true }, { seat: true }, { ride: true },
    { knock: {} }, { lidResponse: {} }, { jump: 1 }, { climb: {} }, { z: 7.1 },
  ]) assert.equal(call({ ...s, ...other }, list, eye), undefined, JSON.stringify(other))
  assert.equal(call(s, list, () => 9), undefined)
  const answer = call(s, list, eye)
  assert.deepEqual(answer, { age: 0, day: 1, key: a, x: 1, z: 0, y: 1, mail: false })
  assert.equal(call({ ...s, z: -4 }, list, eye), undefined)
  assert.equal(copyCall()(s, list, eye).key, a)
  s.watch.day++
  assert.equal(call({ ...s, x: 0, z: -3 }, list, eye).key, b)
})

test('neighbouring lids play the original reply without piling a second pair of clacks on top', () => {
  const s = { ...at, mode: 'walk', yaw: 0, watch: { day: 1 }, claimStage: 'posted', replyFrom: a }
  const call = copyCall(), eye = () => 1.77
  assert.equal(call(s, bins, eye), undefined)
  assert.equal(call({ ...s, z: -4 }, bins, eye), undefined)
  assert.equal(call({ ...s, x: -6.7, z: 5 }, bins, eye).key, binKey(bins[2]))
  assert.equal(mailCall()(s, bins, eye, a), undefined)
})
