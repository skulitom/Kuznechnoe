import assert from 'node:assert/strict'
import test from 'node:test'
import { bufferStops, sidingEnds } from '../src/bufferStops.js'
import { treeIndex } from '../src/fallenSticks.js'
import { footRails } from '../src/railFootpath.js'
import { trackRuns } from '../src/railTrack.js'
import { streetProps } from '../src/streetProps.js'
import { terrain as H, town, visitor } from './land.mjs'

test('a turnout, a way boundary, a platform and the survey edge are not buffer stops', () => {
  const rails = [
    [[[0, -10], [0, 0], [0, 10]], false, true, 1],
    [[[0, 0], [5, 0]], false, false, 2],
    [[[5, 0], [5, 0], [12, 0]], false, false, 3],
    [[[0, 10], [2800, 10]], false, false, 4],
    [[[12, 0], [12, 8]], true, false, 5],
  ]
  assert.deepEqual(sidingEnds(rails), [{ x: 12, z: 0, dx: -1, dz: 0, ref: 3 }])
})

const ends = sidingEnds(town.rails)
const plants = { posts: [] }, { frame, rod } = streetProps(null, H, plants.posts)
const beams = []
bufferStops({
  rails: town.rails, H, rod, plants,
  frame(...args) {
    const f = frame(...args)
    return { ...f, box(u, h, w, l, height, width, color) {
      if (width > 2) beams.push(f.local(u, h, w))
      f.box(u, h, w, l, height, width, color)
    } }
  },
  solid: { face(points) { assert.ok(points.every(p => p.toArray().every(Number.isFinite))) } },
})

test('one beam faces into each of the 29 town sidings at coupler height', () => {
  assert.equal(ends.length, 29)
  assert.equal(beams.length, ends.length)
  const runs = trackRuns(town.rails, footRails(town, H).beds, H)
  const legs = runs.flatMap(({ points: p }) => [[p[0], p[1]], [p.at(-1), p.at(-2)]])
  for (const { x, z, dx, dz, ref } of ends) {
    const [a, b] = legs.find(([p]) => p.x === x && p.z === z)
    const length = Math.hypot(b.x - x, b.z - z)
    assert.ok(Math.abs((b.x - x) * dx + (b.z - z) * dz - length) < 1e-6, ref)
    const matches = beams.filter(p => Math.hypot(p.x - x, p.z - z) < 1)
    assert.equal(matches.length, 1, ref)
    const [p] = matches
    const along = (p.x - x) * dx + (p.z - z) * dz
    assert.ok(along > .2 && Math.abs((p.x - x) * dz - (p.z - z) * dx) < 1e-6, ref)
    const head = a.y + .21 + (b.y - a.y) * along / length
    assert.ok(Math.abs(p.y - head - 1.04) < .1, ref)
  }
})

test('a walker stops at the beam but can walk past beside the siding', () => {
  const posts = treeIndex(plants.posts, plants.posts.length / 4)
  const round = (x, z, visit) => posts.each(x, z, .9, (a, b, r, top) => visit(a, b, r + .19, top))
  for (const ref of [114641073, 171778291]) {
    const { x, z, dx, dz } = ends.find(e => e.ref === ref)
    const walk = offset => {
      const { s, player } = visitor(x + 2.9 * dx - offset * dz, z + 2.9 * dz + offset * dx, Math.atan2(dx, dz), { round })
      for (let i = 0; i < 70; i++) player.step(1 / 60, 0, -1)
      return (s.x - x) * dx + (s.z - z) * dz
    }
    const stopped = walk(0)
    assert.ok(stopped > .58 && stopped < 1.1)
    assert.ok(walk(2) < -.5)
  }
})

test('the steel meets at all 74 turnouts, even at an interior node of a way', () => {
  const joins = new Map()
  for (const { points } of trackRuns(town.rails, footRails(town, H).beds, H)) {
    for (const p of [points[0], points.at(-1)]) {
      const key = p.x + ',' + p.z
      if (!joins.has(key)) joins.set(key, [])
      joins.get(key).push(p)
    }
  }
  const switches = [...joins.values()].filter(list => list.length === 3)
  assert.equal(switches.length, 74)
  for (const [a, ...legs] of switches) for (const b of legs) {
    assert.equal(a.y, b.y)
    assert.ok(Math.abs(a.nx * b.nx + a.nz * b.nz) > .999999)
  }
})
