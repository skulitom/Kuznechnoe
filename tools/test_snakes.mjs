// Young grass snakes: where they live, how they move and what frightens them.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { dayOf, haunts, outOn, perDay, snakeLength, snakesOut } from '../src/snakePlan.js'
import { away, grassSnakes, sight } from '../src/snakes.js'
import { girth, rings, snakeBody, snakeView } from '../src/snakeView.js'
import { blueberryPatches, burdockStands, clearPatches, dandelionPatches, raspberryPatches, strawberryPatches } from '../src/foragePlan.js'
import { readHeights, readTown } from './townData.mjs'
import { footing } from '../src/footing.js'
import { sampler } from '../src/landscape.js'
import { pocket } from '../src/pocket.js'
import { waterField } from '../src/swimming.js'
import { bounds } from '../src/walk.js'

const { hypot, atan2, PI } = Math
const morning = Date.UTC(2026, 5, 12, 9), day = 864e5
const fair = { mode: 'walk', season: 1, weather: 'clear', timeOfDay: 'daytime', yaw: 0, pitch: 0, crouch: 0, bob: 0, jump: 0 }

// Somebody beside the first snake of the day, at a given distance to the south.
function meeting({ from = 12, ...more } = {}) {
  const now = { time: morning }, ground = (x, z) => 5 + .02 * x
  const snakes = grassSnakes({ ground, today: () => now.time, ...more })
  const [x, z] = haunts[outOn(dayOf(morning))[0]]
  const s = { ...fair, x, z: z + from }
  snakes.step(s, .02)
  const c = snakes.list[0]
  const run = (seconds, others) => { let moved = false; for (let t = 0; t < seconds - 1e-9; t += 1 / 60) moved = snakes.step(s, 1 / 60, others) || moved; return moved }
  const go = (dx, dz, speed) => {
    const d = hypot(dx, dz), n = Math.ceil(d / speed * 60)
    for (let i = 0; i < n; i++) { s.x += dx / n; s.z += dz / n; snakes.step(s, 1 / 60) }
  }
  const face = () => {
    s.yaw = atan2(s.x - c.x, s.z - c.z)
    s.pitch = atan2(1.77 - s.crouch, hypot(s.x - c.x, s.z - c.z))
  }
  return { snakes, s, c, now, ground, run, go, face, far: () => hypot(s.x - c.x, s.z - c.z) }
}
const lengthOf = (snakes, c) => {
  let sum = 0
  for (let i = 1; i <= 100; i++) {
    const a = snakes.point(c, (i - 1) / 100 * snakeLength), b = snakes.point(c, i / 100 * snakeLength)
    sum += hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  }
  return sum
}

test('they live on open natural ground near water, away from houses, roads and rails', () => {
  const town = readTown()
  const H = sampler(readHeights())
  const under = footing(town), lakeAt = waterField(town.lakes)
  const near = (line, x, z) => line.slice(1).reduce((best, [c, d], i) => {
    const [a, b] = line[i], u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)))
    return Math.min(best, hypot(a + u * t - x, b + v * t - z))
  }, Infinity)
  const berries = [strawberryPatches, burdockStands, dandelionPatches, blueberryPatches, raspberryPatches].flat()
  assert.ok(haunts.length > 40)
  haunts.forEach(([x, z], i) => {
    const name = `${x} ${z}`
    assert.ok(x > bounds.west + 30 && x < bounds.east - 30 && z > bounds.north + 30 && z < bounds.south - 30, name)
    // Gravel is the floor of the old quarry here. The roads are checked below.
    assert.ok(['grass', 'litter', 'earth', 'sand', 'stone', 'gravel'].includes(under({ x, z, season: 1 })), name)
    assert.ok(!lakeAt(x, z), name)
    for (let a = 0; a < 8; a++) assert.ok(Math.abs(H(x + 2 * Math.cos(a), z + 2 * Math.sin(a)) - H(x, z)) < .5, name)
    assert.ok(Math.min(...town.lakes.map(l => near([...l[1], l[1][0]], x, z)), ...town.streams.map(l => near(l, x, z))) < 60, name + ' water')
    for (const [, ring] of town.buildings) assert.ok(near([...ring, ring[0]], x, z) > 40, name + ' house')
    for (const [line, width, dirt] of town.roads) assert.ok(near(line, x, z) > (dirt ? width / 2 : 14), name + ' road')
    for (const [line] of town.rails) assert.ok(near(line, x, z) > 12, name + ' rails')
    assert.ok(berries.every(([a, b]) => hypot(a - x, b - z) > 3), name + ' berries')
    haunts.slice(i + 1).forEach(([a, b]) => assert.ok(hypot(a - x, b - z) > 100, name))
  })
  const [x, z] = haunts[0], rows = [x, 5, z, .5, x + 3, 5, z, .5]
  clearPatches(rows)
  assert.deepEqual(rows, [x + 3, 5, z, .5], 'no tall grass on top of one')
})

