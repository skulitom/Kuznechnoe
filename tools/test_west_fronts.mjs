import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Scene, Texture, Vector3 } from 'three'
import { westHomes } from '../src/westHomes.js'
import { elevations } from '../src/frontage.js'
import { sampler } from '../src/paving.js'
import { twins } from '../src/westLayout.js'

const town = JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url)))
const H = sampler(new Int16Array(readFileSync(new URL('../public/geo/height.bin', import.meta.url)).buffer))

function facade(id, choose = side => side.doors.length) {
  const [, ring, , floors] = town.buildings.find(b => b[0] === id)
  const { entrances } = town.architecture[id]
  const side = elevations(ring, entrances).find(choose)
  const { length: L, angle, x, z } = side
  const levels = entrances.map(([i]) => H(...ring[i])).sort((a, b) => a - b)
  const base = levels[Math.floor(levels.length / 2)]
  const at = (u, d) => H(x + Math.cos(angle) * u - Math.sin(angle) * d,
    z + Math.sin(angle) * u + Math.cos(angle) * d) - base
  const boxes = [], rods = [], landings = [], faces = [], prints = [], rooms = []
  const home = westHomes(new Scene(), { brickwork: new Texture({ width: 3072, height: 2880 }) },
    (...args) => rods.push(args), { add: (...args) => landings.push(args) })
  assert.ok(home.decorate({
    ...side, id, L, at, base, eaves: 1.04 + floors * 2.96,
    local: (...p) => new Vector3(...p), solid: { face: p => faces.push(p) },
    box: (...args) => boxes.push(args), roomImage: (...args) => rooms.push(args), image: (...args) => prints.push(args), shadow() {}, terrace() {},
  }))
  const { geometry } = home.finish()
  for (const attr of Object.values(geometry.attributes)) assert.ok(attr.array.every(Number.isFinite))
  for (const [, , , w, h, d] of boxes) assert.ok(w > 0 && h > 0 && d > 0)
  return { boxes, rods, landings, faces, prints, rooms, geometry, side, base, at }
}

test('all six porches on Priozerskoye 14–18 clear the room windows and meet their mapped steps', () => {
  for (const id of twins) {
    const { geometry, side, base, landings, prints, faces } = facade(id)
    const { roomAspect, position, room } = geometry.attributes
    assert.equal(landings.length, 2)
    assert.equal(faces.filter(f => f.length === 4 && f[0].y > f[1].y).length, 2)
    for (const { u } of side.doors) {
      const [, , , , top] = landings.find(([p]) => p.x === u)
      const [, , y] = prints.find(([style, x]) => style === 21 && x === u)
      assert.ok(Math.abs(y + base - top) < .001)
      let stair = 0
      for (let i = 0; i < position.count; i++) {
        const dx = Math.abs(position.getX(i) - u)
        if (roomAspect.getX(i) > 0) assert.ok(dx > 1.34)
        if (room.getZ(i) === 1 && dx < .65) stair++
      }
      assert.equal(stair, 12)
    }
    assert.equal(roomAspect.array.filter(v => v > 0).length, 16 * 12)
  }
})

test('the three end walls have paired sills, with risers starting at all eighteen cabinet lids', () => {
  for (const id of twins) {
    const { boxes, rods, geometry } = facade(id, side => side.length < 16 && Math.cos(side.angle) > 0)
    const lids = boxes.filter(([, , , , h, d]) => h === .043 && d === .59)
    assert.equal(lids.length, 6)
    for (const [x, y] of lids) assert.ok(rods.some(([a, b]) => a.x === x && a.y === y && b.y > y))
    const sills = boxes.filter(([, , , , , d]) => d === .261)
    assert.equal(sills.length, 4)
    if (id === 34071611) {
      const { position: p } = geometry.attributes
      const patch = Array.from({ length: p.count }, (_, i) => i).filter(i => Math.abs(p.getZ(i) - .035) < .001)
      for (const [x, y, , width] of sills) if (y < 3) {
        const xs = patch.map(i => p.getX(i)).filter(a => Math.abs(a - x) < width / 2)
        assert.ok(Math.min(...xs) < x - .3 && Math.max(...xs) > x + .3)
      }
    }
  }
})

