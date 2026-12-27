import assert from 'node:assert/strict'
import test from 'node:test'
import { cycleAt, cycleLimit } from '../src/cyclePlan.js'
import { cyclePlay } from '../src/cycling.js'

// Constant level and no obstacles, so the only difference is tyre contact.
function ride(kind, { reduced = false, weather = 'clear', season = 1, ice = false, depth = 0, brush = 0, speed = 0, waterAt = () => null } = {}) {
  const p = cycleAt(0, { x: 0, z: 0, yaw: 0 }, 0)
  p.speed = speed
  const s = { season, weather, yaw: 0, seat: { cycle: p, exit: {} } }
  const player = {
    stand: () => ({ ice }), waterAt, snowTop: () => depth, snowDepth: () => depth,
    sled: { level: () => 0, stops: () => false, thick: () => brush },
  }
  const underfoot = typeof kind === 'function' ? kind : () => kind
  const { drive } = cyclePlay({ s, player, underfoot, reduced })
  return { p, s, drive }
}

test('loose ground costs both acceleration and momentum, with extra drag in brush and snow', () => {
  const launch = (kind, opts) => {
    const { p, drive } = ride(kind, opts)
    drive(1, 0, -1, true)
    return p.speed
  }
  const coast = kind => {
    const { p, drive } = ride(kind, { speed: 6 })
    drive(1, 0, 0, false)
    return p.speed
  }
  for (const measure of [launch, coast]) {
    const surfaces = ['asphalt', 'gravel', 'earth', 'grass', 'sand', 'bog'].map(kind => measure(kind))
    for (let i = 1; i < surfaces.length; i++) assert.ok(surfaces[i] < surfaces[i - 1])
  }
  assert.ok(launch('grass', { brush: 1 }) < launch('grass'))
  assert.ok(launch('grass', { season: 3, depth: .35 }) < launch('grass', { season: 3, depth: .05 }))
  assert.ok(launch('sand', { weather: 'rain' }) > launch('sand'))
  assert.ok(launch('earth', { weather: 'rain' }) < launch('earth'))
})

test('shallow streams slow the bike and the front wheel still stops short of open water', () => {
  const stream = ride('brook', { speed: 6 }), road = ride('asphalt', { speed: 6 })
  stream.drive(.5, 1, 0, false)
  road.drive(.5, 1, 0, false)
  assert.ok(stream.p.speed < road.p.speed && stream.p.yaw > road.p.yaw)
  const { p, drive } = ride('brook', { speed: cycleLimit, waterAt: (x, z) => z < -4 && { level: 0 } })
  drive(.8, 0, -1, true)
  assert.ok(p.z < -3 && p.z > -3.5)
  assert.equal(p.speed, 0)
})

test('the brake can be feathered and needs more room in rain and on ice', () => {
  function stop(kind, opts, pressure = 1) {
    const { p, drive } = ride(kind, { speed: 6, ...opts })
    drive(5, 0, pressure, false)
    assert.equal(p.speed, 0)
    return -p.z
  }
  const dry = stop('asphalt'), rain = { weather: 'rain' }
  assert.ok(dry > 2 && dry < 2.4)
  assert.ok(stop('asphalt', {}, .4) > dry * 1.5)
  assert.ok(stop('gravel') > dry && stop('asphalt', rain) > dry)
  assert.ok(stop('leaves', rain) > stop('leaves'))
  assert.ok(stop('wood', rain) > stop('wood') * 1.5)
  assert.ok(stop('concrete', { season: 3, ice: true }) > dry * 2)
})

test('the rear drives, the front does more braking and weather refreshes both contact patches', () => {
  function mixed(front, rear, back) {
    const { p, drive } = ride((x, z) => z < 0 ? front : rear, { speed: 3 })
    drive(.1, 0, back, false)
    return p.speed
  }
  assert.ok(mixed('sand', 'asphalt', -1) > mixed('asphalt', 'sand', -1))
  assert.ok(mixed('sand', 'asphalt', 1) > mixed('asphalt', 'sand', 1))

  let samples = 0
  const { s, drive } = ride(() => { samples++; return 'wood' })
  for (let i = 0; i < 10; i++) drive(.01, 0, -1, false)
  assert.equal(samples, 2)
  s.weather = 'rain'
  drive(.01, 0, -1, false)
  assert.equal(samples, 4)
})

