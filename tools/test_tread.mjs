// How each ground feels underfoot: soft sand, sucking bogs, slippery stones.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { footing, softGround } from '../src/footing.js'
import { packWater } from '../src/granite.js'
import { waterField } from '../src/swimming.js'
import { dampness, firm, slick, tread, treadOf } from '../src/tread.js'
import { eyeHeight, walker } from '../src/walk.js'

const empty = { buildings: [], areas: [], roads: [], rails: [], lakes: [], lines: [], streams: [], waterways: [], route: [], outcrops: [] }
const never = () => 1, always = () => 0

test('footing follows overlapping patches across strip boundaries', () => {
  const areas = [
    [5, [[-2112, -2112], [-1984, -2112], [-2112, -1984]]],
    [3, [[-2144, -2144], [-1952, -2144], [-1952, -1952], [-2144, -1952]]],
    [1, [[-2176, -2176], [-1920, -2176], [-1920, -1920], [-2176, -1920]]],
  ]
  const ground = footing({ ...empty, areas })
  const at = (z, block = false) => ground({ x: -2048, z, season: 2 }, false, { block })
  assert.equal(at(-2176), 'leaves')
  assert.equal(at(-2144), 'bog')
  assert.equal(at(-2112), 'gravel')
  assert.equal(at(-2080, true), 'stone')
  // The diagonal edge of the quarry lies inside its bounding box.
  assert.equal(at(-2048.01), 'gravel')
  assert.equal(at(-2048), 'bog')
  assert.equal(at(-1952), 'leaves')
  assert.equal(at(-1920), 'grass')
})

// Somebody on an endless piece of one ground. Forward is towards smaller z, uphill for a positive `slope`.
function on(feel, { slope = 0, chance = never, reduced = false } = {}) {
  const s = { mode: 'walk', season: 1, weather: 'clear', x: 0, z: 0, yaw: 0, pitch: 0 }
  const p = walker(empty, s, reduced, (x, z) => -slope * z, undefined, [], undefined, feel ? { tread: () => feel, chance } : {})
  const go = (seconds, { back = 0, run = false, low = false } = {}) => {
    for (let i = 0; i < seconds * 60; i++) p.step(1 / 60, 0, back, run, undefined, low)
  }
  const pace = () => Math.hypot(p.velocity().x, p.velocity().z)
  // The way still covered after the keys are released.
  const glide = run => {
    go(3, { back: -1, run })
    const z = s.z
    for (let i = 0; i < 900 && pace() > 0.02; i++) go(1 / 60)
    return Math.abs(s.z - z)
  }
  return { s, p, go, pace, glide }
}

test('firm ground feels exactly as it did before', () => {
  for (const kind of ['asphalt', 'concrete', 'tile', 'boards', 'carriage', 'metal', 'grass', 'earth', 'stone', 'wood'])
    assert.deepEqual(tread(kind), firm, kind)
  const before = on(null), now = on(tread('asphalt'))
  for (const keys of [{ back: -1 }, { back: -1, run: true }, {}, { back: 1, low: true }, {}]) {
    for (let i = 0; i < 70; i++) {
      before.go(1 / 60, keys)
      now.go(1 / 60, keys)
      if (i === 30) { before.p.jump(); now.p.jump() }
      assert.deepEqual([now.s.x, now.s.z, now.s.jump, now.s.bob, eyeHeight(now.s)], [before.s.x, before.s.z, before.s.jump, before.s.bob, eyeHeight(before.s)])
    }
  }
})

test('dry sand is hard work, and wet sand by the water carries', () => {
  const road = on(firm), dry = on(tread('sand')), wet = on(tread('sand', { damp: 1 }))
  for (const w of [road, dry, wet]) w.go(3, { back: -1, run: true })
  assert.ok(dry.pace() < 0.6 * road.pace(), `${dry.pace()}`)
  assert.ok(wet.pace() > 0.88 * road.pace(), `${wet.pace()}`)
  const walking = on(tread('sand'))
  walking.go(3, { back: -1 })
  assert.ok(walking.pace() > 2 && walking.pace() < 2.8, 'walking is slower, but never a crawl')
  // Sand gives way under a jump as well.
  const height = w => { let top = 0; w.go(0.5); w.p.jump(); for (let i = 0; i < 80; i++) { w.go(1 / 60); top = Math.max(top, w.s.jump) } return top }
  assert.ok(height(on(tread('sand'))) < 0.8 * height(on(firm)))
})

