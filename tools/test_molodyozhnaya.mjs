import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import {
  molodyozhnaya, route, half, streetLength, spot, along, asphaltFrom, kerbs, pavements, railings, lamps, signs, trunks, bump, zebras, trails, gapPath,
  playground, meadow, meadowTrees, rocks, gate, wicket, schoolFence, greenhouse, onMeadow, onStreet, trodden, streetObstacles,
} from '../src/molodyozhnayaPlan.js'
import { molodyozhnayaFences, molodyozhnayaRoad } from '../src/molodyozhnayaStreet.js'
import { schoolHomes } from '../src/schoolHomes.js'
import { elevations } from '../src/frontage.js'
import { annexeId, schoolAnnexe } from '../src/schoolAnnexe.js'
import { roadLampSites } from '../src/lampPosts.js'
import { sampler } from '../src/paving.js'
import { walker } from '../src/walk.js'

const read = (name) => readFileSync(new URL(`../public/geo/${name}`, import.meta.url))
const town = JSON.parse(read('town.json')), raw = read('height.bin')
const H = sampler(new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)))
const V = (x, y, z) => new T.Vector3(x, y, z)
const clear = (x, z) => Math.min(...town.roads.flatMap(([line, width]) => line.slice(1).map((b, i) => {
  const a = line[i], dx = b[0] - a[0], dz = b[1] - a[1]
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)))
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - width / 2
})))

test('the plan follows the mapped street, and the houses stand behind the pavement', () => {
  assert.ok(town.roads.some(([line, , , name]) => name === molodyozhnaya && JSON.stringify(line) === JSON.stringify(route)))
  for (const s of [5, 60, 120, 180, 226]) for (const off of [-9, 0, 4, 8]) {
    const back = along(...spot(s, off))
    assert.ok(Math.hypot(back[0] - s, back[1] - off) < .7, [s, off, back])
  }
  const east = town.buildings.filter(([id]) => [175525465, 175525469, 183583319, 183583311].includes(id))
  for (const [, ring] of east) for (const [x, z] of ring) assert.ok(along(x, z)[1] > 7.9)
})

test('nothing stands on the road, on a drive or in a doorway', () => {
  for (const [s, off] of [...lamps, ...signs.map(({ s, off }) => [s, off]), ...trunks]) {
    const [x, z] = spot(s, off)
    assert.ok(clear(x, z) > .1 && !trodden(x, z), [s, off, clear(x, z)])
  }
  for (const [x, z] of [...meadowTrees, ...rocks]) assert.ok(clear(x, z) > 1, [x, z])
  const spaced = [...roadLampSites(town.roads)].filter(([x, z]) => { const [s, off] = along(x, z); return s > 4 && s < streetLength - 8 && Math.abs(off) < 5 })
  assert.deepEqual(spaced, [])
})

test('kerbs run along the asphalt and stop at the drives and the apron', () => {
  for (const kerb of kerbs) for (const [s, off] of kerb) assert.ok(Math.abs(off) > half && s > asphaltFrom, [s, off])
  const closed = (s, side) => kerbs.some((kerb) => { const near = kerb.filter(([, off]) => off * side > 0 && off * side < 3.7).map(([t]) => t); return near.length > 1 && s >= Math.min(...near) && s <= Math.max(...near) })
  for (const s of [70, 110, 155, 200]) assert.ok(closed(s, 1) && closed(s, -1), s)
  for (const [s, side] of [[95, 1], [139, 1], [181.5, 1], [134, -1], [178, -1]]) assert.ok(!closed(s, side), [s, side])
  for (const { from, to, off } of railings) for (const s of [from, to]) {
    assert.ok(Math.abs(off) > half + .3)
    assert.ok(pavements.some((p) => p.off * off > 0 && s > p.from && s < p.to), [s, off])
  }
})

