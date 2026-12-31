// Fishing through the holes in the winter ice.
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { iceHole } from '../src/beachDetails.js'
import { neighbourhoodCats } from '../src/cats.js'
import { readHeights, readTown } from './townData.mjs'
import { carryView } from '../src/carryHand.js'
import { fishPlay } from '../src/fishing.js'
import { fish, fishIds, lasts, lineOut, openWater, readLine, rodId, stages, writeLine } from '../src/fishPlan.js'
import { fishView } from '../src/fishView.js'
import { forageSounds } from '../src/forageSound.js'
import { bareIce, byHoles, flapping, holeAt, iceHoles, iceLasts, iceLeash, icePlaces, iceReach, iceRodPose, iceSeats, jigging, layOn, nearHole, nodOf, quiet, seatBack, taken } from '../src/icePlan.js'
import { stepwise } from '../src/frameBudget.js'
import { iceSample, iceSpots, iceView } from '../src/iceView.js'
import { programKind } from '../src/warmUp.js'
import { sampler } from '../src/paving.js'
import { roadIndex } from '../src/roads.js'
import { dice } from '../src/synth.js'
import { thingView } from '../src/thingView.js'
import { trailWalker } from '../src/trailWalker.js'
import { waterField, waterLevels } from '../src/swimming.js'
import { walker } from '../src/walk.js'

const town = readTown()
const H = sampler(readHeights())
const water = waterField(town.lakes), { hypot, sin, cos, abs, PI } = Math
const first = iceHoles[0], away = (a, b) => hypot(a.x - b.x, a.z - b.z)
// Somebody `far` steps south of a hole, looking at it.
const beside = (hole, far = 1) => ({ x: hole.x, z: hole.z + far, yaw: 0 })

test('a kept fish can only go back through the same free hole', () => {
  const friends = []
  const { play, s, bag, splashes } = angler({ state: { food: 'alenka' }, friends })
  bag.set('plotva', 1)
  const [offer] = play.castTarget().more
  assert.equal(offer.subject, first)
  friends.push({ line: 'waiting', floatX: first.x, floatZ: first.z })
  assert.equal(play.letGo(offer.what), undefined)
  assert.equal(bag.get('plotva'), 1)
  friends.length = 0
  assert.equal(play.letGo(offer.what), 'plotva')
  assert.equal(bag.get('plotva'), 0)
  assert.equal(play.castTarget().more, undefined)
  assert.equal(s.food, 'alenka')
  assert.equal(splashes.length, 0)
})

test('a rod in a pocket can reach a free hole from the box but never another angler’s line', () => {
  const friends = []
  const { s, play } = angler({ state: { food: null, seat: iceSeats[0] }, friends })
  assert.equal(play.castTarget().subject, first)
  friends.push({ line: 'waiting', floatX: first.x, floatZ: first.z })
  assert.equal(play.castTarget(), undefined)
  friends.length = 0
  s.yaw = Math.PI
  assert.equal(play.castTarget(), undefined)
  Object.assign(s, beside(first, iceReach + .1))
  assert.equal(play.castTarget(), undefined)
})

function angler({ hole = first, far = 1, state = {}, friends = [], seed = 1, room = true, turned } = {}) {
  const s = { mode: 'walk', ...beside(hole, far), pitch: .5, season: 3, weather: 'clear', timeOfDay: 'daytime', food: rodId, foodLeft: 1, fling: Infinity, ...state }
  const bag = new Map(), heard = [], splashes = [], player = { surface: (x, z) => water(x, z)?.level ?? 0, climbing: false, waterAt: water, wallAt: () => false }, random = dice(seed)
  for (let i = 0; i < 8; i++) random()
  const play = fishPlay({
    s, player, random, turned, friends: () => friends, sound: kind => heard.push(kind), splash: e => splashes.push(e),
    bag: { eatFood: id => bag.set(id, (bag.get(id) ?? 0) - 1), portions: id => bag.get(id) ?? 0 },
    hold: id => { s.food = id; s.foodLeft = id ? 1 : 0 },
    stow: id => room && (bag.set(id, (bag.get(id) ?? 0) + 1), true),
  })
  const run = (seconds, each) => {
    for (let t = 0; t < seconds - 1e-9; t += 1 / 60) {
      play.step(1 / 60)
      if (each?.() === false) return t
    }
  }
  const until = (stage, most = 90) => {
    run(most, () => play.line.stage !== stage)
    assert.equal(play.line.stage, stage)
  }
  const bring = () => run(120, () => {
    if (play.line.stage !== 'playing') return false
    if (play.status().running) play.release()
    else play.press()
  })
  return { s, bag, heard, splashes, play, run, until, bring, makeRoom() { room = true } }
}
// A seed whose first bite is a fish.
const lucky = (more = {}, id) => {
  for (let seed = 1; seed < 400; seed++) {
    const t = angler({ ...more, seed })
    assert.equal(t.play.press(), 'lowered')
    t.until('waiting', 2)
    if (t.play.line.next && (!id || t.play.line.next === id)) return t
  }
}

