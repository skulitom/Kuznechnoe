import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { houses as almaz } from '../src/almazPlan.js'
import { houses as gardens } from '../src/gardenStreetsPlan.js'
import { houses as shkolnaya } from '../src/shkolnayaPlan.js'
import { homes, wings } from '../src/tsentralnayaHomesPlan.js'
import { village } from '../src/villageHouses.js'

function build(h, porches = []) {
  const boards = [], solid = [], sheets = [], masonry = [], boxes = []
  const frame = (x, y, z, a) => {
    const c = Math.cos(a), s = Math.sin(a)
    return { local: (u, v, w) => new Vector3(x + c * u - s * w, y + v, z + s * u + c * w), box: (...p) => boxes.push(p) }
  }
  class Batch { face() {} }
  const { house, lean, stone } = village({
    H: () => 0, frame, Batch, rod() {},
    solid: { face: (points, colour) => solid.push({ points, colour }) }, tops: new Batch(),
    garageBatches: { boards: { face: (points, colour, uv) => boards.push({ points, uv }) }, cover: (a, b, c) => sheets.push([a, b, c]) },
  }, () => .5)
  stone.face = (points, colour, uv) => masonry.push({ points, uv })
  const built = house(h)
  for (const porch of porches) lean(built, porch)
  return { boards, solid, sheets, masonry, boxes }
}

test('the porches at 14 Tsentralnaya have level decking and a post at each end of the handrail', () => {
  const house = homes.fourteen
  for (const wing of wings.filter(w => w.of === 'fourteen' && w.open)) {
    const { boxes } = build(house, [wing])
    const edge = wing.out - .08
    const posts = boxes.filter(([, , v, , h]) => v === edge && h > 2)
    const [u, , , span] = boxes.find(([, y, v]) => v === edge && y === .944)
    for (const x of [u - span / 2, u + span / 2])
      assert.ok(posts.some(([a]) => Math.abs(a - x) < .001))
    if (wing.side === 'front') assert.ok(posts.at(-1)[0] - (u + span / 2) > 1)
    const planks = boxes.filter(([, , , w, h]) => w === wing.to - wing.from && h === .044)
    assert.ok(planks.length >= 12)
    assert.ok(planks.every(([, y, , , h]) => Math.abs(y + h / 2 - .07) < .001))
    assert.ok(Math.abs(planks.at(-1)[2] + planks.at(-1)[5] / 2 - wing.out) < .005)
  }
})

test('each planned stove stack enters its roof and has a recessed flue within its cap', () => {
  for (const h of [...shkolnaya, ...almaz, ...gardens, ...Object.values(homes)]) {
    const { masonry, solid } = build(h)
    const ridge = h.foot + h.eave + h.rise
    const brick = masonry.filter(({ points }) => points.some(p => p.y > ridge))
    assert.equal(brick.length, (h.chimneys?.length ?? 0) * 4)
    for (const [u, v] of h.chimneys ?? []) {
      const [x, z] = h.point(u, v)
      const radius = p => Math.hypot(p.x - x, p.z - z)
      const sides = brick.filter(({ points }) => points.every(p => radius(p) < .4))
      assert.equal(sides.length, 4)
      const slope = h.knee ? (h.rise - h.knee[1]) / (h.d / 2 - h.knee[0]) : h.rise * 2 / h.d
      for (const { points, uv } of sides) {
        assert.ok(points[0].y < ridge - slope * (Math.abs(v) + .28))
        assert.ok(uv.filter((_, i) => i % 2 === 0).every(x => x > 1 / 3 && x < 2 / 3))
      }
      const flue = solid.filter(({ points }) => points.every(p => radius(p) < .17) && points.some(p => p.y > ridge + .9))
      assert.equal(flue.length, 4)
      for (const { points } of flue) assert.ok(points.some(p => p.y < ridge + .7))
    }
  }
})

test('damp stays at the foot of each wall, below the gables and the roofs of porches', () => {
  const streets = [...shkolnaya, ...almaz, ...gardens, ...Object.values(homes)]
  for (const h of streets) {
    const { boards } = build(h, wings.filter(wing => homes[wing.of] === h))
    for (const { points, uv } of boards) {
      for (const [i, point] of points.entries()) {
        const v = uv[2 * i + 1]
        assert.ok(v >= 0 && v < 1, 'board picture wrapped on house ' + h.id)
        if (points.length === 3 || point.y > 2) assert.ok(v > 100 / 640, 'damp near the eaves of house ' + h.id)
      }
    }
  }
})

test('the painted boards meet at the bend of the roof of Tsentralnaya No. 10', () => {
  const h = homes.ten, { solid } = build(h)
  const toEnd = p => (p.x - h.x) * Math.cos(h.a) + (p.z - h.z) * Math.sin(h.a) - h.w / 2
  const boards = solid.filter(({ points }) => points.every(p => toEnd(p) > h.over))
  assert.equal(boards.length, 4)
  for (const { points: [a, b, c, d] } of boards) {
    const width = b.clone().sub(a).normalize()
    for (const corner of [c, d]) assert.ok(Math.abs(corner.clone().sub(a).cross(width).length() - .14) < 1e-6)
    if (b.y < h.eave + h.rise) assert.ok(boards.some(({ points }) => points[0].equals(b) && points[3].equals(c)))
  }
})

test('both skylights behind Shkolnaya No. 1 clear the crests of the sloping roof sheets', () => {
  const h = shkolnaya.find(h => h.lights)
  const { solid, sheets } = build(h)
  const [a, b, c] = sheets.find(([a, b, c]) => b.clone().sub(a).cross(c.clone().sub(a)).y > 0 && c.y - a.y > 2)
  const across = b.clone().sub(a).normalize(), up = c.clone().sub(a)
  const normal = across.clone().cross(up).normalize()
  const windows = solid.filter(face => face.colour === 0x39454c)
  assert.equal(windows.length, 2)
  for (const [i, { points }] of windows.entries()) {
    const centre = new Vector3()
    for (const p of points) {
      const relative = p.clone().sub(a)
      const distance = relative.dot(normal)
      assert.ok(distance > .042 && distance < .12)
      centre.addScaledVector(relative, .25)
    }
    assert.ok(Math.abs(centre.dot(across) - h.w / 2 - h.over - h.lights[i]) < 1e-6)
    assert.ok(Math.abs(centre.dot(up) / up.lengthSq() - .53) < 1e-6)
  }
})
