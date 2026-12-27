import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { dutyCableView } from '../src/dutyCable.js'
import { feederModel } from '../src/feederModel.js'
import { play } from '../src/gameMode.js'
import { entry, inner, level, mainOpening, powerHouse, shell, windows } from '../src/powerHousePlan.js'
import { enamel } from '../src/strandFinish.js'
import { powerEntry, powerPoint } from '../src/substationPlan.js'

const yard = { mode: 'walk', x: 489, z: -115 }
const ground = 17.89
test.afterEach(() => play('explore'))

test('an ordinary cable is present before any finds, built once for nearby Story walkers only', () => {
  const scene = new T.Scene()
  let calls = 0
  const show = dutyCableView(scene, (x, z) => {
    calls++
    assert.deepEqual([x, z], powerPoint(0, 0))
    return ground
  })
  play('explore')
  show(yard)
  play('tuesday')
  show({ ...yard, x: 1000 })
  show({ ...yard, mode: 'fly' })
  assert.equal(scene.children.length, 0)
  show(yard)
  const [wire] = scene.children
  assert.ok(wire.isMesh && wire.visible && !wire.castShadow && !wire.receiveShadow)
  show({ ...yard, x: 1000 })
  assert.equal(wire.visible, false)
  show(yard)
  assert.ok(wire.visible)
  assert.equal(calls, 1)
  assert.deepEqual(scene.children, [wire])
  play('explore')
  show(yard)
  assert.equal(wire.visible, false)
})

// Sample the silhouette from the walker's side. The real mesh must not
// capture a ray intended for the gate or a switch behind it.
function sign(mesh, [x, z], [u, w], h) {
  const eye = new T.Vector3(x, h + .036, z)
  const direction = new T.Vector3(u - x, 0, w - z)
  const ray = new T.Raycaster(eye, direction.clone().normalize(), 0, direction.length() + .01)
  assert.equal(ray.intersectObject(mesh).length, 0)
  const [hit] = ray.intersectObject(new T.Mesh(mesh.geometry, mesh.material))
  assert.ok(hit)
  assert.ok(Math.abs(direction.length() - hit.distance - .048) < .001)
  assert.equal(new T.Color().fromBufferAttribute(mesh.geometry.attributes.color, hit.face.a).getHex(), enamel)
}

test('the same handset faces the lane, the end wall, the porch and both interior approaches', () => {
  const scene = new T.Scene(), group = new T.Group()
  play('explore')
  feederModel(group)
  assert.equal(group.children.length, 0)
  play('tuesday')
  dutyCableView(scene, () => ground)(yard)
  const [wire] = scene.children
  const u = powerEntry.buttonX
  sign(wire, powerPoint(u, 1), powerPoint(u, .087), ground + .065 + 1.97)
  sign(wire, powerHouse.point(shell.right + 1, 6.15), powerHouse.point(shell.right + .1, 6.15), level + 1.56)
  sign(wire, powerHouse.point(entry.x + 1.21, -1), powerHouse.point(entry.x + 1.21, 0), level + 1.56)
  feederModel(group)
  const signs = group.getObjectByName('duty room handsets')
  for (const { right, top, gap } of [inner[0], inner[6]]) {
    const z = -(gap[0] + gap[1]) / 2
    sign(signs, [right + 1, z], [right, z], top + .22)
  }
})

test('the wire runs above the gate and double doors, then below the milky panes', () => {
  play('tuesday')
  const scene = new T.Scene()
  dutyCableView(scene, () => ground)(yard)
  const { color, position } = scene.children[0].geometry.attributes
  const c = new T.Color(), [gx, gz] = powerPoint(0, 0)
  let gate = false, doors = false
  const seen = new Set()
  for (let i = 0; i < position.count; i++) {
    if (c.fromBufferAttribute(color, i).getHex() !== 0xb34229) continue
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const [u, d] = powerHouse.coords(x, z)
    if (Math.hypot(x - gx, z - gz) < powerEntry.width / 2) {
      assert.ok(y > ground + .065 + powerEntry.height)
      gate = true
    }
    if (d >= mainOpening.left && d <= mainOpening.right) {
      assert.ok(u > shell.right && y > level + mainOpening.pane)
      doors = true
    }
    for (const pane of windows) if (pane.milky && u >= pane.left && u <= pane.right) {
      assert.ok(d < 0 && y < level + pane.low - .04)
      seen.add(pane)
    }
  }
  assert.ok(gate && doors)
  assert.equal(seen.size, 2)
})
