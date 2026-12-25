// Which bushes are bird cherries, the white blossom of late May.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { birdCherries, blossomGLSL, isCherry, thicket } from '../src/birdCherry.js'
import { house, land, roads } from './land.mjs'

test('one wild bush in ten is a bird cherry, and nothing that was planted by hand', () => {
  const rows = [], row = (x, z, h = 2, kind = 5, tone = .5, turn = .3) => rows.push(x, 0, z, h, kind, .4, tone, turn)
  for (let i = 0; i < 60; i++) for (let j = 0; j < 60; j++) row(3.1 * i, 3.3 * j)
  const wild = rows.length
  // The boughs of one bush, a hedge, a low one, a tall one, red barberry and a spray on a branch.
  for (let i = 0; i < 400; i++) row(-500 + 7 * i + .3 * (i % 2), -900), row(-500 + 7 * i, -900.4)
  for (let i = 0; i < 400; i++) row(4 * i, 900, 1), row(4 * i, 950, 5), row(4 * i, 1000, 2, 5, 1.8), row(4 * i, 1050, 2, 5, .5, -1), row(4 * i, 1100, 2, 8)
  for (let i = 0; i < 400; i++) row(4 * i, 2000)
  const before = rows.slice(), count = birdCherries(rows, (x, z) => z < 1500, () => 7)
  let changed = 0
  for (let i = 0; i < before.length; i += 8) {
    const now = isCherry(rows[i + 4])
    if (now) {
      changed++
      assert.ok(i < wild, `row ${i / 8}`)
    }
    assert.deepEqual([...rows.slice(i, i + 4), Math.floor(rows[i + 4]), ...rows.slice(i + 5, i + 8)], before.slice(i, i + 8))
  }
  assert.ok(changed > .07 * wild / 8 && changed < .13 * wild / 8, `${changed} of ${wild / 8}`)
  const last = rows.slice(before.length)
  assert.ok(count === changed + thicket.length && last.length === 8 * thicket.length)
  thicket.forEach(([x, z, h], n) => assert.deepEqual(last.slice(8 * n, 8 * n + 5), [x, 6.9, z, h, 5.3]))
})

test('the photographed thicket stands in the wood, off the path and away from houses', () => {
  for (const [x, z, h] of thicket) assert.ok(land(x, z) === 1 && house(x, z) > 25 && !roads.blocked(x, z, null, .3 + .74 * h), `${x} ${z}`)
})

test('the blossom shows near by and from afar, and in spring only', () => {
  const near = readFileSync(new URL('../src/treeDetail.js', import.meta.url), 'utf8'), far = readFileSync(new URL('../src/landscape.js', import.meta.url), 'utf8')
  assert.ok(near.includes('inBlossom(kind,season)') && far.includes('inBlossom(species.x,season)'))
  assert.ok(readFileSync(new URL('../src/treeViews.js', import.meta.url), 'utf8').includes('mod(floor(species.x+.01),2.)'), 'a marked bush keeps its picture')
  // The condition of the shader, worked out here for the four seasons and for a bush without the mark.
  const says = new Function('kind', 'season', 'abs', 'fract', 'return ' + blossomGLSL.match(/return (.+);\}/)[1])
  const inBlossom = (kind, x, y, z) => says(kind, { x, y, z }, Math.abs, v => v - Math.floor(v))
  assert.ok(isCherry(5.3) && !isCherry(5))
  assert.deepEqual([inBlossom(9.3, 1, 0, 0), inBlossom(9.3, 0, 0, 0), inBlossom(9.3, 0, 1, 0), inBlossom(9.3, 0, 0, 1), inBlossom(9, 1, 0, 0)], [true, false, false, false, false])
})
