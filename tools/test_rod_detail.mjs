import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { rodModel } from '../src/rodModel.js'

test('the line runs through the centre of each wire guide as the rod opens and bends', () => {
  const rod = rodModel()
  for (const pose of [[0], [.4, .22, 1, -1], [1, .72, -.4, -1]]) {
    rod.pose(...pose)
    rod.group.updateMatrixWorld(true)
    for (const centre of rod.guides.slice(1)) {
      const [left, right] = [-1, 1].map(x =>
        new T.Raycaster(centre, new T.Vector3(x, 0, 0), 0, .014).intersectObject(rod.group)[0]?.distance)
      assert.ok(left > .002 && Math.abs(left - right) < .0001, `clearance ${left}, ${right}`)
    }
  }
})

test('the line leaves the coils and the winding hand follows the peg on each reel', () => {
  const rod = rodModel()
  for (const ice of [false, true, false]) {
    rod.winter(ice)
    const [left, up, front, round] = rod.knob
    for (const angle of [0, .7, 1.7, 3]) {
      rod.wind(angle)
      rod.group.updateMatrixWorld(true)
      const peg = new T.Vector3(left, up - round * Math.sin(angle), front + round * Math.cos(angle))
      const grip = new T.Raycaster(peg, new T.Vector3(1, 0, 0), 0, .006)
      const line = new T.Raycaster(rod.guides[0].clone().add(new T.Vector3(0, 0, .002)), new T.Vector3(0, 0, -1), 0, .003)
      const visible = []
      rod.group.traverseVisible(o => { if (o.isMesh) visible.push(o) })
      assert.equal(visible.length, 3)
      assert.ok(grip.intersectObjects(visible).length)
      assert.ok(Math.abs(line.intersectObjects(visible)[0]?.distance - .002) < .0005)
    }
  }
})
