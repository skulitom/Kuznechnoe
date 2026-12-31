import assert from 'node:assert/strict'
import test from 'node:test'
import { buzzerGate, dutyApproach } from '../src/dutyRoute.js'
import { rimApproach } from '../src/haulRoute.js'
import { footing } from '../src/footing.js'
import { play } from '../src/gameMode.js'
import { injuries } from '../src/injury.js'
import { mapperId } from '../src/mapperPlan.js'
import { openGround } from '../src/outskirts.js'
import { partySize } from '../src/partyPlayers.js'
import { pocket, stampPrice } from '../src/pocket.js'
import { dispatchPoint, quarryBlocks, scalePoint, trail } from '../src/quarryPath.js'
import { returnLanding, returnStop, returnStops } from '../src/returnVisit.js'
import { snowCatch, snowField } from '../src/snowDepth.js'
import { cairnRadius, topOf } from '../src/summitPlan.js'
import { surveyBlocks } from '../src/surveyPlan.js'
import { treadOf } from '../src/tread.js'
import { eyeHeight, walker } from '../src/walk.js'
import { trunkRadius } from '../src/woodFloorPlan.js'
import { floor, land, roads, rock, terrain, town, trees, water } from './land.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const rim = topOf('rovnoye'), underfoot = footing(town)
const front = ({ x, z }) => ({ x, z: z + 1.5 })
const distance = (p, q) => Math.hypot(q.x - p.x, q.z - p.z)
const dt = 1 / 30

function visitor(season) {
  const s = { mode: 'walk', season, freshSnow: 1, weather: season === 2 ? 'rain' : 'clear',
    shoes: 'street', yaw: 0, pitch: 0, x: rim.x - 1.25, z: rim.z }
  const health = injuries({ s })
  // No paved paths pass through the exposed quarry.
  const snowDepth = snowField(terrain, snowCatch({ trodden: roads, landKind: land,
    clear: water, walks: { pavingDistance: () => Infinity } }))
  snowDepth.weather(s)
  const player = walker(town, s, false, floor, terrain, [], undefined, {
    round(x, z, visit) {
      trees.each(x, z, .9, (a, b, tall) => visit(a, b, trunkRadius(tall)))
      if (Math.hypot(rim.x - x, rim.z - z) < 2) visit(rim.x, rim.z, cairnRadius)
    },
    snowDepth, rock: { ...rock, wet: () => Number(season === 2) },
    tread: treadOf({ s, underfoot, snowDepth, stand: () => player.stand() }),
    impact: health.impact,
  })
  player.reset()
  const walk = point => {
    for (let i = 0; i < 18 / dt && distance(s, point) > .35; i++) {
      s.yaw = Math.atan2(s.x - point.x, s.z - point.z)
      player.step(dt, 0, -1, false)
      assert.ok(!s.swimming && !s.wading && !s.stuck && !player.climbing && !quarryBlocks(s.x, s.z))
    }
    assert.ok(distance(s, point) <= .35, `Season ${season} stopped at ${s.x}, ${s.z} short of ${point.x}, ${point.z}`)
    assert.equal(health.status().health, 100)
  }
  return { s, player, walk, health }
}

test('the exposed slope is marked both ways, clear of the quarry lip', () => {
  assert.equal(trail[0], dispatchPoint)
  assert.equal(trail.at(-1), scalePoint)
  assert.ok(distance(rim, dispatchPoint) < 6)
  assert.ok(dispatchPoint.y - scalePoint.y >= 40)
  for (const point of [dispatchPoint, scalePoint]) {
    assert.ok(Math.abs(point.y - floor(point.x, point.z) - 1.2) < .01)
    assert.ok(quarryBlocks(point.x, point.z))
    assert.ok(!quarryBlocks(point.x, point.z + .5))
  }
  for (const [i, p] of trail.slice(1).entries()) {
    const q = trail[i]
    assert.ok(distance(q, p) < 24)
    const base = floor(q.x, q.z), end = floor(p.x, p.z)
    for (let step = 0; step <= 50; step++) {
      const t = step / 50, x = q.x + (p.x - q.x) * t, z = q.z + (p.z - q.z) * t
      assert.ok(openGround(x, z) && !water(x, z))
      assert.ok(floor(x, z) < base + (end - base) * t + 1)
    }
  }
  play('explore')
  for (const p of [dispatchPoint, scalePoint]) assert.ok(!quarryBlocks(p.x, p.z))
})

