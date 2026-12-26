import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Mesh, PerspectiveCamera, Scene, Vector3 } from 'three'
import { flow } from '../src/liquid.js'
import { strandInHand, strandModel, strandMuzzle, strandView } from '../src/strandModel.js'

const bounds = group => {
  group.updateWorldMatrix(true, true)
  return new Box3().setFromObject(group, true)
}
const shapes = group => {
  const list = []
  group.traverseVisible(o => { if (o.isMesh) list.push(o.geometry) })
  return list
}
const close = (a, b) => assert.ok(a.distanceTo(b) < 1e-5, `${a.toArray()} vs ${JSON.stringify(b)}`)

for (const kind of ['hook', 'wire']) {
  test(`${kind} stands upright and fits the same handle in the fist`, () => {
    const tool = strandModel(kind), { group, hold, animate, show } = strandInHand(kind)
    const rest = bounds(tool), grip = bounds(group), shape = shapes(tool)
    assert.ok(Math.abs(rest.min.y) < .0001)
    assert.ok(rest.max.y > .33 && rest.max.y < .41)
    assert.ok(Math.abs(grip.min.y + .071) < .0001)
    assert.deepEqual(hold, ['wrap'])
    assert.ok(shape.length > 0 && shape.length <= 6)
    assert.ok(shapes(group).every((s, i) => s === shape[i]))
    for (const g of shape) {
      for (const name of ['position', 'normal', 'color'])
        assert.ok(g.attributes[name].array.every(Number.isFinite))
    }
    const old = { ...flow }
    try {
      flow.time = 2
      show(1)
      assert.deepEqual(bounds(group), grip)
      animate()
      assert.notDeepEqual(bounds(group), grip)
      assert.deepEqual(bounds(tool), rest)
      flow.still = true
      animate()
      assert.deepEqual(bounds(group), grip)
    } finally {
      Object.assign(flow, old)
    }
    group.userData.setActive(true)
    assert.ok(shapes(group).length < shape.length)
    assert.equal(shapes(tool).length, shape.length)
    group.userData.setActive(false)
    assert.equal(shapes(group).length, shape.length)
  })
}

test('a shot pays out to its tip, including vertically down, and makes contact only at the end', () => {
  const scene = new Scene(), update = strandView(scene)
  const shot = { kind: 'hook', from: { x: 4, y: 6, z: -8 }, to: { x: 4, y: 2, z: -8 }, edge: true }
  update([{ ...shot, progress: 0 }, { ...shot, to: shot.from }])
  assert.equal(scene.children.length, 0)
  update([{ ...shot, progress: .5 }], .3)
  const [cast] = scene.children
  assert.ok(Math.abs(bounds(cast.children[0]).min.y - 4) < .001)
  const count = shapes(scene).length
  update([shot], 1)
  assert.ok(shapes(scene).length > count)
  assert.ok(Math.abs(bounds(cast.children[0]).min.y - 2) < .001)
  update([], 2)
  assert.equal(shapes(scene).length, 0)
  update([shot, shot], 3)
  assert.equal(scene.children[0], cast)
  assert.equal(scene.children.length, 2)
})

test('wire rises two metres over the chord, with matching flight and stationary clasps', () => {
  const scene = new Scene(), update = strandView(scene, true)
  const shot = { kind: 'wire', from: { x: -5, y: 1, z: 3 }, to: { x: 5, y: 3, z: 6 } }
  const centre = new Vector3(0, 4, 4.5)
  update([{ ...shot, arc: true, progress: .5 }, shot])
  const [first, second] = scene.children
  const [line, start, end, pulse] = first.children
  close(end.getWorldPosition(new Vector3()), centre)
  assert.ok(!start.visible && !end.visible)
  assert.notEqual(line.geometry, second.children[0].geometry)
  update([{ ...shot, wire: true }])
  assert.ok(start.visible && end.visible)
  close(start.getWorldPosition(new Vector3()), shot.from)
  close(end.getWorldPosition(new Vector3()), shot.to)
  close(pulse.getWorldPosition(new Vector3()), centre)
  const array = line.geometry.attributes.position
  const version = array.version
  assert.ok(bounds(line).max.y > 4)
  update([{ ...shot, wire: true }], 7)
  assert.equal(array.version, version)
  close(pulse.getWorldPosition(new Vector3()), centre)
  update([shot])
  assert.equal(line.geometry, second.children[0].geometry)
  assert.ok(bounds(line).max.y < 3.1)
})

test('the launch point follows the visible eye on desktop and portrait before the camera is drawn', async () => {
  const { installCanvas } = await import('./pageParts.mjs')
  installCanvas()
  const { carryView } = await import('../src/carryHand.js')
  const { hookId, wireId } = await import('../src/strandTools.js')
  for (const aspect of [16 / 9, .5]) {
    const camera = new PerspectiveCamera(60, aspect, .02, 50)
    const hold = carryView(camera, new Mesh())
    for (const [kind, food, lift] of [['hook', hookId, 1], ['wire', wireId, .2]]) {
      camera.position.set(lift, 4, -3)
      camera.rotation.set(.3, .7, -.12)
      hold({ food, foodLeft: 1, mealAge: Infinity, fling: Infinity, cast: [0, 0, 0, .3, -1] },
        { lift, release: 9 }, true, 1, false)
      const before = camera.matrixWorld.clone(), muzzle = strandMuzzle(camera, kind)
      assert.ok(muzzle)
      assert.ok(before.equals(camera.matrixWorld))
      assert.equal(strandMuzzle(camera, kind === 'hook' ? 'wire' : 'hook'), undefined)
      let eye
      camera.traverseVisible(o => { if (o.userData.strandEye) eye = o })
      close(muzzle, eye.getWorldPosition(new Vector3()))
      const projected = muzzle.project(camera)
      assert.ok(projected.x > .18 && projected.x < .86 && Math.abs(projected.y) < 1)
    }
  }
})
