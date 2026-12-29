import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { apartment } from '../src/apartment.js'
import { cookPlay } from '../src/cooking.js'
import { couches, flatStep, furniture } from '../src/flatPlan.js'
import { restingPlaces } from '../src/flatSeats.js'
import { food, foodCount, foodIds, roomFor } from '../src/foodPlan.js'
import { foodPlay } from '../src/foodPlay.js'
import { forageSounds } from '../src/forageSound.js'
import { play } from '../src/gameMode.js'
import { firstAid } from '../src/firstAid.js'
import { fits, kinds, space } from '../src/lostPlan.js'
import { pocket } from '../src/pocket.js'
import { flatRoom } from '../src/stairPlan.js'
import { apply, boilTime, breakfastAt, breakfastDishes, breakfastPlaces, mealAt, mealPrompt, chairs, fresh, full, glass, hot, kettleAt, matAt, places, potful, readDeed, readTea, spans, spot, sugarAt, tableTop, teapotAt, writeDeed, writeTea } from '../src/teaPlan.js'
import { teaPlay } from '../src/teaPlay.js'

const paint = new Proxy({}, { get: (_, k) => /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : /ImageData$/.test(k) ? (w, h) => ({ data: new Uint8ClampedArray(4 * w * h || 4) }) : k === 'measureText' ? () => ({ width: 40 }) : () => {}, set: () => true })
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) }
globalThis.Path2D ??= class { rect() {} ellipse() {} moveTo() {} }

const pancakes = 'home-pancakes'
const memory = (value = null) => ({ getItem: () => value, setItem: (_, v) => { value = v } })
const floor = spot([0, 0]).y, away = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

// Somebody in the kitchen, by default alone.
function maker({ slot = 0, store = memory(), ...links } = {}) {
  const heard = [], told = [], bag = pocket(() => {}, () => store, null)
  const s = { mode: 'walk', yaw: 0, pitch: 0, jump: 0, crouch: 0, immersion: 0, stairStep: flatStep, eye: 1.6, fling: Infinity, eating: Infinity, blowing: Infinity }
  const offBy = p => {
    const dx = p.x - s.x, dy = p.y - floor - s.eye, dz = p.z - s.z, far = Math.hypot(dx, dy, dz)
    return Math.acos(Math.min(1, (Math.cos(s.pitch) * (-Math.sin(s.yaw) * dx - Math.cos(s.yaw) * dz) - Math.sin(s.pitch) * dy) / far))
  }
  const player = { surface: () => floor, climbing: false, onRoof: false, velocity: () => ({ x: 0, z: 0 }) }
  const hold = id => { s.food = id; meals.held() }
  const sound = kind => heard.push(kind)
  const aid = firstAid({ s, bag, sound })
  const meals = foodPlay({ s, player, bag, inside: () => false, hold, sound, tasted(id, lumps) {
    bag.taste(id)
    aid.taste(id, id === glass ? tea.sip(lumps) : 0)
  } })
  const kitchen = cookPlay({ s, bag, hold, sound })
  let now = 0
  const tea = teaPlay({ s, bag, hold, offBy, sound, slot: () => slot, treated: by => told.push(by), clock: () => now, ...links })
  const stand = (from, to, y = tableTop) => {
    const a = spot(from), b = spot(to, y)
    Object.assign(s, { x: a.x, z: a.z, seat: null, eye: 1.6, yaw: Math.atan2(a.x - b.x, a.z - b.z) })
    s.pitch = Math.atan2(floor + s.eye - b.y, Math.hypot(a.x - b.x, a.z - b.z))
  }
  const sit = i => {
    const c = chairs[i], b = spot(teapotAt, tableTop + .3)
    Object.assign(s, { x: c.x, z: c.z, seat: {}, eye: 1.2, yaw: Math.atan2(c.x - b.x, c.z - b.z), pitch: .28 })
  }
  const run = time => { for (let t = 0; t < time; t += .05) { now += 50; tea.step(.05); kitchen.step(.05); meals.step(.05) } }
  return { s, bag, tea, kitchen, meals, hold, heard, told, stand, aid, sit, run, skip: ms => { now += ms },
    kettle: () => stand([1.05, -4.0], kettleAt, 1), table: to => stand([1.95, -4.4], to ?? teapotAt, tableTop + .06) }
}
const brewed = who => {
  who.kettle()
  assert.equal(who.tea.use(), 'boil')
  who.run(boilTime + .2)
  assert.equal(who.tea.use(), 'brew')
  who.run(spans.brew.time + .1)
}

