import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { bicycle, cycleGrip, cycleModel, cyclePedal } from '../src/cycleModel.js'
import { skipStill } from '../src/stillScene.js'

const red = 0x953c35, flat = { x: 0, y: 0, z: 0, yaw: 0 }
const close = (a, b) => assert.ok(a.distanceTo(b) < 1e-6, [a.toArray(), b.toArray()].join(' vs '))

test('the enamel, tyres and fittings at the railing are the same ones on the road', () => {
  const scene = new T.Scene(), bike = cycleModel(scene, red)
  assert.equal(bike.visible, false)
  bike.visible = true
  bike.pose({ ...flat, yaw: -Math.PI / 2 })
  const box = new T.Box3().setFromObject(bike, true), parked = bicycle(red)
  parked.computeBoundingBox()
  close(box.min, parked.boundingBox.min)
  close(box.max, parked.boundingBox.max)
  assert.ok(box.min.z < -.29 && box.max.z > .29 && box.max.x > .86 && box.max.y > 1)
  assert.ok(Math.abs(box.min.y) < 1e-6)
  assert.equal(parked.groups.length, 0)
  const { color } = parked.attributes
  assert.ok(Array.from({ length: color.count }, (_, i) => new T.Color().fromBufferAttribute(color, i).getHex()).includes(red))
  const fork = bike.getObjectByName('Fork'), front = bike.getObjectByName('Front wheel')
  assert.ok(fork.children.includes(front))
  close(front.getWorldPosition(new T.Vector3()), new T.Vector3(.52, .345, 0))
  assert.strictEqual(front.geometry, bike.getObjectByName('Rear wheel').geometry)
})

test('steered grips and level pedals meet the rider while turning, leaning and climbing', () => {
  const scene = new T.Scene(), bike = cycleModel(scene, red)
  const fork = bike.getObjectByName('Fork'), crank = bike.getObjectByName('Crank')
  const front = bike.getObjectByName('Front wheel'), rear = bike.getObjectByName('Rear wheel')
  scene.matrixAutoUpdate = false
  skipStill(scene)
  bike.visible = true
  for (let i = 0; i < 80; i++) {
    const phase = i * .1, steer = .5 * Math.sin(phase)
    bike.pose({ x: i, y: 3, z: 6, yaw: phase, pitch: .18, lean: steer / 2, wheel: phase * 3, crank: phase, steer })
    scene.updateMatrixWorld()
    close(front.getWorldPosition(new T.Vector3()), bike.localToWorld(new T.Vector3(0, .345, -.52)))
    assert.ok(front.getWorldPosition(new T.Vector3()).y > rear.getWorldPosition(new T.Vector3()).y)
    assert.equal(front.rotation.x, -phase * 3)
    assert.equal(rear.rotation.x, front.rotation.x)
    for (const side of [-1, 1]) {
      const grip = fork.localToWorld(new T.Vector3(side * .246, 1.04 - .345, .52 - .314))
      close(bike.localToWorld(cycleGrip(side, steer)), grip)
      const pedal = bike.getObjectByName(side < 0 ? 'Left pedal' : 'Right pedal')
      const pin = crank.localToWorld(new T.Vector3(side * .145, side * .16, 0))
      close(pedal.getWorldPosition(new T.Vector3()), pin)
      close(bike.localToWorld(cyclePedal(side, phase)), pin)
      assert.ok(pedal.quaternion.equals(new T.Quaternion()))
    }
  }
})

test('putting down the stand leaves another bicycle free to roll without pedalling', () => {
  const group = new T.Group(), a = cycleModel(group, red), b = cycleModel(group, red)
  a.pose({ ...flat, parked: true })
  b.pose({ ...flat, wheel: 3 })
  const low = bike => new T.Box3().setFromObject(bike.getObjectByName('Stand'), true).min.y
  assert.ok(Math.abs(low(a)) < .01 && low(b) > .25)
  assert.equal(a.getObjectByName('Front wheel').rotation.x, -0)
  assert.equal(b.getObjectByName('Front wheel').rotation.x, -3)
  close(a.getObjectByName('Right pedal').position, b.getObjectByName('Right pedal').position)
})

test('stays, frame and guards clear the tyre on both sides of a full turn', () => {
  const bike = cycleModel(new T.Group(), red)
  const v = new T.Vector3()
  for (const steer of [-.62, -.31, 0, .31, .62]) {
    bike.pose({ ...flat, steer })
    bike.updateMatrixWorld(true)
    for (const wheel of ['Front wheel', 'Rear wheel']) {
      const axle = bike.getObjectByName(wheel)
      for (const name of ['Frame', 'Fork']) {
        const part = bike.getObjectByName(name), { position } = part.geometry.attributes
        const local = axle.matrixWorld.clone().invert().multiply(part.matrixWorld)
        for (let i = 0; i < position.count; i++) {
          v.fromBufferAttribute(position, i).applyMatrix4(local)
          if (Math.abs(v.x) >= .02) continue
          const r = Math.hypot(v.y, v.z)
          assert.ok(r < .295 || r > .345, name + ' crosses ' + wheel)
        }
      }
    }
  }
})

test('the moving parts share their meshes across colours and stay in the existing draw calls', () => {
  const group = new T.Group(), a = cycleModel(group, red), b = cycleModel(group, 0x436879)
  const parts = []
  a.traverse(m => { if (m.isMesh) parts.push(m) })
  assert.equal(parts.length, 8)
  for (const part of parts) {
    const other = b.getObjectByName(part.name)
    assert.equal(part.material, other.material)
    if (part.name !== 'Frame' && part.name !== 'Fork') assert.equal(part.geometry, other.geometry)
  }
  const parked = bicycle(red)
  assert.equal(parked.index.count, parts.reduce((n, m) => n + m.geometry.index.count, 0))
  for (const attribute of Object.values(parked.attributes)) assert.ok(attribute.array.every(Number.isFinite))
})

test('only enamel changes between finishes, on the rack and in the saddle', () => {
  const blue = 0x436879
  const scene = new T.Group(), a = cycleModel(scene, red), b = cycleModel(scene, blue)
  function compare(first, second) {
    assert.equal(first.index, second.index)
    for (const key of ['position', 'normal']) assert.equal(first.attributes[key], second.attributes[key])
    const left = first.attributes.color, right = second.attributes.color
    let painted = 0
    const color = new T.Color()
    for (let i = 0; i < left.count; i++) {
      const x = color.fromBufferAttribute(left, i).getHex()
      const y = color.fromBufferAttribute(right, i).getHex()
      if (x === y) continue
      assert.equal(x, red)
      assert.equal(y, blue)
      painted++
    }
    assert.ok(painted > 0 && painted < left.count)
  }
  compare(bicycle(red), bicycle(blue))
  for (const name of ['Frame', 'Fork']) compare(a.getObjectByName(name).geometry, b.getObjectByName(name).geometry)
})