test('boots sink in and the eyes go down with them', () => {
  const dry = on(tread('sand')), road = on(firm)
  dry.go(2)
  road.go(2)
  assert.ok(Math.abs(eyeHeight(road.s) - eyeHeight(dry.s) - 0.07) < 0.003)
  // Every step goes in and out again.
  let low = 1, high = 0
  dry.go(1, { back: -1 })
  for (let i = 0; i < 120; i++) { dry.go(1 / 60, { back: -1 }); low = Math.min(low, dry.s.sink); high = Math.max(high, dry.s.sink) }
  assert.ok(low > 0.02 && low < 0.05 && high > 0.055 && high < 0.08, `${low} ${high}`)
  // Without motion effects they stay at one depth.
  const calm = on(tread('sand'), { reduced: true })
  calm.go(3, { back: -1 })
  const depth = calm.s.sink
  for (let i = 0; i < 60; i++) { calm.go(1 / 60, { back: -1 }); assert.ok(Math.abs(calm.s.sink - depth) < 0.001) }
})

test('a bog keeps pulling at whoever stands still, and lets them go again', () => {
  const w = on(tread('bog'))
  w.go(0.5)
  const first = w.s.sink
  w.go(5)
  assert.ok(first < 0.15 && w.s.sink > 0.19 && w.s.sink < 0.21, `${first} ${w.s.sink}`)
  w.go(0.2, { back: -1 })
  const stuck = w.pace()
  w.go(2, { back: -1 })
  assert.ok(w.pace() > 1.15 * stuck && w.pace() > 1.9, `${stuck} ${w.pace()}`)
  assert.ok(w.s.sink < 0.12)
})

test('the picture rests once the boots have settled', () => {
  for (const [kind, where] of [['sand', {}], ['bog', {}], ['grass', { season: 3 }], ['stone', { damp: 1 }]]) {
    const w = on(tread(kind, where))
    w.go(1, { back: -1, run: true })
    w.go(9)
    const { x, z, sink } = w.s
    assert.ok(!w.p.step(1 / 60, 0, 0, false), kind + ' keeps asking for new frames')
    assert.deepEqual([w.s.x, w.s.z, w.s.sink], [x, z, sink])
  }
})

test('the walking pole catches a sliding foot and its basket braces uphill on sand and snow', () => {
  function trip(feel, grade, slope = 0, run = false) {
    const w = on(feel, { slope, chance: feel === moss ? always : never })
    w.s.poleGrade = grade
    w.go(3, { back: -1, run })
    return w
  }
  const moss = tread('stone', { damp: 1 })
  for (const run of [false, true]) {
    assert.ok(trip(moss, 0, 0, run).s.slips)
    for (const grade of [1, 2]) assert.ok(!trip(moss, grade, 0, run).s.slips)
  }
  for (const grade of [1, 2]) {
    assert.ok(Math.abs(trip(firm, grade).pace() - trip(firm, 0).pace() - 1) < .001)
    assert.equal(trip(firm, grade, 0, true).pace(), trip(firm, 0, 0, true).pace())
  }
  for (const feel of [tread('sand'), tread('grass', { season: 3 })]) {
    assert.ok(trip(feel, 1, .4).pace() < trip(feel, 1).pace())
    assert.ok(trip(feel, 2, .4).pace() > trip(feel, 1, .4).pace())
    assert.equal(trip(feel, 2, .4).pace(), trip(feel, 1).pace())
    assert.equal(trip(feel, 2, -.4).pace(), trip(feel, 1, -.4).pace())
  }
  for (const feel of [firm, tread('bog')]) assert.equal(trip(feel, 1, .3).pace(), trip(feel, 2, .3).pace())
})

