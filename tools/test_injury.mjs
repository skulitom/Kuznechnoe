import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { injuries } from '../src/injury.js'
import { treadOf } from '../src/tread.js'
import { walker } from '../src/walk.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function visit(saved) {
  const s = { mode: 'walk', x: 10, z: 20, limp: 0 }, heard = []
  const model = injuries({ s, saved, sound: (what, who) => { assert.equal(who, s); heard.push(what) } })
  function walk(seconds, speed = 3) {
    s.x += speed * seconds
    return model.step(seconds)
  }
  return { s, heard, walk, ...model }
}

test('steps, free jumps and a little lower ground leave the walker alone', () => {
  const g = visit()
  for (const speed of [0, 2.5, 7.4, 7.56, 9, -20, Infinity, NaN, undefined, '15'])
    for (const kind of ['stone', 'ballast', 'wood', 'sand', 'bog', 'metal', 'ice'])
      assert.equal(g.impact(speed, kind), false)
  assert.equal(g.walk(1), false)
  assert.equal(g.s.hurtPace, 1)
  assert.equal(g.status().health, 100)
  assert.equal(g.record(), null)
  assert.deepEqual(g.heard, [])
})

test('Explore, water and riding are outside this system', () => {
  const g = visit()
  for (const field of ['seat', 'swimming', 'wading', 'onShoulders', 'ride']) {
    g.s[field] = true
    assert.equal(g.impact(30, 'stone'), false, field)
    g.s[field] = null
  }
  play('explore')
  const other = visit({ health: 0, wait: 2 })
  assert.equal(other.impact(30, 'stone'), false)
  assert.equal(other.record(), null)
  assert.equal(other.s.hurtRest, false)
  assert.equal(other.s.hurtPace, 1)
})

test('only the sharper surfaces draw blood on a short fall, and a bruise does not start bleeding', () => {
  for (const kind of ['stone', 'ballast']) {
    const g = visit()
    g.s.limp = 3
    assert.ok(g.impact(10.5, kind, kind === 'ballast' ? .02 : 0))
    assert.deepEqual(g.status(), { health: 96, cut: true, bruised: false, bleeding: true,
      bandaged: false, recovering: false, restSeconds: 0 })
    assert.equal(g.s.limp, 3)
    assert.deepEqual(g.heard, ['ouch'])
    assert.ok(g.s.hurtPace < 1)
  }
  const g = visit()
  for (const kind of ['gravel', 'grass', 'concrete', 'metal', 'asphalt', 'ice']) assert.equal(g.impact(10.5, kind), false)
  assert.ok(g.impact(15, 'concrete'))
  assert.ok(g.status().bruised && !g.status().cut && !g.status().bleeding)
  assert.ok(g.status().health < 96)
  assert.equal(g.bandage(), false)
  g.impact(10, 'stone')
  assert.ok(g.status().bruised && g.status().bleeding)
})

test('the same fall hurts less with ground to sink into, but even deep snow has limits', () => {
  const after = (kind, sink, speed = 18) => {
    const g = visit()
    g.impact(speed, kind, sink)
    return g.status().health
  }
  const hard = after('asphalt', 0)
  assert.ok(after('concrete', NaN) === hard)
  for (const kind of ['snow', 'bog', 'sand']) assert.ok(after(kind, 0) > hard)
  assert.ok(after('snow', .11) > after('snow', .02))
  assert.ok(after('snow', .11, 26) < 100)
  assert.ok(after('grass', .11) > after('grass', 0))
  assert.ok(after('concrete', 0, 12) > hard)
  assert.ok(after('concrete', 0, 22) < hard)
})

test('loss increases with walking, not map jumps, then stops on its own', () => {
  const moving = visit(), running = visit(), still = visit(), jumped = visit()
  for (const g of [moving, running, still, jumped]) g.impact(10, 'stone')
  for (let i = 0; i < 40; i++) {
    moving.walk(.1)
    running.walk(.1, 7)
    still.step(.1)
    jumped.walk(.1, 120)
  }
  assert.ok(running.status().health < moving.status().health)
  assert.ok(moving.status().health < still.status().health)
  assert.deepEqual(jumped.status(), still.status())
  moving.walk(6)
  assert.ok(moving.status().cut && !moving.status().bleeding)
  const after = moving.status()
  assert.equal(moving.walk(10), false)
  assert.deepEqual(moving.status(), after)
  assert.ok(moving.step(2))
  assert.ok(moving.status().health > after.health)
  moving.step(120)
  assert.equal(moving.record(), null)
  assert.equal(moving.s.hurtPace, 1)
  assert.equal(moving.step(1), false)
})

