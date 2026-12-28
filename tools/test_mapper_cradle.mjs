import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { atOnce } from '../src/frameBudget.js'
import { play } from '../src/gameMode.js'
import { oldSet } from '../src/litterPlan.js'
import { lostPlay } from '../src/lostPlan.js'
import { mapperId } from '../src/mapperPlan.js'
import { redLeadEnd } from '../src/partModel.js'
import { binApronLift } from '../src/shopPlan.js'
import { pocket } from '../src/pocket.js'
import { walkingTerrain } from '../src/terrainPlan.js'
import { installCanvas } from './pageParts.mjs'
import { collectToken } from './tokenFixture.mjs'
import { readHeights, readTown } from './townData.mjs'

installCanvas()
const { lostView } = await import('../src/lostModel.js')
const { H } = walkingTerrain(readHeights(), readTown())
test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function site(reduced = false) {
  const scene = new T.Scene(), show = lostView(scene, reduced), bag = pocket(undefined, null, null)
  const s = { x: 1190.3, z: 113.4, mode: 'walk', pitch: .7, yaw: Math.PI }
  const finds = lostPlay({ s, player: { surface: H }, bag, ground: H })
  const base = finds.spots.find(p => p.id === mapperId)
  const [model] = atOnce(show.prepare([base]))
  function draw(metres = 1.4) {
    show([base], { x: base.x, z: base.z - metres }, finds.gone, .25)
    scene.updateMatrixWorld()
  }
  return { bag, s, scene, model, base, draw, finds }
}

test('a dead set at the end of the red lead, the original stamp underneath, an empty stand after pickup', () => {
  const { scene, model, draw, finds, bag } = site()
  const hinge = model.getObjectByName('map hinge'), stamp = model.getObjectByName('pine')
  const [shoe, radio] = hinge.children, pilot = radio.children.find(c => c.isSprite)
  draw()
  assert.ok(model.visible && radio.visible && !pilot.visible && !stamp.visible)
  assert.equal(hinge.rotation.x, Math.PI / 2)
  assert.ok(!finds.target())
  assert.ok(collectToken(bag))
  draw()
  assert.equal(hinge.rotation.x, Math.PI / 2)
  assert.ok(!pilot.visible && !stamp.visible)
  assert.ok(bag.installChip())
  draw()
  assert.ok(stamp.visible && pilot.visible && hinge.rotation.x < 0)
  assert.equal(finds.target()?.id, mapperId)
  assert.ok(!model.getObjectByName('fish').visible)
  assert.ok(!model.getObjectByName('moon').visible)
  bag.note('devices', mapperId)
  draw()
  assert.ok(!finds.target())
  assert.ok(model.visible && shoe.visible && !radio.visible && !pilot.visible && stamp.visible)
  assert.equal(scene.children.length, 1)
  draw(61)
  assert.ok(!model.visible)
  play('explore')
  draw()
  assert.ok(!model.visible && !site().model)
})

test('the cable joins the television on the sloping paving and the feet clear the plate during the swing', () => {
  const { bag, model, base, draw } = site()
  assert.ok(collectToken(bag) && bag.installChip())
  draw()
  const tray = model.getObjectByName('TV test stand'), hinge = model.getObjectByName('map hinge')
  const [u, height, w] = redLeadEnd, [x, z] = oldSet.point(u, w)
  const end = new T.Vector3(x, H(oldSet.x, oldSet.z) + oldSet.lift + height, z)
  const nearest = new T.Vector3(), vertices = tray.geometry.attributes.position
  let gap = Infinity
  for (let i = 0; i < vertices.count; i++) {
    nearest.fromBufferAttribute(vertices, i).applyMatrix4(tray.matrixWorld)
    gap = Math.min(gap, nearest.distanceTo(end))
  }
  assert.ok(gap < .0031)
  const pivot = hinge.getWorldPosition(new T.Vector3()), vertex = new T.Vector3()
  assert.ok(Math.abs(base.tip) > .01)
  let last = -Infinity
  for (let i = 0; i <= 32; i++) {
    draw(2.35 + i / 32 * 2.25)
    assert.ok(hinge.rotation.x > last)
    last = hinge.rotation.x
    assert.deepEqual(hinge.getWorldPosition(new T.Vector3()), pivot)
    const inverse = tray.matrixWorld.clone().invert()
    let clearance = Infinity
    hinge.traverse(mesh => {
      if (!mesh.isMesh) return
      const points = mesh.geometry.attributes.position, matrix = inverse.clone().multiply(mesh.matrixWorld)
      for (let j = 0; j < points.count; j++)
        clearance = Math.min(clearance, vertex.fromBufferAttribute(points, j).applyMatrix4(matrix).y)
    })
    assert.ok(clearance > .013, String(clearance))
  }
  assert.equal(last, Math.PI / 2)
  draw()
  const raised = hinge.rotation.x
  draw(3.8)
  assert.ok(hinge.rotation.x > raised)
  draw()
  assert.equal(hinge.rotation.x, raised)
})

test('reduced motion shows the linked portable set upright from either side of the square', () => {
  const { model, draw, bag } = site(true), hinge = model.getObjectByName('map hinge')
  draw()
  assert.equal(hinge.rotation.x, Math.PI / 2)
  assert.ok(collectToken(bag) && bag.installChip())
  draw(12)
  const up = hinge.rotation.x
  draw(2)
  assert.ok(up < 0)
  assert.equal(hinge.rotation.x, up)
})

test('only the four rubber feet sink into the actual shop paving, leaving the lead and slip in view', () => {
  const { model, base, draw } = site()
  draw()
  const tray = model.getObjectByName('TV test stand'), point = new T.Vector3()
  const feet = new Set()
  const vertices = tray.geometry.attributes.position
  for (let i = 0; i < vertices.count; i++) {
    point.fromBufferAttribute(vertices, i)
    const foot = point.y < -.009
    if (foot) feet.add([point.x < 0, point.z < .06].join())
    point.applyMatrix4(tray.matrixWorld)
    const height = point.y - H(point.x, point.z) - binApronLift
    if (foot) assert.ok(height < 0, 'floating foot ' + height)
    else assert.ok(height > .0008, 'under paving ' + height)
  }
  assert.equal(feet.size, 4)
  assert.ok(base.y > H(base.x, base.z) + binApronLift)
})
