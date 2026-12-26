import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Scene, Vector3 } from 'three'
import { fieldView } from '../src/fieldView.js'
import { plotGap, plotKey } from '../src/fieldPlan.js'
import { stepAhead } from '../src/stepAhead.js'

test('reversals inside a search square switch strips at once and resume the previous one', () => {
  const found = []
  const ahead = stepAhead((x, z) => found.push([x, z]), () => [], 1, () => found.length)
  for (const z of [-4, -3.5, -4, -3.5, -4]) ahead({ x: 2, z })
  assert.deepEqual(found, [[2, 52.5], [2, -60], [-6, 52.5], [-6, -60]])
  for (let n = 0; n < 50; n++) ahead({ x: 2, z: n % 2 ? -4 : -3.5 })
  assert.equal(found.length, 30, 'both strips have been finished')
  ahead({ x: 302, z: -4 })
  assert.equal(found.length, 30, 'a jump clears the queue')
  ahead({ x: 302, z: -3.5 })
  assert.deepEqual(found.at(-1), [302, 52.5])
})

for (const small of [false, true]) test(`the nearby grass and the new heading come first on a ${small ? 'phone' : 'desktop'}`, t => {
  const camera = new PerspectiveCamera(68, 1.5, .1, 300), order = []
  let time = 0
  t.mock.method(performance, 'now', () => time)
  const plan = {
    further() { time += 1; return true },
    plot(i, j) {
      order.push([i, j])
      return { tufts: [], blooms: [] }
    },
  }
  const field = fieldView(new Scene(), plan, { value: new Vector3() }, {}, {}, small)
  function look(x, yaw) {
    camera.position.set(x, 1.7, 8)
    camera.rotation.y = yaw
    const before = time, from = order.length
    field.draw(camera)
    assert.ok(time - before <= 2)
    return order.slice(from)
  }
  const first = look(8, 0)
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    if (plotGap(i, j, 8, 8) < 26) assert.ok(field.plots.has(plotKey(i, j)))
  }
  assert.equal(time, 2)
  assert.ok(first.slice(-2).every(([, j]) => j < 0))
  const reversed = look(8.2, Math.PI)
  assert.equal(reversed.length, 2)
  assert.ok(reversed.every(([, j]) => j > 0))
  // Nothing left out permanently just because it was behind the walker.
  for (let i = 0; i < 90; i++) look(8.2, Math.PI)
  const r = small ? 46 : 84
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
    if (plotGap(i, j, 8, 8) < r + 6) assert.ok(field.plots.has(plotKey(i, j)))
  }
  assert.equal(order.length, field.plots.size)
})

test('moving backwards switches the lead even without a change in the view', t => {
  const camera = new PerspectiveCamera(70, 1.5, .1, 200)
  // Look down so neither side has priority in the current view.
  camera.rotation.x = -1.47
  let time = 0, last
  t.mock.method(performance, 'now', () => time)
  const plan = {
    further() { time += 2; return true },
    plot(i) {
      last = i
      return { tufts: [], blooms: [] }
    },
  }
  const field = fieldView(new Scene(), plan, { value: new Vector3() }, {}, {}, false)
  const move = x => {
    camera.position.set(x, 1.7, 8)
    field.draw(camera)
    return last
  }
  move(8)
  for (let n = 0; n < 4; n++) {
    assert.ok(move(8.3) > 0)
    assert.ok(move(8) < 0)
  }
})
