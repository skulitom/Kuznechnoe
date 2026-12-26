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
  const boxes = [], rods = [], landings = [], faces = [], prints = []
  const home = westHomes(new Scene(), { brickwork: new Texture({ width: 3072, height: 2880 }) },
    (...args) => rods.push(args), { add: (...args) => landings.push(args) })
  assert.ok(home.decorate({
    ...side, id, L, at, base, eaves: 1.04 + floors * 2.96,
    local: (...p) => new Vector3(...p), solid: { face: p => faces.push(p) },
    box: (...args) => boxes.push(args), image: (...args) => prints.push(args), shadow() {}, terrace() {},
  }))
  const { geometry } = home.finish()
  for (const attr of Object.values(geometry.attributes)) assert.ok(attr.array.every(Number.isFinite))
  for (const [, , , w, h, d] of boxes) assert.ok(w > 0 && h > 0 && d > 0)
  return { boxes, rods, landings, faces, prints, geometry, side, base, at }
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
