import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Scene, Texture, Vector3 } from 'three'
import { pioneerHall } from '../src/pioneerGreen.js'

const data = JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url)))
const boxes = [], faces = [], rods = [], scene = new Scene()
const frame = x => ({
  local: (u, y, z) => new Vector3(u, y, z),
  box: (...b) => boxes.push([x, ...b]),
})
pioneerHall({
  frame, data, scene, H: () => 0, assets: { pioner13: new Texture({ width: 1500, height: 1000 }) },
  solid: { face: points => faces.push(points) }, tops: { face() {} }, rod: (a, b) => rods.push([a, b]),
})

test('both wings have high lights, with two banks of inclined louvres flanking the narrow right door', () => {
  const lights = faces.filter(pts => pts.every(p => p.y > 7 && p.z > 0))
  assert.equal(lights.length, 25)
  const right = boxes.filter(([x]) => x === 1327.7)
  const [, u, , , width] = right.find(([, , , , , h]) => h === 2.96)
  const folds = faces.filter(pts => pts.every(p => p.y < 3.1 && p.z > 0))
  assert.equal(folds.length, 16)
  for (const [a, b, c] of folds) {
    assert.ok(a.y < c.y && a.z > c.z)
    assert.ok(b.x < u - width / 2 || a.x > u + width / 2)
  }
})

test('the canopy braces meet the two horizontal edges and the photo stays on the sloped fascia', () => {
  const braces = rods.filter(([a]) => a.z > 2)
  assert.equal(braces.length, 26)
  for (const p of braces.flat()) {
    assert.ok(boxes.some(([, x, y, z, w, h, d]) =>
      Math.abs(p.x - x) <= w / 2 && Math.abs(p.y - y) <= h / 2 && Math.abs(p.z - z) <= d / 2))
  }
  assert.equal(scene.children.length, 1)
  const { position } = scene.children[0].geometry.attributes
  for (let i = 0; i < position.count; i++)
    assert.ok(Math.abs(position.getZ(i) - .186 * (position.getY(i) - 3.62)) < 1e-5)
})
