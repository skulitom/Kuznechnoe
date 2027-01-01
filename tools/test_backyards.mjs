// The hens and the watchdogs: where they are kept, what they do, and what friends see of it.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { backyardObstacles, crowing, gateOf, gatePaths, gateWide, henYards, onBackyard, troddenEarth, watchdogs } from '../src/backyardPlan.js'
import { footing } from '../src/footing.js'
import { spruces } from '../src/almazPlan.js'
import { toLine } from '../src/highway.js'
import { crowIn, crowSlot, flock } from '../src/hens.js'
import { kennels, patience } from '../src/watchdogs.js'
import { livestock } from '../src/backyardLife.js'
import { catPaths } from '../src/catPaths.js'
import { cats } from '../src/cats.js'
import { betweenHouses } from '../src/flowerHeads.js'
import { dogCoats, dogGeometry, dogPose, dogRest } from '../src/dogModel.js'
import { henCoats, henGeometry, henPose, henRest } from '../src/henModel.js'
import { creature } from '../src/animalView.js'
import { hush } from '../src/quietShapes.js'
import { animalRig, stillness } from '../src/animalPose.js'
import { chainLine } from '../src/chains.js'
import { likesOf } from '../src/animalPlan.js'
import { yardHeard, yardTakes, yardVoices, yardWave } from '../src/yardVoice.js'
import { dice } from '../src/synth.js'
import { readHeights, readTown } from './townData.mjs'
import { sampler } from '../src/paving.js'
import { roadIndex } from '../src/roads.js'
import { yardTracks } from '../src/novYards.js'
import { walker } from '../src/walk.js'

const { PI, cos, hypot, sin } = Math
const H = sampler(readHeights())
const town = readTown()
const day = { mode: 'walk', season: 1, weather: 'clear', timeOfDay: 'daytime', yaw: 0 }
const flat = () => 0, step = 1 / 30
const person = (id, x, z, more) => ({ id, x, y: 0, z, yaw: 0, crouch: 0, pace: 0, still: 0, ...more })
// Runs a flock or the dogs for some seconds. `who(t)` gives the people about.
function run(pack, s, seconds, who = () => [], { clock = 1000, drops = [], dogs = false, each } = {}) {
  for (let t = 0; t < seconds; t += step) {
    if (dogs) pack.step(s, step, who(t), typeof drops === 'function' ? drops(t) : drops)
    else pack.step(s, step, who(t), clock + t, drops)
    each?.(t)
  }
}
// Walks up to a yard as the game does, so that the pace and the standing still are its own.
function visit(land, s, seconds, path, each, others = () => [], clock = 5000, drops) {
  for (let t = 0; t < seconds; t += step) {
    Object.assign(s, path(t))
    land.step(s, step, others(t), clock + t, drops)
    each?.(t)
  }
}

test('every yard and kennel stands on free ground, off the roads', () => {
  const walk = walker(town, {}, true, H), roads = roadIndex([...town.roads, ...yardTracks])
  for (const y of henYards) {
    const { run: r, coop, w, d } = y
    let free = 0, all = 0
    for (let u = -(w ?? 7) / 2 + .5; u < (w ?? 7) / 2 - .4; u += .5) for (let v = -(d ?? 5) / 2 + .5; v < (d ?? 5) / 2 - .4; v += .5) {
      const [x, z] = r.point(u, v)
      if (coop.contains(x, z, .4)) continue
      all++
      free += !walk.start(x, z, 0).error
      assert.ok(!roads.blocked(x, z, null, .1) || !w, `${y.id} is on a road`)
    }
    assert.ok(free / all > .9, `${y.id}: ${free} of ${all} spots are free`)
    assert.ok(walk.start(coop.x, coop.z, 0).error, `${y.id}: the coop is solid`)
    // In through the open gate, and not through the wire beside it.
    if (w) {
      assert.ok(!walk.start(...gateOf(y).at, 0).error, `${y.id}: the gate is open`)
      assert.ok(walk.start(...r.point(w / 2 - .6, d / 2), 0).error, `${y.id}: the wire is shut`)
    }
  }
  for (const d of watchdogs) {
    if (d.kennel) {
      assert.ok(walk.start(d.kennel.x, d.kennel.z, 0).error, `${d.id}: the kennel is solid`)
      for (const p of [...d.kennel.ring, ...d.run?.ring ?? []]) assert.ok(!roads.blocked(...p, null, .1), `${d.id} is on a road`)
    }
    if (d.kind === 'hole') {
      const [x, z] = d.hole
      assert.ok(!walk.start(x - sin(d.a) * .9, z + cos(d.a) * .9, 0).error, `${d.id}: nobody can stand before the door`)
      assert.ok(walk.start(x + sin(d.a) * .5, z - cos(d.a) * .5, 0).error, `${d.id}: the garage is behind the door`)
    }
  }
  assert.ok(backyardObstacles().length > 25)
  for (const [points, width] of troddenEarth) assert.ok(width <= 3.25 && points.flat().every(Number.isFinite))
})

