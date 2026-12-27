import { smooth } from './throwPose.js'

// A visitor's eyes are relative to the soles, or to the seat on a bench.
// Keep these small reactions local. Neither the player's aim nor the pose
// sent on the next packet changes when a friend looks over.
const { abs, atan2, cos, hypot, max, min, sin } = Math
const eyes = p => p.y + (p.seatYaw == null ? 1.7 - (p.crouch ?? 0) : .88)
const bearing = (p, dx, dz) => {
  const angle = atan2(-dx, -dz) - p.yaw
  return atan2(sin(angle), cos(angle))
}
const clamp = (n, limit) => max(-limit, min(limit, n))
const visible = p => p && !p.hid && !p.lying && !p.swimming && p.busy !== 'away'
const weight = { glance: 0, firework: 1, wave: 2, whistle: 3, snow: 4, hit: 5 }
const duration = { glance: 1.55, firework: 2.35, wave: 1.72, whistle: 1.42, snow: .97, hit: 1.1 }

// Only test a line of sight when considering a look. A whistle can be
// heard round a corner, a wave through a wall can't be seen.
function clear(p, at, blocked) {
  if (!blocked) return true
  const dx = at.x - p.x, dz = at.z - p.z, y = eyes(p), dy = at.y - y
  const steps = Math.ceil(hypot(dx, dz) / .18)
  for (let i = 1; i < steps; ++i) {
    const t = i / steps
    if (blocked(p.x + dx * t, y + dy * t, p.z + dz * t)) return false
  }
  return true
}

function nearest(p, around) {
  let best, score = 4.6
  function consider(other, eye) {
    if (!visible(other) || other.slot === p.slot) return
    const dx = other.x - p.x, dz = other.z - p.z, d = hypot(dx, dz)
    if (d < .42 || d >= score || abs(eye - eyes(p)) > 1.35) return
    const off = abs(bearing(p, dx, dz))
    if (off > 1.35 || d + off * .55 >= score) return
    const at = { x: other.x, y: eye, z: other.z, slot: other.slot }
    if (!clear(p, at, around.blocked)) return
    best = at
    score = d + off * .55
  }
  if (around.eye) consider(around.eye, around.eye.y)
  for (const other of around.people) consider(other, eyes(other))
  return best
}

export function walkerAttention() {
  let kind, age, time, wait, yaw, pitch, check, lost, repeat = 0
  const target = {}, pose = { target }
  function reset() {
    kind = null
    wait = undefined
    repeat = 0
  }
  function begin(next, p, at, delay) {
    kind = next
    age = -delay
    time = duration[kind]
    wait = 3.7 + (((p.slot ?? 0) * 5 + ++repeat * 7) % 11) * .28
    yaw = pitch = 0
    check = .16
    lost = false
    Object.assign(target, { x: at.x, y: at.y, z: at.z, slot: at.slot })
  }
  function notice(event, p, at, blocked) {
    if (!visible(p) || at.slot != null && at.slot === p.slot || !Number.isFinite(at.x + at.y + at.z)) return
    const dx = at.x - p.x, dz = at.z - p.z, d = hypot(dx, dz), dy = at.y - eyes(p)
    if (event === 'snow' && at.target != null && at.target === p.slot) event = 'hit'
    if (kind && weight[event] <= weight[kind] && age < time - .35) return
    if (event === 'wave') {
      if (d > 12 || abs(dy) > 3 || abs(bearing(p, dx, dz)) > 1.65 || !clear(p, at, blocked)) return
    } else if (event === 'whistle') {
      if (hypot(d, dy) > 26) return
    } else if (event === 'firework') {
      if (dy < 1 || hypot(d, dy) > 100) return
    } else if (event === 'snow') {
      if (d > 3.6 || abs(dy) > 2.2 || at.by != null && at.by === p.slot || !clear(p, at, blocked)) return
    } else if (event !== 'hit' || d > 2) return
    begin(event, p, at, event === 'hit' ? 0 : .07 + .036 * (p.slot ?? 0))
  }
  // Follow a moving face for the duration of a look. Sound and
  // impacts belong at their original point, even if the source moves.
  function track(dt, p, around) {
    if (target.slot == null || lost) return
    const local = around.eye?.slot === target.slot
    const other = local ? around.eye : around.people.find(q => q.slot === target.slot)
    if (visible(other)) {
      const dx = other.x - p.x, dz = other.z - p.z
      target.x = other.x
      target.y = local ? other.y : eyes(other)
      target.z = other.z
      check -= dt
      if (hypot(dx, dz) < (kind === 'wave' ? 13 : 5) && abs(bearing(p, dx, dz)) < 1.75 &&
          (check > 0 || clear(p, target, around.blocked))) {
        if (check <= 0) check = .2
        return
      }
    }
    // Release without jumping to the last frame of the gesture.
    lost = true
    time = min(time, age + .25)
  }
  function step(dt, p, around, enabled, canGlance = true) {
    if (!enabled || !visible(p)) {
      if (wait != null) reset()
      return null
    }
    if (!kind) {
      if (!canGlance) return null
      wait ??= .55 + .23 * (p.slot ?? 0)
      wait -= dt
      if (wait > 0) return null
      const friend = nearest(p, around)
      if (!friend) {
        wait = .65
        return null
      }
      begin('glance', p, friend, 0)
    }
    age += dt
    if (age >= time) {
      kind = null
      return null
    }
    if (age < 0) return null
    if (kind === 'wave' || kind === 'glance') track(dt, p, around)
    // A direct hit brings the shoulders up immediately. Follow the spot
    // afterwards. Never let a point directly overhead reverse the neck.
    const dx = target.x - p.x, dz = target.z - p.z, distance = hypot(dx, dz)
    const hit = kind === 'hit', snow = hit || kind === 'snow', sky = kind === 'firework'
    const glance = kind === 'glance'
    const fraction = smooth(age, hit ? .13 : 0, snow ? .32 : .4) * (1 - smooth(age, time - .43, time))
    const off = distance < (sky ? 4 : .15) ? 0 : bearing(p, dx, dz)
    const aim = atan2(target.y - eyes(p), max(.1, distance)) + .63 * (p.pitch ?? 0)
    const follow = 1 - Math.exp(-dt * 17)
    yaw += (clamp(off * (glance ? .55 : .78), glance ? .52 : .96) - yaw) * follow
    pitch += (clamp(aim * .72, sky ? .87 : .49) - pitch) * follow
    pose.kind = kind
    pose.yaw = yaw * fraction
    pose.pitch = pitch * fraction
    pose.look = smooth(age, 0, .14) * (1 - smooth(age, time - .4, time))
    pose.flinch = snow ? (hit ? 1 : .42 * max(0, 1 - distance / 3.6)) * smooth(age, 0, .08) * (1 - smooth(age, .1, .39)) : 0
    return pose
  }
  return { notice, step, reset }
}
