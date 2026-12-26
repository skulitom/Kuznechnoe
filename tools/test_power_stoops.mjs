import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { powerHouseFront } from '../src/powerHouse.js'
import { powerHouse, yardLevel, windows } from '../src/powerHousePlan.js'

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
