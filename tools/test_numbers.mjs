import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { Numbers } from '../src/numbers.js'

test('a growing list keeps all its numbers in order, however they come and whenever it is read', () => {
  for (const Kind of [Float32Array, Float64Array, Uint32Array]) {
    const list = new Numbers(Kind), plain = []
    assert.equal(list.used.length, 0)
    for (let i = 0; i < 9000; i++) {
      // A few come in one by one, some in a crowd larger than a whole piece.
      const some = Array.from({ length: i === 4000 ? 60000 : 1 + (i * 7919) % 41 }, (_, k) => i * 50 + k / 3)
      if (i % 2) list.push(...some)
      else {
        const from = list.room(some.length)
        list.array.set(some, from)
      }
      plain.push(...some)
      // What is changed halfway stays changed, and the list goes on from there.
      if (i % 1300 === 7) list.used[i] = plain[i] = 5.3
      assert.equal(list.length, plain.length)
    }
    const { used } = list, wanted = new Kind(plain)
    assert.ok(used instanceof Kind && used.length === wanted.length)
    assert.equal(used.findIndex((v, i) => v !== wanted[i]), -1)
    assert.equal(list.used, used)
  }
})

// Such a list is no array, and list[i] would quietly give nothing. Other files may have arrays of these names.
test('whoever lays faces into a batch reads its lists only by what is used', () => {
  for (const name of readdirSync(new URL('../src/', import.meta.url))) if (name.endsWith('.js')) {
    const code = readFileSync(new URL('../src/' + name, import.meta.url), 'utf8')
    if (!/\.face\(|\bBatch\b/.test(code)) continue
    assert.ok(!/\.(vertices|colours|index)(\[|\.(at|slice|splice|map|forEach|pop|concat)\()/.test(code), name)
  }
})
