import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { apartment } from '../src/apartment.js'
import { chairPad, chairPoint, chairs } from '../src/chairPlan.js'
import { flatDepth } from '../src/flatPlan.js'
import { halfWidth, stairLocal } from '../src/stairPlan.js'

const near = (actual, expected, delta = .0001) => assert.ok(Math.abs(actual - expected) < delta, `${actual} vs ${expected}`)

test('pulling a chair moves its back, seat, room lighting and shadow together', () => {
  const flat = new T.Group(), show = apartment(flat, () => new T.Texture())
  const state = { season: 1, windows: {} }, visible = []
  function draw() {
    show(state)
    flat.updateMatrixWorld(true)
    visible.length = 0
    flat.traverseVisible(o => { if (o.isMesh) visible.push(o) })
  }
  function under(point, y, far, chair) {
    const [u, w] = stairLocal(point.x, point.z)
    const origin = new T.Vector3(u - halfWidth, y, w + flatDepth)
    // Sample just off the joint between the two centre pieces of the rail.
    if (chair) origin[chair.dx ? 'z' : 'x'] += .01
    const ray = new T.Raycaster(origin, new T.Vector3(0, -1, 0), 0, far)
    return ray.intersectObjects(visible, false)[0]
  }
  const rail = (point, c) => under(point, 1.2, .4, c)
  const pad = point => under(point, .6, .15)
  draw()
  const home = chairs.map((c, i) => {
    const back = chairPoint(state, i), top = rail(back, c), seat = pad(chairPad(state, i))
    near(top.point.y, c.name === 'chair' ? 1.081 : .929, .012)
    near(seat.point.y, c.seat, .008)
    const shader = { uniforms: {}, vertexShader: '#include <project_vertex>', fragmentShader: '#include <opaque_fragment>' }
    seat.object.material.onBeforeCompile(shader)
    return { back, top, seat, uniforms: shader.uniforms }
  })
  for (const [i, c] of chairs.entries()) {
    const { back, top, seat, uniforms } = home[i]
    for (const fraction of [.45, 1, .27, 0]) {
      if (fraction) state[c.at] = fraction
      else delete state[c.at]
      draw()
      const shifted = rail(chairPoint(state, i), c), cushion = pad(chairPad(state, i))
      assert.ok(shifted?.object === top.object && cushion?.object === seat.object, c.name)
      near(shifted.point.y, top.point.y)
      near(cushion.point.y, seat.point.y)
      near(shifted.point.x - top.point.x, fraction * c.dx)
      near(shifted.point.z - top.point.z, -fraction * c.dd)
      const offset = uniforms.flatOffset.value, shadow = uniforms.chairShadows.value[i]
      near(offset.x, c.dx * fraction)
      near(offset.z, -c.dd * fraction)
      near(shadow.x, c.x + offset.x)
      near(shadow.y, c.d - offset.z)
      // There must be no copy left behind in the static room batch.
      if (fraction === 1) assert.ok(!rail(back, c), c.name)
    }
  }
})
