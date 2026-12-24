// The cats that hide: where they sit, who can see and hear them, and what the album says.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { albumCats, neighbourhoodCats } from '../src/cats.js'
import { badges, goals } from '../src/badges.js'
import { catLighting, catModel } from '../src/catModel.js'
import { above, hiders, inView, noticed, roomOf, sitting } from '../src/hiders.js'
import { catPortrait } from '../src/phoneArt.js'
import { album, pocket } from '../src/pocket.js'
import { readCats } from '../src/sharedCats.js'
import { lastStep } from '../src/stairPlan.js'
import { tank } from '../src/waterTowerPlan.js'
import { eyeHeight } from '../src/walk.js'
import { watchdogs } from '../src/backyardPlan.js'
import { dice } from '../src/synth.js'
import { floor, terrain, visitor, water } from './land.mjs'

const { abs, atan2, cos, hypot, sin, PI } = Math
const find = name => hiders.find(c => c.name === name), tick = 1 / 30
const heightOf = c => c.y ?? terrain(c.x, c.z) + c.up
// How high the feet are of somebody who stands in front of a cat.
const footing = { Zaychik: .458, Pugovka: 1.97, Volt: .8, Vintik: .66, Ugolyok: .3 }

// Somebody who stands so far from a cat, on the side it looks to, and looks at it.
function before(c, far = 1.3, more = {}) {
  const x = c.x + far * sin(c.heading), z = c.z + far * cos(c.heading), feet = heightOf(c) - (footing[c.name] ?? 0)
  const s = { mode: 'walk', x, z, yaw: atan2(x - c.x, z - c.z), pitch: 0, bob: 0, jump: 0, crouch: 0, stairStep: c.room === 'stairs' ? lastStep : 0,
    season: 1, weather: 'clear', timeOfDay: 'daytime', ...more }
  s.pitch = atan2(feet + eyeHeight(s) - heightOf(c) - .22, far)
  return { s, feet }
}
function town(seed = 3) {
  const pets = neighbourhoodCats(new T.Scene(), terrain, undefined, dice(seed), dice(seed + 9))
  const at = { feet: 0 }
  pets.explore({ level: () => at.feet })
  const said = []
  const stay = (s, feet, seconds, more = [], lead = true) => {
    at.feet = feet
    for (let t = 0; t < seconds; t += tick) {
      pets.step(s, tick, more, lead)
      said.push(...pets.words.map(w => ({ ...w, t })))
    }
  }
  return { pets, at, said, stay }
}

test('nine cats hide, each with a coat, a face and a place of its own', () => {
  assert.equal(hiders.length, 9)
  assert.equal(albumCats.length, 27)
  assert.deepEqual(albumCats.slice(-9), hiders)
  assert.equal(new Set(albumCats.map(c => c.coat)).size, albumCats.length - 3, 'three of the locals share a coat with another')
  const faces = new Set()
  for (const c of hiders) {
    catModel(new T.Group(), c.coat, catLighting().material)
    faces.add(catPortrait(c.coat))
    const words = album[c.name]
    assert.equal(words.length, 5)
    assert.ok([0, 1, 3].every(i => /[а-яё]/i.test(words[i])) && [2, 4].every(i => !/[а-яё]/i.test(words[i])), c.name)
    assert.ok(!words[1].includes(words[0]) && words[1] !== words[3], 'the riddle does not say it')
    // Tishka lives high above the shop and the flat that two others belong to.
    for (const other of albumCats) if (other !== c) assert.ok(hypot(other.x - c.x, other.z - c.z, c.name === 'Tishka' ? 13 : 0) > (c.name === 'Tishka' ? 15 : 25), `${c.name} and ${other.name}`)
  }
  assert.equal(faces.size, 9)
})

