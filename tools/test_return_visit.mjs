import { collectToken } from './tokenFixture.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { indoors } from '../src/ambience.js'
import { tickets } from '../src/daySheet.js'
import { evenPace, stay } from '../src/evenPace.js'
import { play } from '../src/gameMode.js'
import { toggleLanguage } from '../src/language.js'
import { mapperId } from '../src/mapperPlan.js'
import { finishArrival } from '../src/partyLanding.js'
import { partySize } from '../src/partyPlayers.js'
import { places } from '../src/places.js'
import { pocket } from '../src/pocket.js'
import { pressLandings, sidingLanding } from '../src/pressSidingPlan.js'
import { returnLanding, returnObstacle, returnStop, returnStops } from '../src/returnVisit.js'
import { stairEntry, stairPoint } from '../src/stairPlan.js'
import { walkingTerrain } from '../src/terrainPlan.js'
import { trodden } from '../src/trodden.js'
import { walker } from '../src/walk.js'
import { bedside } from '../src/flatSeats.js'
import { readTown, readHeights } from './townData.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const town = readTown(), { H: ground } = walkingTerrain(readHeights(), town)
const stops = places.map(p => p.id)
function visit(saved = {}) {
  const bag = pocket(undefined, () => ({ getItem: () => JSON.stringify(saved), setItem() {} }), null)
  const s = { x: 1203.3, z: 88, yaw: 0, pitch: 0, mode: 'walk', season: 1, weather: 'clear' }
  const player = walker(town, s, true, ground)
  return { s, bag, player }
}

test('each named place unlocks only with a personal visit and an equipped map', () => {
  const { bag } = visit()
  bag.visit('power')
  assert.equal(returnStop('power', bag), undefined)
  assert.ok(collectToken(bag) && bag.installChip())
  bag.buyFood(mapperId)
  assert.equal(returnStop('power', bag)?.id, 'power')
  assert.equal(returnStop('quarry', bag), undefined)
  for (const p of places) {
    if (p.id !== 'power') assert.equal(returnStop(p.id, bag), undefined)
    bag.visit(p.id)
    assert.equal(returnStop(p.id, bag), p)
  }
  assert.equal(returnStops(bag).length, places.length)
  assert.equal(returnStop({ id: 'power', walk: [1, 1] }, bag), undefined)
  assert.equal(returnStop('constructor', bag), undefined)
  assert.ok(bag.clip('map', null))
  assert.deepEqual(returnStops(bag), [])
  assert.equal(returnLanding('power', bag, {}, []), undefined)
  const restored = visit(bag.state()).bag
  assert.equal(returnStop('power', restored), undefined)
  assert.ok(restored.clip('map', mapperId))
  assert.equal(returnStop('power', restored)?.id, 'power')
  play('explore')
  assert.equal(returnStop('power', restored), undefined)
  assert.deepEqual(returnStops(restored), [])
})

test('only my own proof puts the bend on an equipped map, with four places facing the press', () => {
  const { bag, player } = visit({ neural: true, food: { [mapperId]: 1 } })
  assert.equal(returnStop('press', bag), undefined)
  bag.learn('granite-run')
  assert.equal(returnStop('press', bag), undefined)
  assert.ok(bag.learn('day-press'))
  assert.equal(returnStops(bag).filter(p => p.press).length, 1)
  const spots = pressLandings(1)
  const again = visit(bag.state()).bag
  for (let i = 0; i < 4; i++) {
    const at = returnLanding('press', again, player, [], i)
    const { x, z, pitch, yaw } = spots[i]
    assert.deepEqual(at, { x, z, pitch, yaw, stairStep: 0 })
  }
  const moved = returnLanding('press', again, player, [{ ...spots[0], told: spots[1] }], 1)
  assert.equal(moved.z, spots[2].z)
  // A reader standing on another walker's step also chooses the press.
  const pair = [{ slot: 0, x: 0, z: 0 }, { ...spots[0], slot: 1 }]
  const [a, b] = pair.map(p => returnLanding('press', again, player, [pair[1 - p.slot]], p.slot, p))
  assert.ok(a && b && Math.hypot(a.x - b.x, a.z - b.z) >= 1)
  // A passenger alights as a reader between the front steps chooses the map.
  const reader = { x: 1039.086, z: 1463.565, slot: 0 }
  const rider = { ...pressLandings(-1)[1], slot: 1, seatYaw: 0 }
  const map = returnLanding('press', again, player, [rider], 0, reader)
  const exit = sidingLanding(1, player, [reader], 1, rider)
  assert.ok(map && exit && Math.hypot(map.x - exit.x, map.z - exit.z) >= 1)
  assert.ok(again.clip('map', null))
  assert.equal(returnLanding('press', again, player, [], 0), undefined)
  play('explore')
  assert.equal(returnStop('press', bag), undefined)
})

