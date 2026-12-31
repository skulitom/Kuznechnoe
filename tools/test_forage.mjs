// Wild berries, burdock and dandelions: picking, eating, throwing, blowing.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import * as T from 'three'
import { blueberryPatches, burdockStands, clearPatches, crops, cropAt, dandelionPatches, dryBurs, findIds, findOrder, finds, handful, isFind, mouthful, raspberryPatches, ripe, strawberryPatches, wildSpots } from '../src/foragePlan.js'
import { blowTime, breathAt, breathFor, dandelionPlay, fluffLeft, inPuff, maxSeeds, puffs, readBlow } from '../src/dandelion.js'
import { clockModel, forageShapes, part } from '../src/forageModel.js'
import { findsHand } from '../src/carryHand.js'
import { bodyParts, eatTime, foragePlay, foragePosition, looseLife, maxWorn, readBur, readStick, readWorn, throwTime, wornLife, writeStick, writeWorn } from '../src/forage.js'
import { forageView } from '../src/forageView.js'
import { forageLevel, forageSound, forageSounds, glassSounds } from '../src/forageSound.js'
import { readTown } from './townData.mjs'
import { footing } from '../src/footing.js'
import { heldItem, pocket } from '../src/pocket.js'
import { quickItems } from '../src/items.js'
import { snowPlay } from '../src/snowPlay.js'
import { staffClothes } from '../src/staffPlan.js'
import { inShop } from '../src/marketPlan.js'
import { atShop } from '../src/shopPlan.js'
import { trailWalker } from '../src/trailWalker.js'
import { invitation, position, readPosition, walkParty } from '../src/walkParty.js'
import { bounds } from '../src/walk.js'
import { play as gameMode } from '../src/gameMode.js'

const none = () => null
const berry = { kind: 'strawberry', x: 0, z: -1.2, y: 7, size: 1, seed: .4, yaw: 0, crop: 0b111 }
const bush = { kind: 'burdock', x: 0, z: -1.6, y: 7, size: 1, seed: .4, yaw: 0, crop: (1 << crops.burdock.most) - 1 }
const clock = { kind: 'dandelion', x: 0, z: -1.2, y: 7, size: 1, seed: .4, yaw: 0, crop: 0b111 }
const low = { kind: 'blueberry', x: 0, z: -1.2, y: 7, size: 1, seed: .4, yaw: 0, crop: 0b111111 }
const cane = { kind: 'raspberry', x: 0, z: -1.4, y: 7, size: 1, seed: .4, yaw: 0, crop: 0b1111 }

test('the hand reaches the height of the fruit and follows the size of the plant', () => {
  for (const [plant, above] of [[berry, .11], [cane, .91], [{ ...cane, size: 1.5 }, 1.365], [{ ...berry, kind: 'apple' }, 0]]) {
    const at = foragePosition(plant)
    assert.deepEqual([at.x, at.z], [plant.x, plant.z])
    assert.ok(Math.abs(at.y - plant.y - above) < 1e-6)
  }
})

function gatherer({ season = 1, plants = [berry, bush], wall = () => false, lake = none, chance = .9, ...more } = {}) {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: .9, crouch: 0, jump: 0, bob: 0, season }
  const player = { surface: () => 7, snowBlocked: wall, waterAt: lake, velocity: () => ({ x: 0, z: 0 }), climbing: false }
  const heard = [], sent = [], stuck = []
  const play = foragePlay({ s, player, plants, random: () => chance, sound: kind => heard.push(kind),
    send: shot => sent.push(shot), stick: (...hit) => stuck.push(hit), ...more })
  const run = seconds => { for (let t = 0; t < seconds - 1e-9; t += 1 / 60) play.step(1 / 60) }
  return { s, player, play, heard, sent, stuck, run }
}
// Look at a point on the way ahead.
const canvas = t => {
  const pen = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true })
  globalThis.document = { createElement: () => ({ getContext: () => pen }) }
  globalThis.Path2D ??= class { constructor() { return pen } }
  t.after(() => { delete globalThis.document })
}
const lookAt = (s, p, y) => {
  s.yaw = Math.atan2(s.x - p.x, s.z - p.z)
  s.pitch = Math.atan2(7 + 1.7 - y, Math.hypot(p.x - s.x, p.z - s.z))
}

test('every patch grows on open ground that can be reached', () => {
  const under = footing(readTown())
  const plants = wildSpots()
  assert.ok(strawberryPatches.length > 60 && burdockStands.length > 50 && dandelionPatches.length > 100 && blueberryPatches.length > 90 && raspberryPatches.length > 80)
  assert.deepEqual(plants, wildSpots(), 'the same for everyone')
  const hard = new Map()
  for (const p of plants) {
    assert.ok(p.x > bounds.west + 2 && p.x < bounds.east - 2 && p.z > bounds.north + 2 && p.z < bounds.south - 2, `${p.kind} ${p.x} ${p.z}`)
    assert.ok(p.crop > 0 && p.crop < 1 << crops[p.kind].most)
    assert.ok(p.crop >= 1 << crops[p.kind].bunch * (crops[p.kind].least ?? 1) - 1, 'always worth stopping for')
    const ground = under({ x: p.x, z: p.z, season: 1 })
    if (!['grass', 'litter', 'earth'].includes(ground)) hard.set(ground, [...hard.get(ground) ?? [], [p.kind, Math.round(p.x), Math.round(p.z)]])
  }
  assert.deepEqual([...hard], [])
  for (const [list, gap] of [[strawberryPatches, 8], [burdockStands, 8], [dandelionPatches, 30], [blueberryPatches, 40], [raspberryPatches, 50]])
    list.forEach(([x, z], i) => list.slice(i + 1).forEach(([a, b]) => assert.ok(Math.hypot(x - a, z - b) > gap, `${x} ${z}`)))
  // Different plants do not grow through each other.
  const all = [strawberryPatches, burdockStands, dandelionPatches, blueberryPatches, raspberryPatches]
  for (const list of [blueberryPatches, raspberryPatches])
    for (const [x, z] of list)
      for (const other of all) if (other !== list) assert.ok(other.every(([a, b]) => Math.hypot(x - a, z - b) > 4), `${x} ${z}`)
  assert.ok(wildSpots((x, z, kind) => kind === 'burdock').every(p => p.kind === 'burdock'))
})

