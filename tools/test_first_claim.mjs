import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { pocket } from '../src/pocket.js'
import { marks, channels } from '../src/claimPlan.js'
import { claimNote } from '../src/claimDesk.js'
import { english, toggleLanguage } from '../src/language.js'
import { dayPlan, questMask } from '../src/questTracker.js'
import { changeWear, kinds, space } from '../src/lostPlan.js'
import { foodIds } from '../src/foodPlan.js'
import { shiftAt, shiftTarget } from '../src/shiftReader.js'
import { collectToken } from './tokenFixture.mjs'

function file(initial = {}) {
  let text = JSON.stringify(initial)
  return () => pocket(undefined, () => ({ getItem: () => text, setItem: (_, next) => { text = next } }), null)
}
test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

test('the sketch in Objectives keeps the personal mark and only shows the shop after a duplicate', t => {
  const initial = english, icon = () => ''
  t.after(() => { if (english !== initial) toggleLanguage() })
  const load = file(), bag = load()
  assert.equal(claimNote(bag, icon), '')
  assert.ok(bag.fileClaim('read'))
  assert.match(claimNote(bag, icon), /карандашом|pencil/)
  assert.doesNotMatch(claimNote(bag, icon), /СОЛНЫШКО/)
  assert.ok(bag.fileClaim('fish', '22,-18'))
  assert.doesNotMatch(claimNote(bag, icon), /СОЛНЫШКО/)
  assert.ok(bag.fileClaim('copy', '31,21'))
  for (const en of [false, true]) {
    if (english !== en) toggleLanguage()
    const art = claimNote(load(), icon)
    assert.match(art, /СОЛНЫШКО/)
    assert.ok(art.includes(en ? 'Fish' : 'Рыба'))
    assert.ok(art.includes(en ? 'four bins' : 'четырёх баков'))
  }
  assert.ok(bag.fileClaim('tune', 8))
  assert.doesNotMatch(claimNote(bag, icon), /СОЛНЫШКО/)
})

test('only an unanswered personal mark excludes the original lid', () => {
  const load = file(), bag = load()
  assert.ok(bag.fileClaim('read'))
  assert.equal(bag.replyFrom, undefined)
  assert.ok(bag.fileClaim('pine', '22,-18'))
  const posted = load()
  assert.equal(posted.claim.source, '22,-18')
  assert.equal(posted.replyFrom, posted.claim.source)
  assert.ok(!posted.fileClaim('copy', '22,-18'))
  assert.equal(posted.replyFrom, '22,-18')
  assert.ok(posted.fileClaim('copy', '31,21'))
  assert.equal(load().claim.source, '22,-18')
  assert.equal(load().replyFrom, undefined)
})

