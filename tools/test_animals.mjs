import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { animals, eats, elkOut, elkPerDay, elkPlaces, hiding, homeIn, homes, isAbout, likesOf } from '../src/animalPlan.js'
import { onHand, wildlife } from '../src/animals.js'
import { animalRig, bodies, stillness } from '../src/animalPose.js'
import { animalGeometry, restOf } from '../src/animalModel.js'
import { animalShapesAhead, animalView, creature } from '../src/animalView.js'
import { programKind } from '../src/warmUp.js'
import { along, herdAt, herdMiddle, herdSize, herdSpot, roundLength, roundTime, drivePace } from '../src/herdPlan.js'
import { play } from '../src/gameMode.js'
import { food } from '../src/foodPlan.js'
import { houseDistance, landCover } from '../src/fieldPlan.js'
import { dice } from '../src/snakePlan.js'

const { hypot, sin, cos, PI, max, abs } = Math
const town = JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url), 'utf8'))
const fair = { season: 1, timeOfDay: 'daytime', weather: 'clear' }
const about = more => Object.keys(animals).filter(k => isAbout(k, { ...fair, ...more }))
// Trees on a grid of eight metres.
const trees = { each(x, z, r, visit) {
  for (let i = Math.ceil((x - r) / 8); i <= (x + r) / 8; i++) for (let j = Math.ceil((z - r) / 8); j <= (z + r) / 8; j++) visit(i * 8, j * 8, 16, false)
} }
function setting(kind, more = {}) {
  const s = { mode: 'walk', x: 4, z: 4, yaw: 0, crouch: 0, food: null, ...fair, ...more }
  const wild = wildlife({ ground: () => 0, where: (x, z, k) => k === kind, trees, random: dice(5), now: () => 3 * 864e5, edges: more.edges })
  const run = (seconds, each = () => {}, others = []) => {
    for (let t = 0; t < seconds; t += 1 / 30) {
      wild.step(s, 1 / 30, others, 1000 + (run.time += 1 / 30))
      if (each(t)) return t
    }
  }
  run.time = 0
  run(.04)
  const near = () => wild.list.filter(c => c.kind === kind).sort((a, b) => hypot(a.x - s.x, a.z - s.z) - hypot(b.x - s.x, b.z - s.z))[0]
  const gap = c => hypot(c.x - s.x, c.z - s.z)
  // Stand so far east of the nearest one.
  const beside = d => {
    const { id, x, z } = near()
    Object.assign(s, { x: x + d, z })
    run(.04)
    return wild.list.find(c => c.id === id)
  }
  return { s, wild, run, near, gap, beside }
}