test('each narrow yard track fits the open gate and reaches a lane on foot', () => {
  const walk = walker(town, {}, true, H), roads = roadIndex(town.roads), under = footing(town)
  const runs = henYards.filter(y => y.w)
  assert.equal(gatePaths.length, runs.length)
  for (const [i, strip] of gatePaths.entries()) {
    const [path, width] = strip, y = runs[i]
    assert.ok(troddenEarth.includes(strip) && width < gateWide)
    assert.deepEqual(path[1], gateOf(y).at)
    if (y.id === 'almaz') for (const [x, z, height] of spruces)
      assert.ok(toLine(path, x, z) > width / 2 + height * .23, [x, z])
    assert.ok(roads.blocked(...path.at(-1), null, -.5), y.id)
    for (let k = 1; k < path.length; k++) {
      const [a, b] = path[k - 1], dx = path[k][0] - a, dz = path[k][1] - b
      const length = hypot(dx, dz), n = Math.ceil(length / .25)
      for (let j = 1; j <= n; j++) {
        const x = a + j * dx / n, z = b + j * dz / n
        const lane = roads.underfoot(x, z)
        assert.equal(under({ x, z, season: 1 }), lane ? lane.dirt ? 'gravel' : 'asphalt' : 'earth', y.id)
        for (const side of [-.3, 0, .3]) {
          const u = x + side * dz / length, v = z - side * dx / length
          assert.ok(onBackyard(u, v) && !walk.start(u, v, 0).error, y.id)
        }
      }
    }
    // Leave room for tufts beside the tread.
    const [x, z] = path[3], dx = path[4][0] - x, dz = path[4][1] - z, len = hypot(dx, dz)
    for (const side of [-1, 1]) assert.ok(!onBackyard(x + side * dz / len, z - side * dx / len), y.id)
  }
})

test('no bush grows in a yard, and the woods beside it are left alone', () => {
  for (const { run: r } of henYards) assert.ok(onBackyard(r.x, r.z))
  for (const { ring, chain } of watchdogs) if (ring) assert.ok(onBackyard(ring[0] + chain - .3, ring[1]) && !onBackyard(ring[0] + chain + 2, ring[1]))
  assert.ok(!onBackyard(0, 0) && !onBackyard(500, 500))
  // A wider margin goes through every yard. The short list of the square must not have left one out.
  for (const [x0, z0] of [...henYards.map(y => [y.x, y.z]), ...watchdogs.map(d => d.ring ?? d.door ?? [d.run.x, d.run.z])])
    for (let u = -26.03; u <= 26; u += 1.31) for (let v = -26.03; v <= 26; v += 1.31) assert.equal(onBackyard(x0 + u, z0 + v, 3), onBackyard(x0 + u, z0 + v, 3 + 1e-9))
})

test('friends see the same hens in the same places', () => {
  const y = henYards[0], s = { ...day, x: y.x - 12, z: y.z }, packs = [1, 2].map(seed => flock({ ground: flat, random: dice(seed) }))
  run(packs[0], s, 40, undefined, { clock: 2000 })
  // The second player comes half a minute later.
  run(packs[1], s, 14, undefined, { clock: 2026 })
  const other = new Map(packs[1].list.map(c => [c.id, c])), apart = packs[0].list.filter(c => !c.chick).map(c => hypot(c.x - other.get(c.id).x, c.z - other.get(c.id).z))
  assert.equal(packs[0].list.length, y.hens.length + 1 + (y.chicks ?? 0))
  assert.ok(apart.filter(d => d < .8).length >= apart.length - 1, `apart by ${apart.map(d => d.toFixed(1))}`)
})

