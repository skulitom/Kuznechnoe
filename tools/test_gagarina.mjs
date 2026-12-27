import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { elevations } from '../src/frontage.js'
import { eastObstacles } from '../src/eastLayout.js'
import { easternHeights } from '../src/eastHomes.js'
import { gagarina as houses } from '../src/gagarina.js'
import { courtTrail } from '../src/gagarinaCourt.js'
import { gagarina, half, forkIndex, streetLine, streetPoint, maples, lamps, flowerBed, humpSigns, childrenSign, mownLawn, bracedPole } from '../src/gagarinaPlan.js'
import { gagarinaRoad, streetKerb, driveKerb, lawnKerb } from '../src/gagarinaStreet.js'
import { roadLampSites } from '../src/lampPosts.js'
import { hillPaths } from '../src/lookout.js'
import { utilityPoles } from '../src/novostroyekAscent.js'
import { trunkRadius } from '../src/woodFloorPlan.js'

const town = JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url)))

// Work in the local metres of each mapped wall, including the end
// facing Solnishko and both corners of the long balcony side.
function gagarinaWalls(id) {
  const [, ring] = town.buildings.find(([key]) => key === id)
  const eaves = easternHeights.get(id)
  const skip = () => {}
  return elevations(ring, town.architecture[id].entrances).map(side => {
    const forward = Math.cos(side.angle) > 0
    const boxes = [], photos = [], rods = [], brick = [], panes = [], glass = [], entries = []
    houses({
      ...side, id, L: side.length, eaves, forward, local: (...p) => p, at: () => 0,
      box: (x, y, z, w, h, d) => boxes.push({ x, y, z, w, h, d }),
      brickWindow: (u, n, w, low, high, d) => panes.push({ x: u - w / 2, w, low, high, d }),
      loggiaWindow: (u, n, w, low, high, d, style) => glass.push({ u, n, w, low, high, d, style }),
      entry: (u, style, options) => {
        entries.push({ u, ...options })
        return 2.56
      },
      wall: (...p) => photos.push(p), tube: (...p) => rods.push(p),
      rect: skip, surface: skip, tile: skip, image: skip, shadow: skip, pipe: skip,
      bricks: { face: (points, tint, uv) => brick.push({ points, uv }) }, solid: { face: skip },
    })
    return { ...side, boxes, photos, rods, brick, panes, glass, entries, eaves, forward }
  })
}
const fronts = [166152622, 132125886, 166152623, 40810477, 77045657, 40810480].map(gagarinaWalls)
const [walls, , three, , five, six] = fronts
const slab = b => b.w > 2 && b.d > 1 && b.h === .169
const isPeg = b => b.z === .38 && b.h === .094

function checkWindows(front, expected) {
  let count = 0
  const near = (a, b) => Math.abs(a - b) < .0001
  for (const { panes, boxes, brick, length, eaves } of front) {
    for (const pane of panes) assert.equal(pane.d, -.135)
    // The solid part of each door continues the cut down to its threshold.
    const leaves = boxes.filter(b => b.d === .028 && b.z < 0).map(b => ({
      x: b.x - b.w / 2, w: b.w, low: b.y - b.h / 2, high: b.y + b.h / 2,
    }))
    const holes = [...panes, ...leaves]
    count += panes.length
    let area = 0
    for (const { points, uv } of brick) {
      const [[l, y], , [r, top]] = points
      assert.ok(r > l && top > y)
      for (const [i, [x, h, z]] of points.entries()) {
        assert.equal(z, 0)
        assert.ok(near(uv[2 * i] * 10.4, x) && near(uv[2 * i + 1] * 2.1, h))
      }
      assert.ok(!holes.some(({ x, w, low, high }) =>
        x + w > l + .0001 && x < r - .0001 && low < top - .0001 && high > y + .0001))
      area += (r - l) * (top - y)
    }
    for (const { w, low, high } of holes) area += w * (high - low)
    assert.ok(near(area, length * (eaves - .585)))
  }
  assert.equal(count, expected)
}

