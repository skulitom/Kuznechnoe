import assert from 'node:assert/strict'
import test from 'node:test'
import { eastGrade } from '../src/eastRidge.js'
import { storeFronts, storeRow } from '../src/eastStores.js'
import { toLine } from '../src/highway.js'
import { sampler } from '../src/paving.js'
import { roofField } from '../src/roofWalk.js'
import { solidHouses } from '../src/solidHouses.js'
import { streetProps } from '../src/streetProps.js'
import { readHeights, readTown } from './townData.mjs'

const town = readTown(), raw = readHeights()
eastGrade(raw, town)
const H = sampler(raw), props = streetProps(null, H, [])
const plots = town.buildings.filter(([id]) => id === 621990887 || (id >= 621990907 && id <= 621990912))
const solids = solidHouses(plots, H)
const sills = roofField()
const rows = plots.map(([id, ring]) => {
  const ramps = [], roofs = [], aprons = [], doors = [], boxes = [], caps = []
  const gravel = { vertices: [], index: [], uv: [], colours: [], outline: points => aprons.push(points) }
  const frame = (...args) => {
    const f = props.frame(...args)
    return { ...f, box(u, y, v, w, h, d) { boxes.push({ centre: f.local(u, y, v), w, h, d }) } }
  }
  const garageBatches = {
    cover: (...p) => roofs.push(p.slice(0, 3)), sills,
    stone: { face(points, tint) { if (tint === 0x978e82) ramps.push(points) } },
    metal: { face(points, tint, uv) { if (uv[1] === .003) doors.push(points) } },
  }
  storeRow(id, ring, { H, frame, garageBatches, gravel, rod(a, b, radius) {
    if (radius === .188) caps.push([a, b])
  } })
  return { id, front: storeFronts(id, ring)[0], roofs, aprons, ramps, doors, boxes, caps }
})

test('the seven inner garage rows have 55 pairs of gates with level sills and open aprons', () => {
  assert.equal(rows.length, 7)
  assert.equal(rows.reduce((n, row) => n + row.front.count, 0), 55)
  for (const { id, front, doors, ramps, aprons } of rows) {
    assert.equal(doors.length, 2 * front.count, id)
    assert.equal(ramps.length, front.count, id)
    for (const [x, z] of aprons.flat()) for (const [line, width] of town.roads)
      assert.ok(toLine(line, x, z) > width / 2, id)
    for (const [i, [a, b, d, c]] of ramps.entries()) {
      assert.equal(a.y, c.y)
      for (const leaf of doors.slice(2 * i, 2 * i + 2))
        assert.ok(Math.abs(leaf[0].y - a.y - .036) < .001)
      for (const p of [b, d]) assert.ok(Math.abs(p.y - H(p.x, p.z) - .053) < .001)
      for (const tri of [[a, b, d], [a, d, c]]) {
        const p = tri[0].clone().add(tri[1]).add(tri[2]).multiplyScalar(1 / 3)
        assert.ok(Math.abs(p.y - sills.height(p.x, p.z)) < .001)
        assert.ok(p.y > H(p.x, p.z) + .039, id)
      }
    }
  }
})

test('openings fit below the roof and the visibility limit stays below the lowest sheet', () => {
  for (const { id, front, roofs, doors, boxes, caps } of rows) {
    const low = Math.min(...roofs.flat().map(p => p.y))
    assert.ok(solids.find(b => b.id === id).top < low, id)
    assert.equal(boxes.filter(b => b.w === .49 && b.h === .209).length, front.count)
    assert.equal(caps.length, Math.floor((front.count + 2) / 4))
    for (const [cap] of caps) {
      const supports = boxes.filter(b => b.w === .021 && b.centre.distanceTo(cap) < .13)
      assert.equal(supports.length, 2)
      assert.ok(supports.every(b => b.centre.y + b.h / 2 >= cap.y))
    }
    for (const [, , head] of doors) {
      const roof = roofs.find(([a, b]) => {
        const u = head.clone().sub(a).dot(b.clone().sub(a)) / a.distanceToSquared(b)
        return u > 0 && u < 1
      })
      // Above the gates are a 20 cm lintel and a conduit 18 cm below the roof.
      assert.ok(roof && head.y + .40 < roof[0].y, id)
    }
  }
})