test('hens keep to their run, scratch and peck, and move about', () => {
  const y = henYards[2], s = { ...day, x: y.x + 9, z: y.z }, pack = flock({ ground: flat, random: dice(5) }), modes = new Set(), been = new Map()
  run(pack, s, 60, undefined, { each: () => {
    for (const c of pack.list) {
      modes.add(c.mode)
      if (!c.chick) assert.ok(y.run.contains(c.x, c.z, .02), `${c.id} is out`)
      assert.ok([c.x, c.y, c.z, c.yaw, c.pose.phase, c.pose.go].every(Number.isFinite))
      const b = been.get(c.id) ?? been.set(c.id, [c.x, c.x, c.z, c.z]).get(c.id)
      b[0] = Math.min(b[0], c.x); b[1] = Math.max(b[1], c.x); b[2] = Math.min(b[2], c.z); b[3] = Math.max(b[3], c.z)
    }
  } })
  for (const mode of ['walk', 'peck', 'scratch']) assert.ok(modes.has(mode), mode)
  assert.ok([...been.values()].filter(b => hypot(b[1] - b[0], b[3] - b[2]) > 1).length > 5)
  const hen = pack.list.find(c => c.id.endsWith(' 0'))
  assert.ok(pack.list.filter(c => c.chick).every(c => hypot(c.x - hen.x, c.z - hen.z) < 2.5), 'the chicks stay with their mother')
})

test('they scatter from a runner, and crowd round a hand with crumbs', () => {
  const y = henYards[1], [cx, cz] = [y.run.x, y.run.z], land = livestock({ ground: flat, trees: { each() {} }, random: dice(9) }), s = { ...day, x: cx - 12, z: cz }
  let fled = 0, cackled = 0
  visit(land, s, 6, t => ({ x: cx - 12 + 4.5 * Math.min(t, 3.4), z: cz }), () => {
    fled = Math.max(fled, land.list.filter(c => c.kind === 'hen' && c.mode === 'flee' && c.speed > 1.4).length)
    cackled += land.voices.filter(v => v.name === 'cackle' || v.name === 'flutter').length
  })
  assert.ok(fled >= 2 && cackled >= 2, `${fled} fled, ${cackled} cries`)
  const food = [...likesOf('hen')][0]
  visit(land, s, 14, () => ({ x: cx, z: cz, food }))
  const close = land.list.filter(c => c.kind === 'hen' && hypot(c.x - cx, c.z - cz) < 1.9).length
  assert.ok(close >= 4, `${close} came`)
  // A handful of crumbs, and they eat them up.
  const hen = land.list.find(c => c.kind === 'hen' && hypot(c.x - cx, c.z - cz) < 1.9)
  s.yaw = Math.atan2(-(hen.x - cx), -(hen.z - cz))
  assert.equal(land.action(s)?.kind, 'hen')
  s.food = null
  const flockMate = land.action(s, kind => likesOf(kind).has(food))
  assert.equal(flockMate.kind, 'hen')
  assert.equal(land.feed(s, food, {}), null)
  assert.ok(land.feed(s, food, flockMate) && land.scraps.length === 9)
  visit(land, s, 14, () => ({}))
  assert.ok(land.scraps.length < 4, `${land.scraps.length} crumbs are left`)
})

test('they go in for the night, and shelter under the coop from the rain', () => {
  const y = henYards[0], count = more => { const pack = flock({ ground: flat, random: dice(3) }); run(pack, { ...day, ...more, x: y.x - 10, z: y.z }, 9); return pack.list }
  assert.equal(count({ timeOfDay: 'night' }).length, 0)
  assert.equal(count({ timeOfDay: 'evening', season: 2 }).length, 0)
  assert.ok(count({ timeOfDay: 'evening' }).length > 5)
  for (const c of count({ weather: 'rain' })) assert.ok(hypot(c.x - y.coop.x, c.z - y.coop.z) < 1.8, 'under the coop')
  for (const c of count({ season: 3 })) assert.ok(hypot(c.x - y.coop.x, c.z - y.coop.z) < 5.2, 'close to the coop in the snow')
})

test('the rooster crows by the clock, most of all in the morning', () => {
  const often = s => { let n = 0; for (let i = 0; i < 4000; i++) n += crowIn(0, i, s) !== null; return n / 4000 }
  const [morning, noon, night] = ['morning', 'daytime', 'night'].map(timeOfDay => often({ ...day, timeOfDay }))
  assert.ok(morning > .25 && noon > .05 && noon < .15 && night < .02)
  assert.equal(crowing({ ...day, weather: 'thunderstorm' }), 0)
  const y = henYards[0], heard = [4, 8].map(seed => {
    const pack = flock({ ground: flat, random: dice(seed) }), s = { ...day, timeOfDay: 'morning', x: y.x + 300 * (seed - 4), z: y.z }, list = []
    run(pack, s, 60, undefined, { clock: 700 * crowSlot, each: () => { for (const c of pack.calls) list.push(c.kind + c.take); for (const c of pack.list) if (c.mode === 'crow') assert.ok(c.rooster) } })
    return list
  })
  assert.ok(heard[0].length > 3)
  assert.deepEqual(heard[0], heard[1], 'near the yard and far from it')
})