test('tall grass makes way for a patch and the rest stays', () => {
  const [x, z] = strawberryPatches[0], rows = [x, 5, z, .5, x + .3, 5, z, .1, x + 30, 5, z, .5]
  clearPatches(rows)
  assert.deepEqual(rows, [x + .3, 5, z, .1, x + 30, 5, z, .5])
})

test('a burdock bears as many heads as can be picked from it', () => {
  const heads = new Set(), { array } = forageShapes.burdock().attributes.part
  for (let i = 0; i < array.length; i += 2) if (array[i] === part.fruit) heads.add(array[i + 1])
  assert.equal(heads.size, crops.burdock.most)
  assert.equal(Math.max(...heads), crops.burdock.most - 1)
})

test('each plant has its season', () => {
  assert.deepEqual([0, 1, 2, 3].map(n => cropAt('strawberry', n)), [false, true, false, false])
  assert.deepEqual([0, 1, 2, 3].map(n => cropAt('raspberry', n)), [false, true, false, false])
  assert.deepEqual([0, 1, 2, 3].map(n => cropAt('blueberry', n)), [false, true, true, false])
  assert.deepEqual([0, 1, 2, 3].map(n => cropAt('lingonberry', n)), [false, false, true, false])
  assert.deepEqual([0, 1, 2, 3].map(n => cropAt('burdock', n)), [false, true, true, true])
  assert.deepEqual([0, 1, 2, 3].map(n => cropAt('dandelion', n)), [true, true, false, false])
  // Only the first head of a plant has gone to seed in spring.
  assert.deepEqual([0, 1, 2, 3].map(n => ripe(clock, n)), [1, 0b111, 0, 0])
  assert.deepEqual([1, 2, 3].map(dryBurs), [false, true, true])
  for (const season of [0, 1, 2, 3]) {
    const { s, play } = gatherer({ season })
    lookAt(s, berry, 7.1)
    assert.equal(play.target()?.kind === 'strawberry', season === 1)
    lookAt(s, bush, 8)
    assert.equal(play.target()?.kind === 'burdock', season > 0)
  }
})

test('turning checks the ground once and only tests obstructions for a better aim', () => {
  let reads = 0, open = false
  const blocked = { ...berry }, gate = { ...berry, reachable: () => open }
  const beside = { ...berry, x: .08 }, tied = { ...beside }, back = { ...berry, z: 1.2 }
  const checked = [], plants = [blocked, gate, beside, tied, back]
  const { s, player, play } = gatherer({ plants, behind: (eye, p) => {
    checked.push(p)
    return p === blocked
  } })
  player.surface = () => { reads++; return 7 }
  lookAt(s, berry, 7.1)
  assert.equal(play.target(), beside)
  assert.deepEqual(checked, [blocked, gate, beside])
  assert.equal(reads, 1)
  checked.length = 0
  open = true
  assert.equal(play.target(), gate)
  assert.deepEqual(checked, [blocked, gate])
  checked.length = 0
  s.yaw += Math.PI
  assert.equal(play.target(), back)
  assert.deepEqual(checked, [back])
  assert.equal(reads, 3)
  // All out of reach, then unripe, then below a jumper.
  s.x = 4
  assert.equal(play.target(), undefined)
  s.x = 0
  s.season = 3
  assert.equal(play.target(), undefined)
  s.season = 1
  s.jump = .2
  assert.equal(play.target(), undefined)
  assert.equal(reads, 3)
})

test('berries are picked one at a time, eaten, and grow back', () => {
  const tasted = []
  const { s, play, heard, run } = gatherer({ plants: [berry], tasted: id => tasted.push(id) })
  lookAt(s, berry, 7.1)
  for (let i = 1; i <= 3; i++) {
    assert.equal(play.pick(), 'berries')
    assert.equal(s.berries, i)
  }
  assert.equal(play.target(), undefined, 'picked clean')
  assert.equal(play.pick(), undefined)
  assert.equal(play.use(), undefined, 'nothing in hand yet')
  s.finds = 'berries'
  assert.ok(play.use())
  assert.equal(play.use(), undefined, 'one at a time')
  run(eatTime + .1)
  assert.equal(s.berries, 2)
  assert.deepEqual(heard, ['pluck', 'pluck', 'pluck', 'munch'])
  assert.deepEqual(tasted, ['berries'])
  run(crops.strawberry.regrow)
  assert.equal(play.target(), undefined, 'not while someone stands beside it')
  s.x = 30
  run(1)
  s.x = 0
  run(.1)
  assert.equal(play.target(), berry)
})

