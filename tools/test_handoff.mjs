import assert from 'node:assert/strict'
import { food, foodCount, roomFor } from '../src/foodPlan.js'
import { needsTea, refillTea } from '../src/flask.js'
import { foodPlay } from '../src/foodPlay.js'
import { rodId } from '../src/fishPlan.js'
import { fits } from '../src/lostPlan.js'
import { play } from '../src/gameMode.js'
import { handoffPlay, readGift, withinHands } from '../src/handoff.js'
import { palPlay } from '../src/pals.js'
import { pocket } from '../src/pocket.js'
import { canIds } from '../src/sprayPlan.js'
import { tossPlay } from '../src/toss.js'
import { position, walkParty } from '../src/walkParty.js'
import { walkPeer } from '../src/walkPeer.js'
import { internet, until } from './coopNetwork.mjs'
import { ownTime } from './ownTime.mjs'

const { test } = ownTime()

function walker(i, saved) {
  const s = { mode: 'walk', season: 3, x: 20 + i, z: 0, yaw: 0, pitch: 0, jump: 0, crouch: 0,
    immersion: 0, fling: Infinity, mealAge: Infinity, eating: Infinity, blowing: Infinity, burs: 0 }
  const player = { climbing: false, onRoof: false, surface: () => 10, snowBlocked: () => false }
  let record = JSON.stringify({ currency: 2, roubles: 1250, ...saved })
  const store = { getItem: () => record, setItem(k, v) { record = v } }
  const load = () => pocket(undefined, () => store, null)
  const bag = load()
  const p = { s, player, bag, load, store, seen: new Map(), visits: new Map(), gestures: [], notices: [], changes: [] }
  const tosses = tossPlay({ s, player, bag, hold(k) { s.food = k }, drops: () => new Map(),
    send: () => assert.fail('no ground drop'), fits: () => !p.full })
  const friends = {
    get slot() { return p.party?.slot ?? i }, active: true,
    get awake() { return [...p.seen.values()] },
    visit: slot => p.visits.get(slot), nameOf: n => 'Player ' + n,
    handoff: (...args) => p.party.handoff(...args),
    playHandoff: (...args) => p.gestures.push(args),
    showHandoff: (...args) => p.party.showHandoff(...args),
  }
  p.pose = () => position(s, player)
  p.hear = (pose, first, slot) => {
    p.seen.set(slot, { ...pose, slot })
    if (!p.visits.has(slot)) p.visits.set(slot, {})
  }
  player.blockedAt = () => !!p.obstacle
  player.stepTo = to => Object.assign(s, to)
  p.pals = palPlay({ s, player, bag, friends: () => friends.awake, tosses: () => tosses,
    give: (...args) => p.exchange.give(...args), pour: (...args) => p.exchange.pour(...args),
    canPour: pocket => p.exchange.canPour(pocket) })
  p.exchange = handoffPlay({ s, player, bag, friends, tosses, pickedUp: tosses.collect,
    approach: p.pals.approach, poured: () => { p.poured = (p.poured ?? 0) + 1 },
    changed: item => p.changes.push(item), notify: result => p.notices.push(result),
    blocked: () => !!p.busy, now: () => p.now ?? performance.now() })
  return p
}

function pair(saved) {
  play('tuesday')
  const a = walker(0, saved), b = walker(1), messages = []
  for (const [p, other, slot] of [[a, b, 0], [b, a, 1]]) {
    p.hear(other.pose(), true, 1 - slot)
    p.party = { slot, showHandoff() {}, handoff(to, text) {
      assert.equal(to, 1 - slot)
      if (p.offline) return false
      messages.push([other, text, slot])
      return true
    } }
  }
  function deliver() {
    const [who, text, from] = messages.shift()
    who.exchange.receive(text, from)
    return text
  }
  function finish() {
    for (let i = 0; i < 10 && messages.length; i++) deliver()
    assert.equal(messages.length, 0)
  }
  return { a, b, deliver, finish, messages }
}

test('only a nearby visible friend in the same visit can receive an offer', () => {
  const { a, b, messages } = pair(), { exchange, s, player } = a
  const [friend] = exchange.nearby()
  assert.equal(friend.distance, 1)
  a.visits.set(1, {})
  assert.equal(exchange.give(1, 'roubles', 50, friend.visit), false)
  const p = a.seen.get(1)
  for (const invalid of [{ x: 23.1 }, { y: 11.2 }, { hid: true }, { busy: 'map' }, { busy: 'away' },
    { told: { ...p, x: 25 } }, { swimming: true }, { ride: 0 }]) {
    assert.equal(withinHands(s, player, { ...p, ...invalid }), false)
  }
  player.snowBlocked = x => x > s.x + .4 && x < b.s.x - .3
  assert.equal(exchange.give(1, 'roubles', 50), false)
  assert.equal(messages.length, 0)
  assert.equal(a.bag.roubles, 1250)
})