test('only a few are out each day, the same ones for everyone', () => {
  const first = dayOf(morning), turns = new Map()
  assert.ok(perDay / haunts.length < .15, 'rare')
  for (let d = 0; d < 365; d++) {
    const out = outOn(first + d)
    assert.equal(new Set(out).size, perDay)
    assert.deepEqual(out, outOn(first + d))
    for (const id of out) turns.set(id, (turns.get(id) ?? 0) + 1)
  }
  assert.equal(turns.size, haunts.length, 'each spot has its turn within a year')
  assert.notDeepEqual(outOn(first), outOn(first + 1))
  const a = meeting(), b = meeting()
  assert.deepEqual(a.snakes.list.map(c => c.line), b.snakes.list.map(c => c.line), 'they lie the same way for a friend')
})

test('they sleep in winter and at night and hide from rain and snow', () => {
  assert.deepEqual([0, 1, 2, 3].map(season => snakesOut({ ...fair, season })), [true, true, true, false])
  assert.deepEqual(['morning', 'daytime', 'evening', 'night'].map(timeOfDay => snakesOut({ ...fair, timeOfDay })), [true, true, true, false])
  assert.deepEqual(['clear', 'overcast', 'mist', 'rain', 'thunderstorm', 'snow'].map(weather => snakesOut({ ...fair, weather })), [true, true, true, false, false, false])
  const { snakes, s, run } = meeting()
  assert.equal(snakes.list.length, perDay)
  s.season = 3
  assert.ok(run(.1), 'the change is drawn')
  assert.equal(snakes.list.length, 0)
  assert.equal(snakes.status(s).nearest, undefined)
  s.season = 1
  run(.1)
  assert.equal(snakes.list.length, perDay)
})

test('a new day finds them elsewhere, but none vanishes in front of a walker', () => {
  const { snakes, s, c, now, run } = meeting()
  now.time += day
  run(1)
  assert.ok(snakes.list.includes(c))
  s.x += 4000
  run(.1)
  assert.deepEqual(snakes.list.map(c => c.id), outOn(dayOf(now.time)))
})

test('a snake is 30 cm long, whether it lies still, crawls or flees', () => {
  const { snakes, c, s, run, go } = meeting()
  const check = why => {
    const length = lengthOf(snakes, c) * c.size
    assert.ok(length > .265 && length < .325, `${why} ${length}`)
  }
  assert.equal(snakeLength, .3)
  check('lying')
  const [hx, hz] = haunts[c.id]
  let crawled = false
  for (let i = 0; i < 240; i++) {
    run(1)
    if (c.mood === 'crawl') crawled = true
    check('left alone')
    assert.ok(hypot(c.x - hx, c.z - hz) < 1.2, 'it stays about its spot')
  }
  assert.ok(crawled)
  assert.ok(c.line.length < 120, 'the way behind it is forgotten')
  go(c.x - s.x, c.z + 1.6 - s.z, 3.8)
  for (let i = 0; i < 20; i++) { run(.1); if (c.mood === 'flee') check('fleeing') }
})

