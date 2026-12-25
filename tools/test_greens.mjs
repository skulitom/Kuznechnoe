// The meadows of the real map: what satellites see of the grass, where the documented plants stand,
// and that low plants keep to thin swards.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blooming, dampness, fieldPlan, flowers, plotOf, side, stands, thinness } from '../src/fieldPlan.js'
import { greenness } from '../src/greenness.js'
import { grownTo, kinds, seasonal, standing, stillUp } from '../src/wildPlants.js'
import { house, land, roads, seen, terrain, trees, water } from './land.mjs'

const plan = fieldPlan({
  kind: land, house, taken: () => false, woods: trees, soil: terrain, seen, grit: (x, z) => roads.blocked(x, z, null, 2.5),
  clear: (x, z, r) => !roads.blocked(x, z, null, r + .35) && !water(x, z),
})
// What stands within `r` metres of a place: rows of five numbers, the last one the kind.
function around(list, x, z, r) {
  const found = [], [a, b] = plotOf(x - r, z - r), [c, d] = plotOf(x + r, z + r)
  for (let i = a; i <= c; i++) for (let j = b; j <= d; j++) {
    const rows = plan.plot(i, j)[list]
    for (let k = 0; k < rows.length; k += 5) if (Math.hypot(rows[k] - x, rows[k + 2] - z) < r) found.push(rows.subarray(k, k + 5))
  }
  return found
}

test('the map of greenness lies on the land as the satellite sees it', () => {
  const bytes = new Uint8Array(392 * 392 + 196 * 196)
  bytes[0] = 15
  bytes[392 * 392] = 8
  const small = greenness(bytes)
  assert.ok(Math.abs(small.green(-1955, -1955) - .9) < 1e-9 && Math.abs(small.moist(-1950, -1950) - .2) < 1e-9)
  assert.ok(Math.abs(small.green(-1950, -1955) - .6) < 1e-9 && small.green(5000, 5000) === .3 && small.moist(-9000, 40) >= 0)
  // The hay meadows are closed. The swards on the photographs of small dry plants are not.
  for (const [x, z] of [[-560, 860], [-643, 344], [-800, 900], [600, 1830]]) assert.ok(thinness(seen.green(x, z)) < .2, `${x} ${z}: ${seen.green(x, z)}`)
  for (const [x, z] of [[191, 481], [213, 540], [205, 1140], [257, 220], [247, 557], [188, 500]]) assert.ok(thinness(seen.green(x, z)) > .6, `${x} ${z}: ${seen.green(x, z)}`)
  // Wet hollows are damp and dry knolls are not.
  assert.ok(dampness(10, -2, .33, 8) > .9 && dampness(30, 1, .1, 0) === 0 && dampness(20, 0, .25, 3) > dampness(20, 0, .25, 0))
})

test('every stand that somebody photographed is there', () => {
  for (const [name, x, z, r, count] of stands) {
    const here = around('blooms', x, z, r + .01).filter(row => flowers[row[4]] === name).length
    assert.ok(here >= .7 * count, `${here} of ${count} ${name} at ${x} ${z}`)
  }
  for (const [x, z] of [[205, 1140], [213, 532]]) assert.ok(around('herbs', x, z, 4).filter(row => kinds[row[4]] === 'hawkmat').length > 80, `carpet at ${x} ${z}`)
})

test('nothing of a meadow grows on a road, round the documented stands neither', () => {
  const plots = new Set(stands.map(([, x, z]) => plotOf(x, z).join()))
  for (let i = -112; i < 112; i += 9) for (let j = -112; j < 112; j += 7) plots.add(`${i},${j}`)
  let looked = 0
  for (const at of plots) {
    const { blooms, herbs } = plan.plot(...at.split(',').map(Number))
    for (const rows of [blooms, herbs]) for (let k = 0; k < rows.length; k += 5) {
      looked++
      assert.ok(!roads.blocked(rows[k], rows[k + 2], null, .3), `${rows[k]} ${rows[k + 2]}`)
    }
  }
  assert.ok(looked > 1e4, looked)
})

