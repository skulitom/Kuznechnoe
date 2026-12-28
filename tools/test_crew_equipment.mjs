import { deliver } from './tokenFixture.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { bins } from '../src/bins.js'
import { binKey } from '../src/collection.js'
import { discoveryLog } from '../src/crewSave.js'
import { crewStart } from '../src/crewStart.js'
import { dialId, sockets } from '../src/dialPlan.js'
import { flatDepth, flatStep } from '../src/flatPlan.js'
import { play } from '../src/gameMode.js'
import { lostView } from '../src/lostModel.js'
import { lostPlay } from '../src/lostPlan.js'
import { mapperId } from '../src/mapperPlan.js'
import { mineToken, tokenTarget } from '../src/mineToken.js'
import { readPaper } from '../src/paperReading.js'
import { cleanupBonus, pocket, recyclingRate, stampPrice } from '../src/pocket.js'
import { level, powerHouse } from '../src/powerHousePlan.js'
import { clues, dayPlan, knowsRoute, overnight, personalFinds, questBits, questMask } from '../src/questTracker.js'
import { returnStop } from '../src/returnVisit.js'
import { shiftAt, shiftTarget } from '../src/shiftReader.js'
import { halfWidth, stairPoint } from '../src/stairPlan.js'
import { hookId, wireId } from '../src/strandTools.js'
import { topOf } from '../src/summitPlan.js'
import { summitPlay } from '../src/summits.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
test.beforeEach(() => play('tuesday', '123456abcdef'))
test.afterEach(() => play('explore'))

// Two machines, one crew save. Only the readiness and discovery messages
// cross this wire. Each player constructs their own bag and pickup scene.
function crew() {
  const clients = [], drives = [new Map(), new Map()]
  return function open(slot) {
    const drive = drives[slot]
    const localStorage = { getItem: k => drive.get(k) ?? null, setItem: (k, v) => drive.set(k, v) }
    const log = discoveryLog(questMask, { localStorage }), bag = pocket(undefined, () => localStorage, null)
    const gate = crewStart({
      log, mask: questMask, self: () => slot, leads: () => slot === 0,
      present: () => clients.flatMap((c, i) => c && i !== slot ? [i] : []),
      tell: row => clients[1]?.match(row),
      ask: row => clients[0].requested(row, slot),
      changed() {}, begin() {},
    })
    clients[slot] = gate
    if (slot) {
      gate.join()
      assert.ok(gate.match(clients[0].row()))
    }
    const s = {
      mode: 'walk', season: 1, jump: 0,
      get neural() { return bag.neural }, get claimStage() { return bag.claimStage }, get hasToken() { return bag.hasToken },
      get overnight() { return overnight(log.bits) },
    }
    const ground = () => level, scene = new Scene(), draw = lostView(scene, true)
    const finds = lostPlay({ s, player: { surface: ground }, bag, ground })
    const discover = () => gate.discover(questBits(s, bag))
    function install() {
      const [x, z] = stairPoint(halfWidth + 4.5, -flatDepth + 2.7)
      Object.assign(s, { x, z, stairStep: flatStep })
      const token = () => tokenTarget(s, () => mineToken.y + .83, () => 0)
      assert.equal(token(), undefined)
      assert.ok(deliver(bag))
      assert.equal(token()?.what, mineToken)
      assert.ok(bag.takeToken())
      assert.equal(token(), undefined)
      assert.ok(bag.studyToken() && bag.installChip())
      delete s.stairStep
    }
    function check(id, expected) {
      const spot = finds.spots.find(p => p.id === id)
      const [x, z] = id === dialId ? powerHouse.point(2.18, 2.3) : [spot.x, spot.z + 1]
      const yaw = Math.atan2(x - spot.x, z - spot.z)
      const pitch = Math.atan2(level + 1.55 - spot.y - spot.tall, Math.hypot(x - spot.x, z - spot.z))
      Object.assign(s, { x, z, yaw, pitch })
      assert.equal(finds.target()?.id === id, expected, id + ' pickup')
      draw(finds.spots, s, finds.gone, 0)
      const prop = scene.children.find(p => p.position.x === spot.x && p.position.z === spot.z)
      if (id === mapperId) {
        // Everyone sees the stand. Only this walker's insert can lift the
        // folded set and only this walker's pickup leaves the shoe empty.
        const hinge = prop.getObjectByName('map hinge')
        const [shoe, set] = hinge.children
        assert.ok(prop.visible && prop.getObjectByName('TV test stand').visible && shoe.visible)
        assert.equal(set.visible, !bag.noted.devices.has(id))
        assert.equal(hinge.rotation.x < 0, !!bag.neural)
        assert.equal(set.visible && hinge.rotation.x < 0, expected, 'map raised for this walker')
      } else assert.equal(!!prop?.visible && (prop.userData.tool?.visible ?? true), expected, id + ' model')
    }
    function take(id) {
      check(id, true)
      if (id === dialId) assert.ok(bag.takeDial())
      else bag.buyFood(id)
      check(id, false)
      discover()
    }
    function repair(n) {
      for (const part of sockets.slice(0, n)) {
        bag.buyFood(part)
        assert.ok(bag.fitDial(part))
      }
      discover()
    }
    function clockIn() {
      const { x, z } = shiftAt(ground)
      Object.assign(s, { x, z: z + 1 })
      assert.ok(shiftTarget(s, ground, () => 0))
      assert.ok(bag.registerKit())
      discover()
      assert.equal(shiftTarget(s, ground, () => 0), undefined)
    }
    const capacity = () => bag.binCapacity(s.overnight.limit, s.overnight.gear)
    return { s, bag, log, gate, discover, install, take, check, repair, clockIn, capacity }
  }
}

