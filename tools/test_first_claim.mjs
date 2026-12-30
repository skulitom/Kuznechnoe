import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { readPaper } from '../src/paperReading.js'
import { pocket } from '../src/pocket.js'
import { binKey, marks, channels } from '../src/claimPlan.js'
import { claimPaper, lidPaper } from '../src/claimPaper.js'
import { resolveChoice, sameOffer } from '../src/offers.js'
import { claimLabel, claimOffer, claimUseLabel, lidOffer, sheetLabel, firstLead, claimNote } from '../src/claimDesk.js'
import { english, toggleLanguage } from '../src/language.js'
import { dayPlan, questMask } from '../src/questTracker.js'
import { changeWear, kinds, space } from '../src/lostPlan.js'
import { foodIds } from '../src/foodPlan.js'
import { shiftAt, shiftTarget } from '../src/shiftReader.js'
import { acceptFax, collectToken } from './tokenFixture.mjs'

function file(initial = {}) {
  let text = JSON.stringify(initial)
  return () => pocket(undefined, () => ({ getItem: () => text, setItem: (_, next) => { text = next } }), null)
}
test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

test('throwing away the duplicate neither reveals its back nor erases a sketch already seen', () => {
  const load = file(), bag = load()
  assert.ok(bag.fileClaim('pine', '22,-18'))
  assert.ok(bag.takePaper('duplicate', '31,21'))
  assert.ok(readPaper('duplicate', bag, 1))
  const note = it => claimNote(it, () => '')
  for (const back of [false, true]) {
    if (back) assert.ok(readPaper('duplicate', bag, 1, true))
    const before = firstLead(bag, 1), drawing = note(bag)
    assert.equal(drawing.includes('СОЛНЫШКО'), back)
    assert.ok(bag.crumple('duplicate'))
    for (const it of [bag, load()]) {
      assert.ok(!it.hasPaper('duplicate'))
      assert.deepEqual(firstLead(it, 1), before)
      assert.equal(note(it), drawing)
    }
    assert.ok(bag.unfold('duplicate'))
  }
})

test('the pack, letter, inspection and spare empties are separate choices at one lid', () => {
  const item = 'rest-petmol', bottle = 'rest-buratino'
  const bag = file({ food: { [item]: 1, [bottle]: 2 } })()
  const a = { x: -1, z: 2 }, b = { x: 3, z: 4 }
  const aim = (held, at = a) => lidOffer({ kind: 'claim', what: at, at, off: 0 }, bag, held)
  const before = bag.state()
  const one = aim(item), take = one.more[0]
  assert.equal(one.kind, 'discard')
  assert.ok(sameOffer(aim(item), one))
  assert.ok(!sameOffer(aim(bottle), one))
  assert.deepEqual(one.more.map(o => o.intent), ['take-envelope'])
  assert.equal(resolveChoice(aim(item, b), take), undefined)
  assert.equal(resolveChoice(aim(), one), undefined)
  const all = aim().more[0]
  assert.equal(all.kind, 'bin')
  assert.equal(all.count, 3)
  const single = aim().more.find(o => o.what === bottle)
  assert.ok(single.pocket)
  assert.equal(resolveChoice(aim(bottle), single), undefined)
  assert.equal(resolveChoice(aim(null, b), single), undefined)
  assert.equal(resolveChoice(one, all), undefined)
  assert.deepEqual(bag.state(), before)
  assert.ok(bag.takePaper('envelope'))
  assert.deepEqual(aim(item).more.map(o => o.intent), ['envelope', 'inspect'])
  assert.equal(resolveChoice(aim(item), take), undefined)
  assert.equal(resolveChoice(aim(), all).count, 3)
  bag.lent.add(item)
  assert.equal(aim(item).kind, 'claim')
  assert.equal(aim().more.find(o => o.kind === 'bin').count, 2)
  assert.equal(resolveChoice(aim(), single).what, bottle)
  assert.equal(resolveChoice(aim(), all), undefined)
  bag.lent.add(bottle)
  assert.equal(resolveChoice(aim(), single), undefined)
  assert.deepEqual(aim().more.map(o => o.intent), ['inspect'])
})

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