test('a hill of sand or snow is harder than flat sand', () => {
  for (const feel of [tread('sand'), tread('grass', { season: 3 })]) {
    const flat = on(feel), up = on(feel, { slope: 0.4 }), down = on(feel, { slope: -0.4 })
    for (const w of [flat, up, down]) w.go(3, { back: -1 })
    assert.ok(up.pace() < 0.75 * flat.pace() && down.pace() > flat.pace(), `${up.pace()} ${flat.pace()} ${down.pace()}`)
  }
})

test('legs lift the body only so fast, and a gentle hill is like a flat road', () => {
  const flat = on(firm), hill = on(firm, { slope: 0.28 })
  for (const w of [flat, hill]) w.go(2, { back: -1, run: true })
  assert.deepEqual([hill.s.x, hill.s.z], [flat.s.x, flat.s.z])
  for (const slope of [1, 2, 4]) for (const run of [false, true]) {
    const up = on(firm, { slope }), down = on(firm, { slope: -slope })
    for (const w of [up, down]) w.go(1, { back: -1, run })
    const a = up.s.z, b = down.s.z
    for (const w of [up, down]) w.go(1, { back: -1, run })
    const lift = slope * (a - up.s.z), drop = slope * (b - down.s.z)
    assert.ok(lift > 2 && lift < 2.5 && drop > 3.5 && drop < 4.1, `${slope} ${run}: ${lift} up, ${drop} down`)
  }
  // Across the slope nothing holds anybody back.
  const s = { mode: 'walk', season: 1, weather: 'clear', x: 0, z: 0, yaw: -Math.PI / 2, pitch: 0 }
  const p = walker(empty, s, true, (x, z) => -3 * z, undefined, [], undefined, { tread: () => firm, chance: never })
  for (let i = 0; i < 120; i++) p.step(1 / 60, 0, -1, true)
  assert.ok(p.velocity().x > 7.9, `${p.velocity().x}`)
})

test('a high stone is climbed step by step, and the view never leaps up or down with it', () => {
  // 1.05 m high in three steps that are only 6 cm deep, 2 m away and 1.2 m wide.
  const stone = (x, z) => 0.35 * Math.min(3, Math.max(0, Math.floor((0.6 - Math.abs(z + 2.6)) / 0.06) + 1))
  for (const run of [false, true]) {
    const s = { mode: 'walk', season: 1, weather: 'clear', x: 0, z: 0, yaw: 0, pitch: 0 }
    const p = walker(empty, s, false, stone, undefined, [], undefined, { tread: () => firm, chance: never }), eyes = []
    for (let i = 0; i < 150; i++) {
      p.step(1 / 60, 0, -1, run)
      eyes.push(stone(s.x, s.z) + s.jump + eyeHeight(s))
    }
    const leaps = eyes.slice(1).map((y, i) => Math.abs(y - eyes[i]))
    assert.ok(Math.max(...eyes) > 2.7 && s.z < -4, `over it: ${Math.max(...eyes)} ${s.z}`)
    assert.ok(Math.max(...leaps) < 0.16, `${run}: ${Math.max(...leaps)}`)
  }
})

test('mossy stones by the water are the most slippery ground of summer', () => {
  const mossy = tread('stone', { damp: 1 })
  assert.ok(mossy.hold < slick / 2)
  assert.ok(tread('stone', { damp: 1, wet: 1 }).hold < mossy.hold)
  assert.ok(tread('stone', { wet: 1 }).hold > slick, 'dry-land rock in rain only makes a runner skid')
  assert.ok(tread('wood', { wet: 1 }).hold < slick && tread('wood', { damp: 1 }).hold > tread('wood', { wet: 1 }).hold)
  const road = on(firm).glide(true), slide = on(mossy).glide(true), walking = on(mossy).glide(false)
  assert.ok(slide > 3 && slide > 8 * road, `${slide}`)
  assert.ok(walking > 0.8 && walking < 2.2, `${walking}`)
  // Gravel gives a little under a runner.
  const gravel = on(tread('gravel')).glide(true)
  assert.ok(gravel > 1.5 * road && gravel < 1.6, `${gravel}`)
  // Whoever walks there stops as surely as on a road.
  const step = on(firm).glide(false)
  assert.ok(on(tread('gravel')).glide(false) < 1.15 * step)
  assert.ok(on(tread('asphalt', { season: 3 })).glide(false) < 2.5 * step)
})