test('every hole is in deep open water, clear of the shore, the bathers and each other', () => {
  const lakes = waterLevels(town.lakes)
  assert.ok(iceHoles.length > 9 && iceSeats.length >= icePlaces.length)
  for (const h of iceHoles) {
    const at = `${h.x}, ${h.z}`, lake = water(h.x, h.z)
    assert.ok(lake && abs(lake.level - h.level) < .001, at)
    assert.ok(lake.depth > .85, `${at}: ${lake.depth}`)
    assert.ok(openWater(water, h.x, h.z), `${at}: pike live here`)
    assert.ok(hypot(h.x - iceHole.at[0], h.z - iceHole.at[1]) > 8, `${at}: the bathing hole`)
    // Friends are told to the nearest ten centimetres, and still know which one.
    const [, , , x, z] = writeLine({ stage: 'waiting', x: h.x, z: h.z })
    assert.equal(holeAt(x, z), h)
    for (const other of iceHoles) if (other !== h) assert.ok(away(h, other) > 2.4, at)
    for (const seat of iceSeats) assert.ok(away(h, seat) > .9, at)
  }
  for (const { level, twig, holes } of icePlaces) {
    assert.ok(holes.some(h => h[2]), 'something to sit on')
    assert.ok(abs(water(...twig).level - level) < .001 && !holeAt(...twig, .5) && iceSeats.every(s => hypot(s.x - twig[0], s.z - twig[1]) > .7))
    // Close enough to one another to be found together.
    for (const [x, z] of holes) assert.ok(holes.some(([a, b]) => a !== x && hypot(a - x, b - z) < 8))
  }
  assert.ok(lakes.length)
})

test('down, a nod, up through the hole and onto the snow, kept or let go', () => {
  const kept = {}
  for (let seed = 1; seed < 50; seed++) {
    const t = angler({ seed }), { play } = t
    assert.equal(play.press(), 'lowered')
    assert.equal(play.line.stage, 'flying')
    assert.ok(!play.release() && play.line.stage === 'flying', 'letting go of the button changes nothing')
    assert.deepEqual([play.line.x, play.line.z, play.line.level], [first.x, first.z, first.level])
    t.until('waiting', iceLasts.flying + .1)
    t.run(45, () => play.line.stage !== 'bite')
    if (play.line.stage !== 'bite') continue
    t.run(.6)
    const { id } = play.line
    assert.deepEqual([play.line.x, play.line.z], [first.x, first.z], 'the line stays in the hole')
    assert.equal(play.press(), 'hooked')
    const took = t.bring()
    assert.ok(took > 1.5 && took < 60, String(took))
    t.until('caught', iceLasts.lifting + .1)
    assert.equal(play.line.id, id)
    assert.equal(play.action(), id)
    if (seed % 2) {
      assert.equal(play.press(), 'kept')
      assert.equal(t.bag.get(id), 1)
      kept[id] = true
      // From the bag it can go back through a hole, and nowhere else.
      Object.assign(t.s, { food: id, foodLeft: 1 })
      assert.equal(play.letGo(), id)
      assert.equal(t.bag.get(id), 0)
      Object.assign(t.s, { food: id, foodLeft: 1, x: first.x + 4 })
      assert.equal(play.action(), undefined)
    } else {
      assert.equal(play.letGo(), id)
      assert.equal(t.bag.size, 0)
    }
    assert.equal(play.line.stage, 'ready')
    assert.equal(t.splashes.length, 0, 'no rings on the ice')
    assert.deepEqual(t.heard.filter(kind => !forageSounds.includes(kind)), [])
    assert.ok(!t.heard.includes('cast'))
    t.run(1.5)
    assert.ok(!play.step(1 / 60), 'and then it is still')
  }
  assert.ok(Object.keys(kept).length >= 3, JSON.stringify(kept))
})