const chained = watchdogs.find(d => d.kind === 'chain'), [rx, rz] = chained.ring
const off = (dist, turn = PI - chained.a) => ({ x: rx + dist * sin(turn + PI), z: rz + dist * cos(turn + PI) })
const theDog = (land, p = chained) => land.list.find(c => c.id === 'dog ' + p.id)

test('a dog follows a passing cat on its own side of the wire, barks once and goes home', () => {
  const pen = watchdogs.find(d => d.kind === 'run'), route = catPaths(cats).get('kennelLane').find(l => l.to === 'lowerGate')
  const s = { ...day, x: pen.run.x - 18, z: pen.run.z, timeOfDay: 'evening' }
  const land = livestock({ ground: H, where: () => false, clear: betweenHouses(town.buildings), random: dice(9) })
  let barks = 0, followed = 0
  for (let t = 0; t < route.length + 10; t += step) {
    const { x, z } = route.path.getPointAt(Math.min(1, t / route.length))
    land.step(s, step, [], 1000 + t, undefined, [{ x, z, pace: t < route.length ? 1 : 0 }])
    const c = theDog(land, pen)
    assert.ok(pen.run.contains(c.x, c.z, 0) && !pen.run.contains(x, z, 0))
    if (c.mode === 'trail' && hypot(c.x - x, c.z - z) < 3.5) followed += step
    barks += land.voices.filter(v => v.kind === 'dog' && !v.shut).length
  }
  assert.equal(barks, 1)
  assert.ok(followed > 4 && theDog(land, pen).mode === 'rest')
})

test('a quiet watchdog chases its tail in the open, then settles or breaks off to listen', () => {
  for (const p of [chained, watchdogs.find(d => d.kind === 'run')]) {
    const s = { ...day, x: p.home[0] + 25, z: p.home[1] }
    const pack = kennels({ ground: flat, random: dice(4) })
    let turning = 0, called = false
    run(pack, s, 50, undefined, { dogs: true, each() {
      const c = theDog(pack, p)
      if (called) {
        assert.equal(c.mode, 'watch')
        called = false
      }
      if (c.mode !== 'chase') return
      assert.ok(!p.kennel.contains(c.x, c.z, .15))
      assert.ok(p.run ? p.run.contains(c.x, c.z, -.4) : hypot(c.x - rx, c.z - rz) <= p.chain)
      if (Math.abs(c.pose.curl) > .9) {
        assert.ok(c.speed > 1 && c.pose.look * c.pose.curl > .7)
        turning += step
        if (p.run) { pack.whistle(c); called = true }
      }
    } })
    assert.ok(p.run ? turning === step : turning > 1.5)
    assert.equal(theDog(pack, p).mode, 'rest')
    const still = kennels({ ground: flat, reduced: true })
    run(still, s, 60, undefined, { dogs: true, each() { assert.equal(theDog(still, p).mode, 'rest') } })
  }
})

test('across real neighbouring yards two dogs trade four barks at dusk, then fall silent', () => {
  for (const interrupt of [false, true]) {
    const pack = kennels({ ground: H, random: dice(13) })
    const s = { ...day, timeOfDay: 'evening', x: 1398, z: 54 }, heard = []
    run(pack, s, 42, () => [person('me', s.x, s.z)], { dogs: true, each(t) {
      for (const call of pack.calls) {
        const c = pack.list.find(q => q.x === call.x && q.z === call.z)
        assert.ok(yardHeard('dog', call, s).level > 0 && c.pose.bark > .9)
        if (heard.length) assert.ok(t - heard.at(-1).t > .8)
        heard.push({ id: c.place.id, t })
        if (interrupt) s.weather = 'rain'
      }
    } })
    assert.deepEqual(heard.map(h => h.id), interrupt ? ['row'] : ['row', 'bay', 'row', 'bay'])
  }
})

test('a watchdog listens to a whistle, then a neighbour may answer it once', () => {
  const s = { ...day, ...off(48) }, caller = { x: rx + 24, z: rz }
  for (const chance of [.25, .75]) {
    const dogs = kennels({ ground: flat, random: () => chance }), barks = []
    dogs.step(s, step, [])
    const c = theDog(dogs)
    dogs.whistle(s)
    run(dogs, s, 2, undefined, { dogs: true })
    assert.equal(c.mode, 'rest', 'out of earshot')
    dogs.whistle(caller)
    run(dogs, s, 12, undefined, { dogs: true, each(t) {
      if (t < 6) dogs.whistle(caller)
      if (t > .6 && t < .8) assert.ok(c.pose.cock > .8 && c.pose.alert > .8)
      for (const v of dogs.calls) {
        const dog = dogs.list.find(d => d.x === v.x && d.z === v.z)
        assert.ok(dog.pose.bark > .9 && v.y === dog.y)
        if (!barks.length) assert.ok(dog === c && sin(dog.yaw) > .9, 'turned to the caller')
        barks.push({ t, shut: v.shut })
      }
    } })
    assert.deepEqual(barks.map(v => v.shut), chance < .5 ? [false, true] : [false])
    assert.ok(barks[0].t > .8 && barks[0].t < 1.4)
    if (barks[1]) assert.ok(barks[1].t - barks[0].t > .8)
    assert.ok(dogs.list.every(d => d.mode === 'rest'))
  }
})

