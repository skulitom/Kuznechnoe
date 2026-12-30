import assert from 'node:assert/strict'
import test from 'node:test'
import { firm, snowTread, tread, treadOf } from '../src/tread.js'
import { eyeHeight, walker } from '../src/walk.js'

const floor = () => 5
const near = (a, b) => assert.ok(Math.abs(a - b) < .001, `${a} vs ${b}`)
function drift(depth, { reduced = false, shoes = 'street', movable, frozen, underfoot = () => 'grass' } = {}) {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, season: 3, weather: 'clear', shoes, freshSnow: depth }
  const snowDepth = () => s.freshSnow
  snowDepth.surface = () => 5 + s.freshSnow
  const hits = []
  const feel = treadOf({ s, stand: () => p.stand(), underfoot, snowDepth })
  const p = walker({ buildings: [], lakes: [] }, s, reduced, floor, floor, [], undefined,
    { tread: feel, frozen, movable, snowDepth, impact: (...hit) => hits.push(hit) })
  const step = (t, move = false, run = false, low = false) => p.step(t, 0, move ? -1 : 0, run, undefined, low)
  return { s, p, hits, step }
}

test('ankle to knee deep snow slows sustained walking and running progressively', () => {
  for (const run of [false, true]) {
    const speed = (depth, shoes) => {
      const { p, step } = drift(depth, { shoes })
      step(4, true, run)
      return -p.velocity().z
    }
    const normal = speed(0), soft = speed(.2), deep = speed(.4), deepest = speed(.65)
    near(normal, run ? 8 : 3.8)
    assert.ok(speed(.02) > speed(.06) && speed(.06) > .95 * normal)
    assert.ok(soft < .85 * normal && soft > .6 * normal && deep < .75 * soft)
    assert.ok(deepest < deep && deepest > .15 * normal)
    near(speed(.65, 'felt'), normal)
  }
})

test('resting boots settle on new snow above solid ground, reset after thaw and change with footwear', () => {
  const { s, p, step } = drift(0)
  step(1)
  assert.equal(p.tread, firm)
  assert.ok(!step(.05))
  s.freshSnow = .61
  assert.ok(step(1))
  assert.ok(!step(.05))
  assert.equal(p.surface(0, 0), 5)
  assert.equal(p.snowGround(0, 0), 5)
  assert.equal(p.snowTop(0, 0), 5.61)
  const ordinary = s.sink
  assert.ok(ordinary > .36 && ordinary < .5)
  near(s.snowLift, s.snowDepth - s.sink)
  near(eyeHeight(s), 1.77 + s.snowLift)
  s.shoes = 'felt'
  step(1)
  near(s.sink, 0)
  near(s.snowLift, .61)
  near(p.tread.spring, 1)
  near(eyeHeight(s), 1.77 + .61)
  s.freshSnow = 0
  const before = eyeHeight(s)
  step(1 / 60)
  assert.ok(Math.abs(eyeHeight(s) - before) < .08)
  assert.equal(s.snowLift, 0)
  assert.equal(p.snowTop(0, 0), 5)
  step(1)
  near(eyeHeight(s), 1.77)
  assert.ok(!step(.05))
})

test('weight transfers between steps without extra motion when reduced', () => {
  for (const reduced of [false, true]) {
    const { s, step } = drift(.65, { reduced })
    step(3, true)
    const heights = []
    for (let i = 0; i < 150; i++) {
      step(1 / 60, true)
      heights.push(s.snowLift)
    }
    const swing = Math.max(...heights) - Math.min(...heights)
    assert.ok(reduced ? swing < .001 : swing > .02 && swing < .05, String(swing))
    step(2)
    near(s.sink, snowTread(.65).sink)
    assert.ok(!step(.05))
  }
})

test('a jump leaves from the compressed surface and a hard fall stops at the soil', () => {
  for (const shoes of ['street', 'felt']) {
    const { s, p, step, hits } = drift(.6, { shoes })
    step(1)
    const before = eyeHeight(s)
    p.jump()
    near(eyeHeight(s) + s.jump, before)
    step(.1)
    assert.ok(s.jump > .5 && !s.sink && !s.snowLift)
    step(1)
    assert.ok(!s.jump && !s.stuck)
    s.jump = 4
    step(3)
    assert.equal(hits.length, 2)
    assert.equal(hits[1][1], 'snow')
    near(hits[1][2], snowTread(.6).sink)
    assert.equal(s.stuck, shoes === 'felt' ? null : 'snow')
    assert.ok(s.sink <= s.snowDepth && eyeHeight(s) >= 1.77)
    assert.ok(!step(.02))
    step(2, false, false, true)
    assert.ok(!s.stuck)
  }
})

test('snowfall and thaw leave boots on the pavement still until the walker reaches loose snow', () => {
  // Explore has no wardrobe and no sinking simulation.
  for (const shoes of [null, 'street']) {
    let samples = 0
    const { s, step } = drift(0, { shoes, underfoot({ x }) { samples++; return x > 0 ? 'grass' : 'asphalt' } })
    step(1)
    assert.ok(!step(.05))
    const before = samples
    for (const depth of [.001, .3, .28, 0]) {
      s.freshSnow = depth
      assert.ok(!step(.05))
    }
    assert.equal(samples, before)
    s.shoes = 'felt'
    assert.ok(step(.05))
    assert.ok(samples > before)
    s.x = 3
    assert.ok(step(1))
    assert.ok(!step(.05))
    s.freshSnow = .3
    assert.ok(step(1))
    near(s.snowLift, .3)
    s.freshSnow = 0
    assert.ok(step(1))
    near(s.snowLift, 0)
  }
})