test('blueberries come and go three at a time, raspberries one by one', () => {
  const { s, play, run } = gatherer({ plants: [low, cane] })
  lookAt(s, low, 7.2)
  assert.equal(play.target(), low, 'the low bush, not the canes behind it')
  assert.equal(play.pick(), 'blueberries')
  assert.equal(play.pick(), 'blueberries')
  assert.equal(s.blueberries, 6)
  lookAt(s, cane, 7.95)
  assert.equal(play.target(), cane)
  for (let i = 1; i <= 4; i++) {
    assert.equal(play.pick(), 'raspberries')
    assert.equal(s.raspberries, i)
  }
  assert.equal(play.pick(), undefined)
  s.finds = 'blueberries'
  s.blueberries = 5
  assert.ok(play.use())
  // What is in the mouth stays what it was when the hand changes.
  run(.1)
  s.finds = 'raspberries'
  assert.equal(play.use(), undefined)
  run(eatTime)
  assert.deepEqual([s.blueberries, s.raspberries], [2, 4])
  s.finds = 'blueberries'
  assert.ok(play.use())
  run(eatTime + .1)
  assert.equal(s.blueberries, 0, 'the last two together')
  assert.equal(play.use(), undefined)
  s.finds = 'raspberries'
  assert.ok(play.use())
  run(eatTime + .1)
  assert.equal(s.raspberries, 3)
  assert.equal(play.status().eaten, 3)
  assert.deepEqual([s.berries, s.burs, s.clocks], [0, 0, 0])
})

test('everything gathered has a place in the hand and in the backpack', t => {
  canvas(t)
  assert.deepEqual([...findOrder].sort(), [...findIds].sort())
  // Friends on an earlier version know the first three by these numbers.
  assert.deepEqual(findIds.slice(0, 3), ['berries', 'burs', 'clocks'])
  // Mushrooms, apples and radio parts go in with the food, and nobody picks nettles.
  for (const kind in crops) if (!['mushroom', 'apple', 'part', 'nettle'].includes(kind)) assert.ok(isFind(finds[kind]) && handful[finds[kind]] > 0)
  for (const id in mouthful) assert.equal(handful[id] % mouthful[id], 0)
  for (const id of ['berries', 'blueberries', 'raspberries', 'lingonberries', 'burs']) {
    const hand = findsHand(id), shown = count => {
      hand.userData.show(count, false)
      let n = 0
      hand.traverseVisible(o => { n += o.isMesh ? 1 : 0 })
      return n
    }
    const empty = shown(0)
    // One bur lies on the thumb and the fist keeps two. The bar has their number.
    const most = id === 'burs' ? 3 : 99
    for (const n of [1, 2, 3, 5]) assert.equal(shown(n), empty + Math.min(n, most), id)
    assert.ok(shown(handful[id]) >= empty + Math.min(5, most))
  }
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, jump: 0, immersion: 0, season: 1, eating: .1 }
  const player = { surface: () => 7, climbing: false, onRoof: false }
  for (const id of findIds) {
    const seen = readPosition(JSON.stringify(position({ ...s, finds: id }, player)))
    assert.equal(seen.finds, id)
    assert.equal(seen.eating, true)
  }
})

test('you can carry a lot, and it stays in the season it came from', () => {
  const { s, play } = gatherer()
  lookAt(s, bush, 8)
  for (let i = 0; i < 4; i++) assert.equal(play.pick(), 'burs')
  assert.equal(s.burs, crops.burdock.most)
  assert.equal(play.target(), undefined)
  lookAt(s, berry, 7.1)
  s.berries = handful.berries
  assert.equal(play.pick(), 'full')
  assert.equal(s.berries, handful.berries)
  assert.equal(s.burDry, false)
  s.season = 2
  s.burs = 0
  play.step(1 / 60)
  lookAt(s, bush, 8)
  assert.equal(play.pick(), 'burs')
  assert.equal(s.burDry, true)
})

test('a thrown bur drops where it lands, floats, and is gone in the end', () => {
  const { s, play, sent, heard, run } = gatherer({ plants: [] })
  s.finds = 'burs'
  s.burs = 3
  s.pitch = 0
  assert.ok(play.use())
  assert.equal(play.use(), undefined, 'the arm is still moving')
  assert.equal(s.burs, 2)
  assert.ok(readBur(JSON.stringify(sent[0])))
  run(2)
  const [bur] = play.loose
  assert.ok(bur.rest && Math.abs(bur.y - 7.02) < .02 && bur.z < -4 && bur.z > -9, JSON.stringify(bur))
  assert.deepEqual(heard, ['toss', 'patter'])
  run(looseLife)
  assert.equal(play.loose.length, 0)
  const pond = gatherer({ plants: [], lake: () => ({ level: 7.6 }) })
  Object.assign(pond.s, { finds: 'burs', burs: 1, pitch: 0 })
  pond.play.use()
  pond.run(2)
  assert.equal(pond.play.loose[0].y, 7.6)
  const fence = gatherer({ plants: [], wall: (x, y, z) => z < -2 })
  Object.assign(fence.s, { finds: 'burs', burs: 1, pitch: 0 })
  fence.play.use()
  fence.run(2)
  assert.ok(fence.play.loose[0].z >= -2)
})

test('burs hold on to a friend’s clothes, at the point where they land', t => {
  canvas(t)
  const avatar = trailWalker(true)
  const scene = new T.Scene()
  scene.add(avatar.root)
  const friend = { slot: 1, x: 0, z: -4, y: 7, yaw: Math.PI, pitch: 0, crouch: 0, depth: 0 }
  avatar.update(friend, 1 / 60, 1, { x: 0, z: 0, y: 7 }, true)
  const { s, play, stuck, run } = gatherer({ plants: [], friends: () => [friend], touch: (_, p) => avatar.touch(p) })
  Object.assign(s, { finds: 'burs', burs: 8, pitch: .06 })
  for (let i = 0; i < 4; i++) {
    play.use()
    run(1)
    s.pitch += .07
  }
  assert.equal(stuck.length, 4)
  assert.equal(play.loose.length, 0)
  for (const [to, bur, seed] of stuck) {
    assert.equal(to, 1)
    const read = readStick(writeStick(to, bur, seed))
    assert.ok(read && read.bur.part === bur.part && Math.abs(read.bur.y - bur.y) < .006)
  }
  s.yaw = .5
  play.use()
  run(1)
  assert.equal(stuck.length, 4, 'a miss lands on the ground')
  assert.equal(play.loose.length, 1)
  const count = () => { let n = 0; avatar.root.traverse(o => { n += o.isMesh ? 1 : 0 }); return n }
  const bare = count()
  avatar.wear(stuck.map(([, bur]) => bur))
  assert.equal(count(), bare + 4)
  avatar.wear()
  assert.equal(count(), bare)
})

