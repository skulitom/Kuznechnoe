import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Raycaster, Scene, Vector3 } from 'three'
import { play } from '../src/gameMode.js'
import { teaLower, teaUpper } from '../src/teaLiftPlan.js'
import { teaLiftView } from '../src/teaLiftView.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function make(reduced = false) {
  const scene = new Scene(), update = teaLiftView(scene, reduced)
  function show(time, changes = {}, upper = false) {
    const at = upper ? teaUpper : teaLower
    update({ mode: 'walk', x: at.x, z: at.z + 1, teaLiftSite: upper ? 'upper' : 'lower', ...changes }, time)
    scene.updateMatrixWorld()
  }
  const item = name => scene.getObjectByName(name)
  const steam = () => item('tea lift').children.filter(m => m.isSprite && m.visible)
  return { scene, show, item, steam }
}

test('only story walkers see the stand and both work sites reuse the same fittings', () => {
  const { scene, show, item } = make()
  play('explore')
  show(0)
  play('tuesday')
  show(0, { mode: 'map' })
  show(0, { x: 0, z: 0 })
  assert.equal(scene.children.length, 0)
  show(0)
  const stand = item('tea lift')
  assert.ok(stand.visible)
  assert.equal(item('sugar cage').position.y, -.048)
  for (const at of [teaLower, teaUpper]) {
    show(1, {}, at === teaUpper)
    assert.ok(stand.position.distanceTo(at) < .00001)
    const bounds = new Box3().setFromObject(stand)
    assert.ok(bounds.min.y <= at.y - 1.2)
    assert.ok(bounds.min.x > at.x - .22 && bounds.max.x < at.x + .22)
    assert.ok(bounds.min.z > at.z - .17 && bounds.max.z < at.z + .17)
    const eye = new Vector3(at.x, at.y + .57, at.z + 1.25)
    const aim = point => new Raycaster(eye, new Vector3().subVectors(point, eye).normalize())
      .intersectObject(stand)[0].object
    assert.equal(aim(at), item('enamel cup'))
    const e = item('time plate').getWorldPosition(new Vector3())
    assert.equal(aim(e), item('stand'))
    assert.equal(aim(e.add(new Vector3(-.03, 0, 0))), item('time plate'))
  }
  assert.equal(scene.children.length, 1)
  show(2, { mode: 'map' })
  assert.ok(!stand.visible)
})

test('heating either cup lifts a floating sugar cube and changes the digits independently of arrival', () => {
  const { show, item, steam } = make()
  const hot = { teaLiftWarm: true }
  show(0)
  const cage = item('sugar cage'), cube = item('sugar'), clock = item('time plate'), wire = item('cable')
  const digits = clock.geometry, blue = clock.material.color.getHex()
  const before = cage.position.y, slack = wire.scale.y
  assert.equal(steam().length, 0)
  show(1, hot)
  assert.notEqual(clock.geometry, digits)
  assert.notEqual(clock.material.color.getHex(), blue)
  show(1.3, hot)
  assert.ok(cage.position.y > before)
  const midway = cage.position.y
  show(2, hot)
  assert.ok(cage.position.y > midway && wire.scale.y < slack)
  const suspended = cube.position.y
  assert.ok(suspended > cage.position.y + .029)
  show(2.5, hot, true)
  assert.ok(steam().length > 0)
  show(3, { teaLiftArrival: 3 }, true)
  show(4, { teaLiftArrival: 2 }, true)
  assert.ok(cube.position.y < suspended && cage.position.y > midway)
  show(6, {}, true)
  show(7, {}, true)
  assert.ok(Math.abs(cage.position.y - before) < .0001)
  assert.equal(steam().length, 0)
  assert.equal(clock.geometry, digits)
  assert.equal(clock.material.color.getHex(), blue)
})

test('the spoon reveals the mine mark only on an unlinked warm knock at the scales', () => {
  const { show, item } = make()
  show(0)
  const badge = item('spoon token'), spoon = item('spoon'), angle = spoon.rotation.z
  const knock = { teaLiftKnock: .3, teaLiftWarm: true }
  assert.ok(!badge.visible)
  show(1, knock)
  assert.ok(badge.visible && spoon.rotation.z !== angle)
  for (const changes of [{ neural: true }, { teaLiftWarm: false }, { teaLiftKnock: 0 }, { teaLiftSite: 'upper' }]) {
    show(1, { ...knock, ...changes })
    assert.ok(!badge.visible)
  }
  show(1, knock, true)
  assert.ok(!badge.visible)
})

test('reduced motion keeps a steady spoon, cube and steam with both plate colours', () => {
  const { show, item, steam } = make(true)
  const hot = { teaLiftWarm: true }
  show(0)
  const clock = item('time plate'), cold = clock.geometry
  show(1, { ...hot, teaLiftKnock: .7 })
  assert.notEqual(clock.geometry, cold)
  const read = () => [item('spoon').rotation.z, item('sugar').position.y, ...steam().map(m => m.position.toArray())]
  const before = read()
  show(2, hot)
  assert.deepEqual(read(), before)
})

test('the beam alone lifts the sugar halfway to a different time and has no steam', () => {
  const { show, steam, item } = make()
  show(0)
  const clock = item('time plate'), cage = item('sugar cage')
  const cold = clock.geometry, low = cage.position.y
  show(.1, { teaLiftLit: true })
  show(1, { teaLiftLit: true })
  const dial = clock.geometry, middle = cage.position.y
  assert.notEqual(dial, cold)
  assert.equal(steam().length, 0)
  show(2, { teaLiftLit: true, teaLiftWarm: true })
  show(3, { teaLiftLit: true, teaLiftWarm: true })
  assert.notEqual(clock.geometry, dial)
  assert.ok(Math.abs((low + cage.position.y) / 2 - middle) < .00001)
})
