// No tree grows out of another one, and its bark has one colour.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { elbowRoom, gap, isRooted, rootedApart, trunkOf } from '../src/elbowRoom.js'
import { wholeTree } from '../src/treePlacement.js'
import { roadsidePine } from '../src/novostroyekWing.js'

const run = turns => { for (;;) { const { done, value } = turns.next(); if (done) return value } }
const open = { refused: () => false, foothold: (x, z) => [x, z] }

test('two trunks keep a gap between their barks, also across cells and at the edge of the land', () => {
  const room = elbowRoom()
  for (const [x, z] of [[0, 0], [3.99, 8], [-2795, 2799], [2900, -2900]]) {
    assert.ok(room.take(x, z, .2))
    for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [.7071, .7071]]) {
      assert.ok(!room.free(x + u * (.39 + gap), z + v * (.39 + gap), .2), `${x} ${z} ${u} ${v}`)
      assert.ok(room.free(x + u * (.41 + gap), z + v * (.41 + gap), .2), `${x} ${z} ${u} ${v}`)
    }
  }
  assert.ok(!room.take(.1, 0, .05) && room.free(20, 20, .3))
})

test('the taller of two trees stays, a modelled trunk before either, and foliage takes no room', () => {
  const trees = [
    [0, 0, 6, 1], [.3, 0, 14, 0], // one beside a taller one
    [10, 0, 12, 2], // on a modelled trunk
    [20, 0, 9, 1, 0, [[20, 5, 0, 2]]], [20, 0, 2, 9, 4], [20, 0, 9, 1], // foliage around a tree
    [30, 0, 9, 1], [30.2, 0, 9, 1], // as tall as each other: the first
    [40, 0, 9, 1],
  ]
  const { spots, room } = run(rootedApart(trees, [10.1, 8, 0, .15], { ...open, refused: x => x === 40 }))
  assert.deepEqual(trees.map((_, n) => !!spots[n]), [false, true, false, true, true, true, true, false, false])
  assert.ok(!room.free(.3, 0, .1) && !room.free(10, 0, .1) && room.free(0, 40, .1) && room.free(40, 0, .1))
})

test('roots follow the hold that they find, and a tree that is refused leaves its place to others', () => {
  const trees = [[0, 0, 12, 0], [.1, 0, 5, 0], [1, 1, 8, 0]]
  const { spots } = run(rootedApart(trees, [], { refused: (x, z, h) => h === 12, foothold: (x, z) => [x + 5, z] }))
  assert.deepEqual([...spots], [undefined, [5.1, 0], [6, 1]])
})

test('a wood that was scattered at random keeps nearly all its trees, and none touches another', () => {
  let seed = 7
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const trees = Array.from({ length: 4000 }, () => [200 * rand(), 200 * rand(), 4 + 14 * rand(), Math.floor(4 * rand())])
  const { spots } = run(rootedApart(trees, [], open)), left = trees.filter((_, n) => spots[n])
  assert.ok(left.length > 3500 && left.length < 4000, `${left.length}`)
  for (const [i, [x, z, h]] of left.entries()) for (let j = 0; j < i; j++) {
    const [u, v, k] = left[j]
    assert.ok(Math.hypot(u - x, v - z) >= trunkOf(h) + trunkOf(k) + gap - 1e-9)
  }
  assert.deepEqual(run(rootedApart(trees, [], open)).spots, spots, 'the same on every device')
})

test('a street tree is planned by its crown and comes whole, rooted in the ground', () => {
  assert.deepEqual(wholeTree(1, 2, 9, 3, .75), [1, 2, 9.75, 3])
  assert.deepEqual(wholeTree(1, 2, 13, -2, 4), [1, 2, 17, -4], 'high needles are those of a pine')
  assert.deepEqual(wholeTree(1, 2, 5, -2, .25), [1, 2, 5.25, -2], 'a low spruce stays one')
  const plants = { trees: [] }
  roadsidePine(plants, 3, 4, 15)
  assert.deepEqual(plants.trees.filter(([, , , k, lift, crowns]) => isRooted(k, lift, crowns)), [[3, 4, 15, -4]])
})

// The kind of a tree is a whole number or a fraction. Blended between the corners of a triangle 6 comes
// out as 5.9999, and the bark then changes its colour from point to point.
test('the kind of a tree reaches the bark as it is', () => {
  const lines = readFileSync(new URL('../src/treeDetail.js', import.meta.url), 'utf8').split('\n').filter(line => /^\s*(flat )?varying /.test(line) && /\bkind\b/.test(line))
  assert.equal(lines.length, 2)
  for (const line of lines) assert.match(line, /^\s*flat varying /)
})
