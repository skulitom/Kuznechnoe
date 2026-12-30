// What a walk through the woods prepares on the way, and that it looks as if nobody had.
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { fieldPlan, plotKey } from '../src/fieldPlan.js'
import { stepAhead, walkGround } from '../src/stepAhead.js'
import { treeShade } from '../src/treeShade.js'

const { abs, floor, sin } = Math

test('the next squares are ready before the walker gets there, a little in every frame', () => {
  let time = 0, spent = 0, worst = 0
  const ready = new Set(), asked = [], late = []
  // Every square has three jobs, and one of them takes two goes.
  const square = key => {
    let left = 2
    return [() => { time += .2 }, () => {
      time += .3
      return --left > 0 ? false : undefined
    }, () => {
      time += .1
      ready.add(key)
    }]
  }
  const ahead = stepAhead((x, z) => {
    time += .1
    asked.push([x, z])
  }, square, .6, () => time)
  // Running east for a quarter of a minute, a little askew.
  let x = 5, z = 5, was = 0
  for (let i = 0; i < 60 * 15; i++) {
    x += 8 / 60
    z += .4 / 60
    spent = time
    ahead({ x, z })
    worst = Math.max(worst, time - spent)
    const a = floor(x / 16), b = floor(z / 16)
    // The row of squares that comes into reach with this step.
    if (a !== was && a > 1) for (let k = -3; k <= 3; k++) if (!ready.has(1000 * (a + 3) + b + k)) late.push([a + 3, b + k])
    was = a
  }
  assert.deepEqual(late, [])
  assert.ok(ready.size >= 7 * 7, ready.size)
  assert.ok(worst < .6 + .3 + 1e-9, worst)
  // What grows is asked for in front, at least as far off as the walker looks for it.
  assert.ok(asked.length > 50 && asked.every(([ax]) => ax > 5 + 46))
})

test('nothing is prepared for somebody who stands still or has been taken somewhere else', () => {
  let count = 0
  const ahead = stepAhead(() => count++, () => [() => { count++ }], 1e9, () => 0)
  for (let i = 0; i < 100; i++) ahead({ x: 3, z: 4 })
  ahead({ x: 900, z: -300 })
  ahead({ x: 900.001, z: -300 })
  assert.equal(count, 0)
  ahead({ x: 900.1, z: -300 })
  assert.ok(count > 10, count)
})

test('a square of a field grows the same in slices as at once', () => {
  const place = { kind: () => 8, house: () => 48, taken: (x, z) => abs(x - 3) < .4, woods: { each() {} }, soil: (x, z) => .01 * x - .02 * z, clear: (x, z) => sin(x) < .98 }
  const whole = fieldPlan(place), sliced = fieldPlan(place)
  for (const [i, j] of [[0, 0], [3, -2], [-7, 5]]) {
    let steps = 1
    while (!sliced.further(i, j)) steps++
    assert.ok(steps > 10, steps)
    assert.equal(sliced.further(i, j), true)
    const a = whole.plot(i, j), b = sliced.plot(i, j)
    for (const part of ['tufts', 'arid', 'blooms', 'herbs']) assert.deepEqual(a[part], b[part], part + plotKey(i, j))
    assert.ok(a.tufts.length)
  }
  // Somebody who needs it in the middle of the work gets all of it.
  sliced.further(1, 1)
  assert.deepEqual(sliced.plot(1, 1).tufts, whole.plot(1, 1).tufts)
})