test('no invented item, hot sparkler, unusable portion, fractional money or Explore cash', () => {
  play('tuesday')
  for (const item of [null, {}, { k: 'snowball', n: 2 }, { k: 'sparklers', r: 3 }, { k: 'alenka', r: 0 },
    { k: 'cap', to: 2 }, { k: 'lens', r: 1 }, { k: 'money' }, { k: 'roubles', amount: 20, n: 1 },
    ...[0, -1, 1.5, '50', 2 ** 53, null].map(amount => ({ k: 'roubles', amount }))]) {
    assert.equal(readGift(JSON.stringify(item)), undefined, JSON.stringify(item))
  }
  assert.deepEqual(readGift('{"k":"sparklers","r":0}'), { k: 'sparklers', r: 0 })
  const { a } = pair()
  assert.equal(a.exchange.give(1, 'roubles', 1251), false)
  assert.equal(a.exchange.give(1, 'missing'), false)
  play('explore')
  assert.equal(a.exchange.available('roubles'), false)
  assert.equal(a.exchange.give(1, 'roubles', 50), false)
  assert.equal(readGift('{"k":"roubles","amount":10}'), undefined)
})

test('the Give prompt only steps in on acceptance and never steps over an obstacle', () => {
  for (const obstacle of [true, false]) {
    const { a, b, deliver, finish } = pair()
    Object.assign(b.s, { x: a.s.x, z: -2.7 })
    a.hear(b.pose(), false, 1)
    a.obstacle = obstacle
    a.bag.buyFood('alenka', 4)
    Object.assign(a.s, { food: 'alenka', foodLeft: 4, pitch: .1 })
    assert.equal(a.pals.use(), 'give')
    deliver()
    assert.equal(a.s.z, 0)
    assert.equal(a.bag.portions('alenka'), 4)
    finish()
    assert.equal(a.s.z, obstacle ? 0 : -1.35)
    assert.equal(a.bag.portions('alenka'), 0)
    assert.equal(b.bag.portions('alenka'), 4)
  }
})

function teaPair() {
  const pairOfWalkers = pair()
  const { a, b } = pairOfWalkers
  a.bag.buyFood('thermos', 4)
  Object.assign(a.s, { food: 'thermos', foodLeft: 4, yaw: -Math.PI / 2, pitch: .1 })
  a.hear(b.pose(), false, 1)
  return pairOfWalkers
}

test('a pocket thermos can pour one cup without replacing a gift or paying for a refused one', () => {
  for (const refused of [false, true]) {
    const { a, b, finish } = teaPair()
    a.bag.buyFood('alenka', 3)
    Object.assign(a.s, { food: 'alenka', foodLeft: 3 })
    b.full = refused
    const list = a.pals.options(() => true)
    assert.deepEqual(list.map(o => o.act), ['give', 'pour'])
    assert.equal(a.pals.use(list[1]), 'pour')
    finish()
    assert.equal(a.load().portions('thermos'), refused ? 4 : 3)
    assert.equal(b.load().portions('flask-tea'), refused ? 0 : food('flask-tea').portions)
    assert.equal(a.s.food, 'alenka')
    assert.equal(a.s.foodLeft, 3)
    assert.equal(a.bag.portions('alenka'), 3)
    a.bag.lent.add('thermos')
    assert.deepEqual(a.pals.options(() => true).map(o => o.act), ['give'])
  }
})

test('pouring tea serves a full cup, keeps the flask in hand, and never tosses it', () => {
  const { a, b, finish } = teaPair()
  for (let n = 1; n <= 3; n++) {
    assert.equal(a.pals.use(), 'pour')
    finish()
    assert.equal(a.load().portions('thermos'), 4 - n)
    assert.equal(a.s.foodLeft, 4 - n)
    assert.equal(a.s.food, 'thermos')
    assert.equal(a.poured, n)
    assert.equal(b.load().portions('flask-tea'), n * 3)
    assert.deepEqual(a.gestures.at(-1), [0, 1, { k: 'flask-tea', r: 3 }])
  }
  assert.equal(a.pals.target().act, 'give')
  assert.equal(a.exchange.pour(1), false)
  assert.equal(a.load().portions('thermos'), 1)
  // Giving a packed cup is still distinct from pouring a new one.
  a.bag.buyFood('flask-tea', 2)
  assert.ok(a.exchange.give(1, 'flask-tea'))
  finish()
  assert.equal(b.load().portions('flask-tea'), 11)
  assert.equal(a.load().portions('flask-tea'), 0)
  assert.equal(a.poured, 3)
})