test('it holds still for someone quiet and slips away from someone who hurries', () => {
  const calm = meeting({ from: 9 })
  calm.go(0, -6.2, 3.8)
  calm.run(8)
  assert.equal(calm.c.mood, 'watch')
  assert.ok(calm.c.lift > .9, 'head up')
  assert.ok(calm.snakes.point(calm.c, 0)[1], 'still there')
  calm.s.crouch = .9
  calm.go(0, -1.5, 1.85)
  calm.run(4)
  assert.equal(calm.c.mood, 'watch', 'close, but crouching')

  const loud = meeting({ from: 12 })
  loud.go(0, -8.2, 8)
  assert.equal(loud.c.mood, 'flee', 'running is heard from farther off')

  const brisk = meeting({ from: 9 }), { c, s } = brisk
  brisk.go(0, -7, 3.8)
  assert.equal(c.mood, 'flee')
  const at = [c.x, c.z], before = brisk.far()
  brisk.run(1.5)
  assert.ok(hypot(c.x - at[0], c.z - at[1]) > .5 && brisk.far() > before, 'away from the walker')
  brisk.run(9)
  assert.equal(c.mood, 'gone')
  assert.ok(hypot(c.x - at[0], c.z - at[1]) < 6)
  brisk.run(400)
  assert.equal(c.mood, 'gone', 'not while someone waits for it')
  s.x += away + 5
  brisk.run(1)
  assert.equal(c.mood, 'bask')
  assert.ok(hypot(c.x - haunts[c.id][0], c.z - haunts[c.id][1]) < .3, 'back home')
})

test('a friend can frighten it too, and landing beside it does not trap it', () => {
  const { c, s, run, snakes, ground } = meeting({ from: 7 })
  run(1, [{ slot: 1, x: c.x + 6, z: c.z, y: ground(c.x, c.z), crouch: 0 }])
  assert.notEqual(c.mood, 'flee')
  run(.1, [{ slot: 1, x: c.x + .6, z: c.z, y: ground(c.x, c.z), crouch: 0 }])
  assert.equal(c.mood, 'flee')
  const other = meeting({ from: 7, open: () => false })
  other.s.x = other.c.x
  other.s.z = other.c.z + .2
  other.run(4)
  assert.equal(other.c.mood, 'gone', 'it goes under the leaves where it is')
  assert.ok(snakes.list.length === perDay && s.x)
})

test('it makes for the nearest plants on the far side, never over water', () => {
  const [x, z] = haunts[outOn(dayOf(morning))[0]], tuft = [x + 1.2, z - 2.1]
  const dry = meeting({ from: 9, covers: () => [[x, z + 3], tuft] })
  dry.go(0, -7.2, 3.8)
  dry.run(8)
  assert.ok(hypot(dry.c.x - tuft[0], dry.c.z - tuft[1]) < .35)
  const shore = meeting({ from: 9, covers: () => [tuft], open: (_, b) => b > z - .8 })
  shore.go(0, -7.2, 3.8)
  for (let i = 0; i < 80; i++) { shore.run(.1); assert.ok(shore.c.z > z - 1) }
})

test('it counts as seen only when someone really looks at it', () => {
  const { snakes, s, c, run, face } = meeting({ from: 3 })
  s.yaw = atan2(s.x - c.x, s.z - c.z) + PI
  run(3)
  assert.equal(snakes.noticed, false)
  face()
  run(.4)
  assert.equal(snakes.noticed, false, 'not at a glance')
  run(.5)
  assert.equal(snakes.noticed, true)
  s.z += 9
  face()
  run(1)
  assert.equal(snakes.noticed, false, 'too small to make out from there')
  s.fov = 14
  run(1)
  assert.equal(snakes.noticed, true, 'but not through binoculars')
  const won = [], bag = pocket(id => won.push(id), () => ({ getItem: () => null, setItem() {} }))
  bag.unlock('snake')
  bag.unlock('snake')
  assert.deepEqual(won, ['snake'])
})

test('nothing is drawn or worked out far from a snake', () => {
  let asked = 0
  const { s, run } = meeting({ ground: () => { asked++; return 5 } })
  s.x += 500
  run(1)
  asked = 0
  assert.equal(run(5), false)
  assert.equal(asked, 0)
})