test('the state of the tea survives the wire, and nonsense does not', () => {
  const tea = { boil: 3.24, pot: 4, cups: [0, 4, 0, 1, 0] }
  assert.deepEqual(readTea(writeTea(tea)), { tea: { boil: 3.2, pot: 4, cups: tea.cups } })
  assert.deepEqual(readTea(writeTea(fresh())), { tea: fresh() })
  assert.deepEqual(readTea(writeTea(tea) + ' 2 pour 3').done, { act: 'pour', place: 3, by: 2 })
  for (const act of [{ act: 'boil' }, { act: 'brew' }, { act: 'take', place: 4 }]) assert.deepEqual(readDeed(writeDeed(act)), act)
  for (const bad of ['', 'pour', 'pour 5', 'boil 1', 'take -1', 'spill 1']) assert.equal(readDeed(bad), undefined, bad)
  for (const bad of [undefined, null, '', '- 7 00000', '- 1 0000', '- 1 00009', '-- 1 00000', '- 1 00000 4 boil', '- 1 00000 1 pour 9', '- 1 00000 1 dance']) assert.ok(!readTea(bad), String(bad))
})

test('the water is boiled once, a pot makes six glasses, and a glass is poured once', () => {
  const tea = fresh()
  assert.ok(!apply(tea, 'brew') && !apply(tea, 'pour', 0) && !apply(tea, 'take', 0))
  assert.ok(apply(tea, 'boil') && !apply(tea, 'boil') && !apply(tea, 'brew'))
  tea.boil = boilTime
  assert.ok(hot(tea) && apply(tea, 'brew') && !apply(tea, 'boil'), 'no more water until the pot is empty')
  for (let i = 0; i < potful; i++) {
    assert.ok(apply(tea, 'pour', 1) && !apply(tea, 'pour', 1))
    assert.ok(apply(tea, 'take', 1) && !apply(tea, 'take', 1))
  }
  assert.ok(!apply(tea, 'pour', 1) && apply(tea, 'boil'))
})

test('every seat has a place on the table that its sitter does not lean over', () => {
  const seats = couches.filter(c => c.room === 'kitchen'), [l, a, r, b] = furniture.table
  assert.equal(chairs.length, seats.length)
  assert.ok(places.length > seats.length, 'one is left for somebody standing')
  for (const [i, p] of places.entries()) {
    assert.ok(p[0] > l + .04 && p[0] < r - .04 && p[1] > a + .04 && p[1] < b - .04, `${p} is on the table`)
    if (seats[i]) assert.ok(away(p, [seats[i].x, seats[i].d]) > .27 && away(p, [seats[i].x, seats[i].d]) < .65)
    for (const q of places.slice(i + 1)) assert.ok(away(p, q) > .1, 'glasses stand apart')
  }
  const { couches: real } = restingPlaces({ stairStep: flatStep, ...spot([1.5, -4.2]) })
  for (const [i, c] of real.entries()) assert.ok(Math.hypot(c.x - chairs[i].x, c.z - chairs[i].z) < .01)
})

test('tea is made with nothing from the shop, and drunk', () => {
  const me = maker(), { tea, s, bag, heard, run } = me
  me.kettle()
  assert.equal(flatRoom(s.x, s.z), 'kitchen')
  assert.equal(tea.target().act, 'boil')
  assert.equal(tea.use(), 'boil')
  run(1)
  assert.equal(tea.target(), undefined, 'it has to boil first')
  run(boilTime - .8)
  assert.deepEqual(heard, ['kettle', 'kettle', 'kettle', 'clink'])
  assert.equal(tea.target().act, 'brew')
  me.table()
  assert.equal(tea.use(), 'brew', 'the kettle can be fetched from the table too')
  assert.equal(tea.target().act, 'wait')
  assert.ok(!tea.use())
  run(spans.brew.flow[0] - .1)
  assert.equal(heard.at(-1), 'clink')
  run(spans.brew.time - spans.brew.flow[0] + .2)
  assert.equal(heard.at(-1), 'pour')
  assert.equal(s.tea.pot, potful)
  assert.equal(tea.use(), 'pour')
  run(spans.pour.flow[0] - .1)
  assert.equal(heard.at(-1), 'pour')
  run(spans.pour.time - spans.pour.flow[0] + .2)
  const stood = s.tea.cups.findIndex(Boolean)
  assert.equal(stood, places.length - 1, 'the nearest one nobody sits at')
  me.table(places[stood])
  assert.equal(tea.target().act, 'take')
  assert.equal(tea.use(), 'take')
  assert.deepEqual(heard.slice(4), ['pour', 'fillCup', 'dish'])
  assert.equal(s.food, glass)
  assert.equal(bag.portions(glass), full)
  assert.equal(s.tea.cups[stood], 0)
  assert.ok(me.meals.press())
  run(3 * full)
  assert.equal(bag.portions(glass), 0)
  assert.deepEqual([...new Set(heard)].filter(kind => !forageSounds.includes(kind)), [])
})

test('a pour missed in the background stays quiet on return', () => {
  const me = maker()
  brewed(me)
  me.sit(0)
  assert.equal(me.tea.use(), 'pour')
  me.tea.step(spans.pour.time + .1)
  assert.ok(!me.heard.includes('fillCup'))
  assert.equal(me.tea.target().act, 'take')
})

