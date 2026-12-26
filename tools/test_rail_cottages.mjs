import assert from 'node:assert/strict'
import test from 'node:test'
import { streetProps } from '../src/streetProps.js'
import { railCottages } from '../src/railCottages.js'
import { byTracks, gardenHouses } from '../src/railPlots.js'
import { stationPaths } from '../src/stationGardens.js'
import { toLine } from '../src/highway.js'
import { railHomes } from '../src/railHomes.js'

const house = byTracks[0], cottages = [house, ...gardenHouses]
const H = () => 0
const { frame } = streetProps(null, H, [])
const batch = () => {
  const faces = []
  return { faces, face: (points, tint, uv) => faces.push({ points, tint, uv }) }
}
const boards = batch(), brick = batch(), solid = batch(), roofs = [], boxes = [], flues = []
const panes = batch(), attributes = {}, material = { userData: {} }
railCottages({
  scene: {}, surface: () => ({}),
  Batch: class {
    face(...args) { panes.face(...args) }
    finish() { return { material, geometry: { setAttribute(key, a) { attributes[key] = a } } } }
  },
  H, brick, solid, tops: { flues }, frame(...args) {
    const f = frame(...args)
    return { ...f, box: (u, h, v, w, dy, d) => boxes.push({ centre: f.local(u, h, v), w, dy, d }) }
  },
  garageBatches: { boards, stone: batch(), metal: batch(), cover: (...points) => roofs.push(points.slice(0, 3)) },
  rod() {}, cable() {}, strip() {}, gravel: { vertices: [], colours: [], uv: [], index: [] },
  roadLookup: { blocked: () => true }, plants: { trees: [] },
})

// Restore the local coordinates of a wall in the flat test yard.
const local = (site, { x, y, z }) => [
  (x - site.x) * Math.cos(site.a) + (z - site.z) * Math.sin(site.a), y + .09,
  (z - site.z) * Math.cos(site.a) - (x - site.x) * Math.sin(site.a),
]
const near = (x, y) => Math.abs(x - y) < 1e-5

test('both station house windows are set into openings in the boarding', () => {
  const front = boards.faces.map(({ points }) => points.map(p => local(house, p)))
    .filter(row => row.length === 4 && row.every(([, , z]) => near(z, house.d / 2)))
  const lights = panes.faces.map(({ points }) => points.map(p => local(house, p)))
    .filter(row => row.every(([, , z]) => near(z, house.d / 2 - .097)))
  assert.equal(lights.length, 2)
  for (const [[left, bottom], , [right, top]] of lights) {
    assert.ok(near(Math.abs((left + right) / 2), 1.52) && near(right - left, 1.76))
    assert.ok(near(bottom, .97) && near(top, 2.33))
    assert.ok(!front.some(([[l, low], , [r, high]]) => l < right - .001 && left < r - .001 && low < top - .001 && bottom < high - .001))
  }
})

test('station house windows carry a single room across the bars and use all four curtain patterns', () => {
  assert.equal(panes.faces.length, 4 * cottages.length + 1)
  assert.equal(material.userData.homeWindows, 'house')
  assert.equal(attributes.room.count, panes.faces.length * 4)
  assert.equal(attributes.roomAspect.count, attributes.room.count)
  assert.equal(new Set(panes.faces.map(f => f.uv[1])).size, 4)
  for (let i = 0; i < attributes.room.count; i += 4) {
    // The narrow 84 cm rear sashes can light up but cannot show a full silhouette.
    const [a, b, , d] = panes.faces[i / 4].points
    const width = a.distanceTo(b)
    assert.ok(near(attributes.roomAspect.getX(i), width < .85 ? 0 : width / a.distanceTo(d)))
    for (let j = 1; j < 4; j++) assert.equal(attributes.room.getZ(i), attributes.room.getZ(i + j))
  }
})