function checkBalconies(front, expected) {
  let count = 0
  for (const { boxes, photos, glass } of front) {
    const thresholds = boxes.filter(b => b.h === .052 && b.d === .18)
    const rails = boxes.filter(b => b.w > 2 && b.h === .05 && b.z > 1)
    assert.equal(rails.length, thresholds.length)
    for (const floor of boxes.filter(slab)) {
      const enclosed = photos.some(([, , l, w, lo, hi, d]) =>
        d > 1 && Math.abs(l + w / 2 - floor.x) < .01 && lo < floor.y + 1 && hi > floor.y + 1) ||
        glass.some(g => g.u === floor.x && g.low < floor.y + 2 && g.high > floor.y + 2)
      assert.equal(rails.some(r => r.x === floor.x && Math.abs(r.y - floor.y - 1.134) < .001), !enclosed)
    }
    for (const rail of rails) {
      const floor = boxes.find(b => slab(b) && b.x === rail.x && Math.abs(rail.y - b.y - 1.134) < .001)
      const step = thresholds.find(b => Math.abs(b.x - rail.x) < 1 && Math.abs(b.y - b.h / 2 - floor.y - floor.h / 2) < .001)
      assert.ok(step)
      const leaf = boxes.find(b => b.z < 0 && b.d === .028 && b.x === step.x && Math.abs(b.y - b.h / 2 - step.y + step.h / 2) < .001)
      assert.ok(leaf && Math.abs(leaf.w + .08 - step.w) < .001)
      assert.ok(!boxes.some(b => b.h === .069 && Math.abs(b.y - floor.y - .605) < .001 &&
        Math.abs(b.x - step.x) < (b.w + step.w) / 2 - .03))
      const bars = boxes.filter(b => b.w === .021 && Math.abs(b.x - rail.x) < rail.w / 2 && Math.abs(b.y - rail.y) < 1)
      assert.equal(bars.length, 18)
      for (const bar of bars) {
        assert.ok(Math.abs(bar.z - rail.z) <= (bar.d + rail.d) / 2)
        assert.ok(bar.y + bar.h / 2 >= rail.y - rail.h / 2)
      }
      count++
    }
  }
  assert.equal(count, expected)
}

for (const [i, front] of fronts.entries()) {
  const panes = [300, 120, 300, 128, 156, 263][i], open = [45, 21, 47, 34, 5, 0][i]
  test(`Gagarina ${i + 1} has continuous brick courses around all ${panes} recessed windows`, () => checkWindows(front, panes))
  test(`each open balcony of Gagarina ${i + 1} has a doorway clear of the sill and a continuous rail`, () => checkBalconies(front, open))
}

test('Gagarina 5 and 6 keep the paired doors clear and glaze the two ground-floor bays between them', () => {
  const walls = [...five, ...six].filter(side => side.doors.length)
  assert.equal(walls.length, 5)
  for (const { doors, entries, panes, photos } of walls) {
    assert.equal(photos.length, 0)
    assert.equal(entries.length, 2)
    assert.deepEqual(entries.map(e => e.u), doors.map(d => d.u))
    const lower = panes.filter(p => p.low < 3)
    assert.equal(lower.length, 2)
    for (const { x, w } of lower) {
      assert.ok(x > entries[0].u + entries[0].w / 2 + .445)
      assert.ok(x + w < entries[1].u - entries[1].w / 2 - .445)
    }
    assert.equal(panes.length, 18)
  }
})

test('the enclosed balconies at the fork have separate glass above each coloured skirt', () => {
  const { glass } = five.find(w => w.length > 33)
  for (const u of [13.77, 19.76]) {
    for (let n = 0; n < 5; n++) {
      const pair = glass.filter(g => g.n === n && Math.abs(g.u - u) < 2.91)
      assert.equal(pair.length, 2)
      assert.notEqual(pair[0].style, pair[1].style)
      assert.ok(pair[0].u + pair[0].w / 2 < u && pair[1].u - pair[1].w / 2 > u)
      for (const g of pair) {
        const floor = .585 + n * 2.945
        assert.ok(g.low > floor + 1.09 && g.high < floor + 2.945)
      }
    }
  }
})