test('a fresh story starts with breakfast on the table, and each serving survives reload only until taken', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const store = memory()
  function open() {
    const me = maker({ store })
    me.s.watch = { day: 1 }
    return me
  }
  let me = open()
  assert.equal(me.s.tea.breakfast, 3)
  for (const [at, action, id, left] of [[mealAt, 'meal', pancakes, 1], [breakfastAt, 'take', glass, 0]]) {
    me.table(at)
    assert.equal(me.tea.use(), action)
    assert.equal(me.s.food, id)
    assert.equal(me.bag.portions(id), food(id).portions)
    assert.equal(me.s.tea.breakfast, left)
    assert.ok(!me.bag.takeBreakfast(id))
    assert.ok(me.meals.press())
    me.run(12)
    assert.equal(me.bag.portions(id), 0)
    me = open()
    assert.equal(me.s.tea.breakfast, left)
  }
  assert.equal(me.tea.row(), writeTea(fresh()))
  brewed(me)
})

test('the seasonal plate changes with the dial until taken, with tea in every season', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const names = ['borscht', 'pancakes', 'stuffed peppers', 'Olivier salad']
  assert.deepEqual(breakfastDishes, ['home-borsch', pancakes, 'home-peppers', 'home-olivier'])
  for (const [season, id] of breakfastDishes.entries()) {
    const store = memory()
    const me = maker({ store, fits: item => item === id || item === glass })
    me.s.watch = { day: 1 }
    me.table(mealAt)
    me.s.season = (season + 1) % 4
    assert.equal(me.tea.use(), 'full')
    me.s.season = season
    assert.equal(me.tea.target().breakfast.id, id)
    assert.equal(mealPrompt(id, false)[1], 'Take the ' + names[season])
    assert.equal(mealPrompt(id, true)[1], 'Take your ' + names[season])
    assert.equal(me.tea.use(), 'meal')
    assert.equal(me.s.food, id)
    me.s.season = (season + 1) % 4
    assert.equal(me.bag.portions(id), food(id).portions)
    assert.notEqual(me.tea.target()?.act, 'meal')
    const back = maker({ store })
    back.s.watch = me.s.watch
    back.s.season = me.s.season
    assert.equal(back.s.tea.breakfast, 1)
    assert.ok(!back.bag.takeBreakfast(back.s.tea.dish))
    back.table(breakfastAt)
    assert.equal(back.tea.use(), 'take')
    assert.equal(back.s.food, glass)
    assert.equal(back.s.tea.breakfast, 0)
  }
})

test('a new morning sets out both dishes again, even if only one was taken', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const store = memory()
  let me = maker({ store })
  me.s.watch = { day: 4 }
  for (const [at, action, left] of [[breakfastAt, 'take', 2], [mealAt, 'meal', 1]]) {
    me.table(at)
    assert.equal(me.tea.use(), action)
    const day = me.s.watch.day
    me = maker({ store })
    me.s.watch = { day }
    me.tea.match(writeTea(fresh()))
    assert.equal(me.s.tea.breakfast, left)
    me.tea.step(180)
    me.bag.nextDay()
    me.s.watch.day++
    me.tea.step(0)
    assert.equal(me.s.tea.breakfast, 3)
    assert.equal(me.s.tea.poured, 0)
    assert.deepEqual(me.heard, [])
  }
  assert.equal(maker({ store }).bag.breakfast, 0)
})

test('only story mornings set out breakfast, and full pockets leave both servings in place', t => {
  const me = maker({ fits: () => false })
  me.s.watch = { day: 1 }
  assert.equal(me.s.tea.breakfast, 0)
  assert.ok(!me.bag.takeBreakfast(pancakes))
  play('tuesday')
  t.after(() => play('explore'))
  for (const at of [breakfastAt, mealAt]) {
    me.table(at)
    assert.equal(me.tea.use(), 'full')
    assert.equal(me.s.tea.breakfast, 3)
  }
  assert.ok(!me.bag.takeBreakfast('alenka'))
  me.s.watch.day = 2
  me.tea.fresh(3, 2)
  assert.equal(me.s.tea.breakfast, 3)
  assert.deepEqual(me.s.tea.cups, [full, full, 0, 0, full])
})

test('glasses laid out in advance are ordinary drinks, with a separate place by the door', () => {
  const me = maker()
  for (let walkers = 1; walkers <= 4; walkers++) {
    for (const extra of [0, 1]) {
      me.tea.fresh(walkers + extra, walkers)
      assert.deepEqual(me.s.tea.cups, places.map((_, i) => i < walkers || extra && i === 4 ? full : 0))
    }
  }
  me.tea.fresh(2, 1)
  me.sit(0)
  assert.equal(me.tea.use(), 'take')
  assert.equal(me.bag.portions(glass), full)
  assert.ok(me.meals.press())
  me.run(3 * full)
  assert.equal(me.bag.portions(glass), 0)
  assert.equal(me.s.tea.cups[0], 0)
  assert.equal(me.s.tea.cups.at(-1), full)
  brewed(me)
  assert.equal(me.s.tea.pot, potful)
  assert.equal(me.s.tea.cups.at(-1), full)
  me.tea.fresh()
  assert.equal(me.tea.row(), writeTea(fresh()))
})