test('each animal keeps its hours and seasons', () => {
  assert.deepEqual(about(), ['squirrel', 'hare', 'cow'])
  assert.deepEqual(about({ timeOfDay: 'evening' }), ['squirrel', 'hedgehog', 'hare', 'elk', 'cow'])
  assert.deepEqual(about({ timeOfDay: 'night' }), ['hedgehog', 'hare', 'elk'])
  assert.deepEqual(about({ season: 3, timeOfDay: 'evening' }), ['squirrel', 'hare', 'elk'])
  assert.deepEqual(about({ weather: 'thunderstorm', timeOfDay: 'evening' }), [])
  assert.ok(isAbout('elk', { ...fair, weather: 'mist' }) && !hiding({ ...fair, weather: 'mist' }) && hiding(fair))
})
test('what stands in the way is looked at only where the land suits an animal', () => {
  const s = { mode: 'walk', x: 4, z: 4, yaw: 0, ...fair }, east = x => x > 20, asked = []
  const wild = wildlife({ ground: () => 0, where: east, trees, random: dice(5), now: () => 3 * 864e5 })
  wild.explore({ open: (x, z) => asked.push(x) && z > 0, level: () => 0 })
  wild.step(s, 1 / 30, [], 1000)
  assert.ok(asked.length > 3 && asked.every(east), asked.join())
  const wildlings = wild.list.filter(c => c.kind !== 'cow')
  assert.ok(wildlings.length && wildlings.every(({ home }) => east(home.x) && home.z > 0))
})
test('they like food that can be had here', () => {
  for (const kind of ['squirrel', 'hedgehog', 'cow']) {
    assert.ok(likesOf(kind).size > 3, kind)
    for (const id of likesOf(kind)) assert.ok(food(id), id)
  }
  assert.ok(eats('squirrel', 'semechki') && eats('cow', 'borodinsky') && eats('hedgehog', 'sosiski'))
  assert.ok(!eats('squirrel', 'sosiski') && !eats('elk', 'borodinsky') && !eats('hare', null))
})
test('homes stay in their square and are the same for everybody', () => {
  for (const kind in homes) {
    const s = { ...fair, timeOfDay: 'evening' }, { cell, share } = homes[kind]
    let count = 0
    for (let i = -20; i < 20; i++) for (let j = -20; j < 20; j++) {
      const p = homeIn(kind, i, j, s, () => true)
      assert.deepEqual(p, homeIn(kind, i, j, s, () => true))
      if (!p) continue
      count++
      assert.ok(p.x > i * cell && p.x < (i + 1) * cell && p.z > j * cell && p.z < (j + 1) * cell)
    }
    assert.ok(abs(count / 1600 - share) < .06, `${kind}: ${count}`)
    assert.equal(homeIn(kind, 1, 1, s, () => false), undefined)
  }
})
test('checking only nearby squares finds the same homes, including one exactly at the limit', () => {
  const s = { ...fair, mode: 'walk', timeOfDay: 'evening', yaw: 0 }
  const edge = homeIn('hedgehog', -1, -1, s, () => true)
  let checked = 0, full = 0
  const wild = wildlife({ ground: () => 0, where: () => ++checked, trees, random: dice(5) })
  for (const [x, z] of [[edge.x - animals.hedgehog.sight, edge.z], [40, -96], [-40, 96], [0, 0]]) {
    Object.assign(s, { x, z })
    wild.step(s, 1 / 60, [], 1000)
    const expected = []
    for (const kind in homes) {
      const { cell } = homes[kind], { sight, shy } = animals[kind]
      const a = Math.floor(x / cell), b = Math.floor(z / cell)
      for (let i = a - 2; i <= a + 2; i++) for (let j = b - 2; j <= b + 2; j++) {
        const p = homeIn(kind, i, j, s, () => ++full)
        if (!p) continue
        const d = hypot(p.x - x, p.z - z)
        if (d <= sight && d > shy + 3) expected.push(p.id)
      }
    }
    assert.deepEqual(wild.list.map(c => c.id), expected)
    if (z === edge.z) assert.ok(expected.includes(edge.id))
  }
  assert.ok(checked < full * .65, `${checked} ground checks instead of ${full}`)
})
test('small feet stand on the paving, and go up and down its edge without a jump', () => {
  const { s, wild, run, beside } = setting('hedgehog', { timeOfDay: 'evening' }), level = (x, z) => .05 * x + .02 * z, seen = new Set()
  let known = false
  // Strips of paving two metres wide with grass between them.
  const paved = x => Math.floor(x / 2) % 2 === 0
  wild.explore({ open: () => true, level, drawn: (x, y) => known ? paved(x) ? y + .09 : y : undefined })
  const c = beside(6)
  run(2)
  assert.ok(abs(c.y - level(c.x, c.z)) < 1e-9, 'nothing is known of the paving yet')
  known = true
  let was = c.y - level(c.x, c.z), settled = 0, side = paved(c.x)
  run(240, () => {
    Object.assign(s, { x: c.x + 6, z: c.z })
    const lift = c.y - level(c.x, c.z)
    assert.ok(abs(lift - was) < .04, `jumped ${was.toFixed(3)} to ${lift.toFixed(3)}`)
    was = lift
    if (paved(c.x) !== side) [side, settled] = [!side, 0]
    if (++settled < 20) return
    assert.ok(abs(lift - (side ? .09 : 0)) < .003, `${lift.toFixed(3)} on ${side ? 'paving' : 'grass'}`)
    seen.add(side)
  })
  assert.equal(seen.size, 2, 'it was on both')
})
test('a squirrel comes down from its trunk onto what is drawn there', () => {
  const { wild, run } = setting('squirrel')
  wild.explore({ open: () => true, level: () => 0, drawn: (x, y) => y + .05 })
  let first = 0
  run(120, () => {
    for (const c of wild.list) if (!c.up && !c.fall) {
      first++
      assert.ok(abs(c.y - .05) < 1e-6, String(c.y))
    }
  })
  assert.ok(first > 100, `${first} times on the ground`)
})
test('a few elk are out, far apart, and in other places on another day', () => {
  const places = elkPlaces((x, z) => x > -1500 && z > -1500 ? 1 : undefined), one = elkOut(places, 20000), two = elkOut(places, 20001)
  assert.equal(one.length, elkPerDay)
  assert.deepEqual(one, elkOut(places, 20000))
  assert.notDeepEqual(one.map(p => p.id), two.map(p => p.id))
  for (const a of one) for (const b of one) assert.ok(a === b || hypot(a.x - b.x, a.z - b.z) > 500)
})

