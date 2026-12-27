import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { climbView } from '../src/climbView.js'

function setup() {
  const scene = new T.Scene(), draw = climbView(scene), camera = new T.PerspectiveCamera()
  camera.position.set(0, 1.7, .48)
  function show(grade, climb, over = null, helping = null, guard = null) {
    draw(climb, over, camera, 0, helping, null, guard, { wrapGrade: grade, padGrade: grade })
    scene.updateMatrixWorld(true)
    const wraps = [], pads = []
    scene.traverseVisible(o => {
      if (o.name === 'wraps') wraps.push(o)
      if (o.name === 'pads') pads.push(o)
    })
    return { wraps, pads }
  }
  return { show, scene }
}

const wall = (t, hold) => ({
  nx: 0, nz: 1,
  limbs: [true, false].flatMap(hand => [-1, 1].map(side => ({
    hand, side, t, bare: hold === 'bare', cord: hold === 'rope',
    fx: .19 * side, fy: hand ? 1.32 : .05, fz: 0,
    x: .3 * side, y: hand ? 1.82 : .59, z: 0,
    ax: 0, ay: 0, az: 1, bx: 0, by: 0, bz: 1,
  }))),
})

test('plain sleeves and knees stay unchanged, both sides share the fittings and change grade together', () => {
  const { show, scene } = setup(), pose = wall(1, 'edge')
  const plain = { wraps: [], pads: [] }
  assert.deepEqual(show(0, pose), plain)
  const first = show(1, pose), second = show(2, pose)
  for (const name of ['wraps', 'pads']) {
    const [a, b] = second[name]
    assert.equal(a, first[name][0])
    assert.equal(a.geometry, b.geometry)
    assert.equal(a.material, b.material)
    const upgraded = a.geometry
    show(1, pose)
    assert.notEqual(a.geometry, upgraded)
    show(2, pose)
    assert.equal(a.geometry, upgraded)
  }
  assert.deepEqual(show(0, pose), plain)
  assert.equal(scene.getObjectByName('wraps'), undefined)
  assert.equal(scene.getObjectByName('pads'), undefined)
})

test('wraps stay round each cuff and shells follow the two knee joints through a swing', () => {
  const { show, scene } = setup()
  const thighs = scene.children[0].children.filter(o => o.geometry?.parameters?.radius === .1 && o.geometry.type === 'CapsuleGeometry')
  assert.equal(thighs.length, 2)
  for (const grade of [1, 2]) for (const hold of ['bare', 'rope', 'edge']) for (const t of [0, .3, .7, 1]) {
    const { wraps, pads } = show(grade, wall(t, hold))
    assert.equal(wraps.length, 2)
    assert.equal(pads.length, 2)
    for (const wrap of wraps) {
      assert.ok(wrap.matrixWorld.equals(wrap.parent.matrixWorld))
      const ray = new T.Raycaster(new T.Vector3(.011, -.053, .2).applyMatrix4(wrap.matrixWorld),
        new T.Vector3(0, 0, -1).transformDirection(wrap.matrixWorld))
      assert.equal(ray.intersectObject(wrap.parent)[0].object, wrap)
    }
    for (const [i, pad] of pads.entries()) {
      assert.ok(pad.position.distanceTo(thighs[i].position) < 1e-7)
      assert.ok(Math.abs(pad.quaternion.length() - 1) < 1e-6)
      const normal = new T.Vector3(0, 1, 0).applyQuaternion(pad.quaternion)
      assert.ok(normal.x * (i ? 1 : -1) > .5)
      const ray = new T.Raycaster(pad.localToWorld(new T.Vector3(.011, .2, 0)), normal.negate())
      const hit = ray.intersectObject(pad)[0]
      assert.ok(hit && hit.distance > .07 && hit.distance < .09)
    }
  }
})

test('mantling, reaching for a friend and belaying show only the visible cuffs', () => {
  const { show } = setup()
  show(2, wall(1, 'bare'))
  const press = { x: 0, y: 1.2, z: 0, nx: 0, nz: 1, rise: [0, 0], level: true, t: .3 }
  const mantle = show(2, null, press)
  assert.equal(mantle.wraps.length, 2)
  assert.equal(mantle.pads.length, 0)
  assert.equal(show(2, null, { ...press, t: .9 }).wraps.length, 0)
  const at = { x: 0, y: .1, z: .8, to: { x: 0, y: -.6, z: .9 }, lift: 1 }
  for (const side of [-1, 1]) assert.equal(show(2, null, null, { ...at, side }).wraps.length, 1)
  assert.equal(show(2, null, null, null, [at, { ...at, x: .2 }]).wraps.length, 2)
  assert.deepEqual(show(2, null), { wraps: [], pads: [] })
})
