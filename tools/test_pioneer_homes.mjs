import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { elevations } from '../src/frontage.js'
import { tiledBlock } from '../src/tiledBlock.js'
import { pioneerGable, pioneerHomes, pionerEaves } from '../src/pioneerHomes.js'

const town = JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url)))

function house(id, at = () => 0) {
  const [, ring] = town.buildings.find(([number]) => number === id)
  const sides = elevations(ring, town.architecture[id].entrances)
  return sides.map(side => {
    const { angle, x, z } = side, c = Math.cos(angle), s = Math.sin(angle)
    const world = ({ x: u, y, z: d }) => new Vector3(x + c*u - s*d, y, z + s*u + c*d)
    const boxes = [], faces = [], rods = []
    const panes = [], cladding = []
    class Batch {
      face(pts) {
        if (pts.every(p => p.z === -.12)) panes.push(pts)
        if (pts.every(p => p.z === 0)) cladding.push(pts)
      }
    }
    const home = pioneerHomes({
      tiled: tiledBlock({ Batch }), Batch, solid: { face: ps => faces.push(ps) }, steps: { add() {} },
      rod: (a, b) => rods.push([a, b]),
    })
    const handled = home.draw({
      id, sides, side, base: 0, eaves: pionerEaves.get(id) ?? 16,
      box: (...b) => boxes.push(b), local: (...p) => new Vector3(...p),
      image() {}, at, terrace() {}, shadow() {},
    })
    for (const [, , , w, h, d] of boxes) assert.ok(w > 0 && h > 0 && d > 0)
    return { ...side, boxes, faces, rods, world, handled, panes, cladding }
  })
}

test('the skirt of No. 10 turns both recessed corners without gaps and stays below the triple lights', () => {
  const walls = house(183583318)
  for (const [i, wall] of walls.entries()) {
    const next = walls[(i + 1) % walls.length]
    const apron = wall => wall.faces.find(([a, , b]) => a.z === .91 && b.z === .036)
    const slope = apron(wall), adjacent = apron(next)
    for (const [r, l] of [[1, 0], [2, 3]])
      assert.ok(wall.world(slope[r]).distanceTo(next.world(adjacent[l])) < .001)
    assert.ok(slope[1].x > slope[0].x && slope[2].y > slope[1].y)
    const panes = wall.boxes.filter(([, y, , , h]) => y > 8 && h > .8 && h < .85)
    if (wall.length < 15) assert.equal(panes.length, wall.length < 3 ? 0 : 6)
    if (wall.doors.length) assert.equal(panes.length, 12)
    for (const [x, y, , w, h] of panes)
      assert.ok(y - h / 2 >= slope[2].y && x > w / 2 && x + w / 2 < wall.length)
  }
})

test('the four lower windows and cellar hatches on No. 10 leave both staircases clear', () => {
  const front = house(183583318).find(wall => wall.doors.length)
  const sills = front.boxes.filter(([, y, , , , d]) => y < 6 && d > .26 && d < .27)
  const lower = sills.filter(([, y]) => y < 2)
  assert.equal(lower.length, 4)
  assert.equal(sills.length, 9)
  const hatches = front.boxes.filter(([, y, , w, h]) => y < 1 && w > 1.8 && h > 1)
  assert.equal(hatches.length, 2)
  for (const {u} of front.doors)
    for (const [x, , , w] of [...lower, ...hatches]) assert.ok(Math.abs(u - x) > w / 2 + 1.55)
})

test('both sides of each flight at No. 10 reach the slope and support the rails', () => {
  const at = (x, d) => -.008 * x - .013 * d
  const { boxes, faces, rods, doors } = house(183583318, at).find(w => w.doors.length)
  for (const { u } of doors) {
    const steps = boxes.filter(([x, , , w]) => x === u && w === 2.095)
    for (const sign of [-1, 1]) {
      const edge = u + sign * 1.55
      const sides = faces.filter(ps => ps.every(p => Math.abs(p.x - edge) < .001))
      assert.equal(sides.length, 2)
      for (const [a, b] of sides) for (const p of [a, b]) assert.ok(p.y < at(p.x, p.z))
      assert.ok(sides[0][3].z === 0 && sides[1][2].z > steps[0][5])
      for (const [, y, , , h, d] of steps)
        assert.ok(rods.some(([a, b]) => Math.abs(a.x - u - sign * .98) < .001 &&
          Math.abs(a.z - d) < .001 && a.y <= y + h / 2 && b.y > y + .8))
    }
  }
})