test('a refusal, a changed hand or a failed save costs no tea', () => {
  for (const why of ['full', 'late', 'changed', 'save', 'refilled']) {
    const { a, b, deliver, finish } = teaPair()
    b.full = why === 'full'
    assert.equal(a.pals.use(), 'pour')
    deliver()
    if (why === 'changed') a.s.food = null
    if (why === 'save') a.store.setItem = () => { throw Error('full') }
    deliver()
    b.full = true
    if (why === 'refilled') {
      assert.ok(a.bag.refillThermos())
      a.s.foodLeft = 7
    }
    finish()
    const left = why === 'refilled' ? 7 : 4
    assert.equal(a.load().portions('thermos'), left, why)
    assert.equal(a.s.foodLeft, left, why)
    assert.equal(a.load().portions('flask-tea'), why === 'refilled' ? 3 : 0)
    assert.equal(b.bag.portions('flask-tea'), 0)
    assert.equal(a.poured, undefined)
  }
})

test('a poured cup can come back to a full bag without making an extra pocket', () => {
  for (const limit of ['pockets', 'food']) for (const result of ['accepted', 'refused', 'save', 'timeout']) {
    const { a, b, deliver, finish } = teaPair()
    if (limit === 'pockets') a.full = true
    else a.bag.buyFood('alenka', (roomFor - 1) * food('alenka').portions)
    assert.ok(a.exchange.pour(1), 'no spare pocket needed to serve a friend')
    deliver()
    deliver()
    assert.equal(a.s.foodLeft, 3)
    assert.ok(!needsTea(a.s, a.bag) && !refillTea(a.s, a.bag))
    assert.equal(a.changes.at(-1)?.k, 'flask-tea', 'refresh an already open menu')
    assert.ok(!a.exchange.available('thermos'), 'the flask has room for the return')
    assert.ok(foodCount(a.bag) <= roomFor)
    const write = a.store.setItem
    if (result === 'save') a.store.setItem = () => { throw Error('no space') }
    if (result === 'timeout') {
      a.now = 91000
      a.exchange.step()
    } else {
      b.full = result !== 'accepted'
      finish()
    }
    a.store.setItem = write
    const left = result === 'refused' || result === 'save' ? 4 : 3
    assert.equal(a.s.foodLeft, left, result)
    assert.equal(a.bag.portions('thermos'), left)
    assert.equal(a.bag.portions('flask-tea'), 0)
    assert.equal(a.bag.incoming.size, 0)
    assert.ok(a.bag.save())
    assert.equal(a.load().portions('thermos'), left)
    assert.ok(a.exchange.available('thermos') && refillTea(a.s, a.bag))
  }
})

test('a refill while serving a friend leaves room for a refused loose cup', () => {
  const { a, b, deliver, finish } = teaPair()
  a.bag.buyFood('alenka', (roomFor - 2) * food('alenka').portions)
  assert.ok(a.exchange.pour(1))
  deliver()
  deliver()
  assert.ok(refillTea(a.s, a.bag))
  assert.equal(foodCount(a.bag), roomFor, 'the last place is held for the cup')
  b.full = true
  finish()
  assert.equal(a.bag.incoming.size, 0)
  assert.equal(a.load().portions('flask-tea'), 3)
  assert.equal(a.load().portions('thermos'), 7)
  assert.equal(foodCount(a.load()), roomFor)
})

test('a whole packed item leaves other held things alone, including a worn hat', () => {
  const { a, b, finish } = pair()
  a.bag.takeHat('cap', false)
  const wore = a.bag.hat
  a.bag.buyFood('buratino', 3)
  Object.assign(a.s, { food: 'buratino', foodLeft: 3 })
  assert.ok(a.exchange.give(1, 'cap'))
  finish()
  assert.equal(a.bag.hats('cap'), 0)
  assert.equal(b.bag.hats('cap'), 1)
  assert.equal(a.bag.hat, wore)
  assert.equal(a.s.food, 'buratino')
  assert.ok(a.exchange.give(1, 'buratino'))
  finish()
  assert.equal(a.s.food, null)
  assert.equal(a.load().portions('buratino'), 0)
  assert.equal(b.load().portions('buratino'), 3)
  assert.deepEqual(b.gestures.at(-1), [0, 1, { k: 'buratino', r: 3 }])
})

test('a partly full bottle handed over during a sip joins the open drink in hand', () => {
  const { a, b, finish } = pair()
  const { s, player, bag } = b
  const meals = foodPlay({ s, player, bag, inside: () => false, hold(id) { s.food = id; meals.held() } })
  a.bag.buyFood('buratino', 2)
  bag.buyFood('buratino', 1)
  s.food = 'buratino'
  meals.held()
  assert.ok(meals.use())
  meals.step(.25)
  assert.ok(a.exchange.give(1, 'buratino'))
  finish()
  assert.equal(s.mealAge, .25)
  assert.equal(s.foodLeft, 3)
  meals.step(2)
  assert.equal(b.load().portions('rest-buratino'), 0)
  assert.equal(s.foodLeft, 2)
  assert.ok(b.exchange.give(0, 'buratino'))
  finish()
  assert.equal(a.load().portions('buratino'), 2)
  assert.equal(b.load().portions('buratino'), 0)
})

