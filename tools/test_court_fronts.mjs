import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Scene, Texture, Vector3 } from 'three'
import { courts, sadovayaId } from '../src/courts.js'
import { tiledBlock } from '../src/tiledBlock.js'
import { reveal } from '../src/tiledPlan.js'
import { elevations } from '../src/frontage.js'

const town = JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url)))
function facade(id, choose = wall => wall.doors.length) {
  const [, ring] = town.buildings.find(([n]) => n === id)
  const wall = elevations(ring, town.architecture[id].entrances).find(choose)
  const boxes = [], rods = [], landings = [], faces = []
  const panes = [], plaster = []
  class Batch {
    face(points) {
      if (points.every(p => p.z === -reveal)) panes.push(points)
    }
  }
  const scene = new Scene()
  const home = courts(scene, { courtwork: new Texture({ width: 3072, height: 3840 }) },
    (a, b, r) => rods.push([a, b, r]), { add: (...args) => landings.push(args) })
  const eaves = home.heights.get(id)
  assert.ok(home.decorate({
    ...wall, id, L: wall.length, base: 0, eaves, local: (...xyz) => new Vector3(...xyz),
    box: (...args) => boxes.push(args), solid: { face: points => faces.push(points) },
    tiled: tiledBlock({ Batch }), concrete: { face: points => plaster.push(points) },
    at: () => 0, image() {}, shadow() {}, terrace() {},
  }))
  const { geometry } = home.finish()
  for (const { array } of Object.values(geometry.attributes)) assert.ok(array.every(Number.isFinite))
  for (const [, , , w, h, d] of boxes) assert.ok(w > 0 && h > 0 && d > 0)
  return { boxes, rods, landings, faces, geometry, wall, eaves, panes, plaster }
}

test('Sadovaya 3 has one recessed pane per opening and plaster meets all four returns', () => {
  for (const [i, count] of [16, 4, 12, 4].entries()) {
    const { wall, eaves, plaster, panes, faces } = facade(sadovayaId, (_, j) => j === i)
    assert.equal(panes.length, count)
    let area = 0
    for (const [a, , b] of [...plaster, ...panes]) {
      assert.ok(b.x > a.x && b.y > a.y)
      area += (b.x - a.x) * (b.y - a.y)
    }
    assert.ok(Math.abs(area - (eaves - .585) * wall.length) < 1e-6)
    for (const [a, , b] of panes) {
      assert.ok(plaster.every(([l, , r]) => r.x <= a.x || l.x >= b.x || r.y <= a.y || l.y >= b.y))
      const returns = faces.filter(pts => pts.some(p => p.z === 0) && pts.some(p => p.z === -reveal)
        && pts.every(p => a.x <= p.x && p.x <= b.x && a.y <= p.y && p.y <= b.y))
      assert.equal(returns.length, 4)
    }
  }
})

test('the shop keeps both fanlights and its signs, and the restored windows line up with the rooms above', () => {
  const { boxes, eaves, geometry, panes } = facade(sadovayaId)
  const { position, roomAspect } = geometry.attributes
  assert.equal(roomAspect, undefined, 'the printed signs do not receive room lights')
  const sills = boxes.filter(([, , , , h, d]) => h < .1 && d === .266)
  assert.equal(sills.length, 12)
  for (const [x, y] of sills) {
    assert.ok(panes.some(([a, , b]) => Math.abs((a.x + b.x) / 2 - x) < .01 && Math.abs(a.y - y - .037) < .01))
    if (y < 3) assert.ok(sills.some(([u, v]) => v > 4 && Math.abs(u - x) < .09))
  }
  const bars = boxes.filter(([, y, z, w, h]) => y < eaves && z < 0 && w > .8 && h < .1)
  assert.equal(bars.length, 2)
  for (const [x, y] of bars) {
    assert.ok(boxes.some(([u, v, z, , h]) => z < 0 && u === x && h > .9 && Math.abs(v + h / 2 - y) < .01))
  }
  for (const x of [.86, 1.46, 4.03, 5.23]) {
    const edge = []
    for (let j = 0; j < position.count; j++)
      if (position.getZ(j) > .07 && Math.abs(position.getX(j) - x) < .53) edge.push(position.getY(j))
    assert.ok(edge.length >= 4 && Math.max(...edge) - Math.min(...edge) > .29)
  }
  assert.equal(boxes.filter(([, y, , w, , d]) => y > eaves + 1 && w > 1.4 && d > 2).length, 3)
})

