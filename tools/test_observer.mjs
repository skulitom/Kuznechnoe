import assert from 'node:assert/strict'
import test from 'node:test'
import { ownKey, play } from '../src/gameMode.js'
import { scribbles, wallWords, writtenYet } from '../src/notePlan.js'
import { pocket } from '../src/pocket.js'
import { storyClock } from '../src/storyClock.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const witness = scribbles.find(note => note.id === 'witness')
function computer() {
  const rows = new Map()
  const localStorage = { getItem: key => rows.get(key), setItem: (key, value) => rows.set(key, value) }
  return {
    rows,
    open: () => pocket(undefined, () => localStorage, null),
    clock: () => storyClock({ localStorage }),
  }
}

test('only the first inscription read is answered, after dawn and in the language of the reader', () => {
  const file = computer(), bag = file.open(), watch = file.clock()
  bag.readInscription('air', watch)
  assert.equal(bag.firstReading, undefined)
  watch.step(90)
  bag.readInscription('knock', watch)
  const first = { id: 'knock', day: 1, time: '07:48' }
  assert.deepEqual(file.open().firstReading, first)
  watch.set('night')
  bag.readInscription('seat', watch)
  assert.equal(writtenYet(witness, { watch, firstReading: bag.firstReading }), false)
  bag.nextDay()
  watch.dawn()
  const restored = file.open()
  const s = { watch: file.clock(), firstReading: restored.firstReading }
  assert.deepEqual(s.firstReading, first)
  assert.ok(writtenYet(witness, s))
  assert.deepEqual(wallWords(witness, s), [
    'Лестница 07:48./Ты читаешь./Я рядом.', 'Stairs 07:48./You were reading./I was there.',
  ])
  assert.ok(!restored.checkedDate && !restored.noticedRepeat)
})

test('the third morning brings the window line even when the player missed every mark', () => {
  const file = computer(), watch = file.clock()
  watch.dawn()
  assert.equal(writtenYet(witness, { watch }), false)
  watch.dawn()
  assert.ok(writtenYet(witness, { watch }))
  const bag = file.open()
  bag.readInscription('witness', watch)
  const s = { watch, firstReading: bag.firstReading }
  assert.equal(wallWords(witness, s)[1], 'At six/your window/lights up again.')
  watch.dawn()
  assert.match(wallWords(witness, s)[1], /^Ruins 06:00/)
})

test('two readers of one town can each leave their own trace, separate from other stories and Explore', () => {
  const host = computer(), guest = computer(), crew = '123456abcdef'
  play('tuesday', crew)
  const watch = host.clock()
  host.open().readInscription('june', watch)
  watch.step(20)
  guest.open().readInscription('line', watch)
  watch.dawn()
  const reply = file => wallWords(witness, { watch, firstReading: file.open().firstReading })[1]
  assert.match(reply(host), /^Shed 06:00/)
  assert.match(reply(guest), /^Substation 06:24/)
  for (const group of [undefined, '000000000000']) {
    play('tuesday', group)
    assert.equal(host.open().firstReading, undefined)
  }
  play('explore')
  host.open().readInscription('knock', watch)
  assert.equal(host.open().firstReading, undefined)
  play('tuesday', crew)
  assert.match(reply(host), /^Shed 06:00/)
})

test('invalid remembered times, days and sites never reach the wall or block the next reading', () => {
  const file = computer(), watch = file.clock()
  const row = { id: 'knock', day: 1, time: '06:00' }
  for (const change of [{ id: 'air' }, { id: 'constructor' }, { id: ['line'] }, { day: 0 }, { day: 1.5 },
    { day: 1000000 }, { time: '06:00<br>' }, { time: '24:00' }, { time: '07:60' }, { time: '05:59' }]) {
    file.rows.set(ownKey('pocket.v1'), JSON.stringify({ firstReading: { ...row, ...change } }))
    const bag = file.open()
    assert.equal(bag.firstReading, undefined)
    bag.readInscription('knock', watch)
    assert.deepEqual(file.open().firstReading, row)
  }
})