test('one can pour and drink without getting up, and still stand up', () => {
  const me = maker()
  brewed(me)
  for (const i of chairs.keys()) {
    me.sit(i)
    const offer = me.tea.target()
    assert.equal(offer.act, 'pour', `seat ${i}`)
    assert.ok(offer.who.me && offer.place === i)
    me.tea.use()
    me.run(spans.pour.time + .1)
    assert.deepEqual([me.tea.target().act, me.tea.target().place], ['take', i])
    me.tea.use()
    assert.equal(me.tea.target(), undefined, 'a full glass in the hand leaves the seat to itself')
    me.bag.eatFood(glass, full)
    me.s.food = null
    me.s.pitch = -.1
    assert.equal(me.tea.target(), undefined, 'looking up is enough to leave without another')
  }
})

test('the kettle leaves the shopping and the cooker alone', () => {
  const me = maker()
  me.bag.buyFood('nescafe')
  me.kettle()
  assert.equal(me.tea.target().act, 'boil', 'only what is in the hand counts')
  me.hold('nescafe')
  assert.equal(me.tea.target(), undefined)
  assert.equal(me.kitchen.target().from, 'nescafe')
  me.s.food = null
  me.stand([1.72, -4.5], [1.72, -3.5], 1)
  assert.equal(me.tea.target(), undefined, 'at the cooker')
  me.kettle()
  for (const [key, value] of Object.entries({ mode: 'map', wave: {}, binoculars: true, stairStep: 0 })) {
    const old = me.s[key]
    me.s[key] = value
    assert.equal(me.tea.target(), undefined, key)
    me.s[key] = old
  }
  me.s.yaw += Math.PI
  assert.equal(me.tea.target(), undefined, 'facing away')
})

test('there has to be room for the glass', () => {
  const me = maker()
  brewed(me)
  me.table()
  me.tea.use()
  me.run(spans.pour.time + .1)
  me.table(places.at(-1))
  for (let i = 0; i < roomFor; i++) me.bag.buyFood(glass)
  assert.equal(me.tea.use(), 'full')
  assert.equal(me.s.tea.cups.at(-1), full, 'it stays on the table')
})

// A host and two guests. Messages arrive when they are delivered.
function company() {
  const post = [], people = [], sitting = []
  const others = me => sitting.filter(p => p.slot !== me)
  const pose = p => ({ x: p.s.x, y: floor, z: p.s.z })
  for (const slot of [0, 1, 2]) people.push(maker({
    slot, friends: () => others(slot), guest: () => slot > 0,
    send: text => { if (!slot) for (const p of people.slice(1)) post.push(() => assert.ok(p.tea.match(text))) },
    ask: text => { post.push(() => people[0].tea.requested(text, pose(people[slot]), slot)); return true },
  }))
  const deliver = () => { while (post.length) post.shift()() }
  const all = time => { deliver(); for (const p of people) p.run(time); deliver() }
  const sit = (slot, chair) => {
    people[slot].sit(chair)
    sitting.push({ slot, ...pose(people[slot]), seatYaw: people[slot].s.yaw })
  }
  return { people, deliver, all, sit }
}
const alike = people => { for (const p of people) assert.deepEqual([p.s.tea.pot, p.s.tea.cups], [people[0].s.tea.pot, people[0].s.tea.cups]) }

test('host, guest and late arrival can each have breakfast without taking a shared glass', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const { people, deliver } = company(), [host, guest, late] = people
  for (const me of people) me.s.watch = { day: 5 }
  host.tea.fresh(1)
  guest.tea.match(host.tea.row())
  for (const me of [host, guest]) {
    me.table(breakfastAt)
    assert.equal(me.tea.use(), 'take')
    me.table(mealAt)
    assert.equal(me.tea.use(), 'meal')
  }
  deliver()
  assert.ok(late.tea.match(host.tea.row()))
  assert.equal(late.s.tea.breakfast, 3)
  late.table(mealAt)
  assert.equal(late.tea.use(), 'meal')
  late.table(breakfastAt)
  assert.equal(late.tea.use(), 'take')
  for (const me of people) {
    assert.equal(me.bag.amount(pancakes), 1)
    assert.equal(me.bag.amount(glass), 1)
    assert.deepEqual(me.s.tea.cups, [0, 0, 0, 0, full])
    assert.equal(me.tea.row(), host.tea.row())
    assert.equal(me.s.tea.breakfast, 0)
  }
})

