import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { app, newPage } from './smallPage.mjs'
import { dialId } from '../src/dialPlan.js'
import { wristGlance } from '../src/wristGlance.js'
import { wristView } from '../src/wristView.js'

function walk() {
  newPage()
  const s = { mode: 'walk', watch: { day: 3, time: '12:34' }, food: 'thermos' }
  const worn = { watch: 'watch' }, bag = { wornTools: () => worn, dial: 0 }
  const wrist = wristGlance(app, s, bag)
  return { s, worn, bag, wrist, label: app.querySelector('#wristGlance') }
}

test('a tap raises a live watch, a second tap lowers it, a hold keeps it up', () => {
  const { s, wrist, label } = walk()
  assert.ok(label.hidden)
  wrist.toggle()
  assert.ok(wrist.step(.15, false))
  assert.ok(wrist.pose.lift > 0 && wrist.pose.lift < 1)
  wrist.step(.3, false)
  assert.deepEqual(wrist.pose, { wrist: 'watch', lift: 1, time: '12:34', day: 3 })
  assert.equal(label.querySelector('time').textContent, '12:34')
  assert.equal(wrist.step(.1, false), false, 'the watch need not redraw until a tick')
  s.watch.time = '12:35'
  assert.ok(wrist.step(4, true))
  assert.equal(wrist.pose.time, '12:35')
  wrist.step(.3, false)
  assert.ok(!wrist.active && label.hidden)
  wrist.toggle()
  wrist.step(.45, false)
  wrist.toggle()
  wrist.step(.1, false)
  assert.ok(wrist.pose.lift < 1)
  wrist.step(.2, false)
  assert.equal(wrist.pose, null)
  assert.equal(s.food, 'thermos')
})

test('reduced motion skips the lift, a modal or another gesture cancels the glance', () => {
  const { s, wrist, label } = walk()
  wrist.toggle()
  wrist.step(.01, false, true)
  assert.equal(wrist.pose.lift, 1)
  wrist.step(.01, true, false, true)
  assert.ok(label.hidden)
  for (const conflict of ['binoculars', 'wave', 'climb', 'seat', 'target']) {
    s[conflict] = { cycle: true }
    wrist.toggle()
    wrist.step(.01, true, true)
    assert.ok(!wrist.active && label.hidden, conflict)
    delete s[conflict]
  }
})

test('the wrist reads only equipped gear, and Explore uses the local clock', () => {
  const { s, worn, bag, wrist, label } = walk()
  delete worn.watch
  wrist.toggle()
  wrist.step(.4, false)
  assert.equal(label.dataset.wrist, 'empty')
  assert.equal(label.querySelector('time').textContent, '')
  assert.ok(label.querySelector('span').textContent)
  worn.watch = dialId
  wrist.step(.1, false)
  assert.equal(wrist.pose.time, '--:--')
  assert.ok(label.querySelector('span').textContent)
  bag.dial = 1
  wrist.step(.1, false)
  assert.equal(wrist.pose.time, '12:34')
  assert.equal(label.querySelector('span').textContent, '')
  delete s.watch
  worn.watch = 'watch'
  const local = () => new Date().toTimeString().slice(0, 5)
  const before = local()
  wrist.step(.1, false)
  assert.ok([before, local()].includes(wrist.pose.time))
  wrist.step(4, false)
  assert.equal(wrist.pose, null)
})

test('the display stays in view on wide and narrow screens and keeps its texture between minutes', () => {
  const { s, wrist } = walk()
  const camera = new PerspectiveCamera(73, 1, .12, 6400)
  const show = wristView(camera)
  wrist.toggle()
  wrist.step(.4, false)
  show(wrist.pose, 0, s)
  let glass
  camera.traverse(node => { if (node.material?.map?.isCanvasTexture) glass = node })
  const texture = glass.material.map, revision = texture.version
  for (const [aspect, fov] of [[.48, 73], [1.77, 73], [2.3, 47], [1.3, 92]]) {
    camera.aspect = aspect
    camera.fov = fov
    camera.updateProjectionMatrix()
    show(wrist.pose, 0, s)
    camera.updateMatrixWorld()
    const vertices = glass.geometry.attributes.position
    const points = Array.from({ length: vertices.count }, (_, i) =>
      new Vector3().fromBufferAttribute(vertices, i).applyMatrix4(glass.matrixWorld).project(camera))
    for (const { x, y, z } of points) assert.ok(Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) < 1)
    assert.ok((points[1].x - points[0].x) * Math.max(1, aspect) > .3, 'readable width')
    assert.ok(points[0].y > points[2].y, 'right way up')
  }
  assert.equal(texture.version, revision)
  show({ ...wrist.pose, time: '12:35' }, 0, s)
  assert.ok(texture.version > revision)
  show(null)
  assert.ok(!camera.children[0].visible)
})