test('a chalk sketch can be changed until dawn, then the copy survives wiping the original', () => {
  const file = computer(), watch = file.clock(), bag = file.open()
  const drawing = [1, 18, 122, -1, 255, 16383]
  assert.ok(!bag.leaveChalk(1, drawing))
  bag.readInscription('seat', watch)
  assert.ok(!bag.leaveChalk(1, drawing))
  watch.dawn()
  assert.ok(bag.leaveChalk(2, drawing))
  assert.ok(!bag.leaveChalk(2, [77]))
  assert.deepEqual(file.open().wallChalk.line, drawing)
  assert.ok(bag.wipeChalk(2))
  assert.equal(file.open().wallChalk, undefined)
  assert.ok(bag.leaveChalk(2, drawing))
  drawing[0] = 23
  assert.equal(bag.wallChalk.line[0], 1)
  assert.ok(Object.isFrozen(bag.wallChalk.line))
  bag.nextDay()
  watch.dawn()
  const restored = file.open()
  assert.ok(restored.wipeChalk(3))
  assert.ok(!restored.wipeChalk(3) && !restored.leaveChalk(3, drawing))
  restored.nextDay()
  const after = file.open()
  assert.deepEqual(after.wallChalk, { day: 2, wiped: 3, line: bag.wallChalk.line })
  assert.ok(!after.noticedRepeat && !after.checkedDate && !after.pencil)
})

test('the original and its copy stay personal to one reader and one save', () => {
  const host = computer(), guest = computer()
  play('tuesday', '123456abcdef')
  for (const [file, line] of [[host, [11]], [guest, [22, 33]]]) {
    const bag = file.open()
    bag.readInscription('count', file.clock())
    assert.ok(bag.leaveChalk(2, line))
  }
  assert.deepEqual(guest.open().wallChalk.line, [22, 33])
  assert.deepEqual(host.open().wallChalk.line, [11])
  play('tuesday')
  assert.equal(host.open().wallChalk, undefined)
  play('explore')
  const explorer = host.open()
  assert.ok(!explorer.wallChalk && !explorer.leaveChalk(2, [7]) && !explorer.wipeChalk(3))
})

test('bad chalk data and failed writes cannot leave a phantom reply or erase a good one', () => {
  const file = computer()
  const firstReading = { id: 'knock', day: 1, time: '06:01' }
  for (const row of [{ day: 1 }, { day: 2.1 }, { day: 1000000 }, { line: [] }, { line: 'M0 0' },
    { line: [0, -1] }, { line: [16384] }, { line: new Array(257).fill(1) }]) {
    file.rows.set(ownKey('pocket.v1'), JSON.stringify({ firstReading, wallChalk: { day: 2, line: [7], ...row } }))
    assert.equal(file.open().wallChalk, undefined)
  }
  const bag = file.open(), set = file.rows.set.bind(file.rows)
  file.rows.set = () => { throw Error('Full') }
  assert.ok(!bag.leaveChalk(2, [8]) && !bag.wallChalk)
  file.rows.set = set
  assert.ok(bag.leaveChalk(2, [8]))
  file.rows.set = () => { throw Error('Full') }
  for (const day of [1, 2, 3, 1000000]) {
    assert.ok(!bag.wipeChalk(day))
    assert.deepEqual(bag.wallChalk, file.open().wallChalk)
  }
})

test('the two fax impressions meet in either order, even if the original is wiped between visits', () => {
  for (const [a, b] of [['count', 'reply'], ['reply', 'count']]) {
    const file = computer(), bag = file.open(), watch = file.clock()
    assert.ok(!bag.traceStrip(3, a))
    bag.readInscription('seat', watch)
    assert.ok(bag.leaveChalk(2, [0, 29, -1, 614]))
    for (const day of [1, 2, 3.5, 1e6]) assert.ok(!bag.traceStrip(day, a))
    assert.ok(!bag.traceStrip(3, 'knock') && !bag.traceStrip(3, 'join'))
    assert.ok(bag.traceStrip(3, a))
    assert.ok(!bag.traceStrip(3, a) && !bag.traceStrip(3, 'join'))
    assert.ok(bag.wipeChalk(3))
    bag.nextDay()
    const later = file.open()
    assert.equal(later.wallChalk.strip, a === 'count' ? 'posted' : 'received')
    assert.ok(later.traceStrip(4, b))
    assert.equal(file.open().wallChalk.strip, 'pair')
    assert.ok(!later.traceStrip(4, b))
    assert.ok(later.traceStrip(4, 'join'))
    const joined = file.open()
    assert.equal(joined.wallChalk.strip, 'joined')
    assert.deepEqual(joined.wallChalk.line, [0, 29, -1, 614])
    assert.ok(!joined.traceStrip(5, 'join') && !joined.traceStrip(5, a))
    assert.ok(!joined.checkedDate && !joined.noticedRepeat && !joined.hasPaper('fax'))
  }
})