test('pike are the usual catch in winter too', () => {
  const seen = {}
  let casts = 0
  for (let seed = 1; seed < 500; seed++) {
    const t = angler({ seed })
    t.play.press()
    t.until('waiting', 2)
    seen[t.play.line.next] = (seen[t.play.line.next] ?? 0) + 1
    casts++
  }
  const pike = seen.shchuka + seen.shchuryonok
  for (const id of fishIds) if (!['shchuka', 'shchuryonok'].includes(id)) assert.ok(pike > 2 * (seen[id] ?? 0), id)
  assert.ok(pike > .4 * (casts - seen.null))
})

test('only a free hole in front and within reach will do', () => {
  assert.equal(angler({ far: iceReach + .1 }).play.press(), 'ice')
  assert.equal(angler({ state: { yaw: PI } }).play.press(), 'ice')
  assert.equal(angler({ far: iceReach - .1 }).play.press(), 'lowered')
  // Right over it, which way does not matter.
  assert.equal(angler({ far: .3, state: { yaw: PI } }).play.press(), 'lowered')
  // A friend is fishing in it, or has a fish beside it. One who only stands there is no trouble.
  for (const [line, answer] of [['waiting', 'ice'], ['playing', 'ice'], ['caught', 'ice'], ['ready', 'lowered'], [undefined, 'lowered']]) {
    const friends = [{ slot: 2, food: rodId, line, fish: 'okun', floatX: first.x, floatZ: first.z, x: first.x - 1, z: first.z }]
    assert.equal(angler({ friends }).play.press(), answer, String(line))
    assert.equal(taken(first, friends), answer === 'ice')
  }
  // The rod comes out beside a hole, and is carried upright elsewhere.
  const t = angler()
  t.run(.5)
  assert.ok(t.play.line.out && t.play.line.ice)
  t.s.z += 4
  t.run(.5)
  assert.ok(!t.play.line.out)
  assert.equal(nearHole({ x: 0, z: 0, yaw: 0 }), undefined)
})

test('walking off brings the line up, and nothing is left on the snow', () => {
  const t = lucky()
  t.s.z = first.z + iceLeash + .2
  t.run(.1)
  assert.equal(t.play.line.stage, 'back')
  t.until('ready', iceLasts.back + .1)
  const c = lucky()
  c.until('bite')
  c.play.press()
  c.bring()
  c.until('caught', 2)
  const { id } = c.play.line
  c.run(1)
  c.s.z = first.z + iceLeash + .2
  c.run(.1)
  assert.equal(c.play.line.stage, 'ready')
  assert.equal(c.bag.get(id), 1)
  // Too early, and too late.
  const early = lucky()
  assert.equal(early.play.press(), 'back')
  const late = lucky()
  late.until('bite')
  late.until('waiting', 4)
  assert.equal(late.play.status().landed, 0)
})

test('leaving the ice or a thaw with a full bag waits for room before putting the catch away', () => {
  for (const away of [{ z: first.z + iceLeash + .2 }, { season: 1 }, { food: 'alenka' }]) {
    const t = lucky({ room: false })
    t.until('bite')
    t.play.press()
    t.bring()
    t.until('caught', 2)
    const { id } = t.play.line
    Object.assign(t.s, away)
    t.run(1.2)
    assert.equal(t.bag.size, 0)
    assert.equal(t.play.line.stage, 'ready')
    assert.equal(t.play.line.ice, t.s.season === 3)
    assert.equal(t.play.press(), away.food ? undefined : 'full')
    assert.equal(t.heard.filter(s => s === 'rustle').length, 0)
    t.makeRoom()
    t.run(2)
    assert.equal(t.play.line.stage, 'ready')
    assert.equal(t.bag.get(id), 1)
    assert.equal(t.heard.filter(s => s === 'rustle').length, 1)
  }
})