test('printer registration is personal and there is no early pickup, even with a full crew journal', () => {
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
    assert.ok(second.takePaper('duplicate', '31,21') && second.fileClaim('copy', '31,21'))
    assert.ok(!second.fileClaim('tune', channels[(i + 1) % 3]))
    assert.ok(!second.takeToken())
    assert.ok(!second.observeDate(1))
    assert.ok(!second.observeDate(1))
    second.nextDay()
    const back = load()
    assert.deepEqual(back.claim, { stage: 'copy', source: '22,-18', mark })
    assert.ok(back.fileClaim('tune', channels[i]))
    assert.ok(!back.fileClaim('tune', channels[i]))
    assert.deepEqual(load().claim, { stage: 'tuned', source: '22,-18', mark })
    assert.ok(!back.takePaper('fax') && !back.takePaper('reply'))
    assert.ok(back.fileClaim('feed') && !back.fileClaim('feed'))
    assert.ok(!back.liftSlip(2) && !back.takePaper('reply'))
    assert.ok(acceptFax(back))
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
  assert.ok(!b.liftSlip(5) && !b.fileClaim('feed'))
  assert.ok(b.takePaper('duplicate', '13,14') && b.fileClaim('feed') && acceptFax(b, 5))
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
  assert.equal(back.claimStage, 'tuned')
  assert.ok(back.takePaper('duplicate', '13,14') && back.fileClaim('feed'))
  assert.ok(!back.liftSlip(2) && acceptFax(back, 2))
  assert.equal(back.claimStage, 'return')
  assert.ok(!back.takeToken() && back.liftSlip(2) && back.takeToken())
  assert.ok(!load().liftSlip(3))
  const old = file({ noticedRepeat: true, claim: { stage: 'sent', mark: 'moon' } })()
  assert.equal(dayPlan(0, {}, old)[0].text[1], 'Look beside the printer')
  assert.ok(old.takeToken())
})