test('they sit on what is there, and somebody can stand in front of them', () => {
  // In the rooms the walker knows the floor.
  for (const name of ['Pugovka', 'Tishka', 'Volt', 'Kirpich', 'Zaychik']) {
    const c = find(name), { s } = before(c)
    assert.equal(roomOf(c.x, c.z), c.room ?? 'tower', name)
    assert.equal(roomOf(s.x, s.z), c.room ?? 'tower', 'in front of ' + name)
  }
  assert.equal(find('Kirpich').y, tank.floor)
  for (const name of ['Pugovka', 'Tishka', 'Volt']) {
    const c = find(name), { s, feet } = before(c), { s: walking, player } = visitor(s.x, s.z)
    walking.stairStep = s.stairStep
    assert.ok(abs(player.surface(s.x, s.z) - feet) < .06, `${name}: ${player.surface(s.x, s.z)} and ${feet}`)
  }
  // Out of doors there is the ground, the bare rock, a log and an old television.
  for (const [name, lift] of [['Ryska', 0], ['Ugolyok', .32], ['Vintik', .572]]) {
    const c = find(name), base = name === 'Ryska' ? floor(c.x, c.z) : terrain(c.x, c.z)
    assert.ok(abs(heightOf(c) - base - lift) < .07, `${name} is ${(heightOf(c) - base).toFixed(2)} m up`)
    assert.ok(!water(c.x, c.z))
  }
  // The roof has a dog below it, that cannot get up there.
  const roof = find('Ozornik'), dog = watchdogs.filter(d => d.kind === 'chain').map(({ home: [x, z] }) => hypot(x - roof.x, z - roof.z)).sort((a, b) => a - b)[0]
  assert.ok(dog < 7 && roof.y - terrain(roof.x, roof.z) > 2.5, `the dog is ${dog} m away`)
})

test('the button only comes to somebody who looks straight at one within reach', () => {
  const { pets, at } = town()
  for (const c of hiders) {
    const { s, feet } = before(c), level = () => feet
    at.feet = feet
    assert.ok(noticed(s, { ...c, y: heightOf(c) }, feet), c.name)
    assert.equal(pets.action(s, level)?.name, c.name)
    for (const [why, more] of [['turned away', { yaw: s.yaw + 1 }], ['above it', { pitch: s.pitch - .7 }], ['up in the air', { jump: .5 }], ['on the ice', { onIce: true }]])
      assert.equal(pets.action({ ...s, ...more }, level), undefined, `${c.name}, ${why}`)
    assert.equal(pets.action(before(c, 2.4).s, level), undefined, c.name + ' is too far away')
    assert.notEqual(pets.status(s)?.name, c.name, 'nothing tells of it from afar')
    // From below a roof or the foot of a tower there is nothing to stroke.
    if (roomOf(c.x, c.z) === undefined || c.room === null) assert.equal(pets.action(s, () => feet - 2.6), undefined, c.name)
  }
  assert.ok(!pets.locations().some(c => hiders.some(h => h.name === c.name)), 'the album gives no distance')
})

test('walls hide them, and one can be seen through the window of the train', () => {
  const cat = find('Zaychik'), feet = cat.y - .458
  // A few metres along from the train, on the track.
  const out = [1, -1].map(side => ({ x: cat.x - side * 4 * sin(cat.heading), z: cat.z - side * 4 * cos(cat.heading) })).find(p => roomOf(p.x, p.z) === undefined)
  assert.equal(above(cat, out.x, out.z, feet - 1), undefined)
  assert.ok(inView(cat, out, feet - 1) && !inView(cat, { x: out.x + 40, z: out.z }, feet - 1))
  const shelf = find('Pugovka')
  assert.ok(!inView(shelf, { x: shelf.x, z: shelf.z - 9 }, shelf.y - 1.97))
  // Two floors down on the stairs.
  const landing = find('Tishka')
  assert.ok(inView(landing, landing, landing.y) && !inView(landing, landing, landing.y - 5.6))
})

test('each calls now and then while somebody is near, and never moves', () => {
  for (const c of hiders) {
    const { s, feet } = before(c, 1.3), { pets, said, stay } = town(5)
    stay({ ...s, yaw: s.yaw + PI }, feet, 90)
    const mine = said.filter(w => w.x === c.x && w.z === c.z)
    assert.ok(mine.length >= 2 && mine.length <= 9, `${c.name} called ${mine.length} times`)
    assert.equal(mine.length, said.length)
    assert.ok(mine.every(w => w.kind === 'mew' && w.inside === (c.room !== undefined)), c.name)
    const now = pets.status(s, () => feet)
    assert.deepEqual([now.x, now.y, now.z, now.heading], [c.x, heightOf(c), c.z, c.heading])
    if (!c.lies) assert.ok(!['lie', 'doze'].includes(now.doing))
  }
  // Farther off, or behind a wall, nobody hears a thing.
  const shelf = find('Pugovka'), { said, stay } = town(5)
  stay({ ...before(shelf).s, x: shelf.x, z: shelf.z - 12 }, shelf.y - 1.97, 60)
  const cairn = find('Ryska')
  stay({ ...before(cairn).s, x: cairn.x + 25 }, cairn.y, 60)
  assert.deepEqual(said, [])
})

