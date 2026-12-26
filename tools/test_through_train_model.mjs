import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { throughTrainModel, freightLength } from '../src/throughTrainModel.js'

const near = (a, b) => assert.ok(Math.abs(a - b) < .00001, a + ' vs ' + b)
const wheels = truck => truck.children.find(o => o.isInstancedMesh)
const hull = car => car.children.find(o => o.isMesh && o.material.vertexColors)

function checkLengths(train) {
  assert.equal(train.length, 7)
  let tip = 0
  for (const [i, car] of train.entries()) {
    const length = i ? 13.92 : 17.4
    assert.ok(car.isGroup)
    near(car.userData.length, length)
    assert.equal(car.userData.couplers.length, 2)
    assert.equal(car.userData.bogies.length, 2)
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
    }
  }
  near(-tip, freightLength)
}

test('both services couple without gaps and retain the original southbound gravel loads', () => {
  const south = throughTrainModel(), north = throughTrainModel(-1)
  near(freightLength, 100.92)
  checkLengths(south)
  checkLengths(north)
  const loaded = south.slice(1).map(car => {
    const { position } = hull(car).geometry.attributes
    for (let v = 0; v < position.count; v++) {
      if (Math.abs(position.getX(v)) < 5 && Math.abs(position.getZ(v)) < 1.3 && position.getY(v) > 3.4) return true
    }
    return false
  })
  assert.deepEqual(loaded, [true, true, false, true, false, true])
})

test('all fourteen hatch lids are visible from above in every northbound gondola', () => {
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0))
  const train = throughTrainModel(-1), liveries = new Set()
  for (const car of train.slice(1)) {
    const body = hull(car), steel = new Set()
    for (const side of [-1, 1]) for (let j = -3; j <= 3; j++) {
      ray.ray.origin.set(1.8 * j, 5, side * .75)
      const [hit] = ray.intersectObject(body)
      assert.ok(hit && hit.point.y > 1.38 && hit.point.y < 1.5)
      steel.add(new T.Color().fromBufferAttribute(body.geometry.attributes.color, hit.face.a).getHex())
    }
    assert.ok(steel.size > 1)
    ray.set(new T.Vector3(.5, 2.3, 2), new T.Vector3(0, 0, -1))
    const [side] = ray.intersectObject(body)
    liveries.add(new T.Color().fromBufferAttribute(body.geometry.attributes.color, side.face.a).getHex())
    ray.ray.direction.set(0, -1, 0)
  }
  assert.equal(liveries.size, 6)
})

test('each freight has just one round red reflector low on the right of the trailing car', () => {
  for (const direction of [1, -1]) {
    const cars = throughTrainModel(direction)
    for (const car of cars.slice(1)) {
      const { position, color } = hull(car).geometry.attributes
      const board = new T.Box3()
      for (let i = 0; i < color.count; i++) {
        if (color.getX(i) > .4 && color.getY(i) < .08 && color.getZ(i) < .05)
          board.expandByPoint(new T.Vector3().fromBufferAttribute(position, i))
      }
      if (car !== cars.at(-1)) assert.ok(board.isEmpty())
      else {
        assert.ok(!board.isEmpty() && board.max.x < -6.5 && board.min.z > .85)
        assert.ok(board.min.y > 1 && board.max.y < 1.75)
        const size = board.getSize(new T.Vector3())
        near(size.y, size.z)
        assert.ok(size.y > .25 && size.y < .4)
      }
    }
  }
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

function checkBudget(train) {
  const materials = new Set(), geometries = new Set()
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
}

test('both trains batch all fittings, share wagon running gear and have bounded draw cost', () => {
  checkBudget(throughTrainModel(1))
  checkBudget(throughTrainModel(-1))
})