test('a friend at the table gets a glass poured by anybody', () => {
  const { people, all, sit } = company(), [host, a, b] = people
  a.kettle()
  assert.equal(a.tea.use(), 'boil')
  assert.equal(a.s.tea.boil, null, 'the host has the last word')
  all(boilTime + .3)
  for (const p of people) assert.ok(hot(p.s.tea))
  host.kettle()
  host.tea.use()
  all(spans.brew.time + .1)
  alike(people)
  sit(2, 3)
  // Both the host and the other guest pour for the one who sits there.
  for (const [n, from] of [host, a].entries()) {
    from.table()
    const { act, who, place } = from.tea.target()
    assert.deepEqual([act, who.slot, place], ['pour', 2, 3])
    from.tea.use()
    all(spans.pour.time + .1)
    alike(people)
    assert.deepEqual(b.told, [0, 1].slice(0, n + 1), 'they are told who it was')
    assert.deepEqual([...host.told, ...a.told], [])
    assert.equal(b.tea.target().act, 'take')
    b.tea.use()
    all(.1)
    assert.equal(b.bag.portions(glass), full * (n + 1))
    b.s.food = null
  }
  assert.equal(host.s.tea.pot, potful - 2)
  alike(people)
})

test('two people reach for one glass, and one gets it', () => {
  const { people, all, deliver } = company(), [host, a, b] = people
  brewed(host)
  all(spans.brew.time)
  host.table()
  host.tea.use()
  all(spans.pour.time + .1)
  for (const p of [a, b]) {
    p.table(places.at(-1))
    assert.equal(p.tea.use(), 'take')
    assert.equal(p.tea.target().act, 'wait', 'asked once')
  }
  deliver()
  assert.deepEqual(people.map(p => p.bag.portions(glass)), [0, full, 0])
  alike(people)
  all(1.6)
  assert.equal(b.tea.target().act, 'pour', 'the other can go on')
})

test('a requested glass needs the last pocket and shopping place until the host answers', () => {
  const { people: [host, me], all, deliver } = company()
  const { s, bag, tea } = me
  brewed(host)
  all(spans.brew.time)
  host.table()
  host.tea.use()
  all(spans.pour.time + .1)
  me.table(places.at(-1))
  const fill = space(bag) - kinds(s, bag).length - 1
  for (const id of foodIds.slice(0, fill)) bag.buyFood(id)
  bag.buyFood('alenka', (roomFor - 1 - foodCount(bag)) * food('alenka').portions)
  assert.equal(tea.use(), 'take')
  assert.equal(bag.portions(glass), 0)
  assert.equal(fits(s, bag, foodIds[26]), false)
  assert.equal(me.meals.hasRoom('alenka'), false)
  deliver()
  assert.equal(bag.portions(glass), full)
  assert.equal(kinds(s, bag).length, space(bag))
  assert.equal(foodCount(bag), roomFor)
  assert.equal(bag.incoming.size, 0)
})

test('repeating an update about the same cup can only add one glass', () => {
  const { people: [host, me], all, deliver } = company()
  brewed(host)
  all(spans.brew.time)
  host.table()
  host.tea.use()
  all(spans.pour.time + .1)
  me.table(places.at(-1))
  assert.equal(me.tea.use(), 'take')
  deliver()
  assert.equal(me.bag.portions(glass), full)
  me.tea.match(host.tea.row() + ' 1 take ' + (places.length - 1))
  assert.equal(me.bag.portions(glass), full)
})

test('a slow tea reply keeps the space until acceptance, refusal, a new table or disconnect', () => {
  for (const answer of ['take', 'no', 'all', 'disconnect', 'failed', 'legacy']) {
    const who = maker({ slot: 1, guest: () => true, ask: () => answer !== 'failed' })
    const { tea, bag } = who
    const table = fresh()
    table.cups[places.length - 1] = full
    assert.ok(tea.match((answer === 'legacy' ? '' : 'all ') + writeTea(table)))
    who.table(places.at(-1))
    assert.equal(tea.use(), answer === 'failed' ? undefined : 'take')
    who.run(3)
    if (answer !== 'legacy' && answer !== 'failed') {
      assert.equal(bag.incoming.get(glass), full)
      assert.equal(tea.target().act, 'wait')
    }
    if (answer === 'no') tea.match('no')
    if (answer === 'disconnect') tea.disconnect()
    if (answer === 'all') tea.match('all ' + writeTea(table))
    if (answer === 'take' || answer === 'legacy') {
      if (answer === 'legacy') assert.equal(bag.incoming.size, 0)
      tea.match(writeTea(fresh()) + ' 1 take ' + (places.length - 1))
      assert.equal(bag.portions(glass), full)
    } else assert.equal(bag.portions(glass), 0)
    assert.equal(bag.incoming.size, 0)
  }
})

