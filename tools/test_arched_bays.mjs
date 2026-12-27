import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { readTown, readHeights } from './townData.mjs'
import { archedBays, panelYard } from '../src/archedBays.js'
import { panelHouse } from '../src/pionerskaya.js'
import { tiledBlock } from '../src/tiledBlock.js'
import { elevations, windowBays } from '../src/frontage.js'
import { sampler } from '../src/paving.js'

const town = readTown(), H = sampler(readHeights())
const [, ring] = town.buildings.find(([id]) => id === panelHouse)
const entries = town.architecture[panelHouse].entrances
const base = entries.map(([i]) => H(...ring[i])).sort((a, b) => a - b)[2]
const floor = .56, pitch = 2.88, eaves = 16.15, close = (a, b) => Math.abs(a - b) < 1e-5
const fronts = []
for (const { x, z, angle, length: L } of elevations(ring, entries)) {
  const c = Math.cos(angle), s = Math.sin(angle)
  if (L <= 12 || c <= .9) continue
  const at = (u, d) => H(x + c*u - s*d, z + s*u + c*d) - base
  const local = (...p) => new Vector3(...p)
  const face = (l, r, a, b, d = 0) => [local(l, a, d), local(r, a, d), local(r, b, d), local(l, b, d)]
  const panels = [], glass = [], boxes = [], arches = []
  class Batch {
    face(pts) {
      if (pts[2].y - pts[0].y > 1) glass.push(pts)
    }
  }
  archedBays({
    L, x, z, at, local, face, floor, pitch, n: 5, eaves, tiled: tiledBlock({ Batch }), shadow() {},
    box(u, v, d, w, h, depth) {
      assert.ok(w > 0 && h > 0 && depth > 0 && u - w/2 >= -1e-5 && u + w/2 <= L + 1e-5)
      boxes.push({ u, w, lo: v - h/2, hi: v + h/2, out: d + depth/2 })
    },
    solid: { face(pts, colour, uv, indices) {
      if (!indices) return
      for (let i = 0; i < indices.length; i += 3) {
        const [a, b, c] = indices.slice(i, i+3).map(j => pts[j])
        const normal = b.clone().sub(a).cross(c.clone().sub(a))
        assert.ok(normal.z > 0 || normal.y < 0, 'front or underside')
      }
      if (pts.every(p => close(p.z, pts[0].z))) arches.push(pts)
    } },
    concrete: { face: pts => panels.push(pts) },
  })
  fronts.push({ L, glass, panels, boxes, arches, at })
}

test('three wings of Ladozhskaya 1 have one continuous wall around the 50 recessed windows', () => {
  assert.equal(fronts.length, 3)
  let count = 0
  for (const { L, glass, panels } of fronts) {
    const windows = glass.filter(([p]) => p.z < 0)
    count += windows.length
    const pieces = [...panels, ...windows]
    let area = 0
    for (const [i, [a, , b]] of pieces.entries()) {
      assert.ok(0 <= a.x && a.x < b.x && b.x <= L && floor < a.y && a.y < b.y && b.y <= eaves)
      area += (b.x - a.x) * (b.y - a.y)
      for (const [l, , r] of pieces.slice(0, i))
        assert.ok(a.x >= r.x || a.y >= r.y || b.x <= l.x || b.y <= l.y)
    }
    assert.ok(close(area, L * (eaves - floor - .025)))
  }
  assert.equal(count, 50)
})

test('each arch frames one enclosure or a door down to the slab, with continuous piers to the ground', () => {
  let open = 0, enclosed = 0, supports = 0
  for (const { at, boxes, glass, arches } of fronts) {
    for (const pier of boxes.filter(b => b.hi - b.lo > 14 && b.out > 1)) {
      assert.ok(pier.lo < Math.min(at(pier.u, 0), at(pier.u, pier.out)))
      assert.ok(close(pier.hi, floor + 5 * pitch - .0795))
      supports++
    }
    const panes = glass.filter(([p]) => p.z > 0)
    assert.equal(arches.length, panes.length)
    for (const points of arches) {
      const mid = points[5], level = mid.y + .11
      assert.ok(close(mid.y - points[0].y, .61))
      const [[a, , b]] = panes.filter(([a, , b]) => close((a.x + b.x) / 2, mid.x) && a.y > level && b.y < level + pitch)
      assert.ok(b.z < mid.z - .17)
      if (a.z > .5) {
        assert.ok(close(b.y, level + pitch - .0795))
        assert.ok(boxes.some(o => o.u - o.w/2 <= a.x && o.u + o.w/2 >= b.x && close(o.hi, a.y)))
        enclosed++
      } else {
        assert.ok(boxes.some(o => o.u > a.x && o.u < b.x && close(o.lo, level + .0795) && close(o.hi, a.y)))
        open++
      }
    }
  }
  assert.deepEqual({ open, enclosed, supports }, { open: 8, enclosed: 42, supports: 15 })
})

test('the stepped yard walls at No. 1 have an unbroken skin and four flights of landing lights', () => {
  let count = 0, landings = 0
  for (const side of elevations(ring, entries)) {
    const { length: L, x, z, doors, angle } = side
    if (L > 12 && Math.cos(angle) > .9) continue
    const glass = [], panels = []
    class Batch {
      face(pts) {
        if (pts.every(p => p.z < 0)) glass.push(pts)
      }
    }
    const local = (...p) => new Vector3(...p)
    const face = (l, r, a, b) => [local(l, a, 0), local(r, a, 0), local(r, b, 0), local(l, b, 0)]
    panelYard({
      L, x, z, floor, pitch, eaves, local, face, n: 5, tiled: tiledBlock({ Batch }), shadow() {}, box() {},
      solid: { face() {} }, concrete: { face: pts => panels.push(pts) },
    }, windowBays(side, { panel: true, id: panelHouse }))
    let area = 0
    for (const [a, , b] of [...panels, ...glass]) area += (b.x - a.x) * (b.y - a.y)
    assert.ok(close(area, L * (eaves - floor - .025)))
    for (const [a, , b] of glass) {
      assert.ok(panels.every(([l, , r]) => r.x <= a.x || l.x >= b.x || r.y <= a.y || l.y >= b.y))
      if (doors.some(({u}) => close((a.x + b.x) / 2, u))) {
        assert.ok(a.y > 3 && close(b.y - a.y, 1.25))
        landings++
      }
      count++
    }
  }
  assert.deepEqual({ count, landings }, { count: 106, landings: 16 })
})