test('the cows stay in the meadow, well outside the town', () => {
  const kind = landCover(town.areas), house = houseDistance(town.buildings, 200)
  for (let t = 0; t < roundTime; t += 6) for (let i = 0; i <= herdSize; i++) {
    const { x, z } = herdSpot(i, t)
    assert.equal(kind(x, z), 8, `${x} ${z}`)
    assert.ok(house(x, z) >= 200, `${x} ${z}`)
    // Gardens and allotments are part of the town too.
    for (const [dx, dz] of [[90, 0], [-90, 0], [0, 90], [0, -90]]) assert.notEqual(kind(x + dx, z + dz), 7)
  }
})
test('the herd goes round at a walk without a jump, and stops to graze', () => {
  let was = herdAt(0), grazing = 0
  assert.ok(roundTime > 2400 && roundTime < 4200)
  for (let t = 1; t <= roundTime + 5; t++) {
    const now = herdAt(t), moved = (now.far - was.far + roundLength) % roundLength
    assert.ok(moved <= drivePace + 1e-6 && moved >= 0, `${t} ${moved}`)
    assert.ok(abs(now.spread - was.spread) < .05)
    grazing += now.spread > .5
    was = now
  }
  assert.ok(grazing > 900 && grazing < .6 * roundTime)
  const a = along(-.5), b = along(.5)
  assert.ok(hypot(a.x - b.x, a.z - b.z) < 1.2)
})
test('cows walk after their places, keep apart and never slide', () => {
  const clock = 100, mid = herdMiddle(clock), { s, wild } = setting('none', { x: mid.x + 30, z: mid.z })
  wild.step({ ...s, x: 5000 }, .03, [], clock)
  wild.step(s, .03, [], clock)
  assert.equal(wild.list.length, herdSize)
  const old = new Map()
  for (let t = 0; t < 1500; t += 1 / 20) {
    Object.assign(s, { x: herdMiddle(clock + t).x + 30, z: herdMiddle(clock + t).z })
    wild.step(s, 1 / 20, [], clock + t)
    for (const c of wild.list) {
      const p = old.get(c.id), spot = herdSpot(c.order, clock + t)
      if (p) assert.ok(hypot(c.x - p[0], c.z - p[1]) < .16, 'jump')
      assert.ok(hypot(spot.x - c.x, spot.z - c.z) < (spot.spread ? 36 : 22), `${c.id} is ${hypot(spot.x - c.x, spot.z - c.z)} m behind`)
      if (c.speed > .3) assert.ok(c.pose.go > .3 && c.pose.eat < .75)
      old.set(c.id, [c.x, c.z])
    }
  }
  for (const a of wild.list) for (const b of wild.list) assert.ok(a === b || hypot(a.x - b.x, a.z - b.z) > 1)
  assert.ok(hypot(wild.herder.x - herdMiddle(1600).x, wild.herder.z - herdMiddle(1600).z) < 45)
})
test('cows round somebody with bread each keep a side and never stand in one another', () => {
  const clock = 100, mid = herdMiddle(clock), { s, wild } = setting('none', { x: mid.x + 6, z: mid.z + 6, yaw: PI / 4, food: 'borodinsky' })
  wild.step({ ...s, x: 5000 }, .03, [], clock)
  const along = c => [-.75, 0, .75].map(l => [c.x + Math.sin(c.yaw) * l, c.z + Math.cos(c.yaw) * l]), gap = (a, b) => Math.min(...along(a).flatMap(p => along(b).map(q => hypot(p[0] - q[0], p[1] - q[1]))))
  let least = Infinity, close = Infinity
  for (let t = 0; t < 40; t += 1 / 30) {
    wild.step(s, 1 / 30, [], clock + t)
    if (t < 25) continue
    const cows = wild.list
    for (const a of cows) {
      close = Math.min(close, ...along(a).map(p => hypot(p[0] - s.x, p[1] - s.z)))
      for (const b of cows) if (a !== b) least = Math.min(least, gap(a, b))
    }
  }
  const guests = wild.list.filter(c => hypot(c.x - s.x, c.z - s.z) < 2.7)
  assert.equal(guests.length, 3)
  assert.ok(least > .8, `two cows ${least.toFixed(2)} m apart`)
  assert.ok(close > .7, `a cow ${close.toFixed(2)} m from the visitor`)
})
test('a cow comes for bread, and nobody walks through her', () => {
  const clock = 100, mid = herdMiddle(clock), { s, wild } = setting('none', { x: mid.x + 6, z: mid.z + 6, yaw: PI / 4, food: 'borodinsky' })
  wild.step({ ...s, x: 5000 }, .03, [], clock)
  let t = 0
  for (; t < 60 && !wild.action(s); t += 1 / 20) wild.step(s, 1 / 20, [], clock + t)
  const c = wild.action(s)
  assert.equal(c?.kind, 'cow')
  assert.ok(wild.blocks(c.x, c.z) && !wild.blocks(c.x + 2, c.z + 2))
  s.food = 'alenka'
  assert.equal(wild.action(s), null)
  assert.equal(wild.action(s, kind => eats(kind, 'borodinsky')), c)
  assert.equal(wild.feed(s, 'borodinsky', {}), null)
  assert.equal(wild.feed(s, 'borodinsky', c), c)
  assert.equal(s.food, 'alenka')
  assert.equal(c.mode, 'eat')
})

