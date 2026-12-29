import assert from 'node:assert/strict'
import test from 'node:test'
import { fieldNotes, savedDiscoveries } from '../src/fieldNotes.js'
import { play } from '../src/gameMode.js'
import { observationSheet } from '../src/paperLinks.js'
import { pocket } from '../src/pocket.js'
import { clues } from '../src/questTracker.js'
import { returnObstacle } from '../src/returnVisit.js'
import { classReceipt, hillside, rollCall, shadowOf } from '../src/rollCall.js'
import { absent, columns, rows } from '../src/rollDrawing.js'
import { topOf } from '../src/summitPlan.js'
import { summitPlay } from '../src/summits.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const player = { start: (x, z) => ({ x, z }), surface: () => 36, velocity: () => ({ up: 0 }) }
const tin = topOf('school')
function setup(data = {}) {
  let stored = JSON.stringify({ neural: true, receipt: true, ...data })
  const load = () => pocket(undefined, () => ({
    getItem: () => stored, setItem: (_, value) => { stored = value },
  }), null)
  const bag = load()
  const s = { mode: 'walk', x: tin.x - 1.1, z: tin.z, yaw: -Math.PI / 2, season: 1, weather: 'clear',
    timeOfDay: 'morning', watch: { day: 3 }, arms: 1, flashlight: true, fov: 74 }
  const book = summitPlay({ s, player, bag }), roll = rollCall(s, bag)
  const board = (others = [], slot = 0) =>
    roll.board(book, player, others, slot, () => returnObstacle(s, player, s.health ?? 100, false, 'school'))
  return { s, bag, load, book, roll, board }
}

test('the school book alone is just a book, and a shared receipt never lends somebody a chip', () => {
  const { s, bag } = setup({ receipt: false })
  assert.ok(!classReceipt(s, bag))
  s.discoveries = clues.receipt
  assert.ok(classReceipt(s, bag))
  assert.ok(!classReceipt(s, { neural: false, receipt: true }))
  assert.ok(!classReceipt({ ...s, watch: null }, bag))
  play('explore')
  assert.ok(!classReceipt(s, bag))
})

test('light crosses exactly one place and one row with no wrap or off-page answers', () => {
  const matches = []
  for (let i = 0; i < columns * rows; ++i) {
    for (const side of [-1, 1]) {
      const shade = shadowOf(i, side)
      if (shade == null) {
        assert.ok(i % columns + side < 0 || i % columns + side >= columns || i >= (rows - 1) * columns)
        continue
      }
      assert.equal(shade % columns, i % columns + side)
      assert.equal(Math.floor(shade / columns), 1 + Math.floor(i / columns))
      if (shade === absent) matches.push([i, side])
    }
  }
  assert.deepEqual(matches, [[8, 1], [10, -1]])
  for (const i of [-1, .5, 24, null]) assert.equal(shadowOf(i, 1), undefined)
  assert.equal(shadowOf(9, 0), undefined)
})

test('a shadow, a signature and a separate choice. The notebook and a first ride survive reload', () => {
  const { s, bag, load, book, roll, board } = setup()
  assert.ok(classReceipt(s, bag))
  assert.ok(roll.move(absent))
  assert.ok(!roll.aligned && !roll.sign(book) && !board())
  assert.ok(roll.move(10))
  assert.ok(!roll.aligned && roll.switchLamp() && roll.aligned)
  assert.ok(!board() && !bag.signed.size)
  assert.ok(roll.sign(book) && !roll.sign(book))
  assert.equal(book.entries('school').length, 1)
  assert.ok(load().signed.has('school'))
  assert.ok(!load().knows('class-seat'))
  s.health = 80
  assert.ok(board()?.error)
  delete s.health
  s.hold = true
  assert.ok(board()?.error)
  delete s.hold
  s.paper = 'receipt'
  assert.ok(board(hillside)?.error)
  const { at } = board()
  assert.deepEqual(at, { ...hillside[0], flashlight: true, fov: 74, autoLens: undefined })
  assert.ok(!board() && !roll.switchLamp())
  bag.learn('class-seat')
  const again = rollCall(s, load())
  assert.ok(again.signed && again.aligned)
  assert.ok(load().receipt && !load().visited.has('quarry'))
  const notes = fieldNotes(s, load(), 'shift').filter(n => n.id === 'class-seat')
  assert.equal(notes.length, 1)
  assert.deepEqual(notes, savedDiscoveries(['class-seat'])[0].notes)
  assert.equal(observationSheet(notes[0].id), 'receipt')
})

test('a signature from the ordinary book works but walking away, turning around and changing days do not', () => {
  const { s, book, roll, board } = setup()
  assert.ok(book.sign('school'))
  assert.ok(!board())
  assert.ok(roll.move(8) && roll.signed)
  s.x -= 4
  assert.ok(!board() && !roll.move(1))
  s.x += 4
  s.yaw = 0
  assert.ok(!board())
  s.yaw = -Math.PI / 2
  s.watch.day++
  assert.ok(!board() && !roll.move(1) && !roll.switchLamp())
})

test('four arriving together keep separate reservations even if two places were taken', () => {
  const peers = [0, 1, 2, 3].map(slot => ({ slot, ...tin }))
  const taken = [{ slot: 6, ...hillside[1] }, { slot: 7, told: hillside[2] }]
  const stops = peers.map(({ slot }) => {
    const { book, roll, board } = setup()
    assert.ok(roll.move(8) && roll.sign(book))
    const { at } = board([...peers.filter(p => p.slot !== slot), ...taken], slot)
    return hillside.findIndex(p => p.x === at.x && p.z === at.z)
  })
  assert.deepEqual(stops, [0, 4, 5, 3])
})

test('two readers keep different places when only a friend already on the slope is visible', () => {
  const stops = [0, 1].map(slot => {
    const { book, roll, board } = setup()
    assert.ok(roll.move(8) && roll.sign(book))
    return board([{ slot: 2, ...hillside[0] }], slot).at
  })
  assert.ok(stops.every(Boolean))
  assert.ok(Math.hypot(stops[0].x - stops[1].x, stops[0].z - stops[1].z) >= 1)
})

test('the school seat accepts a pocketable tool after a visit to the phones, but no live wire', () => {
  const { s, roll, book, board } = setup()
  assert.ok(roll.move(8) && roll.aligned && roll.sign(book))
  s.food = 'nitka'
  s.cast = true
  assert.ok(board()?.error)
  delete s.cast
  s.food = 'home-tea'
  assert.ok(board()?.error)
  s.food = 'nitka'
  assert.ok(board()?.at)
})
