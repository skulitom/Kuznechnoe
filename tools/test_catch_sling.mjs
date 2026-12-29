import assert from 'node:assert/strict'
import test from 'node:test'
import { heldItem, pocket } from '../src/pocket.js'
import { tossPlay } from '../src/toss.js'
import { passes, readThing, writeThing } from '../src/tossPlan.js'

// A friend at (x, -4) throws a drink past the player. At the closest
// point it is still in the air, x metres to the player's right.
function incoming(grade, { x = 1.5, state, change, player, ...options } = {}) {
  const saved = JSON.stringify({ crafts: { sling: grade } })
  const bag = pocket(undefined, () => ({ getItem: () => saved, setItem() {} }), null)
  const s = { mode: 'walk', x: 0, z: 0, jump: 0, yaw: 0, crouch: 0, season: 1, line: { stage: 'ready' }, ...state }
  const item = readThing(writeThing({ k: 'buratino', r: 2, x, y: 0, z: 1, a: 0, s: 5, by: 1,
    legs: [[0, 1.4, -5, 0, 2, 7, .8], [0, .3, .6, 0, 0, 0, .25]], ...change }))
  assert.ok(item)
  const drops = new Map([[7, item]]), taken = []
  const toss = tossPlay({ s, bag, drops: () => drops, player: { surface: () => 0, ...player },
    hold: () => assert.fail('catch changed the held item'), take: id => taken.push(id), ...options })
  function run() {
    for (let frame = 0; frame < 65; frame++) toss.step(.02)
    return taken
  }
  return { s, bag, run, toss, item }
}

test('the sling adds one metre to a free catch without bypassing the host pickup check', () => {
  for (const grade of [0, 1, 2]) {
    assert.deepEqual(incoming(grade, { x: .94 }).run(), [7])
    const far = incoming(grade, { x: 1.94 })
    assert.deepEqual(far.run(), grade ? [7] : [])
    assert.ok(passes(far.item, { x: 0, y: 0, z: 0 }))
    assert.equal(far.bag.portions('buratino'), 0, 'the host must confirm the catch')
    assert.deepEqual(incoming(grade, { x: 1.96 }).run(), [])
  }
})

test('only the player who receives a contested throw earns Good hands', () => {
  const first = incoming(0, { x: .4 }), other = incoming(1)
  for (const candidate of [first, other]) {
    assert.deepEqual(candidate.run(), [7])
    assert.equal(candidate.bag.earned.has('catch'), false)
  }
  first.toss.collect(first.item)
  assert.equal(first.bag.earned.has('catch'), true)
  assert.equal(other.bag.earned.has('catch'), false)

  const gift = incoming(0, { change: { to: 0 } })
  assert.deepEqual(gift.run(), [7])
  gift.toss.collect(gift.item)
  assert.equal(gift.bag.earned.has('catch'), false)
})

test('a busy connection can recover while the same throw is still within reach', () => {
  let attempts = 0
  const { item, bag, toss, run } = incoming(0, { x: .2, take: () => ++attempts === 2 })
  run()
  assert.equal(attempts, 2)
  assert.ok(item.asked > 0 && item.asked < item.time)
  assert.equal(bag.earned.has('catch'), false)
  toss.collect(item)
  assert.equal(bag.earned.has('catch'), true)
})

test('the shoulder strap frees the other hand without replacing a held snack or tool', () => {
  for (const state of [{ finds: 'berries', berries: 3 }, { food: 'alenka', foodLeft: 2 }, { lens: true }]) {
    for (const x of [.5, 1.6]) {
      assert.deepEqual(incoming(1, { state, x }).run(), [])
      const { s, bag, toss, item, run } = incoming(2, { state, x })
      const before = heldItem(s)
      assert.deepEqual(run(), [7])
      assert.ok(item.asked > 0 && item.asked < item.time)
      toss.collect(item)
      assert.equal(bag.portions('buratino'), 2)
      assert.equal(heldItem(s), before)
      for (const [key, value] of Object.entries(state)) assert.equal(s[key], value)
    }
  }
})

