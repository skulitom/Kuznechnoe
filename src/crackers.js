import { bounds, eyeHeight } from './walk.js'
import { crackerIds, crackerKinds, strikeTime, throwTime } from './crackerPlan.js'
import { fall, hand as letGo } from './rooms.js'
import { leavesAt } from './throwPose.js'

export const maxLive = 40, maxBlasts = 24
export const smokeLife = { petards: 2.6, owls: 5.2 }
const tick = 1 / 120
const gravity = 9.81
const topSpeed = 24
// A bang this far above something still blackens it.
const scorch = .3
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

export function crackerPlay({ s, player, bag, rooms, sound = () => {}, send = () => {}, spent = () => {}, bangs: heard = () => {}, force = () => 0, drawn, reduced, ringEars }) {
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
    const { x, y, z } = letGo(rooms?.touch, player.snowBlocked, from)
    const shot = {
      kind: crackerIds.indexOf(lit), x: trim(x), y: trim(y), z: trim(z),
      vx: trim(-sin(yaw) * cos(pitch) * speed + .6 * run.x), vy: trim(-sin(pitch) * speed),
      vz: trim(-cos(yaw) * cos(pitch) * speed + .6 * run.z),
      left: trim(max(tick, left)), seed: Math.floor(Math.random() * 0x100000000), at: Date.now(),
    }
    s.flung = max(0, (effort - .36) / 1.2)
    if (s.cracker === lit) s.crackerThrow = 0
    s.crackerLit = 0
    lit = null
    queued = false
    noise('toss', shot)
    receive({ ...shot, held: leavesAt('arm', s.flung) })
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
  function liftAt(x, z) {
    const ground = player.surface(x, z), seen = drawn?.(x, ground, z)
    if (Number.isFinite(seen)) return max(-.03, min(.16, seen - ground))
  }
  function settle(p) {
    if (p.settled || p.roof) return
    const lift = liftAt(p.x, p.z)
    if (lift === undefined) return
    p.lift = lift
    p.settled = true
  }
  // The height of whatever a bang leaves its mark on. One in the air, before it lands or between
  // two bounces, marks what is close below it, or nothing. It is spent by now, so let it drop.
  function marked(p) {
    const { size } = crackerKinds[p.kind]
    if (p.wet) return
    if (p.rest) return p.y + p.lift - size
    const hit = fall(Object.assign(p, { vx: 0, vy: -scorch / tick, vz: 0 }), tick, size, player, rooms?.touch, .3)
    if (hit) return hit.y + (hit.seen || hit.roof ? 0 : liftAt(p.x, p.z) ?? 0)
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
  // It lands on the ground, the counters and the stairs you see, and comes
  // back from walls and ceilings. Only a way that is open leads out of a room.
  function fly(p) {
    const { size } = crackerKinds[p.kind]
    p.vy -= gravity * tick
    p.turn += tick * min(17, 3 + 1.7 * hypot(p.vx, p.vy, p.vz))
    const hit = fall(p, tick, size, player, rooms?.touch, .3), at = room(p.x, p.y, p.z), water = !at && lake(p)
    if (water && p.y <= water.level + size) {
      p.wet = p.rest = true
      p.deep = .1 + .5 * water.depth
      p.level = water.level
      noise('drop', p)
    } else if (hit) {
      p.settled ||= hit.seen
      land(p, hit.y + size, s.season === 3 && !at, hit.roof)
    }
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
    const at = p.wet ? undefined : room(x, p.y, z)
    if (p.landed && !p.wet) settle(p)
    const y = p.wet ? p.level : p.y + p.lift, mark = marked(p)
    const b = { kind, x, y, z, seed, wet: !!p.wet, snow: s.season === 3 && !at, mark, high: !p.wet && mark === undefined, born: time }
    if (at) Object.assign(b, { room: at.name, floor: at.floor, ceiling: at.ceiling })
    if (blasts.length >= maxBlasts) blasts.shift()
    blasts.push(b)
    bangs++
    // How far above or below it is matters on a staircase.
    const feet = player.surface(s.x, s.z) + s.jump
    const up = y - feet
    noise(p.wet ? kind === 'owls' ? 'depth' : 'plunk' : kind === 'owls' ? 'boom' : 'pop', { ...b, up: at ? up : 0 })
    heard(b)
    if (s.mode !== 'walk') return
    const far = hypot(x - s.x, up, z - s.z)
    const power = kind === 'owls' ? 1 - far / 13 : .3 * (1 - far / 2.6)
    if (ringEars && power > 0 && !p.wet && room(s.x, feet + eyeHeight(s), s.z)?.name === b.room) ringEars(kind === 'owls' && far < 5)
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
