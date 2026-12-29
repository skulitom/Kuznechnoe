import assert from 'node:assert/strict'
import test, { afterEach } from 'node:test'
import { Scene, Vector3 } from 'three'
import { play } from '../src/gameMode.js'
import { garments } from '../src/garments.js'
import { sameOffer, tappedOffer } from '../src/offers.js'
import { pocket } from '../src/pocket.js'
import { noteValues, dailyNotes, roublePlay } from '../src/roublePlan.js'
import { roubleSpots } from '../src/roubleSpots.js'
import { roubleView } from '../src/roubleView.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
afterEach(() => play('explore'))

function wallet(initial = {}) {
  play('tuesday')
  const db = new Map()
  const row = JSON.stringify({ currency: 2, noteSeed: 136, ...initial })
  const storage = { getItem: k => db.get(k) ?? row, setItem: (k, v) => db.set(k, v) }
  return { load: () => pocket(undefined, () => storage, null), storage }
}

function walk(bag) {
  const { x, z } = roubleSpots[0]
  const s = { mode: 'walk', x, z: z + 1, watch: { day: 1 }, season: 1 }
  const player = { snowGround: () => 10, snowTop: () => s.season === 3 ? 10.46 : 10,
    surface: () => 10, footing: () => 10.1, wallAt: () => false }
  return { s, player, change: roublePlay(s, player, bag, () => 10) }
}

test('daily cash is scattered, stable on reload and worth less than one garment', () => {
  const locations = new Set()
  let previous = new Set()
  for (let day = 1; day < 100; day++) {
    const notes = dailyNotes(day, 136)
    assert.deepEqual(notes, dailyNotes(day, 136))
    assert.equal(new Set(notes.map(c => c.slot)).size, notes.length)
    const today = new Set(notes.map(c => c.x + ',' + c.z))
    assert.equal(today.size, notes.length)
    for (const spot of today) assert.ok(!previous.has(spot))
    previous = today
    for (const { x, z, slot, value } of notes) {
      locations.add(x + ',' + z)
      assert.equal(value, noteValues[slot])
    }
    const total = notes.reduce((sum, c) => sum + c.value, 0)
    assert.equal(total, 10_000)
    assert.ok(Object.values(garments).every(g => g.price > total))
  }
  assert.equal(locations.size, roubleSpots.length)
  assert.notDeepEqual(dailyNotes(1, 136), dailyNotes(1, 379))
})

test('five full days of finds cover the puffer, without requiring bin registration', () => {
  const { load } = wallet()
  for (let day = 1; day <= 5; day++) {
    const bag = load(), { change, s } = walk(bag)
    s.watch.day = day
    for (const note of change.spots()) assert.equal(change.collect(note), note.value)
    assert.equal(bag.roubles, 10_000 * day)
    assert.equal(bag.buyGarment('puffer'), day === 5)
  }
  assert.equal(load().roubles, 0)
  assert.ok(load().ownsGarment('puffer'))
})

test('pick up directly before bin registration, once per day and per personal save', () => {
  const { load } = wallet()
  const bag = load(), { change, s } = walk(bag)
  assert.equal(bag.recycle(1, true), 0)
  const first = change.target(() => 0)
  assert.equal(first.kind, 'banknote')
  assert.equal(first.what.value, 5000)
  const mark = { getBoundingClientRect: () => ({ left: 10, top: 20, width: 16, height: 16 }) }
  assert.equal(tappedOffer(first, mark, { clientX: 18, clientY: 28 }), first)
  assert.ok(sameOffer(first, change.target(() => 0)))
  assert.equal(change.collect(first.what), 5000)
  assert.equal(change.collect(first.what), 0)
  assert.equal(change.target(() => 0), undefined)
  const reloaded = load()
  assert.equal(reloaded.roubles, 5000)
  assert.equal(walk(reloaded).change.target(() => 0), undefined)
  s.watch.day++
  assert.equal(change.collect(first.what), 0)
  assert.ok(change.spots().every(c => !c.taken))
  const next = change.spots().find(c => c.slot === first.what.slot)
  assert.equal(change.collect(next), 5000)
  assert.equal(load().roubles, 10_000)
  play('tuesday', '123456abcdef')
  assert.equal(load().roubles, 0)
  assert.ok(walk(load()).change.target(() => 0))
  play('explore')
  assert.equal(load().takeNote(1, 0), 0)
})

test('a failed save leaves the note, wallet and previous pickups intact', () => {
  const { load, storage } = wallet()
  const bag = load(), { change } = walk(bag)
  const note = change.target(() => 0).what
  assert.equal(bag.takeNote(1, 0), 100)
  const before = bag.state(), write = storage.setItem
  storage.setItem = () => { throw Error('quota') }
  assert.equal(change.collect(note), 0)
  assert.equal(change.target(() => 0).what, note)
  assert.deepEqual(bag.state(), before)
  storage.setItem = write
  assert.equal(change.collect(note), 5000)
  assert.equal(load().takeNote(1, 0), 0)
  assert.equal(load().roubles, 5100)
})