test('a friend can use the hole while a full bag is being sorted out', () => {
  const friends = [], t = lucky({ room: false, friends })
  t.until('bite')
  t.play.press()
  t.bring()
  t.until('caught', 2)
  const { id } = t.play.line
  t.s.mode = 'map'
  t.run(.3)
  assert.equal(writeLine(t.play.line), undefined)
  friends.push({ line: 'waiting', floatX: first.x, floatZ: first.z })
  t.s.mode = 'walk'
  t.run(.6)
  assert.equal(t.play.line.stage, 'ready')
  assert.equal(t.play.press(), 'full')
  assert.equal(t.play.status().casts, 1)
  friends.length = 0
  t.run(.2)
  assert.equal(t.play.line.stage, 'caught')
  assert.equal(t.play.letGo(), id)
  t.makeRoom()
  t.run(2)
  assert.equal(t.bag.size, 0)
})

test('spring takes the line off the ice, and winter takes the float out of the lake', () => {
  const t = lucky()
  t.s.season = 0
  t.run(.1)
  assert.equal(t.play.line.stage, 'ready')
  assert.equal(t.play.line.ice, false)
  // From the same place the summer rod casts again.
  assert.equal(t.play.press(), 'swing')
  t.run(.5)
  assert.ok(t.play.release())
  t.until('waiting', lasts.flying + .1)
  assert.ok(t.heard.includes('cast') && t.splashes.length)
  t.s.season = 3
  t.run(.1)
  assert.equal(t.play.line.stage, 'ready')
  assert.equal(t.play.press(), 'lowered')
  // With a fish beside the hole when it thaws, the fish goes into the bag.
  const c = lucky()
  c.until('bite')
  c.play.press()
  c.bring()
  c.until('caught', 2)
  const { id } = c.play.line
  c.s.season = 1
  c.run(.1)
  assert.equal(c.bag.get(id), 1)
})

test('the nod tells one fish from another, moves smoothly and comes to rest', () => {
  const rest = nodOf('waiting')
  for (const id of fishIds) {
    const { bite } = fish[id]
    let last = nodOf('bite', 0, id), most = 0
    assert.ok(abs(last - rest) < .02, id)
    for (let age = 0; age <= bite; age += 1 / 60) {
      const now = nodOf('bite', age, id)
      assert.ok(abs(now - last) < .2, `${id} ${age} ${now - last}`)
      last = now
      most = Math.max(most, abs(now - rest))
    }
    assert.ok(most > .55, `${id}: ${most}`)
    assert.ok(abs(nodOf('bite', bite, id) - rest) < .02, id)
  }
  assert.ok(nodOf('bite', 1.6, 'shchuka') > rest + .8, 'a pike leans on it')
  assert.ok(nodOf('bite', .7, 'lesch') < rest - .5, 'a bream lifts it')
  assert.ok(nodOf('nibble', .12) > rest + .25 && nodOf('nibble', .12) < rest + .45 && abs(nodOf('nibble', lasts.nibble) - rest) < .02)
  // The bait is played now and then, and most of the wait is still.
  let moving = 0
  for (let age = 0; age < 85; age += .05) if (jigging(age)) moving++
  assert.ok(moving > 200 && moving < 500, String(moving))
  const t = lucky()
  let frames = 0
  t.play.line.age = 0
  for (let i = 0; i < 180; i++) if (t.play.step(1 / 60)) frames++
  assert.ok(frames < 90, `${frames}: a still nod costs no pictures`)
  for (const stage of stages) {
    const { tilt, long, pace } = iceRodPose({ stage, age: .3, out: true })
    assert.ok(tilt > .3 && tilt < 1.5 && (long === 0 || long === 1) && pace > 0, stage)
  }
  assert.ok(flapping(.77) > .5 && flapping(quiet) === 0)
})