test('yesterday’s answer cannot clear or fill a second glass at the same seat', () => {
  for (const reply of ['yes', 'no', 'all', 'disconnect']) {
    const who = maker({ slot: 1, guest: () => true, ask: () => true })
    const { tea, bag } = who
    const table = fresh(), place = places.length - 1
    table.cups[place] = full
    const first = 'all ' + writeTea(table), yes = writeTea(fresh()) + ' 1 take ' + place
    assert.ok(tea.match(first))
    who.table(places[place])
    assert.equal(tea.use(), 'take')
    tea.dawn()
    assert.equal(bag.incoming.size, 0)
    if (reply === 'disconnect') tea.disconnect()
    if (reply === 'all' || reply === 'disconnect') tea.match(first)
    assert.equal(tea.use(), 'take')
    if (reply === 'yes' || reply === 'no') tea.match(reply === 'yes' ? yes : 'no')
    assert.equal(bag.portions(glass), 0)
    assert.equal(bag.incoming.get(glass), full)
    tea.match(yes)
    assert.equal(bag.portions(glass), full)
    assert.equal(bag.incoming.size, 0)
  }
})

test('nobody reaches into the kitchen from outside it, or does what cannot be done', () => {
  const { people: [host, a] } = company(), far = { x: a.s.x, y: floor, z: a.s.z }
  a.kettle()
  const here = { x: a.s.x, y: floor, z: a.s.z }
  assert.ok(!host.tea.requested('boil', { ...here, y: floor - 3 }, 1), 'from the flat below')
  assert.ok(!host.tea.requested('boil', { ...here, x: here.x + 5 }, 1), 'from the yard')
  assert.ok(!host.tea.requested('boil', far, 1), 'from nowhere')
  for (const bad of ['brew', 'pour 0', 'take 0', 'take 9', '']) assert.ok(!host.tea.requested(bad, here, 1), bad)
  assert.ok(host.tea.requested('boil', here, 1))
})

test('the water boils on for guests while the page of the host is in the background', () => {
  const { people: [host, a], deliver } = company()
  a.kettle()
  a.tea.use()
  deliver()
  a.run(boilTime + .2)
  assert.equal(a.tea.use(), 'brew')
  assert.ok(!hot(host.s.tea))
  host.skip((boilTime + .2) * 1000)
  deliver()
  assert.equal(host.s.tea.pot, potful)
  assert.equal(a.s.tea.pot, potful)
})

test('the kettle, the pot and the glasses move and fill, clear of everything on the table', () => {
  const root = new T.Group(), update = apartment(root, () => new T.Texture()), me = maker(), { tea } = me.s
  const draw = () => { update({ season: 1, tea }, 3); root.updateMatrixWorld(true) }
  draw()
  const still = [], point = new T.Vector3()
  root.traverse(m => {
    if (!m.isMesh || !m.geometry.attributes.position) return
    const at = m.geometry.attributes.position, each = m.isInstancedMesh ? m.count : 1, turn = new T.Matrix4()
    for (let k = 0; k < each; k++) {
      if (m.isInstancedMesh) m.getMatrixAt(k, turn)
      for (let i = 0; i < at.count; i++) {
        point.fromBufferAttribute(at, i)
        if (m.isInstancedMesh) point.applyMatrix4(turn)
        point.applyMatrix4(m.matrixWorld)
        if (point.y > tableTop + .012 && point.y < tableTop + .1) still.push([point.x, -point.z])
      }
    }
  })
  assert.ok(still.some(p => away(p, teapotAt) < .09), 'the teapot stands there')
  for (const p of places) assert.ok(still.every(q => away(p, q) > .034), `nothing stands at ${p}`)
  for (const [p, radius] of [[breakfastAt, .062], [mealAt, .089]]) {
    assert.ok(still.every(q => away(p, q) > radius), `the saucer fits at ${p}`)
    assert.ok(places.every(q => away(p, q) > radius + .04))
  }
  const vessels = root.children.filter(o => o.rotation.order === 'YXZ')
  const [pot, kettle] = [teapotAt, kettleAt].map(at => vessels.find(v => away([v.position.x, -v.position.z], at) < .01))
  assert.ok(pot && kettle)
  const glasses = () => { let n = 0; root.children.forEach(o => { if (o.isGroup && o.visible && places.some(p => Math.abs(o.position.x - p[0]) < 1e-6 && Math.abs(-o.position.z - p[1]) < 1e-6)) n++ }); return n }
  const flat = v => [v.position.x, -v.position.z]
  Object.assign(tea, { pot: potful, act: { act: 'brew', age: 1.6 }, brewed: 0 })
  draw()
  assert.ok(away(flat(kettle), teapotAt) < .4 && kettle.position.y > tableTop + .1, 'it pours over the pot')
  assert.equal(glasses(), 0)
  tea.cups[0] = full
  tea.act = { act: 'pour', place: 0, age: 1 }
  draw()
  assert.ok(away(flat(kettle), kettleAt) < 1e-6)
  assert.ok(away(flat(pot), places[0]) < away(teapotAt, places[0]) + .1 && pot.position.y > tableTop + .05)
  assert.equal(glasses(), 1)
  tea.act = null
  draw()
  assert.ok(away(flat(pot), teapotAt) < 1e-6)
  tea.cups[0] = 0
  draw()
  assert.equal(glasses(), 0)
})

