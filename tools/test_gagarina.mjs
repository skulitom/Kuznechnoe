import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { courtTrail } from '../src/gagarinaCourt.js'
import { gagarina, half, forkIndex, streetLine, streetPoint, maples, lamps, flowerBed, humpSigns, childrenSign, mownLawn, bracedPole } from '../src/gagarinaPlan.js'
import { gagarinaRoad, streetKerb, driveKerb, lawnKerb } from '../src/gagarinaStreet.js'
import { roadLampSites } from '../src/lampPosts.js'
import { hillPaths } from '../src/lookout.js'
import { utilityPoles } from '../src/novostroyekAscent.js'
import { trunkRadius } from '../src/woodFloorPlan.js'

const town = JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url)))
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