test('a meal interrupts the answer, then a whistle calls the friendly dog to the end of its chain', () => {
  const land = livestock({ ground: flat, trees: { each() {} }, random: dice(4) }), s = { ...day, x: rx + 24, z: rz }
  land.step(s, step)
  const c = theDog(land), voices = []
  land.whistle(s)
  visit(land, s, .4, () => ({}))
  assert.equal(c.mode, 'watch')
  const drops = new Map([[7, { k: [...likesOf('dog')][0], x: c.x, y: 0, z: c.z }]])
  const hear = () => { for (const v of land.voices) voices.push(v.name ?? v.kind) }
  visit(land, s, 8, () => ({}), () => {
    hear()
    for (const id of land.cleared) drops.delete(id)
    if (c.mode === 'eat') land.whistle(s)
  }, undefined, undefined, drops)
  assert.ok(land.friendly(c) && !drops.size && c.mode === 'rest')
  land.whistle(s)
  visit(land, s, 3, () => ({}), hear)
  assert.ok(c.mode === 'greet' && c.pose.wags > .9 && c.x - rx > chained.chain - .6)
  assert.deepEqual(voices.filter(v => ['dog', 'whine', 'gobble'].includes(v)), ['gobble', 'whine'])
  visit(land, s, 10, () => ({}))
  assert.ok(c.mode === 'rest' && c.pose.lie > .9)
})

test('a blast scatters the hens and wakes a watchdog, then both yards settle', () => {
  const land = livestock({ ground: flat, trees: { each() {} }, random: dice(9) })
  const y = henYards[1], s = { ...day, x: y.x - 18, z: y.z }
  land.step(s, step, [], 5000)
  const hens = land.list.filter(c => c.yard === y)
  assert.ok(hens.length)
  land.disturb({ kind: 'blast', x: y.x, y: 0, z: y.z, radius: 14 })
  land.step(s, step, [], 5000)
  assert.ok(hens.every(c => c.mode === 'flee'))
  assert.ok(land.voices.some(v => v.name === 'cackle' || v.name === 'flutter'))
  visit(land, s, 3, () => ({}))
  assert.ok(hens.every(c => c.mode !== 'flee'))
  Object.assign(s, off(32))
  land.step(s, step, [], 5000)
  const dog = theDog(land)
  assert.equal(dog.mode, 'rest')
  land.disturb({ kind: 'blast', x: dog.x + 5, y: dog.y, z: dog.z, radius: 9 })
  let barks = 0
  visit(land, s, 2, () => ({}), () => { barks += land.voices.filter(v => v.kind === 'dog').length })
  assert.ok(barks && dog.mode === 'watch')
  visit(land, s, 2, () => ({}))
  assert.equal(dog.mode, 'rest')
})

test('a chained dog growls, rushes out, and never gets past its chain or at anybody', () => {
  const land = livestock({ ground: flat, trees: { each() {} }, random: dice(21) }), s = { ...day, ...off(30) }, modes = [], names = new Set()
  let most = 0, least = Infinity, barks = 0
  visit(land, s, 26, t => off(Math.max(2, 30 - 1.4 * t)), () => {
    const c = theDog(land)
    if (c && modes.at(-1) !== c.mode) modes.push(c.mode)
    if (!c) return
    most = Math.max(most, hypot(c.x - rx, c.z - rz))
    least = Math.min(least, hypot(c.x - s.x, c.z - s.z))
    for (const v of land.voices) { if (v.name) names.add(v.name); barks += v.kind === 'dog' }
  })
  assert.deepEqual(modes.slice(0, 3), ['rest', 'watch', 'rush'])
  assert.ok(names.has('growl') && names.has('chain') && barks > 12, `${[...names]} and ${barks} barks`)
  assert.ok(most <= chained.chain + .01, `it got ${most} m from the ring`)
  assert.ok(least > .7, `it came within ${least} m`)
  // Whoever stands still long enough is let be.
  visit(land, s, patience + 8, () => ({}))
  assert.equal(theDog(land).mode, 'watch')
  visit(land, s, 14, t => off(2 + 3 * t))
  visit(land, s, 8, () => ({}))
  assert.equal(theDog(land).mode, 'rest')
  assert.ok(theDog(land).pose.lie > .9)
})

