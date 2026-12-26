import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { MeshLambertMaterial, Raycaster, Scene, Vector3 } from 'three'
import { eastGrade } from '../src/eastRidge.js'
import { footing } from '../src/footing.js'
import { play } from '../src/gameMode.js'
import { sampler } from '../src/landscape.js'
import { bankClumps } from '../src/marshAlders.js'
import { marshGrowth, marshPlants } from '../src/marshPlants.js'
import { surveyWoods } from '../src/mushroomPlan.js'
import { approaches } from '../src/okunovka.js'
import { fitRailLake } from '../src/railMarsh.js'
import { roadIndex } from '../src/roads.js'
import { strandPlay, strandShots, traceStrand } from '../src/strandPlay.js'
import { strandFloor } from '../src/strandSites.js'
import { hookId, reach, wireId } from '../src/strandTools.js'
import { channels } from '../src/streams.js'
import { waterField } from '../src/swimming.js'
import { treadOf } from '../src/tread.js'
import { bogPlan } from '../src/volkovskoye.js'
import { eyeHeight, walker } from '../src/walk.js'
import { bridgeEnds, bridgeFloor, crossing } from '../src/wireCrossing.js'
import { wireCrossingView } from '../src/wireCrossingView.js'
import { readHeights, readTown } from './townData.mjs'

const { west, east, z, half } = crossing
const town = readTown(), raw = readHeights()
fitRailLake(raw, town.lakes)
bogPlan(town).fit(raw)
eastGrade(raw, town)
const H = sampler(raw), streams = channels(town, H, roadIndex(town.roads))
const works = approaches(town, H)
const ground = (x, z) => streams.floor(x, z, works.level(x, z))
const underfoot = footing(town), water = waterField(town.lakes)
const data = readFileSync(new URL('../public/geo/trees.bin', import.meta.url))
const trees = surveyWoods(new Uint16Array(data.buffer, data.byteOffset, data.byteLength / 2))
test.afterEach(() => play('explore'))

function bank(direction, season = 1, offset = 0) {
  play('tuesday')
  const s = { mode: 'walk', x: direction > 0 ? west - .8 : east + .8, z: z + offset, yaw: -direction * Math.PI / 2,
    pitch: 0, season, shoes: 'street', fling: Infinity }
  const tread = treadOf({ s, underfoot, stand: () => p.stand() })
  const p = walker(town, s, false, ground, H, [], undefined, { tread, frozen: streams.frozen })
  p.reset()
  p.step(.1, 0, 0, false)
  return { s, p }
}

test('the boards join dry banks above deep water and clear both sets of trees', () => {
  assert.ok(water((west + east) / 2, z).depth >= .9)
  for (const end of bridgeEnds) {
    assert.ok(!water(end.x, end.z) && !water(end.x, z))
    assert.ok(end.y - ground(end.x, end.z) > 1.4)
    assert.equal(underfoot({ ...end, season: 1 }), 'grass')
  }
  for (const edge of [z - half, z, z + half]) {
    for (let i = 0; i <= 600; i++) {
      const x = west + (east - west) * i / 600
      const top = bridgeFloor(x, edge), land = Math.max(ground(x, edge), water(x, edge)?.level ?? -Infinity)
      assert.ok(top > land + .1)
      if (!i || i === 600) assert.ok(top - land < .25)
      assert.equal(strandFloor(x, edge, { strandPower: true }), -Infinity)
      assert.equal(strandFloor(x, edge, { strandSpan: true }), top)
      assert.ok(bankClumps.every(([u, v]) => Math.hypot(x - u, edge - v) > .75))
      trees.each(x, edge, 1, (u, v) => assert.ok(Math.hypot(x - u, edge - v) > .75))
    }
  }
  assert.equal(bridgeFloor(west - .01, z), -Infinity)
  assert.equal(bridgeFloor(east + .01, z), -Infinity)
  assert.equal(bridgeFloor(west, z + half + .01), -Infinity)
})