test('a squirrel takes seeds from the hand of whoever stands still', () => {
  const { s, wild, run, beside } = setting('squirrel', { food: 'semechki' })
  beside(14)
  assert.ok(run(90, () => wild.action(s)) < 90, 'nobody came')
  const c = wild.action(s)
  assert.ok(hypot(c.x - s.x, c.z - s.z) < 1.45)
  assert.equal(wild.feed(s), c)
  assert.equal(wild.held, c)
  run(onHand.up + 1)
  assert.equal(c.mode, 'hand')
  assert.ok(c.pose.sit > .8 && c.pose.eat > .5)
  run(onHand.stay + 1)
  assert.equal(wild.held, null)
  assert.ok(hypot(c.x - s.x, c.z - s.z) < 14 && c.mode !== 'hand')
})
test('it jumps down when that person walks off, and only comes for what it likes', () => {
  const { s, wild, run, beside } = setting('squirrel', { food: 'semechki' })
  beside(14)
  run(90, () => wild.feed(s))
  assert.ok(wild.held)
  run(1.5)
  run(2.5, () => { s.x += .13 })
  assert.equal(wild.held, null)
  const other = setting('squirrel', { food: 'borodinsky' })
  assert.equal(other.run(60, () => other.wild.action(other.s)), undefined)
})
test('a squirrel flees up the nearest trunk and hides behind it', () => {
  const { s, wild, run, beside } = setting('squirrel')
  beside(24)
  run(60, () => wild.list.some(c => c.mode === 'forage' && c.age > 1))
  const c = wild.list.find(c => c.mode === 'forage')
  assert.ok(c)
  const up = run(25, () => {
    if (c.mode === 'trunk' && c.h > 4) return true
    const d = hypot(c.x - s.x, c.z - s.z) || 1
    if (d > 2) {
      s.x += (c.x - s.x) / d * .12
      s.z += (c.z - s.z) / d * .12
    }
  })
  assert.ok(up, `${c.mode} ${c.h}`)
  run(3)
  const { tree } = c
  assert.ok(sin(c.a) * (tree.x - s.x) + cos(c.a) * (tree.z - s.z) > 0, 'on the near side')
})

