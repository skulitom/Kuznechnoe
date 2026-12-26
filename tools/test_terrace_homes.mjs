import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { readHeights, readTown } from './townData.mjs'
import { sampler } from '../src/paving.js'
import { elevations } from '../src/frontage.js'
import { easternHeights, rect } from '../src/eastHomes.js'
import { terraceHomes } from '../src/terraceHomes.js'
import { terraces, panelRun, recessed } from '../src/terracePlan.js'

const town = readTown(), H = sampler(readHeights())
const near = (a, b) => Math.abs(a - b) < .0001
const fronts = []
for (const [id, ring] of town.buildings) {
  if (!terraces.has(id)) continue
  const entries = town.architecture[id].entrances
  const ground = entries.map(([i]) => H(...ring[i])).sort((a, b) => a - b)
  const base = ground[Math.floor(ground.length / 2)] ?? H(...ring[0])
  for (const { angle, length: L, x, z } of elevations(ring, entries)) {
    const run = panelRun(id, angle, L, x, z)
    if (run?.face !== 'flats') continue
    const c = Math.cos(angle), s = Math.sin(angle)
    const at = (u, d) => H(x + c*u - s*d, z + s*u + c*d) - base
    const boxes = [], rods = [], faces = [], glass = []
    terraceHomes({
      id, angle, L, at, rect, eaves: easternHeights.get(id),
      local: (u, y, d) => new Vector3(x + u, y, z + d),
      box: (u, y, d, w, h, depth) => {
        assert.ok(w > 0 && h > 0 && depth > 0)
        boxes.push({ u, y, d, w, h, depth, lo: y - h / 2, hi: y + h / 2, out: d + depth / 2 })
      },
      shadow() {}, image() {}, tube: (...args) => rods.push(args),
      solid: { face: pts => faces.push(pts.map(p => p.sub(new Vector3(x, 0, z)))) },
    }, { add: point => {
      const a = point(0, 1), b = point(1, 0)
      if (a.z - z > 1 && b.y - a.y > 1.5) glass.push({ x: a.x - x, end: b.x - x, head: b.y, d: a.z - z })
    } })
    fronts.push({ id, run, w: L / run.count, at, boxes, faces, rods, glass })
  }
}

test('all 48 loggias have a continuous support down to the actual slope and a roof over their vents', () => {
  let bays = 0
  for (const { run, w, at, boxes } of fronts) {
    const webs = boxes.filter(b => b.h > 14 && b.depth > 1)
    for (const web of webs) {
      const foot = boxes.find(b => near(b.u, web.u) && near(b.hi, web.lo) && near(b.out, web.out))
      assert.ok(foot && foot.lo < Math.min(at(foot.u, .1), at(foot.u, foot.out)))
      assert.ok(foot.out <= 1.31)
    }
    for (let j = 0; j < run.count; j++) if (recessed(run.first + j)) {
      bays++
      const mid = w * (j + .5)
      for (const end of [w * j, w * (j + 1)])
        assert.equal(webs.filter(b => Math.abs(b.u - end) < .06).length, 1)
      const vent = boxes.find(b => near(b.u, mid) && b.w < .35 && b.y > 15.4)
      assert.ok(vent.d > 1.25 && boxes.some(b => near(b.u, mid) && b.lo > vent.hi && b.out > vent.out))
    }
  }
  assert.equal(bays, 48)
})

test('each enclosed bay fits between the concrete cheeks with a head rail over the photographed glass', () => {
  for (const { boxes, glass } of fronts) {
    assert.ok(glass.length)
    for (const pane of glass) {
      for (const edge of [pane.x, pane.end])
        assert.ok(boxes.some(b => b.h > 14 && near(Math.abs(edge - b.u), b.w / 2)))
      assert.ok(boxes.some(b => near(b.hi, pane.head) && near(b.d, pane.d) && near(b.w, pane.end - pane.x)))
    }
  }
})

test('the curved soffits at No. 10 meet the slab underside along the whole span', () => {
  let pieces = 0
  for (const { id, boxes, faces } of fronts) {
    if (id !== 39472081) continue
    const slabs = boxes.filter(b => near(b.h, .159))
    for (const [a, b, c, d] of faces) {
      if (!near(b.z, c.z) || !(a.z > b.z && d.z > c.z && b.x < c.x)) continue
      assert.ok(slabs.some(s => near(b.z, s.out) && near(b.y, s.lo) && near(c.y, s.lo) &&
        b.x >= s.u - s.w / 2 - .001 && c.x <= s.u + s.w / 2 + .001))
      pieces++
    }
  }
  assert.equal(pieces, 12 * 5 * 12)
})

test('the original twelve dishes have brackets on the parapets and feed arms touching the rims', () => {
  let dishes = 0
  for (const { rods, boxes } of fronts) {
    for (const [hub, face, radius] of rods) {
      if (radius < .25) continue
      const [[x, y, z]] = rods.find(([, end]) => end === hub)
      assert.ok(boxes.some(b => near(b.u, x) && near(b.y, y) && Math.abs(z - b.d) < b.depth / 2))
      const axis = new Vector3(...face).sub(new Vector3(...hub))
      const thickness = axis.length()
      axis.normalize()
      assert.ok(rods.some(([start, feed]) => {
        const arm = new Vector3(...start).sub(new Vector3(...hub))
        const along = arm.dot(axis), radial = arm.addScaledVector(axis, -along).length()
        return along > 0 && along <= thickness && radial > radius * .8 && radial < radius &&
          feed[2] > face[2] && rods.some(([receiver]) => receiver === feed)
      }))
      dishes++
    }
  }
  assert.equal(dishes, 12)
})
