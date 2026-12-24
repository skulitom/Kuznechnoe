import { bounds, eyeHeight } from './walk.js'
import { crackerIds, crackerKinds, strikeTime, throwTime } from './crackerPlan.js'

export const maxLive = 40, maxBlasts = 24
export const smokeLife = { petards: 2.6, owls: 5.2 }
const tick = 1 / 120
const gravity = 9.81
const topSpeed = 24
const { hypot, sin, cos, min, max, round } = Math
const trim = n => round(n * 1000) / 1000

// One message covers the flight, the bounces and the bang. Everybody works
// out the same path from it, in equal steps of time.
export function readCracker(text) {
  let p
  try { p = JSON.parse(text) } catch { return }
  if (!p) return
  const { kind, x, y, z, vx, vy, vz, left, seed, at } = p
  const plan = crackerKinds[crackerIds[kind]]
  if (!plan || !Number.isInteger(kind) || ![x, y, z, vx, vy, vz, left].every(Number.isFinite) ||
      x < bounds.west || x > bounds.east || z < bounds.north || z > bounds.south || y < -50 || y > 305 ||
      hypot(vx, vy, vz) > topSpeed || left <= 0 || left > plan.fuse ||
      !Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff || !Number.isSafeInteger(at) || at < 0) return
  return { kind, x, y, z, vx, vy, vz, left, seed, at }
}

// A close bang shakes the view for a moment. The nearest one wins, so a
// handful going off together never adds up.
export function bangKick(age, power, reduced) {
  if (reduced || age < 0 || age >= .42) return null
  const fade = power * (1 - age / .42) ** 2
  return { pitch: .024 * fade * sin(47 * age), roll: .011 * fade * sin(31 * age + .6) }
}