test('the ground floor loggias meet the walking boundary, including the shallow grille at No. 6', () => {
  for (const [id, walls, expected] of [[77045657, five, 8], [40810480, six, 10]]) {
    const shapes = eastObstacles({ buildings: town.buildings.filter(b => b[0] === id), architecture: town.architecture })
    const fronts = shapes.map(({ ring }) => ring.slice(1, 3)).filter(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]) > 2.9)
    assert.equal(fronts.length, expected)
    let count = 0
    for (const { boxes, angle, x, z } of walls) {
      const c = Math.cos(angle), s = Math.sin(angle)
      for (const b of boxes.filter(b => b.h === 1.015 && b.y < 2)) {
        const left = b.x - b.w / 2 - .076, right = b.x + b.w / 2 + .076
        const meets = ([a, d], u) => Math.hypot(a - x - u * c + b.d * s, d - z - u * s - b.d * c) < .002
        assert.ok(fronts.some(([a, b]) => meets(a, left) && meets(b, right)))
        count++
      }
    }
    assert.equal(count, expected)
  }
})

test('the conduit at the west end of Gagarina 3 clears the lintels and the first balcony', () => {
  const { boxes, rods, length } = three.find(wall => wall.length < 14 && !wall.forward)
  const [a, b, radius = .026] = rods.find(([l, r]) => r[0] - l[0] > length - .1)
  const lintels = boxes.filter(b => b.h === .096 && b.y < 3)
  assert.equal(lintels.length, 3)
  assert.equal(a[1], b[1])
  assert.ok(lintels.every(l => a[1] - radius > l.y + l.h / 2))
  assert.ok(boxes.filter(slab).every(s => a[1] + radius < s.y - s.h / 2))
})

test('the three white enclosures by the shop keep lamplight above the cladding', () => {
  let count = 0
  for (const { boxes, photos } of walls) {
    for (const [key, , left, width, low, high, depth, , , glass] of photos) {
      if (key !== 318 || depth < 1) continue
      const bottom = high - (glass[1] + glass[3] / 2) * (high - low)
      assert.ok(boxes.some(b => b.w >= width && Math.abs(b.x - left - width / 2) < .001 && Math.abs(b.y - bottom) < .03))
      count++
    }
  }
  assert.equal(count, 3)
})

test('the washing at the end of Gagarina 1 hangs from the slab above', () => {
  const { boxes, rods } = walls.find(({ boxes }) => boxes.some(isPeg))
  const lines = rods.filter(([a, b]) => a[2] === .38 && b[2] === .38 && a[0] !== b[0])
  assert.equal(lines.length, 2)
  for (const [start, mid] of lines) {
    const [, hook] = rods.find(([a, b]) => a[0] === start[0] && a[1] === start[1] && b[1] > a[1])
    assert.ok(boxes.some(b => slab(b) && b.y === hook[1] && Math.abs(hook[0] - b.x) <= b.w / 2))
    assert.ok(mid[1] < start[1])
    const slope = (start[1] - mid[1]) / (start[0] - mid[0])
    for (const peg of boxes.filter(isPeg)) {
      if ((peg.x - mid[0]) * (start[0] - mid[0]) > 0)
        assert.ok(Math.abs(peg.y - mid[1] - (peg.x - mid[0]) * slope) < .001)
    }
  }
  assert.equal(boxes.filter(isPeg).length, 4)
})

const line = streetLine(town.roads), width = town.roads.find(([l]) => l === line)[1]
const fork = line[forkIndex(line)][1]
const away = (points, x, z) => Math.min(...points.slice(1).map((b, i) => {
  const a = points[i], dx = b[0] - a[0], dz = b[1] - a[1]
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)
}))