test('a late arrival shares the mission and unlocked bins, but claims each visible tool independently', () => {
  const open = crew(), host = open(0), tools = [mapperId, dialId, hookId, wireId]
  host.install()
  host.clockIn()
  tools.forEach(host.take)
  host.repair(1)
  assert.ok(host.bag.clip('watch', dialId))
  assert.equal(host.capacity(), 2)

  const guest = open(1)
  assert.equal(guest.log.bits, host.log.bits)
  assert.deepEqual(dayPlan(guest.log.bits, guest.s, guest.bag), [])
  const unclaimed = () => personalFinds(guest.log.bits, guest.bag).map(row => row.id)
  assert.deepEqual(unclaimed(), [])
  assert.ok(!guest.bag.hasToken && !guest.bag.neural && !guest.bag.issued)
  assert.equal(guest.capacity(), 0)
  for (const id of tools) guest.check(id, false)
  guest.install()
  assert.equal(guest.capacity(), 2)
  assert.equal(guest.bag.issued, false)
  assert.deepEqual(new Set(unclaimed()), new Set(tools))
  for (const id of tools) {
    guest.take(id)
    assert.ok(!unclaimed().includes(id))
  }
  assert.deepEqual(unclaimed(), [])
  assert.equal(guest.bag.dial, 0)
  guest.repair(2)
  assert.equal(host.bag.dial, 1)
  assert.equal(guest.log.bits, host.log.bits)
  assert.equal(host.capacity(), 3)
  assert.equal(guest.capacity(), 3)

  assert.ok(guest.bag.clip('map', null))
  for (const client of [host, guest]) client.bag.nextDay(client.s.overnight)
  const back = open(1)
  assert.equal(back.log.bits, host.log.bits)
  for (const id of tools) {
    const loose = id === hookId || id === wireId
    host.check(id, loose)
    assert.equal(host.bag.portions(id), loose ? 0 : 1)
    assert.equal(back.bag.portions(id), 0)
    back.take(id)
    assert.equal(back.bag.portions(id), 1)
  }
  assert.equal(back.bag.dial, 2)
  assert.equal(host.bag.dial, 1)
})

