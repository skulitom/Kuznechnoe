import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { throughTrainModel } from '../src/throughTrainModel.js'

const near = (a, b) => assert.ok(Math.abs(a - b) < .00001, a + ' vs ' + b)
const wheels = truck => truck.children.find(o => o.isInstancedMesh)

test('M62 and six gondolas couple without gaps at the measured vehicle lengths', () => {
  const train = throughTrainModel()
  assert.equal(train.length, 7)
  let tip = 0, high = 0, empty = 0
  for (const [i, car] of train.entries()) {
    const length = i ? 13.92 : 17.4
    assert.ok(car.isGroup)
    near(car.userData.length, length)
    car.position.x = tip - length / 2
    const bounds = new T.Box3().setFromObject(car)
    near(bounds.max.x, tip)
    tip -= length
    near(bounds.min.x, tip)
    near(bounds.min.y, -.025) // the flange, just inside the steel
    if (!i) {
      near(bounds.max.z - bounds.min.z, 2.95)
      near(bounds.max.y, 4.615)
      const light = car.children.find(o => o.material?.emissiveIntensity > 1)
      assert.ok(light && light.material.emissive.r > light.material.emissive.b)
      light.geometry.computeBoundingBox()
      assert.ok(light.geometry.boundingBox.min.x > 8)
    } else {
      const { position } = car.children.find(o => o.isMesh).geometry.attributes
      let peak = 0
      for (let v = 0; v < position.count; v++) {
        if (Math.abs(position.getX(v)) < 5 && Math.abs(position.getZ(v)) < 1.3)
          peak = Math.max(peak, position.getY(v))
      }
      if (peak > 3.4) high++
      if (peak < 2) empty++
    }
  }
  near(-tip, 100.92)
  assert.ok(high && empty)
})

test('each truck steers on its pivot and rolls its own wheelsets along +X', () => {
  const train = throughTrainModel(), pose = new T.Matrix4(), point = new T.Vector3()
  for (const [i, car] of train.entries()) {
    const { bogies, roll } = car.userData, offset = i ? 4.37 : 4.3, radius = i ? .475 : .525
    const axles = i ? [-.925, .925] : [-2.1, 0, 2.1]
    assert.equal(bogies.length, 2)
    for (const [j, truck] of bogies.entries()) {
      assert.equal(truck.parent, car)
      near(truck.position.x, j ? offset : -offset)
      const sets = wheels(truck)
      assert.equal(sets.count, axles.length)
      const tread = sets.geometry.attributes.position
      for (const sign of [-1, 1]) {
        let inside = Infinity, outside = -Infinity
        for (let v = 0; v < tread.count; v++) {
          const z = sign * tread.getZ(v), y = tread.getY(v) + radius
          if (z < 0) continue
          if (y < -.001) assert.ok(z < .722, 'flange clears the rail head')
          if (Math.abs(y) < .00001) {
            inside = Math.min(inside, z)
            outside = Math.max(outside, z)
          }
        }
        assert.ok(inside < .76 && outside > .76, 'tread contacts the rail centre')
      }
      truck.rotation.y = j ? .045 : -.041
    }
    // Absolute travel, so rendering twice at the same time is harmless.
    for (let n = 0; n < 2; n++) roll(Math.PI * radius / 2)
    for (const [j, truck] of bogies.entries()) {
      near(truck.rotation.y, j ? .045 : -.041)
      for (const [k, x] of axles.entries()) {
        wheels(truck).getMatrixAt(k, pose)
        point.set(0, radius, 0).applyMatrix4(pose)
        near(point.x, x + radius)
        near(point.y, radius)
        near(point.z, 0)
      }
    }
  }
})

test('the train batches all fittings, shares wagon running gear and has bounded draw cost', () => {
  const train = throughTrainModel(), materials = new Set(), geometries = new Set()
  let calls = 0, triangles = 0
  for (const car of train) car.traverse(o => {
    if (!o.isMesh) return
    calls++
    materials.add(o.material)
    triangles += o.geometry.index.count / 3 * (o.count ?? 1)
    if (geometries.has(o.geometry)) return
    geometries.add(o.geometry)
    const { position, normal, color } = o.geometry.attributes
    assert.equal(color.count, position.count)
    for (const field of [position, normal, color]) assert.ok(field.array.every(Number.isFinite))
  })
  assert.ok(triangles < 65000 && calls <= 50) // including 14 swinging drawbars
  assert.equal(materials.size, 2)
  assert.ok(geometries.size <= 13)
  assert.equal(wheels(train[1].userData.bogies[0]).geometry, wheels(train[6].userData.bogies[1]).geometry)
})