test('the trail to No. 4 clears the surveyed trunk between the driveways', () => {
  const [trail, width] = courtTrail
  assert.deepEqual(trail[0], [933.62, -35.7])
  assert.deepEqual(trail.at(-1), [918.62, -44.16])
  assert.ok(away(trail, 924.5, -40.1) > width / 2 + trunkRadius(12) + .2)
})

test('the rear walk below Yubileynaya 4 clears the utility pole by the steps', () => {
  const [trail, w] = hillPaths.find(([path]) => path[0][0] === 1120.2)
  assert.deepEqual(trail.at(-1), [1220.9, 8.35])
  // The visible tread includes both margins. Allow for the painted collar
  // on the pole and the same clearance as the walker.
  assert.ok(away(trail, ...utilityPoles[0]) > (w + .32) / 2 + .133 + .19)
})

test('trees, lamps, signs and the flower bed stand beside Gagarina, never on the asphalt', () => {
  const edge = (z) => z < fork ? half : width / 2
  for (const [x, z] of [...maples.map(([z, off]) => streetPoint(line, z, off)), ...lamps, ...humpSigns, childrenSign, ...bracedPole]) {
    const d = away(line, x, z)
    assert.ok(d > edge(z) + .25 && d < 12, [x, z, d])
  }
  const [x, z, r] = flowerBed
  assert.ok(away(line, x, z) - r > half + .3)
  assert.ok(mownLawn(x, z))
  // The lamp by the hall lights the road from across it.
  assert.equal(lamps.filter(([, , across]) => across).length, 1)
  for (const [z, off] of maples) assert.equal(off < 0, z !== -11.4, 'only one maple grows on the side of No. 5')
})

test('Gagarina has the photographed lamps in place of evenly spaced ones', () => {
  const sites = [...roadLampSites(town.roads)].filter(([x, z]) => away(line, x, z) < 9 && z < 29)
  assert.deepEqual(sites.map(([x, z]) => [x, z]).filter(([x, z]) => lamps.some(([a, b]) => a === x && b === z)), lamps.map(([x, z]) => [x, z]))
  // Each outreach points over the road it lights.
  for (const [x, z, a] of sites) {
    const head = [x + 2.26 * Math.sin(a), z - 2.26 * Math.cos(a)]
    assert.ok(away(line, ...head) < away(line, x, z) - 1.5, [x, z])
  }
})

test('the kerbs follow the asphalt, and the centre line stops at the fork', () => {
  for (const kerb of [streetKerb(line), lawnKerb(line), driveKerb(line)])
    for (const [x, z] of kerb) if (z < fork - 3) assert.ok(away(line, x, z) > half - .02, [x, z])
  assert.ok(streetKerb(line).filter(([, z]) => z > -141 && z < -112).every(([x, z]) => away(line, x, z) < half + .2))
  const strips = []
  assert.equal(gagarinaRoad(line, 'Другая улица', width, {}), false)
  assert.equal(gagarinaRoad(line, gagarina, width, { roads: 'roads', asphalt: 'asphalt', strip: (...a) => strips.push(a) }), true)
  const paved = strips.filter(([batch]) => batch === 'asphalt')
  assert.deepEqual(paved.map(([, , w]) => w), [half * 2, width])
  assert.deepEqual(paved[0][1].at(-1), paved[1][1][0])
  const painted = strips.filter(([, , w]) => w < .2).map(([, points]) => points.map(([, z]) => z))
  assert.ok(painted.length > 4 && painted.flat().every(z => z < fork))
  painted.sort((a, b) => a[0] - b[0]).reduce((end, dash) => (assert.ok(dash[0] > end + 1.5), dash.at(-1)), -Infinity)
})

test('a point across the street keeps its distance and side', () => {
  for (const z of [-160, -130, -40, 10]) {
    const [x, y, angle] = streetPoint(line, z), [a, b] = streetPoint(line, z, 4)
    assert.ok(Math.abs(Math.hypot(a - x, b - y) - 4) < 1e-9)
    assert.ok(new T.Vector2(a - x, b - y).dot(new T.Vector2(-Math.sin(angle), Math.cos(angle))) > 3.99)
  }
})
