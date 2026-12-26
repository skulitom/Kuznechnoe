import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { elevations } from '../src/frontage.js'
import { sampler } from '../src/paving.js'
import { walker } from '../src/walk.js'
import {
  sills, windowSize, windowRow, stairs, ledge, parapet, storey, fence, gate, wicket, kerbs, beds, lamps, pines, paved, standing,
  outside, doorway, portico, schoolFrontObstacles, high,
} from '../src/schoolFrontPlan.js'
import { schoolId } from '../src/stadiumPlan.js'
import { schoolStairs, schoolWall } from '../src/schoolFront.js'

const read = name => readFileSync(new URL('../public/geo/' + name, import.meta.url))
const data = JSON.parse(read('town.json')), grid = read('height.bin')
const H = sampler(new Int16Array(grid.buffer.slice(grid.byteOffset, grid.byteOffset + grid.byteLength)))
const [, ring] = data.buildings.find(([id]) => id === schoolId)
const sides = elevations(ring, data.architecture[schoolId].entrances)
const dist = ([x, z], [a, b], [c, d]) => {
  const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)))
  return Math.hypot(x - a - t * (c - a), z - b - t * (d - b))
}
const inside = ([x, z], poly) => {
  let odd = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = poly[i], [c, d] = poly[j]
    if (b > z !== d > z && x < (c - a) * (z - b) / (d - b) + a) odd = !odd
  }
  return odd
}

test('three rows of windows sit between the plinth, the ledge and the parapet of the school', () => {
  const [w, h] = windowSize
  assert.equal(sills.length, 3)
  assert.ok(sills[0] > .92 && sills[0] + h < ledge && sills[1] > ledge)
  assert.ok(Math.abs(sills[2] - sills[1] - storey) < 1e-9 && sills[2] + h < parapet - .3)
  for (const { x, z, length } of sides) {
    if (length < 5 || stairs.walls.has(x + ',' + z)) continue
    const row = windowRow(x, z, length)
    for (const [i, u] of row.entries()) {
      assert.ok(u - w / 2 > .1 && u + w / 2 < length - .1, `${x} ${z}`)
      if (i) assert.ok(u - row[i - 1] > w + .25, `${x} ${z}`)
    }
  }
  const row = (x, z) => windowRow(x, z, sides.find(s => s.x === x && s.z === z).length).length
  assert.deepEqual([row(1021.9, -394.6), row(1015.9, -419.3)], [5, 4])
})

test('school brick courses meet at every opening and each recessed sash has four closed reveals', () => {
  const local = (u, y, d) => [u, y, d]
  const face = (l, r, a, b, d) => [[l, a, d], [r, a, d], [r, b, d], [l, b, d]]
  const noop = () => {}, bottom = -1
  for (const side of sides) {
    const { x, z, angle, length } = side, part = stairs.walls.get(x + ',' + z)
    if (x === 951 && z === -478.1) continue // the separate wing facing the stadium
    const panels = [], masonry = [], glass = []
    schoolWall(side, {
      angle, face, local, bottom, ground: () => 0, base: 0,
      box: noop, rod: noop, steps: { add: noop }, shadow: noop, porchLight: noop,
      image(pane, u, sill, w, h, d) {
        if (part) assert.equal(pane, 3, 'plain glass in the tower, including the double doors')
        if (part === 'front' && sill < 1) return
        if (sill >= parapet || sill + h <= parapet) assert.ok(d < -.1)
        glass.push({ l: u - w / 2, r: u + w / 2, sill, head: sill + h, d })
      },
      solid: { face: points => panels.push(points) },
      bricks: { face(points, tint, uv) {
        panels.push(points)
        if (!points.every(p => p[2] === 0)) return
        const [[l, a], , [r, b]] = points
        assert.ok(l < r && a < b)
        assert.deepEqual(uv, points.flatMap(([u, y]) => [u / 5, y / 1.19]))
        masonry.push({ l, r, a, b })
      } },
    })
    if (!part && length >= 5) assert.equal(glass.length, windowRow(x, z, length).length * sills.length)
    let area = masonry.reduce((sum, { l, r, a, b }) => sum + (r - l) * (b - a), 0)
    for (const { l, r, sill, head, d } of glass) {
      area += (r - l) * (head - sill)
      assert.ok(masonry.every(p => p.r <= l || p.l >= r || p.b <= sill || p.a >= head))
      // Two edges at every corner of the glass continue back to the wall.
      for (const u of [l, r]) for (const y of [sill, head])
        assert.equal(panels.filter(points => points.some(([a, b, c]) => a === u && b === y && c === d)).length, 2)
    }
    assert.ok(Math.abs(area - length * ((part ? stairs.top : parapet) - bottom)) < 1e-6)
  }
})

