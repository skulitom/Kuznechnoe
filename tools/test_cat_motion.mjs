import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { cats, neighbourhoodCats } from '../src/cats.js'
import { dice } from '../src/synth.js'

const home = cats[0], dt = 1 / 60
const walker = { mode: 'walk', x: home.x + 3, z: home.z + 2.5, yaw: 0, pitch: .5, season: 1 }
const street = () => neighbourhoodCats(new T.Scene(), () => 0, undefined, dice(5))
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

test('a visiting cat steps down from the paving as it rejoins its path', () => {
  const cats = street()
  cats.explore({ open: () => true, level: () => .3, drawn: () => .3 })
  let visited = false, back = 0
  for (let i = 0; i < 90 / dt; i++) {
    const last = cats.at(0)
    cats.step(walker, dt)
    const at = cats.at(0)
    assert.ok(Math.abs(at.y - last.y) < .05, 'step height ' + (at.y - last.y))
    if (cats.status(walker).visiting) visited = true
    else if (visited && ++back === 30) {
      assert.ok(Math.abs(at.y - .36 - home.lift) < .005, 'both paws settle on the street')
      return
    }
  }
  assert.fail('expected a visit and return')
})