test('a nearby blast starts a hare and sends a squirrel up its tree while the walker stands still', () => {
  for (const kind of ['hare', 'squirrel']) {
    const { near, wild, run } = setting(kind), c = near()
    const blast = { kind: 'blast', x: c.x + 3, y: 0, z: c.z, radius: 8 }
    wild.disturb(blast)
    run(2.5)
    if (kind === 'hare') {
      assert.equal(c.mode, 'flee')
      assert.ok(hypot(c.x - blast.x, c.z - blast.z) > 10)
    } else {
      assert.equal(c.mode, 'trunk')
      assert.ok(c.h > 5)
    }
  }
})

test('at the onset of thunder the hedgehog runs for cover and the squirrel climbs to safety', () => {
  for (const kind of ['hedgehog', 'squirrel', 'hare']) {
    const { s, run, wild, near } = setting(kind, { timeOfDay: 'evening' }), c = near()
    const home = { x: c.x, y: c.y, z: c.z }
    s.weather = 'thunderstorm'
    run(.1)
    assert.ok(wild.list.includes(c) && c.alarm)
    run(1.6)
    if (kind === 'squirrel') assert.ok(c.y > home.y + 2)
    else assert.ok(hypot(c.x - home.x, c.z - home.z) > .25)
    run(17)
    assert.equal(wild.list.length, 0)
    s.weather = 'clear'
    run(.1)
    assert.ok(near())
  }
})

test('a hedgehog curls up for an impact close by, then uncurls on its own', () => {
  const { near, wild, run } = setting('hedgehog', { timeOfDay: 'evening' }), c = near()
  const impact = { kind: 'impact', x: c.x, y: c.y, z: c.z, radius: 2 }
  wild.disturb({ ...impact, y: c.y + 3 })
  run(.2)
  assert.notEqual(c.mode, 'ball')
  wild.disturb(impact)
  let huffs = 0
  run(.5, () => { huffs += wild.sounds.filter(s => s.name === 'huff').length })
  assert.equal(huffs, 1)
  assert.ok(c.mode === 'ball' && c.pose.ball > .8)
  run(6)
  assert.notEqual(c.mode, 'ball')
})
test('a hedgehog curls up when somebody walks up, and uncurls when it is quiet', () => {
  const { s, wild, run, beside } = setting('hedgehog', { timeOfDay: 'evening' })
  const c = beside(6)
  assert.ok(c)
  run(6, () => { s.x += .04 * Math.sign(c.x - s.x); return c.mode === 'ball' })
  run(.5)
  assert.equal(c.mode, 'ball')
  assert.ok(c.pose.ball > .8)
  s.x = c.x + 1.7
  run(5)
  assert.notEqual(c.mode, 'ball')
  s.food = 'sosiski'
  assert.ok(run(40, () => { s.yaw = Math.atan2(s.x - c.x, s.z - c.z); return wild.action(s) === c }) < 40)
  assert.equal(wild.feed(s), c)
  run(2)
  assert.equal(c.mode, 'eat')
})
test('a hare lies low by day until it is almost trodden on, and is off for good', () => {
  for (const timeOfDay of ['daytime', 'evening']) {
    const { s, run, gap, wild, beside } = setting('hare', { timeOfDay }), c = beside(44), form = timeOfDay === 'daytime'
    assert.equal(c.mode === 'form', form)
    let least = 99
    run(30, () => {
      if (c.mode === 'flee') return true
      least = gap(c)
      s.x += .125 * Math.sign(c.x - s.x)
    })
    assert.equal(c.mode, 'flee')
    assert.ok(form ? least < 6 && least > 3 : least > 12 && least < 17, `${timeOfDay} ${least}`)
    assert.ok(wild.sounds.some(p => p.name === 'bound' && p.x === c.x && p.z === c.z))
    run(3, () => { assert.ok(!wild.sounds.some(p => p.name === 'bound' && p.x === c.x && p.z === c.z)) })
    assert.ok(gap(c) > 18, `${gap(c)}`)
    run(8)
    assert.ok(!wild.list.includes(c))
  }
})
test('whoever creeps gets nearer to a hare than whoever runs', () => {
  const start = (step, crouch) => {
    const { s, run, gap, beside } = setting('hare', { timeOfDay: 'evening', crouch }), c = beside(44)
    let least = 99
    run(90, () => {
      if (c.mode === 'flee') return true
      least = gap(c)
      s.x += step / 30 * Math.sign(c.x - s.x)
    })
    return least
  }
  assert.ok(start(1.5, .67) + 4 < start(3.8, 0) && start(3.8, 0) + 8 < start(8, 0))
})
test('Lightfoot lets a walker approach a hare without silencing companions or blasts', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const approach = (more, friend = false) => {
    const { s, wild, beside } = setting('hare', { timeOfDay: 'evening', lightfoot: 10, ...more })
    const hare = beside(44)
    s.x = hare.x + 13
    s.z = hare.z
    const step = () => wild.step(s, 1 / 30, friend ? [{ slot: 1, x: s.x, z: s.z }] : [])
    step()
    assert.notEqual(hare.mode, 'flee')
    s.x -= .13
    step()
    return { hare, wild, step }
  }
  const { hare, wild, step } = approach({})
  assert.equal(hare.mode, 'listen')
  wild.disturb({ kind: 'blast', x: hare.x, z: hare.z, y: hare.y, radius: 10 })
  step()
  assert.equal(hare.mode, 'flee')
  assert.equal(approach({ lightfoot: 0 }).hare.mode, 'flee')
  assert.equal(approach({ swimming: true }).hare.mode, 'flee')
  assert.equal(approach({}, true).hare.mode, 'flee')
  play('explore')
  assert.equal(approach({}).hare.mode, 'flee')
})

