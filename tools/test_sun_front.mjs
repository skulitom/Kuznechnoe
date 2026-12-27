import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { sunShop } from '../src/sunShop.js'
import { courtFloor, curb, posts, rearStoop, shopPoint, shopRails } from '../src/shopPlan.js'
import { roofField } from '../src/roofWalk.js'
import { footing } from '../src/footing.js'
import { readTown } from './townData.mjs'

const boxes = [], rods = []
class Batch {
  face() {}
  finish() { return { material: new T.MeshLambertMaterial() } }
}
const local = (x, y, z) => new T.Vector3(x, y, z)
const wall = new Batch(), roof = roofField(), panes = [], glazing = []
sunShop({
  frame: () => ({ local, box: (...args) => boxes.push(args) }), rod: (a, b) => rods.push([a, b]), H: () => 27.5,
  brick: wall, solid: wall, apron: wall,
  glass: {
    face(points, colour, uv) {
      panes.push(points)
      glazing.push(uv)
    },
    finish() {},
  },
  tops: { roof }, assets: { foliage: new T.Texture() },
  scene: new T.Scene(), surface: () => new T.Texture(), Batch,
})

test('the shop display only shows through the raised shutter, clear of the market reflections', () => {
  const windows = panes.map(([l, r], i) => ({ x: (l.x + r.x) / 2, w: r.x - l.x, uv: glazing[i] }))
  const wide = windows.filter(({ w }) => w > 1.5)
  assert.equal(wide.length, 1)
  assert.equal(wide[0].x, 4.91)
  const [l, b, r, , , t] = wide[0].uv
  assert.ok(l > .75 && r < 1 && b > 0 && t < 1 / 3)
  const narrow = windows.filter(({ w, uv }) => w < 1 && uv[1] < 1 / 3)
  assert.equal(narrow.length, 9)
  assert.equal(new Set(narrow.map(({ uv }) => uv[0])).size, 6)
  for (const { uv } of narrow) assert.ok(uv[2] < .75 && uv[5] < 1 / 3)
  assert.equal(windows.filter(({ uv }) => uv[1] > 1 / 3 && uv[5] < 1).length, 7)
})

test('only the upper window remains in the service bay and the hood clears its landing', () => {
  // Window positions are local to each wall, measured from the right corner at the back.
  const bay = panes.filter(([l, r]) => l.x < 4.3 && r.x > 4.3 && r.x - l.x < 1)
  assert.equal(bay.length, 1)
  assert.ok(bay[0][0].y > 3)
  const { u, wall } = rearStoop
  const hood = roof.lid(u, wall - .5, 0)
  assert.ok(hood > 2.25 && hood < 2.4)
  assert.equal(roof.lid(u, wall - 1.1, 0), Infinity)
})

test('each concrete rear tread carries the walker at the drawn height and stops at its edges', () => {
  const { u, width, wall } = rearStoop, sound = footing(readTown())
  const slabs = boxes.filter(([x, , z, w]) => x === u && z < wall && w === width)
  assert.equal(slabs.length, 4)
  let last = 28.01
  for (const [, y, z, , h] of slabs) {
    const [x, v] = shopPoint(u, z), top = courtFloor(x, v, 27.26)
    assert.ok(Math.abs(top - (28.01 + y + h / 2)) < .001)
    assert.ok(last > top && last - top < .19)
    assert.equal(sound({ x, z: v, season: 1 }), 'concrete')
    assert.equal(courtFloor(...shopPoint(u + width / 2 + .01, z), 27.26), 27.26)
    last = top
  }
  assert.equal(courtFloor(...shopPoint(u, wall - 1.81), 27.26), 27.26)
})

test('the sun board clears the roller housings and the upstairs drip edges', () => {
  const [l, r] = boxes.filter(([x, , , width]) => x === 6.04 && width > 2.19)
  const tops = boxes.filter(([, , , width, height]) => width > 1.7 && height === .276)
  const sills = boxes.filter(([, y, , , h]) => Math.abs(y - 3.491) < .001 && h === .072)
  assert.equal(tops.length, 3)
  assert.equal(sills.length, 4)
  assert.ok(tops.every(([, y, , , h]) => y + h / 2 < l[1] - l[4] / 2))
  assert.ok(sills.every(([, y, , , h]) => y - h / 2 > r[1] + r[4] / 2))
})

test('a single upright carries both rails at each bend, with clear gaps at the shop entrance', () => {
  const uprights = rods.filter(([a, b]) => a.z > 1.6 && b.y - a.y > .8 && a.x === b.x && a.z === b.z)
  for (const [[x, z]] of shopRails.slice(2)) {
    assert.equal(uprights.filter(([p]) => p.x === x && p.z === z).length, 1)
  }
  for (const x of posts) assert.ok(!uprights.some(([p]) => p.z === curb && Math.abs(p.x - x) < .254))
  for (const [a, b] of rods) {
    if (a.z !== curb || b.z !== curb) continue
    assert.ok(Math.max(a.x, b.x) <= posts[2] || Math.min(a.x, b.x) >= posts[4])
  }
})