test('the stair tower rises from the four mapped walls between the blocks', () => {
  const walls = sides.filter(s => stairs.walls.has(s.x + ',' + s.z))
  assert.equal(walls.length, 4)
  const front = walls.find(s => s.doors.length)
  assert.equal(stairs.walls.get(front.x + ',' + front.z), 'front')
  assert.ok(Math.abs(front.doors[0].u - doorway) < .15)
  const faces = []
  const batch = { face: points => faces.push(points) }
  const frame = (x, y, z, a) => ({
    local: (u, v, w) => new T.Vector3(x + Math.cos(a) * u - Math.sin(a) * w, y + v, z + Math.sin(a) * u + Math.cos(a) * w), box() {},
  })
  schoolStairs({ frame, base: 0, bricks: batch, tops: batch })
  // Each wall looks away from the middle, and the roof looks up.
  const middle = new T.Vector3()
  for (const p of faces.flat()) middle.add(p)
  middle.divideScalar(faces.flat().length)
  for (const [a, b, c] of faces) {
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
    if (Math.abs(n.y) > .5) assert.ok(n.y > .9)
    else assert.ok(n.dot(a.clone().sub(middle)) > 0)
  }
})

test('the lawns, lamps and pines leave the paving free', () => {
  for (const [from, to] of beds) for (const t of [.05, .5, .95]) {
    const at = [from[0] + t * (to[0] - from[0]), from[1] + t * (to[1] - from[1])]
    assert.ok(sides.some(s => dist(at, [s.x, s.z], [s.x + Math.cos(s.angle) * s.length, s.z + Math.sin(s.angle) * s.length]) < .2))
  }
  const strips = [...paved, ...standing]
  for (const [x, z] of pines) {
    assert.ok(!inside([x, z], ring))
    for (const [line, wide] of data.roads) for (let i = 1; i < line.length; i++) assert.ok(dist([x, z], line[i - 1], line[i]) > wide / 2 + 1, `${x} ${z}`)
    for (const [line, wide] of strips) for (let i = 1; i < line.length; i++) assert.ok(dist([x, z], line[i - 1], line[i]) > wide / 2 + 1)
  }
  for (const [x, z] of lamps) assert.ok(!inside([x, z], ring))
  // The kerbs end at the gate and at the wicket.
  assert.ok(Math.hypot(kerbs[0][0][0] - gate[0][0], kerbs[0][0][1] - gate[0][1]) < 2)
  assert.ok(Math.hypot(kerbs[1][0][0] - wicket[1][0], kerbs[1][0][1] - wicket[1][1]) < 2)
})

test('the way to the school door leads through the gap beside the gate', () => {
  // Walk straight from one point towards each of the next, and tell where it ended.
  const go = (from, ...stops) => {
    const s = { mode: 'walk', season: 0, x: from[0], z: from[1], yaw: 0, pitch: 0 }, p = walker(data, s, true, H)
    p.reset()
    for (const [x, z] of stops) for (let i = 0; i < 200 && Math.hypot(s.x - x, s.z - z) > .25; i++) {
      s.yaw = Math.atan2(s.x - x, s.z - z)
      p.step(.05, 0, -1, false)
    }
    return Math.hypot(s.x - stops.at(-1)[0], s.z - stops.at(-1)[1]) <= .3
  }
  const middle = ([a, b]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const cross = ([a, b], d) => {
    const [x, z] = middle([a, b]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l * d, (a[0] - b[0]) / l * d]
    return [[x + n[0], z + n[1]], [x - n[0], z - n[1]]]
  }
  const gap = [gate[1], wicket[0]], [yard, street] = cross(gap, 3)
  assert.ok(go(street, middle(gap), yard), 'the gap is open')
  assert.ok(go(yard, outside(doorway, 5), outside(doorway, 1)), 'the way to the door is free')
  for (const shut of [gate, wicket]) assert.ok(!go(...cross(shut, 1.1)), 'the gates are shut')
  for (const line of fence) for (let i = 1; i < line.length; i++) assert.ok(!go(...cross([line[i - 1], line[i]], .9)), `the fence at ${line[i]}`)
  for (const s of [-1, 1]) assert.ok(!go(outside(doorway + s * 1.91, 4), outside(doorway + s * 1.91, 2.2)), 'the pillars are solid')
  for (const item of schoolFrontObstacles()) assert.ok(item.ring.length === 4 && (item.height === undefined || item.height === high))
})