test('the road is laid once, and the map paths under the pavements are replaced', () => {
  const strips = [], batch = () => ({ vertices: [], uv: [], colours: [], index: [] }), asphalt = batch()
  const kit = { roads: batch(), asphalt, gravel: batch(), footway: 'footway', strip: (...a) => strips.push(a), H }
  assert.equal(molodyozhnayaRoad(route, 'Другая улица', 5.8, kit), false)
  assert.equal(molodyozhnayaRoad(route, molodyozhnaya, 5.8, kit), true)
  const paint = strips.filter(([, , w]) => w === .12)
  assert.ok(paint.length > 14)
  assert.ok(paint.every(([, points]) => points.every(([x, z]) => Math.abs(along(x, z)[0] - bump.s) > .5 && zebras.every((c) => Math.abs(along(x, z)[0] - c.s) > c.long / 2))))
  assert.ok(asphalt.vertices.length > 300 && asphalt.vertices.every(Number.isFinite), 'the sports ground is paved')
  const paths = town.roads.filter(([line, w]) => w === 1.55 && molodyozhnayaRoad(line, '', w, kit))
  assert.equal(paths.length, 4)
})

test('the meadow lies between the sports ground and the school drive', () => {
  assert.ok(onMeadow(975, -330) && !onMeadow(985, -285) && !onMeadow(1012, -360))
  for (const [x, z] of meadow) assert.ok(clear(x, z) > .5, [x, z, clear(x, z)])
  assert.ok(playground.every(([x, z]) => !onMeadow(x, z)) && onStreet(983, -285) && trodden(983, -285))
  // It climbs steadily from the road, as in the view of July 2022.
  const climb = [1008, 985, 965, 945].map((x) => H(x, -312))
  for (let i = 1; i < climb.length; i++) assert.ok(climb[i] > climb[i - 1] - .4, climb.join())
  assert.ok(climb[3] - climb[0] > 2 && climb[3] - climb[0] < 5, climb.join())
})

test('the annexe closes its mapped outline, with windows to the street and doors to the drive', () => {
  const ring = town.buildings.find(([id]) => id === annexeId)[1], faces = { brick: [], solid: [], tops: [] }, boxes = []
  const batch = (list) => ({ face: (points, colour, uv, index = [0, 1, 2, 0, 2, 3]) => list.push({ points, index }) })
  const frame = (x, y, z, a) => ({
    local: (u, v, w) => V(u, v, w).applyAxisAngle(V(0, 1, 0), -a).add(V(x, y, z)),
    box: (u, v, w, ...size) => boxes.push([V(u, v, w).applyAxisAngle(V(0, 1, 0), -a).add(V(x, y, z)), ...size]),
  })
  schoolAnnexe(ring, { H, frame, brick: batch(faces.brick), solid: batch(faces.solid), tops: batch(faces.tops), rod() {}, Color: T.Color })
  for (const { points, index } of Object.values(faces).flat()) assert.ok(points.every((p) => Number.isFinite(p.x + p.y + p.z)) && Math.max(...index) < points.length)
  const [roof] = faces.tops, area = (list) => Math.abs(list.reduce((n, [x, z], i) => { const [X, Z] = list[(i + 1) % list.length]; return n + x * Z - X * z }, 0)) / 2
  let sum = 0
  for (let i = 0; i < roof.index.length; i += 3) {
    const [a, b, c] = roof.index.slice(i, i + 3).map((k) => roof.points[k]), up = b.clone().sub(a).cross(c.clone().sub(a)).y / 2
    assert.ok(up > 0)
    sum += up
  }
  assert.ok(Math.abs(sum - area(ring)) < .5, [sum, area(ring)])
  const side = ring.findIndex(p => p[0] === 991.8)
  const [x, z] = ring[side], [X, Z] = ring[(side + 1) % ring.length]
  const depth = p => ((p.z - z) * (X - x) - (p.x - x) * (Z - z)) / Math.hypot(X - x, Z - z)
  const panes = faces.solid.filter(({ points }) => points.every(p => Math.abs(depth(p) + .135) < 1e-6))
  assert.equal(panes.length, 4)
  for (const { points } of panes) {
    const centre = points[0].clone().lerp(points[2], .5)
    const cast = new T.Ray(centre, V(-(Z - z), 0, X - x).normalize())
    for (const { points: p } of faces.brick) {
      assert.ok(!cast.intersectTriangle(p[0], p[1], p[2], false, V()))
      assert.ok(!cast.intersectTriangle(p[0], p[2], p[3], false, V()))
    }
  }
  const ramp = faces.solid.find(({ points: [a, b, c] }) => a.distanceTo(b) > 3 && a.y !== b.y && c.y > b.y)
  const [a, b, c, d] = ramp.points
  assert.equal(c.y, d.y)
  assert.ok(c.y > a.y && c.y > b.y)
  for (const p of [a, b]) assert.ok(Math.abs(p.y - H(p.x, p.z) - .03) < 1e-6)
})

