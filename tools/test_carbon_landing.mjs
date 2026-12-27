import assert from 'node:assert/strict'
import test from 'node:test'
import { carbonLanding, carbonSite } from '../src/carbonLanding.js'
import { footing } from '../src/footing.js'
import { play } from '../src/gameMode.js'
import { oldSouth } from '../src/outskirts.js'
import { partySize } from '../src/partyPlayers.js'
import { scalePoint, trail } from '../src/quarryPath.js'
import { roofField } from '../src/roofWalk.js'
import { snowField } from '../src/snowDepth.js'
import { movables, solidThings } from '../src/solid.js'
import { stairEntry, stairPoint } from '../src/stairPlan.js'
import { railPoint, stationFloor } from '../src/stationPlan.js'
import { plates } from '../src/strandSites.js'
import { walkingTerrain } from '../src/terrainPlan.js'
import { walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const town = readTown(), { H, streams, roads } = walkingTerrain(readHeights(), town)
const underfoot = footing(town)
const floor = (x, z) => stationFloor(x, z, H(x, z))
const bench = { x: scalePoint.x, z: scalePoint.z + 2, yaw: 1.25 }
function visit(options = {}) {
  const s = { ...bench, mode: 'walk', season: 1, weather: 'clear', pitch: -.6 }
  const roof = roofField(), lying = solidThings(), none = () => undefined
  const snowDepth = snowField(H, (x, z) => roads.blocked(x, z, null, 1) ? 0 : 1)
  snowDepth.weather(s)
  const player = walker(town, s, true, floor, H, [], roof, {
    frozen: streams.frozen, snowDepth,
    movable: movables({ s, lying: () => lying, heavy: none, fort: none, snowmen: none }),
    ...options,
  })
  player.groundAt = (x, z, stand = player.stand(x, z)) => underfoot({ x, z, season: s.season }, false, stand)
  return { player, s, roof, lying }
}

test('a rubbing keeps the exact position and heading, with room for friends at the quarry across seasons', () => {
  const { s, player } = visit()
  const site = carbonSite(s, player)
  assert.deepEqual(site, bench)
  Object.assign(s, { x: 1203, z: 88, yaw: 0 })
  for (const season of [1, 3]) {
    s.season = season
    const others = [], before = { ...s }
    for (let slot = 0; slot < partySize; slot++) {
      const at = carbonLanding(site, player, others)
      assert.ok(at)
      assert.ok(Math.hypot(at.x - site.x, at.z - site.z) < 1.21)
      assert.ok(others.every(p => Math.hypot(p.x - at.x, p.z - at.z) >= 1))
      assert.deepEqual(player.start(at.x, at.z, 0), { x: at.x, z: at.z })
      assert.equal(at.yaw, site.yaw)
      others.push(at)
    }
    assert.deepEqual(others[0], { ...bench, stairStep: 0, pitch: .018 })
    assert.deepEqual(s, before)
  }
})

test('no snapping from water, ice, bog, stairs, raised platforms, obstacles, steep terrain or the edge', () => {
  const { s, player } = visit()
  assert.equal(player.groundAt(-730, -1230), 'bog')
  assert.ok(player.waterAt(-1000, -1530))
  assert.ok(Math.abs(H(-820, -1290) - H(-819.64, -1290)) > .2)
  for (s.season of [1, 3]) {
    for (const [x, z] of [
      [-1000, -1530], [-730, -1230], [-820, -1290], stairPoint(stairEntry.x, -1),
      railPoint(20, 0), [scalePoint.x, scalePoint.z], [0, oldSouth - .1], [4000, 0],
    ]) {
      Object.assign(s, { x, z })
      assert.equal(carbonSite(s, player), undefined)
      assert.equal(carbonLanding({ x, z, yaw: s.yaw }, player, [s]), undefined)
    }
  }
  for (const bad of [null, {}, { ...bench, x: NaN }, { ...bench, yaw: Infinity }, { ...bench, z: String(bench.z) }])
    assert.equal(carbonLanding(bad, player), undefined)
})

test('a winter drift can bury a summer mark, even in felt boots', () => {
  const { s, player } = visit()
  Object.assign(s, trail[1])
  const site = carbonSite(s, player)
  assert.ok(site)
  Object.assign(s, { season: 3, shoes: 'felt' })
  assert.ok(player.snowDepth(site.x, site.z) > .2)
  assert.equal(carbonSite(s, player), undefined)
  assert.equal(carbonLanding(site, player), undefined)
  s.season = 0
  assert.ok(carbonLanding(site, player))
})

test('a roof, a movable object and a change of floor cannot supply a mark', () => {
  const { s, player, roof, lying } = visit()
  for (const state of [{ mode: 'map' }, { stairStep: 3 }, { sunUpper: true }, { onShoulders: true }, { jump: .1 }])
    assert.equal(carbonSite({ ...s, ...state }, player), undefined)
  const site = carbonSite(s, player)
  const { x, z } = site, y = player.surface(x, z)
  lying.add(1, lying.box('pompom', { x, y, z }))
  assert.equal(carbonLanding(site, player, [s]), undefined)
  player.step(.1, 0, 0, false)
  assert.ok(player.surface(x, z) > y)
  assert.equal(carbonSite(s, player), undefined)
  lying.remove(1)
  roof.face([[-2, -2], [2, -2], [2, 2], [-2, 2]].map(([a, b]) => [x + a, y + 3, z + b]))
  player.standOnRoof()
  assert.ok(player.onRoof)
  assert.equal(carbonSite(s, player), undefined)
})

test('no arrival on a temporary step, including low steps below roof height', () => {
  const { s, player } = visit()
  const { x, z, y } = plates[0]
  Object.assign(s, { x, z })
  const site = carbonSite(s, player)
  assert.ok(site)
  s.strandPower = true
  assert.equal(carbonLanding(site, player), undefined)
  player.standOnRoof()
  assert.equal(player.surface(x, z), y)
  assert.equal(player.onRoof, false)
  assert.equal(carbonSite(s, player), undefined)
})

test('fallbacks for an occupied spot cannot cross a fence or a brook', () => {
  const { x, z } = bench
  const between = (a, b) => Math.abs(Math.hypot(a - x, b - z) - .75) < .08
  const { s, player } = visit({ blocked: between })
  const site = carbonSite(s, player)
  assert.ok(carbonLanding(site, player))
  assert.equal(carbonLanding(site, player, [s]), undefined)
  const { player: brook } = visit({ beneath: (a, b) => between(a, b) ? 'brook' : undefined })
  assert.equal(carbonLanding(site, brook, [s]), undefined)
})