test('an elk lifts its head, then goes off between the trees and is gone for the day', () => {
  const place = { id: 'elk a', kind: 'elk', x: 0, z: 100, to: 0, seed: .3 }, { s, wild, run, near, gap } = setting('elk', { timeOfDay: 'evening', x: 0, z: 0, edges: () => [place] })
  const c = near()
  assert.ok(c.bull)
  run(20, () => { s.z += .1; return gap(c) < 60 })
  run(1.5)
  assert.ok(c.pose.alert > .7 && c.mode !== 'leave', 'it did not look up')
  run(20, () => { s.z += .12; return c.mode === 'leave' })
  assert.ok(gap(c) > 30 && gap(c) < 40)
  const z = c.z
  let phase = c.pose.phase, steps = 0
  run(6, () => {
    const landed = Math.floor(c.pose.phase * 2) !== Math.floor(phase * 2)
    const hooves = wild.sounds.filter(p => p.name === 'hoof')
    assert.equal(hooves.length, Number(landed && c.speed > .5))
    if (hooves.length) {
      assert.equal(hooves[0].z, c.z)
      steps++
    }
    phase = c.pose.phase
  })
  assert.ok(steps >= 13 && steps <= 17)
  assert.ok(c.z > z + 5)
  run(40)
  assert.equal(wild.list.length, 0)
  run(60)
  assert.equal(wild.list.length, 0)
})
test('a hidden hare prepares the coat of the first animal to come out at dusk', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(), draw = animalView(scene, () => {}, false)
  const [hare, shadows] = draw.prepare()
  assert.ok(hare.isSkinnedMesh && shadows.isInstancedMesh)
  assert.ok(!hare.visible && !shadows.visible)
  const animal = { x: 0, y: 0, z: -3, size: 1, yaw: 0, pitch: 0, seed: 1, seen: 1, pose: stillness() }
  draw({ list: [{ ...animal, kind: 'hedgehog', id: 1 }] }, camera, 0)
  const other = hare.parent.children.find(o => o.isSkinnedMesh && o.visible)
  assert.ok(other && other !== hare && shadows.visible)
  assert.equal(programKind(other), programKind(hare))
  assert.equal(other.material.customProgramCacheKey(), hare.material.customProgramCacheKey())
  draw({ list: [{ ...animal, kind: 'hare', id: 2 }] }, camera, 1)
  assert.ok(hare.visible && !other.visible)
  assert.equal(draw.prepare()[0], hare)
  assert.ok(hare.visible)
})