test('no payment before acceptance, even on simultaneous offers and a duplicate prompt', () => {
  const { a, b, finish } = pair()
  assert.ok(a.exchange.give(1, 'roubles', 100))
  assert.equal(a.exchange.give(1, 'roubles', 100), false)
  assert.ok(b.exchange.give(0, 'roubles', 250))
  finish()
  for (const p of [a, b]) {
    assert.equal(p.bag.roubles, 1250)
    assert.equal(p.notices.at(-1), 'busy')
    assert.equal(p.gestures.length, 0)
  }
})

test('a full bag, a last-second change of mind, or a changed portion keeps the gift with its owner', () => {
  const { a, b, deliver, finish } = pair()
  a.bag.buyFood('alenka', 4)
  b.full = true
  assert.ok(a.exchange.give(1, 'alenka'))
  finish()
  assert.equal(a.notices.at(-1), 'bag')
  assert.equal(a.bag.portions('alenka'), 4)
  b.full = false
  assert.ok(a.exchange.give(1, 'alenka'))
  deliver()
  deliver()
  assert.equal(a.bag.portions('alenka'), 0)
  b.full = true
  finish()
  assert.equal(a.load().portions('alenka'), 4)
  b.full = false
  assert.ok(a.exchange.give(1, 'alenka'))
  deliver()
  a.bag.eatFood('alenka')
  finish()
  assert.equal(a.load().portions('alenka'), 3)
  assert.equal(b.bag.portions('alenka'), 0)
  assert.deepEqual(b.gestures, [])
})

test('a duplicate offer cannot turn a refusal in flight into a second payment or item', () => {
  for (const cash of [true, false]) {
    const { a, b, deliver, messages, finish } = pair()
    if (!cash) a.bag.buyFood('alenka')
    const offer = () => cash ? a.exchange.give(1, 'roubles', 100) : a.exchange.give(1, 'alenka')
    assert.ok(offer())
    if (cash) b.s.x += 5
    else b.full = true
    const ask = deliver(), refusal = messages.shift()
    assert.match(refusal[1], /^no /)
    if (cash) b.s.x -= 5
    else b.full = false
    // The same request arrives on a faster route before the original
    // refusal reaches the sender. The visitor now has room and is near.
    b.exchange.receive(ask, 0)
    if (messages.length) deliver()
    messages.push(refusal)
    finish()
    assert.deepEqual([a.load().roubles, b.load().roubles], [1250, 1250])
    assert.deepEqual([a.load().portions('alenka'), b.load().portions('alenka')], [cash ? 0 : 4, 0])
    assert.ok(offer(), 'a deliberate new offer can still be accepted')
    finish()
    assert.deepEqual([a.load().roubles, b.load().roubles], cash ? [1150, 1350] : [1250, 1250])
    assert.deepEqual([a.load().portions('alenka'), b.load().portions('alenka')], [0, cash ? 0 : 4])
  }
})

test('a cancelled offer cannot reserve the next handoff, even if it arrives after its cancellation', () => {
  for (const when of ['bite', 'late confirmation', 'late offer']) {
    const { a, b, deliver, finish, messages } = pair()
    a.bag.buyFood('alenka')
    assert.ok(a.exchange.give(1, 'alenka'))
    const ask = when === 'late offer' ? messages.shift()[1] : deliver()
    if (when === 'bite') a.bag.eatFood('alenka')
    else {
      a.now = performance.now() + 9000
      a.exchange.step()
    }
    finish()
    b.exchange.receive(ask, 0)
    finish()
    assert.equal(b.bag.portions('alenka'), 0)
    assert.ok(a.exchange.give(1, 'roubles', 100))
    finish()
    assert.deepEqual([a.load().roubles, b.load().roubles], [1150, 1350], when)
  }
})

test('payment rolls back on explicit rejection after walking away, losing the connection before send or failing to save', () => {
  for (const why of ['far', 'offline', 'wallet', 'expired']) {
    const { a, b, deliver, finish } = pair()
    assert.ok(a.exchange.give(1, 'roubles', 1250))
    deliver()
    if (why === 'offline') a.offline = true
    deliver()
    if (why === 'far') b.s.x += 5
    if (why === 'wallet') b.store.setItem = () => { throw Error('full') }
    if (why === 'expired') { b.now = performance.now() + 9000; b.exchange.step() }
    finish()
    assert.equal(a.load().roubles, 1250, why)
    assert.equal(b.load().roubles, 1250, why)
    assert.deepEqual(a.gestures, [])
  }
})

