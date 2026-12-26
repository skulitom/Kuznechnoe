import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { sampler } from '../src/paving.js'
import { transformerHouses, serviceBooths } from '../src/transformerHouse.js'
import { readTown } from './townData.mjs'

test('the three brick booths have supported sills and spouts discharging above the lane', () => {
  const town = readTown(), data = readFileSync(new URL('../public/geo/height.bin', import.meta.url))
  const H = sampler(new Int16Array(data.buffer, data.byteOffset, data.length / 2))
  const footings = [], spouts = [], vents = []
  class Batch { face() {} finish() {} }
  const frame = (x, y, z, angle) => {
    const c = Math.cos(angle), s = Math.sin(angle)
    const local = (u, h, d) => new Vector3(x + c * u - s * d, y + h, z + s * u + c * d)
    function box(u, h, d, w, height, depth, color) {
      if (color !== 0x84796b) return
      for (const k of [-1, 1]) {
        const v = local(u + k * w / 2, h - height / 2, d + depth / 2)
        assert.ok(v.y < H(v.x, v.z))
      }
      footings.push([w, height])
    }
    return { local, box }
  }
  transformerHouses(town.buildings, {
    frame, H, Batch, surface() {}, garageBatches: { stone: new Batch(), metal: new Batch(), cover() {} },
    apron: { vertices: [], uv: [], colours: [], index: [] },
    rod(a, b, r) { if (r === .052 && b.y < H(b.x, b.z) + 2) spouts.push(b.y - H(b.x, b.z)) },
    solid: { face(pts, colour) { if (colour === 0x788883) vents.push(pts) } },
  })
  assert.equal(footings.length, serviceBooths.size * 3)
  assert.equal(spouts.length, serviceBooths.size * 2)
  assert.ok(spouts.every(h => h > .14 && h < .21))
  assert.equal(vents.length, serviceBooths.size * 11 * 7)
  for (const [a, b, c] of vents) assert.ok(c.y > b.y && a.y === b.y && a.distanceTo(b) > .6)
})