test('one that has been stroked purrs, answers and then leaves you in peace', () => {
  const c = find('Volt'), { s, feet } = before(c), { pets, said, stay } = town(8)
  stay(s, feet, 1)
  assert.ok(pets.pet(s, () => feet))
  assert.equal(pets.stroked, albumIndex(c))
  const before_ = said.length
  stay(s, feet, 4)
  assert.ok(!pets.petting)
  assert.deepEqual(said.slice(before_).map(w => w.kind), ['trill'])
  stay(s, feet, 55)
  assert.equal(said.length, before_ + 1)
})
// Friends know a cat by its number: the locals, the visitors, Nyusha, and then these.
const albumIndex = c => 18 + hiders.indexOf(c)

test('friends hear the same call, and a page that does not know them is not troubled', () => {
  const c = find('Vintik'), { s, feet } = before(c), host = town(4), guest = town(6)
  const news = []
  for (let t = 0; t < 40; t += tick) {
    host.at.feet = guest.at.feet = feet
    host.pets.step(s, tick, [{ slot: 1, x: s.x + 1, z: s.z, y: feet, pet: null }], true)
    host.said.push(...host.pets.words.map(w => ({ ...w })))
    if (host.pets.stirred) for (const text of host.pets.news(true)) {
      const list = readCats(text)
      assert.ok(list, text)
      news.push(...list)
      guest.pets.hear(list, s)
    }
    guest.pets.step(s, tick, [{ slot: 0, x: s.x + 1, z: s.z, y: feet, pet: null }], false)
    guest.said.push(...guest.pets.words.map(w => ({ ...w })))
  }
  assert.ok(host.said.length >= 1)
  assert.deepEqual(guest.said.map(w => [w.kind, w.take, w.x]), host.said.map(w => [w.kind, w.take, w.x]))
  assert.ok(news.some(([i]) => i === albumIndex(c)))
  assert.doesNotThrow(() => guest.pets.hear([[39, 0, 0, 0, 5, 0, 0]], s))
  // A friend strokes one of them, and it is seen here too.
  host.pets.step(s, tick, [{ slot: 1, x: s.x, z: s.z, y: feet, pet: albumIndex(c) }], true)
  assert.deepEqual(host.pets.at(albumIndex(c)), { x: c.x, y: heightOf(c) + .36, z: c.z })
})

test('finding them is worth something, and finding everybody most of all', () => {
  const won = [], bag = pocket(id => won.push(id), () => ({ getItem: () => null, setItem() {} }))
  bag.petCat(hiders[0].name)
  assert.deepEqual(won, ['pet', 'peek'])
  assert.deepEqual(bag.progress('hiders'), [1, 9])
  for (const c of hiders) bag.petCat(c.name)
  assert.deepEqual(won, ['pet', 'peek', 'hiders'])
  for (const c of albumCats) bag.petCat(c.name)
  assert.deepEqual(won, ['pet', 'peek', 'hiders', 'cats', 'visitors', 'allCats'])
  assert.deepEqual([goals.hiders, goals.allCats], [hiders.length, albumCats.length])
  assert.ok(badges.allCats[2].includes(String(albumCats.length)) && badges.hiders[2].includes(String(hiders.length)))
})

test('nobody sits down on a cat', () => {
  const inTrain = find('Zaychik'), { s: s1, player: p1 } = visitor(inTrain.x + 1.1 * sin(inTrain.heading), inTrain.z + 1.1 * cos(inTrain.heading), 0, { sitting })
  let seat
  for (let k = 0; k < 24; k++) {
    s1.yaw = k * PI / 12
    const at = p1.seatAction()
    if (!at) continue
    seat ??= at
    assert.ok(hypot(at.x - inTrain.x, at.z - inTrain.z) > .42, `${hypot(at.x - inTrain.x, at.z - inTrain.z)} m`)
  }
  assert.ok(seat)
  const log = find('Ugolyok'), { s, player } = visitor(log.x + .9 * sin(log.heading), log.z + .9 * cos(log.heading), log.heading, { sitting })
  const beside = player.seatAction()
  assert.ok(beside && hypot(beside.x - log.x, beside.z - log.z) > .5 && hypot(beside.x - log.x, beside.z - log.z) < 1.6, JSON.stringify([beside, s.x, s.z]))
})
