import { collectToken } from './tokenFixture.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { installCanvas } from './pageParts.mjs'

const store = new Map()
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => void store.set(k, String(v)), removeItem: k => void store.delete(k) }
const { play } = await import('../src/gameMode.js')
play('tuesday')
const { cell, readCells, sight, trodden, writeCells } = await import('../src/trodden.js')
const { mapperModel, mapperSize, syncMappers } = await import('../src/mapperModel.js')
const { mapperPlay } = await import('../src/mapperPlay.js')
const { lampAt, lampPeriod, mapperId, mapperSpot } = await import('../src/mapperPlan.js')
const { fits, lost, lostPlay } = await import('../src/lostPlan.js')
const { food, foodIds, single } = await import('../src/foodPlan.js')
const { pocket } = await import('../src/pocket.js')
const { junkBox, oldSet } = await import('../src/litterPlan.js')
const { partSpots } = await import('../src/partField.js')
const { position, readPosition } = await import('../src/walkParty.js')
const { lessons } = await import('../src/lessons.js')
const { tossPlay } = await import('../src/toss.js')

test('only what somebody has walked past is on the map', () => {
  const map = trodden({ storage: () => new Map() })
  assert.equal(map.known(1200, 90), false)
  assert.equal(map.mark(1200, 90), true)
  assert.ok(map.known(1200, 90) && map.known(1200 + sight - cell, 90))
  assert.equal(map.known(1200 + sight + cell, 90), false)
  // Standing still, looking round and walking back add nothing.
  const { length } = map.order
  assert.equal(map.mark(1200, 90), false)
  map.mark(1210, 90)
  map.mark(1200, 90)
  assert.ok(map.order.length >= length)
  const now = map.order.length
  map.mark(1210, 90)
  assert.equal(map.order.length, now)
  // The nearest square comes first, so that the picture grows from the walker outwards.
  assert.ok(map.has(map.order[0]))
  // Nobody can walk off the paper.
  assert.equal(map.mark(9000, 0), false)
  assert.equal(map.known(9000, 0), false)
})

test('the walked squares survive being written down, in parts that stand alone', () => {
  const map = trodden({ storage: () => new Map() })
  for (let i = 0; i < 9000; i++) map.mark(-2000 + (i * 1.7) % 4000, 2200 * Math.sin(i / 90))
  const parts = map.news()
  assert.ok(parts.length > 1)
  assert.ok(parts.every(part => part.length < 1500), Math.max(...parts.map(p => p.length)))
  const other = trodden({ storage: () => new Map() })
  for (const part of [...parts].reverse()) assert.equal(other.merge(part), true)
  assert.deepEqual([...other.order].sort((a, b) => a - b), [...map.order].sort((a, b) => a - b))
  // Hearing it twice is nothing new.
  assert.equal(other.merge(parts[0]), false)
})

test('nonsense from another page is not put on the map', () => {
  for (const text of ['', 'x', '1:', '1:0-0', 'zz:0-1', '1:9p-2', '1:9p-1-1', '1:0-1:', '1:0-1  2:0-1', 5, null, undefined, '1:0-1 '.repeat(900)]) assert.equal(readCells(text), undefined, String(text).slice(0, 20))
  assert.deepEqual(readCells('1:0-2'), [350, 351])
  assert.deepEqual(writeCells([351, 350]), ['1:0-2'])
})

test('each game has a map of its own, and it is still there tomorrow', () => {
  store.clear()
  const map = trodden()
  map.mark(1200, 90)
  map.save()
  assert.deepEqual([...store.keys()], ['kuznechnoe.tuesday.v2.walked.v1'])
  assert.equal(trodden().known(1200, 90), true)
  store.set('kuznechnoe.tuesday.v2.walked.v1', '{"no":1}')
  assert.equal(trodden().order.length, 0)
  store.clear()
})

