import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { bodyShape } from '../src/bodyShape.js'
import { splinterView } from '../src/splinterView.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()

test('the splinter walks its original course in the local outfit, then fades', () => {
  const scene = new Scene(), show = splinterView(scene, false)
  const s = { mode: 'walk', x: 12, z: 20, yaw: 0, hat: null }
  const player = { surface: () => 7 }
  function draw(splintered) {
    show({ ...s, splintered }, 2, player)
    scene.updateMatrixWorld()
  }
  draw(30)
  const [echo] = scene.children, body = echo.getObjectByName('body')
  assert.equal(body.geometry, bodyShape(2, { hat: null }).geometry)
  assert.equal(body.material.opacity, 0)
  assert.ok(echo.position.z < s.z - 3)
  assert.equal(echo.position.y, 7)
  const from = echo.position.z
  s.yaw = Math.PI / 2
  for (let i = 1; i <= 45; i++) draw(30 - i / 30)
  assert.ok(echo.position.z < from - 1.5)
  assert.equal(echo.position.x, s.x)
  const visible = []
  echo.traverseVisible(o => { if (o.isMesh) visible.push(o) })
  assert.deepEqual(visible, [body])
  assert.ok(body.material.transparent && !body.material.depthWrite && !body.castShadow && !body.receiveShadow)
  assert.ok(body.material.opacity > .1 && body.material.opacity < .3)
  draw(27.1)
  assert.ok(body.material.opacity < .01)
  draw(27)
  assert.equal(scene.children.length, 0)
  Object.assign(s, { top: 'summerTee', shoes: 'trainers', bareHands: true })
  draw(19)
  assert.equal(body.geometry, bodyShape(2, s).geometry)
  assert.equal(scene.children[0], echo)
  assert.ok(echo.position.x < s.x - 3)
  draw(0)
  assert.equal(scene.children.length, 0)
})

test('no figure or surface work during travel, in photo views or with reduced motion', () => {
  const scene = new Scene(), show = splinterView(scene, false)
  const s = { mode: 'walk', splintered: 29 }, player = { surface: assert.fail }
  show({ ...s, splintered: 0 }, 0, player)
  show({ ...s, target: {} }, 0, player)
  show({ ...s, seat: {} }, 0, player)
  show({ ...s, mode: 'map' }, 0, player)
  show(s, 0)
  splinterView(scene, true)(s, 0, player)
  assert.equal(scene.children.length, 0)
})