test('the fish lies clear of the hole, of the seat and of whoever caught it', () => {
  for (const h of iceHoles) for (const me of [h.seat ? { x: h.x + seatBack * sin(h.yaw), z: h.z + seatBack * cos(h.yaw) } : beside(h), beside(h, 1.7), beside(h, 0)]) {
    const lies = layOn(h, me), far = away(lies, h)
    assert.ok(far > .45 && far < .65 && Number.isFinite(lies.turn))
    // The biggest pike, from nose to tail.
    for (let k = -.35; k <= .35; k += .05) for (const seat of iceSeats) assert.ok(away({ x: lies.x + k * sin(lies.turn), z: lies.z + k * cos(lies.turn) }, seat) > .33)
    for (let k = -.35; k <= .35; k += .05) assert.ok(away({ x: lies.x + k * sin(lies.turn), z: lies.z + k * cos(lies.turn) }, h) > .44)
    if (away(me, h) > .5) assert.ok(away(lies, me) > .7)
  }
  // Behind the hole, a little to the left: looking north, that is the west.
  const north = layOn({ x: 0, z: 0 }, { x: 0, z: 1 })
  assert.ok(north.z < -.4 && north.x < 0 && sin(north.turn) < -.9)
})

test('friends hear the line, the catch and the fish, and see no rings', () => {
  const others = [], t = angler({ hole: iceHoles[1], friends: others }), pose = { slot: 1, food: rodId, x: first.x, z: first.z + 1, floatX: first.x, floatZ: first.z, fish: 'okun' }
  for (const line of ['ready', 'flying', 'waiting', 'nibble', 'bite', 'playing', 'lifting', 'caught', 'ready']) {
    others[0] = { ...pose, line }
    assert.ok(t.play.step(1 / 60))
  }
  assert.deepEqual(t.heard, ['slush', 'bite', 'strike', 'reel', 'slush', 'flap'])
  assert.equal(t.splashes.length, 0)
  // The numbers are the same as in summer, so older pages read them.
  for (const stage of stages.slice(1)) {
    const sent = writeLine({ stage, id: 'shchuka', bend: .4, x: first.x, z: first.z })
    assert.equal(sent.length, 5)
    assert.equal(readLine(sent, pose).line, stage)
  }
})

test('a seat on the ice is used from the ice, in winter only, and nobody gets up into the hole', () => {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: .2, jump: 0, crouch: 0, stairStep: 0, season: 3, weather: 'clear', timeOfDay: 'daytime' }
  const player = walker(town, s, true, H, H)
  const stand = (x, z, yaw, season = 3) => {
    Object.assign(s, { season, seat: null, x, z, yaw, pitch: .2 })
    player.step(1 / 60, new Set())
  }
  for (const { x, z, yaw, level, high } of iceSeats) {
    const at = `${x}, ${z}`, bx = x + 1.1 * sin(yaw), bz = z + 1.1 * cos(yaw)
    stand(bx, bz, yaw)
    assert.ok(s.onIce, at)
    const seat = player.seatAction([])
    assert.ok(seat, at)
    assert.ok(hypot(seat.x - x, seat.z - z) < .12 && abs(seat.y - level - high) < 1e-9)
    // Whoever sits looks at the hole, and can fish from there.
    const hole = nearHole(seat)
    assert.ok(hole && holeAt(seat.x - (seatBack - .105) * sin(yaw), seat.z - (seatBack - .105) * cos(yaw), .02) === hole, at)
    assert.ok(!holeAt(seat.exit.x, seat.exit.z, .8), at)
    assert.ok(abs(player.surface(seat.exit.x, seat.exit.z) - level) < .001)
    // It is taken while a friend sits on it.
    assert.ok(!player.seatAction([{ slot: 2, x, z, y: seat.y, seatYaw: yaw, food: null }]))
    assert.ok(player.toggleSeat())
    assert.ok(player.toggleSeat([{ slot: 1, ...seat.exit }]))
    assert.ok(!holeAt(s.x, s.z, .5) && s.onIce)
    assert.ok(hypot(s.x - seat.exit.x, s.z - seat.exit.z) > .6)
    // In summer it is deep water.
    stand(bx, bz, yaw, 1)
    assert.ok((s.swimming || s.wading) && !player.seatAction([]), at)
  }
  // Holes are walked over like the ice round them, in any direction.
  for (const h of iceHoles) for (const a of [0, 1, 2, 3]) for (let far = -.3; far <= .3; far += .05) {
    Object.assign(s, { season: 3, seat: null })
    const x = h.x + far * sin(a), z = h.z + far * cos(a)
    assert.equal(player.surface(x, z), h.level)
    assert.ok(!player.start(x, z, 0, false, true).error)
  }
  assert.ok(!bareIce(first.x + .4, first.z) && bareIce(first.x + 1.5, first.z - 1.5))
})