test('the slip is optional and there is no early pickup, even with a full crew journal', () => {
  for (const [i, mark] of marks.entries()) {
    const load = file(), bag = load()
    assert.deepEqual(dayPlan(questMask, {}, bag), [])
    assert.ok(!bag.takeToken() && !bag.studyToken() && !bag.installChip())
    if (i) {
      assert.ok(bag.fileClaim('read'))
      assert.equal(dayPlan(0, {}, bag)[0].task, 'token')
    }
    assert.ok(!bag.fileClaim('tune', channels[i]))
    assert.ok(!bag.fileClaim(mark, ''))
    assert.ok(bag.fileClaim(mark, '22,-18'))
    const second = load()
    assert.ok(!second.fileClaim(mark, '31,21'))
    assert.ok(!second.fileClaim('copy', '22,-18'))
    assert.ok(!second.takeToken())
    assert.ok(second.fileClaim('copy', '31,21'))
    assert.ok(!second.fileClaim('tune', channels[(i + 1) % 3]))
    assert.ok(!second.takeToken())
    assert.ok(!second.observeDate(1))
    assert.ok(!second.observeDate(1))
    second.nextDay()
    const back = load()
    assert.deepEqual(back.claim, { stage: 'copy', source: '22,-18', mark })
    assert.ok(back.fileClaim('tune', channels[i]))
    assert.ok(!back.fileClaim('tune', channels[i]))
    assert.deepEqual(load().claim, { stage: 'pending', mark })
    assert.ok(!back.takeToken())
    assert.ok(!load().observeDate(1))
    assert.ok(!back.liftSlip(1))
    assert.ok(back.observeDate(2))
    assert.deepEqual(load().claim, { stage: 'return', mark })
    assert.ok(!back.takeToken() && !load().takeToken())
    assert.ok(back.liftSlip(2) && !back.liftSlip(2))
    assert.deepEqual(load().claim, { stage: 'sent', mark })
    assert.ok(back.takeToken() && !back.takeToken() && !back.installChip())
    assert.equal(kinds({}, back).filter(k => k.wear === 'ear').length, 1)
    assert.ok(!changeWear({}, back, 'ear', 'token'))
    assert.ok(back.studyToken() && !back.neural)
    assert.ok(load().installChip())
    assert.equal(load().wornTools().ear, 'token')
    const worn = load()
    assert.deepEqual(worn.claim, { stage: 'sent', mark })
    worn.claim.mark = 'invalid'
    worn.state().claim.mark = 'invalid'
    assert.equal(worn.claim.mark, mark)
    worn.nextDay()
    assert.equal(load().claim.mark, mark)
    assert.deepEqual(kinds({}, load()), [])
  }
})

test('old tokens keep only a recognised mark and never invent one', () => {
  for (const claim of [undefined, { stage: 'sent' }, { stage: 'sent', mark: 'other' }, { stage: 'sent', mark: ['fish'] }]) {
    const load = file({ neural: true, claim })
    assert.deepEqual(load().claim, { stage: 'sent' })
    load().nextDay()
    assert.deepEqual(load().claim, { stage: 'sent' })
  }
  const load = file({ linked: true, claim: { stage: 'sent', mark: 'moon' } })
  const bag = load()
  assert.ok(bag.takeToken() && bag.clip('ear', 'token'))
  assert.deepEqual(load().claim, { stage: 'sent', mark: 'moon' })
})

test('a teammate clocking in never hides a personal clue or equips a second player', () => {
  const ground = () => 0, at = shiftAt(ground)
  const pose = { ...at, mode: 'walk', overnight: { gear: true } }
  const a = file()(), b = file()()
  assert.ok(collectToken(a) && a.installChip() && a.registerKit())
  assert.ok(!b.hasToken && !b.neural && !b.takeToken())
  assert.equal(shiftTarget(pose, ground, () => 0), undefined)
  assert.ok(b.fileClaim('fish', '11,12') && b.fileClaim('copy', '13,14'))
  const target = () => shiftTarget({ ...pose, claimStage: b.claimStage }, ground, () => 0)
  assert.equal(target().kind, 'tune')
  assert.ok(b.fileClaim('tune', 8))
  assert.equal(target().kind, 'tune')
  assert.ok(!b.takeToken() && !b.noticedRepeat)
  assert.ok(!b.observeDate(4) && !b.observeDate(3) && !b.observeDate(4))
  b.nextDay()
  assert.ok(!b.takeToken())
  assert.ok(b.observeDate(5) && !b.takeToken())
  assert.equal(target().kind, 'tune')
  assert.ok(b.liftSlip(5))
  assert.equal(target(), undefined)
  assert.ok(b.takeToken() && b.studyToken() && b.installChip())
  assert.ok(b.railwayStep(1, true))
  assert.equal(a.railway, 0)
})