test('a tight bend scrubs speed, widens on slick ground and comes out of lean as the bars centre', () => {
  function curve(kind, weather, right = 1) {
    const { p, drive } = ride(kind, { speed: 8, weather })
    drive(.5, right, 0, false)
    return p
  }
  const dry = curve('asphalt'), gravel = curve('gravel'), wet = curve('wood', 'rain')
  assert.ok(dry.speed < curve('asphalt', 'clear', 0).speed)
  assert.ok(dry.yaw < gravel.yaw && gravel.yaw < wet.yaw && wet.yaw < 0)
  assert.ok(dry.lean < wet.lean && wet.lean < 0)
  assert.ok(Math.abs(curve('asphalt', 'clear', .5).yaw / dry.yaw - .5) < .03)

  const { p, drive } = ride('asphalt', { speed: 4 })
  drive(.5, 1, 0, false)
  assert.ok(p.steer < dry.steer && p.yaw < dry.yaw)
  drive(.4, 0, 0, false)
  assert.equal(p.steer, 0)
  assert.equal(p.lean, 0)
})

test('a sustained sprint around a bend tracks the same line on slow and fast frames', () => {
  function turn(fps) {
    const { p, drive } = ride('asphalt')
    for (let i = 0; i < 4 * fps; i++) {
      drive(1 / fps, .7, -1, true)
      assert.ok(Math.abs(p.lean) <= .24 && Math.abs(p.steer) <= .65)
    }
    return p
  }
  const slow = turn(20), fast = turn(120)
  assert.ok(Math.hypot(slow.x - fast.x, slow.z - fast.z) < .1)
  assert.ok(Math.abs(slow.yaw - fast.yaw) < .01)
})

test('light stick pressure gets moving on soft ground without cancelling the cost of the surface', () => {
  function nudge(kind) {
    const { p, drive } = ride(kind)
    drive(2, 0, -.2, false)
    return -p.z
  }
  const road = nudge('asphalt'), grass = nudge('grass'), sand = nudge('sand')
  assert.ok(road > grass && grass > sand && sand > .4)
})

test('a quick correction steers straight away without throwing the rider from side to side', () => {
  const { p, drive } = ride('asphalt', { speed: 10 })
  const still = ride('asphalt', { speed: 10, reduced: true })
  for (const direction of [1, -1]) {
    for (let i = 0; i < 36; i++) {
      const before = p.lean
      drive(1 / 60, direction, -1, true)
      still.drive(1 / 60, direction, -1, true)
      assert.ok(Math.abs(p.lean - before) < .031)
      assert.equal(still.p.lean, 0)
      assert.equal(p.yaw, still.p.yaw)
      if (direction === 1 && i === 2) assert.ok(p.yaw < -.01 && Math.abs(p.lean) < .06)
    }
    assert.ok(p.lean * direction < -.2)
  }
})

test('the wheels stop at a barrier while the rider comes upright smoothly and then idles', () => {
  let blocked = false
  const { p, drive } = ride('asphalt', { speed: 10, waterAt: () => blocked && { level: 0 } })
  drive(.6, 1, -1, true)
  const { x, z, lean } = p
  blocked = true
  drive(1 / 60, 0, 0, false)
  assert.equal(p.speed, 0)
  assert.ok(p.lean > lean && p.lean - lean < .031)
  for (let i = 0; i < 35; i++) drive(1 / 60, 0, 0, false)
  assert.equal(p.lean, 0)
  assert.equal(p.x, x)
  assert.equal(p.z, z)
  assert.equal(drive(1 / 60, 0, 0, false), false)
})
