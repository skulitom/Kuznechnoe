import assert from 'node:assert/strict'
import test, { afterEach } from 'node:test'
import { Scene, Vector3 } from 'three'
import { play } from '../src/gameMode.js'
import { garments } from '../src/garments.js'
import { sameOffer, tappedOffer } from '../src/offers.js'
import { pocket } from '../src/pocket.js'
import { coinValues, dailyCoins, roublePlay } from '../src/roublePlan.js'
import { roubleSpots } from '../src/roubleSpots.js'
import { roubleView } from '../src/roubleView.js'

afterEach(() => play('explore'))

function wallet(initial = {}) {
  play('tuesday')
  const db = new Map()
  const storage = { getItem: k => db.get(k) ?? JSON.stringify(initial), setItem: (k, v) => db.set(k, v) }
  return { load: () => pocket(undefined, () => storage, null), storage }
}

function walk(bag) {
  const { x, z } = roubleSpots[0]
  const s = { mode: 'walk', x, z: z + 1, watch: { day: 1 }, season: 1 }
  const player = { snowGround: () => 10, snowTop: () => s.season === 3 ? 10.46 : 10,
    surface: () => 10, footing: () => 10.1, wallAt: () => false }
  return { s, player, change: roublePlay(s, player, bag, () => 10) }
}

test('daily change is scattered, stable on reload and worth less than one garment', () => {
  const locations = new Set()
  for (let day = 1; day < 100; day++) {
    const coins = dailyCoins(day)
    assert.deepEqual(coins, dailyCoins(day))
    assert.equal(new Set(coins.map(c => c.slot)).size, coins.length)
    assert.equal(new Set(coins.map(c => c.x + ',' + c.z)).size, coins.length)
    for (const { x, z, slot, value } of coins) {
      locations.add(x + ',' + z)
      assert.equal(value, coinValues[slot])
    }
    const total = coins.reduce((sum, c) => sum + c.value, 0)
    assert.equal(total, 40)
    assert.ok(Object.values(garments).every(g => g.price > total))
  }
  assert.equal(locations.size, roubleSpots.length)
  assert.notDeepEqual(dailyCoins(1), dailyCoins(2))
})

test('pick up directly before bin registration, once per day and per personal save', () => {
  const { load } = wallet()
  const bag = load(), { change, s } = walk(bag)
  assert.equal(bag.recycle(1, true), 0)
  const first = change.target(() => 0)
  assert.equal(first.what.value, 5)
  const mark = { getBoundingClientRect: () => ({ left: 10, top: 20, width: 16, height: 16 }) }
  assert.equal(tappedOffer(first, mark, { clientX: 18, clientY: 28 }), first)
  assert.ok(sameOffer(first, change.target(() => 0)))
  assert.equal(change.collect(first.what), 5)
  assert.equal(change.collect(first.what), 0)
  assert.equal(change.target(() => 0), undefined)
  const reloaded = load()
  assert.equal(reloaded.roubles, 5)
  assert.equal(walk(reloaded).change.target(() => 0), undefined)
  s.watch.day++
  assert.equal(change.collect(first.what), 0)
  assert.ok(change.spots().every(c => !c.taken))
  const next = change.spots().find(c => c.slot === first.what.slot)
  assert.equal(change.collect(next), 5)
  assert.equal(load().roubles, 10)
  play('tuesday', '123456abcdef')
  assert.equal(load().roubles, 0)
  assert.ok(walk(load()).change.target(() => 0))
  play('explore')
  assert.equal(load().takeCoin(1, 0), 0)
})

test('a failed save leaves the coin, wallet and previous pickups intact', () => {
  const { load, storage } = wallet()
  const bag = load(), { change } = walk(bag)
  const coin = change.target(() => 0).what
  assert.equal(bag.takeCoin(1, 0), 1)
  const before = bag.state(), write = storage.setItem
  storage.setItem = () => { throw Error('quota') }
  assert.equal(change.collect(coin), 0)
  assert.equal(change.target(() => 0).what, coin)
  assert.deepEqual(bag.state(), before)
  storage.setItem = write
  assert.equal(change.collect(coin), 5)
  assert.equal(load().takeCoin(1, 0), 0)
  assert.equal(load().roubles, 6)
})

test('invalid slots, days and unsafe wallet totals never produce a credit', () => {
  const bag = wallet().load()
  for (const invalid of [-1, .1, '1', null, false, 1000000, NaN]) {
    assert.equal(bag.takeCoin(invalid, 0), 0)
    assert.equal(bag.takeCoin(1, invalid), 0)
  }
  assert.equal(bag.takeCoin(0, 1), 0)
  assert.equal(bag.takeCoin(1, coinValues.length), 0)
  assert.equal(bag.roubles, 0)
  const full = wallet({ roubles: Number.MAX_SAFE_INTEGER }).load()
  assert.equal(full.takeCoin(1, 0), 0)
  assert.equal(full.coinTaken(1, 0), false)
})

test('pickup respects reach, aim and walls, and the coin rises with the snow', () => {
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
  player.wallAt = () => false
  assert.ok(target().at.y > 10.1)
  s.season = 3
  assert.ok(target().at.y > 10.46)
})

test('a nearby coin glints, lifts into the wallet and stays gone, even with reduced motion', () => {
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
    const next = change.spots().find(c => c.slot === 8)
    draw(change, eye.set(next.x, 11.6, next.z), 3)
    assert.ok(mesh.visible && mesh.scale.x === 1 && mesh.rotation.x === 0)
  }
})
