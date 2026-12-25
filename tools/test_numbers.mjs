import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { Float32BufferAttribute } from 'three'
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

test('whoever spreads a growing list or makes an array or an attribute of it gets its numbers', () => {
  const list = new Numbers(), plain = Array.from({ length: 900 }, (_, i) => i / 4)
  list.push(...plain)
  for (const numbers of [[...list], Array.from(list), new Float32BufferAttribute(list, 3).array]) assert.deepEqual([...numbers], plain)
})

// It is still no array. list[i] would quietly give nothing, and a shape that gets its corners and
// its index straight from a batch cannot be drawn. Other files may have arrays of these names.
test('whoever lays faces into a batch reads its lists only by what is used', () => {
  const wrong = /(?<!\.\.)\.(vertices|colours|uv|index)(\[|\.(at|slice|splice|map|forEach|pop|concat)\()|(Attribute|concat)\([\w.]+\.(vertices|colours)\b(?!\.used)/
  for (const line of ['apron.uv[i * 2] * 3', 'batch.vertices[i + 1] += rise', 'plaster.colours.splice(i, 3)', 'Float32BufferAttribute(section.vertices, 3)']) assert.match(line, wrong)
  for (const name of readdirSync(new URL('../src/', import.meta.url))) if (name.endsWith('.js')) {
    const code = readFileSync(new URL('../src/' + name, import.meta.url), 'utf8')
    if (/\.face\(|\bbatch\b/i.test(code)) assert.equal(code.match(wrong)?.[0], undefined, name)
  }
})
