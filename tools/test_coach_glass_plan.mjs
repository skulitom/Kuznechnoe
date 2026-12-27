import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Scene, Texture, Vector3 } from 'three'
import { coachGlass, coachGlassTarget, coachPalms, coachSide, coachYaw } from '../src/coachGlassPlan.js'
import { play } from '../src/gameMode.js'
import { choose } from '../src/offers.js'
import { passengerTrains } from '../src/passengerTrains.js'
import { sideSteps } from '../src/railwayPath.js'
import { coaches, datum, deck, express, railLocal, railPoint, stationFloor, trainBlocked } from '../src/stationPlan.js'
import { streetProps } from '../src/streetProps.js'
import { walkingTerrain } from '../src/terrainPlan.js'
import { batchesFor } from '../src/townBatch.js'
import { eyeHeight, walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const town = readTown(), { H } = walkingTerrain(readHeights(), town)
const pane = new Vector3().copy(coachGlass)
const [u] = railLocal(pane.x, pane.z)
const at = (along, w) => {
  const [x, z] = railPoint(along, w)
  return { x, z }
}

function trainWalker(start, w) {
  const s = { ...at(start, w), yaw: 0, pitch: 0, mode: 'walk', season: 1 }
  const p = walker(town, s, true, (x, z) => stationFloor(x, z, H(x, z)), H)
  p.reset()
  const eye = () => p.surface(s.x, s.z) + eyeHeight(s)
  const look = target => {
    s.yaw = Math.atan2(s.x - target.x, s.z - target.z)
    s.pitch = Math.atan2(eye() - target.y, Math.hypot(s.x - target.x, s.z - target.z))
  }
  const off = target => new Vector3(-Math.sin(s.yaw), -Math.tan(s.pitch), -Math.cos(s.yaw))
    .angleTo(new Vector3(target.x - s.x, target.y - eye(), target.z - s.z))
  const offer = () => choose([() => coachGlassTarget(s, eye, off), () => {
    const what = s.seat || p.seatAction()
    return what && { kind: 'seat', what, off: .12 }
  }])
  function go(along, w) {
    const { x, z } = at(along, w)
    s.yaw = Math.atan2(s.x - x, s.z - z)
    for (let t = 0; t < 250 && Math.hypot(s.x - x, s.z - z) > .12; t++) p.step(.03, 0, -1, false)
    p.stop()
    assert.ok(Math.hypot(s.x - x, s.z - z) <= .12)
    assert.ok(!s.jump && !s.seat)
  }
  return { s, p, go, look, eye, offer }
}

test('from the platform stairs the same print can be reached through the open red doors', () => {
  const { s, go, look, offer } = trainWalker(sideSteps.u, sideSteps.w - .65)
  const door = coaches[0].doors[0]
  go(sideSteps.u, .92)
  look(pane)
  assert.equal(offer()?.what, 'outside')
  assert.ok(trainBlocked(pane.x, pane.z))
  go(door.u, .92)
  assert.equal(coachSide(s), undefined)
  go(door.u, express.w)
  go(u, express.w)
  look(pane)
  assert.equal(offer()?.what, 'inside')
})

test('a seat stays available below the print and looking away lets either passenger stand', () => {
  const { s, p, look, offer } = trainWalker(u, express.w)
  let friend
  for (const window of [true, false]) {
    look(pane)
    assert.equal(offer()?.kind, 'coachGlass')
    s.pitch = .93
    assert.equal(offer()?.kind, 'seat')
    assert.ok(p.toggleSeat(friend))
    assert.ok(s.seat)
    if (window) {
      friend = { ...s.seat, seatYaw: s.seat.yaw }
      assert.equal(coachSide(friend), 'inside')
      assert.equal(offer()?.what, 'inside')
    }
    for (const palm of coachPalms) {
      look(new Vector3().copy(palm).applyAxisAngle(new Vector3(0, 1, 0), coachYaw).add(pane))
      assert.equal(offer()?.what, 'inside')
    }
    s.pitch = .8
    assert.equal(offer()?.kind, 'seat')
    assert.ok(p.toggleSeat())
  }
})

test('real coach shell, seals, seats and handrails leave sight lines to the glazing', () => {
  const scene = new Scene(), props = streetProps(scene, H, [])
  const Batch = batchesFor(H), solid = new Batch()
  const update = passengerTrains({ ...props, scene, Batch, solid, surface: () => new Texture() }, () => {})
  props.finish()
  solid.finish(scene)
  update(pane, { timeOfDay: 'daytime' }, 1)
  scene.updateMatrixWorld()
  const meshes = []
  scene.traverseVisible(m => { if (m.isMesh) meshes.push(m) })
  const outside = new Vector3(Math.sin(coachYaw), 0, Math.cos(coachYaw))
  for (const [along, w, height] of [
    [sideSteps.u, .9, 1.77], [u - .9, 1.85, 1.77], [u + .9, 1.85, 1.77],
    [u, express.w, 1.77], [u - .9, express.w, 1.77], [u + .9, express.w, 1.77],
    [16.30, express.w - 1.21, 1.268], [16.30, express.w - .71, 1.268],
  ]) {
    const { x, z } = at(along, w)
    const from = new Vector3(x, datum + deck + height, z)
    const ray = new Raycaster(from, pane.clone().sub(from).normalize(), 0, from.distanceTo(pane) + .04)
    const [hit] = ray.intersectObjects(meshes, false)
    assert.ok(hit?.object.material.transparent)
    assert.ok(hit.point.distanceTo(pane) < .02)
    assert.ok(Math.abs(hit.point.sub(pane).dot(outside) + .005) < .0001)
  }
})

test('no reach from the next row, opposite seats, stairs, through walls or in Explore', () => {
  const { s, eye } = trainWalker(u, .9)
  const aim = change => coachGlassTarget({ ...s, ...change }, eye, () => 0)
  for (const change of [at(u, 2.2), at(u, -.5), at(u, 5), at(u + 1.5, .9),
    { ...at(17.255, 2.58), seat: {} }, { ...at(16.30, 5), seat: {} }, { ...at(u, express.w), seat: {} },
    { jump: .1 }, { roof: true }, { y: datum + deck + 3 }, { seatMotion: {} },
    { binoculars: true }, { onShoulders: true }, { mode: 'map' }]) assert.equal(aim(change), undefined)
  assert.equal(coachGlassTarget({ ...s, ...at(u + .5, express.w) }, () => datum + deck + 1.15, () => 0), undefined)
  play('explore')
  assert.ok(!coachSide(s) && !aim({}))
})
