import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { drawnKind, drawnKinds, isLeafy, standAt, treeHeight, treeKind, treeKinds } from '../src/treeKinds.js'
import { surveyWoods } from '../src/mushroomPlan.js'

const raw = readFileSync(new URL('../public/geo/trees.bin', import.meta.url))
const rows = new Uint16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
const known = new Set(Object.values(treeKinds)), woods = surveyWoods(rows)

test('every surveyed tree has a kind that can be drawn', () => {
  const count = {}
  for (let i = 2; i < rows.length; i += 3) {
    const kind = treeKind(rows[i])
    if (!known.has(kind)) assert.fail(`kind ${kind} in row ${(i - 2) / 3}`)
    if (treeHeight(rows[i])) count[kind] = (count[kind] ?? 0) + 1
  }
  const all = Object.values(count).reduce((a, b) => a + b), share = name => count[treeKinds[name]] / all
  // The vegetation survey of the botanists counts twice as much pine wood as spruce wood.
  assert.ok(share('pine') > 1.5 * share('spruce') && share('pine') < 2.5 * share('spruce'), `${share('pine')} ${share('spruce')}`)
  assert.ok(share('birch') > 2 * share('alder') && share('birch') > 2 * share('aspen') && share('rowan') < .06, JSON.stringify(count))
})

test('pines, spruces and birches lead where satellite views show them', () => {
  const part = (x, z, r, kind) => {
    const stand = standAt(woods, x, z, r)
    assert.ok(stand.trees > 20, `${stand.trees} trees at ${x} ${z}`)
    return stand[kind] / stand.trees
  }
  // Granite hills west of the lake road, the hollow west of the town, old fields below the church.
  for (const [x, z, kind] of [[-970, -430, 'pine'], [710, 1690, 'pine'], [-1150, 430, 'spruce'], [1310, -1130, 'spruce'], [830, 550, 'birch'], [1230, 1090, 'birch']]) {
    assert.ok(part(x, z, 60, kind) > .5, `${kind} at ${x} ${z}: ${part(x, z, 60, kind)}`)
  }
  assert.ok(part(-1150, 430, 60, 'leafy') < .15)
})

test('the survey decides how a tree is drawn, and a photograph overrules it', () => {
  const { pine, spruce, birch, alder, aspen, rowan } = treeKinds, dice = [0, 1, 2, 3]
  assert.deepEqual(dice.map(d => drawnKind(pine, false, d)), [0, 0, 0, 0])
  assert.deepEqual(new Set(dice.map(d => drawnKind(spruce, false, d))), new Set([1, 2, 3]))
  assert.deepEqual(new Set(dice.map(d => drawnKind(birch, true, d))), new Set([4, 5]))
  for (const [kind, drawn] of [[alder, drawnKinds.alder], [aspen, drawnKinds.aspen], [rowan, drawnKinds.rowan]])
    for (const d of dice) assert.equal(drawnKind(kind, true, d), drawn)
  // Leaves where the survey has a conifer, and the other way round.
  for (const kind of known) for (const d of dice) {
    assert.ok(drawnKind(kind, true, d) >= 4 && drawnKind(kind, true, d) < 7.5)
    assert.ok(drawnKind(kind, false, d) < 3.5)
  }
  assert.deepEqual([spruce, birch, pine, alder, aspen, rowan].map(isLeafy), [0, 1, 0, 1, 1, 1])
})

test('what grows under the trees can ask which trees they are', () => {
  const list = [[0, 0, 100 + 256 * treeKinds.pine], [30, 0, 120 + 256 * treeKinds.spruce], [0, 40, 90 + 256 * treeKinds.aspen], [400, 0, 90 + 256 * treeKinds.birch], [10, 10, 30 + 256 * treeKinds.birch]]
  const few = surveyWoods(new Uint16Array(list.flatMap(([x, z, tree]) => [28000 + x, 28000 + z, tree])))
  const stand = standAt(few, 0, 0, 10)
  assert.equal(stand.trees, 3)
  assert.deepEqual([stand.pine, stand.spruce, stand.aspen, stand.birch, stand.leafy], [1, 1, 1, 0, 1])
  assert.ok(Math.abs(stand.tall - 31) < 1e-4 && stand.near < .001)
})