test('bins first: unsigned paper, the other lid, and the folded reply each survive leaving mid-task', () => {
  const load = file(), a = { x: -1, z: 2 }, b = { x: 3, z: 4 }
  const first = load()
  assert.equal(lidPaper(first, a), 'envelope')
  const pickup = claimLabel('claim', '', a, first)
  const at = what => claimOffer({ kind: 'claim', what, off: 0 }, first)
  assert.ok(!at(a).more, 'an unfamiliar sheet is only picked up')
  assert.ok(first.takePaper('envelope'))
  const mark = at(a)
  assert.notEqual(sheetLabel(mark), pickup)
  assert.equal(claimLabel('claim', '', a, first), claimUseLabel('envelope'))
  assert.equal(sheetLabel(mark), claimUseLabel('envelope'))
  assert.equal(mark.more[0].intent, 'inspect')
  assert.notEqual(sheetLabel(mark.more[0]), sheetLabel(mark))
  assert.equal(resolveChoice(at(b), mark), undefined)
  assert.ok(!first.claimStage && !first.checkedDate)
  assert.doesNotMatch(claimPaper('envelope', {}, first).front, /СОЛНЫШКО|carbonLabel/)
  const sender = load()
  sender.observeDate(1)
  assert.ok(sender.hasPaper('envelope') && sender.fileClaim('pine', binKey(a), [257, 520]))
  assert.ok(!sender.hasPaper('envelope'))
  assert.equal(lidPaper(sender, a), undefined)
  assert.equal(lidPaper(sender, b), 'duplicate')
  assert.ok(!sender.takePaper('duplicate', binKey(a)))
  assert.ok(sender.takePaper('duplicate', binKey(b)))
  const copy = load()
  assert.ok(!copy.hasPaper('envelope') && copy.hasPaper('duplicate'))
  assert.equal(copy.claimStage, 'posted')
  assert.equal(claimLabel('claim', 'posted', b, copy, 'duplicate'), claimLabel('claim', 'posted', b, copy))
  assert.equal(firstLead(copy, 1).text[1], 'Inspect the duplicate')
  assert.ok(readPaper('duplicate', copy, 1))
  const unread = load()
  assert.doesNotMatch(claimNote(unread, () => ''), /СОЛНЫШКО|телевизор|TV/i)
  assert.deepEqual(firstLead(unread, 1).text, ['Заглянуть на оборот копии', 'Check the back of the duplicate'])
  // Try the other route on a copy. The rest of this walk reads the back
  // before tuning and must never rewind an already tuned save.
  const shortcut = file(unread.state())
  assert.ok(shortcut().fileClaim('tune', 5), 'finding the set by yourself still works')
  assert.equal(shortcut().claimStage, 'tuned')
  assert.ok(readPaper('duplicate', copy, 1, true))
  assert.equal(copy.claimStage, 'copy')
  assert.match(claimNote(load(), () => ''), /СОЛНЫШКО/)
  const { front, back } = claimPaper('duplicate', {}, copy)
  assert.match(front, /M1 1h.01L8 2/)
  assert.doesNotMatch(front, /СОЛНЫШКО/)
  assert.match(back, /СОЛНЫШКО/)
  assert.ok(copy.fileClaim('tune', 5))
  assert.equal(load().claimStage, 'tuned')
  assert.ok(copy.fileClaim('feed') && acceptFax(copy))
  assert.equal(copy.claimStage, 'pending')
  copy.nextDay()
  assert.ok(copy.takePaper('reply'))
  const returned = load()
  assert.ok(returned.hasPaper('reply') && returned.hasPaper('duplicate'))
  assert.equal(firstLead(returned, 2).text[1], 'Check the fold at the printer')
  const desk = claimOffer({ kind: 'slip', what: 'reply' }, returned)
  assert.equal(claimLabel('slip', returned.claimStage, 'reply', returned), claimUseLabel('reply'))
  assert.equal(sheetLabel(desk), claimUseLabel('reply'))
  assert.equal(desk.more[0].intent, 'inspect')
  assert.notEqual(sheetLabel(desk.more[0]), sheetLabel(desk))
  assert.ok(!returned.noticedRepeat && !returned.takeToken())
  assert.ok(readPaper('reply', returned, 2))
  const reply = claimPaper('reply', {}, returned).front
  assert.match(reply, /06:01/)
  assert.match(reply, /M1 1h.01L8 2/)
  assert.doesNotMatch(reply, /05:59|mineToken/)
  assert.ok(!returned.noticedRepeat && !returned.takeToken() && !returned.liftSlip(1))
  assert.ok(returned.liftSlip(2))
  assert.ok(!returned.hasPaper('reply') && !load().hasPaper('reply'))
  assert.ok(load().takeToken())
})

test('a failed save leaves the envelope or the reply exactly where it was', () => {
  let text = '{}', full = false
  const storage = { getItem: () => text, setItem(_, data) {
    if (full) throw Error('full')
    text = data
  } }
  const bag = pocket(undefined, () => storage, null)
  assert.ok(bag.takePaper('envelope'))
  full = true
  assert.ok(!bag.fileClaim('fish', '1,2') && bag.hasPaper('envelope'))
  full = false
  bag.observeDate(1)
  assert.ok(bag.fileClaim('fish', '1,2'))
  full = true
  assert.ok(!bag.takePaper('duplicate', '3,4') && !bag.hasPaper('duplicate'))
  full = false
  assert.ok(bag.takePaper('duplicate', '3,4'))
  full = true
  assert.ok(!readPaper('duplicate', bag, 1))
  assert.equal(bag.claimStage, 'posted')
  full = false
  assert.ok(readPaper('duplicate', bag, 1) && bag.fileClaim('tune', 8))
  full = true
  assert.ok(!bag.fileClaim('feed') && !bag.knows('addressed'))
  assert.equal(bag.claimStage, 'tuned')
  full = false
  assert.ok(bag.fileClaim('feed') && acceptFax(bag))
  assert.ok(bag.takePaper('reply'))
  full = true
  assert.ok(!bag.liftSlip(2) && bag.hasPaper('reply') && !bag.noticedRepeat)
  full = false
  assert.ok(bag.liftSlip(2) && !bag.hasPaper('reply'))
})
