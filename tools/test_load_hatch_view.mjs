import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Raycaster, Scene, Texture, Vector3 } from 'three'
import { freightYard } from '../src/freightYard.js'
import { play } from '../src/gameMode.js'
import { loadHatch, loadYaw } from '../src/loadHatchPlan.js'
import { loadHatchView } from '../src/loadHatchView.js'
import { datum, serviceWagons } from '../src/stationPlan.js'
import { sampleWagon } from '../src/wagonNumbers.js'
import { streetProps } from '../src/streetProps.js'
import { batchesFor } from '../src/townBatch.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const at = (x, y, z) => new Vector3(x, y, z).applyAxisAngle(new Vector3(0, 1, 0), loadYaw).add(loadHatch)

function make(reduced = false) {
  const scene = new Scene(), update = loadHatchView(scene, reduced)
  const eye = at(0, -.05, 1.25)
  const show = changes => {
    update({ mode: 'walk', x: eye.x, z: eye.z, ...changes })
    scene.updateMatrixWorld()
  }
  const item = name => scene.getObjectByName(name)
  return { scene, show, item, eye }
}

test('the sample hatch is lazy, reused and absent from Explore', () => {
  const { scene, show, item } = make()
  play('explore')
  show()
  play('tuesday')
  show({ mode: 'map' })
  show({ x: 0, z: 0 })
  assert.equal(scene.children.length, 0)
  show()
  const hatch = item('load hatch')
  assert.ok(hatch.visible && !item('granite').visible)
  show({ x: 0, z: 0 })
  assert.ok(!hatch.visible)
  show()
  assert.equal(item('load hatch'), hatch)
  assert.ok(hatch.visible)
  play('explore')
  show()
  assert.ok(!hatch.visible)
})

test('every number on the standing freight identifies a single wagon, from either end and either side', () => {
  const scene = new Scene(), H = () => datum, props = streetProps(scene, H, [])
  const panels = new Map()
  function surface(width, height, paint) {
    const map = new Texture()
    panels.set(map, { width, height, paint })
    return map
  }
  freightYard({ ...props, scene, Batch: batchesFor(H), surface }, () => {})
  const letters = scene.children.find(mesh => mesh.material?.alphaTest && panels.has(mesh.material.map))
  const { width, height, paint } = panels.get(letters.material.map), marks = []
  paint({ fillText(text, x, y) {
    if (/^\d{8}$/.test(text)) marks.push({ text, u: x / width, v: 1 - y / height })
  } })
  const { uv } = letters.geometry.attributes
  assert.equal(uv.count, serviceWagons.length * 16)
  const numbers = new Set()
  for (let i = 0; i < serviceWagons.length; i++) {
    const sides = new Set()
    for (let corner = 0; corner < 4; corner++) {
      const j = 16 * i + 4 * corner
      const matches = marks.filter(({ u, v }) => u > uv.getX(j) && u < uv.getX(j + 2) && v > uv.getY(j) && v < uv.getY(j + 2))
      assert.equal(matches.length, 1)
      sides.add(matches[0].text)
    }
    assert.equal(sides.size, 1)
    assert.equal(sides.has(sampleWagon), i === 0)
    numbers.add([...sides][0])
  }
  assert.equal(sampleWagon, '61543963')
  assert.equal(numbers.size, serviceWagons.length)
})

test('the real wagon skin sits against the flange and neither the frame nor the lips block the sight line', () => {
  const { scene, show, item, eye } = make()
  const H = () => datum, props = streetProps(scene, H, [])
  freightYard({ ...props, scene, Batch: batchesFor(H), surface: () => new Texture() }, () => {})
  props.finish()
  scene.updateMatrixWorld()
  const aim = point => {
    const targets = []
    scene.traverseVisible(mesh => { if (mesh.isMesh) targets.push(mesh) })
    return new Raycaster(eye, point.sub(eye).normalize()).intersectObjects(targets, false)[0]
  }
  const wall = aim(at(0, -.05, 0))
  assert.ok(wall.point.distanceTo(at(0, -.05, -.09)) < .001)
  show()
  const hatch = item('load hatch')
  assert.equal(aim(at(.191, .049, .141)).object, item('brass latch'))
  assert.equal(aim(at(-.05, .08, .073)).object, item('sample hood'))
  for (let step = 0; step <= 10; step++) {
    show({ loadOpen: true, loadTouch: 1 - step / 10 })
    const bounds = new Box3()
    hatch.traverseVisible(mesh => {
      if (!mesh.isMesh) return
      const pos = mesh.geometry.attributes.position, v = new Vector3()
      const matrix = hatch.matrixWorld.clone().invert().multiply(mesh.matrixWorld)
      for (let i = 0; i < pos.count; i++) {
        bounds.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(matrix))
        if (v.y < -233.5) assert.ok(v.z > -11.5, 'clear of the wagon sill')
      }
    })
    assert.ok(bounds.min.z <= -90 && bounds.max.z < 300, 'attached and clear of the walkway')
    assert.ok(bounds.min.x > -590 && bounds.max.x < 590, 'between vertical ribs')
  }
  const dial = at(0, -.026, .144)
  assert.equal(aim(dial).object, item('dial and seams'))
  assert.equal(aim(at(.043, -.02, .142)).object, item('granite'))
})

test('the catch releases before the sample rolls out, and relighting never slams the hatch shut', () => {
  const { show, item } = make()
  const open = loadTouch => show({ loadOpen: true, loadTouch })
  show()
  const stone = item('granite'), tray = item('sample tray'), hood = item('sample hood')
  open(.89)
  assert.ok(item('brass latch').rotation.z > 0 && !stone.visible)
  assert.equal(tray.rotation.x, 0)
  open(.55)
  assert.ok(hood.rotation.x < 0 && tray.rotation.x > 0 && stone.visible)
  assert.equal(stone.position.z, 0)
  open(.2)
  const mid = stone.position.z
  open(0)
  assert.ok(mid > 0 && stone.position.z > mid)
  const out = stone.position.clone(), light = item('dial and seams').material.emissive, dark = light.r
  show({ loadOpen: true, loadTouch: 1, loadLit: true })
  assert.deepEqual(stone.position, out)
  assert.ok(light.r > dark && stone.visible)
  show()
  assert.ok(!stone.visible)
  assert.equal(light.r, dark)
})

test('reduced motion shows the entire sample on the first touch', () => {
  const { show, item } = make(true)
  show({ loadOpen: true, loadTouch: 1 })
  const stone = item('granite'), out = stone.position.clone()
  assert.ok(stone.visible && out.z > 0)
  show({ loadOpen: true, loadTouch: 0 })
  assert.deepEqual(stone.position, out)
})

test('the approach spreads fabrication over frames without showing an unfinished hatch', () => {
  const { show, scene, item } = make()
  const near = at(0, 0, 35)
  show(near)
  assert.equal(scene.children.length, 0)
  for (let i = 0; i < 6; i++) show(near)
  assert.ok(item('load hatch').visible && item('brass latch'))
  assert.equal(scene.children.length, 1)
  const second = make()
  second.show(near)
  second.show({ loadOpen: true })
  assert.ok(second.item('granite').visible)
})