test('the shade under berries comes and goes without touching the rest', () => {
  const trees = Array.from({ length: 60 }, (_, i) => [40 * sin(7 * i) + 8, 0, 40 * sin(11 * i + 2) + 8, 4 + 9 * abs(sin(5 * i))])
  const base = new T.InstancedBufferAttribute(new Float32Array(trees.flat()), 4), species = new T.InstancedBufferAttribute(new Float32Array(4 * trees.length), 4)
  const make = () => {
    const shade = treeShade()
    shade.index(base, species, stamp => stamp(12, 9, .8, .5))
    return shade
  }
  const plants = stamp => {
    stamp(4, 6, 1.1, .85)
    stamp(15, 1, .6, .51)
  }, berries = (...list) => stamp => list.forEach(([x, z]) => stamp(x, z, .4, .9))
  const eye = { x: 5, y: 1.7, z: 5 }, one = make(), pixels = shade => Uint8Array.from(shade.map.image.data)
  const anew = found => {
    const shade = make()
    shade.update(eye, plants, found)
    return pixels(shade)
  }
  one.update(eye, plants, berries([6, 6], [2, 3]))
  assert.deepEqual(pixels(one), anew(berries([6, 6], [2, 3])))
  assert.equal(one.square, 1)
  // One is picked and another found, while the walker stays in the square.
  const { version } = one.map
  one.update(eye, undefined, berries([2, 3], [9, 9]))
  assert.deepEqual(pixels(one), anew(berries([2, 3], [9, 9])))
  assert.ok(one.map.version > version)
  assert.equal(one.square, 1)
  one.update(eye)
  assert.deepEqual(pixels(one), anew(berries([2, 3], [9, 9])))
  one.update(eye, undefined, berries())
  assert.deepEqual(pixels(one), anew(berries()))
  // Into the next square, and up a slope.
  assert.equal(one.moved(eye), false)
  assert.equal(one.moved({ ...eye, x: 17 }), true)
  assert.equal(one.moved({ ...eye, y: 20 }), true)
  // A new find makes room among the ferns, but only near by.
  one.found(600, 0)
  assert.equal(one.stale, false)
  one.found(20, 0)
  assert.equal(one.stale, true)
  one.update(eye, plants)
  assert.equal(one.stale, false)
  assert.equal(one.square, 2)
})

test('a walk prepares the nearest ground first and follows only the latest choice', () => {
  const pending = [], ready = [], started = new Set()
  const plan = { further(i, j) {
    const id = plotKey(i, j)
    if (started.has(id)) {
      ready.push(id)
      started.delete(id)
      return true
    }
    started.add(id)
    return false
  } }
  const ground = walkGround(plan, 2, steps => pending.push(steps))
  ground.expect(5, 5)
  const work = pending.shift()
  work.next()
  ground.expect(205, 5)
  ground.expect(-17, 33)
  assert.equal(pending.length, 0)
  assert.deepEqual(ground.destination, { x: -17, z: 33 })
  for (const _ of work);
  assert.equal(ready[0], plotKey(0, 0))
  assert.equal(ready[1], plotKey(-2, 2))
  assert.equal(new Set(ready.slice(1)).size, 25)
  assert.ok(ready.slice(1).every(key => key >= -4000 && key <= 4))
  ground.expect(-17, 33)
  assert.equal(pending.length, 0)
  ground.expect(500, 10)
  ground.expect()
  for (const _ of pending.shift());
  assert.equal(ready.length, 26)
  assert.equal(started.size, 0)
})

test('spare loading time protects the opening woods, then covers the nearest entrances and map stops once', () => {
  const fields = [], trees = [], ready = []
  const plan = { further(i, j) { return fields.push(plotKey(i, j)) % 2 === 0 } }
  const wood = {
    further(key) { return trees.push(key) % 2 === 0 },
    get(key) { ready.push(key) },
  }
  const home = { x: -8, z: 8 }, door = { x: 328, z: -8 }, next = { x: 344, z: -8 }, stop = { x: 520, z: 8 }
  const ground = walkGround(plan, 3)
  const work = ground.streets(home, wood, [door, next, door], [next, stop], 81)
  work.next()
  assert.deepEqual(fields, [plotKey(-1, 0)])
  assert.deepEqual(trees, [])
  work.next()
  assert.deepEqual(trees, [plotKey(-1, 0)])
  assert.deepEqual(ready, [])
  for (const _ of work);
  assert.equal(ready.length, 81)
  assert.equal(new Set(ready).size, 81)
  assert.deepEqual(fields, ready.flatMap(key => [key, key]))
  assert.deepEqual(trees, fields)
  assert.ok(ready.slice(0, 49).every(key => Math.abs(Math.round(key / 1000) + 1) <= 3))
  assert.deepEqual(ready.slice(49, 51), [plotKey(20, -1), plotKey(21, -1)])
  assert.equal(ready[79], plotKey(32, 0))
})

