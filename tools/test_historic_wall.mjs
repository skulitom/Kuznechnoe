import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { elevations } from '../src/frontage.js'
import { historicWall, oldHouses, oldFinish, longHouse } from '../src/pionerskaya.js'
import { tiledBlock } from '../src/tiledBlock.js'
import { reveal } from '../src/tiledPlan.js'

const town = JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url)))

function wall(side, id) {
  const windows = [], paint = [], patches = [], boxes = []
  class Batch {
    face(points, tint, uv) {
      if (points.every(p => p.z === -reveal)) {
        const [a, , b] = points
        windows.push({ u: (a.x + b.x) / 2, left: a.x, right: b.x, sill: a.y, head: b.y, uv })
      }
    }
  }
  const tiled = tiledBlock({ Batch })
  historicWall({
    id, side, x: side.x, z: side.z, tiled, floor: .56, eaves: 6.96, pitch: 2.96,
    local: (u, y, d) => new Vector3(u, y, d), shadow() {}, rod() {},
    box: (...args) => boxes.push(args),
    lime: { face(points) { paint.push(points) } },
    solid: { face(points) { if (points.length === 9) patches.push(points) } },
  })
  return { windows, paint, patches, boxes }
}

for (const id of oldHouses) test('Pionerskaya ' + town.buildings.find(b => b[0] === id)[5] +
  ' has a continuous plaster face around the windows, paired vents and raised landing lights', () => {
  const [, ring] = town.buildings.find(([key]) => key === id)
  let total = 0, vents = 0, hoods = 0
  for (const side of elevations(ring, town.architecture[id].entrances)) {
    if (side.doors.length) assert.equal(oldFinish.get(id).doors.length, side.doors.length)
    const { paint, patches, windows, boxes } = wall(side, id)
    let area = 0
    for (const [a, , b] of paint) area += (b.x - a.x) * (b.y - a.y)
    for (const { u, left, right, sill, head, uv } of windows) {
      total++
      area += (right - left) * (head - sill)
      for (const points of [...paint, ...patches]) {
        assert.ok(points.every(p => p.x <= left) || points.every(p => p.x >= right)
          || points.every(p => p.y <= sill) || points.every(p => p.y >= head))
      }
      const seat = boxes.find(([x, y, , w, h]) => x === u && Math.abs(y + h / 2 - sill) < 1e-6 && w > right - left)
      assert.ok(seat && seat[2] - seat[5] / 2 <= -reveal && seat[2] + seat[5] / 2 > 0)
      if (right - left < .5) {
        vents++
        assert.ok(Math.abs(uv[2] - uv[0]) < .1, 'a single light fits in the narrow frame')
      }
    }
    assert.ok(Math.abs(area - side.length * (6.96 - .585)) < 1e-6)
    for (const door of side.doors) {
      const over = windows.filter(w => Math.abs(w.u - door.u) < .01)
      assert.equal(over.length, 1)
      assert.ok(over[0].sill - .07 > 3.45 + .022, 'the sill clears the pipe')
    }
    hoods += boxes.filter(([, , , , , , colour]) => colour === 0x79524a).length
  }
  assert.equal(vents, 8)
  assert.equal(total, id === longHouse ? 50 : 33)
  assert.equal(hoods, id === longHouse ? 2 : 0)
})
