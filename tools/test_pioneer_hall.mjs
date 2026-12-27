import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Texture, Vector3 } from 'three'
import { pioneerHall } from '../src/pioneerGreen.js'
import { sampler } from '../src/paving.js'
import { streetProps } from '../src/streetProps.js'
import { readHeights, readTown } from './townData.mjs'

const data = readTown()
const boxes = [], faces = [], rods = [], scene = new Scene()
const frame = x => ({
  local: (u, y, z) => Object.assign(new Vector3(u, y, z), { wall: x }),
  box: (...b) => boxes.push([x, ...b]),
})
pioneerHall({
  frame, data, scene, H: () => 0, assets: { pioner13: new Texture({ width: 1500, height: 1000 }) },
  solid: { face: points => faces.push(points) }, tops: { face() {} }, rod: (a, b) => rods.push([a, b]),
})

test('both wings have high lights, with two banks of inclined louvres flanking the narrow right door', () => {
  const lights = faces.filter(pts => pts.every(p => p.y > 7 && p.z > 0))
  assert.equal(lights.length, 25)
  for (const [a, b] of lights) {
    for (const p of [a, b]) assert.ok(boxes.some(([wall, x, y, z, w, h, d]) =>
      wall === p.wall && w < .05 && Math.abs(x - p.x) < .001 && y - h / 2 < p.y && z - d / 2 < p.z && z + d / 2 > p.z))
  }
  const right = boxes.filter(([x]) => x === 1327.7)
  const [, u, , , width] = right.find(([, , , , , h]) => h === 2.96)
  const folds = faces.filter(pts => pts.every(p => p.wall === 1327.7 && p.y < 3.1 && p.z > 0))
  assert.equal(folds.length, 16)
  for (const [a, b, c] of folds) {
    assert.ok(a.y < c.y && a.z > c.z)
    assert.ok(b.x < u - width / 2 || a.x > u + width / 2)
  }
})

test('each gate has a continuous folded sheet from its kick plate to the overhead track', () => {
  const front = boxes.filter(([x]) => x === 1312.7)
  const plates = front.filter(([, , , , , h]) => h === .088)
  assert.equal(plates.length, 10)
  const [, x, top, out, width, height, depth] = front.find(([, , y, , w]) => w > 13 && y > 2.5 && y < 2.65)
  const gates = faces.filter(([p, , q]) => p.wall === 1312.7 && q.y === 2.58)
  for (const [, u, y, z, w, h, d] of plates) {
    const panels = gates.filter(([p]) => Math.abs(p.x - u) < w / 2)
    assert.equal(panels.length, 9 * 4 + 2)
    for (const [a, b, c, e] of panels) {
      for (const p of [a, b])
        assert.ok(p.y > y - h / 2 && p.y < y + h / 2 && Math.abs(p.z - z) < d / 2)
      for (const p of [c, e])
        assert.ok(Math.abs(x - p.x) < width / 2 && Math.abs(top - p.y) < height / 2 && Math.abs(out - p.z) < depth / 2)
      assert.ok(a.y === b.y && c.y === e.y && c.y - a.y > 2)
    }
    const ribs = panels.slice(0, -2)
    for (const [i, [a, b]] of ribs.entries()) {
      assert.ok(b.x > a.x)
      if (i) assert.ok(a.distanceTo(ribs[i - 1][1]) < 1e-6)
    }
  }
})

test('all five thresholds and the right step reach the sloping drive without burying a door', () => {
  const H = sampler(readHeights()), props = streetProps(new Scene(), H, [])
  let count = 0
  pioneerHall({
    data, scene: new Scene(), H, assets: { pioner13: new Texture({ width: 1500, height: 1000 }) },
    solid: { face() {} }, tops: { face() {} }, rod() {},
    frame(x, floor, z, angle) {
      const { local } = props.frame(x, floor, z, angle)
      function box(u, y, offset, w, h, d) {
        if (d !== .39 && d !== .58) return
        count++
        for (const k of [-.5, 0, .5]) {
          const p = local(u + k * w, y, offset + d / 2)
          const ground = H(p.x, p.z)
          assert.ok(p.y - h / 2 < ground && p.y + h / 2 > ground)
        }
      }
      return { local, box }
    },
  })
  assert.equal(count, 6)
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