test('a cat comes out to an angler on the ice, and to nobody else there', () => {
  const roads = roadIndex(town.roads)
  const visit = (name, seat, seed, more = {}, each) => {
    const s = { mode: 'walk', x: seat.x, z: seat.z, yaw: seat.yaw, pitch: 0, jump: 0, crouch: 0, stairStep: 0, season: 3, weather: 'clear', timeOfDay: 'daytime', food: rodId, foodLeft: 1, ...more }
    const player = walker(town, s, true, H, H), pets = neighbourhoodCats(new T.Scene(), H, roads, dice(seed))
    s.onIce = true
    const iced = (x, z) => s.season === 3 && byHoles(x, z)
    pets.explore({ iced, open: (x, z) => !player.start(x, z, 0, false, iced(x, z)).error, level: player.surface, thawed: (x, z) => s.season !== 3 && !!water(x, z) })
    let nearest = Infinity, wet = 0
    const cat = () => pets.locations(s).find(c => c.name === name)
    for (let t = 0; t < 130; t += 1 / 30) {
      pets.step(s, 1 / 30)
      const c = cat()
      nearest = Math.min(nearest, away(c, s))
      if (holeAt(c.x, c.z, .3)) wet++
      if (each?.(s, cat, t) === false) break
    }
    assert.equal(wet, 0, 'it walks round the holes')
    return nearest
  }
  for (const [name, place] of [['Persik', 0], ['Sima', 1]]) {
    const seat = iceSeats.find(h => h.level === icePlaces[place].level)
    // Not every time, but often enough to be met there.
    const seeds = [3, 5, 6], came = seeds.filter(seed => visit(name, seat, seed) < 1.2).length
    assert.ok(came > 0, `${name}: ${came}`)
    for (const seed of seeds.slice(1)) assert.ok(visit(name, seat, seed, { food: null }) > 3, name)
  }
  // It goes round the seat to sit by the hole, where the angler sees it.
  const seat = iceSeats[0], hole = nearHole(seat)
  let near = 0, seen = 0
  visit('Persik', seat, 5, {}, (s, cat) => {
    const c = cat(), ahead = -(c.x - s.x) * sin(s.yaw) - (c.z - s.z) * cos(s.yaw)
    if (away(c, s) < 1.4) near++
    if (away(c, hole) < .85 && ahead > .7) seen++
  })
  assert.ok(near > 600 && seen > .6 * near, `${seen} of ${near}`)
  // When spring comes, the cat is back in its street at once.
  let sat = false
  visit('Persik', seat, 5, {}, (s, cat) => {
    if (!sat && away(cat(), s) < 1.2) {
      sat = true
      s.season = 0
      s.x += 40
    } else if (sat) {
      const c = cat()
      assert.ok(!water(c.x, c.z), `${c.x}, ${c.z}`)
      return false
    }
  })
  assert.ok(sat)
})

const lowest = node => {
  const at = new T.Vector3()
  let least = Infinity
  node.parent?.updateWorldMatrix(true, false)
  // As before each picture: the skin of a figure follows its joints only then.
  node.updateMatrixWorld(true)
  node.traverse(o => {
    if (!o.isMesh) return
    for (let i = 0; i < o.geometry.attributes.position.count; i++) least = Math.min(least, o.getVertexPosition(i, at).applyMatrix4(o.matrixWorld).y)
  })
  return least
}

