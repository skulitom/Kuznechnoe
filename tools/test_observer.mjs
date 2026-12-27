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