test('the body is closed, faces outward and follows the ground', () => {
  const { snakes, c, ground, run, go, s } = meeting()
  const plain = new T.MeshBasicMaterial(), trim = { ball: new T.SphereGeometry(1, 6, 5), eye: plain, iris: plain, tongue: plain }
  const { group, pose } = snakeBody(plain, trim, plain), [shadow, flesh, skull] = group.children
  const p = new T.Vector3(), n = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3()
  function check(why, low = -.002) {
    pose(c, snakes.point)
    const { position, normal } = flesh.geometry.attributes, { array } = flesh.geometry.index
    for (const mesh of [flesh, shadow]) for (const v of mesh.geometry.attributes.position.array) assert.ok(Number.isFinite(v) && Math.abs(v) < .45, why)
    let wrong = 0
    for (let i = 0; i < array.length; i += 3) {
      p.fromBufferAttribute(position, array[i])
      a.fromBufferAttribute(position, array[i + 1]).sub(p)
      b.fromBufferAttribute(position, array[i + 2]).sub(p)
      if (d.crossVectors(a, b).length() > 1e-9 && d.dot(n.fromBufferAttribute(normal, array[i])) < 0) wrong++
    }
    assert.ok(wrong / (array.length / 3) < .02, `${why}: ${wrong} faces inside out`)
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).add(group.position)
      assert.ok(p.y - ground(p.x, p.z) > low && p.y - ground(p.x, p.z) < .06, `${why} ${p.y - ground(p.x, p.z)}`)
    }
    return skull.position.y + group.position.y - ground(c.x, c.z)
  }
  assert.ok(check('lying') < .008)
  go(0, -8.8, 3.8)
  run(4)
  const up = check('watching')
  assert.ok(up > .015 && up < .05, `head at ${up}`)
  go(0, -1.6, 3.8)
  run(.6)
  assert.equal(c.mood, 'flee')
  check('fleeing')
  for (let i = 0; i < 300 && c.mood !== 'gone'; i++) { run(.05); pose(c, snakes.point) }
  assert.equal(c.mood, 'gone')
  for (const back of rings) assert.ok(snakes.point(c, back)[1] < ground(...snakes.point(c, back).filter((_, i) => i !== 1)) - .012, 'all of it is out of sight')
  assert.ok(rings.every((r, i) => !i || r > rings[i - 1]) && Math.abs(rings.at(-1) - snakeLength) < 1e-9)
  assert.ok(Math.max(...rings.map(r => girth(r)[0])) < .007, 'about a centimetre thick')
  assert.ok(s.z)
})

test('bodies are reused and hidden when a snake is out of sight', () => {
  const scene = new T.Scene(), show = snakeView(scene), { snakes, c } = meeting()
  const count = scene.children.length, visible = () => scene.children.filter(o => o.visible).length
  assert.equal(visible(), 0)
  show(snakes, { x: c.x, z: c.z + 5 })
  assert.equal(visible(), 1)
  show(snakes, { x: c.x, z: c.z + sight + 1 })
  assert.equal(visible(), 0)
  show(null, { x: c.x, z: c.z })
  show(snakes, { x: c.x, z: c.z })
  c.mood = 'gone'
  show(snakes, { x: c.x, z: c.z })
  assert.equal(visible(), 0)
  assert.equal(scene.children.length, count)
})

test('a snake feels a nearby impact on the ground and slips away from it', () => {
  const { snakes, c, run } = meeting()
  const hit = { x: c.x, y: c.y, z: c.z + .5, kind: 'impact', radius: 2 }
  snakes.disturb({ ...hit, kind: 'paper' })
  snakes.disturb({ ...hit, y: c.y + 65, kind: 'blast', radius: 80 })
  assert.equal(c.mood, 'bask')
  snakes.disturb(hit)
  run(.2)
  assert.equal(c.mood, 'flee')
  assert.ok(c.goal[1] < c.z)
})
