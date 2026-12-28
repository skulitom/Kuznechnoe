import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Color, Raycaster, Scene, Vector3 } from 'three'
import { play } from '../src/gameMode.js'
import { graniteTrail } from '../src/graniteTrail.js'
import { loadHatch, loadYaw } from '../src/loadHatchPlan.js'
import { sidingLanding } from '../src/pressSiding.js'
import { pressBlocks, pressBoard, pressExit, pressLandings, pressMachine, pressPoint } from '../src/pressSidingPlan.js'
import { footRails } from '../src/railFootpath.js'
import { trackNetwork } from '../src/railTrack.js'
import { snowCatch, snowField } from '../src/snowDepth.js'
import { railPoint, stationFloor } from '../src/stationPlan.js'
import { streetProps } from '../src/streetProps.js'
import { railWires } from '../src/streets.js'
import { batchesFor } from '../src/townBatch.js'
import { eyeHeight, walker } from '../src/walk.js'
import { trunkRadius } from '../src/woodFloorPlan.js'
import { land, roads, terrain as H, town, trees, water } from './land.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const { beds } = footRails(town, H)
const tracks = trackNetwork({ scene: new Scene(), Batch: batchesFor(H), assets: {},
  rails: town.rails, beds, H, stone: { face() {} } })
const { route } = tracks
const floor = (x, z) => stationFloor(x, z, tracks.floor(x, z, H(x, z)))
const scene = new Scene(), posts = [], props = streetProps(scene, H, posts)
railWires({ ...props, rails: town.rails, H, roadLookup: roads })
props.finish()
const snowDepth = snowField(H, snowCatch({ trodden: roads, landKind: land,
  clear: water, walks: { pavingDistance: () => Infinity } }))
function round(x, z, visit) {
  trees.each(x, z, .9, (a, b, tall) => visit(a, b, trunkRadius(tall)))
  for (let i = 0; i < posts.length; i += 4) visit(posts[i], posts[i + 2], posts[i + 3])
}

function start({ x, z }, season) {
  const s = { x, z, mode: 'walk', yaw: 0, pitch: 0, season, weather: 'clear', freshSnow: 1 }
  snowDepth.weather(s)
  const p = walker(town, s, true, floor, H, [], undefined, { snowDepth, round, blocked: pressBlocks })
  assert.deepEqual(p.start(x, z, 0), { x, z })
  p.reset()
  p.step(.03, 0, 0, false)
  return { s, p, eye: () => new Vector3(s.x, p.surface(s.x, s.z) + eyeHeight(s), s.z) }
}

test('walk from the sample hatch past the nose of the parked locomotive to the step', () => {
  for (const season of [1, 3]) {
    const { s, p, eye } = start(pressPoint({ ...loadHatch, yaw: loadYaw }, 0, 0, 1.4), season)
    function go(x, z) {
      s.yaw = Math.atan2(s.x - x, s.z - z)
      for (let i = 0; i < 600 && Math.hypot(s.x - x, s.z - z) > .12; i++) {
        p.step(.03, 0, -1, false)
        assert.ok(route.nearest(s.x, s.z).distance > 3.6)
      }
      p.stop()
      assert.ok(Math.hypot(s.x - x, s.z - z) <= .12)
      assert.ok(!s.jump && !s.stuck && !s.swimming && !p.climbing)
    }
    go(...railPoint(-51.6, 7))
    const here = pressPoint(pressBoard, .45, 0, 1.08)
    go(here.x, here.z)
    assert.ok(eye().distanceTo(pressPoint(pressBoard, .45, 1.35, -.21)) < 1.6)
  }
})

test('two clear approaches, four landings within reach and overflow space per direction', () => {
  for (const [site, offset] of [[pressBoard, 2.7], [pressExit, 3.42], [pressMachine, 3.42]]) {
    const { x, y, z } = site
    const { distance, s } = route.nearest(x, z)
    assert.ok(Math.abs(s - site.s) < .02 && Math.abs(distance - offset) < .01)
    assert.ok(Math.abs(y - floor(x, z)) < .01)
    const away = pressPoint(site, 0, 0, 1)
    if (site !== pressMachine) assert.ok(route.nearest(away.x, away.z).distance > distance + .98)
  }
  const lever = pressPoint(pressMachine, .4, 1.24, .294)
  const ring = pressPoint(pressBoard, .45, 1.35, -.21)
  for (const dir of [-1, 1]) {
    const places = pressLandings(dir)
    assert.ok(places.length > 6)
    const target = dir === 1 ? lever : ring
    for (const [i, at] of places.entries()) {
      const { x, y, z, yaw, pitch } = at
      assert.ok(Math.abs(y - floor(x, z)) < .01)
      assert.ok(route.nearest(x, z).distance > 2.8)
      for (const other of places.slice(0, i)) assert.ok(Math.hypot(x - other.x, z - other.z) > 1)
      for (const season of [1, 3]) {
        const { eye } = start(at, season)
        const aim = new Vector3(-Math.sin(yaw), -Math.tan(pitch), -Math.cos(yaw))
        assert.ok(aim.angleTo(new Vector3().copy(target).sub(eye())) < .08)
        if (i < 4) assert.ok(eye().distanceTo(target) <= 2.4)
      }
    }
  }
  assert.ok(pressBlocks(pressMachine.x, pressMachine.z))
  play('explore')
  assert.ok(!pressBlocks(pressMachine.x, pressMachine.z))
})

