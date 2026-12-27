import assert from 'node:assert/strict'
import test from 'node:test'
import { ownKey, play } from '../src/gameMode.js'
import { fullLoop, loopBits } from '../src/loopIds.js'
import { pocket } from '../src/pocket.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function storage(data = {}) {
  const records = new Map([[ownKey('pocket.v1'), JSON.stringify(data)]])
  return { getItem: key => records.get(key), setItem: (key, value) => records.set(key, value) }
}

test('a first impression can be made anywhere and survives dawn with the other notes intact', () => {
  for (const [id, bit] of Object.entries(loopBits)) {
    const db = storage({ neural: true, archive: ['brass'], learned: ['compass'] })
    const read = () => pocket(undefined, () => db, null)
    const bag = read()
    assert.equal(bag.loopMask, 0)
    assert.ok(bag.traceLoop(id))
    assert.equal(read().loopMask, loopBits.echo | bit)
    const revision = bag.revision
    assert.equal(bag.traceLoop(id), false)
    assert.equal(bag.traceLoop('echo'), false)
    assert.equal(bag.revision, revision)
    bag.nextDay()
    const morning = read()
    assert.equal(morning.loopMask, loopBits.echo | bit)
    assert.ok(morning.knows('compass') && morning.archive.includes('brass'))
    for (const next of Object.keys(loopBits)) {
      if (next !== 'echo' && next !== id) assert.ok(morning.traceLoop(next))
    }
    assert.equal(read().loopMask, fullLoop)
  }
})

test('a failed write leaves no partial impression in memory, storage or the tab backup', () => {
  const db = storage(), tab = storage()
  const bag = pocket(undefined, () => db, tab)
  for (const id of ['fold', 'station']) {
    const before = bag.loopMask
    const write = db.setItem
    db.setItem = () => { throw Error('quota') }
    assert.equal(bag.traceLoop(id), false)
    assert.equal(bag.loopMask, before)
    for (const source of [db, tab]) assert.equal(pocket(undefined, () => source, null).loopMask, before)
    db.setItem = write
    assert.ok(bag.traceLoop(id))
  }
})

test('invalid saves and unrecognised IDs cannot award impressions', () => {
  for (const loopMask of [null, true, -1, '1', 1.5, 2, 14, 17, 2 ** 32 + 1]) {
    const db = storage({ loopMask })
    const bag = pocket(undefined, () => db, null)
    assert.equal(bag.loopMask, 0)
    const revision = bag.revision
    for (const id of ['unknown', 'constructor', '__proto__', null, 1, ['echo']])
      assert.equal(bag.traceLoop(id), false)
    assert.equal(bag.revision, revision)
  }
})

test('solo, crew and Explore saves keep impressions separate', () => {
  const db = storage()
  const read = () => pocket(undefined, () => db, null)
  assert.ok(read().traceLoop('echo'))
  play('tuesday', 'abcdef123456')
  assert.equal(read().loopMask, 0)
  assert.ok(read().traceLoop('scales'))
  const crewMask = read().loopMask
  play('explore')
  db.setItem(ownKey('pocket.v1'), JSON.stringify({ loopMask: fullLoop }))
  const visitor = read()
  assert.equal(visitor.loopMask, 0)
  assert.equal(visitor.traceLoop('station'), false)
  play('tuesday')
  assert.equal(read().loopMask, loopBits.echo)
  play('tuesday', 'abcdef123456')
  assert.equal(read().loopMask, crewMask)
})