test('fences leave the wicket and the way to the sports ground open', () => {
  const rods = [], nets = []
  molodyozhnayaFences({ H, V, rod: (a, b) => rods.push([a, b]), net: { face: (points) => nets.push(points) } })
  assert.ok(nets.length > 60 && nets.flat().every((p) => Number.isFinite(p.y)))
  assert.ok(Math.hypot(wicket[1][0] - wicket[0][0], wicket[1][1] - wicket[0][1]) > 1.1)
  assert.deepEqual(gate[1], wicket[0])
  assert.deepEqual(schoolFence[0][0], wicket[1])
  for (const { ring } of streetObstacles()) assert.ok(ring.length === 4 && ring.flat().every(Number.isFinite))
})

test('the street, both pavements, the sports ground, the meadow and the wicket can be walked', () => {
  const at = (...list) => list.map(([s, off]) => spot(s, off).slice(0, 2)), wayIn = [(wicket[0][0] + wicket[1][0]) / 2, (wicket[0][1] + wicket[1][1]) / 2]
  for (const way of [
    at([3, 0], [44, 0], [54, 4.05], [91, 4.05], [97, 4.2], [104, 4.05], [134, 4.05], [143, 4.05], [176, 4.05], [179, 0], [181, -4.3], [186, -4.3], [226, -4.3]),
    [...at([88, 0]), ...gapPath, [984, -284], [990.6, -293], [992.4, -298], ...at([137, -4], [137, 0])],
    [...at([137, 0]), [1002.6, -305.8], ...trails[0].slice(1)],
    trails[1], trails[1].toReversed(),
    [...at([178, 0], [178, -5.6]), [1019.4, -346.4], wayIn, [1014, -349], [1003, -352], [998, -360]],
  ]) {
    const [x, z] = way[0], s = { mode: 'walk', season: 0, x, z, yaw: 0, pitch: 0 }, p = walker(town, s, true, H)
    p.reset()
    for (const [x, z] of way.slice(1)) {
      for (let i = 0; i < 1200 && Math.hypot(s.x - x, s.z - z) > .5; i++) {
        s.yaw = Math.atan2(s.x - x, s.z - z)
        p.step(.05, 0, -1, true)
      }
      assert.ok(Math.hypot(s.x - x, s.z - z) <= .5, `stopped at ${s.x.toFixed(1)},${s.z.toFixed(1)} before ${x.toFixed(1)},${z.toFixed(1)}`)
    }
  }
  const p = walker(town, {}, true, H)
  for (const [x, z] of [greenhouse, rocks[0]]) assert.ok(p.start(x, z, 0).error, [x, z])
})

test('the barrel hood and iron ring fit the first entrance of Molodyozhnaya 5', () => {
  const [id, outline] = town.buildings.find(([n]) => n === 175525469)
  const { doors, length: L } = elevations(outline, town.architecture[id].entrances).find(side => side.doors.length)
  const faces = [], tubes = [], entries = []
  schoolHomes({
    id, L, doors, local: V, eaves: 7.38, entry: u => entries.push(u), tube: (...args) => tubes.push(args),
    box() {}, shadow() {}, brickWindow() {}, solid: { face(points) { faces.push(points) } },
  }, { add() {} })
  assert.deepEqual(entries, doors.map(d => d.u))
  const roof = faces.filter(points => points.some(p => p.z < .02) && points.some(p => p.z > 1))
  assert.equal(roof.length, 12)
  const end = Math.max(...roof[0].map(p => p.z))
  const lip = faces.filter(points => points.every(p => p.z === end))
  assert.equal(lip.length, roof.length)
  const ring = tubes.filter(([, , r]) => r === .016)
  assert.equal(ring.length, 12)
  const centre = ring.reduce((sum, [[x]]) => sum + x, 0) / ring.length
  assert.ok(Math.abs(centre - doors[0].u) < .001)
  for (const [i, [, b]] of ring.entries()) assert.ok(V(...b).distanceTo(V(...ring[(i + 1) % ring.length][0])) < .001)
  const braces = tubes.filter(([a, b]) => a[2] < .12 && b[2] >= 1 && b[1] - a[1] > .4)
  assert.equal(braces.length, 2)
  assert.ok(braces.every(([[x]]) => Math.abs(x - centre) > .9))
})