test('a failed strip save keeps the drawing and old progress intact', () => {
  const file = computer(), firstReading = { id: 'june', day: 1, time: '11:21' }
  const wallChalk = { day: 2, line: [1, 45], strip: ['joined'] }
  file.rows.set(ownKey('pocket.v1'), JSON.stringify({ firstReading, wallChalk }))
  const bag = file.open()
  assert.equal(bag.wallChalk.strip, undefined)
  assert.ok(bag.traceStrip(3, 'reply'))
  const before = bag.wallChalk
  file.rows.set = () => { throw Error('Full') }
  assert.ok(!bag.traceStrip(3, 'count'))
  assert.equal(bag.wallChalk, before)
  assert.deepEqual(file.open().wallChalk, before)
})

test('six personal radio keys can be changed until dawn and only follow a joined fax', () => {
  const mine = computer(), theirs = computer(), watch = { day: 3, time: '16:21' }
  play('tuesday', '123456abcdef')
  for (const file of [mine, theirs]) {
    const bag = file.open()
    bag.readInscription('knock', { day: 1, time: '06:14' })
    bag.leaveChalk(2, [614])
    bag.traceStrip(3, 'reply')
    bag.traceStrip(3, 'count')
    assert.equal(bag.leaveSignal(watch, 1), false)
    bag.traceStrip(3, 'join')
    for (const keys of [0, -1, 64, .5, '2', {}, NaN]) assert.equal(bag.leaveSignal(watch, keys), false)
    assert.ok(!bag.leaveSignal({ ...watch, time: '05:59' }, 1))
    assert.ok(!bag.leaveSignal({ ...watch, day: 2 }, 1))
    assert.ok(bag.leaveSignal(watch, file === mine ? 63 : 1))
  }
  const bag = mine.open()
  assert.ok(!bag.leaveSignal(watch, 63))
  assert.ok(bag.leaveSignal(watch, 37))
  assert.ok(bag.wipeChalk(3))
  bag.nextDay()
  const fresh = mine.open()
  assert.deepEqual(fresh.wallChalk.signal, { ...watch, keys: 37 })
  assert.ok(!fresh.leaveSignal({ ...watch, day: 4 }, 1))
  assert.equal(theirs.open().wallChalk.signal.keys, 1)
  assert.ok(!fresh.checkedDate && !fresh.noticedRepeat)
  play('tuesday')
  assert.equal(mine.open().wallChalk, undefined)
  play('explore')
  assert.equal(mine.open().leaveSignal(watch, 63), false)
})

test('damaged radio settings and a failed write leave the rest of the correspondence intact', () => {
  const file = computer(), firstReading = { id: 'june', day: 1, time: '11:21' }
  const mark = { day: 2, line: [1], strip: 'joined' }
  const good = { day: 3, time: '06:41', keys: 32 }
  const saved = wallChalk => file.rows.set(ownKey('pocket.v1'), JSON.stringify({ firstReading, wallChalk }))
  saved({ ...mark, strip: 'pair', signal: good })
  assert.equal(file.open().wallChalk.signal, undefined)
  for (const damage of [{ day: 2 }, { day: 1e6 }, { time: '23:60' }, { keys: 0 }, { keys: [1] }, { keys: 64 }]) {
    saved({ ...mark, signal: { ...good, ...damage } })
    assert.deepEqual(file.open().wallChalk, { ...mark, wiped: 0 })
  }
  saved({ ...mark, signal: good })
  const bag = file.open(), before = bag.wallChalk
  file.rows.set = () => { throw Error('Full') }
  assert.equal(bag.leaveSignal(good, 3), false)
  assert.equal(bag.wallChalk, before)
  assert.deepEqual(file.open().wallChalk.signal, good)
})
