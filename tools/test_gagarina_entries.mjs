import assert from 'node:assert/strict'
import test from 'node:test'
import { tiledBlock } from '../src/tiledBlock.js'
import { eastHomes, easternHeights } from '../src/eastHomes.js'
import { elevations } from '../src/frontage.js'
import { fittings } from '../src/masonry.js'
import { readTown } from './townData.mjs'

const town = readTown(), id = 166152622
const [, ring] = town.buildings.find(b => b[0] === id)
const skip = () => {}, near = (a, b) => Math.abs(a - b) < .0001
const assets = Object.fromEntries(['schoolwork', 'terraces', 'endwall', 'eastwork', 'school', 'courtwork', 'concrete_wall_004', 'town']
  .map(key => [key, { image: { width: 4096, height: 3072 } }]))
const atlas = fittings(() => ({}), assets, town.buildings, town.architecture)
const east = eastHomes(null, assets, skip, { add: skip }, tiledBlock({ Batch: class { face() {} } }))

const walls = elevations(ring, town.architecture[id].entrances).map(side => {
  const boxes = [], images = []
  const wall = {
    ...side, id, L: side.length, base: 0, eaves: easternHeights.get(id), numberTile: atlas.ids.get(id),
    local: (...p) => p, shadow: skip, terrace: skip, bricks: { face: skip }, solid: { face: skip },
    // Round the highest apron on the entrance side up to 11 cm.
    at: () => .11,
    box: (u, y, d, w, h, depth) => boxes.push({ u, y, w, h, front: d + depth / 2 }),
    image: (tile, u, y, w, h, d = .048) => images.push({ tile, u, y, w, h, d }),
  }
  east.decorate(wall)
  return { ...side, boxes, images }
})

test('all six stairways have four framed windows above the canopy, centred on the mapped door', () => {
  const { doors, images, boxes } = walls.find(side => side.doors.length)
  assert.equal(doors.length, 6)
  for (const { u } of doors) {
    const stairs = images.filter(p => p.tile === 5 && near(p.u, u))
    assert.equal(stairs.length, 4)
    const canopy = boxes.filter(b => near(b.u, u) && b.front > 1).map(b => b.y + b.h / 2)
    assert.ok(canopy.length)
    for (const { y, w, h, d } of stairs) {
      for (const side of [-1, 1])
        assert.ok(boxes.some(b => near(b.u - side * b.w / 2, u + side * w / 2) &&
          near(b.y, y + h / 2) && near(b.h, h) && b.front > d))
      const sill = boxes.find(b => near(b.u, u) && near(b.y + b.h / 2, y) && b.w > w && b.front > d)
      assert.ok(sill && sill.y - sill.h / 2 > Math.max(...canopy))
    }
  }
})

test('the only address plate faces Solnishko and clears the gable windows', () => {
  const plaques = walls.flatMap(side => side.images.filter(p => p.tile >= 32).map(p => ({ ...p, side })))
  assert.equal(plaques.length, 1)
  const { tile, u, w, y, h, d, side } = plaques[0]
  assert.equal(tile, atlas.ids.get(id))
  assert.equal(side.x, 1175)
  assert.ok(u + w / 2 < side.length && u - w / 2 > side.length - 1.6)
  assert.ok(side.boxes.some(b => near(b.u, u) && near(b.y, y + h / 2) && b.front < d && b.w > w))
})