test('a diagonal run prepares all thirteen incoming patches in each direction', () => {
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
    let time = 0
    const ready = new Set(), seen = new Set(), places = new Set()
    const ahead = stepAhead((x, z) => {
      assert.ok(!places.has(`${x} ${z}`))
      places.add(`${x} ${z}`)
      time += .1
    }, key => {
      assert.ok(!seen.has(key))
      seen.add(key)
      let left = 3
      return [() => {
        time += .2
        if (--left) return false
        ready.add(key)
      }]
    }, .6, () => time)
    for (let n = 0; n < 160; n++) {
      const began = time
      ahead({ x: dx * (.01 + n / 10), z: dz * (.01 + n / 10) })
      assert.ok(time - began <= .8 + 1e-9)
    }
    // The new 7 by 7 view overlaps the old one in a 6 by 6 square.
    const a = floor(16.1 * dx / 16), b = floor(16.1 * dz / 16)
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++)
      if (i === 3 * dx || j === 3 * dz) assert.ok(ready.has(plotKey(a + i, b + j)))
    assert.ok(ready.size <= 15)
  }
})

test('a turn keeps partial jobs on the shared strip and a jump drops the old queue', () => {
  let time = 0
  const started = new Set(), finished = new Set()
  const ahead = stepAhead(() => {}, key => {
    assert.ok(!started.has(key))
    started.add(key)
    let left = 2
    return [() => {
      time++
      if (--left) return false
      finished.add(key)
    }]
  }, 1, () => time)
  ahead({ x: 12, z: 11 })
  ahead({ x: 12, z: 11.1 })
  assert.equal(started.size, 1)
  assert.equal(finished.size, 0)
  for (let i = 1; i <= 46; i++) ahead({ x: 12 + i / 10, z: 11.1 + i / 10 })
  assert.equal(finished.size, 15)
  ahead({ x: 16.5, z: 15.6 })
  const before = time
  for (let i = 0; i < 40; i++) ahead({ x: 300, z: 500 })
  assert.equal(time, before)
})

test('a changed destination stops speculative plants between jobs and prioritizes the new centre', () => {
  const pending = [], ready = [], shoots = []
  const ground = walkGround({ further: () => true }, 2, work => pending.push(work), key => {
    let left = 2
    return [() => {
      ready.push(key)
      return --left === 0
    }, () => shoots.push(key)]
  })
  ground.expect(2, 3)
  const work = pending.shift()
  work.next()
  work.next()
  ground.expect(100, -5)
  for (const _ of work);
  assert.deepEqual(ready.slice(0, 3), [0, plotKey(6, -1), plotKey(6, -1)])
  assert.equal(ready.length, 51)
  assert.equal(new Set(shoots).size, 25)
  assert.ok(!shoots.includes(0))
})

test('forest turns share the budget and wait for the strip ahead of the walking view', () => {
  for (const radius of [2, 3]) {
    let time = 0, spare = 0
    const ready = new Set()
    const ahead = stepAhead(() => { time++ }, key => [() => {
      ready.add(key)
      time++
    }], 4, () => time)
    function frame(x) {
      const before = time
      ahead({ x, z: 1 }, radius, (u, v, ring) => {
        assert.equal(ring, radius + 1)
        assert.equal(ready.size, 2 * radius + 1)
        spare++
        time++
        return false
      })
      assert.ok(time - before <= 4)
    }
    frame(1)
    assert.equal(time, 0)
    frame(1.1)
    assert.equal(spare, 0)
    for (let n = 0; n < 6; n++) frame(1.1)
    for (let j = -radius; j <= radius; j++) assert.ok(ready.has(plotKey(radius + 1, j)))
    assert.ok(spare > 0)
    const before = time
    frame(301)
    assert.equal(time, before)
  }
})
