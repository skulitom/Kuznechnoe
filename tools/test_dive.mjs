import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shoulderHeight, under } from '../src/dive.js'
import { lakeActivity, splashWatch } from '../src/splash.js'
import { waterWatch } from '../src/waterAudio.js'

test('shoulders are the same on dry land, always lower when crouching, and covered from the waist down', () => {
  assert.equal(shoulderHeight({}), 1.5)
  assert.ok(Math.abs(shoulderHeight({ crouch: 0.67 }) - 0.83) < 1e-9)
  let last = Infinity
  for (let depth = 0; depth <= 1.0001; depth += 0.02) {
    const up = shoulderHeight({ depth }), down = shoulderHeight({ depth, crouch: 0.67 })
    assert.ok(up - down > 0.45 && up > 0.09, 'depth ' + depth)
    // No sudden step where wading turns into swimming.
    assert.ok(last === Infinity || Math.abs(last - up) < 0.14, 'depth ' + depth)
    last = up
    assert.equal(under({ depth, crouch: 0 }), 0)
    if (depth < 0.3) assert.equal(under({ depth, crouch: 0.67 }), 0)
    if (depth > 0.61) assert.ok(under({ depth, crouch: 0.67 }) === 1 && down < -0.4)
  }
})

const swimmer = { who: 1, x: 0, y: 5, z: 0, crouch: 0, depth: 1, swimming: true }
function watcher() {
  const watch = splashWatch(() => 0.5)
  return (change, times = 1) => {
    const kinds = []
    for (let i = 0; i < times; i++) for (const e of watch([{ ...swimmer, ...change }], 1 / 25)) {
      assert.ok(e.y === 5 && e.size > 0 && e.size <= 1 && Math.hypot(e.x, e.z) < 4.2)
      kinds.push(e.kind)
    }
    return kinds
  }
}

test('a diver leaves rings and a string of bubbles, and comes up once', () => {
  const see = watcher(), low = { crouch: 0.67 }
  assert.deepEqual(see({}, 20), [])
  assert.deepEqual(see(low), ['dip'])
  const kinds = see(low, 75)
  assert.ok(kinds.length > 6 && kinds.length < 20 && kinds.every(kind => kind === 'bubble'))
  assert.deepEqual(see({}, 20), ['rise'])
  // Crouching at the edge or on the shore breaks nothing.
  assert.deepEqual(watcher()({ ...low, depth: 0.2, swimming: false }, 20), [])
  assert.deepEqual(watcher()({ ...low, depth: 0, swimming: false }, 20), [])
})

test('a fall splashes once, more from higher up, and not on land, on ice or after travelling', () => {
  const fall = (top, landing) => {
    const watch = splashWatch(), person = { ...swimmer, jumping: true, swimming: false, depth: 0.1 }
    const seen = []
    for (const y of [5.4, 5 + top, 5.4]) seen.push(...watch([{ ...person, y }], 0.04))
    for (let i = 0; i < 20; i++) seen.push(...watch([{ ...swimmer, ...landing(i) }], 0.04))
    return seen
  }
  const low = fall(1.48, () => ({})), high = fall(4, () => ({}))
  assert.deepEqual([low.length, high.length, low[0].kind], [1, 1, 'splash'])
  assert.ok(high[0].size > low[0].size + 0.2)
  // In the shallows the depth only grows after the landing.
  assert.equal(fall(2, i => ({ swimming: false, depth: Math.min(0.4, i * 0.04) })).length, 1)
  assert.deepEqual(fall(2, () => ({ swimming: false, depth: 0 })), [])
  const watch = splashWatch()
  watch([{ ...swimmer, jumping: true, swimming: false }], 0.04)
  assert.deepEqual(watch([{ ...swimmer, x: 300 }], 0.04), [])
  assert.deepEqual(watch([], 0.04), [])
})

test('going under and coming up are heard, and strokes under water are quieter', () => {
  const watch = waterWatch(), s = { x: 0, z: 0, swimming: true, immersion: 1, crouch: 0, season: 1 }
  watch(s)
  const loud = watch({ ...s, x: 1.4 })
  assert.deepEqual(watch({ ...s, x: 1.4, crouch: 0.67 }).map(e => e.kind), ['dip'])
  const soft = watch({ ...s, x: 2.8, crouch: 0.67 })
  assert.deepEqual([loud[0].kind, soft[0].kind], ['stroke', 'stroke'])
  assert.ok(soft[0].level < loud[0].level)
  assert.deepEqual(watch({ ...s, x: 2.8 }).map(e => e.kind), ['drain'])
})

test('both dives show on the lake and only friends add bubbles and sounds', () => {
  const s = { mode: 'walk', x: 1, z: 2, immersion: 1, swimming: true, jump: 0 }
  const friend = { ...swimmer, slot: 7 }, friends = { others: [friend] }, seen = [], heard = []
  const stir = lakeActivity({
    s, world: {}, friends, player: { surface: () => 6 },
    ambience: { water: (kind, event, size) => heard.push([kind, event.who, size]) },
    splash: event => seen.push([event.kind, event.who, event.y]),
  })
  assert.equal(stir(.04, 40), false)
  s.crouch = friend.crouch = .67
  assert.equal(stir(.04, 80), true)
  assert.equal(stir(.4, 480), true)
  friends.others = []
  assert.equal(stir(.5, 980), false)
  assert.deepEqual(seen, [['dip', 7, 5], ['dip', 'me', 6], ['bubble', 7, 5]])
  assert.deepEqual(heard, [['dip', 7, .45], ['bubble', 7, .1]])
})

test('aerial views follow friends and fading waves while map and photo views leave the lake alone', () => {
  const s = { mode: 'aerial' }, changes = []
  const world = { ripple: time => changes.push(time), reflect: () => changes.push('reflect') }
  const friends = { others: [], stirring: 1 }
  const stir = lakeActivity({ s, world, friends })
  assert.equal(lakeActivity({ s })(.04, 800), false)
  assert.equal(stir(.04, 840), false)
  friends.stirring = 2
  world.splashing = true
  assert.equal(stir(.04, 880), true)
  for (const mode of ['map', 'photo']) {
    s.mode = mode
    assert.equal(stir(.04, 920), false)
  }
  assert.deepEqual(changes, [840, 'reflect'])
})
