import assert from 'node:assert/strict'
import test from 'node:test'
import { discoveryList, fieldNotes, savedDiscoveries } from '../src/fieldNotes.js'
import { play } from '../src/gameMode.js'
import { readPaper } from '../src/paperReading.js'
import { pocket } from '../src/pocket.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const pair = ['duplicate', 'tracing-call']
const ready = { claim: { stage: 'return', mark: 'pine' }, papers: pair, paperSeen: { duplicate: 1, 'tracing-call': 1 } }
function file(seed) {
  let data = JSON.stringify(seed)
  const db = { getItem: () => data, setItem: (_, text) => { data = text } }
  return { db, load: () => pocket(undefined, () => db, null) }
}

test('the drawing needs two inspected fronts and a registered printer, in either order', () => {
  for (const first of pair) {
    const bag = file({ claim: { stage: 'posted', source: '1,2', mark: 'pine' } }).load()
    assert.ok(bag.takePaper('duplicate', '3,4') && bag.takePaper('tracing-call'))
    assert.ok(readPaper(first, bag, 1))
    const other = pair.find(id => id !== first)
    if (first === 'duplicate') assert.ok(bag.fileClaim('tune', 5))
    else assert.ok(readPaper(other, bag, 1))
    assert.ok(!bag.canMatchDoors && !bag.learn('door-sketch', true))
    if (first === 'duplicate') assert.ok(readPaper(other, bag, 1))
    else assert.ok(bag.fileClaim('tune', 5))
    assert.ok(!bag.canMatchDoors && !bag.learn('door-sketch', true))
    assert.ok(bag.fileClaim('feed'))
    assert.equal(bag.claimStage, 'pending')
    assert.ok(bag.canMatchDoors && !bag.knows('door-sketch'))
    assert.deepEqual(fieldNotes({}, bag, 'light'), [])
    assert.ok(bag.learn('door-sketch', true))
    assert.deepEqual(fieldNotes({}, bag, 'light').map(n => n.id), ['door-sketch'])
    assert.deepEqual(discoveryList({}, bag), [])
    assert.ok(!bag.paperSeen('duplicate', true) && !bag.noticedRepeat)
  }
})

test('matching is retryable and gives the flashlight its own note, separate from crossing', () => {
  const { db, load } = file({ ...ready, neural: true })
  const bag = load(), write = db.setItem
  db.setItem = () => { throw Error('quota') }
  assert.ok(!bag.learn('door-sketch', true))
  assert.ok(!bag.knows('door-sketch') && !load().knows('door-sketch'))
  db.setItem = write
  assert.ok(bag.learn('door-sketch', true))
  const revision = bag.revision
  assert.ok(!bag.learn('door-sketch', true))
  assert.equal(bag.revision, revision)
  bag.syncNotes(discoveryList({}, bag).flatMap(page => page.notes.map(n => n.id)))
  bag.nextDay()
  const later = load()
  assert.ok(later.knows('door-sketch') && later.canMatchDoors)
  assert.ok(!later.knows('carbon-door'))
  assert.deepEqual(savedDiscoveries(later.archive).find(page => page.id === 'light').notes,
    fieldNotes({}, later, 'light'))
})

test('no comparison in Explore, with missing sheets, a bad symbol or a back alone', () => {
  for (const patch of [{ papers: ['duplicate'] }, { papers: ['tracing-call'] },
    { claim: { stage: 'sent', mark: 'other' } }, { paperSeen: { ...ready.paperSeen, duplicate: 2 } }]) {
    const bag = file({ ...ready, ...patch }).load()
    assert.ok(!bag.canMatchDoors && !bag.learn('door-sketch', true))
  }
  play('explore')
  const bag = file({ ...ready, learned: ['door-sketch'] }).load()
  assert.ok(!bag.canMatchDoors && !bag.knows('door-sketch') && !bag.learn('door-sketch', true))
})
