import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { readTown } from './townData.mjs'
import { elevations } from '../src/frontage.js'
import { pioneerTen } from '../src/pioneerTen.js'

const town = readTown(), id = 183583318
const [, ring] = town.buildings.find(([number]) => number === id)
const walls = elevations(ring, town.architecture[id].entrances).map(side => {
  const boxes = [], bars = [], faces = []
  pioneerTen({
    side, upper: 7.89, local: (...v) => new Vector3(...v),
    box(x, y, z, w, h, d) {
      boxes.push({ x, y, z, w, h, d, left: x-w/2, right: x+w/2, low: y-h/2, high: y+h/2, back: z-d/2, front: z+d/2 })
    },
    rod: (a, b, r) => bars.push({ a, b, r }),
    solid: { face: (pts, _, uv, indices) => faces.push({ pts, indices }) },
  })
  return { ...side, boxes, bars, faces }
})
const wings = walls.filter(w => w.length > 8 && w.length < 10)
const near = (a, b) => Math.abs(a - b) < .0001
const inside = (b, { x, y, z }) => b.left <= x && x <= b.right && b.low <= y && y <= b.high && b.back <= z && z <= b.front

test('all twelve rafters meet a wall ledger and both ties, with iron stays clear of the staircases', () => {
  const { boxes, bars, doors } = walls.find(w => w.doors.length)
  const rafters = boxes.filter(b => b.d > 2)
  const supports = boxes.filter(b => b.w > 9)
  assert.equal(rafters.length, 12)
  assert.equal(supports.length, 3)
  assert.ok(supports.some(b => b.back < 0))
  for (const beam of rafters) {
    assert.ok(supports.every(b => b.left < beam.left && b.right > beam.right &&
      b.high > beam.low && b.low < beam.high && b.back < beam.front && b.front > beam.back))
    assert.ok(doors.every(door => Math.abs(door.u - beam.x) > 2))
  }
  assert.equal(bars.length, 4)
  for (const { a, b } of bars) {
    assert.ok(a.y > 3.9 && boxes.some(plate => inside(plate, a)))
    assert.ok(rafters.some(beam => inside(beam, b)))
  }
})

test('each attic light is behind both glazing stops, above the sloping apron', () => {
  let lights = 0
  for (const { boxes } of walls) {
    for (const pane of boxes.filter(b => b.y > 8 && b.d < .03)) {
      assert.ok(pane.low > 7.89 + .37)
      for (const x of [pane.left, pane.right]) {
        assert.ok(boxes.some(b => b.w < .1 && b.left < x && b.right > x &&
          b.high > pane.high && b.low < pane.low && b.back < pane.front && b.front > pane.front))
      }
      lights++
    }
  }
  assert.equal(lights, 57)
})

test('the ornamental ironwork on each wing rests on the deck and the two lower window sills', () => {
  assert.equal(wings.length, 2)
  for (const { length, boxes, bars, faces } of wings) {
    const posts = bars.filter(({ a, b }) => near(a.x, b.x) && near(a.z, b.z) && b.y - a.y > .8)
    const lower = posts.filter(({ a }) => a.y < 2)
    assert.equal(lower.length, 4)
    assert.ok(lower.every(({ a }) => a.y < 1.87 && a.y > 1.762 && a.z < .274 &&
      Math.abs(Math.abs(a.x - length / 2) - 1.48) < 1.51 / 2))
    const deck = boxes.find(b => b.w > 4 && b.d > 1)
    assert.ok(near(deck.high, 4.63))
    assert.ok(posts.filter(({ a }) => a.y > 4).every(({ a }) => inside(deck, a)))
    const scrolls = faces.filter(f => f.pts.length > 8)
    assert.equal(scrolls.length, 50)
    for (const { pts } of scrolls) {
      const half = pts.length / 2
      const right = pts.slice(0, half), left = pts.slice(half)
      assert.ok(right.some(p => left.some(q => p.distanceTo(q) < .0001)))
      for (const [p, q] of [left, right]) {
        const root = p.clone().lerp(q, .5)
        assert.ok(bars.some(({ a, b }) => near(a.x, root.x) && near(b.x, root.x) && near(a.z, root.z) &&
          near(b.z, root.z) && a.y < root.y && root.y < b.y))
      }
    }
  }
})

test('the single west dish connects to the wall bracket and the receiver reaches the bottom rim', () => {
  const dishes = wings.flatMap(w => w.faces.filter(f => f.pts.length === 3))
  assert.equal(dishes.length, 16)
  const { boxes, bars, faces } = wings.find(w => w.x < 1190)
  const hub = dishes[0].pts[0], stays = bars.filter(b => b.b.equals(hub))
  assert.equal(stays.length, 2)
  assert.ok(stays.every(b => boxes.some(plate => plate.back < 0 && inside(plate, b.a))))
  const low = faces.filter(f => f.pts.length === 4).flatMap(f => f.pts)
    .reduce((p, q) => q.y < p.y || (q.y === p.y && q.z > p.z) ? q : p)
  const arm = bars.find(b => b.a.equals(low) && b.b.z > low.z)
  assert.ok(arm && bars.some(b => b.a.equals(arm.b) && b.b.z < b.a.z && b.r > arm.r))
})