test('Vulkan keeps the two slopes off the salon and lights only the twenty upstairs rooms', () => {
  const { faces, geometry, rods, at, landings } = facade(38615526, side => side.length > 16 && Math.cos(side.angle) < 0)
  const roofs = faces.filter(f => f.length === 4 && f[0].y > 3.8)
  assert.equal(roofs.length, 2)
  for (const [a, b, c, d] of roofs) {
    assert.ok(a.y > b.y && d.y > c.y && c.x < 22.065)
    assert.ok(landings.some(([p]) => Math.abs(2 * p.x - a.x - c.x) < .001))
    const uprights = rods.filter(([p, q, r]) => p.x > a.x && p.x < c.x && r === .024 && q.y === c.y)
    assert.equal(uprights.length, 10)
    for (const [p] of uprights) assert.ok(p.y < at(p.x, p.z))
  }
  const { position, roomAspect, room } = geometry.attributes
  const rooms = new Map()
  for (let i = 0; i < position.count; i++) if (roomAspect.getX(i)) {
    const seed = room.getZ(i)
    if (!rooms.has(seed)) rooms.set(seed, [])
    rooms.get(seed).push([room.getY(i), position.getY(i)])
  }
  assert.equal(rooms.size, 20)
  for (const points of rooms.values()) {
    const [a, b] = points[0], [c, d] = points.at(-1)
    const centre = b - a * (d - b) / (c - a)
    assert.ok(Math.abs(centre - 5.61) < .1 || Math.abs(centre - 8.37) < .1)
  }
})

test('No. 11 has doors to the twelve balconies and a folded throw on just one upper rail', () => {
  const { boxes, rooms, geometry, rods, at } = facade(24877938, side => !side.doors.length && side.length > 16)
  assert.equal(rooms.length, 39)
  assert.ok(rooms.every(([i]) => i < 16))
  const doors = boxes.filter(([, , , , h]) => h === .763)
  assert.equal(doors.length, 12)
  for (const [x, y, , w, h] of doors) {
    const slab = boxes.find(([u, v, , width, thick]) =>
      thick === .139 && Math.abs(x - u) + w / 2 < width / 2 && Math.abs(y - h / 2 - v - thick / 2) < .01)
    assert.ok(slab)
  }
  const { position } = geometry.attributes
  const throwDepths = Array.from({ length: position.count }, (_, i) => i)
    .filter(i => position.getY(i) > 6.5).map(i => position.getZ(i))
  assert.ok(Math.min(...throwDepths) < 1 && Math.max(...throwDepths) > 1.23)
  const outlets = rods.filter(([, , r]) => r === .081)
  assert.equal(outlets.length, 2)
  for (const [, p] of outlets) assert.ok(Math.abs(p.y - at(p.x, p.z) - .21) < .001)
})

test('No. 17 keeps occupants off the stairs and fits the doors to all eighteen balcony slabs', () => {
  const { side, boxes, rooms, prints } = facade(58881418)
  assert.equal(rooms.length, 80)
  for (const { u } of side.doors) {
    assert.ok(rooms.every(([, x]) => Math.abs(x - u) > 1.5))
    assert.equal(prints.filter(([style, x]) => style < 8 && Math.abs(x - u) < .1).length, 3)
  }
  const slabs = boxes.filter(([, , , w, , d]) => w > 2.8 && d === 1.164)
  assert.equal(slabs.length, 18)
  for (const [u, v, , , thickness] of slabs) {
    const surface = v + thickness / 2
    assert.ok(boxes.some(([x, y, , w, h]) =>
      x < u && x > u - .88 && w > .6 && h > .74 && Math.abs(y - h / 2 - surface) < .003))
  }
})

test('No. 17 drains all four cellar hoods outward and clears the ground below the six pipe bends', () => {
  const { at, faces, rods, rooms } = facade(58881418)
  const hoods = faces.filter(f => f.length === 4)
  assert.equal(hoods.length, 4)
  for (const [a, b, c, d] of hoods) {
    const u = (a.x + d.x) / 2
    const sill = Math.min(...rooms.filter(([, x]) => Math.abs(u - x) < .01).map(([, , y]) => y))
    assert.ok(Number.isFinite(sill) && sill > a.y && a.y > b.y && d.y > c.y)
    assert.ok(c.x - b.x <= 1.68 + .001 && b.z > 1 && b.z <= 1.23)
    for (const p of [b, c]) assert.ok(p.y > at(p.x, p.z))
  }
  const outlets = rods.filter(([, , r]) => r === .091)
  assert.equal(outlets.length, 6)
  for (const [bend, end] of outlets) {
    assert.ok(rods.some(([a, b]) => a.equals(bend) && b.y > 11))
    assert.ok(bend.y > end.y && end.y - at(end.x, end.z) > .2)
  }
})