test('a second dandelion or bur goes in the bag with the first still in hand', () => {
  for (const [k, field] of [['clocks', 'fluff'], ['burs', 'burDry']]) {
    const state = { finds: k, [k]: 1, [field]: k === 'clocks' ? 1 : true }
    const { s, item, toss, run } = incoming(2, { state, change: { k, r: 0 } })
    assert.deepEqual(run(), [7])
    toss.collect(item)
    assert.equal(s[k], 2)
    assert.equal(s[field], state[field])
  }
})

test('bare hands and the sling both stop at a thin barrier', () => {
  for (const [grade, x] of [[0, .65], [1, 1.5]]) {
    const player = { wallAt: (u, y, z) => Math.abs(Math.hypot(u, y - 1.12, z) - .45) <= .03 }
    assert.deepEqual(incoming(grade, { x, player }).run(), [])
    assert.deepEqual(incoming(grade, { x }).run(), [7])
  }
})

test('the added reach stops at walls, indoor faces and piled objects', () => {
  const wall = x => x > .45 && x < .7
  for (const obstruction of [
    { player: { snowBlocked: wall } },
    { player: { wallAt: wall } },
    { rooms: { ready: true, touch: () => ({ distance: .4 }) } },
    { bases: () => [['crate', { x: .6, z: 0, y: 0, top: 2, u: 2, v: .08, a: 0, solid: true }]] },
  ]) {
    assert.deepEqual(incoming(1, obstruction).run(), [])
    assert.deepEqual(incoming(2, { ...obstruction, state: { finds: 'leaves', leaves: 2 } }).run(), [])
  }
  assert.deepEqual(incoming(1, { rooms: { ready: true, touch: () => null } }).run(), [7])
})

test('a busy player, a lit item, a full bag or a throw behind the player cannot use the sling', () => {
  for (const state of [
    { food: 'alenka', foodLeft: 2, mealAge: .1 }, { eating: .2 }, { stoking: .1 }, { laying: .2 },
    { wave: {} }, { binoculars: true }, { hold: {} }, { use: {} }, { busy: 'phone' }, { laserOn: true },
    { cast: [1, 2] }, { line: { stage: 'nibble' } }, { food: 'sanki' }, { food: 'udochka' },
    { offer: 'hand' }, { swimming: true }, { seat: {} }, { spraying: 1 }, { yaw: Math.PI },
    { sparkler: true, sparkTime: 4 }, { cracker: 'petards', crackerLit: 1 }, { crackerThrow: .1 },
  ]) assert.deepEqual(incoming(2, { state }).run(), [], JSON.stringify(state))
  const charged = incoming(2, { state: { finds: 'sticks', sticks: 2 } })
  charged.toss.press()
  assert.deepEqual(charged.run(), [])
  assert.deepEqual(incoming(2, { slingBusy: () => true }).run(), [])
  assert.deepEqual(incoming(2, { player: { climbing: true } }).run(), [])
  assert.deepEqual(incoming(2, { fits: () => false }).run(), [])
  assert.deepEqual(incoming(2, { change: { k: 'sparklers', r: 10 } }).run(), [])
  assert.deepEqual(incoming(2, { change: { b: 0 } }).run(), [])
  assert.deepEqual(incoming(2, { change: { by: 0 } }).run(), [])
})

test('a sling still needs an approaching throw, with the usual handoff priority and facing rules', () => {
  for (const grade of [0, 1, 2]) {
    assert.deepEqual(incoming(grade, { change: { to: 2 } }).run(), [])
    assert.deepEqual(incoming(grade, { change: { to: 0 }, state: { yaw: Math.PI, lens: true }, slingBusy: () => true }).run(), [7])
    assert.deepEqual(incoming(grade, { change: { to: 0 }, fits: () => false }).run(), [])
    // Face the thrower, but the item is heading the other way.
    assert.deepEqual(incoming(grade, { change: { legs: [[0, 1.4, -1.6, 0, 0, -2, .4]] } }).run(), [])
    assert.deepEqual(incoming(grade, { change: { legs: [[0, 1.4, -1.6, 0, 0, 0, .4]] } }).run(), [])
  }
})