test('two clients using the same collection points keep their parcels and balances separate after a reload', () => {
  const open = crew(), host = open(0), [source, destination] = bins.map(binKey)
  host.install()
  host.clockIn()
  const guest = open(1)
  guest.install()
  for (const [client, quantity, bonus] of [[host, 2, 0], [guest, 5, cleanupBonus]]) {
    const { bag, s: { overnight: { limit, gear } } } = client
    bag.buyFood('alenka', quantity)
    bag.buyFood('rest-buratino', quantity)
    assert.ok(bag.deposit('alenka', source, limit, gear))
    assert.equal(bag.recycleEmpties(gear), quantity * recyclingRate + bonus)
    assert.equal(bag.portions('alenka'), 0)
    bag.nextDay(client.s.overnight)
  }
  const back = open(1)
  assert.equal(back.bag.roubles, 5 * recyclingRate + cleanupBonus)
  assert.ok(back.bag.collect(destination, 'alenka', back.s.overnight.gear))
  assert.equal(back.bag.portions('alenka'), 5)
  assert.equal(back.bag.collect(destination, 'alenka', true), false)
  assert.equal(host.bag.roubles, 2 * recyclingRate)
  assert.equal(host.bag.parcel.count, 2)
  assert.ok(host.bag.collect(destination, 'alenka'))
  assert.equal(host.bag.portions('alenka'), 2)
  assert.deepEqual(open(0).bag.parcels, [])
  assert.deepEqual(open(1).bag.parcels, [])
})

test('a receipt and a notebook copy from different walkers unlock a shared route with personal fares', () => {
  const open = crew(), host = open(0), guest = open(1), [source, destination] = bins.map(binKey)
  const stamp = ({ bag, log, s }) => bag.stampTop('cliff', knowsRoute(log.bits), s.overnight.gear)
  host.install()
  host.clockIn()
  host.take(mapperId)
  host.bag.buyFood('alenka')
  assert.ok(host.bag.deposit('alenka', source))
  assert.equal(host.bag.recycle(3), 3 * recyclingRate)
  for (const { bag } of [host, guest]) bag.nextDay()
  host.discover()
  assert.equal(host.log.bits & clues.receipt, 0)
  assert.ok(host.bag.collect(destination))
  host.discover()
  assert.equal(guest.log.bits & clues.receipt, 0)
  assert.ok(readPaper('receipt', host.bag, 2))
  host.discover()
  assert.ok(guest.log.bits & clues.receipt)
  assert.equal(guest.bag.receipt, false)
  assert.equal(guest.bag.roubles, 0)
  assert.deepEqual(dayPlan(guest.log.bits, guest.s, guest.bag), [])

  guest.install()
  guest.take(mapperId)
  assert.equal(guest.bag.recycle(5, guest.s.overnight.gear), 5 * recyclingRate + cleanupBonus)
  const { x, z } = topOf('cliff')
  Object.assign(guest.s, { x, z: z + 1, yaw: 0 })
  const notebook = summitPlay({ s: guest.s, bag: guest.bag, player: { surface: () => 0 } })
  assert.ok(notebook.sign(notebook.target().id))
  assert.equal(stamp(guest), false)
  assert.ok(guest.bag.takePaper('summitCopy'))
  guest.discover()
  assert.ok(!knowsRoute(host.log.bits))
  assert.ok(readPaper('summitCopy', guest.bag, 2))
  guest.discover()
  assert.ok(knowsRoute(host.log.bits))
  assert.equal(host.log.bits, guest.log.bits)

  const lead = open(0), back = open(1)
  assert.ok(knowsRoute(lead.log.bits) && knowsRoute(back.log.bits))
  assert.deepEqual(lead.bag.signedTops, [])
  assert.equal(stamp(lead), false)
  assert.deepEqual(back.bag.signedTops, ['cliff'])
  assert.ok(stamp(back))
  for (const { bag } of [lead, back]) bag.nextDay()
  const a = open(0).bag, b = open(1).bag
  assert.deepEqual([a.receipt, b.receipt], [true, false])
  assert.deepEqual([a.roubles, b.roubles], [3 * recyclingRate, 5 * recyclingRate + cleanupBonus - stampPrice])
  assert.deepEqual([a.stamped, b.stamped], [[], ['cliff']])
  assert.equal(returnStop('top-cliff', a), undefined)
  assert.equal(returnStop('top-cliff', b)?.summit, 'cliff')
})