test('a shelf cannot charge for a replacement while a refused gift can still come back', () => {
  for (const [id, packs] of [[rodId, 1], ['alenka', roomFor]]) {
    const { a, b, deliver, finish } = pair()
    const { s, player, bag } = a, { portions, price } = food(id)
    const shop = foodPlay({ s, player, bag, hold() {}, fits: k => fits(s, bag, k) })
    bag.buyFood(id, packs * portions)
    assert.ok(a.exchange.give(1, id))
    deliver()
    deliver()
    assert.equal(bag.portions(id), (packs - 1) * portions)
    assert.equal(shop.buy({ ware: { id, price } }), 'full')
    b.s.x += 5
    finish()
    assert.equal(bag.incoming.size, 0)
    assert.equal(bag.portions(id), packs * portions)
    assert.equal(a.load().portions(id), bag.portions(id))
    assert.equal(a.load().roubles, 1250)
  }
})

test('a pending gift holds only its remaining portions until the receipt or final timeout', () => {
  for (const result of ['done', 'unknown', 'offline']) {
    const { a, b, deliver, finish } = pair()
    a.now = b.now = 0
    a.bag.buyFood('alenka', 3)
    assert.ok(a.exchange.give(1, 'alenka'))
    deliver()
    if (result === 'offline') a.offline = true
    deliver()
    if (result !== 'offline') {
      a.now = 9000
      a.exchange.step()
      assert.equal(a.bag.incoming.get('alenka'), 3)
      if (result === 'done') finish()
      else {
        a.now = 91000
        a.exchange.step()
      }
    }
    assert.equal(a.bag.incoming.size, 0)
    assert.equal(a.bag.portions('alenka'), result === 'offline' ? 3 : 0)
    assert.equal(b.bag.portions('alenka'), result === 'done' ? 3 : 0)
  }
})

function wake({ exchange, bag, s }) {
  exchange.dawn()
  bag.nextDay(s)
}

test('yesterday’s handoff cannot deliver, return or take this morning’s chocolate', () => {
  for (const beforeDawn of [0, 1, 2, 3]) for (const refuse of [false, true]) {
    const { a, b, deliver, finish } = pair()
    a.bag.buyFood('alenka', 3)
    assert.ok(a.exchange.give(1, 'alenka'))
    for (let i = 0; i < beforeDawn; i++) {
      if (i === 2) b.busy = refuse
      deliver()
    }
    b.busy = false
    wake(a)
    wake(b)
    assert.equal(a.bag.incoming.size, 0)
    a.bag.buyFood('alenka', 3)
    finish()
    assert.equal(a.load().portions('alenka'), 3)
    assert.equal(b.load().portions('alenka'), 0)
    assert.equal(a.gestures.length, 0)
    assert.ok(a.exchange.give(1, 'alenka'))
    finish()
    assert.equal(b.load().portions('alenka'), 3)
  }
})

test('a late refusal cannot pour yesterday’s tea into a new thermos', () => {
  const { a, b, deliver, finish } = teaPair()
  assert.ok(a.exchange.pour(1))
  deliver()
  deliver()
  wake(b)
  wake(a)
  a.bag.buyFood('thermos', 1)
  finish()
  assert.equal(a.load().portions('thermos'), 1)
  for (const p of [a, b]) assert.equal(p.load().portions('flask-tea'), 0)
})

test('a paid hat or money transfer still settles once across dawn, without replaying the gesture', () => {
  for (const id of ['cap', 'roubles']) for (const collected of [false, true]) {
    const { a, b, deliver, finish, messages } = pair()
    if (id === 'cap') a.bag.takeHat(id, false)
    assert.ok(a.exchange.give(1, id, 250))
    deliver()
    deliver()
    const delivery = messages[0]
    if (collected) deliver()
    wake(a)
    wake(b)
    messages.push(delivery)
    finish()
    assert.equal(a.bag.incoming.size, 0)
    assert.equal(a.gestures.length, 0)
    const [from, to] = [a.load(), b.load()]
    if (id === 'cap') assert.deepEqual([from.hats(id), to.hats(id)], collected ? [0, 1] : [1, 0])
    else assert.deepEqual([from.roubles, to.roubles], collected ? [1000, 1500] : [1250, 1250])
  }
})