test('walks in different tabs and a temporarily unreadable map keep all explored cells', () => {
  let raw = null, denied = false
  const storage = () => ({
    getItem() {
      if (denied) throw new Error('busy')
      return raw
    },
    setItem: (_, value) => { raw = value },
  })
  const open = () => trodden({ storage })
  const a = open(), b = open()
  a.mark(-528, 42)
  b.mark(833, 785)
  assert.ok(a.save() && b.save())
  assert.ok(open().known(-528, 42))
  assert.ok(open().known(833, 785))
  const previous = raw
  denied = true
  const c = open()
  c.mark(111, 234)
  assert.equal(c.save(), false)
  assert.equal(raw, previous)
  denied = false
  assert.ok(c.save())
  const again = open()
  for (const at of [[-528, 42], [833, 785], [111, 234]]) {
    assert.ok(again.known(...at))
    assert.ok(c.known(...at))
  }
  assert.equal(new Set(again.order).size, again.order.length)
})

test('the device lies by the old television, clear of everything else, and only in the story', () => {
  const { x, z } = mapperSpot, far = p => Math.hypot(p.x - x, p.z - z)
  assert.ok(far(oldSet) < .6 && far(junkBox) < 2)
  assert.ok(far(oldSet) > .2 + mapperSize[2] / 2, far(oldSet).toFixed(2))
  // The circuit board lies on top of the television, well above it.
  for (const p of partSpots()) assert.ok(Math.hypot(far(p), p.up ?? 0) > .3, p.food + ' ' + far(p).toFixed(2))
  const s = { mode: 'walk', x, z: z - 1.2, yaw: Math.PI, pitch: .8, season: 1, jump: 0 }
  const player = { surface: () => 20, climbing: false }, bag = pocket()
  const find = () => lostPlay({ s, player, bag, ground: () => 20 }).target()?.id
  assert.equal(find(), undefined)
  assert.ok(collectToken(bag))
  assert.equal(find(), undefined, 'the token must be installed')
  assert.ok(bag.installChip())
  assert.equal(find(), mapperId)
  play('explore')
  assert.equal(find(), undefined)
  play('tuesday')
  // Whoever has found it does not find another one, not even after giving it away.
  bag.note('devices', mapperId)
  assert.equal(find(), undefined)
  assert.equal(lost.filter(l => l.story && l.id === mapperId).length, 1)
  store.clear()
})

test('it always fits in the bag, there is one of it, and friends name it by its number', () => {
  assert.equal(foodIds[493], mapperId)
  assert.equal(food(mapperId).way, 'map')
  assert.ok(single(mapperId))
  const bag = pocket()
  for (const id of foodIds.slice(0, 40)) bag.buyFood(id)
  assert.ok(fits({ ...bag }, bag, mapperId))
  bag.buyFood(mapperId)
  assert.equal(bag.portions(mapperId), 1)
  store.clear()
  const s = { x: 1, z: 2, yaw: 0, pitch: 0, jump: 0, crouch: 0, immersion: 0, food: mapperId, foodLeft: 1, fling: Infinity, eating: 9, blowing: 9, mealAge: 9 }
  const player = { surface: () => 0, onRoof: false, climbing: false }
  const read = extra => readPosition(JSON.stringify(position({ ...s, ...extra }, player)))
  assert.equal(read().food, mapperId)
  assert.equal(read().mapper, undefined)
  assert.equal(read({ mapper: true }).mapper, true)
})

test('a friend can share the map screen only after this walker links up', t => {
  installCanvas()
  t.mock.method(document, 'createElement', () => ({
    getContext: () => ({ createImageData: () => ({ data: [] }), putImageData() {} }),
  }))
  const s = { mapper: false }, data = { areas: [], roads: [], buildings: [], lakes: [], rails: [] }
  const bag = pocket(), friend = { mapper: true }
  const map = mapperPlay({ s, data, bag, company: () => [friend] })
  assert.equal(map.at, false)
  assert.ok(collectToken(bag))
  assert.equal(map.at, false)
  assert.ok(bag.installChip())
  assert.equal(map.at, true)
  assert.equal(bag.portions(mapperId), 0)
  assert.equal(bag.noted.devices.has(mapperId), false)
  friend.mapper = false
  assert.equal(map.at, false)
  store.clear()
})