test('both dishes clear independently, leaving the same mat in place', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const root = new T.Group(), update = apartment(root, () => new T.Texture()), me = maker()
  me.s.watch = { day: 1 }
  function plates() {
    update({ season: 1, tea: me.s.tea }, 3)
    return [mealAt, breakfastAt, matAt].map(at => root.children.some(o => o.isGroup && o.visible && away([o.position.x, -o.position.z], at) < .001))
  }
  assert.deepEqual(plates(), [true, true, true])
  const count = root.children.length
  me.table(breakfastAt)
  me.tea.use()
  assert.deepEqual(plates(), [true, false, true])
  me.table(mealAt)
  me.tea.use()
  assert.deepEqual(plates(), [false, false, true])
  me.bag.nextDay()
  me.s.watch.day++
  me.tea.fresh()
  assert.deepEqual(plates(), [true, true, true])
  assert.equal(root.children.length, count)
  play('explore')
  assert.deepEqual(plates(), [false, false, false])
})


test('four personal settings stay separate as guests come and go', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const present = new Set([0, 1, 2, 3])
  const group = breakfastPlaces.map((_, slot) => {
    const me = maker({ slot, friends: () => [...present].filter(i => i !== slot).map(i =>
      ({ slot: i, breakfastDay: group[i].s.watch.day, breakfast: group[i].s.tea.breakfast })) })
    me.s.watch = { day: 5 }
    return me
  })
  const left = [3, 3, 3, 3]
  const agree = () => {
    for (const slot of present) assert.deepEqual(group[slot].tea.status().settings, left)
  }
  agree()
  for (const slot of [3, 0, 2, 1]) {
    const me = group[slot], { cup, meal: plate } = breakfastPlaces[slot]
    for (const [point, bit, id] of [[cup, 1, glass], [plate, 2, pancakes]]) {
      for (const other of group) {
        if (me === other) continue
        other.stand([1.95, -4.4], point, tableTop + (bit === 1 ? .06 : .035))
        assert.ok(!other.tea.use(), 'never reach past another person’s serving')
      }
      me.stand([1.95, -4.4], point, tableTop + (bit === 1 ? .06 : .035))
      assert.equal(me.tea.use(), bit === 1 ? 'take' : 'meal')
      assert.equal(me.bag.amount(id), 1)
      left[slot] ^= bit
      agree()
    }
    if (slot === 3) {
      present.delete(3)
      left[3] = null
      agree()
      present.add(3)
      left[3] = 0
      agree()
    }
  }
  group[0].bag.nextDay()
  group[0].s.watch.day++
  assert.deepEqual(group[0].s.tea.settings, [3, 3, 3, 3], 'yesterday’s empty plates do not clear breakfast')
  play('explore')
  assert.ok(group.every(me => !me.s.tea.settings))
})

test('the right dishes appear as the group changes, and the last hot glass still steams', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const party = [], me = maker({ friends: () => party })
  const root = new T.Group(), draw = apartment(root, () => new T.Texture())
  const visible = pos => root.children.some(c => c.isGroup && c.visible && away([c.position.x, -c.position.z], pos) < .001)
  const table = () => {
    draw({ season: me.s.season, tea: me.s.tea }, 3)
    return breakfastPlaces.map(({ cup, meal }) => Number(visible(cup)) + 2 * Number(visible(meal)))
  }
  me.s.watch = { day: 2 }
  me.s.season = 1
  me.table(breakfastAt)
  table()
  assert.ok(visible(breakfastAt) && visible(mealAt))
  for (const slot of [1, 2, 3]) party.push({ slot, breakfastDay: 2, breakfast: 3 })
  assert.deepEqual(table(), [3, 3, 3, 3])
  assert.ok(!visible(breakfastAt) && !visible(mealAt))
  const plates = () => root.children.filter(c => c.visible && c.userData.dish)
  const summer = plates()
  for (const season of [0, 2, 3, 1]) {
    me.s.season = season
    assert.deepEqual(table(), [3, 3, 3, 3])
    assert.deepEqual(plates().map(c => c.userData.dish), Array(4).fill(breakfastDishes[season]))
    assert.equal(new Set(plates().map(c => c.children[0].geometry)).size, 1)
  }
  assert.ok(plates().every((plate, i) => plate === summer[i]))
  const made = root.children.length
  me.bag.takeBreakfast(glass)
  party[0].breakfast = 1
  party[1].breakfast = 0
  party.pop()
  assert.deepEqual(table(), [2, 1, 0, 0])
  assert.equal(plates().length, 1)
  me.tea.step(.1)
  assert.ok(me.tea.step(.1))
  me.tea.step(200)
  assert.ok(!me.tea.step(.1))
  party[0].breakfast = 0
  assert.ok(me.tea.step(.1), 'clearing a cold cup redraws the table')
  assert.deepEqual(table(), [2, 0, 0, 0])
  party.length = 0
  assert.deepEqual(table(), [0, 0, 0, 0])
  assert.ok(!visible(breakfastAt) && visible(mealAt))
  assert.equal(root.children.length, made)
})

