import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { boardBench, returnSeal } from '../src/benchTicket.js'
import { collectionNote, collectionPanel } from '../src/collection.js'
import { arrivalView } from '../src/foldRoom.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { mapperId } from '../src/mapperPlan.js'
import { pocket } from '../src/pocket.js'
import { benchFare, clues, dayContext, dayPlan, overnight } from '../src/questTracker.js'
import { worksPaper } from '../src/worksPaper.js'
import { nextSheet } from '../src/worksTray.js'
import { shiftRecord, worksSheet } from '../src/quarryShift.js'
import { scalePoint } from '../src/quarryPath.js'
import { returnLanding, returnObstacle, returnStop } from '../src/returnVisit.js'
import { readTown, readHeights } from './townData.mjs'
import { walkingTerrain } from '../src/terrainPlan.js'
import { walker } from '../src/walk.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => {
  if (english) toggleLanguage()
  play('explore')
})

const order = 1 | clues.receipt | clues.copy | clues.dispatch
const morning = order | clues.developed | clues.left
const bin = { x: 1185.4, z: 114.23, i: 1 }
const state = bag => ({ mode: 'walk', x: 1186, z: 113, watch: { day: 2 }, discoveries: morning, neural: true,
  season: 1, weather: 'clear', yaw: 0, pitch: 0, overnight: overnight(morning),
  get benchFare() { return benchFare(this.discoveries, bag) } })
function disk(seed = {}) {
  let data = JSON.stringify({ neural: true, issued: true, receipt: true, currency: 2, roubles: 75, ...seed })
  const storage = { getItem: () => data, setItem(_, row) {
    if (storage.full) throw new Error('quota')
    data = row
  } }
  return { storage, load: () => pocket(undefined, () => storage, null) }
}

test('only a sealed, developed sample issues the matching slip, alongside the exact earnings', () => {
  const bag = disk({ earnings: [{ id: 'rest-baikal', count: 1, amount: 5 }] }).load()
  for (const mask of [1, clues.receipt, clues.copy, clues.dispatch, clues.left, clues.developed])
    assert.equal(benchFare(morning ^ mask, bag), undefined)
  assert.equal(benchFare(morning, bag), 'tray')
  assert.equal(benchFare(morning | clues.weighed, bag), 'tray')
  assert.equal(benchFare(morning, disk({ weighbill: 1 }).load()), undefined)
  assert.equal(benchFare(morning, disk({ neural: false }).load()), undefined)
  assert.equal(disk({ benchTicket: 'issued' }).load().benchTicket, '')
  const before = bag.state()
  for (const en of [false, true]) {
    if (english !== en) toggleLanguage()
    for (const [mask, mass] of [[clues.left, '19.980'], [clues.right, '19.960'], [clues.left | clues.right, '19.940']]) {
      const slip = worksPaper('benchTicket', { discoveries: order | clues.developed | mask }, bag).front
      assert.ok(slip.includes(mass) && slip.includes('0 / 1'))
      assert.doesNotMatch(slip, /20\.000|data-rubbing|data-return=/)
      assert.match(slip, en ? /Tear off/ : /Оторвать/)
    }
    const tray = { ...state(bag), hasEarnings: true }
    assert.equal(nextSheet(tray), 'ticket')
    assert.equal(nextSheet({ ...tray, hasBenchTicket: true }), 'earnings')
    assert.match(worksPaper('earnings', tray, bag).front, /5 ₽/)
  }
  assert.deepEqual(bag.state(), before)
  play('explore')
  assert.equal(benchFare(morning, bag), undefined)
  assert.ok(!bag.changeTicket('held', true))
})

test('the clamp and the printer keep the same torn seal and each reader sees their own return mark', () => {
  const pine = disk({ claim: { mark: 'pine' }, pencil: [10, 54, -1, 260, 290] }).load()
  const fish = disk({ claim: { mark: 'fish' } }).load()
  const old = disk().load()
  const copies = new Set()
  for (const cut of [clues.left, clues.right, clues.left | clues.right]) {
    const bits = order | cut
    const seal = returnSeal(bits, pine)
    copies.add(seal)
    assert.match(seal, /M10 0h.01L54 0M4 1h.01L34 1/)
    assert.ok(worksSheet('scale', bits, pine).includes(seal))
    assert.ok(shiftRecord({ ...state(pine), discoveries: bits }, pine).includes(seal))
    assert.doesNotMatch(worksSheet('scale', order, pine), /returnSeal/)
    const ticket = who => worksPaper('benchTicket', { discoveries: bits | clues.developed }, who).front
    for (const who of [pine, fish, old]) {
      const wholeSeal = returnSeal(bits, who)
      const inner = wholeSeal.slice(wholeSeal.indexOf('>') + 1)
      assert.ok(ticket(who).includes(inner))
      assert.ok(worksSheet('scale', bits, who).includes(wholeSeal))
    }
    assert.match(ticket(fish), /Fish|Рыба/)
    assert.doesNotMatch(ticket(fish), /sealPen|Pine|Ёлка/)
    assert.doesNotMatch(ticket(old), /sealPen|Fish|Рыба|Pine|Ёлка|undefined/)
  }
  assert.equal(copies.size, 3)
  assert.doesNotMatch(returnSeal(morning, { claim: { mark: 'moon' }, pencil: ['oops'] }), /sealPen|oops/)
  assert.ok(pine.changeTicket('held'))
  assert.doesNotMatch(worksPaper('benchTicket', state(pine), pine).front, /returnSeal/)
})