test('shop staff wear them too, on the right floor', () => {
  const staff = staffClothes()
  assert.ok(staff.length > 1)
  assert.ok(atShop(staff[0].x, staff[0].z))
  assert.ok(staff.slice(1).every(c => inShop(c.x, c.z)))
  for (const upper of [true, false]) {
    const { s, play, run } = gatherer({ plants: [], clothes: [{ x: 0, z: -3, r: .27, low: .55, high: 1.42, upper: true }] })
    Object.assign(s, { finds: 'burs', burs: 1, pitch: .1, sunUpper: upper })
    play.use()
    run(1)
    assert.equal(!!play.loose[0].cloth, upper)
  }
  // Behind a counter that nobody can walk through.
  const till = gatherer({ plants: [], wall: (x, y, z) => z < -1.4, clothes: [{ x: 0, z: -3, r: .27, low: .55, high: 1.42 }] })
  Object.assign(till.s, { finds: 'burs', burs: 2, pitch: .1 })
  till.play.use()
  till.run(1)
  assert.ok(till.play.loose[0].cloth)
  till.s.yaw = .35
  till.play.use()
  till.run(2)
  const missed = till.play.loose[1]
  assert.ok(missed.rest && !missed.cloth && missed.y < 7.1 && missed.z > -6, JSON.stringify(missed))
})

test('burs on your own clothes come off into your hand, wash off, or fall off', () => {
  const { s, play, run } = gatherer({ plants: [] })
  const bur = { part: 0, x: .1, y: .3, z: -.15, dry: true }
  for (let i = 0; i < maxWorn + 4; i++) play.wear(bur, i)
  assert.equal(s.worn.length, maxWorn)
  s.worn = s.worn.slice(0, 3)
  assert.equal(play.pullOff(), 3)
  assert.equal(s.burs, 3)
  assert.equal(s.burDry, true)
  assert.equal(play.pullOff(), undefined)
  play.wear(bur, 1)
  s.swimming = true
  run(.1)
  assert.equal(s.worn.length, 0)
  s.swimming = false
  play.wear(bur, 1)
  run(wornLife + 1)
  assert.equal(s.worn.length, 0)
})

test('walking through burdock catches a bur once per visit', () => {
  let caught = 0
  const { s, run } = gatherer({ plants: [bush], chance: .3, onCaught: () => caught++ })
  run(.2)
  assert.equal(caught, 0)
  s.z = -1.5
  run(1)
  assert.equal(caught, 1)
  assert.equal(s.worn.length, 1)
  assert.ok(readWorn(writeWorn(s.worn)))
  s.z = 2
  run(.2)
  s.z = -1.5
  run(.2)
  assert.equal(caught, 2)
  const spring = gatherer({ season: 0, plants: [bush], chance: .3 })
  spring.s.z = -1.5
  spring.run(1)
  assert.equal(spring.s.worn.length, 0)
})

test('crossing the centre of burdock snags once, whether or not the edge caught a bur', t => {
  gameMode('tuesday')
  t.after(() => gameMode('explore'))
  for (const chance of [.3, .9]) {
    let snarls = 0, freed = 0
    const { s, play, run } = gatherer({ plants: [bush], chance,
      onSnag() { s.entangled = 10; snarls++ },
      onFreed() { s.entangled = 0; freed++ },
    })
    s.z = bush.z + .4
    run(.1)
    assert.equal(s.worn.length, chance < .6 ? 1 : 0)
    assert.equal(snarls, 0)
    s.z = bush.z + .2
    run(.1)
    assert.equal(snarls, 1)
    assert.equal(play.taken(bush), 1)
    assert.equal(play.pullOff(), 1)
    assert.equal(freed, 1)
    s.z = bush.z - .1
    run(.1)
    assert.equal(snarls, 1)
    s.z = 0
    run(.1)
    s.z = bush.z
    run(.1)
    assert.equal(snarls, 2)
    s.swimming = true
    run(.1)
    assert.equal(s.worn.length, 0)
    assert.equal(freed, 2)
    s.entangled = 5
    run(.1)
    assert.equal(freed, 3, 'a swim also clears a restored tangle')
  }
})

test('burdock cannot snare explorers, airborne walkers, map arrivals or friends hit by thrown burs', t => {
  const explore = gatherer({ plants: [bush], onSnag: assert.fail })
  explore.s.z = bush.z
  explore.run(.1)
  gameMode('tuesday')
  t.after(() => gameMode('explore'))
  for (const extra of [{ jump: 1 }, { season: 0 }, { onShoulders: true }, { ride: {} }]) {
    const { s, run } = gatherer({ plants: [bush], onSnag: assert.fail })
    Object.assign(s, { z: bush.z }, extra)
    run(.1)
  }
  const { s, play, run } = gatherer({ plants: [bush], onSnag: assert.fail })
  play.wear({ part: 0, x: .1, y: .3, z: -.15, dry: true }, 1)
  s.z = 20
  run(.1)
  s.z = bush.z
  run(.1)
})

