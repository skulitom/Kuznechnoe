import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Scene, Vector3 } from 'three'
import { play } from '../src/gameMode.js'
import { hatchHandle, loadHatchTarget } from '../src/loadHatchPlan.js'
import { choose } from '../src/offers.js'
import { partySize } from '../src/partyPlayers.js'
import { quarryBlocks, scalePoint } from '../src/quarryPath.js'
import { worksTarget } from '../src/quarryShift.js'
import { quarryWorks } from '../src/quarryWorks.js'
import { clues } from '../src/questTracker.js'
import { footRails } from '../src/railFootpath.js'
import { throughRoute } from '../src/railRoute.js'
import { trackRuns } from '../src/railTrack.js'
import { roadIndex } from '../src/roads.js'
import { snowCatch, snowField } from '../src/snowDepth.js'
import { stationFloor } from '../src/stationPlan.js'
import { tarePlay, unloading, unloadAt } from '../src/tare.js'
import { freightDial, latch, plate } from '../src/tarePlan.js'
import { teaLiftTarget, teaLower } from '../src/teaLiftPlan.js'
import { eyeHeight, walker } from '../src/walk.js'
import { trunkRadius } from '../src/woodFloorPlan.js'
import { floor, land, roads, terrain, town, trees, visitor, water } from './land.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const seasons = [0, 1, 2, 3]
const rails = roadIndex(town.rails.map(line => [Array.isArray(line[0][0]) ? line[0] : line, 3, 1, '']))
const snowDepth = snowField(terrain, snowCatch({ trodden: roads, landKind: land,
  clear: (x, z) => water(x, z) || rails.blocked(x, z, null, 1.1), walks: { pavingDistance: () => Infinity } }))
const round = (x, z, visit) => trees.each(x, z, .9, (a, b, tall) => visit(a, b, trunkRadius(tall)))
const pair = a => ({ x: a.x, z: a.z })
const sight = (s, eye) => {
  const aim = new Vector3(-Math.sin(s.yaw), -Math.tan(s.pitch), -Math.cos(s.yaw))
  return at => aim.angleTo(new Vector3(at.x - s.x, at.y - eye(), at.z - s.z))
}

function arrival(at, season) {
  const { s, player } = visitor(at.x, at.z, 0, { watch: { day: 4 }, weighbill: 1, neural: true,
    season, freshSnow: 1, snowDepth, shoes: 'street', round })
  snowDepth.weather(s)
  assert.ok(!quarryBlocks(at.x, at.z))
  assert.deepEqual(player.start(s.x, s.z, 0), pair(at))
  player.reset()
  const eye = () => player.surface(s.x, s.z) + eyeHeight(s)
  const tare = tarePlay({ s, eye, offBy: at => sight(s, eye)(at), sound() {} })
  const tick = (n, move = 0, duck = false) => {
    for (let i = 0; i < n; i++) {
      player.step(1 / 60, move, 0, false, undefined, duck)
      tare.step(1 / 60, [], false, player)
    }
  }
  tick(36)
  function look(at) {
    s.yaw = Math.atan2(s.x - at.x, s.z - at.z)
    s.pitch = Math.atan2(eye() - at.y, Math.hypot(s.x - at.x, s.z - at.z))
    return choose([tare.target, () => worksTarget(s, eye, sight(s, eye)), () => teaLiftTarget(s, eye, sight(s, eye))])
  }
  return { s, player, tick, look }
}

test('in street shoes on the real apron, take a jump or step down without jumping in every season', () => {
  for (const season of seasons) {
    for (const duck of [false, true]) {
      const { s, player, tick, look } = arrival(plate, season)
      assert.equal(s.tare.load, 1)
      assert.equal(look(latch)?.what, 'pull')
      assert.equal(look(freightDial)?.kind, 'tare')
      assert.equal(look(scalePoint)?.what, 'scale')
      s.yaw = 0
      if (duck) {
        tick(22, 0, true)
        assert.equal(s.tare.load, 2)
        tick(32, -1, true)
        assert.ok(!s.jump)
      } else {
        player.jump()
        tick(5)
        assert.ok(s.jump > .09)
        assert.ok(!look(latch))
      }
      tick(90)
      assert.ok(s.tare.free)
      assert.ok(!s.stuck && !s.wading && !s.jump && !player.onRoof && !player.climbing)
      assert.equal(look(latch)?.what, 'ride')
      assert.equal(look(scalePoint)?.what, 'scale')
    }
    const tea = arrival({ x: teaLower.x, z: teaLower.z + 1.3 }, season)
    assert.equal(tea.look(teaLower)?.what, 'lower')
  }
})

test('eight surveyed spots face the hatch and lead directly to a safe step away', () => {
  const { beds } = footRails(town, terrain)
  const route = throughRoute(trackRuns(town.rails, beds, terrain), beds)
  assert.equal(unloading.length, partySize * 2)
  for (const [i, at] of unloading.entries()) {
    for (const p of unloading.slice(0, i)) assert.ok(Math.hypot(p.x - at.x, p.z - at.z) > 1)
    assert.ok(route.nearest(at.x, at.z).distance > 27)
    for (const season of seasons) {
      const s = { ...at, mode: 'walk', season, freshSnow: 1, weather: season === 3 ? 'snow' : 'clear' }
      snowDepth.weather(s)
      const p = walker(town, s, true, (x, z) => stationFloor(x, z, terrain(x, z)), terrain,
        [], undefined, { snowDepth, round })
      const others = i >= partySize ? unloading.slice(0, partySize) : []
      assert.equal(unloadAt(p, others, i % partySize), at)
      p.reset()
      p.step(.03, 0, 0, false)
      const eye = () => p.surface(s.x, s.z) + eyeHeight(s)
      assert.ok(sight(s, eye)(hatchHandle) < .035)
      assert.equal(loadHatchTarget(s, eye, sight(s, eye))?.kind, 'loadHatch')
      for (let j = 0; j < 18; j++) p.step(1 / 30, 0, 1, false)
      assert.ok(Math.hypot(at.x - s.x, at.z - s.z) > .8)
      assert.ok(!s.jump && !s.swimming && !s.stuck && !p.climbing)
    }
  }
})

test('the leaf stays flat until a personal copy, opens clear of the roll and hides on leaving', () => {
  const scene = new Scene(), draw = quarryWorks(scene, floor, false, () => {})
  const s = { ...pair(plate), mode: 'walk', discoveries: clues.developed | clues.weighed }
  const get = name => scene.getObjectByName(name)
  draw(s, 1)
  const wing = get('tare').parent
  assert.equal(wing.rotation.x, -Math.PI / 2)
  s.tare = { lift: 1, needle: -.61, swing: 0, load: 1, free: false }
  draw(s, 2)
  scene.updateMatrixWorld()
  const eye = new Vector3(plate.x, plate.y + 1.77, plate.z)
  const target = new Vector3().copy(latch)
  const intersections = new Raycaster(eye, target.clone().sub(eye).normalize()).intersectObjects([
    get('scale'), get('trace'), get('tare'), get('scale ring')])
  assert.equal(intersections[0].object, get('tare'))
  assert.ok(intersections[0].point.distanceTo(target) < .05)
  assert.ok(get('tare needle').rotation.z > 0)
  assert.ok(!get('zero').visible)
  s.tare = { lift: 1, needle: 1, swing: 1, load: 0, free: true }
  draw(s, 3)
  assert.ok(get('zero').visible && get('tare needle').rotation.z < 0 && get('scale ring').rotation.x < -1)
  play('explore')
  draw(s, 4)
  assert.ok(!wing.visible && !get('platform').parent.visible)
})
