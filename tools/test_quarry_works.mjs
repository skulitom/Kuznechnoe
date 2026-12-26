import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { play } from '../src/gameMode.js'
import { clues } from '../src/questTracker.js'
import { dispatchPoint, scalePoint, trail } from '../src/quarryPath.js'
import { quarryWorks } from '../src/quarryWorks.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const floor = (x, z) => scalePoint.y - 1.2 + (z - scalePoint.z) *
  (dispatchPoint.y - scalePoint.y) / (dispatchPoint.z - scalePoint.z)
const both = clues.left | clues.right

function visit(reduced = false) {
  const scene = new T.Scene(), finishes = []
  const show = quarryWorks(scene, floor, reduced, paint => finishes.push(paint))
  function draw(at, discoveries = 0, time = 0, mode = 'walk') {
    show({ ...at, mode, discoveries }, time)
    scene.updateMatrixWorld()
    const objects = []
    scene.traverseVisible(o => { if (o.isMesh) objects.push(o) })
    return objects
  }
  return { scene, finishes, draw, get: name => scene.getObjectByName(name) }
}

test('each case stays inside its footprint and meets the eye ray at its panel', () => {
  const { scene, draw, get, finishes } = visit()
  play('explore')
  draw(dispatchPoint)
  play('tuesday')
  draw(scalePoint, 0, 0, 'map')
  draw({ x: 0, z: 0 })
  assert.equal(scene.children.length, 0)
  for (const [point, name, width, depth] of [[dispatchPoint, 'dispatch', .8, .24], [scalePoint, 'scale', 1.08, .52]]) {
    const eye = new T.Vector3(point.x, point.y + .42, point.z + 1.5)
    const toward = new T.Vector3().copy(point).sub(eye).normalize()
    const objects = draw(eye)
    const [hit] = new T.Raycaster(eye, toward).intersectObjects(objects)
    const root = get(name).parent
    assert.equal(hit.object.parent, root)
    assert.ok(hit.point.distanceTo(point) < .22)
    const { min, max } = new T.Box3().setFromObject(root)
    assert.ok(min.x >= point.x - width / 2 - .001 && max.x <= point.x + width / 2 + .001)
    assert.ok(min.z >= point.z - depth - .001 && max.z <= point.z + .061)
  }
  assert.equal(finishes.length, 1)
  assert.equal(draw({ x: 0, z: 0 }).length, 0)
})

test('the latch turns after reading, markers stand beside the trail and have two faces', () => {
  const { draw, get } = visit()
  draw(dispatchPoint)
  const latch = get('latch'), closed = latch.rotation.z
  draw(dispatchPoint, clues.dispatch, 1)
  assert.notEqual(latch.rotation.z, closed)
  for (let i = 1; i < trail.length - 1; i++) {
    draw(trail[i])
    const post = get('bench ' + i)
    const { min, max } = new T.Box3().setFromObject(post)
    const centre = new T.Vector3((max.x + min.x) / 2, max.y - .21, (max.z + min.z) / 2)
    assert.ok(Math.hypot(centre.x - trail[i].x, centre.z - trail[i].z) > .82)
    for (const p of [trail[i - 1], trail[i + 1]]) {
      const eye = new T.Vector3(p.x, floor(p.x, p.z) + 1.5, p.z)
      const [hit] = new T.Raycaster(eye, centre.clone().sub(eye).normalize()).intersectObject(post)
      assert.ok(hit && hit.point.distanceTo(centre) < .1)
    }
    assert.ok(post.geometry.attributes.position.count < 400)
  }
})

test('each punch takes its own cut, the pointer sums both and the sheet survives reading', () => {
  const { draw, get } = visit()
  const read = (bits, t) => draw(scalePoint, bits | clues.dispatch, t)
  function grooves(objects) {
    return [-.305, .282, .328].map(x => {
      const eye = new T.Vector3(scalePoint.x + x, scalePoint.y - .116, scalePoint.z + 1)
      const [hit] = new T.Raycaster(eye, new T.Vector3(0, 0, -1)).intersectObjects(objects)
      return hit.distance > 1.05
    })
  }
  const whole = [false, false, false]
  assert.deepEqual(grooves(read(0, 0)), whole)
  const [left, right] = get('scale').parent.children.filter(o => o.name === 'punch')
  const pointer = get('pointer'), rest = pointer.rotation.z
  read(clues.left, 1)
  read(clues.left, 1.34)
  assert.ok(left.position.y < -.1 && right.position.y === 0)
  assert.deepEqual(grooves(read(clues.left, 2)), [true, false, false])
  const delta = pointer.rotation.z - rest
  assert.ok(delta > 0)
  read(both, 3)
  assert.deepEqual(grooves(read(both, 4)), [true, true, true])
  assert.ok(Math.abs(pointer.rotation.z - rest - delta * 3) < 1e-6)
  assert.ok(!get('trace'))
  const developed = both | clues.developed
  assert.deepEqual(grooves(read(developed, 5)), whole)
  assert.equal(pointer.rotation.z, rest)
  const roll = get('trace'), start = roll.position.y
  read(developed, 6)
  assert.ok(roll.position.y - start > .17)
  const printed = roll.matrixWorld.clone()
  assert.ok(read(developed | clues.weighed, 7).includes(roll))
  assert.ok(roll.matrixWorld.equals(printed))
  play('explore')
  assert.equal(read(developed, 8).length, 0)
})

test('the stroke waits for the form to close, and the feed waits for a close view on foot or by map', () => {
  for (const walk of [true, false]) {
    const { get, draw } = visit()
    const marked = clues.dispatch | clues.left, ready = marked | clues.developed
    const covered = { ...scalePoint, worksOpen: true }
    draw(scalePoint, clues.dispatch)
    draw(covered, marked, 1)
    draw(covered, marked, 12)
    assert.equal(get('punch').position.y, 0)
    assert.equal(get('insert').visible, true)
    draw(scalePoint, marked, 13)
    draw(scalePoint, marked, 13.4)
    assert.ok(get('punch').position.y < -.1)
    assert.equal(get('insert').visible, false)
    draw(dispatchPoint, ready, 25)
    if (walk) draw(trail.at(-2), ready, 35)
    else draw(scalePoint, ready, 35, 'map')
    draw(scalePoint, ready, 55)
    const roll = get('trace'), start = roll.position.y
    assert.equal(get('insert').visible, true)
    draw(scalePoint, ready, 56)
    assert.ok(roll.position.y - start > .17)
    const end = roll.position.y
    draw(dispatchPoint, ready, 58)
    draw(scalePoint, ready, 60)
    assert.equal(roll.position.y, end)
  }
})

test('a single punch leaves a matching trace and reduced motion snaps to each pose', () => {
  for (const flag of [clues.left, clues.right]) {
    const { draw, get } = visit(true)
    draw(scalePoint)
    for (const bits of [clues.dispatch | flag, clues.dispatch | flag | clues.developed]) {
      const first = draw(scalePoint, bits, 1).map(item => item.matrixWorld.clone())
      assert.deepEqual(draw(scalePoint, bits, 3).map(item => item.matrixWorld), first)
    }
    const paper = get('trace').geometry.attributes
    let count = 0
    for (let i = 0; i < paper.position.count; i++) {
      const x = paper.position.getX(i)
      if (paper.position.getZ(i) > .0018) {
        assert.ok(flag === clues.left ? x < 0 : x > 0)
        count++
      }
    }
    assert.ok(count > 12)
  }
})