test('a handful goes in the hand like any other item', () => {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, jump: 0, immersion: 0, season: 1, berries: 2, burs: 1 }
  const bag = pocket(undefined, none)
  assert.deepEqual(quickItems(s, bag).map(i => [i.slot, i.key]), [['berries', '1'], ['burs', '2']])
  assert.ok(isFind('burs') && !isFind('rockets'))
  const player = { surface: () => 7, snowBlocked: () => false, waterAt: none, velocity: () => ({ x: 0, z: 0 }), climbing: false, onRoof: false }
  const snow = snowPlay(s, player)
  snow.takeInHand('berries')
  assert.equal(heldItem(s), 'berries')
  s.eating = .2
  assert.deepEqual((({ finds, eating, dry }) => ({ finds, eating, dry }))(readPosition(JSON.stringify(position(s, player)))), { finds: 'berries', eating: true, dry: undefined })
  Object.assign(s, { finds: 'burs', burDry: true, eating: eatTime })
  assert.deepEqual((({ finds, eating, dry }) => ({ finds, eating, dry }))(readPosition(JSON.stringify(position(s, player)))), { finds: 'burs', eating: undefined, dry: true })
  assert.equal(readPosition(JSON.stringify({ ...position(s, player), finds: 9 })).finds, undefined)
  snow.takeInHand(null)
  assert.ok(!heldItem(s))
})

function blower({ lake = none, wall = () => false, ...more } = {}) {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, jump: 0, bob: 0, season: 1, finds: 'clocks', clocks: 2, weather: 'clear' }
  const player = { surface: () => 7, snowBlocked: wall, waterAt: lake, climbing: false }
  const heard = [], sent = [], clung = [], dusted = []
  const play = dandelionPlay({ s, player, random: () => .37, sound: kind => heard.push(kind), send: shot => sent.push(shot),
    cling: (slot, hit) => clung.push([slot, hit]), onDusted: slot => dusted.push(slot), ...more })
  const run = seconds => { for (let t = 0; t < seconds - 1e-9; t += 1 / 60) play.step(1 / 60) }
  return { s, player, play, heard, sent, clung, dusted, run }
}
const middle = seeds => ['x', 'y', 'z'].map(k => seeds.reduce((a, b) => a + b[k], 0) / seeds.length)

test('dandelions are picked, and two puffs strip one clock', () => {
  const picker = gatherer({ plants: [clock], blow: () => 'puff' })
  lookAt(picker.s, clock, 7.25)
  for (let i = 0; i < 3; i++) assert.equal(picker.play.pick(), 'clocks')
  assert.equal(picker.play.pick(), undefined)
  assert.equal(picker.s.clocks, 3)
  picker.s.finds = 'clocks'
  assert.equal(picker.play.use(), 'puff')
  const spring = gatherer({ season: 0, plants: [clock] })
  lookAt(spring.s, clock, 7.25)
  assert.equal(spring.play.pick(), 'clocks')
  assert.equal(spring.play.pick(), undefined, 'the others are still yellow')

  const { s, play, sent, heard, run } = blower()
  assert.ok(play.blow())
  assert.equal(play.blow(), undefined, 'one breath at a time')
  assert.equal(play.seeds.length, 0)
  run(breathAt + .02)
  assert.equal(play.seeds.length, inPuff[puffs])
  assert.ok(readBlow(JSON.stringify(sent[0])))
  run(blowTime)
  assert.equal(s.clocks, 2)
  assert.equal(s.fluff, 1)
  assert.ok(play.blow())
  run(blowTime + .1)
  assert.equal(s.clocks, 1)
  assert.equal(s.fluff, puffs, 'the next one is whole')
  assert.deepEqual(heard, ['breath', 'breath'])
  assert.equal(sent.length, 2)
  s.finds = null
  assert.equal(play.blow(), undefined)
  // Put away before the breath: nothing leaves.
  s.finds = 'clocks'
  play.blow()
  s.finds = null
  run(1)
  assert.equal(sent.length, 2)
})

test('the head empties while the breath lasts', () => {
  const clock = clockModel()
  let last = 2
  for (const [left, age] of [[2, undefined], [1, 0], [1, breathAt], [1, breathAt + breathFor / 2], [1, blowTime], [0, breathAt + breathFor / 2], [0, blowTime - .01]]) {
    const f = fluffLeft(left, age)
    assert.ok(f >= 0 && f <= 1 && f <= last, `${left} ${age} ${f}`)
    last = f
    clock.userData.show(f, 3)
  }
  assert.equal(last, 0)
})

test('seeds go where the player looks, then ride the wind and come down', () => {
  for (const [yaw, pitch] of [[0, 0], [1.2, -.4], [-2.5, .3]]) {
    const { s, play, run } = blower()
    Object.assign(s, { yaw, pitch })
    play.blow()
    run(breathAt + 1)
    const [x, y, z] = middle(play.seeds), far = Math.hypot(x, y - 8.7, z)
    assert.ok(far > 1 && far < 5, `${far}`)
    const c = Math.cos(pitch), along = (-Math.sin(yaw) * c * x - Math.sin(pitch) * (y - 8.7) - Math.cos(yaw) * c * z) / far
    assert.ok(along > .85, `${yaw} ${pitch}: ${along}`)
    run(12)
    assert.ok(middle(play.seeds)[0] > x + 2, 'carried off by the wind')
    run(20)
    assert.equal(play.seeds.length, 0)
  }
  // No wind in a room, and walls keep them in.
  const room = blower({ inside: () => true, wall: (x, y, z) => z < -2 })
  room.play.blow()
  room.run(8)
  assert.ok(room.play.seeds.length)
  assert.ok(room.play.seeds.every(b => b.z >= -2.05 && Math.abs(b.x) < 2.5 && b.y >= 7), JSON.stringify(middle(room.play.seeds)))
  const rain = blower(), dry = blower()
  rain.s.weather = 'rain'
  for (const b of [rain, dry]) { b.play.blow(); b.run(5) }
  assert.ok(middle(rain.play.seeds)[1] < middle(dry.play.seeds)[1] - .4, 'rain knocks them down')
  const lake = blower({ lake: () => ({ level: 7.5 }) })
  lake.s.weather = 'rain'
  lake.play.blow()
  lake.run(9)
  assert.ok(lake.play.seeds.every(b => b.y >= 7.5))
  // Many players blowing at once stay within the drawn number.
  for (let i = 0; i < 12; i++) lake.play.receive({ x: 0, y: 9, z: 0, yaw: i, pitch: 0, n: 2, seed: i, at: 0 }, 1)
  assert.ok(lake.play.seeds.length <= maxSeeds)
})

