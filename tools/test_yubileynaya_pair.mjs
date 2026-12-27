import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { elevations, windowBays } from '../src/frontage.js'
import { lowHouse, lowPair } from '../src/yubileynayaPair.js'
import { tiledBlock } from '../src/tiledBlock.js'
import { readTown } from './townData.mjs'

const town = readTown()
const floor = .56, pitch = 2.96, eaves = 6.96
const close = (a, b) => Math.abs(a - b) < 1e-6

for (const id of lowPair) {
  const [, ring, , , , no] = town.buildings.find(b => b[0] === id)
  test('Yubileynaya ' + no + ' has distinct balcony thresholds, landing windows and unbroken brickwork', () => {
    let panes = 0, leaves = 0, landings = 0
    for (const side of elevations(ring, town.architecture[id].entrances)) {
      const { length: L, x, z } = side
      const boxes = [], windows = [], brick = []
      class Batch {
        face(pts) {
          if (pts.every(p => p.z < 0)) windows.push(pts)
        }
      }
      const house = lowHouse({
        id, x, z, L, floor, pitch, eaves, tiled: tiledBlock({ Batch }),
        local: (...p) => new Vector3(...p), shadow() {}, solid: { face() {} },
        bricks: { face: pts => brick.push(pts) }, box: (...args) => boxes.push(args),
      })
      let area = 0
      for (const { u, stair, balcony, span } of windowBays(side, { id })) {
        for (let i = stair ? 1 : 0; i < 2; i++) {
          const onBalcony = balcony && i === 1
          const width = stair ? 1.19 : onBalcony ? 2.13 : 1.58
          const sill = floor + i * pitch + (stair ? -.28 : .84)
          house.window({ u, i, stair, onBalcony, width, sill, height: stair ? 1.25 : 1.59 })
          if (stair) landings++
          if (!onBalcony) continue
          const slab = floor + pitch + .02, deck = slab + .147 / 2
          const leaf = width * .35
          const door = u - (width - leaf) / 2
          assert.ok(boxes.some(([x,y,,w,h]) => close(x, door) && close(w, leaf)
            && close(y - h / 2, deck) && close(y + h / 2, sill)))
          house.enclosure(u, slab, span, 1.059)
          leaves++
          area += (sill - deck) * leaf
        }
      }
      house.finish()
      for (const [l, , r] of [...windows, ...brick]) {
        assert.ok(r.x > l.x && r.y > l.y)
        area += (r.x - l.x) * (r.y - l.y)
      }
      for (const [a, , b] of windows) {
        assert.ok(a.z < -.1)
        assert.ok(brick.every(([l, , r]) => r.x <= a.x || l.x >= b.x || r.y <= a.y || l.y >= b.y))
      }
      assert.ok(close(area, L * (eaves - .585)))
      panes += windows.length
    }
    assert.deepEqual({ panes, leaves, landings }, { panes: 50, leaves: 8, landings: 2 })
  })
}