test('a shared pin and a friend’s device never grant a personal teleport', () => {
  const { bag } = visit({ neural: true, food: { [mapperId]: 1 } })
  const map = trodden(), station = places.find(p => p.id === 'station')
  const [x, z] = station.pose
  map.mark(x, z, 2)
  assert.ok(map.known(x, z))
  assert.equal(returnStop(station.id, bag), undefined)
  bag.visit(station.id)
  assert.equal(returnStop(station.id, bag), station)
  bag.eatFood(mapperId)
  assert.ok(bag.noted.devices.has(mapperId))
  assert.equal(returnStop(station.id, bag), undefined)
})

test('neither a carried map nor a token enables travel before installation', () => {
  const { bag, s, player } = visit({ food: { [mapperId]: 1 }, visited: ['station'], visits: { met: true, inside: true } })
  s.watch = {}
  s.food = mapperId
  assert.equal(bag.wornTools().map, mapperId)
  assert.equal(returnLanding('station', bag, player, []), undefined)
  assert.equal(tickets(s, bag), '')
  assert.ok(collectToken(bag))
  assert.deepEqual(returnStops(bag), [])
  assert.equal(returnStop('home', bag), undefined)
  assert.ok(bag.installChip())
  assert.deepEqual(returnStops(bag).map(p => p.id), ['home', 'station'])
  assert.ok(returnLanding('station', bag, player, []))
  bag.clip('map', null)
  assert.equal(returnLanding('station', bag, player, []), undefined)
})

test('every destination leaves the whole party on dry, unoccupied ground in summer and winter', () => {
  const { bag, player, s } = visit({ neural: true, food: { [mapperId]: 1 }, visited: stops })
  bag.nextDay({ gear: false, limit: 0 })
  for (const season of [1, 3]) {
    s.season = season
    for (const id of stops) {
      const [x, z] = returnStop(id, bag).walk, others = []
      const waiting = Array.from({ length: partySize }, (_, slot) => ({ slot, x: x + 10, z: z + slot }))
      for (let i = 0; i < partySize; i++) {
        const at = returnLanding(id, bag, player, others)
        // Boarding before the other positions arrive must give the same
        // four usable places as travelling one at a time.
        assert.deepEqual(returnLanding(id, bag, player, waiting.filter(p => p.slot !== i), i), at, id)
        assert.ok(at && Math.hypot(x - at.x, z - at.z) <= 2.001, id)
        assert.ok(!player.waterAt(at.x, at.z) && !indoors(at.x, at.z), id)
        assert.ok(Number.isFinite(at.yaw) && Number.isFinite(at.pitch), id)
        assert.ok(others.every(p => Math.hypot(at.x - p.x, at.z - p.z) >= .99), id)
        others.push(at)
      }
      const moving = { ...waiting[1], told: others[0] }
      assert.deepEqual(returnLanding(id, bag, player, [moving], 0), others[1], id)
    }
  }
  assert.equal(returnLanding('quarry', bag, { start: () => ({ error: 'blocked' }) }, []), undefined)
})

