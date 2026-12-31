import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera } from 'three'
import { indoors } from '../src/ambience.js'
import { play } from '../src/gameMode.js'
import { mapperId } from '../src/mapperPlan.js'
import { partySize } from '../src/partyPlayers.js'
import { pocket, stampPrice } from '../src/pocket.js'
import { clues, questBits } from '../src/questTracker.js'
import { returnLanding, returnStop, returnStops } from '../src/returnVisit.js'
import { sightReadings } from '../src/sightMarks.js'
import { snowField } from '../src/snowDepth.js'
import { cairnRadius, topOf, tops } from '../src/summitPlan.js'
import { summitPlay } from '../src/summits.js'
import { surveyPoint } from '../src/surveyPlan.js'
import { walker } from '../src/walk.js'
import { trunkRadius } from '../src/woodFloorPlan.js'
import { floor, terrain, town, trees, visitor } from './land.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const ids = tops.map(top => top.id)
function withMap(data = {}) {
  const save = { neural: true, food: { [mapperId]: 1 }, ...data }
  return pocket(undefined, () => ({ getItem: () => JSON.stringify(save), setItem() {} }), null)
}
function round(x, z, visit) {
  trees.each(x, z, .9, (a, b, tall) => visit(a, b, trunkRadius(tall)))
  for (const top of tops) if (Math.hypot(x - top.x, z - top.z) < 2) visit(top.x, top.z, cairnRadius)
}

test('a stamp grants just its own map destination and survives dawn', () => {
  const bag = withMap({ signed: ids, currency: 2, roubles: stampPrice })
  const friend = withMap({ signed: ids })
  assert.deepEqual(returnStops(bag), [])
  assert.ok(bag.stampTop('cliff', true, true))
  bag.nextDay({ gear: true, limit: 0 })
  const back = withMap(bag.state())
  const place = returnStop('top-cliff', back)
  assert.deepEqual([place.shortRu, place.name], topOf('cliff').name)
  assert.deepEqual(returnStops(back), [place])
  for (const id of ['cliff', 'top-constructor', 'top-school', 'top-', 'top-top-cliff'])
    assert.equal(returnStop(id, back), undefined)
  assert.equal(returnStop(place.id, friend), undefined)
  assert.equal(returnStop(place.id, withMap({ stamped: ['cliff'] })), undefined)
  assert.ok(back.clip('map', null))
  assert.deepEqual(returnStops(back), [])
  assert.equal(returnStop(place.id, back), undefined)
  play('explore')
  assert.deepEqual(returnStops(bag), [])
})

test('returning to the school rock from three sides still leaves room to read the tin', () => {
  const bag = withMap({ signed: ids, stamped: ids })
  const s = { mode: 'walk', season: 1, weather: 'clear' }
  const player = walker(town, s, true, floor, terrain, [], undefined, { round })
  const summits = summitPlay({ s, player, bag })
  const group = [[963.259, -542.723], [962.2, -543.382], [964.95, -543.797]].map(([x, z], slot) => ({ x, z, slot }))
  const arrived = []
  for (const p of group) {
    const at = returnLanding('top-school', bag, player, group.filter(q => p !== q), p.slot, p)
    assert.ok(at && arrived.every(q => Math.hypot(at.x - q.x, at.z - q.z) >= 1))
    Object.assign(s, at)
    player.reset()
    player.step(.05, 0, 0, false)
    assert.equal(summits.target()?.id, 'school')
    arrived.push(at)
  }
})

test('four walkers arrive on firm ground facing each of the twelve tins in every season', () => {
  const bag = withMap({ signed: ids, stamped: ids })
  const s = { mode: 'walk', x: 948, z: -1523, weather: 'clear', freshSnow: 1 }
  const snowDepth = snowField(floor, () => 1)
  snowDepth.weather(s)
  const player = walker(town, s, true, floor, terrain, [], undefined, { round, snowDepth })
  const summits = summitPlay({ s, player, bag })
  assert.equal(returnStops(bag).length, tops.length)
  for (const season of [0, 1, 2, 3]) {
    s.season = season
    for (const { id, x, z } of tops) {
      const others = []
      for (let i = 0; i < partySize; i++) {
        const at = returnLanding('top-' + id, bag, player, others)
        assert.deepEqual(returnLanding('top-' + id, bag, player, [], i), at, id)
        assert.ok(at && !indoors(at.x, at.z) && !player.waterAt(at.x, at.z), id)
        assert.ok(others.every(p => Math.hypot(at.x - p.x, at.z - p.z) >= 1), id)
        assert.ok(Math.hypot(at.x - x, at.z - z) > cairnRadius)
        assert.ok(at.pitch > 0 && Number.isFinite(at.yaw))
        Object.assign(s, at)
        player.reset()
        player.step(.05, 0, 0, false)
        assert.equal(summits.target()?.id, id)
        others.push(at)
      }
    }
  }
})

test('the recorder reveals only one cairn until both route clues are known', () => {
  const camera = new PerspectiveCamera(20, 1.5, .12, 40)
  const recorder = questBits({ surveyOn: true }, withMap())
  const route = clues.receipt | clues.copy
  const read = (discoveries, more) => sightReadings({
    mode: 'walk', neural: true, binoculars: {}, sighted: true, discoveries, ...more,
  }, camera, [], 960, 640, floor).find(m => m.kind === 'cairn' && m.x === 480 && m.y === 320)
  for (const { id, x, z } of tops) {
    camera.position.set(x, floor(x, z) + .65, z + 90)
    for (const bits of [0, clues.receipt, clues.copy]) assert.equal(read(bits), undefined)
    assert.equal(!!read(recorder), id === 'cliff')
    assert.equal(read(route)?.metres, 90)
    for (const change of [{ neural: false }, { sighted: false }, { binoculars: null }])
      assert.equal(read(route, change), undefined)
  }
  const { x, z } = topOf('cliff')
  camera.position.set(surveyPoint.x, surveyPoint.y, surveyPoint.z)
  camera.lookAt(x, floor(x, z) + .65, z)
  assert.equal(read(recorder)?.metres, 248)
  play('explore')
  assert.equal(read(route), undefined)
})

test('a solo walker can follow the bearing from the recorder to the tin', () => {
  const { s, player } = visitor(948, -1523.15, 0, { round })
  const summits = summitPlay({ s, player, bag: withMap() })
  const { x, z } = topOf('cliff')
  for (let i = 0; i < 90 * 30 && !summits.target(); i++) {
    s.yaw = Math.atan2(s.x - x, s.z - z)
    player.step(1 / 30, 0, -1, false)
  }
  assert.equal(summits.target()?.id, 'cliff')
})
