import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Scene, Vector3 } from 'three'
import { brickWing } from '../src/novostroyekWing.js'
import { wing, wingDeck, wingStairs } from '../src/novostroyekPlan.js'
import { roofField } from '../src/roofWalk.js'
import { streetProps } from '../src/streetProps.js'
import { batchesFor } from '../src/townBatch.js'

const scene = new Scene(), ground = () => wingDeck, Batch = batchesFor(ground)
const { frame } = streetProps(scene, ground, []), roof = roofField(ground)
const boxes = [], solid = new Batch(), wall = { face() {} }
brickWing({
  frame(...args) {
    const f = frame(...args)
    if (args[3] === wing.a) f.box = (...box) => boxes.push(box)
    return f
  },
  rod() {}, scene, Batch, surface: () => null, bricks: wall, facings: wall, concrete: wall,
  redWalls: wall, tops: { ...wall, roof }, solid, glazing: wall, atlas: { uv() {} }, apron: wall,
})

test('both curved sheets meet the wall and shelter the approach, with the side door left open to the sky', () => {
  const cover = solid.finish(scene)
  const ray = new Raycaster(new Vector3(), new Vector3(0, 1, 0))
  for (const u of [4.5 * wing.w / 14, wingStairs.u]) {
    for (const offset of [-.96, .01, .96]) for (const d of [.04, .64, 1.15]) {
      const [x, z] = wing.point(u + offset, d)
      ray.ray.origin.set(x, wingDeck, z)
      const hit = ray.intersectObject(cover)[0]
      assert.ok(hit && hit.distance > 2.5)
      assert.ok(Math.abs(roof.lid(x, z, wingDeck) - hit.point.y) < .001)
      assert.equal(roof.height(x, z, true), -Infinity)
    }
    assert.equal(roof.lid(...wing.point(u, 1.25), wingDeck), Infinity)
  }
  assert.equal(roof.lid(...wing.point(28.84, .7), wingDeck), Infinity)
})

test('the roller, guides and projecting sill finish before the terrace door frame', () => {
  const [centre, , , width] = boxes.find(([u, , , w]) => u === 28.84 && w === 1.79)
  const roller = boxes.filter(([u, h, d]) => u > 25.9 && u < 27.9 && h > .6 && h < 3.35 && d < .3)
  assert.ok(roller.length > 23)
  for (const [x, , , w] of roller) assert.ok(x + w / 2 < centre - width / 2)
})
