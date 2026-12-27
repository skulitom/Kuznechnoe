import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { along, carPlan } from '../src/carPlan.js'
import { shell } from '../src/carShape.js'

const types = ['car', 'classic', 'wagon', 'hatch', 'suv', '4x4', 'offroad', 'van']

function bodywork(type) {
  const { body } = carPlan(0, 0, 0, type, () => 0)
  const { position, index, uv } = shell(body)
  const geometry = new T.BufferGeometry().setIndex(index)
    .setAttribute('position', new T.Float32BufferAttribute(position, 3))
    .setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial())
  const first = (x, h, z, dir) =>
    new T.Raycaster(new T.Vector3(x, h, z), new T.Vector3(dir, 0, 0)).intersectObject(mesh)[0]
  return { body, first }
}

test('both plates face out of their mountings, including below the rear spare wheel', () => {
  for (const type of types) {
    const { body: { rims, spare }, first } = bodywork(type)
    const front = rims[1][0][1] + .076
    const back = spare ? rims[1][3][1] + .076 : (rims[4][3][1] + rims[5][3][1]) / 2
    for (const side of [-1, 1]) for (const w of [-.23, 0, .23]) for (const offset of [-.042, .042]) {
      const hit = first(3 * side, (side > 0 ? front : back) + offset, w, -side)
      // The plate occupies the third cell on the third row.
      assert.ok(hit && hit.uv.x > .5 && hit.uv.x < .75 && hit.uv.y > .25 && hit.uv.y < .5, [type, side, w, offset])
    }
  }
})

test('both mirrors have a recessed centre clear of the frost along the edges', () => {
  for (const type of types) {
    const { body: { wide, mirror, edge }, first } = bodywork(type)
    const y = along(edge, mirror) + .102
    for (const side of [-1, 1]) {
      const glass = first(-3, y, side * (wide + .06), 1)
      const seal = first(-3, y, side * (wide + .149), 1)
      assert.ok(glass.uv.x > 2 && glass.uv.x < 3 && Math.abs(glass.uv.y - .5) < .03, type)
      assert.ok(seal.uv.x > 5.5 && seal.distance < glass.distance, type)
    }
  }
})
