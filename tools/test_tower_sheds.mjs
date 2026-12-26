import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { shed, huts } from '../src/waterTowerPlan.js'
import { hutWork } from '../src/waterTower.js'
import { sampler } from '../src/paving.js'
import { readHeights } from './townData.mjs'

const H = sampler(readHeights())
const roofs = [], faces = [], boxes = []
const V = (x, y, z) => new Vector3(x, y, z)
hutWork({
  V, H, rod() {}, solid: { face: points => faces.push(points) }, tops: { face: points => roofs.push(points) },
  frame(x, y, z, a) {
    const local = (u, h, d) => V(x + u * Math.cos(a) - d * Math.sin(a), y + h, z + u * Math.sin(a) + d * Math.cos(a))
    return { laid() {}, box: (...b) => boxes.push({ local, b }) }
  },
})

test('the two sloped roofs and six pairs of pitched sheets have closed eaves and verges', () => {
  assert.equal(roofs.length, 2 + 2 * huts.length)
  for (const sheet of roofs)
    for (const [i, a] of sheet.entries()) {
      const b = sheet[(i + 1) % 4]
      const joined = p => p.includes(a) && p.includes(b)
      const ridge = roofs.some(p => p !== sheet && p.some(v => v.equals(a)) && p.some(v => v.equals(b)))
      if (ridge) continue
      const edge = faces.find(joined)
      assert.ok(edge)
      for (const point of [a, b])
        assert.ok(edge.some(v => v.x === point.x && v.z === point.z && v.y < point.y - .04))
    }
})

test('the boarded doors clear the bank at both jambs and sit below the eaves', () => {
  const leaves = boxes.filter(({ b: [, , , w, , d] }) => w === 1.03 && d === .055)
  assert.equal(leaves.length, 1 + huts.length)
  const sites = [[shed.x, shed.z, shed.wide, shed.deep, shed.high], ...huts]
  for (const [i, { local, b: [u, mid, d, , h] }] of leaves.entries()) {
    const [x, z, width, deep, height] = sites[i]
    assert.ok(Math.abs(u) + .53 < width / 2)
    assert.ok(mid + h / 2 < H(x, z) + height)
    const levels = [-.45, .45].map(k => {
      const p = local(u + k, 0, deep / 2)
      return H(p.x, p.z)
    })
    assert.ok(Math.abs(mid - h / 2 - Math.max(...levels)) < .01 && d > deep / 2)
  }
})