test('only the wearer’s first sip sets the order and the next glass can be different', t => {
  play('tuesday')
  t.after(() => play('explore'))
  for (const neural of [false, true]) for (const lumps of [0, 1, 2]) {
    const store = memory(JSON.stringify({ neural }))
    const me = maker({ store })
    me.s.watch = { day: 1 }
    me.table(breakfastAt)
    me.run(.05)
    assert.equal(me.tea.use(), 'take')
    me.table(sugarAt)
    for (let i = 0; i < lumps; i++) {
      assert.equal(me.tea.use(), 'sugar')
      assert.notEqual(me.tea.target()?.act, 'sugar')
      me.run(.25)
      assert.equal(me.bag.teaLumps, i)
      me.run(.65)
      assert.equal(me.bag.teaLumps, i + 1)
    }
    if (lumps === 2) assert.notEqual(me.tea.target()?.act, 'sugar')
    assert.equal(me.heard.filter(k => k === 'clink').length, lumps)
    assert.equal(me.bag.state().lastTea, undefined)
    const back = maker({ store })
    back.s.watch = { day: 1 }
    back.table(sugarAt)
    assert.equal(back.bag.teaLumps, lumps)
    assert.notEqual(back.tea.target()?.act, 'sugar')
    back.hold(glass)
    assert.ok(back.meals.use())
    back.run(2)
    assert.equal(back.bag.teaLumps, 0)
    assert.equal(back.bag.state().lastTea, neural ? lumps : undefined)
    assert.equal(back.aid.status().effects?.haste ?? 0, 10 * lumps)
    assert.notEqual(back.tea.target()?.act, 'sugar')
    back.aid.step(3)
    assert.ok(back.meals.press())
    back.run(8)
    assert.equal(back.aid.status().effects?.haste ?? 0, Math.max(0, 10 * lumps - 3))
    assert.equal(back.bag.state().lastTea, neural ? lumps : undefined)
    back.bag.nextDay()
    const later = maker({ store })
    later.s.watch = { day: 2 }
    later.table(breakfastAt)
    assert.equal(later.bag.state().lastTea, neural ? lumps : undefined)
    assert.equal(later.tea.use(), 'take')
    assert.ok(later.meals.use())
    later.run(2)
    assert.equal(later.bag.state().lastTea, neural ? 0 : undefined)
  }
})

test('the sugar bowl serves the glass in hand, leaving the shared pot and other settings alone', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const me = maker({ guest: () => true, slot: 1, friends: () => [{ slot: 0, breakfast: 3, breakfastDay: 1 }] })
  me.s.watch = { day: 1 }
  me.run(.05)
  me.table(breakfastPlaces[1].cup)
  assert.equal(me.tea.use(), 'take')
  const shared = me.tea.row(), settings = me.s.tea.settings
  me.table(sugarAt)
  assert.equal(me.tea.use(), 'sugar')
  me.run(.1)
  me.hold(null)
  me.run(.9)
  assert.equal(me.bag.teaLumps, 0)
  me.hold(glass)
  assert.equal(me.tea.use(), 'sugar')
  me.run(.8)
  me.hold(null)
  me.run(.1)
  assert.equal(me.bag.teaLumps, 1)
  me.hold(glass)
  assert.equal(me.tea.row(), shared)
  assert.deepEqual(me.s.tea.settings, settings)
  assert.ok(me.bag.eatFood(glass, full))
  assert.equal(me.bag.teaLumps, 0)
  assert.equal(me.bag.state().lastTea, undefined)
  play('explore')
  me.bag.buyFood(glass)
  assert.equal(me.bag.sweetenTea(), false)
  assert.notEqual(me.tea.target()?.act, 'sugar')
})

test('a quick sip waits for the lump to land, and putting the glass away cancels it', t => {
  play('tuesday')
  t.after(() => play('explore'))
  for (const stow of [false, true]) {
    const me = maker()
    me.s.watch = { day: 1 }
    me.run(.05)
    me.table(breakfastAt)
    assert.equal(me.tea.use(), 'take')
    me.table(sugarAt)
    assert.equal(me.tea.use(), 'sugar')
    assert.ok(me.meals.press())
    me.meals.release()
    me.run(.4)
    assert.equal(me.s.mealAge, Infinity)
    assert.equal(me.bag.teaLumps, 0)
    if (stow) me.hold(null)
    me.run(.3)
    assert.equal(me.bag.teaLumps, stow ? 0 : 1)
    if (stow) me.hold(glass)
    me.run(3)
    assert.equal(me.s.foodLeft, full - (stow ? 0 : 1))
    assert.equal(me.heard.filter(s => s === 'sip').length, stow ? 0 : 1)
  }
})