test('a map passed by a friend is a personal discovery, even after leaving it on the ground', () => {
  store.clear()
  const bag = pocket()
  const toss = tossPlay({ s: {}, bag })
  const gift = { k: mapperId, r: 1, to: 1 }
  assert.equal(toss.refuses(gift), 'unlinked')
  assert.ok(collectToken(bag))
  assert.equal(toss.refuses({ k: mapperId }), 'unlinked')
  assert.ok(bag.installChip())
  assert.ok(!toss.refuses(gift))
  toss.collect(gift)
  assert.ok(bag.noted.devices.has(mapperId))
  assert.equal(toss.refuses({ k: mapperId }), 'hand')
  bag.buyFood(mapperId)
  assert.equal(bag.portions(mapperId), 1)
  bag.eatFood(mapperId)
  const next = pocket()
  assert.ok(next.noted.devices.has(mapperId))
  assert.equal(next.portions(mapperId), 0)
  next.buyFood(mapperId)
  next.nextDay({ gear: false, limit: 0 })
  assert.equal(pocket().portions(mapperId), 1)
  store.clear()
})

test('a stray map cannot grant a token or escape the reset without a link', () => {
  store.set('kuznechnoe.tuesday.v2.pocket.v1', JSON.stringify({ food: { [mapperId]: 1 } }))
  const bag = pocket()
  assert.ok(bag.noted.devices.has(mapperId))
  assert.ok(!bag.hasToken && !bag.neural && !bag.installChip())
  bag.nextDay({ gear: false, limit: 0 })
  const next = pocket()
  assert.equal(next.portions(mapperId), 0)
  assert.ok(!next.hasToken && !next.neural)
  assert.ok(!pocket().noted.devices.has(mapperId))
  assert.ok(!pocket().hasToken)
  store.set('kuznechnoe.tuesday.v2.pocket.v1', JSON.stringify({ neural: true }))
  assert.ok(pocket().neural && pocket().hasToken)
  store.clear()
})

test('the lamp is dark most of the time', () => {
  let lit = 0
  for (let t = 0; t < 10 * lampPeriod; t += .01) {
    assert.ok(lampAt(t) >= 0 && lampAt(t) <= 1)
    if (lampAt(t) > .05) lit += .01
  }
  assert.ok(lit / (10 * lampPeriod) < .25)
})

test('the bezel leaves the map visible and the sleeping device only flashes its lamp', () => {
  installCanvas()
  const asleep = mapperModel({ asleep: true }), awake = mapperModel()
  const canvas = document.createElement('canvas')
  canvas.width = 288
  canvas.height = 216
  const front = (model, x, y) => {
    const ray = new T.Raycaster(new T.Vector3(x, y, .1), new T.Vector3(0, 0, -1))
    return ray.intersectObject(model)[0].object.material
  }
  assert.ok(syncMappers({ canvas, fresh: true }, 0))
  for (const [x, y] of [[-.023, .083], [-.081, .083], [.035, .083], [-.023, .041], [-.023, .125]]) {
    assert.equal(front(awake, x, y).map.image, canvas)
    assert.equal(front(asleep, x, y).map, null)
  }
  const lamp = front(asleep, .072, .118), dim = lamp.color.r
  assert.ok(syncMappers({ canvas, fresh: false }, .25))
  assert.ok(lamp.color.r > dim)
  assert.equal(syncMappers({ canvas, fresh: false }, .25), false)
})

test('nobody is told about a map before there is one', () => {
  let mapped = false
  const told = [], learnt = new Set(['walk', 'look', 'run', 'phone', 'dive', 'pull', 'draw'])
  const s = { x: 0, z: 0, yaw: 0, pitch: 0, mode: 'walk' }
  const lines = { free: true, lesson: null, teach: id => told.push(id), drop() {}, news() {}, step() {} }
  const teacher = lessons({ s, player: {}, lines, mapped: () => mapped, memory: { learn: id => learnt.add(id), learned: id => learnt.has(id) } })
  teacher.begin?.()
  const stroll = () => { for (let i = 0; i < 1500; i++) {
    s.x += .1
    teacher.step(.1, 0, -1)
  } }
  stroll()
  assert.deepEqual(told, [])
  mapped = true
  stroll()
  assert.equal(told[0], 'map')
})