test('a steep wet stone carries a standing walker down, and nobody is ever trapped', () => {
  const mossy = tread('stone', { damp: 1 })
  const flat = on(mossy, { slope: 0.2 }), steep = on(mossy, { slope: 0.6 })
  flat.go(3)
  steep.go(3)
  assert.equal(flat.s.z, 0, 'a gentle one can be stood on')
  assert.ok(steep.s.z > 1 && steep.p.sliding, `${steep.s.z}`)
  for (const slope of [0.4, 0.8, 1.2, 2]) for (const run of [false, true]) {
    const w = on(tread('stone', { damp: 1, wet: 1 }), { slope })
    w.go(5, { back: -1, run })
    assert.ok(w.s.z < -1, `${slope} ${run}: ${w.s.z}`)
  }
})

test('a sole shoots away in a run, seldom at a walk and never in careful low steps', () => {
  const mossy = tread('stone', { damp: 1 })
  const slips = (keys, feel, chance, reduced) => {
    const w = on(feel, { chance, reduced })
    let count = 0, was = false, deepest = 0
    for (let i = 0; i < 1200; i++) {
      w.go(1 / 60, keys)
      const kick = w.p.kick()
      if (kick && !was) count++
      if (kick) deepest = Math.max(deepest, Math.abs(kick.pitch) + Math.abs(kick.roll))
      was = !!kick
    }
    return { count, deepest }
  }
  // The same dice for everybody.
  const dice = () => { let n = 7; return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296 }
  const run = { back: -1, run: true }, walk = { back: -1 }
  const running = slips(run, mossy, dice()), walking = slips(walk, mossy, dice())
  assert.ok(running.count >= 4 && running.count > 1.5 * walking.count, `${running.count} ${walking.count}`)
  assert.ok(running.deepest > 0.03 && running.deepest < 0.12, 'a jolt, not a somersault')
  assert.equal(slips({ back: -1, low: true }, mossy, always).count, 0)
  for (const feel of [firm, tread('sand'), tread('gravel'), tread('stone', { wet: 1 })]) assert.equal(slips(run, feel, always).count, 0)
  assert.equal(slips(run, mossy, always, true).count, 0, 'the view stays level without motion effects')
})

test('a sled and a snow angel find soft snow on bare rock too', () => {
  assert.ok(softGround('stone', 3) && !softGround('stone', 1))
  for (const kind of ['grass', 'litter', 'sand', 'bog']) assert.ok(softGround(kind, 3) && softGround(kind, 1), kind)
  for (const kind of ['asphalt', 'gravel', 'wood', 'metal', 'brook']) assert.ok(!softGround(kind, 3) && !softGround(kind, 1), kind)
})

test('water in a brook slows the legs by its depth', () => {
  const shallow = tread('brook', { depth: 0.1 }), deep = tread('brook', { depth: 0.5 })
  assert.ok(shallow.walk > deep.walk && shallow.run > deep.run && deep.run > 0.3)
  assert.ok(deep.hold < slick)
  assert.deepEqual(tread('brook', { depth: 3 }), tread('brook', { depth: 0.6 }), 'no deeper than the shins')
})

test('winter covers the soft ground and packs the roads', () => {
  const field = tread('grass', { season: 3 }), woods = tread('litter', { season: 3 }), road = tread('asphalt', { season: 3 })
  assert.ok(field.sink > woods.sink && field.run < woods.run && woods.run < 1)
  assert.deepEqual([road.walk, road.run, road.sink], [1, 1, 0])
  assert.ok(road.hold < 20 && road.hold > slick)
  assert.deepEqual(tread('sand', { season: 3 }), field)
})

