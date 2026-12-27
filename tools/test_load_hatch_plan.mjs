import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Scene, Texture, Vector3 } from 'three'
import { coachGlass } from '../src/coachGlassPlan.js'
import { freightYard } from '../src/freightYard.js'
import { play } from '../src/gameMode.js'
import { loadHatch, loadHatchTarget, loadYaw, nearHatch } from '../src/loadHatchPlan.js'
import { footRails } from '../src/railFootpath.js'
import { throughRoute } from '../src/railRoute.js'
import { trackRuns } from '../src/railTrack.js'
import { stationPoint } from '../src/railwayPath.js'
import { snowCatch, snowField } from '../src/snowDepth.js'
import { datum, railLocal, railPoint, stationFloor } from '../src/stationPlan.js'
import { streetProps } from '../src/streetProps.js'
import { entry } from '../src/ticketPlan.js'
import { batchesFor } from '../src/townBatch.js'
import { eyeHeight, walker } from '../src/walk.js'
import { trunkRadius } from '../src/woodFloorPlan.js'
import { land, roads, terrain as H, town, trees, water } from './land.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const point = (x, y, z) => new Vector3(x, y, z).applyAxisAngle(new Vector3(0, 1, 0), loadYaw).add(loadHatch)
const handle = point(.191, .049, .141)
const stand = (side, front) => {
  const { x, z } = point(side, 0, front)
  return { x, z, mode: 'walk' }
}

test('walk from the second window past the bin to the wagon and ticket office clear of the through line', () => {
  const { beds } = footRails(town, H)
  const route = throughRoute(trackRuns(town.rails, beds, H), beds)
  const snowDepth = snowField(H, snowCatch({ trodden: roads, landKind: land,
    clear: water, walks: { pavingDistance: () => Infinity } }))
  const [u] = railLocal(coachGlass.x, coachGlass.z)
  const [x, z] = railPoint(u, .92)
  for (const season of [1, 3]) {
    const s = { x, z, mode: 'walk', yaw: 0, pitch: 0, season, weather: 'clear', freshSnow: 1 }
    snowDepth.weather(s)
    const p = walker(town, s, true, (x, z) => stationFloor(x, z, H(x, z)), H, [], undefined, {
      snowDepth, round(x, z, visit) {
        trees.each(x, z, .9, (a, b, tall) => visit(a, b, trunkRadius(tall)))
      },
    })
    assert.deepEqual(p.start(x, z, 0), { x, z })
    p.reset()
    function go(a, b) {
      s.yaw = Math.atan2(s.x - a, s.z - b)
      for (let i = 0; i < 300 && Math.hypot(s.x - a, s.z - b) > .12; i++) {
        p.step(.03, 0, -1, false)
        assert.ok(route.nearest(s.x, s.z).distance > 20)
      }
      p.stop()
      assert.ok(Math.hypot(s.x - a, s.z - b) <= .12)
      assert.ok(!s.jump && !s.swimming && !s.stuck && !p.climbing)
    }
    go(...railPoint(10, .05))
    go(...railPoint(-7, .05))
    const host = stand(0, 1.4), guest = stand(1, 1.4)
    go(host.x, host.z)
    const eye = () => p.surface(s.x, s.z) + eyeHeight(s)
    assert.equal(loadHatchTarget(s, eye, () => 0)?.kind, 'loadHatch')
    assert.ok(nearHatch({ ...guest, y: p.surface(guest.x, guest.z) }))
    assert.deepEqual(p.start(guest.x, guest.z, 0), { x: guest.x, z: guest.z })
    // The extended tray stays within the wagon's existing collision margin.
    assert.ok(p.start(loadHatch.x, loadHatch.z, 0).error)
    const lip = stand(0, .22)
    assert.ok(p.start(lip.x, lip.z, 0).error)
    const porch = stationPoint(entry.x, entry.w + 1.15)
    go(...railPoint(4, -7.4))
    go(porch.x, porch.z)
  }
})

test('the real wagon leaves a clear plate between ribs, above the sill and visible to two walkers', () => {
  const scene = new Scene(), props = streetProps(scene, H, [])
  freightYard({ ...props, scene, Batch: batchesFor(H), surface: () => new Texture() }, () => {})
  props.finish()
  scene.updateMatrixWorld()
  const meshes = []
  scene.traverseVisible(m => { if (m.isMesh) meshes.push(m) })
  for (const x of [-.4, 0, .4]) for (const y of [-.2, .2]) {
    const from = point(x, y, 1.4)
    const ray = new Raycaster(from, point(x, y, 0).sub(from).normalize(), 0, 1.6)
    const [wall] = ray.intersectObjects(meshes, false)
    assert.ok(wall?.point.distanceTo(point(x, y, -.09)) < .0001)
  }
  for (const [side, front] of [[0, .38], [0, 1.4], [1, 1.4], [-1, 1.4]]) {
    const s = stand(side, front)
    const eye = () => stationFloor(s.x, s.z, H(s.x, s.z)) + 1.77
    const from = new Vector3(s.x, eye(), s.z)
    const to = p => new Vector3().copy(p).sub(from)
    for (const target of [loadHatch, handle]) {
      const ray = new Raycaster(from, to(target).normalize(), 0, to(target).length())
      assert.equal(ray.intersectObjects(meshes, false).length, 0)
      const hit = loadHatchTarget(s, eye, at => to(target).angleTo(to(at)))
      assert.equal(hit?.what, 'hatch')
      assert.equal(hit.at, loadHatch)
    }
  }
})

test('friends nearby, no remote use, through-wall reach or Explore target', () => {
  const s = stand(0, 1.4)
  const target = (change, height = 1.77, off = 0) =>
    loadHatchTarget({ ...s, ...change }, () => datum + height, () => off)
  assert.ok(nearHatch(stand(0, 2.8)))
  assert.ok(!target(stand(0, 2.8)))
  for (const change of [stand(0, 4), stand(0, -.6), stand(0, -4), { roof: true }, { y: datum + 2 }]) {
    assert.equal(nearHatch({ ...s, ...change }), false)
    assert.ok(!target(change))
  }
  for (const change of [{ seat: {} }, { mode: 'map' }, { jump: 1 }, { binoculars: true }, { hold: true }])
    assert.ok(!target(change))
  assert.ok(!target({}, 3.2) && !target({}, 1.77, .4))
  play('explore')
  assert.ok(!nearHatch(s) && !target({}))
})
