import { raining } from './conditions.js'
import { bounds, eyeHeight } from './walk.js'

// Blowing on a dandelion clock. One puff takes most of the seeds, the next
// one the rest. They leave with the breath, slow down within a few steps and
// then belong to the wind.
export const puffs = 2
export const blowTime = 1.2, breathAt = .3, breathFor = .34
// Centre of the seed head at the beginning of the puff, relative to the eye.
export const puffReach = .4, puffBelow = .035
export const maxSeeds = 320
export const inPuff = [0, 42, 62]
const { hypot, sin, cos, exp, min, max, floor, round, PI } = Math
const trim = n => round(n * 1000) / 1000
const drag = 1.05, sink = .14, aloft = 18, settled = 9
// The trees sway the same way.
const windX = .92, windZ = .39

// How much is left on the head in the hand: 1 is a full clock, 0 a bare one.
const full = [0, .4, 1]
export function fluffLeft(left, blowing) {
  if (!(blowing < blowTime)) return full[left]
  const f = min(1, max(0, (blowing - breathAt) / breathFor))
  return full[left] + ((full[left + 1] ?? 1) - full[left]) * (1 - f)
}

// One message for a whole puff. Everyone lets the same seeds go.
export function readBlow(text) {
  let p
  try { p = JSON.parse(text) } catch { return }
  if (!p) return
  const { x, y, z, yaw, pitch, n, seed, at } = p
  if (![x, y, z, yaw, pitch].every(Number.isFinite) || x < bounds.west || x > bounds.east || z < bounds.north || z > bounds.south ||
      y < -50 || y > 305 || Math.abs(yaw) > 1e4 || Math.abs(pitch) > 1.6 || (n !== 1 && n !== 2) ||
      !Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff || !Number.isSafeInteger(at) || at < 0) return
  return { x, y, z, yaw, pitch, n, seed, at }
}

const dice = seed => {
  let n = seed >>> 0
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}

