import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Raycaster, Scene, Vector3 } from 'three'
import { play } from '../src/gameMode.js'
import { pressBoard, pressExit, pressLandings, pressMachine, pressPoint } from '../src/pressSidingPlan.js'
import { pressSidingView } from '../src/pressSidingView.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function make(reduced = false) {
  const scene = new Scene(), view = pressSidingView(scene, reduced)
  function show(site, changes = {}) {
    view({ mode: 'walk', x: site.x, z: site.z, ...changes })
    scene.updateMatrixWorld()
  }
  const item = name => scene.getObjectByName(name)
  return { scene, show, item }
}

// Distance from the edge of the track and machine clearance are measured
// in the local frame, with all moving vertices in their current positions.
function bounds(root) {
  const box = new Box3(), v = new Vector3()
  root.traverseVisible(mesh => {
    if (!mesh.isMesh) return
    const matrix = root.matrixWorld.clone().invert().multiply(mesh.matrixWorld)
    const pos = mesh.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) box.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(matrix))
  })
  return box
}

test('only nearby story walkers see fittings, and the steps leave the steel clear', () => {
  const { scene, show, item } = make()
  play('explore')
  show(pressBoard)
  play('tuesday')
  show(pressExit, { mode: 'map' })
  show({ x: 0, z: 0 })
  assert.equal(scene.children.length, 0)
  show(pressBoard)
  const origin = item('boarding step')
  assert.ok(origin.visible && !item('dawn press'))
  show(pressExit)
  assert.ok(!origin.visible && item('return step').visible && item('dawn press').visible)
  for (const [at, step] of [[pressBoard, origin], [pressExit, item('return step')]]) {
    show(at)
    const box = bounds(step)
    assert.ok(box.min.z > -470 && box.max.z < 470)
    const pull = step.getObjectByName('pull ring').getWorldPosition(new Vector3())
    assert.ok(pull.distanceTo(pressPoint(at, .45, 1.35, -.21)) < .001)
  }
  show(pressBoard)
  assert.equal(item('boarding step'), origin)
  assert.equal(scene.children.length, 3)
  play('explore')
  show(pressBoard)
  assert.ok(scene.children.every(o => !o.visible))
})

test('approach lowers only the requested ring, boarding turns its lamp green and departure clears it', () => {
  const { show, item } = make()
  for (const [at, name, direction] of [[pressBoard, 'boarding step', 1], [pressExit, 'return step', -1]]) {
    const order = (phase, d = direction) => show(at, { shunt: { direction: d, phase } })
    show(at)
    const stop = item(name), lamp = stop.getObjectByName('departure lamp').material.emissive
    const ring = stop.getObjectByName('pull ring'), idle = lamp.clone(), up = ring.position.y
    order('approach', -direction)
    assert.ok(lamp.equals(idle))
    order('approach')
    assert.ok(lamp.r > lamp.g && lamp.r > idle.r && ring.position.y < up)
    order('boarding')
    assert.ok(lamp.g > lamp.r && ring.position.y === up)
    order('rolling')
    assert.ok(lamp.equals(idle))
  }
})

test('the press lever is visible from all four arrival slots and no stroke crosses the footprint', () => {
  const { show, item } = make()
  show(pressMachine)
  const root = item('dawn press'), meshes = []
  root.traverseVisible(m => { if (m.isMesh) meshes.push(m) })
  const handle = pressPoint(pressMachine, .4, 1.24, .294)
  for (const p of pressLandings(1).slice(0, 4)) {
    const eye = new Vector3(p.x, p.y + 1.77, p.z)
    const [hit] = new Raycaster(eye, new Vector3().subVectors(handle, eye).normalize()).intersectObjects(meshes, false)
    assert.equal(hit.object.name, 'press lever')
  }
  for (let i = 0; i <= 40; i++) {
    show(pressMachine, { pressCycle: i / 40, pressInk: [0, 16383] })
    const { min, max } = bounds(root)
    assert.ok(min.x >= -540 && max.x <= 540 && min.z >= -540 && max.z <= 540)
  }
})

test('granite feeds first, then the rollers turn and the calendar folds up from a flat sheet', () => {
  const { show, item } = make()
  const turn = pressCycle => show(pressMachine, { pressCycle })
  turn()
  const block = item('stratified block'), ram = item('date stamp'), start = ram.position.y
  const sheet = item('morning sheet'), wall = item('calendar wall')
  assert.ok(block.visible && !sheet.visible)
  turn(.37)
  assert.ok(!block.visible && ram.position.y < start && !sheet.visible)
  turn(.67)
  const edge = sheet.position.z
  assert.ok(sheet.visible && wall.rotation.x > 1.5)
  assert.ok(item('ink roller').rotation.x < 0 && item('feed roller').rotation.x > 0)
  turn(1)
  assert.ok(sheet.position.z > edge && wall.rotation.x === 0 && item('study furniture').scale.y === 1)
  assert.equal(ram.position.y, start)
  assert.ok(!item('pencil mark'))
  turn()
  assert.ok(block.visible && !sheet.visible)
})

test('reduced motion prints immediately and a new carbon replaces the previous strokes', () => {
  const { show, item } = make(true)
  const line = [0, 255, -1, 16383]
  show(pressBoard, { shunt: { phase: 'approach', direction: 1 } })
  assert.equal(item('pull ring').position.y, 1350)
  const print = pressInk => show(pressMachine, { pressCycle: 0, pressInk })
  print(line)
  const mark = item('pencil mark')
  assert.ok(item('morning sheet').visible && !item('stratified block').visible)
  assert.equal(item('calendar wall').rotation.x, 0)
  // One initial point, a stroke and a detached dot. No join over the pen lift.
  assert.equal(mark.geometry.attributes.position.count, 12)
  print(line)
  assert.equal(item('pencil mark'), mark)
  let disposed = false
  mark.geometry.addEventListener('dispose', () => { disposed = true })
  print([5])
  assert.ok(disposed && mark.parent === null)
  assert.equal(item('pencil mark').geometry.attributes.position.count, 4)
  print([65536])
  assert.ok(!item('pencil mark'))
})

test('a scratch travels on a blank delivery too, but the room needs a return address', () => {
  const { show, item } = make()
  const send = (blankProof, claimMark) => show(pressMachine, {
    pressCycle: 1, blankProof, claimMark, pressInk: [2, 17, 50, -1, 72, 1144],
  })
  send(true, 'fish')
  const envelope = item('unaddressed envelope')
  assert.ok(envelope.visible && item('pencil mark').visible)
  assert.ok(!item('calendar wall').visible && !item('study furniture').visible && !item('home die'))
  send(false, 'fish')
  assert.ok(!envelope.visible && item('calendar wall').visible && item('study furniture').visible)
  const seal = item('home die')
  assert.equal(seal.userData.symbol, 'fish')
  send(false, 'pine')
  assert.ok(!seal.parent)
  assert.equal(item('home die').userData.symbol, 'pine')
  send(true)
  assert.ok(envelope.visible && !item('home die').visible)
})
