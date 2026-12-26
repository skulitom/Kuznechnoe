import assert from 'node:assert/strict'
import test from 'node:test'
import { Object3D, Raycaster, Scene, Vector3 } from 'three'
import { snowField } from '../src/snowDepth.js'
import { snowDrifts } from '../src/snowDrifts.js'

function field(cover = 1) {
  const scene = new Scene(), depth = snowField((x, z) => 4 + .08 * x - .03 * z, () => cover)
  const state = { season: 3, mode: 'walk', x: 0, z: 0, yaw: 0, freshSnow: 1 }
  const print = { x: 0, z: 0, yaw: 0, side: 1, born: 0 }, play = { time: 1, prints: [print] }
  const draw = snowDrifts(scene, depth, null, {})
  const show = (x = 0, visitors = []) => draw(state, { x, z: 0 }, play, visitors)
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  const visible = () => scene.children.filter(mesh => mesh.visible)
  // Stay just off triangle edges so two faces cannot share a hit.
  function cut(x = .003, z = .007) {
    ray.ray.origin.set(x, 20, z)
    const hits = ray.intersectObjects(visible())
    assert.equal(hits.length, 1, `expected a single surface at ${x}, ${z}`)
    return depth.surface(x, z) - hits[0].point.y
  }
  return { state, depth, play, print, visible, show, cut }
}

test('overlapping steps cut one floor and push up a rim across metre seams', () => {
  const { show, cut, play, print, depth, visible } = field()
  show()
  const sink = cut()
  assert.ok(sink > .2 && sink < .27 && cut(.19) < -.015)
  assert.ok(depth.hollow(print) > .9)
  for (const x of [0, 1]) assert.ok(Math.abs(cut(x - 1e-5, .143) - cut(x + 1e-5, .143)) < .001)
  const positions = visible().map(mesh => mesh.geometry.attributes.position.version)
  show()
  assert.deepEqual(visible().map(mesh => mesh.geometry.attributes.position.version), positions)
  play.prints.push({ ...print, yaw: .7 })
  show()
  assert.ok(Math.abs(cut() - sink) < .001)
})

test('scrolling and removing a print restore both the old square and the one reusing its indices', () => {
  const { show, cut, play, depth, print } = field()
  show()
  show(8)
  assert.ok(cut() > .05 && cut() < .2)
  show(16)
  for (const x of [.003, 8.003, 16.003]) assert.ok(Math.abs(cut(x)) < 1e-5)
  show()
  assert.ok(cut() > .2)
  play.prints.length = 0
  show()
  assert.ok(Math.abs(cut()) < 1e-5)
  assert.equal(depth.hollow(print), 0)
  // Move the print and then the whole sheet beyond their first raycast bounds.
  for (const x of [16, 128]) {
    play.prints.push({ ...print, x })
    show(x)
    assert.ok(cut(x + .003) > .05)
    play.prints.length = 0
    show(x)
    assert.ok(Math.abs(cut(x + .003)) < 1e-5)
  }
})

test('shallow and cleared ground cannot take a deep impression', () => {
  for (const cover of [0, .045]) {
    const { show, cut, depth, print } = field(cover)
    show()
    assert.ok(Math.abs(cut()) < (cover ? .015 : 1e-5))
    assert.ok(depth.hollow(print) < .4)
  }
})

test('boots displace snow before a print exists and release it as they lift', () => {
  const { state, show, cut, play } = field()
  play.prints.length = 0
  const visitor = new Object3D()
  let ankle = 4.4
  visitor.userData.snowBoots = visit => visit(0, ankle, 0, .04, ankle + .35, 0, 0, 1)
  show(0, [visitor])
  assert.ok(cut() > .2)
  ankle += .5
  show(0, [visitor])
  assert.ok(Math.abs(cut()) < 1e-5)
  Object.assign(state, { sink: .28, snowDepth: .6, yaw: Math.PI / 2 })
  show()
  for (const side of [-1, 1]) assert.ok(cut(.003, side * .12) > .2)
  state.yaw = 0
  show()
  for (const side of [-1, 1]) assert.ok(cut(.003, side * .12) > .2)
  state.jump = .25
  show()
  assert.ok(Math.abs(cut(.003, .12)) < 1e-5)
  state.jump = 0
  play.speed = 1.3
  show()
  assert.ok(Math.abs(cut(.12)) < 1e-5)
  play.speed = 0
  show()
  assert.ok(cut(.12) > .2)
})

test('the sheet and its pressed patches disappear together out of winter walking mode', () => {
  const { state, show, visible, cut } = field()
  for (const away of [{ season: 1 }, { mode: 'aerial' }]) {
    Object.assign(state, { season: 3, mode: 'walk' })
    show()
    assert.ok(cut() > .2)
    Object.assign(state, away)
    show()
    assert.equal(visible().length, 0)
  }
})