test('matching jackets use the selected pocket through a handoff, a refusal and a reload', () => {
  for (const id of ['starterJacket', 'jacketBlue']) for (const refused of [false, true]) {
    const { a, b, deliver, finish } = pair({ outfit: { top: 'baseTop' }, clothes: { jacketBlue: 1 } })
    a.bag.moveCells(['starterJacket', 4], ['jacketBlue', 7])
    Object.assign(a.s, { apparel: id, yaw: -Math.PI / 2 })
    assert.ok(a.exchange.give(1, a.pals.target().k))
    assert.match(deliver(), / \{"k":"jacketBlue"\}$/)
    deliver()
    const other = id === 'starterJacket' ? 'jacketBlue' : 'starterJacket'
    assert.equal(a.bag.packed(id), 0)
    assert.equal(a.bag.packed(other), 1)
    assert.equal(a.bag.incoming.get(id), 1)
    b.busy = refused
    finish()
    const loaded = a.load()
    assert.equal(loaded.packed(id), Number(refused))
    assert.equal(loaded.packed(other), 1)
    if (refused) assert.deepEqual([loaded.slotFor('starterJacket'), loaded.slotFor('jacketBlue')], ['5', '8'])
    assert.equal(a.bag.incoming.size, 0)
  }
})

test('starter clothes change hands once, also across dawn, and a refused piece goes back to its pocket', () => {
  const pieces = ['starterJacket', 'starterTrousers', 'starterGloves', 'starterBoots']
  const owned = (bag, id) => bag.packed(id) + Number(bag.wears(id))
  for (const id of pieces) for (const end of ['given', 'dawn', 'refused']) {
    const { a, b, deliver, finish } = pair()
    assert.equal(a.exchange.give(1, id), false, 'not off the body')
    assert.ok(a.bag.dropWear(id, false) && a.bag.takeWear(id, false))
    a.bag.moveCells([id, 7])
    Object.assign(a.s, { apparel: id, yaw: -Math.PI / 2 })
    // Held out to a friend like any other thing in the hand.
    assert.equal(a.pals.target()?.act, 'give', id)
    assert.ok(a.exchange.give(1, a.pals.target().k))
    deliver()
    deliver()
    assert.equal(owned(a.load(), id), 0)
    if (end === 'dawn') {
      wake(a)
      wake(b)
    }
    b.busy = end === 'refused'
    finish()
    const back = end !== 'given'
    assert.deepEqual([a, b].map(p => owned(p.load(), id)), back ? [1, 1] : [0, 2], id + ' ' + end)
    assert.equal(a.load().wears(id), false)
    if (back) assert.equal(a.load().slotFor(id), '8')
    assert.equal(a.bag.incoming.size, 0)
    if (end === 'given') assert.equal(b.gestures.at(-1)[2].k, id === 'starterJacket' ? 'jacketBlue' : id)
  }
})

test('a failed save on either side cannot copy or erase a gift across reloads', () => {
  for (const [id, add, amount] of [
    ['alenka', bag => bag.buyFood('alenka', 3), bag => bag.portions('alenka')],
    ['fire-sausage', bag => bag.buyFood('fire-sausage', 2), bag => bag.portions('fire-sausage')],
    ['cap', bag => bag.takeHat('cap', false), bag => bag.hats('cap')],
    ['trainers', bag => bag.takeWear('trainers', false), bag => bag.packed('trainers')],
    ['lens', () => {}, bag => bag.lenses],
    ['rockets', bag => bag.takeRockets(1), bag => bag.rockets],
    ['sparklers', bag => bag.takeSparklers(1), bag => bag.sparklers],
    ['petards', bag => bag.takeCrackers('petards', 1), bag => bag.crackers('petards')],
    [canIds[0], bag => bag.cans.add(canIds[0]), bag => Number(bag.cans.has(canIds[0]))],
  ]) for (const side of ['sender', 'receiver']) {
    const { a, b, deliver, finish } = pair()
    add(a.bag)
    if (id === 'cap') {
      a.bag.moveCells(['cap', 7])
      b.bag.wearHat(null)
      b.full = true // Their only room for a gift is on their head.
    }
    if (id === 'fire-sausage') {
      a.bag.keepToast(id, .42)
      a.s.toasts = { [id]: .42 }
      b.s.toasts = {}
    }
    const quantities = () => [a.bag, b.bag, a.load(), b.load()].map(amount)
    const before = quantities()
    if (id === 'alenka') Object.assign(a.s, { food: id, foodLeft: 3 })
    assert.ok(a.exchange.give(1, id), id)
    deliver()
    const failed = side === 'sender' ? a : b
    const write = failed.store.setItem
    failed.store.setItem = () => { throw Error('full') }
    finish()
    assert.deepEqual(quantities(), before, id + ' ' + side)
    assert.deepEqual([a.gestures, b.gestures], [[], []])
    assert.equal(a.notices.at(-1), 'wallet')
    if (side === 'sender' && id === 'alenka') assert.equal(a.s.food, id)
    if (id === 'fire-sausage') assert.equal(b.s.toasts[id], undefined)
    if (id === 'cap') {
      if (side === 'sender') assert.equal(a.bag.slotFor(id), '8')
      assert.equal(b.bag.hat, null)
      b.full = false
    }
    failed.store.setItem = write
    assert.ok(a.exchange.give(1, id))
    finish()
    assert.deepEqual(quantities(), [0, before[0] + before[1], 0, before[0] + before[1]], id)
    if (id === 'fire-sausage') assert.equal(b.load().toast(id), .42)
  }
})