test('something with meat in it makes a friend of the dog, whoever gives it', () => {
  const food = [...likesOf('dog')][0], near = off(chained.chain + .8)
  const calm = (land, s, others) => {
    let barks = 0
    visit(land, s, 6, () => ({ food: undefined }), t => { if (t > 1) barks += land.voices.filter(v => v.kind === 'dog').length }, others)
    return !barks && theDog(land).mode === 'greet' && land.friendly(theDog(land))
  }
  // From the hand.
  const land = livestock({ ground: flat, trees: { each() {} }, random: dice(2) }), s = { ...day, ...near }
  visit(land, s, 5, () => near)
  const face = () => { const c = theDog(land); s.yaw = Math.atan2(-(c.x - s.x), -(c.z - s.z)) }
  face()
  assert.equal(land.action(s), null, 'an empty hand is no use yet')
  const hungryDog = land.action(s, kind => likesOf(kind).has(food))
  assert.equal(hungryDog?.kind, 'dog')
  assert.ok(!land.canPet(hungryDog))
  s.food = food
  assert.equal(land.action(s)?.kind, 'dog')
  s.food = null
  assert.equal(land.feed(s, food, {}), null)
  assert.ok(land.feed(s, food, hungryDog))
  assert.ok(calm(land, s))
  face()
  assert.equal(land.action(s)?.kind, 'dog', 'it can be petted with an empty hand')
  assert.ok(land.canPet(theDog(land)))
  assert.ok(land.pet(theDog(land)))
  // A friend gives it, and this player sees the portion go.
  const seen = livestock({ ground: flat, trees: { each() {} }, random: dice(2) }), me = { ...day, ...off(20) }, dog = () => theDog(seen)
  const friend = left => t => { const c = dog(); return [{ slot: 2, ...near, yaw: c ? Math.atan2(-(c.x - near.x), -(c.z - near.z)) : 0, food, left: t > 4 && left ? 2 : 3 }] }
  visit(seen, me, 6, () => ({}), undefined, friend(true))
  assert.ok(seen.friendly(dog()))
  // Thrown on the ground within its reach.
  const third = livestock({ ground: flat, trees: { each() {} }, random: dice(2) }), at = off(2.2), drops = new Map([[7, { k: food, x: at.x, y: 0, z: at.z }]]), gone = []
  visit(third, { ...day, ...off(chained.chain + 3) }, 8, () => ({}), () => { for (const id of third.cleared) { gone.push(id); drops.delete(id) } }, undefined, undefined, drops)
  assert.deepEqual(gone, [7])
  assert.ok(third.friendly(theDog(third)))
})

test('a dog recognises a feeder at a distance and briefly distrusts the one who threw paper', () => {
  const land = livestock({ ground: flat, where: () => false, random: dice(1) })
  const s = { ...day, ...off(chained.chain + .8) }, far = off(chained.chain + 8)
  visit(land, s, 5, () => ({}))
  const c = theDog(land)
  s.yaw = Math.atan2(s.x - c.x, s.z - c.z)
  assert.equal(land.feed({ ...s, food: [...likesOf('dog')][0] }), c)
  visit(land, s, 6, () => far)
  assert.equal(c.mode, 'greet')
  visit(land, s, 2, () => off(20), null, () => [{ slot: 0, ...far }])
  assert.equal(c.mode, 'rest')
  const passer = () => [{ slot: 0, ...off(chained.chain + 2) }]
  land.disturb({ kind: 'paper', x: c.x, y: c.y, z: c.z, radius: 2, by: 0 })
  visit(land, s, 3, () => ({}), null, passer)
  assert.equal(c.mode, 'watch')
  visit(land, s, 1, () => far)
  assert.equal(c.mode, 'greet')
  visit(land, s, 16, () => off(20), null, passer)
  assert.equal(c.mode, 'greet')
})

