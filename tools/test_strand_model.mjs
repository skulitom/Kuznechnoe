import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Mesh, PerspectiveCamera, Scene, Vector3 } from 'three'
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
    const tool = strandModel(kind), { group, hold, show } = strandInHand(kind)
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
    // The two loose finds stay put. Only the hand reel turns while casting.
    const body = group.children[0]
    const pose = () => body.children.map(o => o.quaternion.toArray())
    const seated = pose()
    body.traverseVisible(o => { if (o.isMesh) assert.ok(!o.material.isMeshBasicMaterial) })
    show(1)
    assert.deepEqual(bounds(group), grip)
    assert.deepEqual(pose(), seated)
    const eye = new Vector3(0, 1.7, 0)
    const cast = (distance, fraction, contact = -1, reduced = false) =>
      group.userData.setActive([0, 1.7, -distance, fraction, contact], eye, reduced)
    cast(12, 0)
    assert.equal(shapes(group).length, shape.length)
    cast(12, .5)
    assert.ok(shapes(group).length < shape.length)
    assert.equal(shapes(tool).length, shape.length)
    const halfway = pose()
    assert.notDeepEqual(halfway, seated)
    assert.deepEqual(bounds(tool), rest)
    const guide = strandMuzzle(group, kind)
    const home = body.children.map(o => o.position.toArray())
    cast(12, 1)
    const taut = pose()
    assert.notDeepEqual(taut, halfway)
    cast(12, 1, .5)
    assert.deepEqual(pose(), taut)
    assert.notDeepEqual(body.children.map(o => o.position.toArray()), home)
    close(guide, strandMuzzle(group, kind))
    cast(12, .5)
    assert.deepEqual(pose(), halfway)
    // The same six metres remain when the walker has been pulled halfway.
    eye.z = -6
    cast(12, 1)
    assert.deepEqual(pose(), halfway)
    cast(12, 1, -1, true)
    assert.deepEqual(pose(), seated)
    group.userData.setActive(null)
    assert.deepEqual(body.children.map(o => o.position.toArray()), home)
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
  const [rope, , , , head] = cast.children
  assert.ok(Math.abs(bounds(head).min.y - 4) < .001)
  assert.ok(Math.abs(bounds(rope).min.y - head.getWorldPosition(new Vector3()).y) < .001)
  const count = shapes(scene).length
  update([shot], 1)
  assert.ok(shapes(scene).length > count)
  assert.ok(Math.abs(bounds(head).min.y - 2) < .001)
  assert.ok(Math.abs(bounds(rope).min.y - head.getWorldPosition(new Vector3()).y) < .001)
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

test('both tools brace at full extension and follow the same wrist path on the way back', async () => {
  const { installCanvas } = await import('./pageParts.mjs')
  installCanvas()
  const { carryView } = await import('../src/carryHand.js')
  const { hookId, wireId } = await import('../src/strandTools.js')
  const camera = new PerspectiveCamera(60, 16 / 9, .02, 50), hold = carryView(camera, new Mesh())
  const [arm] = camera.children
  for (const food of [hookId, wireId]) {
    function wrist(out, still = false) {
      const cast = out == null ? null : [0, 0, -15, out, -1]
      hold({ food, cast, foodLeft: 1, mealAge: Infinity, fling: Infinity },
        { lift: 1, release: 9 }, true, 1, still)
      return arm.position.clone()
    }
    const rest = wrist(null)
    close(rest, wrist(0))
    const half = wrist(.5), taut = wrist(1)
    assert.ok(taut.z < rest.z - .04 && taut.y > rest.y)
    close(taut, wrist(1))
    close(half, wrist(.5))
    close(rest, wrist(0))
    close(rest, wrist(1, true))
    close(rest, wrist(null))
  }
})

test('the launch point follows the line guide on desktop and portrait before the camera is drawn', async () => {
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