test('walk from the summit book to the scale and back in ordinary shoes in every season', () => {
  const path = [front(dispatchPoint), ...trail.slice(1, -1), front(scalePoint)]
  for (const season of [0, 1, 2, 3]) {
    const { s, walk } = visitor(season)
    const start = { x: s.x, z: s.z }
    for (const point of path) walk(point)
    for (const point of path.toReversed().slice(1)) walk(point)
    walk(start)
  }
})

test('the panel and both jaws leave space to work side by side in winter', () => {
  const { player, s } = visitor(3)
  for (const point of [dispatchPoint, scalePoint]) {
    for (const side of [-1, 1]) {
      const x = point.x + .6 * side, z = point.z + 1.5
      assert.deepEqual(player.start(x, z, 0), { x, z })
      Object.assign(s, { x, z })
      player.reset()
      player.step(dt, 0, 0, false)
      const eye = player.surface(x, z) + eyeHeight(s)
      assert.ok(Math.hypot(point.x - x, point.z - z, point.y - eye) < 2.4)
      if (point === scalePoint) assert.ok(Math.hypot(point.x + side * .305 - x, point.z - .06 - z, point.y - .13 - eye) < 2.4)
    }
    assert.equal(player.start(point.x, point.z, 0).error, 'Choose open ground near the building')
  }
})

function load(saved) {
  return pocket(undefined, () => ({ getItem: () => JSON.stringify(saved), setItem() {} }), null)
}

test('the transfer needs a personal stamp, weighing and equipped map', () => {
  const kit = { neural: true, food: { [mapperId]: 1 }, currency: 2, roubles: stampPrice }
  const stamped = { ...kit, signed: ['cliff'], stamped: ['cliff'] }
  for (const saved of [kit, stamped, { ...kit, weighbill: 1 }, { ...kit, weighbill: 1, stamped: ['cliff'] }])
    assert.equal(returnStop('bench', load(saved)), undefined)
  const bag = load({ ...kit, signed: ['cliff'] })
  assert.ok(bag.fileWeighing())
  assert.equal(returnStop('bench', bag), undefined)
  assert.ok(bag.stampTop('cliff', true, true))
  assert.ok(returnStop('bench', bag)?.bench)
  bag.nextDay({ gear: true, limit: 0 })
  const back = load(bag.state())
  assert.equal(returnStops(back).filter(p => p.bench).length, 1)
  assert.ok(back.clip('map', null))
  assert.equal(returnStop('bench', back), undefined)
  play('explore')
  assert.equal(returnStop('bench', bag), undefined)
})

test('four separate map arrivals face the scale and can reach it in every season', () => {
  const bag = load({ neural: true, food: { [mapperId]: 1 }, weighbill: 1, signed: ['cliff'], stamped: ['cliff'] })
  for (const season of [0, 1, 2, 3]) {
    const { player, s } = visitor(season)
    const others = []
    for (let i = 0; i < partySize; i++) {
      const at = returnLanding('bench', bag, player, others)
      assert.ok(at && !quarryBlocks(at.x, at.z) && !water(at.x, at.z))
      assert.ok(others.every(other => distance(other, at) >= 1))
      Object.assign(s, at)
      player.reset()
      player.step(dt, 0, 0, false)
      const dx = s.x - scalePoint.x, dz = s.z - scalePoint.z
      const dy = player.surface(s.x, s.z) + eyeHeight(s) - scalePoint.y
      assert.ok(dz > .5 && Math.hypot(dx, dy, dz) < 2.4)
      assert.ok((dx * Math.sin(at.yaw) + dz * Math.cos(at.yaw)) / Math.hypot(dx, dz) > .99)
      others.push(at)
    }
  }
})