test('dry stalks of yarrow, knapweed and tansy look out of the snow, and no other flower does', () => {
  assert.deepEqual(flowers.filter(name => blooming[name][3] > 0).sort(), ['knapweed', 'tansy', 'yarrow'])
})

test('low plants keep to thin swards, tall grass to rich ground, and nobody finds a stray lupin', () => {
  const low = ['hawkweed', 'eyebright', 'goldclover', 'trefoil', 'pink'].map(name => flowers.indexOf(name)), lupin = flowers.indexOf('lupin'), mat = kinds.indexOf('hawkmat'), mugwort = kinds.indexOf('mugwort')
  let rich = 0, poor = 0, richTall = 0, poorTall = 0, richPlots = 0, poorPlots = 0
  for (let i = -112; i < 112; i += 9) for (let j = -112; j < 112; j += 7) {
    const x = (i + .5) * side, z = (j + .5) * side, corners = [[0, 0], [-8, -8], [8, -8], [-8, 8], [8, 8]].map(([a, b]) => seen.green(x + a, z + b))
    const { tufts, blooms, herbs } = plan.plot(i, j)
    if (tufts.length < 5 * 400) continue
    let small = 0, tall = 0
    for (let k = 0; k < blooms.length; k += 5) {
      small += low.includes(blooms[k + 4])
      assert.ok(blooms[k + 4] !== lupin || Math.hypot(blooms[k] - 392, blooms[k + 2] - 1436) < 1)
    }
    for (let k = 3; k < tufts.length; k += 5) tall += tufts[k] / (tufts.length / 5)
    if (Math.min(...corners) > .84) {
      rich += small
      richTall += tall
      richPlots++
      for (let k = 4; k < herbs.length; k += 5) assert.ok(herbs[k] !== mat && (herbs[k] !== mugwort || roads.blocked(herbs[k - 4], herbs[k - 2], null, 6)), `${kinds[herbs[k]]} in the hay at ${x} ${z}`)
    } else if (Math.max(...corners) < .7) {
      poor += small
      poorTall += tall
      poorPlots++
    }
  }
  assert.ok(richPlots > 10 && poorPlots > 10, `${richPlots} ${poorPlots}`)
  assert.ok(poor / poorPlots > 20 * rich / richPlots + 5, `${poor / poorPlots} ${rich / richPlots}`)
  assert.ok(richTall / richPlots > 1.15 * poorTall / poorPlots, `${richTall / richPlots} ${poorTall / poorPlots}`)
})

test('low plants grow up in spring and wither in autumn, and all stand full grown in summer', () => {
  for (const [name, row] of Object.entries(seasonal)) {
    assert.ok(kinds.includes(name), name)
    assert.ok(row.length === 4 && row.every((v, i) => (i % 2 ? v >= 0 : v > 0) && v <= 1), name)
  }
  for (const name of kinds) assert.ok(grownTo(name, 1) === 1 && grownTo(name, 3) === 1 && stillUp(name, 1) === 1)
  // Snow lies on nearly all of them. Small trees and some dry stalks look out of it.
  assert.deepEqual(kinds.filter(name => stillUp(name, 3)), ['mugwort', 'brush', 'pine', 'heath', 'fir', 'reed', 'rowan', 'juniper', 'meadowsweet'])
  for (const [name, share] of Object.entries(standing)) assert.ok(stillUp(name, 3) === share && share <= .5)
  // Bracken unrolls late in May. Wood small-reed and mugwort are half as high as in July or less.
  assert.ok(grownTo('bracken', 0) <= .5 && stillUp('bracken', 0) < 1 && grownTo('mugwort', 0) < .5 && grownTo('reed', 0) <= .5)
  assert.ok(stillUp('cowwheat', 2) < .3 && stillUp('oakfern', 2) < .5 && stillUp('juniper', 2) === 1)
  // Water lobelia sends up its stems after spring.
  assert.ok(stillUp('lobelia', 0) === 0 && stillUp('bogbean', 0) === 1 && stillUp('bogbean', 2) === .5)
})