test('one dressing stops a cut without restoring health or erasing a bruise', () => {
  const g = visit()
  assert.equal(g.bandage(), false)
  g.impact(15, 'stone')
  const before = g.status()
  assert.ok(before.bruised && before.bleeding)
  assert.ok(g.bandage())
  assert.equal(g.bandage(), false)
  assert.deepEqual(g.status(), { ...before, bleeding: false, bandaged: true })
  assert.deepEqual(g.heard, ['ouch', 'soothe'])
  assert.ok(g.walk(.01))
  assert.equal(g.walk(2), false)
  assert.equal(g.status().health, before.health)
  g.impact(10, 'stone')
  assert.ok(g.status().bleeding && !g.status().bandaged)
})

test('a bench gives immediate care and faster recovery, a fall to the ground does not', () => {
  const g = visit()
  g.impact(16, 'stone')
  assert.equal(g.rest(), false)
  g.s.seat = { fallen: true }
  g.step(1)
  assert.ok(g.status().bleeding)
  const before = g.status().health
  g.s.seat = {}
  g.step(2)
  assert.equal(g.status().health, before + 8)
  assert.ok(g.status().cut && !g.status().bleeding && !g.status().bandaged)
  assert.equal(g.rest(), false)
  g.step(60)
  assert.equal(g.record(), null)
  assert.deepEqual(g.heard, ['ouch', 'soothe'])
})

test('waking in bed preserves an untreated cut until the player gets up or chooses care', () => {
  const g = visit({ health: 78, cut: true, bleed: 6 })
  g.s.seat = { lying: true, woken: true }
  const saved = g.record()
  assert.equal(g.rest(), false)
  g.step(10)
  assert.deepEqual(g.record(), saved)
  g.s.seat = null
  assert.ok(g.step(1))
  assert.ok(g.status().bleeding)
  g.s.seat = { lying: true }
  assert.ok(g.step(1))
  assert.ok(!g.status().bleeding && g.status().health > saved.health)
  const low = visit({ health: 0, wait: 3 })
  low.s.seat = { lying: true, woken: true }
  low.step(30)
  assert.ok(!low.s.hurtRest && low.status().health === 35)
})

test('map, aerial view and invalid time steps pause all loss, recovery and treatment', () => {
  const g = visit()
  g.impact(13, 'ballast')
  const saved = g.record()
  for (const dt of [0, -1, Infinity, NaN]) assert.equal(g.step(dt), false)
  for (const mode of ['map', 'aerial', 'photo']) {
    g.s.mode = mode
    g.s.seat = {}
    assert.equal(g.step(90), false)
    assert.equal(g.rest(), false)
    assert.equal(g.bandage(), false)
    g.s.seat = null
    assert.equal(g.impact(25, 'asphalt'), false)
    assert.deepEqual(g.record(), saved)
  }
  g.s.mode = 'walk'
  assert.ok(g.step(.01))
  assert.equal(g.step(.01), false)
  assert.ok(g.record().bleed < saved.bleed)
})

test('a high fall forces a short pause, with a countdown and a way back on foot', () => {
  const g = visit()
  assert.ok(g.impact(40, 'stone'))
  assert.equal(g.status().health, 0)
  assert.ok(g.status().recovering && !g.status().bleeding && g.s.hurtRest)
  assert.equal(g.s.hurtPace, .45)
  assert.ok(g.step(.1))
  assert.equal(g.step(.1), false)
  assert.equal(g.status().restSeconds, 6)
  assert.ok(g.step(.8))
  assert.equal(g.status().restSeconds, 5)
  assert.equal(g.impact(50, 'concrete'), false)
  g.s.mode = 'map'
  g.step(20)
  g.s.mode = 'walk'
  g.step(4.9)
  assert.equal(g.status().health, 0)
  assert.ok(g.step(.1))
  assert.equal(g.status().health, 35)
  assert.equal(g.status().restSeconds, 0)
  assert.ok(!g.s.hurtRest && !g.status().recovering)
  assert.ok(g.s.hurtPace > .45 && g.s.hurtPace < 1)
})