export function crackerPlay({ s, player, bag, rooms, sound = () => {}, send = () => {}, spent = () => {}, bangs: heard = () => {}, force = () => 0, drawn, reduced }) {
  const live = [], blasts = []
  let time = 0, bangs = 0
  let lit = null, queued = false, hand = null, jolt = null

  const pose = () => ({ x: s.x, y: player.surface(s.x, s.z) + s.jump + eyeHeight(s), z: s.z, yaw: s.yaw, pitch: s.pitch })
  const busy = () => s.mode !== 'walk' || s.swimming || player.climbing || !!s.wave || !!s.binoculars
  const room = (x, y, z) => player.room?.(x, y, z)
  const noise = (kind, at) => sound(kind, { ...at, room: at.wet ? undefined : room(at.x, at.y, at.z)?.name })
  const lake = p => s.season !== 3 && player.waterAt(p.x, p.z)

  function toss(from, effort = 1) {
    const plan = crackerKinds[lit], left = s.crackerLit
    const { yaw } = from
    // Aim a little above the line of sight, less so when looking down.
    const pitch = from.pitch - .17 * cos(from.pitch) ** 2
    const speed = plan.speed * effort, run = player.velocity()
    let x = from.x - sin(yaw) * .42 + cos(yaw) * .17, z = from.z - cos(yaw) * .42 - sin(yaw) * .17
    const y = from.y - .16
    if (player.snowBlocked(x, y, z)) ({ x, z } = from)
    const shot = {
      kind: crackerIds.indexOf(lit), x: trim(x), y: trim(y), z: trim(z),
      vx: trim(-sin(yaw) * cos(pitch) * speed + .6 * run.x), vy: trim(-sin(pitch) * speed),
      vz: trim(-cos(yaw) * cos(pitch) * speed + .6 * run.z),
      left: trim(max(tick, left)), seed: Math.floor(Math.random() * 0x100000000), at: Date.now(),
    }
    if (s.cracker === lit) s.crackerThrow = 0
    s.crackerLit = 0
    lit = null
    queued = false
    noise('toss', shot)
    receive(shot)
    send(shot)
  }
  function use() {
    const kind = s.cracker
    if (!kind || busy()) return
    if (lit) {
      queued = true
      return 'throw'
    }
    if (s.crackerThrow < throwTime) return
    if (!bag.useCracker(kind)) return 'empty'
    lit = kind
    hand = pose()
    s.crackerLit = crackerKinds[kind].fuse
    noise(kind === 'owls' ? 'lighter' : 'strike', hand)
    return 'lit'
  }
  // Let go of a burning one, gently or with all your strength.
  function hurl(effort) {
    if (lit) toss(pose(), effort)
  }
  function receive(shot) {
    if (live.length >= maxLive) live.shift()
    const p = { ...shot, kind: crackerIds[shot.kind], age: 0, turn: 0, lift: 0 }
    live.push(p)
    // Catch up with a friend's throw, but only if the clocks agree.
    const delay = (Date.now() - shot.at) / 1000
    if (delay > 0 && delay < .5) advance(p, delay)
  }

  // Rest on the snow or paving you see, not on the simplified ground. The town
  // takes a moment to measure after the first pack, so the bang asks again.
  function settle(p) {
    if (p.settled || p.roof) return
    const ground = player.surface(p.x, p.z), seen = drawn?.(p.x, ground, p.z)
    if (!Number.isFinite(seen)) return
    p.lift = max(-.03, min(.16, seen - ground))
    p.settled = true
  }
  // It slows down on snow, and rolls on over anything hard.
  function land(p, y, soft, held) {
    p.y = y
    if (!p.landed) {
      p.landed = true
      p.roof = held
      settle(p)
    }
    p.vy = p.vy < -1.1 ? p.vy * (soft ? -.1 : -.32) : 0
    const drag = p.vy ? soft ? .4 : .66 : soft ? .82 : .955
    p.vx *= drag
    p.vz *= drag
    if (!p.vy && hypot(p.vx, p.vz) < .12) p.rest = true
  }
  // Indoors it lands on the counters, shelves and stairs you see, and comes
  // back from the walls and the ceiling. Only a way that is open leads out.
  function flyInside(p, here) {
    const { size } = crackerKinds[p.kind], speed = hypot(p.vx, p.vy, p.vz), back = .04
    const dx = p.vx / speed, dy = p.vy / speed, dz = p.vz / speed
    const hit = rooms?.touch(p, p.x - dx * back, p.y - dy * back, p.z - dz * back, dx, dy, dz, back + speed * tick + size)
    if (hit === undefined) return false
    let x = p.x + p.vx * tick, y = p.y + p.vy * tick, z = p.z + p.vz * tick
    let floor = hit?.ny > .5 ? hit : null
    if (hit && !floor) {
      const into = min(0, p.vx * hit.nx + p.vy * hit.ny + p.vz * hit.nz) * 1.3
      p.vx -= into * hit.nx
      p.vy -= into * hit.ny
      p.vz -= into * hit.nz
      ;({ x, y, z } = p)
    }
    if (!room(x, y, z) && (y > here.ceiling || player.snowBlocked(x, y, z))) {
      if (room(x, p.y, z)) p.vy = min(0, -.3 * p.vy)
      else {
        p.vx *= -.3
        p.vz *= -.3
      }
      ;({ x, y, z } = p)
    }
    p.x = x
    p.y = max(y, here.floor + size)
    p.z = z
    p.turn += tick * min(17, 3 + 1.7 * speed)
    if (!floor && p.vy <= 0) {
      const under = rooms.touch(p, x, y + .06, z, 0, -1, 0, .06 + size)
      if (under?.ny > .5) floor = under
    }
    if (floor || y <= here.floor + size) {
      p.settled = true
      land(p, (floor?.y ?? here.floor) + size, false)
    }
    return true
  }
  function fly(p) {
    const { size } = crackerKinds[p.kind]
    p.vy -= gravity * tick
    const here = room(p.x, p.y, p.z)
    if (here && flyInside(p, here)) return
    const y = p.y
    let x = p.x + p.vx * tick, z = p.z + p.vz * tick
    if (player.snowBlocked(x, y, p.z)) {
      p.vx *= -.3
      x = p.x
    }
    if (player.snowBlocked(x, y, z)) {
      p.vz *= -.3
      z = p.z
    }
    p.x = x
    p.z = z
    p.y += p.vy * tick
    p.turn += tick * min(17, 3 + 1.7 * hypot(p.vx, p.vy, p.vz))
    const water = lake(p)
    if (water && p.y <= water.level) {
      p.wet = p.rest = true
      p.deep = .1 + .5 * water.depth
      p.level = water.level
      noise('drop', p)
      return
    }
    // A roof stops a fall just as the ground does.
    const at = room(x, p.y, z) ?? here
    const ground = (at?.floor ?? player.surface(x, z)) + size
    if (at && p.y > at.ceiling - size) {
      p.y = at.ceiling - size
      p.vy = min(0, -.3 * p.vy)
    }
    const roof = !at && p.y > ground && player.snowBlocked(x, p.y, z)
    // The underside of a canopy sends it back down.
    if (roof && p.vy > 0) {
      p.y = y
      p.vy *= -.3
      return
    }
    if (p.y > ground && !roof) return
    if (at) p.settled = true
    land(p, roof ? y : ground, s.season === 3 && !at, roof)
  }
  function advance(p, dt) {
    p.age += dt
    p.owed = (p.owed ?? 0) + dt
    while (p.owed >= tick) {
      p.owed -= tick
      p.left -= tick
      if (p.left <= 0) return
      if (!p.rest) fly(p)
      else if (p.wet) p.y = max(p.level - p.deep, p.y - .34 * tick)
    }
  }
  function bang(p) {
    const { kind, x, z, seed } = p
    const at = p.wet ? undefined : room(x, p.y, z), ground = at?.floor ?? player.surface(x, z)
    if (p.landed && !p.wet) settle(p)
    const y = p.wet ? p.level : p.y + p.lift
    const b = { kind, x, y, z, seed, wet: !!p.wet, snow: s.season === 3 && !at, high: !p.landed && p.y > ground + .3, born: time }
    if (at) Object.assign(b, { room: at.name, floor: at.floor, ceiling: at.ceiling })
    if (blasts.length >= maxBlasts) blasts.shift()
    blasts.push(b)
    bangs++
    // How far above or below it is matters on a staircase.
    const up = y - player.surface(s.x, s.z) - s.jump
    noise(p.wet ? kind === 'owls' ? 'depth' : 'plunk' : kind === 'owls' ? 'boom' : 'pop', { ...b, up: at ? up : 0 })
    heard(b)
    if (s.mode !== 'walk') return
    const far = hypot(x - s.x, up, z - s.z)
    const power = kind === 'owls' ? 1 - far / 13 : .3 * (1 - far / 2.6)
    if (power > 0 && power >= (jolt ? jolt.power * (1 - (time - jolt.time) / .42) : 0)) jolt = { time, power }
  }

  function step(dt) {
    time += dt
    let moving = live.length + blasts.length > 0
    if (lit) {
      moving = true
      const { fuse, hold } = crackerKinds[lit]
      // Putting it away or jumping in a lake drops it.
      if (s.cracker !== lit || busy() || hypot(s.x - hand.x, s.z - hand.z) > 3) toss({ ...hand, pitch: .75 }, .24)
      else {
        hand = pose()
        s.crackerLit -= dt
        const age = fuse - s.crackerLit
        if (age >= strikeTime && queued) toss(hand)
        else if (age >= hold) toss(hand, max(.62, .36 + 1.2 * force()))
      }
    }
    if (s.crackerThrow < throwTime) {
      moving = true
      s.crackerThrow += dt
      if (s.crackerThrow > .3 && s.cracker && !bag.crackers(s.cracker)) spent(s.cracker)
    }
    for (let i = live.length - 1; i >= 0; i--) {
      const p = live[i]
      advance(p, dt)
      if (p.left > 0) continue
      live.splice(i, 1)
      bang(p)
    }
    for (let i = blasts.length - 1; i >= 0; i--)
      if (time - blasts[i].born > smokeLife[blasts[i].kind]) blasts.splice(i, 1)
    return moving
  }
  return {
    use, step, receive, live, blasts, hurl,
    ground: player.surface, room, below: rooms?.below,
    get time() { return time },
    kick: () => jolt && s.mode === 'walk' ? bangKick(time - jolt.time, jolt.power, reduced) : null,
    status: () => ({
      held: s.cracker ?? null, lit: s.crackerLit || 0,
      flying: live.map(({ kind, x, y, z, left, rest, wet }) => ({ kind, x, y, z, left, rest: !!rest, wet: !!wet })),
      bangs, smoke: blasts.length,
    }),
  }
}
