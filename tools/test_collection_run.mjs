import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { collectionFrame, collectionInk, collectionTurn, haulRun, schoolRun, stadiumRun } from '../src/collectionRun.js'
import { footing } from '../src/footing.js'
import { play } from '../src/gameMode.js'
import { injuries } from '../src/injury.js'
import { outings } from '../src/outings.js'
import { doubleSided, unreadFace } from '../src/paperIndex.js'
import { clues } from '../src/questTracker.js'
import { footRails } from '../src/railFootpath.js'
import { trackNetwork } from '../src/railTrack.js'
import { workbench } from '../src/retrofit.js'
import { roadIndex } from '../src/roads.js'
import { hillside } from '../src/rollCall.js'
import { routeRecord } from '../src/routeSlip.js'
import { snowCatch, snowField } from '../src/snowDepth.js'
import { onStadium, school, schoolPines, schoolSnags } from '../src/stadiumPlan.js'
import { strandPlay } from '../src/strandPlay.js'
import { streetProps } from '../src/streetProps.js'
import { railWires } from '../src/streets.js'
import { cairnRadius, topOf } from '../src/summitPlan.js'
import { summitPlay } from '../src/summits.js'
import { surveyBlocks, surveyPoint } from '../src/surveyPlan.js'
import { batchesFor } from '../src/townBatch.js'
import { travelPaper } from '../src/travelPaper.js'
import { treadOf } from '../src/tread.js'
import { eyeHeight, walker } from '../src/walk.js'
import { trunkRadius } from '../src/woodFloorPlan.js'
import { floor, land, numbers, roads, rock, terrain, town, trees, water } from './land.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const underfoot = footing(town), { beds } = footRails(town, terrain)
const tracks = trackNetwork({ scene: new Scene(), Batch: batchesFor(terrain), assets: {},
  rails: town.rails, beds, H: terrain, stone: { face() {} } })
const ground = (x, z) => tracks.floor(x, z, floor(x, z))
const posts = [], props = streetProps(new Scene(), terrain, posts)
railWires({ ...props, rails: town.rails, H: terrain, roadLookup: roads })
props.finish()
const railLines = roadIndex(town.rails.map(([line]) => [line, 3, 1, '']))
const snowDepth = snowField(terrain, snowCatch({ trodden: roads, landKind: land,
  clear: (x, z) => water(x, z) || railLines.blocked(x, z, null, 1.1) || onStadium(x, z, .4),
  walks: { pavingDistance: () => Infinity } }))
const pines = [...schoolPines, ...schoolSnags].map(([u, v, h, r]) => [...school.point(u, v), r])
const tin = topOf('school')
function round(x, z, visit) {
  trees.each(x, z, .9, (u, v, h) => visit(u, v, trunkRadius(h)))
  if (Math.abs(x - tin.x) < 2) visit(tin.x, tin.z, cairnRadius)
  if (z < -416 && z > -620) for (const [u, v, r] of pines) if (Math.abs(x - u) < 2) visit(u, v, r)
  if (z < -800) for (let j = 0; j < posts.length; j += 4)
    if (Math.abs(posts[j] - x) < 1) visit(posts[j], posts[j + 2], posts[j + 3])
}