test('fluff catches on a friend, and the friend is told once', t => {
  canvas(t)
  const avatar = trailWalker(true), scene = new T.Scene()
  scene.add(avatar.root)
  const friend = { slot: 1, x: 0, z: -1.9, y: 7, yaw: Math.PI, pitch: 0, crouch: 0, depth: 0 }
  avatar.update(friend, 1 / 60, 1, { x: 0, z: 0, y: 7 }, true)
  const giver = blower({ friends: () => [friend], touch: (_, p) => avatar.touch(p) })
  giver.s.pitch = .12
  giver.play.blow()
  giver.run(4)
  assert.ok(giver.clung.length > 3, `${giver.clung.length}`)
  assert.ok(giver.clung.every(([slot, hit]) => slot === 1 && hit.part >= 0 && hit.part < bodyParts))
  assert.deepEqual(giver.dusted, [])
  const count = () => { let n = 0; avatar.root.traverse(o => { n += o.isMesh ? 1 : 0 }); return n }
  const bare = count()
  for (let i = 0; i < 30; i++) avatar.fluff(giver.clung[i % giver.clung.length][1])
  assert.ok(count() > bare && count() <= bare + 18)
  for (let i = 0; i < 20; i++) avatar.update(friend, 1, 1, { x: 0, z: 0, y: 7 }, true)
  assert.equal(count(), bare, 'it blows away again')
  avatar.fluff(giver.clung[0][1])
  avatar.update(null)
  avatar.update(friend, 1 / 60, 1, { x: 0, z: 0, y: 7 }, true)
  assert.equal(count(), bare, 'a new visitor does not inherit the seeds')
  // The same puff from the other side.
  const taker = blower()
  Object.assign(taker.s, { x: friend.x, z: friend.z, yaw: Math.PI, finds: null })
  taker.play.receive(giver.sent[0], 0)
  taker.run(4)
  assert.deepEqual(taker.dusted, [0])
  taker.run(5)
  const aside = blower()
  Object.assign(aside.s, { x: 1.4, z: -1.2, finds: null })
  aside.play.receive(giver.sent[0], 0)
  aside.run(9)
  assert.deepEqual(aside.dusted, [], 'it was not meant for someone at the side')
  const eye = [taker.s.x, 8.7, taker.s.z]
  assert.ok(taker.play.seeds.every(b => Math.hypot(b.x - eye[0], b.y - eye[1], b.z - eye[2]) > .08), 'none in the eye')
})

test('messages about dandelions are checked', () => {
  const shot = { x: 100, y: 8, z: 0, yaw: 1, pitch: .2, n: 2, seed: 9, at: 1000 }
  assert.deepEqual(readBlow(JSON.stringify(shot)), shot)
  for (const bad of [{ x: 1e9 }, { y: null }, { pitch: 9 }, { n: 0 }, { n: 3 }, { n: 1.5 }, { seed: -1 }, { at: 'now' }]) assert.equal(readBlow(JSON.stringify({ ...shot, ...bad })), undefined, JSON.stringify(bad))
  for (const bad of ['', 'null', '[]', 'nonsense']) assert.equal(readBlow(bad), undefined)
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, jump: 0, immersion: 0, season: 1, finds: 'clocks', clocks: 1, fluff: 1, blowing: .3 }
  const player = { surface: () => 7, climbing: false, onRoof: false }
  const seen = readPosition(JSON.stringify(position(s, player)))
  assert.deepEqual([seen.finds, seen.fluff, seen.blowing], ['clocks', 1, true])
  assert.equal(readPosition(JSON.stringify({ ...position(s, player), fluff: 9 })).fluff, undefined)
})

test('messages about burs are checked', () => {
  const shot = { x: 100, y: 8, z: 0, vx: 0, vy: 3, vz: -9, dry: 1, seed: 9, at: 1000 }
  assert.deepEqual(readBur(JSON.stringify(shot)), shot)
  for (const bad of [{ x: 1e9 }, { y: null }, { vx: 90 }, { dry: 2 }, { seed: -1 }, { at: 1.5 }]) assert.equal(readBur(JSON.stringify({ ...shot, ...bad })), undefined, JSON.stringify(bad))
  assert.equal(readBur('nonsense'), undefined)
  assert.equal(readBur('null'), undefined)
  const all = Array.from({ length: maxWorn + 3 }, (_, i) => ({ part: i % bodyParts, x: -.2034, y: -.2756, z: -.1561, dry: true }))
  const text = writeWorn(all)
  assert.ok(('from 3 worn ' + text).length <= 440)
  assert.equal(readWorn(text).length, maxWorn)
  assert.deepEqual(readWorn('[]'), [])
  for (const bad of ['', '{}', 'null', '[1]', '[[1,2,3,4]]', '[[99,1,1,1,0]]', '[[1,900,1,1,0]]', '[[1,1,1,1,7]]', JSON.stringify(Array(maxWorn + 1).fill([0, 1, 1, 1, 0]))])
    assert.equal(readWorn(bad), undefined, bad)
  assert.deepEqual(readStick('2 77 [1,2,-3,4,0]'), { to: 2, seed: 77, bur: { part: 1, x: .02, y: -.03, z: .04, dry: false } })
  for (const bad of ['', '7 1 [1,2,3,4,0]', '1 99999999999 [1,2,3,4,0]', '1 5 [1,2,3,4,0]x', '1 5 [1,,,,,,,,0]', '1 5 [1,2,-,4,0]', '1 5 [99,2,3,4,0]']) assert.equal(readStick(bad), undefined, bad)
})