test('four friends around the scales can all use the shortcut again and reach the counter', () => {
  const bag = load({ neural: true, food: { [mapperId]: 1 }, weighbill: 1, signed: ['cliff'], stamped: ['cliff'] })
  const { player, s } = visitor(1), arrived = []
  const group = [[570.494, -1481.889], [573.102, -1481.369], [574.182, -1482.088], [571.608, -1481.834]]
    .map(([x, z], slot) => ({ x, z, slot }))
  for (const p of group) {
    const at = returnLanding('bench', bag, player, group.filter(q => q !== p), p.slot, p)
    assert.ok(at && !quarryBlocks(at.x, at.z) && arrived.every(other => distance(other, at) >= 1))
    Object.assign(s, at)
    player.reset()
    player.step(dt, 0, 0, false)
    const dy = player.surface(s.x, s.z) + eyeHeight(s) - scalePoint.y, d = distance(s, scalePoint)
    assert.ok(s.z > scalePoint.z + .5 && Math.hypot(d, dy) < 2.4)
    assert.ok(Math.abs(Math.atan2(dy, d) - s.pitch) < .09 + Math.atan2(.46, Math.hypot(d, dy)))
    arrived.push(at)
  }
})

test('the live bearings take ordinary shoes around the lip and back out between the ponds', () => {
  const cliff = topOf('cliff')
  const approaches = [{ x: cliff.x - 1.35, z: cliff.z }, { x: 953, z: -1519 }]
  // Follow each reading from where the walker really ended up. A hand-picked
  // starting position at every turn would hide the drop at the back of the rim.
  function follow(season, from, to, reading, seconds) {
    const { s, player, health } = visitor(season)
    Object.assign(s, from)
    player.reset()
    let next
    for (let i = 0; i < seconds * 10 && distance(s, to) >= 2; i++) {
      if (i % 2 === 0) next = reading(s)?.at
      assert.ok(next, 'Lost the bearing at ' + [s.x, s.z])
      s.yaw = Math.atan2(s.x - next.x, s.z - next.z)
      player.step(.1, 0, -1, false)
      assert.ok(!s.swimming && !s.wading && !s.stuck && !player.climbing && !quarryBlocks(s.x, s.z) && !surveyBlocks(s.x, s.z))
    }
    assert.ok(distance(s, to) < 2, 'Stopped in season ' + season + ' at ' + [s.x, s.z] + ' heading for ' + [next.x, next.z])
    assert.equal(health.status().health, 100)
  }
  for (const season of [0, 1, 2, 3]) {
    follow(season, approaches[season % 2], front(dispatchPoint), rimApproach, 315)
    follow(season, front(scalePoint), buzzerGate, dutyApproach, 730)
  }
})

test('the paper never points back round the hairpin when the next step cuts the bend', () => {
  const recorder = { x: 953, z: -1519 }, fork = { x: 580.1, z: -118.6 }
  const rim = front(dispatchPoint), scales = front(scalePoint)
  for (const [start, goal, next] of [
    [rim, buzzerGate, dutyApproach], [scales, buzzerGate, dutyApproach], [recorder, buzzerGate, dutyApproach],
    [recorder, rim, rimApproach], [fork, rim, rimApproach],
  ]) for (const step of [.15, .37, .49, .72, 1.03]) {
    const s = { ...start }, passed = new Set()
    let target
    for (let j = 0; j < 12500 && distance(s, goal) >= 2; j++) {
      const { at } = next(s)
      if (at !== target) {
        assert.ok(!passed.has(at), 'Doubled back to ' + [at.x, at.z] + ' at ' + [s.x, s.z])
        passed.add(at)
        target = at
      }
      const amount = Math.min(1, step / distance(s, at))
      s.x += (at.x - s.x) * amount
      s.z += (at.z - s.z) * amount
    }
    assert.ok(distance(s, goal) < 2)
  }
})