test('falling snow changes the footing on grass only when it reaches that ground', () => {
  let calls = 0, checks = 0
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, season: 3, weather: 'snow', freshSnow: .15 }
  const snowDepth = () => { checks++; return Math.max(0, s.freshSnow - .4) }
  const feel = treadOf({ s, stand: () => p.stand(), underfoot: () => { calls++; return 'grass' }, snowDepth })
  const p = walker({ buildings: [], lakes: [] }, s, false, floor, floor, [], undefined, { tread: feel, snowDepth })
  const step = () => p.step(1, 0, 0, false)
  step()
  const sampled = calls
  s.freshSnow = .3
  assert.ok(!step())
  assert.equal(calls, sampled)
  const measured = checks
  assert.ok(!step())
  assert.equal(checks, measured)
  s.freshSnow = .6
  assert.ok(step())
  assert.ok(calls > sampled)
  near(s.snowDepth, .2)
  s.freshSnow = .2
  assert.ok(step())
  near(s.snowDepth, 0)
})

test('bridges, paved roads, raised props, ice and dry ground ignore buried snow', () => {
  const s = { x: 0, z: 0, season: 3 }
  const feel = (kind, here, support) => treadOf({ s, underfoot: () => kind, stand: () => ({ level: 5, ...here }),
    snowDepth: () => assert.fail(kind) })(undefined, support)
  for (const kind of ['wood', 'concrete', 'metal', 'asphalt', 'boards', 'tile', 'ballast'])
    assert.deepEqual(feel(kind), tread(kind, { season: 3 }))
  for (const here of [{ block: true }, { on: 'stone' }, { ice: true }]) assert.equal(feel('grass', here), firm)
  assert.equal(feel('grass', {}, 5.1), firm)
  s.season = 1
  assert.deepEqual(feel('sand'), tread('sand'))
  const ice = drift(.6, { frozen: () => 5 })
  ice.step(1)
  assert.ok(!ice.s.snowDepth && !ice.s.snowLift && !ice.s.sink)
  const movable = { changes: 0, footing: () => 5.18, beside() {}, stops: () => false, car() {} }
  const prop = drift(.6, { movable })
  prop.step(1)
  near(prop.p.surface(0, 0), 5.18)
  assert.ok(!prop.s.snowLift && !prop.s.sink)
})

test('shallow snow keeps the grip of wet stone, studs and packed paths', () => {
  const s = { x: 0, z: 0, season: 3, shoes: 'street' }
  const under = (kind, depth) => treadOf({
    s, underfoot: () => kind, stand: () => ({ level: 5 }),
    snowDepth: () => depth, shore: () => ({ away: 0, level: 5 }),
  })()
  for (const depth of [0, .04]) {
    for (const shoes of ['street', 'studs']) {
      s.shoes = shoes
      for (const kind of ['stone', 'wood', 'earth', 'gravel'])
        assert.equal(under(kind, depth).hold, tread(kind, { season: 3, damp: 1, shoes }).hold)
    }
  }
  near(under('stone', .4).hold, snowTread(.4).hold)
})

test('friends see the same supported height before and after takeoff', async () => {
  const { installCanvas } = await import('./pageParts.mjs')
  installCanvas()
  const { position } = await import('../src/walkParty.js')
  const { s, p, step } = drift(.55)
  step(1)
  const feet = position(s, p).y
  near(feet, 5 + s.snowDepth - s.sink)
  p.jump()
  near(position(s, p).y, feet)
  step(.15)
  near(position(s, p).y, 5 + s.jump)
})

test('deep snow lifts the swinging boot without shifting its planted partner', async () => {
  const { footwork } = await import('../src/gait.js')
  const steps = [footwork(), footwork()]
  let extra = 0
  for (let i = 0; i < 120; i++) {
    const [dry, deep] = steps.map((g, j) => g.walk({ x: 0, z: -.024 * i, dx: 0, dz: -.024, dt: 1 / 60, facing: 0, snow: .38 * j }))
    for (let k = 0; k < 2; k++) {
      const sole = dry.feet[k], raised = deep.feet[k]
      near(sole.z, raised.z)
      if (sole.down) near(sole.y, raised.y)
      extra = Math.max(extra, raised.y - sole.y)
    }
  }
  assert.ok(extra > .2 && extra < .24)
})

test('a normal jump in felt slippers comes back down onto the drift without a dip to the soil', () => {
  const { s, p, step } = drift(.62, { shoes: 'felt', reduced: true })
  step(1)
  p.jump()
  for (let i = 0; i < 100; i++) {
    step(1 / 60)
    assert.ok(s.jump + eyeHeight(s) >= 1.77 + .62 - .001)
  }
  assert.equal(s.jump, 0)
  near(s.snowLift, .62)
  near(s.sink, 0)
})
