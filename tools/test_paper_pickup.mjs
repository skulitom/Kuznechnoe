import assert from 'node:assert/strict'
import test from 'node:test'
import { claimLabel } from '../src/claimDesk.js'
import { faxArt } from '../src/faxArt.js'
import { fieldNotes } from '../src/fieldNotes.js'
import { foodIds } from '../src/foodPlan.js'
import { ownKey, play } from '../src/gameMode.js'
import { inspectedId } from '../src/inspectModel.js'
import { inventoryGrid } from '../src/inventoryGrid.js'
import { pockets } from '../src/items.js'
import { english, toggleLanguage } from '../src/language.js'
import { fits, kinds, space } from '../src/lostPlan.js'
import { heldItem, pocket } from '../src/pocket.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const addressed = { claim: { stage: 'return', mark: 'moon' }, learned: ['addressed'] }

function file(initial = {}) {
  const records = new Map([[ownKey('pocket.v1'), JSON.stringify(initial)]])
  let ok = true
  const db = { getItem: key => records.get(key), setItem(key, value) {
    if (!ok) throw Error('full')
    records.set(key, value)
  } }
  return { load: () => pocket(undefined, () => db, null), allow(write) { ok = write } }
}

test('a loose fax is a personal item with a grip and a key, never a read on pickup', () => {
  const { load } = file(addressed)
  const bag = load(), s = { mode: 'walk' }
  const used = kinds(s, bag).length
  assert.ok(fits(s, bag, 'fax'))
  assert.equal(bag.readFax(1), false)
  assert.ok(bag.takePaper('fax'))
  assert.equal(bag.takePaper('fax'), false)
  assert.equal(bag.claimStage, 'pending')
  assert.equal(bag.checkedDate, 0)
  assert.deepEqual(fieldNotes({}, bag, 'bin').map(row => row.id), ['addressed'])
  s.paper = 'fax'
  const tile = pockets(s, bag).find(cell => cell.id === 'fax')
  assert.ok(tile.held && tile.key)
  assert.equal(heldItem(s), 'fax')
  assert.equal(inspectedId(s), 'fax')
  assert.equal(kinds(s, bag).length, used)
  const later = load()
  assert.ok(later.hasPaper('fax'))
  assert.equal(later.slotFor('fax'), tile.key)
  assert.ok(later.readFax(1))
  assert.equal(later.claimStage, 'pending')
  assert.equal(later.checkedDate, 1)
  assert.equal(fieldNotes({}, later, 'bin').filter(n => n.id === 'slip').length, 1)
  const revision = later.revision
  assert.ok(later.readFax(1))
  assert.equal(later.revision, revision)
  later.nextDay()
  const morning = load()
  assert.ok(morning.hasPaper('fax') && morning.knows('slip'))
  assert.ok(morning.readFax(2) && !morning.noticedRepeat)
  assert.ok(!morning.takePaper('fax') && morning.observeDate(2))
  assert.ok(load().noticedRepeat)
})

test('the stowed fax stays accessible when every pocket and quick key is full', () => {
  const food = Object.fromEntries(foodIds.slice(0, 20).map(id => [id, 1]))
  const { load } = file({ ...addressed, food })
  const bag = load(), s = { mode: 'walk' }
  const grid = bag => inventoryGrid(pockets(s, bag), space(bag), bag).map(i => i?.id)
  assert.equal(kinds(s, bag).length, space(bag))
  assert.ok(!fits(s, bag, foodIds[20]))
  const keys = grid(bag).slice(0, 10)
  assert.ok(fits(s, bag, 'fax') && bag.takePaper('fax'))
  const cells = grid(load())
  assert.deepEqual(cells.slice(0, 10), keys)
  assert.ok(cells.includes('fax') && Object.keys(food).every(id => cells.includes(id)))
})

test('reading a legacy unsigned fax after visiting a lid preserves the drawing and the later stage', () => {
  const { load } = file({ papers: ['fax'] })
  const bag = load()
  assert.ok(bag.fileClaim('pine', '1,2', [555, 56]))
  assert.ok(bag.fileClaim('copy', '7,7'))
  assert.ok(bag.readFax(1))
  const after = load()
  assert.equal(after.claimStage, 'copy')
  assert.ok(after.knows('slip'))
  assert.equal(after.claim.mark, 'pine')
  assert.deepEqual(after.pencil, [555, 56])
})

test('storage failure leaves the sheet in its last place and the date unearned', () => {
  const { load, allow } = file(addressed)
  const bag = load()
  allow(false)
  assert.equal(bag.takePaper('fax'), false)
  assert.ok(!bag.hasPaper('fax') && !load().hasPaper('fax'))
  allow(true)
  assert.ok(bag.takePaper('fax'))
  allow(false)
  assert.equal(bag.readFax(1), false)
  for (const check of [bag, load()]) {
    assert.equal(check.claimStage, 'pending')
    assert.equal(check.checkedDate, 0)
    assert.ok(check.hasPaper('fax') && !check.knows('slip'))
  }
  allow(true)
  assert.ok(bag.readFax(1))
})

test('a loose sheet is private to one story slot and never crosses to Explore', () => {
  const { load } = file({ papers: ['fax', 'fax', 'fake'] })
  assert.deepEqual(load().state().papers, ['fax'])
  play('tuesday', 'abcdef123456')
  assert.ok(!load().hasPaper('fax'))
  assert.ok(!load().takePaper('fake'))
  play('explore')
  const bag = file({ papers: ['fax'] }).load()
  assert.ok(!bag.hasPaper('fax') && !bag.takePaper('fax') && !bag.readFax(1))
  assert.ok(!pockets({}, bag).some(cell => cell.id === 'fax'))
})

test('the sheet puts the evidence in the two stamps, in both languages', t => {
  const initial = english
  t.after(() => { if (english !== initial) toggleLanguage() })
  for (const en of [false, true]) {
    if (english !== en) toggleLanguage()
    assert.equal(claimLabel('slip', '', 'fax'), en ? 'Take fax' : 'Взять факс')
    const art = faxArt()
    for (const word of ['05:59', '06:01', '7–20', ...(en ? ['Received', 'Posted', 'COLLECTION'] : ['Принято', 'Отправлено', 'ВЫВОЗ'])])
      assert.equal(art.split(word).length, 2, word)
    assert.doesNotMatch(art, /<p>|objective|раньше|before it was/i)
  }
})