test('leaving retries a refused item when space for its return opens up again', () => {
  const { a, b, deliver, finish } = pair()
  a.bag.buyFood('alenka', 3)
  assert.ok(a.exchange.give(1, 'alenka'))
  deliver()
  deliver()
  assert.equal(a.load().portions('alenka'), 0)
  b.s.x += 5
  const write = a.store.setItem
  a.store.setItem = () => { throw Error('full') }
  finish()
  assert.equal(a.bag.portions('alenka'), 3)
  assert.equal(a.bag.saved, false)
  a.store.setItem = write
  a.bag.keepForage()
  assert.equal(a.load().portions('alenka'), 3)
  assert.equal(b.load().portions('alenka'), 0)
})

test('a refused hat goes back in its own pocket without changing clothes or moving another item', () => {
  for (const cell of [7, 20]) for (const reused of [false, true]) {
    const { a, b, deliver, finish } = pair()
    a.bag.wearHat(null)
    a.bag.takeHat('cap', false)
    a.bag.moveCells(['cap', cell])
    assert.ok(a.exchange.give(1, 'cap'))
    deliver()
    deliver()
    a.bag.settle([])
    if (reused) a.bag.moveCells(['lens', cell])
    b.busy = true
    finish()
    for (const bag of [a.bag, a.load()]) {
      assert.equal(bag.hat, null)
      assert.equal(bag.hats('cap'), 1)
      const item = reused ? 'lens' : 'cap'
      if (cell === 7) assert.equal(bag.slotFor(item), '8')
      else assert.equal(bag.position(item), cell)
      if (reused) {
        assert.notEqual(bag.slotFor('cap'), '8')
        assert.notEqual(bag.position('cap'), cell)
      }
    }
  }
})

test('a bare head can still take a returned hat when the bag filled up during delivery', () => {
  const { a, b, deliver, finish } = pair()
  a.bag.wearHat(null)
  a.bag.takeHat('cap', false)
  assert.ok(a.exchange.give(1, 'cap'))
  deliver()
  deliver()
  a.full = b.busy = true
  finish()
  assert.equal(a.load().hat, 'cap')
  assert.equal(a.bag.hats('cap'), 0)
})

test('a repeated delivery is acknowledged once per request and paid only once, including a lost receipt', () => {
  const { a, b, deliver, messages, finish } = pair()
  assert.ok(a.exchange.give(1, 'roubles', 250))
  const ask = deliver(), ready = deliver()
  a.exchange.receive(ready, 1)
  assert.equal(messages.length, 1)
  const sent = deliver()
  messages.length = 0
  a.now = performance.now() + 9000
  a.exchange.step()
  assert.deepEqual(a.notices, ['waiting'])
  assert.match(messages[0][1], /^check /)
  finish()
  assert.deepEqual(a.notices, ['waiting', 'confirmed'])
  assert.deepEqual(a.gestures, [], 'no phantom handshake long after the payment')
  b.exchange.receive(ask, 0)
  b.exchange.receive(sent, 0)
  finish()
  assert.equal(a.load().roubles, 1000)
  assert.equal(b.load().roubles, 1500)
  assert.deepEqual(b.notices, ['received'])
})

test('a late rejected payment and a lost refusal both refund the sender, even after eight seconds', () => {
  for (const lost of [false, true]) {
    const { a, b, deliver, messages, finish } = pair()
    assert.ok(a.exchange.give(1, 'roubles', 250))
    deliver()
    deliver()
    assert.equal(a.load().roubles, 1000)
    a.now = b.now = performance.now() + 9000
    a.exchange.step()
    b.exchange.step()
    assert.equal(a.exchange.give(1, 'roubles', 1000), false, 'keep the original refund intact')
    if (lost) {
      // The delivery reaches an already expired reservation. Lose both
      // its immediate refusal and the expiry note, but keep the check.
      deliver()
      messages.splice(1)
    }
    finish()
    assert.equal(a.load().roubles, 1250)
    assert.equal(b.load().roubles, 1250)
    assert.equal(a.notices.at(-1), 'expired')
    assert.ok(a.exchange.give(1, 'roubles', 100))
    finish()
    assert.equal(b.load().roubles, 1350)
  }
})