test('the railway trellises stand on the landing and the rungs end at the inclined post', () => {
  const { boxes, rods, landings } = facade(171779352)
  assert.equal(landings.length, 3)
  for (const [centre, , , , level] of landings) for (const k of [-1, 1]) {
    const upright = rods.filter(([a, , r]) => Math.abs(a.x - centre.x - k * .964) < .001 && r === .037)
    assert.equal(upright.length, 4)
    assert.ok(upright.every(([a, b]) => a.y === level && b.y > level + 2.2))
    const [foot, head] = upright.at(-1)
    const rungs = rods.filter(([a, , r]) => a.x === foot.x && r === .027)
    assert.equal(rungs.length, 5)
    for (const [, b] of rungs)
      assert.ok(b.distanceTo(foot.clone().lerp(head, (b.y - foot.y) / (head.y - foot.y))) < .001)
  }
  const [u, , , w] = boxes.find(([, , , , h]) => h === .359)
  const sills = boxes.filter(([, , , , h, d]) => h === .075 && d === .211)
  assert.ok(sills.every(([x, , , width]) => x - width / 2 > u + w / 2))
})

const garden = wall => !wall.doors.length && wall.length > 16

function checkBalconyDoors(boxes, count) {
  const doors = boxes.filter(([, , , w, h]) => w === .827 && h > 2)
  assert.equal(doors.length, count)
  for (const [u, y, , w, h] of doors) {
    const slab = boxes.find(([x, v, , width, depth, d]) =>
      d > 1 && depth === .149 && Math.abs(u - x) + w / 2 < width / 2 && Math.abs(y - h / 2 - v - depth / 2) < .01)
    assert.ok(slab, 'door meets the slab')
    assert.ok(!boxes.some(([x, v, z, width, height, d]) =>
      z < .2 && height < .1 && d > .17 && d < .24 && v > y - h / 2 + .1 && v < y && Math.abs(x - u) < (w + width) / 2 - .05),
      'no window sill across the doorway')
  }
}

test('No. 7 has open cream frames over the brown balcony boards and an open basement well', () => {
  const { boxes, geometry } = facade(58881420, garden)
  checkBalconyDoors(boxes, 8)
  const { roomAspect, position } = geometry.attributes
  assert.equal(roomAspect.array.filter(x => x > 0).length, 3 * 12 * 12)
  for (let i = 0; i < roomAspect.count; i++)
    if (roomAspect.getX(i)) assert.ok(position.getZ(i) < .05, 'only light the glass behind the boards')
  const end = facade(58881420, wall => wall.length < 16 && Math.cos(wall.angle) < 0)
  const [sheet] = end.faces
  assert.ok(sheet[0].y > sheet[1].y)
  assert.ok(end.boxes.every(([, y, , w, h]) => w < 3 || y + h / 2 < .6 || y - h / 2 > 1.2))
})

test('the trays at No. 9 rest on the projecting racks and the lean-to stands on two posts', () => {
  const { boxes, rods } = facade(58901616, garden)
  checkBalconyDoors(boxes, 8)
  const trays = boxes.filter(([, , , w, h]) => w === .71 && h === .202)
  assert.equal(trays.length, 6)
  for (const [x, y, z, w, h, d] of trays) {
    const supports = rods.filter(([a, b, r]) => r === .014 && Math.abs(x - a.x) < w / 2 &&
      Math.abs(y - h / 2 - a.y - r) < .01 && a.z < z - d / 2 && b.z > z + d / 2)
    assert.ok(supports.length >= 2)
  }
  const posts = rods.filter(([a, b, r]) => r === .023 && b.y - a.y > 1.5)
  assert.equal(posts.length, 2)
  for (const [, b] of posts) assert.ok(rods.some(([p, q, r]) => r === .019 &&
    p.clone().lerp(q, b.z / q.z).distanceTo(b) < .001))
})

test('No. 5 keeps nine lit landings separate from the flats and lamps clear of the canopies', () => {
  const { boxes, wall, geometry } = facade(58881419)
  const { room, position, roomAspect } = geometry.attributes
  checkBalconyDoors(boxes, 9)
  for (const { u } of wall.doors) {
    let lit = 0
    for (let i = 0; i < room.count; i++) if (Math.abs(position.getX(i) - u) < .4 && room.getZ(i) === 1) {
      lit++
      assert.equal(roomAspect.getX(i), 0)
    }
    assert.equal(lit, 3 * 9)
    const [, canopy] = boxes.find(([x, , , , , d]) => x === u && d === 1.69)
    const [, lamp] = boxes.find(([x, , , , , d]) => Math.abs(x - u) < 1 && d === .352)
    assert.ok(lamp > canopy + .6)
  }
})
