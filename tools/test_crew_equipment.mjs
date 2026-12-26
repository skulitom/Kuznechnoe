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
import { pocket, recyclingRate } from '../src/pocket.js'
import { level, powerHouse } from '../src/powerHousePlan.js'
import { dayPlan, overnight, personalFinds, questBits, questMask } from '../src/questTracker.js'
import { shiftAt, shiftTarget } from '../src/shiftReader.js'
import { halfWidth, stairPoint } from '../src/stairPlan.js'
import { hookId, wireId } from '../src/strandTools.js'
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
      get neural() { return bag.neural }, get hasToken() { return bag.hasToken },
      get overnight() { return overnight(log.bits) },
    }
    const ground = () => level, scene = new Scene(), draw = lostView(scene, true)
    const finds = lostPlay({ s, player: { surface: ground }, bag, ground })
    const discover = () => gate.discover(questBits(s, bag))
    function install() {
      const [x, z] = stairPoint(halfWidth + 4.5, -flatDepth + 2.7)
      Object.assign(s, { x, z, stairStep: flatStep })
      const token = () => tokenTarget(s, () => mineToken.y + .83, () => 0)
      assert.equal(token()?.what, mineToken)
      assert.ok(bag.takeToken())
      assert.equal(token(), undefined)
      assert.ok(bag.installChip())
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
      assert.equal(!!prop?.visible && (prop.userData.tool?.visible ?? true), expected, id + ' model')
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
    return { s, bag, log, install, take, check, repair, clockIn, capacity }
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

  for (const slot of ['map', 'belt', 'hip']) assert.ok(guest.bag.clip(slot, null))
  for (const client of [host, guest]) client.bag.nextDay(client.s.overnight)
  const back = open(1)
  assert.equal(back.log.bits, host.log.bits)
  for (const id of tools) {
    host.check(id, false)
    assert.equal(host.bag.portions(id), 1)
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
  for (const [client, quantity] of [[host, 2], [guest, 5]]) {
    const { bag, s: { overnight: { limit, gear } } } = client
    bag.buyFood('alenka', quantity)
    bag.buyFood('rest-buratino', quantity)
    assert.ok(bag.deposit('alenka', source, limit, gear))
    assert.equal(bag.recycleEmpties(gear), quantity * recyclingRate)
    assert.equal(bag.portions('alenka'), 0)
    bag.nextDay(client.s.overnight)
  }
  const back = open(1)
  assert.equal(back.bag.roubles, 5 * recyclingRate)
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