test('boarding is personal, rechecked at the bin, and safe to retry on a full landing or failed save', () => {
  const { load, storage } = disk(), bag = load(), s = state(bag)
  const draw = () => collectionPanel(bin, bag, () => '', 0, s)
  const first = dayContext(s, bag)
  assert.doesNotMatch(draw(), /data-board-bench/)
  assert.equal(bag.changeTicket('used'), false)
  storage.full = true
  assert.equal(bag.changeTicket('held'), false)
  assert.equal(s.benchFare, 'tray')
  storage.full = false
  assert.ok(bag.changeTicket('held'))
  assert.ok(!bag.changeTicket('held'))
  assert.notEqual(first, dayContext(s, bag))
  assert.match(draw(), /data-board-bench/)
  assert.match(collectionNote(s, bag, () => '', () => '6 m', [bin]), /6 m/)
  assert.match(shiftRecord(s, bag), /7–20/)
  assert.match(dayPlan(morning, s, bag)[0].text[1], /ticket to a bin/)
  assert.equal(nextSheet(s), undefined)
  assert.equal(benchFare(morning, load()), 'held')
  const stub = worksPaper('benchTicket', s, bag).front
  assert.doesNotMatch(stub, /Tear off|Оторвать|0 \/ 1/)
  assert.match(stub, /One ride|1 поездка/)
  const board = (player, blocked) => boardBench(s, bag, player, [], blocked)
  assert.equal(board({}, 'blocked').error, 'blocked')
  assert.ok(board({ start: () => ({ error: 'occupied' }) }).error)
  assert.equal(bag.clip('ear', null), true)
  assert.equal(board({}), undefined)
  assert.ok(bag.clip('ear', 'token'))
  s.mode = 'map'
  assert.equal(board({}), undefined)
  s.mode = 'walk'
  const player = { start: (x, z) => ({ x, z }), surface: () => scalePoint.y - 1 }
  storage.full = true
  assert.ok(board(player).error)
  assert.equal(s.benchFare, 'held')
  assert.equal(load().benchTicket, 'held')
  storage.full = false
  assert.ok(board(player).at)
  assert.equal(board(player), undefined)
  assert.doesNotMatch(draw(), /data-board-bench/)
  assert.ok(!bag.changeTicket('held'))
  assert.equal(returnStop('bench', bag), undefined)
  bag.nextDay()
  const back = load()
  assert.equal(back.benchTicket, 'used')
  assert.equal(benchFare(morning, back), undefined)
  assert.equal(back.roubles, 75)
  assert.equal(back.parcels.length, 0)
})

test('staggered and simultaneous riders land apart at the scales, walking there retires an unused ticket', () => {
  play('tuesday', '012345abcdef')
  const town = readTown(), { H } = walkingTerrain(readHeights(), town)
  const party = []
  for (const issued of [true, false, true, false]) {
    const bag = disk({ issued }).load(), s = state(bag)
    const player = walker(town, s, true, H)
    assert.ok(bag.changeTicket('held', true))
    // The last two punch before seeing anyone step off.
    const seen = party.length < 2 ? party : []
    const { at } = boardBench(s, bag, player, seen, returnObstacle(s, player, 100, false, true), party.length)
    assert.ok(at && at.z > scalePoint.z + .5 && Math.hypot(at.x - scalePoint.x, at.z - scalePoint.z) < 2.15)
    assert.ok(party.every(p => Math.hypot(p.x - at.x, p.z - at.z) >= 1))
    party.push({ ...at, slot: party.length })
    assert.equal(bag.roubles, 75)
    assert.equal(returnStop('bench', bag), undefined)
  }
  const { load } = disk(), walk = load()
  assert.ok(walk.changeTicket('held'))
  walk.nextDay()
  const later = load()
  assert.equal(later.benchTicket, 'held')
  assert.ok(later.fileWeighing())
  assert.equal(later.benchTicket, '')
  assert.equal(benchFare(morning | clues.weighed, load()), undefined)
})

test('a punched ticket and a map reader at the end of the counter agree on two places', () => {
  const town = readTown(), { H } = walkingTerrain(readHeights(), town)
  const ticket = disk().load(), s = state(ticket)
  assert.ok(ticket.changeTicket('held', true))
  const player = walker(town, s, true, H)
  const map = disk({ food: { [mapperId]: 1 }, weighbill: 1, signed: ['cliff'], stamped: ['cliff'] }).load()
  const reader = { x: 575.147, z: -1481.301, slot: 0 }
  const at = returnLanding('bench', map, player, [{ x: s.x, z: s.z, slot: 1 }], 0, reader)
  const ride = boardBench(s, ticket, player, [reader], undefined, 1)
  assert.ok(at && ride?.at && Math.hypot(at.x - ride.at.x, at.z - ride.at.z) >= 1)
  assert.equal(ticket.benchTicket, 'used')
})

test('the passenger chair lands clear of the ticket slot, stays still in reduced motion and is removed', () => {
  for (const reduced of [false, true]) {
    const scene = new T.Scene(), show = arrivalView(scene, () => assert.fail('use scale housing'), reduced, () => {})
    const s = { ...scalePoint, mode: 'walk', passenger: { id: 'bench', yaw: 0 } }
    show(s, 0)
    const [chair] = scene.children, initial = chair.position.y
    show(s, 1.2)
    assert.equal(chair.position.y === initial, reduced)
    const bounds = new T.Box3().setFromObject(chair)
    assert.ok(bounds.max.x < scalePoint.x - .15)
    assert.ok(bounds.min.y >= scalePoint.y + .383 && bounds.min.y < scalePoint.y + .41)
    show(s, 3)
    assert.equal(scene.children.length, 0)
  }
})