test('invalid slots, days and unsafe wallet totals never produce a credit', () => {
  const bag = wallet().load()
  for (const invalid of [-1, .1, '1', null, false, 1000000, NaN]) {
    assert.equal(bag.takeNote(invalid, 0), 0)
    assert.equal(bag.takeNote(1, invalid), 0)
  }
  assert.equal(bag.takeNote(0, 1), 0)
  assert.equal(bag.takeNote(1, noteValues.length), 0)
  assert.equal(bag.roubles, 0)
  const full = wallet({ roubles: Number.MAX_SAFE_INTEGER }).load()
  assert.equal(full.takeNote(1, 0), 0)
  assert.equal(full.noteTaken(1, 0), false)
})

test('pickup respects reach, aim and walls, and the note rises with the snow', () => {
  const { s, player, change } = walk(wallet().load())
  const target = () => change.target(() => 0)
  assert.equal(change.target(() => .8), undefined)
  for (const key of ['seat', 'ride', 'swimming', 'jump', 'onShoulders']) {
    s[key] = true
    assert.equal(target(), undefined)
    delete s[key]
  }
  s.z += 2
  assert.equal(target(), undefined)
  s.z -= 2
  player.wallAt = () => true
  assert.equal(target(), undefined)
  player.wallAt = (x, y, z) => Math.abs(z - s.z + .5) <= .03
  assert.equal(target(), undefined, 'a thin barrier between walker and note')
  player.wallAt = () => false
  assert.ok(target().at.y > 10.1)
  s.season = 3
  assert.ok(target().at.y > 10.46)
})

test('a nearby note lifts into the wallet and stays gone, even with reduced motion', () => {
  for (const reduced of [false, true]) {
    const { change, s } = walk(wallet().load())
    const scene = new Scene(), draw = roubleView(scene, reduced), eye = new Vector3(s.x, 11.6, s.z)
    draw(change, eye, 0)
    assert.equal(scene.children.length, 1)
    const mesh = scene.children[0], y = mesh.position.y
    assert.ok(mesh.visible)
    change.collect(change.target(() => 0).what)
    draw(change, eye, 1)
    draw(change, eye, 1.15)
    if (reduced) assert.equal(mesh.visible, false)
    else assert.ok(mesh.position.y > y)
    draw(change, eye, 2)
    assert.equal(mesh.visible, false)
    s.watch.day++
    const next = change.spots().find(c => c.slot === 10)
    draw(change, eye.set(next.x, 11.6, next.z), 3)
    assert.ok(mesh.visible && mesh.scale.x === 1 && Math.abs(mesh.rotation.x) <= (reduced ? 0 : .15))
  }
})

test('a fresh solo save retains its random layout, and a crew shares the same layout', () => {
  const { load } = wallet({ noteSeed: undefined })
  const solo = load()
  const seed = solo.noteSeed()
  assert.equal(load().state().noteSeed, seed)
  assert.deepEqual(walk(load()).change.spots(), walk(solo).change.spots())
  play('tuesday', '1a2b3c4d5e6f')
  const friend = load().noteSeed()
  play('tuesday', '1a2b3c4d5e70')
  assert.notEqual(load().noteSeed(), friend)
  const other = wallet({ noteSeed: undefined })
  play('tuesday', '1a2b3c4d5e6f')
  assert.equal(other.load().noteSeed(), friend)
})

test('old wallets keep their buying power and spent slots through repeated saves', () => {
  const { load } = wallet({ currency: undefined, roubles: 200, coins: { day: 1, mask: 1 << 10 } })
  const bag = load()
  assert.equal(bag.roubles, 50_000)
  assert.ok(bag.save())
  const converted = load()
  assert.equal(converted.roubles, 50_000)
  assert.equal(converted.takeNote(1, 10), 0)
  assert.equal(converted.buyGarment('puffer'), true)
  assert.equal(load().roubles, 0)
})

test('Explore has no notes, even when leaving a walk with a visible note', () => {
  const bag = wallet().load(), { s, player, change } = walk(bag)
  const scene = new Scene(), draw = roubleView(scene), eye = new Vector3(s.x, 11.6, s.z)
  draw(change, eye, 0)
  const first = change.target(() => 0).what
  play('explore')
  assert.equal(roublePlay(s, player, bag, () => 10), undefined)
  assert.deepEqual(change.spots(), [])
  assert.equal(change.target(() => 0), undefined)
  assert.equal(change.collect(first), 0)
  draw(change, eye, 1)
  assert.ok(scene.children.every(mesh => !mesh.visible))
})