test('the line goes into the hole and the fish lies on the ice, for the angler and for a friend', t => {
  const before = globalThis.document, paint = new Proxy({}, { get: (_, k) => k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' || k === 'createImageData' ? (...a) => ({ data: new Uint8ClampedArray(4 * a.at(-1) * a.at(-2)) }) : () => {}, set: () => true })
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) }
  t.after(() => { globalThis.document = before })
  const [mine, theirs] = iceSeats, own = nearHole(mine), other = nearHole(theirs), { level } = own
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(62, 1.6, .05, 900), avatar = trailWalker(false)
  camera.position.set(mine.x, level + mine.high + .78, mine.z)
  camera.rotation.set(-.62, mine.yaw, 0, 'YXZ')
  scene.add(camera, avatar.root)
  const hands = carryView(camera, new T.Group()), view = fishView(scene, camera, false)
  const s = { mode: 'walk', x: mine.x, z: mine.z, yaw: mine.yaw, pitch: .62, food: rodId, foodLeft: 1, mealAge: Infinity, fling: Infinity, season: 3 }
  const friend = { x: theirs.x, y: level + theirs.high, z: theirs.z, yaw: theirs.yaw, seatYaw: theirs.yaw, pitch: .62, crouch: 0, depth: 0, upper: false, roof: false, jumping: false, swimming: false, climbing: false, food: rodId, left: 1, slot: 2, ice: true }
  let time = 5
  const play = (stage, id, seconds, ice = true) => {
    for (let i = 0; i <= seconds * 60; i++) {
      s.line = { stage, age: i / 60, id, x: own.x, z: own.z, level, bend: lineOut(stage) ? .4 : 0, out: true, winding: true, ice }
      time += 1 / 60
      hands(s, { lift: 1, release: 9 }, true, 1, true)
      Object.assign(friend, { line: stage, fish: id, bend: .4, floatX: other.x, floatZ: other.z, ice })
      avatar.update(friend, 1 / 60, 2, { x: mine.x, z: mine.z, y: level }, false, null, 0, null, Infinity, null, 0, null, 40, { ground: () => level, eye: camera.position })
      camera.updateMatrixWorld(true)
      view.draw({ line: s.line, ...hands.tackle() }, [{ slot: 2, line: stage, x: other.x, z: other.z, id, ...avatar.root.userData.tackle }], time, new T.Color(1, 1, 1), () => ({ level, depth: 1 }), ice)
    }
  }
  const lines = () => view.group.children.filter(o => o.isLine && o.visible)
  const end = line => new T.Vector3().fromBufferAttribute(line.geometry.attributes.position, line.geometry.drawRange.count - 1)
  const fishes = () => view.group.children.filter(o => o.isGroup && o.visible)
  for (const id of fishIds) {
    for (const stage of ['waiting', 'nibble', 'bite', 'playing']) {
      play(stage, id, .6)
      assert.equal(lines().length, 2, stage)
      const ends = lines().map(end)
      for (const hole of [own, other]) assert.ok(ends.some(e => hypot(e.x - hole.x, e.z - hole.z) < .07 && abs(e.y - level) < .03), `${id} ${stage}`)
      assert.equal(fishes().length, 0)
      // The nod is over the ice, never in it.
      const tip = new T.Vector3().copy(avatar.root.userData.tackle.rod.tip).applyMatrix4(avatar.root.userData.tackle.rod.model.matrixWorld)
      assert.ok(tip.y > level + .25 && tip.y < level + 1.2, `${stage}: ${tip.y - level}`)
      assert.ok(hypot(tip.x - other.x, tip.z - other.z) < .5, `${stage}: over the hole`)
    }
    // It comes up out of the hole: under the ice first, then higher and higher.
    play('lifting', id, .05)
    for (const one of fishes()) assert.ok([own, other].some(h => hypot(one.position.x - h.x, one.position.z - h.z) < .03) && one.position.y < level)
    play('lifting', id, iceLasts.lifting)
    play('caught', id, .02)
    assert.equal(fishes().length, 2)
    for (const beat of [.75, quiet + 1]) {
      play('caught', id, beat)
      for (const one of fishes()) {
        const under = lowest(one) - level
        // Thin fins on the lower side go into the snow.
        assert.ok(under > (beat > quiet ? -.035 : -.08) && under < .05, `${id} at ${beat}: ${under}`)
        assert.ok([own, other].some(h => hypot(one.position.x - h.x, one.position.z - h.z) < .65))
      }
    }
  }
  // The boots of somebody on a box stand on the ice.
  play('waiting', 'okun', .5)
  const soles = lowest(avatar.root) - level
  assert.ok(soles > -.05 && soles < .06, `boots at ${soles}`)
  // With the thaw the long rod and the float are back, and nothing is left on the snow.
  play('waiting', 'okun', .2, false)
  assert.equal(fishes().length, 0)
  assert.ok(view.group.children.filter(o => o.isMesh && o.visible).length === 2, 'two floats')
  view.draw(null, [], time + 1, new T.Color(1, 1, 1), () => null, true)
  assert.ok(view.group.children.every(o => !o.visible))
})

