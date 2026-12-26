import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Scene, Vector3 } from 'three'
import { sampler } from '../src/paving.js'
import { schoolLane, serviceSills, shed } from '../src/schoolLane.js'
import { streetProps } from '../src/streetProps.js'
import { batchesFor } from '../src/townBatch.js'
import { readHeights } from './townData.mjs'

const H = sampler(readHeights()), scene = new Scene(), props = streetProps(scene, H, [])
const [x, z, angle] = shed, ground = H(x, z), { local } = props.frame(x, ground, z, angle)
const Batch = batchesFor(H), metal = new Batch(), stone = new Batch()
let roof
schoolLane({
  ...props, H, garageBatches: { metal, stone, cover(a, b, c) { roof = [a, c] } },
  grass() {}, shade() {}, clump() {}, pad() {}, random: () => .5,
  plants: { flowers: [], meadow: [] }, roadLookup: { blocked: () => true },
})
props.finish()
metal.finish(scene)
stone.finish(scene)
const meshes = scene.children.filter(o => o.isMesh)
const hit = (a, b) => new Raycaster(a, b.sub(a).normalize()).intersectObjects(meshes)[0]?.distance

test('the service row ends close against the pitched sheets and turn back to the brick', () => {
  const [front, back] = roof
  for (const s of [-1, 1]) for (const t of [.1, .5, .9]) {
    const y = front.y + t * (back.y - front.y) - ground, d = 3.34 * (1 - 2 * t)
    const out = hit(local(s * 9, y - .035, d), local(0, y - .035, d))
    assert.ok(out > 1.08 && out < 1.12)
    const under = local(s * 7.8, y - .5, d)
    const rise = hit(under, under.clone().add(new Vector3(0, 1, 0)))
    assert.ok(rise > .31 && rise < .43)
  }
})

test('the pulls and kick plates follow the seven sills while the three grilles stay above the frames', () => {
  const depth = (u, y) => 4 - hit(local(u, y, 4), local(u, y, 0))
  for (const [i, { u, y }] of serviceSills(H).entries()) {
    const h = y - ground
    for (const side of [-1, 1]) {
      const at = u + side * .47
      assert.ok(depth(at, h + .1) > depth(at, h + .2) + .01)
    }
    assert.ok(depth(u + .126, h + 1.12) > depth(u + .3, h + 1.12) + .07)
    if (i % 2 === 1) {
      const at = u + .59
      // Brick remains visible between the highest door head and the blades.
      assert.ok(depth(at, h + 2.28) < 3.04)
      for (const level of [2.386, 2.425, 2.464]) assert.ok(depth(at, level) > 3.09)
    }
  }
})