test('removal needs real space and never costs an extra space while worn', () => {
  const bag = file({ neural: true })(), s = {}
  for (const id of foodIds.slice(0, space(bag) - 1)) bag.buyFood(id)
  assert.equal(kinds(s, bag).length, space(bag) - 1)
  assert.ok(changeWear(s, bag, 'light', null))
  assert.equal(kinds(s, bag).length, space(bag))
  assert.ok(!changeWear(s, bag, 'ear', null))
  assert.ok(bag.neural)
  assert.ok(changeWear(s, bag, 'light', 'light'))
  assert.ok(changeWear(s, bag, 'ear', null))
  assert.equal(kinds(s, bag).length, space(bag))
  assert.ok(!bag.neural && bag.hasToken && bag.linked)
  assert.ok(changeWear(s, bag, 'ear', 'token'))
  assert.equal(kinds(s, bag).length, space(bag) - 1)
})

test('previously installed saves keep their archive, registration and tools while stowed until the actual reset', () => {
  const load = file({ neural: true, issued: true, railway: 3, weighbill: 2, food: { kryuk: 1 }, receipt: true })
  const bag = load()
  assert.equal(bag.wornTools().ear, 'token')
  assert.ok(bag.syncNotes(['return', 'pulse']))
  assert.ok(bag.clip('ear', null))
  bag.moveCells(['token', 12])
  const old = load()
  assert.ok(old.linked && old.tokenOpen && !old.neural && old.issued && old.receipt)
  assert.ok(old.railway === 3 && old.weighbill === 2 && old.portions('kryuk'))
  old.nextDay()
  const next = load()
  assert.ok(!next.hasToken && !next.neural && next.linked)
  assert.ok(!next.portions('kryuk') && next.archive.includes('pulse') && next.issued)
  assert.ok(next.takeToken() && next.clip('ear', 'token'))
  assert.ok(!next.knows('carry'))
  next.nextDay()
  assert.ok(load().knows('carry') && load().neural)
})

test('Explore ignores all claim, record, breakfast and pairing state', () => {
  play('explore')
  const bag = file({ neural: true, linked: true, tokenOpen: true, hasToken: true, claim: { stage: 'sent' },
    breakfast: 3, learned: ['light'], archive: ['install'], railway: 3 })()
  assert.ok(!bag.neural && !bag.tokenOpen && !bag.linked && !bag.hasToken && !bag.breakfast && !bag.railway)
  assert.ok(!bag.fileClaim('read') && !bag.takeToken() && !bag.takeBreakfast('home-tea') && !bag.knows('light'))
  assert.deepEqual(bag.archive, [])
})

test('the second sheet can establish the date, and a failed save leaves the folded sheet available', () => {
  let text = JSON.stringify({ claim: { stage: 'sent', mark: 'pine' }, checkedDate: 3 })
  let full = true
  const storage = { getItem: () => text, setItem(_, row) {
    if (full) throw new Error('full')
    text = row
  } }
  const load = () => pocket(undefined, () => storage, null)
  const bag = load()
  assert.equal(bag.claimStage, 'pending')
  assert.ok(!bag.liftSlip(3) && !bag.liftSlip(4))
  assert.ok(!bag.noticedRepeat && !bag.takeToken() && !bag.knows('fold'))
  full = false
  assert.ok(bag.liftSlip(4) && !bag.liftSlip(4))
  assert.ok(load().noticedRepeat && load().knows('fold') && load().takeToken())
})

test('a player who checked two dates before tuning still has to open the marked sheet', () => {
  const load = file()
  const bag = load()
  bag.observeDate(1)
  bag.observeDate(2)
  assert.ok(!bag.liftSlip(2))
  assert.ok(bag.fileClaim('moon', '11,12') && bag.fileClaim('copy', '13,14') && bag.fileClaim('tune', 2))
  const back = load()
  assert.equal(back.claimStage, 'return')
  assert.ok(!back.takeToken() && back.liftSlip(2) && back.takeToken())
  assert.ok(!load().liftSlip(3))
  const old = file({ noticedRepeat: true, claim: { stage: 'sent', mark: 'moon' } })()
  assert.equal(dayPlan(0, {}, old)[0].text[1], 'Look beside the printer')
  assert.ok(old.takeToken())
})