test('three friends standing between the first six places leave a safe exit in summer and snow', () => {
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
  for (const direction of [1, -1]) {
    const places = pressLandings(direction)
    // A single 1 m exclusion circle can cover at most one of these four.
    const separate = (direction === 1 ? [0, 4, 6, 8] : [0, 3, 4, 7]).map(i => places[i])
    for (const [i, at] of separate.entries())
      for (const other of separate.slice(0, i)) assert.ok(distance(at, other) > 2)
    const pairs = direction === 1 ? [[0, 1], [2, 3], [4, 5]] : [[0, 1], [2, 4], [3, 5]]
    const friends = pairs.map(([a, b], i) => ({
      slot: i + 1, x: (places[a].x + places[b].x) / 2, z: (places[a].z + places[b].z) / 2,
    }))
    assert.ok(places.slice(0, 6).every(at => friends.some(q => distance(q, at) < 1)))
    for (const season of [1, 3]) {
      const { p } = start(direction === 1 ? pressExit : pressBoard, season)
      for (const { x, z } of friends) assert.deepEqual(p.start(x, z, 0), { x, z })
      const exit = sidingLanding(direction, p, friends, 0)
      assert.ok(places.slice(6).includes(exit))
      assert.ok(friends.every(q => distance(q, exit) >= 1))
      assert.ok(route.nearest(exit.x, exit.z).distance > 2.8)
    }
  }
})

test('the entire ride stays within the map, clear of overhead wires, poles and standing stock', () => {
  const { p } = start(pressBoard, 1)
  for (let s = pressBoard.s; s <= pressExit.s; s += .5) {
    const { x, z } = route.sample(s, new Vector3())
    assert.deepEqual(p.start(x, z, 0), { x, z })
    round(x, z, (a, b, r) => assert.ok(Math.hypot(x - a, z - b) > 2 + r))
  }
  let lowest = Infinity
  const lines = scene.children.find(m => m.isLineSegments).geometry.attributes.position
  for (let i = 0; i < lines.count; i += 2) {
    const a = new Vector3().fromBufferAttribute(lines, i), b = new Vector3().fromBufferAttribute(lines, i + 1)
    if (Math.max(a.x, b.x) < pressBoard.x - 10 || Math.min(a.x, b.x) > pressExit.x + 10) continue
    for (let j = 0; j <= 16; j++) {
      const point = a.clone().lerp(b, j / 16)
      const { s, distance } = route.nearest(point.x, point.z, pressBoard.s - 10, pressExit.s + 10)
      if (s < pressBoard.s || s > pressExit.s || distance > 1.8) continue
      lowest = Math.min(lowest, point.y - route.sample(s, new Vector3()).y)
    }
  }
  assert.ok(Number.isFinite(lowest) && lowest > 6.4)
})

test('the block leaves the cuff in sight when approaching along the spill', () => {
  const yard = new Scene(), show = graniteTrail(yard, floor, snowDepth)
  const [x, z] = railPoint(-51.6, 7)
  for (const season of [1, 3]) {
    const s = { x, z, season, mode: 'walk', freshSnow: 1 }
    snowDepth.weather(s)
    show(s)
    yard.updateMatrixWorld(true)
    const glove = yard.getObjectByName('quarry glove')
    const { color, position } = glove.geometry.attributes
    const ink = i => new Color().fromBufferAttribute(color, i).getHex()
    const cuff = new Box3()
    for (let i = 0; i < position.count; i++)
      if (ink(i) === 0x2a4649) cuff.expandByPoint(new Vector3().fromBufferAttribute(position, i))
    assert.ok(!cuff.isEmpty())
    for (const [u, w] of [[-47.8, 6.07], [-50.6, 6.1]]) {
      const [x, z] = railPoint(u, w)
      const origin = start({ x, z }, season).eye()
      // Allow for the yellow band running round the middle of the cuff.
      const visible = [.2, .4, .6, .8, .95].filter(h => {
        const at = cuff.getCenter(new Vector3())
        at.y = cuff.min.y + (cuff.max.y - cuff.min.y) * h
        glove.localToWorld(at)
        const [hit] = new Raycaster(origin, at.sub(origin).normalize()).intersectObject(glove)
        return hit && ink(hit.face.a) === 0x2a4649
      })
      assert.ok(visible.length >= 3)
    }
  }
})

test('the spills remain on the walkable side and the glove stays visible in fresh snow', () => {
  const yard = new Scene(), show = graniteTrail(yard, floor, snowDepth)
  const visit = (at, mode = 'walk') => show({ mode, season: 1, x: at.x, z: at.z })
  play('explore')
  visit(loadHatch)
  play('tuesday')
  visit(loadHatch, 'map')
  visit(pressMachine)
  assert.equal(yard.children.length, 0)
  const { p } = start(pressBoard, 1)
  for (const [u, w] of [[-9, -7], [-24, -2], [-41, 4], [-52, 7]]) {
    const [x, z] = railPoint(u, w)
    visit({ x, z })
  }
  const glove = yard.getObjectByName('quarry glove')
  assert.ok(glove?.visible)
  let last = loadHatch
  for (const spill of yard.children) {
    const { x, y, z } = spill.position
    assert.ok(Math.hypot(x - last.x, z - last.z) < 10)
    assert.ok(Math.abs(y - floor(x, z)) < .05)
    assert.ok(route.nearest(x, z).distance > 8)
    assert.deepEqual(p.start(x, z, 0), { x, z })
    last = spill.position
  }
  assert.ok(Math.hypot(last.x - pressBoard.x, last.z - pressBoard.z) < 6)
  const { x, y, z } = glove.position
  const winter = { mode: 'walk', season: 3, freshSnow: 1, x, z }
  snowDepth.weather(winter)
  show(winter)
  assert.ok(glove.position.y > y && Math.abs(glove.position.y - snowDepth.surface(x, z)) < .02)
  visit(glove.position)
  assert.equal(glove.position.y, y)
  visit(pressExit)
  assert.ok(yard.children.every(m => !m.visible))
})