test('two walkers choose the church together while one is already a step away', () => {
  const { bag, player } = visit({ neural: true, food: { [mapperId]: 1 }, visited: ['church'] })
  const [x, z] = returnStop('church', bag).walk
  for (const near of [0, 1]) for (const offset of [0, .5, 1.3, 1.9]) {
    const pair = [0, 1].map(slot => ({ slot, x, z: z + (slot === near ? offset : 25) }))
    const [a, b] = pair.map(p => returnLanding('church', bag, player, [pair[1 - p.slot]], p.slot, p))
    assert.ok(a && b && Math.hypot(a.x - b.x, a.z - b.z) >= 1, [near, offset].join(' '))
  }
})

test('the last step before opening the map does not reserve a second place at the pin', () => {
  const { bag, player } = visit({ neural: true, food: { [mapperId]: 1 }, visited: ['church'] })
  const [x, z] = returnStop('church', bag).walk
  const far = { slot: 0, x: x + 25, z: z - 25 }
  for (const busy of ['map', 'bag', 'phone']) {
    const pace = evenPace()
    const before = { slot: 1, x, z: z + .86, y: 0, yaw: 0, pitch: 0, crouch: 0, depth: 0 }
    const latest = { ...before, z: z + 1.04, busy }
    const visible = { ...latest, told: latest }
    pace.hear(before, 0, 135)
    pace.step(.04, 135, before)
    if (pace.hear(latest, 40, 175, before)) stay(before, visible)
    pace.step(.016, 191, visible)
    assert.ok(visible.z < z + 1 && latest.z > z + 1)
    const a = returnLanding('church', bag, player, [visible], 0, far)
    const b = returnLanding('church', bag, player, [far], 1, latest)
    assert.ok(a && b && Math.hypot(a.x - b.x, a.z - b.z) >= 1)
    finishArrival(far, [visible], () => pace)
    assert.ok(visible.z < z + 1)
    finishArrival(a, [visible], () => pace)
    assert.equal(visible.z, latest.z)
    assert.equal(pace.step(.016, 207, visible), false)
    assert.ok(Math.hypot(a.x - visible.x, a.z - visible.z) >= 1)
  }
})

test('arriving leaves a moving or unavailable friend and their next step alone', () => {
  const { bag, player } = visit({ neural: true, food: { [mapperId]: 1 }, visited: ['church'] })
  const here = returnLanding('church', bag, player, [], 0)
  const friend = { ...here, slot: 1, busy: 'map' }
  const step = { ...friend, x: here.x + 1.25 }
  const untouched = () => assert.fail('interrupted a friend')
  for (const change of [{ busy: null }, { busy: 'away' }, { jumping: true }, { climbing: true },
    { seatYaw: 0 }, { ride: 0 }, { onShoulders: true }, { swimming: true }, { sliding: true }, { slot: undefined }]) {
    const p = { ...friend, ...change, told: { ...step, ...change } }
    const at = returnLanding('church', bag, player, [p], 0)
    assert.ok(at && [p, p.told].every(q => Math.hypot(at.x - q.x, at.z - q.z) >= 1))
    finishArrival(here, [p], untouched)
  }
  finishArrival(here, [
    { ...friend, busy: 'away', told: step },
    { ...friend, told: { ...step, slot: 2 } },
    { ...friend, told: { ...step, x: here.x + .5 } },
  ], untouched)
})

test('inventory lists only visited destinations, with distinct names for the two footbridges', t => {
  const { bag, s } = visit({ neural: true, food: { [mapperId]: 1 }, visited: ['station', 'marsh-bridge', 'creek', 'fake'] })
  s.watch = {}
  const show = () => tickets(s, bag, () => '', () => '300 m')
  assert.match(show(), /Станция/)
  toggleLanguage()
  t.after(toggleLanguage)
  const english = show()
  assert.match(english, /Retrace your steps/)
  assert.doesNotMatch(english, /Teleport/)
  assert.ok(bag.learn('map'))
  assert.match(show(), /Teleport/)
  assert.match(english, /Railway station/)
  assert.match(english, /Marsh footbridge/)
  assert.match(english, /Zelyonaya footbridge/)
  assert.doesNotMatch(english, /fake|Quarry|data-return="home"/)
  assert.equal(english.match(/data-return=/g).length, 3)
  s.mode = 'map'
  assert.match(show(), /data-return="station" disabled/)
  bag.clip('map', null)
  assert.doesNotMatch(show(), /data-return=/)
  assert.match(show(), /Equip the map/)
  bag.eatFood(mapperId)
  assert.equal(show(), '')
})

