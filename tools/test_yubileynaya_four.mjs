import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { easternHeights, rect } from '../src/eastHomes.js'
import { elevations } from '../src/frontage.js'
import { panels } from '../src/projection.js'
import { yubileynaya } from '../src/yubileynaya.js'
import { readTown } from './townData.mjs'

const town = readTown(), id = 75039773
const [, ring] = town.buildings.find(b => b[0] === id)
const art = panels(new T.Scene(), new T.Texture({ width: 1200, height: 980 }))
const noop = () => {}, near = (a, b) => Math.abs(a - b) < .0001
const sides = elevations(ring, town.architecture[id].entrances).map(side => {
  const boxes = [], rods = [], sheets = []
  const forward = Math.cos(side.angle) > 0
  yubileynaya({
    ...side, L: side.length, forward, eaves: easternHeights.get(id), base: 0, at: () => -.3,
    rect, local: (...p) => p, image: noop, shadow: noop, terrace: noop,
    apron: { face: noop }, concrete: { face: noop }, solid: { face: points => sheets.push(points) },
    box: (...b) => boxes.push(b), tube: (...t) => rods.push(t),
  }, art, { add: noop })
  return { boxes, rods, sheets, east: side.length < 15 && forward, rear: side.length > 15 && forward }
})
const east = sides.find(s => s.east), rear = sides.find(s => s.rear)

test('the five storeys at No. 4 have room lighting inside the glass only', () => {
  const { material, geometry } = art.finish()
  assert.equal(material.userData.homeWindows, 'house')
  const { position, room, roomAspect } = geometry.attributes
  let windows = 0
  for (let i = 0; i < position.count; i++) {
    const pane = near(position.getZ(i), .077)
    assert.equal(roomAspect.getX(i) > 0, pane)
    assert.equal(room.getZ(i) > 0, pane)
    if (pane && near(room.getX(i), 0) && near(room.getY(i), 0)) {
      // One centre per sample. The same room spans the two sashes.
      windows++
      for (let j = i - 4; j <= i + 4; j++) assert.equal(room.getZ(j), room.getZ(i))
      assert.ok(room.getX(i + 1) > .5 && room.getY(i + 3) > .5)
    }
  }
  assert.equal(windows, 5 * (3 + 3 + 30 + 26))
})

test('each balcony has a threshold on the slab, a free door and a sill only under the fixed light', () => {
  for (const { boxes, east } of sides) {
    const slabs = boxes.filter(b => b[6] === 0xa19783 && b[5] > 1)
    assert.ok(slabs.length >= 4)
    for (const [u, y, , , h] of slabs) {
      const floor = y + h / 2
      const [x, low, , width, rise] = boxes.find(b => b[6] === 0x716b60 && Math.abs(b[0] - u) < .6 && Math.abs(b[1] - floor) < .1)
      assert.ok(Math.abs(low - rise / 2 - floor) < .001)
      assert.equal(x < u, east)
      const sill = boxes.find(b => b[5] === .226 && Math.abs(b[0] - u) < .6 && Math.abs(b[1] - floor - .58) < .05)
      assert.ok(near(Math.abs(sill[0] - x), (sill[3] + width) / 2))
      for (const b of boxes.filter(b => b[6] === 0x573c34 || b[6] === 0x685444))
        assert.ok(Math.abs(x - b[0]) > (width + b[3]) / 2)
    }
  }
})

test('the pink washing is pegged to the supported line and the blue sheet folds over the hill-side rail', () => {
  assert.ok(sides.filter(s => s !== east && s !== rear).every(s => s.sheets.length === 0))
  const pegs = east.boxes.filter(b => b[6] === 0xd1ad73)
  assert.equal(pegs.length, 2)
  const pink = east.sheets.flat()
  for (const [x, y, z] of pegs) {
    const [arm, knot] = east.rods.find(([, b]) => near(b[0], x) && near(b[2], z))
    assert.ok(arm[1] > knot[1] && Math.abs(knot[1] - y) < .02)
    assert.ok(east.rods.some(([a, b]) => a[2] < .04 && b.every((v, i) => near(v, arm[i]))))
    assert.ok(pink.some(p => near(p[0], x) && Math.abs(p[1] - y) < .02 && Math.abs(p[2] - z) < .05))
  }
  const blue = rear.sheets.flat(), top = Math.max(...blue.map(p => p[1]))
  const [, , depth] = rear.boxes.find(b => b[3] > 2 && b[4] === .038 && Math.abs(top - b[1] - b[4] / 2) < .004)
  assert.ok(blue.some(p => p[2] < depth && p[1] < top - .2))
  assert.ok(blue.some(p => p[2] > depth && p[1] < top - 1.7))
})
