import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { carbonDoors } from '../src/carbonDoor.js'
import { flatStep } from '../src/flatPlan.js'
import { play } from '../src/gameMode.js'
import { tokenView } from '../src/mineToken.js'
import { stairBay, stairPoint } from '../src/stairPlan.js'
import { stairwell } from '../src/stairwell.js'
import { spot } from '../src/teaPlan.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const [hall, porch] = carbonDoors
const [x, z] = stairPoint(-.58, 1.05)
const here = door => ({
  mode: 'walk', doorSketch: true, claimMark: 'pine', claimStage: 'pending', pencil: [0, 63, -1, 191, 255],
  ...(door === hall ? { ...spot([5.08, -.04]), stairStep: flatStep } : { x, z, y: stairBay.sill, stairStep: 0 }),
})

test('both ends carry one personal drawing, only on the near side and after matching the papers', () => {
  let copies = 0
  const scene = new T.Scene(), show = tokenView(scene)
  const tag = () => scene.getObjectByName('door carbon')
  for (const patch of [{ doorSketch: false }, { claimStage: 'copy' }, { claimMark: undefined }, { mode: 'map' }, { stairStep: 0 }]) {
    show({ ...here(hall), ...patch })
    assert.ok(!tag())
  }
  for (const door of carbonDoors) {
    const s = here(door)
    Object.defineProperty(s, 'pencil', { get() { copies++; return [2049, 255] } })
    for (const stage of ['pending', 'return', 'sent']) {
      s.claimStage = stage
      show(s)
      assert.ok(tag().visible)
      assert.ok(tag().position.distanceTo(door.at) < 1e-6)
      assert.equal(tag().rotation.y, door.yaw)
    }
    for (const patch of [{ x: s.x + 40 }, { stairStep: 2 }, { mode: 'photo' }, { roof: true }]) {
      show({ ...here(door), ...patch })
      assert.ok(!tag().visible)
    }
  }
  assert.equal(copies, 1)
  show({ ...here(hall), ...spot([1, .3]) })
  assert.ok(tag().visible)
  play('explore')
  show(here(hall))
  assert.ok(!tag().visible)
})

test('both papers are legible on the real doors and expose the opposite handle in the light', () => {
  const scene = new T.Scene(), show = tokenView(scene), update = stairwell(scene, () => new T.Texture())
  for (const door of carbonDoors) {
    const s = here(door)
    const eye = new T.Vector3(s.x, s.y + 1.62, s.z)
    update(eye, { ...s, season: 1, timeOfDay: 'morning' }, 0)
    show(s)
    const tag = scene.getObjectByName('door carbon')
    const [up, down, sheet, brass] = tag.children, [signature, stamp] = sheet.children
    const [picture] = (door === hall ? up : down).children
    const visible = object => !object || object.visible && visible(object.parent)
    function hit(surface, x, y, z = 0) {
      const target = surface.localToWorld(new T.Vector3(x, y, z))
      const ray = new T.Raycaster(eye, target.sub(eye).normalize())
      return ray.intersectObject(scene).find(h => visible(h.object))
    }
    for (const lit of [false, true]) {
      show({ ...s, carbonDoor: lit ? door.id : undefined })
      scene.updateMatrixWorld()
      assert.equal(picture.visible, lit)
      assert.equal(brass.visible, false)
      assert.equal(stamp.material.color.r > stamp.material.color.b, lit)
      assert.equal(hit(signature, -51, 22).object.id, signature.id)
      assert.equal(hit(signature, -45, -18).object.id, signature.id)
      assert.equal(hit(signature, 0, -18).object.id, sheet.id)
      assert.equal(hit(stamp, -4, -1.5).object.id, lit ? stamp.id : sheet.id)
      assert.equal(hit(stamp, 58, 6).object.id, lit ? sheet.id : stamp.id)
      if (lit) {
        const look = hit(picture, -28, -6)
        assert.equal(look.object.id, picture.id)
        const tint = new T.Color().fromBufferAttribute(picture.geometry.attributes.color, look.face.a)
        assert.equal(tint.getHex(), door === hall ? 0x733d32 : 0xe6e3dd)
      }
    }
    show({ ...s, carbonDoor: door.id, carbonTap: { id: door.id, age: .27, pull: true } })
    scene.updateMatrixWorld()
    assert.ok(brass.visible)
    assert.equal(hit(brass, 33, 7).object.id, brass.id)
    assert.equal(hit(picture, 12, -3).object.id, picture.id)
  }
})

test('two soft kicks follow the knocks, and reduced motion keeps the same clue still', () => {
  for (const reduced of [false, true]) {
    const scene = new T.Scene(), show = tokenView(scene, reduced), s = here(hall)
    show(s)
    const [, , sheet, brass] = scene.getObjectByName('door carbon').children
    const tap = (age, pull, patch) => show({ ...s, carbonDoor: pull ? hall.id : undefined,
      carbonTap: { id: hall.id, age, pull }, ...patch })
    for (const age of [.1, .46]) {
      tap(age, false)
      assert.equal(sheet.rotation.x < 0, !reduced)
      assert.ok(!brass.visible)
    }
    tap(.4, false, { carbonDoor: hall.id })
    assert.ok(!brass.visible)
    tap(.5, true)
    assert.ok(brass.visible)
    tap(.5, true, { neural: true })
    assert.ok(!brass.visible)
    tap(1, true)
    assert.ok(!brass.visible)
  }
})