function walk(start, end, season, maxSeconds, dt = .1) {
  const s = { x: start.x, z: start.z, mode: 'walk', yaw: 0, pitch: 0, season, freshSnow: 1, shoes: 'street',
    timeOfDay: 'morning', weather: season === 2 ? 'rain' : 'clear' }
  const health = injuries({ s })
  snowDepth.weather(s)
  const player = walker(town, s, false, ground, terrain, [], undefined, {
    round, snowDepth, rock: { ...rock, wet: () => Number(season === 2) }, impact: health.impact, chance: numbers(14),
    tread: treadOf({ s, underfoot, snowDepth, stand: () => player.stand() }),
  })
  assert.deepEqual(player.start(s.x, s.z, 0), { x: s.x, z: s.z })
  player.reset()
  const bag = { visited: new Set(), earned: new Set(), signatures: [], hills: [], noted: { rings: new Set() },
    visit(id) { this.visited.add(id) }, unlock() {} }
  const log = outings({ s, player, bag, data: town, friends: { others: [] } })
  log.land()
  const turns = new Set()
  const distance = at => Math.hypot(s.x - at.x, s.z - at.z)
  let to
  for (let t = 0; distance(end) > (end === tin ? 1.45 : 1.6); t += dt) {
    if (t > maxSeconds) assert.fail('Stalled at ' + [s.x, s.z] + ' toward ' + JSON.stringify(to))
    const way = collectionTurn(s)
    assert.ok(way?.at, 'No turn at ' + [s.x, s.z])
    if (way.at !== to) {
      assert.ok(!turns.has(way.at), 'About face at ' + [s.x, s.z] + ' toward ' + JSON.stringify(way.at))
      turns.add(way.at)
      to = way.at
    }
    s.yaw = Math.atan2(s.x - to.x, s.z - to.z)
    player.step(dt, 0, -1, false)
    log.step(dt)
    assert.ok(!surveyBlocks(s.x, s.z), 'Walked through the recorder or a tripod')
    assert.ok(!s.jump && !s.swimming && !s.wading && !s.onIce && !s.stuck && !player.climbing && !player.sliding)
  }
  assert.equal(health.status().health, 100)
  if (end === tin) {
    assert.equal(summitPlay({ s, player, bag }).target()?.id, 'school')
  } else {
    const eye = () => player.surface(s.x, s.z) + eyeHeight(s)
    const hand = strandPlay({ s, player, eye })
    assert.equal(hand.target(false), surveyPoint)
    assert.equal(hand.toolFor(surveyPoint), undefined)
    s.surveyOn = true
    assert.equal(workbench(s, eye), 'lens')
    assert.ok(bag.visited.has('quarry'))
  }
  return bag.visited
}

test('every turn of the first collection from Vintik to the summit, including the narrow school gate', () => {
  for (const season of [0, 1, 2, 3]) {
    const walked = walk(schoolRun[0], tin, season, 260)
    for (const id of ['gagarina', 'yubileynaya', 'bathhouse', 'molodyozhnaya', 'pionerskaya', 'school-rock'])
      assert.ok(walked.has(id), id)
  }
  walk({ x: 1207.183, z: 86.869 }, tin, 1, 260, 1 / 30)
})

test('stadium to the dial in ordinary shoes through all four seasons, with no tool requirement', () => {
  for (const season of [0, 1, 2, 3]) walk(stadiumRun[0], surveyPoint, season, 390)
  walk(haulRun[2], surveyPoint, 1, 400)
})

test('turning the receipt over adds ink to the map but learns no ground', () => {
  const s = { ...schoolRun[0], watch: {}, discoveries: clues.receipt }
  const bag = { neural: true, paperSeen: (id, back) => id === 'receipt' && !back }
  assert.ok(doubleSided('receipt', bag))
  assert.equal(unreadFace('receipt', bag), 'back')
  assert.ok(!collectionInk(s, bag))
  const { front, back } = travelPaper('receipt', s, bag)
  assert.match(front, /096°/)
  assert.match(back, /23/)
  assert.match(back, /24/)
  const needle = at => at === surveyPoint ? 'dial' : 'post'
  assert.match(routeRecord(s, bag, needle), /ridgeBearing.*dial/)
  bag.paperSeen = id => id === 'receipt'
  assert.ok(collectionInk(s, bag))
  assert.match(routeRecord(s, bag, needle), /ridgeBearing.*post/)
  s.discoveries |= clues.copy
  assert.ok(!collectionInk(s, bag))
  s.paper = 'receipt'
  assert.ok(collectionInk(s, bag))
  assert.ok(!collectionInk(s, { ...bag, neural: false }))
  play('explore')
  assert.ok(!collectionInk(s, bag))
})

test('each place above the quarry leaves a safe final approach on foot before the map picks up the visit', () => {
  for (const at of hillside) {
    assert.ok(Math.abs(ground(at.x, at.z) - 36) < .66)
    assert.ok(Math.hypot(at.x - surveyPoint.x, at.z - surveyPoint.z) > 60)
    for (const season of [0, 1, 2, 3]) walk(at, surveyPoint, season, 30)
  }
})

test('a folded receipt fits the complete drawing between the map controls', () => {
  for (const [w, h] of [[320, 540], [400, 915], [800, 540], [640, 320], [1440, 900]]) {
    const { x, z, scale } = collectionFrame(w, h)
    for (const at of [...schoolRun, ...haulRun, ...stadiumRun]) {
      const u = w / 2 + (at.x - x) * scale
      const v = h * .48 + (at.z - z) * scale
      assert.ok(u > 74 && u < w - 74 && v > 64 && v < h - 64)
    }
  }
})
