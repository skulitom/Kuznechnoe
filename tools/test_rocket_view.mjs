import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { plantedModel, rocketModel } from '../src/rocketModel.js'
import { rareIds } from '../src/rarePlan.js'
import { fireworkView } from '../src/fireworkView.js'
import { fireworks, rocketPath } from '../src/fireworks.js'
import { hush } from '../src/quietShapes.js'

// Nothing is painted here.
function canvas(t) {
  const paint = new Proxy({}, { get: (_, k) => k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {} })
  const old = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => paint }) }
  t.after(() => { globalThis.document = old })
}

test('all six papers fit the same stick, with a separate burn for each planted rocket', () => {
  const hand = rocketModel(), papers = new Set([hand.material])
  for (const i of rareIds.keys()) {
    const rare = rocketModel(i + 1)
    assert.equal(rare.geometry, hand.geometry)
    papers.add(rare.material)
  }
  assert.equal(papers.size, 1 + rareIds.length)
  const a = plantedModel(1), b = plantedModel(1)
  const { geometry } = a.model, { index, attributes: { position } } = geometry
  assert.equal(index, hand.geometry.index)
  assert.equal(a.model.material, b.model.material)
  const tip = new T.Vector3(), edge = new T.Vector3()
  b.burn(0)
  let first = -1
  for (const f of [0, .08, .35, .6, .89, .999]) {
    a.burn(f, tip)
    const { start, count } = geometry.drawRange
    assert.ok(start > first && start + count === index.count)
    first = start
    edge.fromBufferAttribute(position, index.getX(start))
    assert.ok(edge.distanceTo(tip) < .005, 'the spark stays at the cut end of the cord')
    assert.equal(hand.geometry.drawRange.start, 0)
    assert.equal(b.model.geometry.drawRange.start, 0)
  }
  a.burn(0)
  assert.deepEqual(geometry.drawRange, b.model.geometry.drawRange)
})

test('every rocket in a row has its whole shape, also after others have been drawn', t => {
  canvas(t)
  const hand = rocketModel(), names = Object.keys(hand.geometry.attributes)
  assert.deepEqual(names, ['position', 'normal', 'uv'])
  const scene = new T.Scene(), draw = fireworkView(scene, true), row = []
  for (const rare of [0, 0, 0, 2, 2]) {
    row.push({ x: row.length, y: 9, z: 48, ...(rare && { rare }) })
    draw([], row)
    const standing = scene.children.filter(o => o.isMesh && o.visible)
    assert.equal(standing.length, row.length)
    for (const { geometry } of standing) {
      for (const name of names) assert.equal(geometry.getAttribute(name), hand.geometry.getAttribute(name))
      hush(geometry)
    }
    hush(hand.geometry)
  }
})

test('a burning fuse only replaces its own planted rocket and a friend can replant before the burst fades', t => {
  canvas(t)
  for (const reduced of [false, true]) {
    const scene = new T.Scene(), draw = fireworkView(scene, reduced)
    const show = fireworks({ sound() {} })
    const at = { x: 103, y: 6, z: 91, rare: 2 }
    show.receive({ ...at, fuse: true, yaw: 1, angle: 1.48, seed: 135, at: Date.now() }, 1)
    const visible = others => {
      draw(show.shells, [], others)
      return scene.children.filter(o => o.isMesh && o.visible)
    }
    const friend = { slot: 1, planted: [at] }
    assert.equal(visible([friend]).length, 1, 'the old row arrived just before the fuse')
    assert.equal(visible([friend, { ...friend, slot: 2 }]).length, 2, 'different owner')
    for (const extra of [{ ...at, y: 10 }, { ...at, rare: 3 }]) {
      assert.equal(visible([{ slot: 1, planted: [at, extra] }]).length, 2)
    }
    show.step(2.5)
    assert.equal(visible([]).length, 0)
    assert.equal(show.shells.length, 1)
    const row = visible([friend])
    assert.equal(row.length, 1, 'a replacement on the same spot')
    assert.equal(row[0].geometry.drawRange.start, 0)
  }
})

test('the rocket lifts from the burning fuse, joins the shared path and can be planted again', t => {
  canvas(t)
  for (const reduced of [false, true]) {
    const scene = new T.Scene(), draw = fireworkView(scene, reduced)
    const at = { x: 123, y: 9, z: 48, rare: 2 }
    const shot = { ...at, fuse: true, yaw: 1, angle: 1.48, seed: 135, age: -.001 }
    draw([shot], [], [{ planted: [at] }])
    const [rocket] = scene.children
    assert.equal(scene.children.filter(o => o.isMesh).length, 1, 'no duplicate from a friend')
    const standing = rocket.position.clone(), start = rocket.geometry.drawRange.start
    assert.ok(start > 0)
    let previous = standing.y
    for (const age of [0, .01, .03, .06, .12, .24, .32]) {
      shot.age = age
      draw([shot])
      const cloud = scene.getObjectByName('Fireworks').geometry
      assert.ok(cloud.drawRange.count > 0 && cloud.drawRange.count <= 128)
      if (age === 0) {
        assert.ok(standing.distanceTo(rocket.position) < 1e-6)
        assert.ok(rocket.geometry.drawRange.start > start)
      } else if (age === .32) {
        const p = rocketPath(shot, age, new T.Vector3())
        assert.ok(!rocket.visible)
        const tip = new T.Vector3(), dot = new T.Vector3()
        for (let i = 0; i < cloud.drawRange.count; i++) {
          dot.fromBufferAttribute(cloud.attributes.position, i)
          if (dot.y > tip.y) tip.copy(dot)
        }
        assert.ok(tip.distanceTo(p) < .0001)
      } else {
        assert.ok(rocket.visible && rocket.position.y > previous)
        previous = rocket.position.y
      }
    }
    draw([], [at])
    assert.ok(rocket.visible && rocket.position.equals(standing))
    assert.equal(rocket.geometry.drawRange.start, 0)
    assert.equal(rocket.quaternion.angleTo(new T.Quaternion()), 0)
    assert.ok(!scene.getObjectByName('Fireworks').visible)
  }
})
