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
const walls = []
for (const [id, ring] of town.buildings) {
  if (!terraces.has(id)) continue
  const entries = town.architecture[id].entrances
  const ground = entries.map(([i]) => H(...ring[i])).sort((a, b) => a - b)
  const base = ground[Math.floor(ground.length / 2)] ?? H(...ring[0])
  for (const { angle, length: L, x, z, doors: entriesOnWall } of elevations(ring, entries)) {
    const run = panelRun(id, angle, L, x, z)
    const c = Math.cos(angle), s = Math.sin(angle)
    const at = (u, d) => H(x + c*u - s*d, z + s*u + c*d) - base
    const boxes = [], rods = [], faces = [], glass = [], doors = []
    const tiles = [], windows = [], stairs = []
    const eaves = easternHeights.get(id)
    terraceHomes({
      id, angle, L, at, rect, eaves, doors: entriesOnWall,
      local: (u, y, d) => new Vector3(x + u, y, z + d),
      box: (u, y, d, w, h, depth) => {
        assert.ok(w > 0 && h > 0 && depth > 0)
        boxes.push({ u, y, d, w, h, depth, lo: y - h / 2, hi: y + h / 2, out: d + depth / 2 })
      },
      concrete: { face() {} }, pipe() {},
      entry(u) { stairs.push(u); return 2.544 },
      tilePanel(left, right, sill, head) { tiles.push({ left, right, sill, head }) },
      panelWindow(hole) { windows.push(hole) },
      brickWindow(u, n, width, low, head, d, sign) {
        doors.push({ u, n, width, low, head, d, sign })
      },
      loggiaWindow(u, n, width, low, head, d, cell) {
        glass.push({ x: u - width / 2, end: u + width / 2, u, n, width, low, head, d, cell })
      },
      shadow() {}, image() {}, tube: (...args) => rods.push(args),
      solid: { face: pts => faces.push(pts.map(p => p.sub(new Vector3(x, 0, z)))) },
    }, { add() {} })
    walls.push({ id, run, L, eaves, at, boxes, faces, rods, glass, doors, tiles, windows, stairs, entriesOnWall })
  }
}

const fronts = walls.filter(s => s.run?.face === 'flats').map(s => ({ ...s, w: s.L / s.run.count }))

test('the masonry covers every wall and short return with exactly one opening per window', () => {
  assert.equal(walls.length, 96)
  let flats = 0
  for (const { run, L, eaves, tiles, windows } of walls) {
    let area = 0
    const parts = [...tiles, ...windows]
    for (const [i, { left, right, sill, head }] of parts.entries()) {
      assert.ok(left >= -.0001 && left < right && right <= L + .0001)
      assert.ok(sill >= .91 && sill < head && head <= eaves)
      area += (right - left) * (head - sill)
      for (let j = 0; j < i; j++) {
        const other = parts[j]
        assert.ok(other.right <= left + .0001 || other.left >= right - .0001 ||
          other.head <= sill + .0001 || other.sill >= head - .0001)
      }
    }
    assert.ok(near(area, L * (eaves - .91)))
    if (run?.face === 'end') {
      assert.deepEqual(windows.map(w => w.n), [0, 1, 2, 3, 4])
      assert.ok(windows.every(w => w.left > L / 2 && near(w.u, L * .606)))
    }
    flats += windows.filter(w => w.landing == null).length
  }
  assert.equal(flats, 520)
})

test('each surveyed entrance has eight unobstructed half-flight lights above the canopy', () => {
  let count = 0
  for (const { id, stairs, entriesOnWall, windows, boxes } of walls) {
    assert.deepEqual(stairs, entriesOnWall.map(d => d.u))
    const landings = windows.filter(w => w.landing != null)
    assert.equal(landings.length, 8 * stairs.length)
    for (const [i, { left, right, u, sill, head }] of landings.entries()) {
      assert.ok(near(u, stairs[0]) && near(sill, .91 + 2.866 * (1 + i / 2) + .24))
      assert.ok(!boxes.some(b => b.u + b.w/2 > left && b.u - b.w/2 < right &&
        b.lo < head - .0001 && b.hi > sill + .0001))
      const hood = boxes.find(b => near(b.u, u) && near(b.lo, head) && b.out > .4)
      assert.equal(!!hood, id === 39472081 && i % 2 === 1)
    }
    count += landings.length
  }
  assert.equal(count, 128)
})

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

test('the 240 balcony openings keep the mix of timber, white glazing and open rails on each building', () => {
  for (const id of terraces.keys()) {
    const walls = fronts.filter(side => side.id === id)
    const silver = id === 39472082 || id === 170846912
    const windows = walls.flatMap(side => side.glass)
    assert.equal(windows.length, silver ? 38 : 27)
    assert.equal(windows.filter(g => g.cell === 1).length, silver ? 2 : 4)
    for (const { run, w, glass, doors } of walls) {
      for (let j = 0; j < run.count; j++) {
        const stack = [...glass, ...doors].filter(p => Math.floor(p.u / w) === j)
        const bays = recessed(run.first + j) ? [0, 1, 2, 3, 4] : []
        assert.deepEqual(stack.map(p => p.n).sort(), bays)
      }
    }
  }
})

test('each enclosure fits between the concrete cheeks with a head rail and a post on each divider', () => {
  for (const { boxes, glass } of fronts) {
    assert.ok(glass.length)
    for (const pane of glass) {
      for (const edge of [pane.x, pane.end])
        assert.ok(boxes.some(b => b.h > 14 && near(Math.abs(edge - b.u), b.w / 2)))
      assert.ok(boxes.some(b => near(b.hi, pane.head) && near(b.d, pane.d) && near(b.w, pane.width)))
      assert.ok(boxes.some(b => b.lo <= pane.low && b.hi > pane.low && near(b.w, pane.width) &&
        b.out - b.depth < pane.d && b.out > pane.d))
      const lights = [4, 5, 3, 5][pane.cell]
      assert.ok(lights && pane.d > 1 && pane.head - pane.low > 1.5)
      for (let i = 1; i < lights; i++) {
        const post = pane.x + i * pane.width / lights
        assert.ok(boxes.some(b => near(b.u, post) && near(b.lo, pane.low) && near(b.hi, pane.head) &&
          b.out - b.depth < pane.d && b.out > pane.d))
      }
    }
  }
})

test('the 110 open balconies have a door down to the slab and a sill clear of the narrow sash', () => {
  let count = 0
  for (const { run, w, doors, boxes } of fronts) {
    for (const { u, n, width, low, head, d, sign } of doors) {
      const bay = run.first + Math.floor(u / w)
      assert.equal(sign, bay % 2 ? 1 : -1)
      const leaf = .35 * width, door = u + sign * (width - leaf) / 2
      const y = .91 + n * 2.866
      const slab = boxes.find(b => near(b.h, .159) && near(b.y, y) && Math.abs(b.u - u) < .1)
      assert.ok(slab && d > 0 && d < .1)
      assert.ok(boxes.some(b => near(b.u, door) && near(b.w, leaf) && near(b.lo, slab.hi) && near(b.hi, low)))
      assert.ok(boxes.some(b => near(b.u, door - sign * leaf / 2) && near(b.lo, slab.hi) && near(b.hi, head)))
      assert.ok(boxes.some(b => near(b.hi, low) && near(b.u, u - sign * leaf / 2) &&
        b.w > width - leaf && b.w < width - leaf + .08 && b.out > d))
      assert.ok(boxes.some(b => near(b.u, u) && b.w > width && near(b.y, y + 1.308) && b.d > 1.2))
      count++
    }
  }
  assert.equal(count, 110)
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