test('a wire from either bank works on either terminal and leaves the yard alone', () => {
  for (const direction of [-1, 1]) for (const end of bridgeEnds) {
    const { s, p } = bank(direction)
    const eye = () => p.surface(s.x, s.z) + eyeHeight(s)
    const from = { x: s.x, y: eye(), z: s.z }
    const game = strandPlay({ s, player: p, eye, friends: () => ({ others: [], moved() {} }), sound() {} })
    const distance = Math.hypot(end.x - s.x, end.z - s.z)
    assert.ok(Math.hypot(distance, eye() - end.y) < reach.wire)
    assert.equal(traceStrand(from, end, (x, y, z) => {
      assert.ok(bankClumps.every(([u, v]) => Math.hypot(x - u, z - v) > .66))
      trees.each(x, z, 1, (u, v) => assert.ok(Math.hypot(x - u, z - v) > .66))
      return p.snowBlocked(x, y, z)
    }, true).to, end)
    s.yaw = Math.atan2(s.x - end.x, s.z - end.z)
    s.pitch = Math.atan2(eye() - end.y, distance)
    s.food = hookId
    assert.notEqual(game.target(), end)
    s.food = wireId
    assert.equal(game.target(), end)
    assert.ok(game.fire(end))
    assert.ok(!s.strandSpan)
    for (let i = 0; i < 35; i++) game.step(.05)
    assert.ok(s.strandSpan && !s.strandPower && !s.foldOpen)
    assert.equal(game.target(), undefined)
    const [cable] = strandShots(s, [], from)
    assert.equal(cable.from, bridgeEnds[0])
    assert.equal(cable.to, bridgeEnds[1])
  }
})

test('a friend in ordinary shoes can walk both ways without a jump, a swim or a tool', () => {
  for (const season of [1, 3]) for (const direction of [1, -1]) for (const offset of [-.6, .6]) {
    const { s, p } = bank(direction, season, offset)
    s.strandSpan = true
    const beyond = () => direction > 0 ? s.x > east + .6 : s.x < west - .6
    for (let i = 0; i < 220 && !beyond(); i++) {
      p.step(.05, 0, -1, false)
      assert.ok(!s.jump && !s.swimming && !s.wading && !s.onIce && !s.stuck)
      const y = bridgeFloor(s.x, s.z)
      if (Number.isFinite(y)) assert.ok(Math.abs(p.surface(s.x, s.z) - y) < .001)
    }
    assert.ok(beyond())
  }
})

test('resetting the crossing takes away support even when the yard is still powered', () => {
  const { s, p } = bank(1)
  s.strandPower = s.strandSpan = true
  for (let i = 0; i < 120 && s.x < 265; i++) p.step(.05, 0, -1, false)
  p.stop()
  assert.ok(water(s.x, s.z).depth >= .9 && !s.swimming)
  s.strandSpan = false
  p.step(1.2, 0, 0, false)
  assert.ok(s.swimming && !s.jump)
})

test('timber rolls out from each bank, stays at foot height and rests in reduced motion', () => {
  for (const reduced of [false, true]) {
    const scene = new Scene(), material = new MeshLambertMaterial({ vertexColors: true })
    const draw = wireCrossingView(scene, ground, material, reduced)
    const s = { mode: 'walk', x: west - .5, z }
    play('explore')
    draw(s, 0)
    play('tuesday')
    draw({ ...s, x: west - 80 }, 0)
    assert.equal(scene.children.length, 0)
    draw(s, 0)
    const down = new Vector3(0, -1, 0)
    function height(x) {
      scene.updateMatrixWorld()
      const meshes = []
      scene.traverseVisible(o => { if (o.isMesh) meshes.push(o) })
      return new Raycaster(new Vector3(x, 17, z), down).intersectObjects(meshes)[0]?.point.y
    }
    const middle = (west + east) / 2
    assert.equal(height(west + .125), undefined)
    s.strandSpan = true
    draw(s, 1)
    assert.ok(height(west + .125) && height(east - .125))
    assert.equal(!!height(middle), reduced)
    draw(s, 2)
    for (const x of [west + .125, 255.125, middle, east - .125])
      assert.ok(Math.abs(height(x) - bridgeFloor(x, z)) < .001)
    scene.traverse(o => {
      if (!o.isMesh) return
      for (const key of ['position', 'normal', 'color'])
        assert.ok(o.geometry.attributes[key].array.every(Number.isFinite))
    })
    draw({ ...s, mode: 'map' }, 3)
    assert.equal(height(middle), undefined)
    draw(s, 4)
    assert.ok(height(middle))
    draw({ ...s, strandSpan: false }, 5)
    assert.equal(height(middle), undefined)
  }
})

test('willows leave both approaches open while the rest of the bank keeps its exact planting', () => {
  const growth = marshGrowth(H, roadIndex(town.roads), streams)
  const all = growth.shrubs.slice()
  const plant = () => marshPlants(new Scene(), { value: new Vector3() }, H, growth)
  play('explore')
  plant()
  assert.deepEqual(growth.shrubs, all)
  play('tuesday')
  plant()
  let kept = 0
  for (let i = 0; i < all.length; i += 8) {
    if (all[i] > west - 2 && all[i] < east + 2 && Math.abs(all[i + 2] - z) < half + 1.2) continue
    assert.deepEqual(growth.shrubs.subarray(kept, kept + 8), all.subarray(i, i + 8))
    kept += 8
  }
  assert.ok(kept < all.length && kept === growth.shrubs.length)
})