test('the summer loading sample matches the fading edges at the winter fishing spots', () => {
  const sample = iceSample()
  assert.equal(sample.geometry.attributes.color.itemSize, 4)
  assert.ok(sample.geometry.attributes.position.count < 500)
  const snow = iceView().children.filter(o => o.material.transparent)
  assert.equal(snow.length, icePlaces.length)
  for (const mesh of snow) {
    assert.equal(programKind(mesh), programKind(sample))
    for (const key of ['type', 'vertexColors', 'transparent', 'depthWrite', 'side', 'userData']) {
      assert.deepEqual(mesh.material[key], sample.material[key])
    }
  }
})

test('switching to winter can finish a partly prepared set of fishing spots', () => {
  const drill = stepwise(iceSpots), ahead = drill.ahead()
  for (let i = 0; i < iceHoles.length; i++) assert.equal(ahead.next().done, false)
  const group = drill(), immediate = iceView()
  assert.ok(ahead.next().done)
  assert.equal(drill(), group)
  assert.equal(group.children.length, 2 * icePlaces.length)
  for (const [i, mesh] of group.children.entries()) {
    const other = immediate.children[i]
    assert.deepEqual(mesh.position, other.position)
    assert.deepEqual(mesh.geometry.index?.array, other.geometry.index?.array)
    for (const key of ['position', 'color']) {
      assert.deepEqual(mesh.geometry.attributes[key].array, other.geometry.attributes[key].array)
    }
  }
})

test('nothing by the holes floats over the ice or reaches far under it', () => {
  const group = iceView()
  assert.equal(group.children.length, 2 * icePlaces.length)
  let corners = 0
  for (const mesh of group.children) {
    mesh.geometry.computeBoundingBox()
    const { min, max } = mesh.geometry.boundingBox
    corners += mesh.geometry.attributes.position.count
    assert.ok(min.y > -.06 && min.y < .01 && max.y < 1.2, `${min.y} ${max.y}`)
    assert.ok(icePlaces.some(p => p.level === mesh.position.y))
    assert.ok([...mesh.geometry.attributes.position.array].every(Number.isFinite))
  }
  assert.ok(corners < 90000, String(corners))
})

test('a rod left on the ground is the short one in winter', () => {
  const scene = new T.Scene(), draw = thingView(scene, false), items = new Map([[1, { k: rodId, r: 1, n: 1, x: 5, y: 2, z: 5, a: .7, s: 12, age: 9, time: 0, touch: 0 }]])
  const long = cold => {
    draw(items, null, 0, cold)
    assert.equal(scene.children.length, 1)
    scene.updateMatrixWorld(true)
    const box = new T.Box3()
    scene.traverseVisible(o => { if (o.isMesh) box.expandByObject(o, true) })
    assert.ok(abs(box.min.y - 2) < .012, String(box.min.y))
    return hypot(box.max.x - box.min.x, box.max.z - box.min.z)
  }
  const summer = long(false), winter = long(true)
  assert.ok(winter > .5 && winter < .8 && summer > winter + .1, `${summer} ${winter}`)
  assert.equal(long(false), summer)
  // Pick up the last rod before the season changes. Another rod can
  // reuse it from the spare models on the very first frame.
  const rod = items.get(1)
  for (const cold of [true, false, true]) {
    items.clear()
    draw(items, null, 0, !cold)
    items.set(1, { ...rod })
    assert.equal(long(cold), cold ? winter : summer)
  }
})

test('a friend who joins an angler arrives in front of them, not on the hole', () => {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, jump: 0, crouch: 0, stairStep: 0, season: 3, weather: 'clear', timeOfDay: 'daytime' }
  const player = walker(town, s, true, H, H)
  // On the seat, or standing across the hole from it.
  for (const seat of iceSeats) for (const sits of [true, false]) for (const slot of [1, 2, 3]) {
    const off = sits ? 0 : 1.9, p = { x: seat.x - off * sin(seat.yaw), z: seat.z - off * cos(seat.yaw), y: seat.level + sits * seat.high, yaw: seat.yaw + (sits ? 0 : PI), seatYaw: sits ? seat.yaw : undefined, depth: 0 }
    const to = player.beside(p, [p], slot)
    assert.ok(away(to, p) > 1.1 && away(to, p) < 3.6, String(away(to, p)))
    assert.ok(!holeAt(to.x, to.z, .5))
  }
})