test('a personal shortcut lasts through morning and requires a map in this bag', () => {
  const { bag } = visit({ neural: true, food: { [mapperId]: 1 } })
  bag.rememberGrandma('tea')
  bag.rememberGrandma('show')
  assert.equal(returnStop('home', bag), undefined)
  bag.rememberGrandma('sew')
  bag.nextDay({ gear: true, limit: 0 })
  assert.equal(returnStop('home', bag)?.id, 'home')
  const { bag: restored } = visit(bag.state())
  assert.equal(returnStop('home', restored)?.id, 'home')
  assert.equal(returnStop('power', restored), undefined)
  restored.eatFood(mapperId)
  assert.equal(returnStop('home', restored), undefined)
  play('explore')
  assert.equal(returnStop('home', bag), undefined)
})

test('an old home shortcut still faces the door and leaves room for four walkers outside', () => {
  const { bag, player } = visit({ neural: true, food: { [mapperId]: 1 }, kerchief: { met: true, inside: true } })
  const [x, z] = stairPoint(stairEntry.x, stairEntry.w)
  const others = []
  for (let i = 0; i < 4; i++) {
    const at = returnLanding('home', bag, player, others)
    assert.ok(at && !at.stairStep && !player.waterAt(at.x, at.z))
    assert.ok(others.every(p => Math.hypot(p.x - at.x, p.z - at.z) >= .99))
    const dx = at.x - x, dz = at.z - z
    assert.ok(Math.hypot(dx, dz) < 7)
    assert.ok((dx * Math.sin(at.yaw) + dz * Math.cos(at.yaw)) / Math.hypot(dx, dz) > .95)
    others.push(at)
  }
})

test('opening the map does not turn indoor, injured, busy or airborne walkers into safe arrivals', () => {
  const { s, player } = visit()
  assert.equal(returnObstacle(s, player, 100), undefined)
  assert.equal(returnObstacle({ ...s, food: mapperId }, player, 100), undefined)
  assert.equal(returnObstacle({ ...s, paper: 'railTicket' }, player, 100), undefined)
  assert.ok(returnObstacle({ ...s, paper: 'railTicket', hold: 'log' }, player, 100))
  assert.ok(returnObstacle({ ...s, paper: 'benchTicket' }, player, 100, true))
  assert.ok(returnObstacle(s, player, 99))
  // A walker at the temporary health limit can still get home to the shower.
  assert.equal(returnObstacle({ ...s, maxHealth: 85 }, player, 85), undefined)
  assert.ok(returnObstacle({ ...s, maxHealth: 85 }, player, 84))
  assert.ok(returnObstacle(s, player, 100, true))
  for (const change of [bedside, { stuck: 'bog' }, { stuck: 'snow' }, { swimming: true }, { wading: true }, { seat: {} },
    { seat: { cycle: { speed: 0 } } }, { seatMotion: {} }, { ride: {} }, { jump: .5 }, { limp: 1 }, { smart: .2 },
    { arms: .9 }, { food: 'kryuk' }, { hold: 'log' },
    { onShoulders: true }, { tied: {} }, { offer: 'belay' }, { fling: 0 }]) {
    assert.ok(returnObstacle({ ...s, ...change }, player, 100), JSON.stringify(change))
  }
  for (const key of ['reeling', 'climbing', 'onRoof', 'sliding'])
    assert.ok(returnObstacle(s, { [key]: true }, 100), key)
})