test('blood loss, catching breath and recovery agree across frame rates', () => {
  const first = visit({ health: 1.3, cut: true, bleed: 8 })
  const second = visit(first.record())
  first.step(9)
  for (let i = 0; i < 540; i++) second.step(1 / 60)
  assert.deepEqual(first.status(), second.status())
  assert.equal(first.status().health, 36)
  assert.ok(Math.abs(first.s.hurtPace - second.s.hurtPace) < 1e-9)
  first.step(200)
  assert.equal(first.record(), null)
})

test('wounds, dressings and forced rest survive a save, reset clears every penalty', () => {
  const g = visit()
  for (const act of [() => g.impact(15, 'stone'), g.bandage, () => g.impact(40, 'metal')]) {
    act()
    g.step(.25)
    const snapshot = JSON.parse(JSON.stringify(g.record())), copy = visit(snapshot)
    assert.deepEqual(copy.status(), g.status())
    assert.deepEqual(copy.record(), snapshot)
    assert.equal(copy.s.hurtPace, g.s.hurtPace)
    assert.equal(copy.s.hurtRest, g.s.hurtRest)
    assert.deepEqual(copy.heard, [])
    copy.reset()
    assert.equal(copy.record(), null)
    assert.equal(copy.s.hurtPace, 1)
    assert.equal(copy.s.hurtRest, false)
    assert.deepEqual(copy.status(), visit().status())
  }
})

test('partial and malformed saves cannot lock the walk or produce an impossible wound', () => {
  for (const saved of [null, {}, false, { health: -10 }, { health: Infinity }, { health: '50' }, { health: 300 }])
    assert.equal(visit(saved).record(), null)
  const zero = visit({ health: 0, wait: 600, bleed: 300, cut: true })
  assert.ok(!zero.status().bleeding && zero.status().restSeconds <= 6)
  zero.step(7)
  assert.ok(!zero.s.hurtRest && zero.status().health > 0)
  const mild = visit({ health: 15, bandaged: true, bleed: 8, wait: 6 })
  assert.ok(!mild.status().cut && !mild.status().bandaged && !mild.s.hurtRest)
  assert.ok(mild.s.hurtPace >= .45 && mild.s.hurtPace < 1)
})

test('the walker passes through the real landing, pace limit and return to movement', () => {
  function drop(kind, metres) {
    const g = visit(), { s } = g
    Object.assign(s, { shoes: 'street', yaw: 0, pitch: 0, season: 1 })
    const floor = () => 10
    const tread = treadOf({ s, stand: () => player.stand(), underfoot: () => kind })
    const player = walker({ buildings: [], lakes: [] }, s, true, floor, floor, [], undefined, { tread, impact: g.impact })
    if (metres) s.jump = metres
    else player.jump()
    function advance(ticks, forward = 0) {
      for (let i = 0; i < ticks; i++) {
        player.step(1 / 60, 0, -forward, false)
        g.step(1 / 60)
      }
    }
    advance(120)
    assert.equal(s.jump, 0)
    return { ...g, advance, player }
  }
  assert.equal(drop('stone', 0).record(), null)
  assert.ok(drop('stone', 2.75).status().bleeding)
  assert.ok(drop('concrete', 6).status().bruised)
  const soft = drop('bog', 6)
  assert.equal(soft.status().health, 100)
  assert.equal(soft.s.stuck, 'bog')
  const high = drop('concrete', 22)
  assert.ok(high.s.hurtRest)
  const start = high.s.z
  high.player.jump()
  high.advance(60, 1)
  assert.equal(high.s.z, start)
  assert.equal(high.s.jump, 0)
  high.advance(300)
  assert.ok(!high.s.hurtRest)
  high.advance(60, 1)
  assert.ok(high.s.z < start - .5 && high.s.z > start - 3)
})

test('a canvas jacket absorbs three points of bruising, leaving cuts and existing injuries alone', () => {
  const jacket = visit(), bare = visit()
  jacket.s.canvas = true
  for (const g of [jacket, bare]) assert.ok(g.impact(15, 'stone'))
  const before = jacket.record()
  assert.equal(before.cut, true)
  assert.equal(before.bleed, bare.record().bleed)
  assert.equal(before.health, bare.record().health + 3)
  jacket.s.canvas = false
  assert.deepEqual(jacket.record(), before)
  const small = visit()
  small.s.canvas = true
  assert.equal(small.impact(11.2, 'wood'), false)
  assert.equal(small.status().health, 100)
  assert.equal(small.status().bruised, false)
  const big = visit()
  big.s.canvas = true
  assert.ok(big.impact(30, 'wood'))
  assert.ok(big.status().recovering)
})