test('a dog behind wire stays there, and one in a garage keeps to its door', () => {
  const pen = watchdogs.find(d => d.kind === 'run'), hole = watchdogs.find(d => d.kind === 'hole')
  const land = livestock({ ground: flat, trees: { each() {} }, random: dice(6) }), s = { ...day }, along = t => { const [x, z] = pen.run.point(-5 + 1.3 * t, pen.d / 2 + 1.2); return { x, z } }
  let followed = 0
  visit(land, s, 8, along, t => {
    const c = theDog(land, pen)
    assert.ok(pen.run.contains(c.x, c.z, .01), 'it is out')
    if (t > 3) followed = Math.max(followed, hypot(c.x - s.x, c.z - s.z))
  })
  assert.ok(followed < 3.4, `it falls ${followed} m behind`)
  const [hx, hz] = hole.hole, front = d => ({ x: hx - sin(hole.a) * d, z: hz + cos(hole.a) * d }), other = livestock({ ground: flat, trees: { each() {} }, random: dice(6) }), me = { ...day }, names = new Set()
  visit(other, me, 9, t => front(Math.max(1.6, 14 - 2 * t)), () => {
    const c = theDog(other, hole)
    assert.ok((c.x - hx) * -sin(hole.a) + (c.z - hz) * cos(hole.a) < 0, 'its body is inside')
    for (const v of other.voices) names.add(v.name ?? v.kind)
  })
  for (const name of ['growl', 'thump', 'dog']) assert.ok(names.has(name), name)
})

test('a thunderstorm sends a barking dog indoors even if the visitor stays', () => {
  const s = { ...day, ...off(chained.chain + 1) }, pack = kennels({ ground: flat, random: dice(4) })
  const stand = () => [person('me', s.x, s.z)]
  run(pack, s, 4, stand, { dogs: true })
  const c = theDog(pack)
  assert.equal(c.mode, 'rush')
  s.weather = 'thunderstorm'
  run(pack, s, 12, stand, { dogs: true })
  assert.ok(chained.kennel.contains(c.x, c.z, 0) && c.pose.lie > .9)
  s.weather = 'clear'
  run(pack, s, 3, stand, { dogs: true })
  assert.equal(c.mode, 'rush')
})

test('in the wet and in winter the dogs lie in their kennels', () => {
  for (const more of [{ weather: 'rain' }, { season: 3 }, { timeOfDay: 'night' }]) {
    const pack = kennels({ ground: flat, random: dice(4) }), s = { ...day, ...more, ...off(40) }
    run(pack, s, 12, () => [person('me', s.x, s.z)], { dogs: true })
    const c = pack.list.find(c => c.id === 'dog ' + chained.id)
    assert.ok(chained.kennel.contains(c.x, c.z, 0), JSON.stringify(more))
  }
  // Caught outside by a shower, it goes in by the front and lies with its nose out.
  const pack = kennels({ ground: flat, random: dice(4) }), s = { ...day, ...off(40) }
  run(pack, s, 2, undefined, { dogs: true })
  const c = pack.list.find(c => c.id === 'dog ' + chained.id)
  assert.ok(!chained.kennel.contains(c.x, c.z, 0))
  s.weather = 'rain'
  run(pack, s, 12, undefined, { dogs: true })
  assert.ok(chained.kennel.contains(c.x, c.z, 0) && Math.abs(Math.sin((c.yaw + chained.a) / 2)) < .1 && c.pose.lie > .9)
})

test('hens and dogs stand on the trodden earth, and a dog in its kennel on the boards', () => {
  const earth = .046, drawn = (x, y, z) => y + earth, open = () => true
  const y = henYards[1], land = livestock({ ground: flat, trees: { each() {} }, random: dice(9) }), s = { ...day, x: y.run.x - 5, z: y.run.z, food: [...likesOf('hen')][0] }
  land.explore({ open, level: flat, drawn })
  visit(land, s, 9, () => ({}), t => {
    if (t > 1) for (const c of land.list) if (c.kind === 'hen') assert.ok(Math.abs(c.y - earth) < .002, `${c.id} at ${c.y}`)
  })
  const hen = land.list.find(c => c.kind === 'hen')
  Object.assign(s, { x: hen.x + 1, z: hen.z, yaw: PI / 2 })
  assert.ok(land.feed(s))
  assert.ok(land.scraps.length && land.scraps.every(c => c.to[1] > earth), 'the grain lies on top')

  const chained = watchdogs.find(d => d.kind === 'chain'), guard = livestock({ ground: flat, trees: { each() {} }, random: dice(4) }), me = { ...day, x: chained.ring[0] + 40, z: chained.ring[1] }
  guard.explore({ open, level: () => 1.1, drawn })
  visit(guard, me, 3, () => ({}))
  const dog = () => guard.list.find(c => c.id === 'dog ' + chained.id)
  assert.ok(Math.abs(dog().y - earth) < .002, `outside at ${dog().y}`)
  me.weather = 'rain'
  visit(guard, me, 12, () => ({}))
  assert.ok(chained.kennel.contains(dog().x, dog().z, 0) && Math.abs(dog().y - .06) < .002, `inside at ${dog().y}`)
  // Its chain lies on the earth too, while the peg is driven into the soil.
  assert.ok(guard.ground(0, 0) === 0 && guard.stand(0, 0) === earth)
})