function connection() {
  const c = new EventEmitter()
  return Object.assign(c, { serialization: 'raw', open: true, out: [], send: m => c.out.push(m), close() {} })
}
const base = { x: 100, y: 7, z: 0, yaw: 0, pitch: 0, crouch: 0, depth: 0, upper: false, roof: false, jumping: false, swimming: false, climbing: false }

test('a delayed hit cannot put a picked bur back on a coat, and separate throws still count', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 5000 })
  const { play, s } = gatherer({ plants: [] })
  const peer = Object.assign(new EventEmitter(), { destroy() {} }), throws = [], blows = []
  let token
  const party = walkParty({ makePeer: () => peer, sample: () => base, receive() {},
    changed: (_, code) => { token = code }, onBur: shot => throws.push(shot.seed),
    onStick: hit => play.wear(hit.bur, hit.seed), onBlow: shot => blows.push(shot.seed) })
  t.after(() => party.leave())
  party.start()
  peer.emit('open')
  function join() {
    const c = connection()
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(token).key)
    c.emit('data', JSON.stringify(base))
    return c
  }
  const a = join(), b = join()
  const hit = (c, seed) => c.emit('data', 'stick 0 ' + seed + ' [3,1,1,1,0]')
  const toss = (c, seed) => {
    const at = 9000 + seed * 350
    c.emit('data', 'bur ' + JSON.stringify({ x: 100, y: 8, z: 0, vx: 0, vy: 3, vz: -9, dry: 0, seed, at }))
  }
  toss(a, 1)
  hit(a, 1)
  assert.equal(play.pullOff(), 1)
  t.mock.timers.tick(600)
  hit(a, 1)
  assert.equal(s.worn.length, 0, 'a repeat after the cooldown cannot give another bur')
  toss(a, 2)
  toss(a, 3)
  toss(b, 1)
  assert.deepEqual(throws, [1, 2, 3, 1])
  hit(a, 3) // the shorter throw arrives first
  hit(a, 2)
  hit(b, 1)
  assert.equal(play.pullOff(), 3, 'even if two friends happened to use the same seed')
  assert.equal(s.burs, 4)
  t.mock.timers.tick(800)
  hit(b, 4) // joined while it was flying
  hit(b, 5)
  assert.equal(play.pullOff(), 1, 'unseen throws still obey the arrival limit')
  t.mock.timers.tick(800)
  hit(b, 4)
  assert.equal(s.worn.length, 0)
  for (const seed of [1, 2, 1]) {
    a.emit('data', 'blow ' + JSON.stringify({ x: 100, y: 8, z: 0, yaw: 1, pitch: .2, n: 2, seed, at: 1000 + 1300 * seed }))
  }
  assert.deepEqual(blows, [1, 2])
})

test('the host passes burs on, and late joiners see who is wearing them', async t => {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'], now: 1000 })
  const peer = Object.assign(new EventEmitter(), { open: true, destroyed: false, destroy() {} })
  let token
  const own = [], throws = [], hits = [], dressed = [], blows = []
  const party = walkParty({ makePeer: () => peer, sample: () => base, receive() {}, worn: () => own,
    changed: (_, code) => { token = code ?? token }, onBur: (shot, slot) => throws.push([shot, slot]), onBlow: (shot, slot) => blows.push([shot, slot]),
    onStick: (hit, slot) => hits.push([hit.bur.part, slot]), onWorn: (burs, slot) => dressed.push([slot, burs.length]) })
  await party.start()
  peer.emit('open')
  const worn = c => c.out.filter(m => m.includes('worn '))
  const join = () => {
    const c = connection()
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(token).key)
    t.mock.timers.tick(80)
    assert.deepEqual(worn(c), [], 'too early for them to accept')
    c.emit('data', JSON.stringify(base))
    t.mock.timers.tick(80)
    return c
  }
  const a = join(), b = join()
  const shot = { x: 100, y: 8, z: 0, vx: 0, vy: 3, vz: -9, dry: 0, seed: 9, at: 1000 }
  a.emit('data', 'bur ' + JSON.stringify(shot))
  a.emit('data', 'bur ' + JSON.stringify(shot))
  assert.deepEqual(throws, [[shot, 1]])
  assert.ok(b.out.includes('from 1 bur ' + JSON.stringify(shot)))
  assert.ok(!a.out.some(m => m.includes('bur ')))
  const blow = { x: 100, y: 8, z: 0, yaw: 1, pitch: .2, n: 2, seed: 9, at: 1000 }
  a.emit('data', 'blow ' + JSON.stringify(blow))
  a.emit('data', 'blow ' + JSON.stringify(blow))
  assert.deepEqual(blows, [[blow, 1]])
  assert.equal(b.out.filter(m => m === 'from 1 blow ' + JSON.stringify(blow)).length, 1)
  // Only the player who was hit is told that it stuck to them.
  a.emit('data', 'stick 0 9 [3,1,1,1,0]')
  assert.deepEqual(hits, [[3, 1]])
  t.mock.timers.tick(240)
  a.emit('data', 'stick 2 10 [4,1,1,1,0]')
  assert.equal(hits.length, 1)
  assert.ok(b.out.includes('from 1 stick 2 10 [4,1,1,1,0]'))
  t.mock.timers.tick(240)
  a.emit('data', 'stick 1 11 [4,1,1,1,0]')
  assert.ok(!b.out.some(m => m.includes(' 11 [')), 'nobody hits themselves')
  b.emit('data', 'worn [[4,1,1,1,0]]')
  b.emit('data', 'worn [[4,1,1,1]]')
  assert.deepEqual(dressed, [[2, 1]])
  own.push({ part: 3, x: .01, y: .01, z: .01, dry: false })
  t.mock.timers.tick(160)
  assert.deepEqual(worn(a), ['from 2 worn [[4,1,1,1,0]]', 'worn [[3,1,1,1,0]]'])
  assert.deepEqual(worn(b), ['worn [[3,1,1,1,0]]'])
  const c = join()
  assert.deepEqual(worn(c), ['from 2 worn [[4,1,1,1,0]]', 'worn [[3,1,1,1,0]]'])
  own.length = 0
  t.mock.timers.tick(80)
  assert.equal(worn(c).at(-1), 'worn []')
  party.stickBur(1, { part: 2, x: .1, y: .1, z: 0, dry: true }, 5)
  assert.equal(a.out.at(-1), 'stick 1 5 [2,10,10,0,1]')
  party.leave()
})

