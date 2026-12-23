import assert from 'node:assert/strict'
import test from 'node:test'
import { layOut, notes } from '../src/notePlan.js'
import { bounds } from '../src/walk.js'

const at = id => notes.find(note => note.id === id)

test('there are plenty of notes, each with its own words in both languages', () => {
  assert.ok(notes.length >= 12)
  assert.equal(new Set(notes.map(note => note.id)).size, notes.length)
  for (const { id, words: [ru, en], x, y, z, face, paper } of notes) {
    assert.ok(/[а-я]/i.test(ru) && !/[a-z]/i.test(ru), id)
    assert.ok(/[a-z]/i.test(en) && !/[а-я]/i.test(en), id)
    assert.ok(x > bounds.west && x < bounds.east && z > bounds.north && z < bounds.south && y > 5 && y < 60 && Number.isFinite(face), id)
    assert.ok(['squared', 'lined', 'plain', 'card'].includes(paper), id)
  }
})

test('answers hang well away from what they answer', () => {
  for (const [one, two, far] of [['shed-keys', 'shed-found', 800], ['accordion', 'accordion-back', 800], ['garage', 'garage-back', 60], ['chess', 'chess-back', 60], ['bus', 'bus-came', 800]]) {
    const a = at(one), b = at(two)
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > far, `${one} and ${two}`)
  }
  assert.ok(at('singer-back').y - at('singer').y > 2.5, 'one floor up')
})

test('the words fit on their paper and stay readable', () => {
  const measure = (text, size) => text.length * size * .56
  for (const { id, words } of notes) for (const text of words) {
    const { size, lines } = layOut(text, 266, 188, measure)
    assert.ok(size >= 22, `${id}: ${size}`)
    assert.ok(lines.length <= 6 && lines.every(line => measure(line, size) <= 266), id)
    assert.equal(lines.join(' '), text.replaceAll('/', ' '))
  }
  assert.deepEqual(layOut('one/two', 900, 900, measure).lines, ['one', 'two'])
})