test('every ground in every weather gives sensible numbers', () => {
  const kinds = ['asphalt', 'concrete', 'tile', 'boards', 'carriage', 'wood', 'metal', 'gravel', 'ballast', 'earth', 'sand', 'stone', 'grass', 'litter', 'leaves', 'bog', 'brook']
  for (const kind of kinds) for (const season of [0, 1, 2, 3]) for (const wet of [0, 0.35, 1]) for (const damp of [0, 0.5, 1]) {
    const f = tread(kind, { season, wet, damp, depth: 0.3 }), name = [kind, season, wet, damp].join(' ')
    assert.deepEqual(Object.keys(f).sort(), Object.keys(firm).sort(), name)
    assert.ok(f.walk > 0.5 && f.walk <= 1 && f.run > 0.4 && f.run <= f.walk, name)
    assert.ok(f.sink >= 0 && f.sink + f.mire < 0.25 && f.hold > 2.5 && f.spring > 0.7 && f.spring <= 1 && f.push > 5, name)
  }
})

test('stones are damp at the edge of the water and dry above it', () => {
  const lake = { away: 0.5, level: 10 }
  assert.equal(dampness(10.3, lake, null), 1)
  assert.equal(dampness(11.5, lake, null), 0, 'high above the waves')
  assert.equal(dampness(10.3, { away: 4, level: 10 }, null), 0, 'far from them')
  assert.ok(dampness(10.9, lake, null) > 0 && dampness(10.9, lake, null) < 1)
  assert.equal(dampness(5.2, null, { dist: 1, width: 1, level: 5 }), 1)
  assert.equal(dampness(5.2, null, null), 0)
})

test('the water tells how far its shore is', () => {
  const pond = waterField([[10, [[0, 0], [40, 0], [40, 40], [0, 40], [0, 0]]]])
  assert.deepEqual(pond.shore(20, -2), { away: 2, level: 10 })
  assert.deepEqual(pond.shore(-3, 20), { away: 3, level: 10 })
  assert.equal(pond.shore(20, -20), null)
  assert.equal(pond.shore(20, 1)?.away, 0, 'in the water')
  assert.equal(pond.shore(500, 500), null)
  assert.equal(pond(20, 20)?.level, 10)
})

test('the ground is asked about where the walker stands', () => {
  const s = { x: 5, z: 6, season: 1, weather: 'clear' }
  let kind = 'stone'
  const ask = treadOf({ s, underfoot: () => kind, stand: () => ({ level: 10.2 }), shore: (x, z) => x === 5 && z === 6 ? { away: 0.2, level: 10 } : null })
  assert.deepEqual(ask(), tread('stone', { damp: 1 }))
  s.weather = 'rain'
  assert.deepEqual(ask(), tread('stone', { damp: 1, wet: 1 }))
  s.x = 50
  assert.deepEqual(ask(), tread('stone', { wet: 1 }))
  s.weather = 'clear'
  assert.deepEqual(ask(), firm)
  kind = 'sand'
  assert.deepEqual(ask(), tread('sand'))
})

test('a stone keeps its shape and learns how high the water is', () => {
  for (const shape of [0, 1, 2, 3]) {
    assert.equal(packWater(shape, NaN), shape)
    assert.equal(packWater(shape, 9), shape)
    for (const above of [-2.9, -1, 0, 0.4, 2.9]) {
      const packed = packWater(shape, above), behind = packed - shape
      assert.ok(behind > 0.01 && behind < 0.499, 'the shape is chosen by halves')
      assert.ok(Math.abs(((behind - 0.02) / 0.46) * 6 - 3 - above) < 1e-9)
    }
  }
  // The picture reads the number the same way.
  const source = readFileSync(new URL('../src/granite.js', import.meta.url), 'utf8')
  assert.match(source, /\(behind-\.02\)\/\.46\*6\.-3\./)
})