test('a jump can show several animals of one shape even if the first is out of view', () => {
  const camera = new T.PerspectiveCamera(60, 1, .1, 200), scene = new T.Scene()
  const draw = animalView(scene, () => {}, false), [group] = scene.children
  const bodies = () => group.children.filter(o => o.isSkinnedMesh && o.visible)
  draw({ list: [] }, camera, 0)
  const list = Array.from({ length: 6 }, (_, i) => ({
    id: i, kind: 'hedgehog', x: 0, y: 0, z: i ? 10 - i : 30,
    size: 1, yaw: 0, pitch: 0, seed: i, seen: 1, pose: stillness(),
  }))
  camera.position.z = 20
  draw({ list }, camera, 1)
  const visible = bodies()
  assert.equal(visible.length, 3, 'reuse is bounded even on a jump')
  assert.equal(new Set(visible.map(o => o.geometry)).size, 1)
  assert.equal(new Set(visible.map(o => o.skeleton)).size, 3)
  draw({ list }, camera, 2)
  assert.equal(bodies().length, 5)
  // While walking, keep the ordinary limit of one new body per frame.
  const next = [...list, ...list.slice(1).map(c => ({ ...c, id: c.id + 10 }))]
  camera.position.z++
  draw({ list: next }, camera, 3)
  assert.equal(bodies().length, 6)
})

test('on the way to an animal its body is shaped a little in every frame, and at once after a jump', t => {
  let clock = 0, time = 0
  t.mock.method(performance, 'now', () => ++clock)
  // `rate` is how many pictures a second the device manages.
  function visit(variants, rate = 60) {
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(), draw = animalView(scene, () => {}, false), [group] = scene.children, bodies = () => group.children.filter(o => o.isSkinnedMesh).length, others = bodies()
    const list = variants.map((variant, i) => ({ id: i + 1, kind: 'hen', variant, coat: '', seed: 1, x: i, y: 0, z: 0, yaw: 0, pitch: 0, size: 1, seen: 1, pose: stillness() }))
    return x => {
      const before = clock
      camera.position.set(x, 1.7, 0)
      draw({ list }, camera, time += 1 / rate)
      return [bodies() - others, clock - before]
    }
  }
  const walk = visit(['white', 'black']), known = []
  let most = 0
  for (let x = 130; x > 90; x -= .1) {
    const [bodies, took] = walk(x)
    known.push(bodies)
    if (known.length > 1) most = max(most, took)
  }
  assert.ok(most < 8, `${most} steps in one frame`)
  assert.ok(known.indexOf(2) > known.indexOf(1) + 10 && known.indexOf(1) > 300, 'the second begins when the first is ready')
  assert.equal(known.at(-1), 2, 'both are there long before they come into sight')
  const jump = visit(['speckled', 'brown'])
  assert.deepEqual([jump(500)[0], jump(20)[0], jump(20)[0]], [0, 1, 2])
  // A slow device draws fewer pictures, but has more time in each, so a body takes no longer there.
  const [quick, slow] = [['rooster red', 60], ['rooster white', 15]].map(([variant, rate]) => {
    const walk = visit([variant], rate)
    let pictures = 1
    for (walk(106); !walk(99)[0];) pictures++
    return pictures / rate
  })
  assert.ok(slow <= quick, `${slow} s instead of ${quick} s`)
})
test('the herder walks along with the cows instead of standing still and jumping after them', t => {
  const paint = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }), before = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => paint }) }
  t.after(() => { globalThis.document = before })
  const scene = new T.Scene(), draw = animalView(scene, () => {}, false), herder = { x: 0, y: 0, z: 0, yaw: PI / 2 }
  const list = [{ id: 1, kind: 'hare', variant: '', coat: '', seed: 1, x: 5, y: 0, z: 0, yaw: 0, pitch: 0, size: 1, seen: 1, pose: stillness() }]
  // The time of the world is in seconds.
  for (let time = 100; time < 110; time += 1 / 60) {
    herder.x += 1.2 / 60
    draw({ list, herder }, new T.PerspectiveCamera(), time)
    const gap = herder.x - scene.children[0].children.at(-1).position.x
    assert.ok(abs(gap) < .5, `${gap} m behind`)
  }
})
test('nobody appears in front of the walker', () => {
  for (const kind of ['squirrel', 'hedgehog', 'hare']) {
    const { s, wild, run } = setting(kind, { timeOfDay: 'evening', yaw: 0 }), known = new Set(wild.list.map(c => c.id))
    run(40, () => {
      s.z -= .1
      for (const c of wild.list) {
        if (known.has(c.id)) continue
        known.add(c.id)
        const d = hypot(c.x - s.x, c.z - s.z), ahead = (s.z - c.z) / d
        assert.ok(ahead < .3 || d > .5 * animals[kind].sight, `${kind} ${d} m ahead`)
      }
    })
    assert.ok(known.size > 1, kind)
  }
})