test('the drawn plants stay within their buffers in every season', t => {
  canvas(t)
  const scene = new T.Scene(), camera = new T.PerspectiveCamera()
  const plants = wildSpots()
  const view = forageView(scene, camera, plants, () => 7, { value: new T.Vector3() }, { value: 0 }, false)
  assert.ok(plants.every(p => p.y === 7))
  const { play, s, run } = gatherer({ plants })
  let most = 0
  for (const season of [0, 1, 2, 3]) for (const p of plants.filter((_, i) => i % 40 === 0)) {
    s.season = season
    camera.position.set(s.x = p.x + 1, 8.7, s.z = p.z)
    camera.updateMatrixWorld()
    play.receive({ x: p.x, y: 8, z: p.z, vx: 0, vy: 0, vz: 0, dry: season % 2, seed: most, at: 0 })
    run(.1)
    view.draw(play, [{ x: p.x, y: 8, z: p.z, lean: { x: 0, y: 1, z: 0 }, yaw: 1, left: 1, wait: 0 }])
    scene.traverse(o => {
      if (!o.isInstancedMesh) return
      assert.ok(o.count <= o.instanceMatrix.count, 'within its buffer')
      most = Math.max(most, o.count)
    })
  }
  assert.ok(most > 5)
  let marks = 0
  view.stamp(() => marks++)
  assert.ok(marks > 0)
})

test('the small sounds are clean and stay close to where they happen', () => {
  const context = { sampleRate: 48000, createBuffer: (_, length) => { const data = new Float32Array(length); return { length, getChannelData: () => data } } }
  for (const kind of forageSounds) {
    const wave = forageSound(context, kind).getChannelData(0)
    const peak = wave.reduce((a, v) => Math.max(a, Math.abs(v)), 0)
    assert.ok(peak > .5 && peak <= .81, `${kind} ${peak}`)
    assert.ok(Math.abs(wave[0]) < .02 && Math.abs(wave.at(-1)) < .02, kind)
    assert.ok(forageLevel(kind, 0) > forageLevel(kind, 3))
    if (kind === 'whistle') assert.ok(forageLevel(kind, 300) > .01)
    else assert.equal(forageLevel(kind, ({ bell: 200, hoof: 92 })[kind] ?? 40), 0, kind)
  }
  assert.ok(throwTime < 1)
  // A scraped palm is local to the walker. A cow tearing grass carries farther.
  assert.equal(forageLevel('graze', 9), 0)
  assert.ok(forageLevel('grazing', 9) > 0)
  assert.ok(forageLevel('bound', 15) > .025)
  assert.ok(forageLevel('hoof', 36) > .025)
})

test('glass sounds are prepared in slices and an early impact finishes its own buffer just once', () => {
  const buffers = [], context = { createBuffer(_, length) {
    const data = new Float32Array(length), buffer = { getChannelData: () => data }
    buffers.push(buffer)
    return buffer
  } }
  const glass = glassSounds(context), steps = glass.ahead()
  assert.equal(buffers.length, 0)
  assert.ok(!steps.next().done)
  assert.equal(buffers.length, 1)
  const first = buffers[0].getChannelData(0).slice()
  assert.equal(glass.shatter(), buffers[0])
  assert.notDeepEqual(buffers[0].getChannelData(0), first)
  assert.ok([...steps].length > 10)
  assert.equal(buffers.length, 2)
  const ready = buffers[1].getChannelData(0).slice()
  assert.equal(glass.crash(), buffers[1])
  assert.deepEqual(ready, forageSound(context, 'crash').getChannelData(0))
  assert.deepEqual(glass.shatter().getChannelData(0), forageSound(context, 'shatter').getChannelData(0))
})

test('a bur that missed can be picked up, and the ones around it stay', () => {
  const left = [], game = gatherer({
    // The shared walk answers at once, from inside the step.
    leave(thing) {
      left.push(thing)
      game.play.settled(thing.s)
      return true
    },
  })
  const { s, play, run } = game
  const other = seed => play.receive({ x: 3, y: 8, z: 3 + seed, vx: 0, vy: 0, vz: 0, dry: 0, seed, at: 0 })
  Object.assign(s, { finds: 'burs', burs: 1, pitch: .3 })
  play.use()
  other(1)
  other(2)
  run(4)
  assert.equal(left.length, 1)
  assert.equal(left[0].k, 'burs')
  assert.deepEqual(play.loose.map(b => b.seed), [1, 2])
  // A friend's own bur follows a moment later.
  play.settled(1)
  run(.1)
  assert.deepEqual(play.loose.map(b => b.seed), [2])
})