test('No. 12 has nine street windows, two on the end and boarded gables up to the ridge', () => {
  const walls = house(183583315)
  const front = walls.find(wall => wall.doors.length)
  const end = walls.find(wall => wall.angle > 1.9)
  const sills = wall => wall.boxes.filter(([, , , w, h, d]) => w > 1.4 && h < .1 && d === .26)
  assert.equal(sills(front).length, 9)
  assert.equal(sills(end).length, 2)
  for (const [u, y, , w] of sills(front))
    if (y < 3) assert.ok(Math.abs(u - front.doors[0].u) > 1 + w / 2)
  const width = end.length, rise = 1.75
  let area = 0
  pioneerGable({
    local: (...p) => new Vector3(...p), box() {}, eaves: 0, width, rise, x: 0, out: -1,
    solid: { face(points, _, uv, indices) {
      for (let i = 0; i < indices.length; i += 3) {
        const [a, b, c] = indices.slice(i, i + 3).map(j => points[j].clone())
        area += b.sub(a).cross(c.sub(a)).length() / 2
      }
    } },
  })
  assert.ok(Math.abs(area - (width + .98) * rise / 2) < 1e-6)
})

test('the two colours of cladding meet on the continuous balcony at No. 14', () => {
  const walls = house(183583321)
  const front = walls.find(wall => wall.doors.length)
  const skin = front.boxes.filter(([, y, d, w]) => d > 1.6 && y > 4.8 && y < 5 && w > 3)
  const [a, b] = skin.filter(([, , , , h]) => h > 1)
  assert.notEqual(a[6], b[6])
  assert.ok(Math.abs(a[0] + a[3] / 2 - b[0] + b[3] / 2) < 1e-6)
  for (const x of [a[0] - a[3] / 2, b[0] + b[3] / 2])
    assert.ok(front.boxes.some(([u, y, d, , h, depth]) =>
      Math.abs(x - u) < 1e-6 && y > 4.8 && h > 1 && d - depth / 2 <= 0 && d + depth / 2 > 1.69))
  const outer = front.faces.filter(points => points.every(p => p.y < 2.6 && p.z > .15))
  assert.equal(outer.length, 5)
  assert.ok(outer.flat().every(p => p.y > .22 && p.z < 1.45))
})

test('No. 3 has five three-light frames on the grey end only, clear of the feeder and cabinet', () => {
  const walls = house(170846912).filter(wall => wall.handled)
  assert.equal(walls.length, 1)
  const [{ boxes, rods, length }] = walls
  const frames = boxes.filter(([, , , w, h]) => w < .07 && h > 1.4)
  assert.equal(frames.length, 5 * 4)
  const levels = new Set(frames.map(([, y]) => y))
  assert.equal(levels.size, 5)
  for (const y of levels) {
    const row = frames.filter(([, v]) => v === y)
    assert.equal(row.length, 4)
    assert.ok(row.every(([x]) => x > length / 2 && x < length - 2))
  }
  assert.ok(rods.some(([a, b]) => a.x > length - 1 && b.y > 16))
  assert.ok(boxes.every(([x, , , w]) => x - w / 2 >= 0 && x + w / 2 <= length))
})

test('recessed panes fit the entire opening and the plaster stops at the jambs on every side', () => {
  for (const [id, count] of [[183583318, 43], [183583315, 23], [183583321, 26], [170846912, 5]]) {
    let lights = 0
    for (const { length, panes, faces, cladding, handled } of house(id)) {
      if (!handled) continue
      let area = 0
      for (const [a, , b] of cladding) area += (b.x - a.x) * (b.y - a.y)
      for (const [a, , b] of panes) {
        lights++
        assert.ok(a.x > 0 && a.x < b.x && b.x < length && a.y < b.y)
        for (const [l, , r] of cladding)
          assert.ok(l.x >= b.x || r.x <= a.x || l.y >= b.y || r.y <= a.y)
        const jambs = [a.x, b.x].map(x => faces.find(pts =>
          pts.every(p => p.x === x) && pts.some(p => p.z === 0) && pts.some(p => p.z === -.12 && p.y === b.y)))
        assert.ok(jambs.every(Boolean))
        const foot = Math.min(...jambs[0].map(p => p.y))
        assert.ok(foot === a.y || (id === 183583318 && foot === 4.63) || (id === 183583321 && foot === 4.3595))
        area += (b.x - a.x) * (b.y - foot)
      }
      const height = id === 170846912 ? 16 - .91 : pionerEaves.get(id) - .865
      assert.ok(Math.abs(area - length * height) < .0001)
    }
    assert.equal(lights, count, String(id))
  }
})