test('the bodies hold together in every pose, with the feet on the ground', () => {
  const states = [{}, { go: 1 }, { go: 1, gait: 'trot' }, { sit: 1, eat: 1 }, { eat: 1 }, { alert: 1, look: 1 }, { crouch: 1 }, { ball: 1 }]
  for (const kind of Object.keys(restOf)) {
    const rest = restOf[kind], rig = animalRig(rest), tall = max(...rest.pieces.flat().map(p => p[1]))
    for (const state of states) for (let phase = 0; phase < 1; phase += .125) {
      const feet = [], pose = bodies[kind]({ ...stillness(), ...state, gait: state.gait === 'trot' && kind !== 'elk' ? '' : state.gait ?? '', phase, time: 3 * phase }, rest)
      for (const f of pose.feet) feet.push(f[1])
      for (const m of rig.pose(pose)) assert.ok(m.elements.every(Number.isFinite), kind)
      assert.ok(feet.every(y => y > -.002 * tall - .001 && y < tall), `${kind} ${JSON.stringify(state)} ${feet}`)
    }
  }
})
test('the models are whole, small enough and as big as the animals are', () => {
  const height = { squirrel: [.12, .24], hedgehog: [.11, .15], hare: [.42, .5], elk: [2, 2.6], cow: [1.45, 1.65] }
  for (const kind in height) for (const variant of [false, true]) {
    const g = animalGeometry(kind, variant)
    g.computeBoundingBox()
    const { min, max: top } = g.boundingBox
    assert.ok(g.index.count / 3 < 22000, kind)
    assert.ok(top.y > height[kind][0] && top.y < height[kind][1] + .3 * (kind === 'elk'), `${kind} ${top.y}`)
    assert.ok(min.y > -.02 && min.y < .02, `${kind} ${min.y}`)
    const w = g.attributes.skinWeight.array
    for (let i = 0; i < w.length; i += 4) assert.ok(abs(w[i] + w[i + 1] + w[i + 2] + w[i + 3] - 1) < 1e-5)
    assert.ok(g.attributes.position.array.every(Number.isFinite))
  }
})

test('a pause in loading can prepare bodies in short turns and a walk can finish one', t => {
  let clock = 0
  t.mock.method(performance, 'now', () => ++clock)
  const night = { season: 1, timeOfDay: 'night', weather: 'overcast' }
  const winter = animalShapesAhead({ ...night, season: 3 })
  assert.equal(winter.next().done, false) // Start the white hare.
  assert.ok(clock <= 3)
  clock = 0
  creature('hare', { variant: true })
  assert.ok(clock > 3, 'the walk finished the hare')
  clock = 0
  winter.next()
  assert.ok(clock <= 1, 'loading picked up the finished shape')
  clock = 0
  let turns = 0
  for (const _ of animalShapesAhead(night)) {
    assert.ok(clock <= 3, 'each turn stops at the budget')
    clock = 0
    assert.ok(++turns < 5000)
  }
  assert.ok(turns > 20)
  clock = 0
  creature('elk', { variant: true })
  creature('elk')
  creature('dog', { variant: 'red' })
  assert.equal(clock, 0, 'a jump to a prepared animal does no more shaping')
  creature('squirrel')
  assert.ok(clock > 0, 'a squirrel sleeps at night')
})