test('a confirmed refusal retries only the refund when storage recovers, even after the friend leaves', () => {
  const { a, b, deliver, messages, finish } = pair()
  assert.ok(a.exchange.give(1, 'roubles', 120))
  deliver()
  deliver()
  assert.equal(a.load().roubles, 1130)
  b.s.x += 5
  deliver()
  const save = a.store.setItem
  let attempts = 0
  a.store.setItem = () => { attempts++; throw Error('full') }
  const refusal = deliver()
  assert.match(refusal, /^no /)
  assert.equal(a.notices.at(-1), 'refunding')
  for (let i = 0; i < 100; i++) a.exchange.step()
  assert.equal(attempts, 1)
  assert.equal(a.exchange.give(1, 'roubles', 25), false)
  assert.equal(messages.length, 0)
  assert.equal(a.bag.roubles, 1130)
  a.seen.clear()
  a.visits.clear()
  a.now = performance.now() + 120000
  a.exchange.step()
  a.store.setItem = save
  a.now += 10000
  a.exchange.step()
  a.exchange.receive(refusal, 1)
  a.now += 10000
  a.exchange.step()
  assert.equal(messages.length, 0)
  assert.equal(a.notices.at(-1), 'refunded')
  assert.equal(a.notices.filter(n => n === 'refunded').length, 1)
  assert.deepEqual([a.bag.roubles, a.load().roubles, b.load().roubles], [1250, 1250, 1250])

  b.s.x -= 5
  a.hear(b.pose(), true, 1)
  assert.ok(a.exchange.give(1, 'roubles', 25))
  finish()
  assert.deepEqual([a.load().roubles, b.load().roubles], [1225, 1275])
})

test('even after another gift, replaying the first offer cannot grant it twice', () => {
  const { a, b, deliver, finish } = pair()
  assert.ok(a.exchange.give(1, 'roubles', 250))
  const ask = deliver()
  deliver()
  const sent = deliver()
  finish()
  assert.ok(a.exchange.give(1, 'roubles', 100))
  finish()
  b.exchange.receive(ask, 0)
  b.exchange.receive(sent, 0)
  finish()
  assert.equal(a.load().roubles, 900)
  assert.equal(b.load().roubles, 1600)
  assert.equal(b.gestures.length, 2)
})

test('receipt checks never pay a new visitor or infer a refund from silence', () => {
  const { a, b, messages, deliver } = pair()
  assert.ok(a.exchange.give(1, 'roubles', 250))
  deliver()
  deliver()
  deliver()
  messages.length = 0
  a.visits.set(1, {})
  const stranger = walker(1)
  stranger.party = { slot: 1, handoff: () => assert.fail('a stranger cannot answer a receipt check') }
  a.now = performance.now() + 9000
  a.exchange.step()
  const check = messages.shift()[1]
  assert.match(check, /^check /)
  stranger.exchange.receive(check, 0)
  a.now += 90000
  a.exchange.step()
  assert.deepEqual(a.notices, ['waiting', 'unknown'])
  assert.equal(a.load().roubles, 1000)
  assert.equal(b.load().roubles, 1500)
  assert.equal(stranger.load().roubles, 1250)
})

for (const relay of [false, true]) test('hands and real bags agree across ' + (relay ? 'a relay in Tuesday Again' : 'direct links in Explore'), async t => {
  play(relay ? 'tuesday' : 'explore')
  const net = internet()
  if (relay) net.strict.add('host')
  const all = ['host', 'one', 'two'].map((name, i) => {
    const p = walker(i), { Peer, Socket } = net.on(name)
    p.party = walkParty({
      makePeer: (id, pass, lead) => walkPeer(Peer, id, pass, { Socket, ...lead }),
      sample: p.pose, receive: p.hear, clock: Date.now,
      changed(state, code) { if (code) p.code = code },
      removed(slot) { p.visits.delete(slot); p.seen.delete(slot) },
      onHandoff: p.exchange.receive, onShowHandoff: p.exchange.show,
    })
    t.after(() => p.party.leave())
    return p
  })
  const [host, a, b] = all
  host.party.start()
  await until(() => host.code)
  for (const g of [a, b]) g.party.start(host.code)
  await until(() => all.every(p => p.seen.size === 2), 10000)
  a.bag.buyFood('alenka', 4)
  assert.ok(a.exchange.give(b.party.slot, 'alenka'))
  await until(() => host.gestures.length === 1)
  assert.equal(a.load().portions('alenka'), 0)
  assert.equal(b.load().portions('alenka'), 4)
  for (const p of all) assert.deepEqual(p.gestures, [[a.party.slot, b.party.slot, { k: 'alenka', r: 4 }]])
  if (!relay) return
  assert.ok(b.exchange.give(a.party.slot, 'roubles', 379))
  await until(() => host.gestures.length === 2)
  assert.equal(a.load().roubles, 1629)
  assert.equal(b.load().roubles, 871)
  assert.deepEqual(a.gestures[1], b.gestures[1])
  assert.deepEqual(host.gestures[1], [b.party.slot, a.party.slot, { k: 'roubles' }])
  assert.deepEqual(host.changes, [])
})