export function dandelionPlay({ s, player, friends = () => [], touch = () => {}, cling = () => {}, inside = () => false,
  sound = () => {}, send = () => {}, onDusted = () => {}, random = Math.random }) {
  const seeds = []
  let time = 0, turn = 0, blown = 0, caught = 0, pending = null
  s.clocks ??= 0
  // Puffs left in the clock that is in the hand.
  s.fluff ??= puffs
  const busy = () => s.mode !== 'walk' || s.swimming || player.climbing || !!s.wave || !!s.binoculars || !!s.seat?.lying

  function blow() {
    if (s.finds !== 'clocks' || !s.clocks || s.blowing < blowTime || busy()) return
    s.blowing = 0
    s.fluff--
    pending = s.fluff + 1
    sound('breath', s)
    return true
  }
  // The breath leaves once the clock has reached the lips.
  function exhale() {
    const y = player.surface(s.x, s.z) + s.jump + eyeHeight(s), c = cos(s.pitch), reach = puffReach
    const shot = {
      x: trim(s.x - sin(s.yaw) * c * reach), y: trim(y - sin(s.pitch) * reach - puffBelow), z: trim(s.z - cos(s.yaw) * c * reach),
      yaw: trim(s.yaw % (2 * PI)), pitch: trim(s.pitch), n: pending, seed: floor(random() * 0x100000000), at: Date.now(),
    }
    pending = null
    blown++
    release(shot, true)
    send(shot)
  }

  function release(shot, own, source) {
    const roll = dice(shot.seed ^ 0x5bd1e995), indoor = inside(shot.x, shot.z)
    for (let i = 0; i < 8; i++) roll()
    const c = cos(shot.pitch), ax = -sin(shot.yaw) * c, ay = -sin(shot.pitch), az = -cos(shot.yaw) * c
    // Seeds can drift past anyone, but the breath was meant for whoever stands
    // in front of it.
    const mx = s.x - shot.x, mz = s.z - shot.z, away = hypot(mx, mz)
    const aimed = !own && away < 4.5 && (away < .5 || -sin(shot.yaw) * mx - cos(shot.yaw) * mz > .8 * away)
    const puff = { own, source, near: 0, told: !aimed }
    for (let i = 0; i < inPuff[shot.n]; i++) {
      const a = 2 * PI * roll(), up = 2 * roll() - 1, r = Math.sqrt(1 - up * up)
      const bx = r * cos(a), by = up, bz = r * sin(a)
      // Seeds on the lee side go first and fastest, the rest fan out more.
      const lee = bx * ax + by * ay + bz * az, speed = 1.7 + 1.9 * roll() + .5 * lee, wide = .13 + .13 * roll()
      seeds.push({
        x: shot.x + .036 * bx, y: shot.y + .036 * by, z: shot.z + .036 * bz,
        vx: (ax + bx * wide) * speed, vy: (ay + by * wide) * speed, vz: (az + bz * wide) * speed,
        wait: (1 - lee) * .5 * breathFor * (.6 + 1.1 * roll()), age: 0, life: aloft * (.55 + .45 * roll()),
        phase: 2 * PI * roll(), pace: .8 + .8 * roll(), fall: sink * (.65 + .75 * roll()), yaw: 2 * PI * roll(),
        lean: { x: ax, y: 1, z: az }, holds: roll() < .4, left: 1, indoor, puff, order: turn++,
      })
    }
    while (seeds.length > maxSeeds) seeds.shift()
  }
  const receive = (shot, source) => release(shot, false, source)

  function reaches(b) {
    // Whoever is in the way gets fluff on their clothes and in their hair.
    for (const p of friends()) {
      if (p.slot === b.puff.source || hypot(p.x - b.x, p.z - b.z) > .75) continue
      const hit = touch(p.slot, b)
      if (!hit) continue
      if (!b.holds) {
        // Past them, round the side.
        const dx = b.x - p.x, dz = b.z - p.z, d = max(.05, hypot(dx, dz))
        b.vx += dx / d * .9
        b.vz += dz / d * .9
        continue
      }
      cling(p.slot, hit)
      caught++
      return b.gone = true
    }
    if (b.puff.own || s.mode !== 'walk') return
    const dx = b.x - s.x, dz = b.z - s.z, d = hypot(dx, dz), eye = player.surface(s.x, s.z) + s.jump + eyeHeight(s)
    if (d > .9 || b.y < eye - 1.1 || b.y > eye + .5) return
    if (!b.met) {
      b.met = true
      if (++b.puff.near >= 4 && !b.puff.told) {
        b.puff.told = true
        onDusted(b.puff.source)
      }
    }
    // Drift around the face, never through the eye.
    if (d < .34) {
      b.vx += dx / max(d, .05) * .5
      b.vz += dz / max(d, .05) * .5
    }
  }

  function float(b, dt) {
    if (b.wait > 0) return void (b.wait -= dt)
    b.age += dt
    if (b.rest) {
      b.left = min(1, max(0, (settled - (b.age - b.rest)) / 1.5))
      if (b.left <= 0) b.gone = true
      return
    }
    const wet = raining(s.weather) && !b.indoor, t = time * b.pace + b.phase
    const air = b.indoor ? 0 : .62 + .34 * sin(time * .73 - b.x * .08 - b.z * .05) + (wet ? .5 : 0)
    const swirl = b.indoor ? .1 : .27
    const ux = windX * air + swirl * sin(1.3 * t + b.y * 1.1), uz = windZ * air + swirl * cos(1.1 * t + b.phase)
    // Warm air off the grass carries them up a little before they sink.
    const uy = (b.indoor || wet ? 0 : .3 * exp(-b.age / 3)) - b.fall * (wet ? 3 : 1) + (b.indoor ? .03 : .17) * sin(.8 * t + 2 * b.phase)
    const f = 1 - exp(-drag * dt)
    b.vx += (ux - b.vx) * f
    b.vy += (uy - b.vy) * f
    b.vz += (uz - b.vz) * f
    // The parachute goes ahead of the breath and rides on top of the wind.
    const g = 1 - exp(-3 * dt)
    b.lean.x += (b.vx * .42 + .16 * sin(2.1 * t) - b.lean.x) * g
    b.lean.y += (1 + .4 * b.vy - b.lean.y) * g
    b.lean.z += (b.vz * .42 + .16 * cos(1.8 * t) - b.lean.z) * g
    const x = b.x + b.vx * dt, z = b.z + b.vz * dt
    b.y += b.vy * dt
    // Looking for walls and people a few times a second is enough once they
    // are floating.
    const quick = hypot(b.vx, b.vz) > 1.1
    if (quick || (b.order + floor(time * 60)) % 6 === 0) {
      const ahead = quick ? 0 : 6 * dt
      if (player.snowBlocked(x + b.vx * ahead, b.y, z + b.vz * ahead)) {
        b.vx *= -.12
        b.vz *= -.12
        b.vy *= .4
        // One that has crept in since the last look goes back out.
        if (b.free && player.snowBlocked(b.x, b.y, b.z)) [b.x, b.z] = b.free
        return
      }
      b.free = [x, z]
      if (reaches(b)) return
      b.ground = player.surface(x, z)
      b.water = s.season !== 3 ? player.waterAt(x, z)?.level : undefined
    }
    b.x = x
    b.z = z
    const floor_ = max(b.ground ?? -Infinity, b.water ?? -Infinity) + .012
    if (b.y <= floor_) {
      b.y = floor_
      b.rest = b.age
    } else if (b.age > b.life) {
      b.left = max(0, 1 - (b.age - b.life) / 1.5)
      if (!b.left) b.gone = true
    }
  }

  function step(dt) {
    time += dt
    let moving = seeds.length > 0
    if (s.blowing < blowTime) {
      s.blowing += dt
      moving = true
      if (pending && s.blowing >= breathAt) {
        if (busy() || s.finds !== 'clocks') pending = null
        else exhale()
      }
      if (s.blowing >= blowTime && s.fluff <= 0) {
        // Only the stalk is left. Drop it and take the next one.
        s.clocks = max(0, s.clocks - 1)
        s.fluff = puffs
      }
    }
    for (const b of seeds) float(b, min(dt, .05))
    for (let i = seeds.length - 1; i >= 0; i--) if (seeds[i].gone) seeds.splice(i, 1)
    return moving
  }
  return {
    blow, receive, step, seeds,
    status: () => ({ clocks: s.clocks, fluff: s.fluff, blown, caught, floating: seeds.filter(b => !b.rest).length, landed: seeds.filter(b => b.rest).length }),
  }
}
