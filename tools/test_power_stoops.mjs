import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { powerHouseFront } from '../src/powerHouse.js'
import { powerHouse, yardLevel, windows, level } from '../src/powerHousePlan.js'

test('the side and end steps follow the floor used by walkers, and all three fanlights have two hinges', () => {
  const steps = [], hinges = []
  class Batch { face() {} finish() { return { material: { userData: {} } } } }
  function box(x, y, z, width, height, depth, colour) {
    if (colour === 0xa59f93) steps.push([x, y + height / 2, z, width, depth])
    if (colour === 0x857f72) hinges.push(x)
  }
  const frame = () => ({ local: (...p) => new T.Vector3(...p), box })
  powerHouseFront({ scene: new T.Scene(), Batch, frame, rod() {}, surface: () => new T.Texture() })
  assert.equal(steps.length, 4)
  for (const [x, h, z, w, d] of steps) {
    for (const k of [-1, 1]) for (const j of [-1, 1]) {
      const foot = powerHouse.point(x + k * (w / 2 - .03), -z + j * (d / 2 - .03))
      assert.equal(powerHouse.floor(...foot), yardLevel + h)
    }
  }
  for (const { left, right } of windows) {
    const edge = left + (right - left) / (right - left > 2 ? 3 : 2)
    assert.equal(hinges.filter(x => x > left && x < edge).length, 2)
  }
})

test('the road behind the control house neither forces nor draws the fittings, but each entrance and the clear window do', () => {
  class Batch { face() {} finish() { return { material: { userData: {} } } } }
  const at = (x, d, y = 1.77) => {
    const [X, Z] = powerHouse.point(x, d)
    return new T.Vector3(X, level + y, Z)
  }
  const frame = () => ({ local: (x, y, z) => at(x, -z, y - powerHouse.sill), box() {} })
  const road = new T.Vector3(470, level + 1.77, -119)
  for (const approach of [at(7.6, -2), at(33.6, 2.75), at(2.7, -2), at(25, 5)]) {
    const update = powerHouseFront({ scene: new T.Scene(), Batch, frame, rod() {}, surface: () => new T.Texture() })
    const root = update.furnish.at, before = root.children.length
    const visit = eye => update(eye, { mode: 'walk', timeOfDay: 'daytime', x: eye.x, z: eye.z })
    visit(road)
    visit(at(13, -1)) // opaque panes
    assert.equal(root.children.length, before)
    visit(approach)
    assert.equal(root.children.length, before + 1)
    const interior = root.children.at(-1)
    assert.ok(interior.visible)
    visit(road)
    assert.ok(!interior.visible)
    visit(at(42, 12)) // behind the building, looking diagonally into the end door
    assert.ok(interior.visible)
    visit(at(0, -16))
    assert.ok(interior.visible)
  }
})