test('the bodies are whole in every coat and every pose', () => {
  const states = [{}, { go: 1, gait: 'trot', phase: .3 }, { go: 1, gait: 'bound', phase: .7 }, { lie: 1, doze: 1 }, { sit: 1, wags: 1, pant: 1 }, { rear: .8, bark: 1, snarl: 1 }, { eat: 1 }, { peck: 1, scratch: 1 }, { flap: 1, gape: 1 }, { crow: 1 }]
  for (const [coats, shape, pose, rest, tall] of [[dogCoats, dogGeometry, dogPose, dogRest, 1.1], [henCoats, henGeometry, henPose, henRest, .62]]) {
    for (const coat of Object.keys(coats)) {
      const g = shape(coat)
      for (const name of ['position', 'normal', 'color', 'skinIndex', 'skinWeight']) assert.ok(g.attributes[name].array.every(Number.isFinite), `${coat} ${name}`)
      g.computeBoundingBox()
      assert.ok(g.boundingBox.max.y < tall && g.boundingBox.min.y > -.02 && g.index.count < 90000, `${coat}: ${g.boundingBox.max.y}, ${g.index.count}`)
    }
    const rig = animalRig(rest)
    for (const state of states) {
      rig.pose(pose({ ...stillness(), time: 3.3, seed: 2, ...state }, rest))
      for (const bone of rig.bones) assert.ok(bone.elements.every(Number.isFinite), JSON.stringify(state))
    }
  }
})

test('a different dog coat needs only new colours, with a separate pose for each dog', () => {
  const first = creature('dog', { variant: 'black' }).mesh
  hush(first.geometry) // The first dog was drawn before the other dogs arrived.
  for (const variant of Object.keys(dogCoats)) {
    const dog = creature('dog', { variant }).mesh
    const g = dog.geometry, expected = dogGeometry(variant)
    assert.notEqual(dog.skeleton, first.skeleton)
    assert.equal(g.index, first.geometry.index)
    assert.deepEqual(g.index.array, expected.index.array)
    for (const [name, attribute] of Object.entries(expected.attributes)) {
      assert.deepEqual(g.attributes[name].array, attribute.array)
      if (name !== 'color') assert.equal(g.attributes[name], first.geometry.attributes[name])
      else if (variant !== 'black') assert.notEqual(g.attributes.color, first.geometry.attributes.color)
    }
  }
  assert.notEqual(creature('fox').mesh.geometry.index, first.geometry.index)
})

test('the chain reaches from its peg to the collar and never sinks into the ground', () => {
  const hill = (x, z) => .05 * x + .02 * z
  for (const to of [[3.4, .7, 0], [.6, .4, .5], [0, .3, -2]]) {
    const line = chainLine([0, .19, 0], [to[0], hill(to[0], to[2]) + to[1], to[2]], 4, hill, 3)
    assert.ok(hypot(line[0][0], line[0][2]) < .01 && hypot(line.at(-1)[0] - to[0], line.at(-1)[2] - to[2]) < .01)
    for (const [x, y, z] of line) assert.ok(y >= hill(x, z) + .01)
    for (let i = 1; i < line.length; i++) assert.ok(new T.Vector3(...line[i]).distanceTo(new T.Vector3(...line[i - 1])) < .16)
  }
})

test('the voices are clean, and come from where the animal is', () => {
  for (const kind of yardVoices) for (let take = 0; take < yardTakes; take++) {
    const steps = yardWave(kind, take)
    let r
    do r = steps.next(); while (!r.done)
    const wave = r.value, peak = wave.reduce((a, v) => Math.max(a, Math.abs(v)), 0)
    assert.ok(wave.every(Number.isFinite) && peak > .5 && peak <= .81, `${kind} ${take}: ${peak}`)
    assert.ok(Math.abs(wave[0]) < .01 && Math.abs(wave.at(-1)) < .01)
  }
  const s = { x: 0, z: 0, yaw: 0 }, east = yardHeard('growl', { x: 5, z: 0 }, s), far = yardHeard('growl', { x: 25, z: 0 }, s)
  assert.ok(east.pan > .4 && far.level < east.level && !yardHeard('growl', { x: 60, z: 0 }, s))
  assert.ok(yardHeard('dog', { x: 3, z: 0, shut: true }, s).dull < 1600)
  assert.ok(yardHeard('dog', { x: 1, z: 0 }, s).level < .4, 'a fright, not a blow')
})