test('the door sill stops before the path and its hood drains away above the approach', () => {
  const [line, width] = stationPaths.cottage
  const step = boxes.find(({ w, dy }) => near(w, 1.29) && near(dy, .176))
  const [u, , v] = local(house, step.centre)
  assert.ok(near(v, 2.2) && step.centre.y - step.dy / 2 < 0)
  assert.ok(toLine(line, ...house.point(u - step.d / 2, v)) > width / 2)
  const [a, b, c] = roofs.find(([p]) => Math.hypot(p.x - line[0][0], p.z - line[0][1]) < 1.1)
  assert.ok(a.y > 2.24 && a.y === b.y && c.y > a.y)
  assert.ok(local(house, a)[0] < local(house, c)[0])
})

test('boarded gables reach both roof peaks and each vent has four sloping louvres', () => {
  const gables = boards.faces.filter(({ points }) => points.length === 3)
  assert.equal(gables.length, cottages.length * 2)
  for (const [i, { points, uv }] of gables.entries()) {
    const site = cottages[Math.floor(i / 2)]
    assert.ok(near(points[2].y, site.eave + site.rise - .09))
    assert.ok(uv.length === 6 && uv.every(Number.isFinite))
  }
  const blades = solid.faces.filter(({ points: [a, b, c] }) => near(a.distanceTo(b), .42) && c.y < b.y)
  assert.equal(blades.length, 4 * cottages.length)
})

test('the smoke starts inside the mouth of every fitted chimney', () => {
  assert.equal(flues.length, cottages.length)
  const openings = solid.faces.filter(f => f.tint === 0x211e1c)
  assert.equal(openings.length, flues.length)
  for (const [i, { points }] of openings.entries()) {
    const centre = points[0].clone().lerp(points[2], .5)
    assert.ok(near(centre.x, flues[i].x) && near(centre.z, flues[i].z))
    assert.ok(near(flues[i].y, centre.y + .172))
  }
})

test('each chimney has four flashed sides meeting the pitch and level brick courses', () => {
  const skirts = solid.faces.filter(f => f.tint === 0x585758)
  assert.equal(skirts.length, 4 * cottages.length)
  for (const [i, { points }] of skirts.entries()) {
    const site = cottages[Math.floor(i / 4)]
    for (const p of points.slice(0, 2)) {
      const [x, h] = local(site, p), level = site.eave + site.rise * (1 - 2 * x / site.w)
      assert.ok(h < level && level - h < .02)
    }
    const wall = brick.faces[i]
    assert.ok(near(wall.points[0].y, points[3].y) && near(wall.points[1].y, points[2].y))
    assert.equal(wall.uv.length, 8)
  }
})

test('No. 7 keeps all three end-wall dishes and their receiver arms clear of the masonry', () => {
  const tubes = [], wall = batch()
  railHomes({ id: 138475042, L: 13.086, eaves: 6.8, forward: true, rect() {}, wall() {}, tile() {},
    at: () => 0, box() {}, shadow() {}, local: (...p) => p, solid: wall, tube: (...t) => tubes.push(t) })
  const mounts = tubes.filter(([, , r]) => r === .032)
  assert.equal(mounts.length, 3)
  assert.ok(mounts.every(([a, b]) => a[2] < .1 && b[2] > .3))
  const arms = tubes.filter(([, , r]) => r === .014)
  assert.equal(arms.length, 3)
  for (const [a, b] of arms) {
    assert.ok(wall.faces.some(({ points }) => points.some(p => p.every((n, i) => near(n, a[i])))))
    assert.ok(tubes.some(([from, to, r]) => r === .037 && from.every((n, i) => near(n, b[i])) && to[2] < b[2]))
  }
})

test('the high dish at No. 52 has a mast fixed below the roof edge', () => {
  const tubes = []
  railHomes({ id: 223392936, L: 33, eaves: 6.98, doors: [], rect() {}, tile() {}, box() {}, pipe() {},
    image() {}, local: (...p) => p, solid: batch(), tube: (...t) => tubes.push(t) })
  const [base, top] = tubes.find(([, , r]) => r === .029)
  assert.ok(base[1] < 6.8 && top[1] > 7 && base[2] > .15)
  assert.ok(tubes.some(([a, b]) => a[2] < .1 && b.every((n, i) => near(n, base[i]))))
})
