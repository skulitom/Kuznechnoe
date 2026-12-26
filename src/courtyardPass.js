import { Vector3 } from 'three'
import { doorway, outside, paved } from './schoolFrontPlan.js'

// Metres along and across the broad strip of asphalt inside the school
// fence. Leave the route from the wicket to the doors and both lamps clear.
const [[[x0, z0], [x1, z1]], , lift] = paved[1]
const { atan2, cos, hypot, max, min, sin } = Math
const length = hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / length, dz = (z1 - z0) / length
export const courtPoint = (along, side = 0) => ({
  x: x0 + along * dx - (.68 + side) * dz,
  z: z0 + along * dz + (.68 + side) * dx,
})
export const courtyard = courtPoint(12.8)
export const ballRadius = winter => winter ? .072 : .1
const ease = t => (t = min(1, max(0, t))) * t * (3 - 2 * t)

const [doorX, doorZ] = outside(doorway, 0), [east, south] = outside(doorway, 1)
const outX = east - doorX, outZ = south - doorZ
const forecourt = (x, z) => (x - doorX) * outX + (z - doorZ) * outZ
const across = (x, z) => (x - doorX) * outZ - (z - doorZ) * outX
// Leave time for the longest throw, including a late deflection back.
const lastPass = 10.5

const interruptions = {
  blast: { span: 2.44, dip: 1 },
  impact: { span: 1.48, dip: .61 },
  paper: { span: 1.22, dip: .31 },
  bell: { span: 1.3, dip: 0 },
  whistle: { span: 1.69, dip: 0 },
  wave: { span: 1.94, dip: 0 },
}

// The longer run starts a little earlier. Swing round the lamp on the
// asphalt before lining up with the two leaves between the portico posts.
function home(k, index, remaining, ground) {
  const time = (index ? 8.25 : 7.5) - remaining
  if (time <= 0) return
  const lane = index ? .36 : -.36
  k.start ??= { from: forecourt(k.x, k.z), side: across(k.x, k.z), yaw: k.yaw }
  const { from, side, yaw } = k.start
  const t = min(1, time / (index ? 8.12 : 6.16))
  // Integrate a short acceleration, a steady jog and an easier approach
  // to the doorstep. Tie the stride to metres covered, not the frame rate.
  const progress = (t < .12 ? t * t / .24 : t < .82 ? t - .06 : .85 - (1 - t) ** 2 / .36) / .85
  const travel = (from - .57) * progress, ahead = from - travel
  const u = min(1, progress / .75), sweep = side + (lane - side) * ease(u)
  const slope = (lane - side) * 6 * u * (1 - u) / (.75 * (from - .57))
  const vx = -outX + slope * outZ, vz = -outZ - slope * outX
  const angle = atan2(-outX, -outZ) - yaw
  k.turn = ease(time / .61)
  k.yaw = yaw + (atan2(sin(angle), cos(angle)) - atan2(slope, 1)) * k.turn
  k.x = doorX + outX * ahead + outZ * sweep
  k.z = doorZ + outZ * ahead - outX * sweep
  k.y = ground(k.x, k.z)
  k.run = ease(t / .12) * ease((1 - t) / .18)
  k.stride = travel / (k.scale * 1.14)
  k.bob = -.024 * cos(4 * Math.PI * k.stride) * k.run
  k.present = t === 1 ? 0 : ease((ahead - .57) / .69)
  k.ahead.set(k.x + 3 * vx, k.y + .85, k.z + 3 * vz)
}

export function playtime(s, day) {
  if (s.mode !== 'walk' || s.weather === 'rain' || s.weather === 'thunderstorm') return false
  return s.timeOfDay === 'evening' || s.timeOfDay === 'daytime' && (s.season === 1 || day === 0 || day === 6)
}

function child(i) {
  const along = i ? 15.8 : 9.8
  return {
    ...courtPoint(along), along, scale: i ? 1.035 : .94,
    side: 0, from: 0, to: 0, shuffle: 1,
    reach: 0, ready: 0, wave: 0, look: null,
    reply: 0, duck: 0, twist: 0, quiet: 0, alarm: 0,
    turn: 0, run: 0, stride: 0, bob: 0, present: 1, ahead: new Vector3(),
  }
}

// The same pair of points serves as catches, release positions and the
// targets for the palms. Both arms cushion a catch before the next pass.
export const handHeight = reach => .91 + .072 * reach
export const handAhead = reach => .254 + .15 * reach
export const tuck = kid => -.066 * kid.reply
function palms(at, kid, reach) {
  const ahead = handAhead(reach) * kid.scale, left = tuck(kid) * kid.scale
  return at.set(kid.x + sin(kid.yaw) * ahead + cos(kid.yaw) * left, kid.y + (handHeight(reach) + kid.bob) * kid.scale,
    kid.z + cos(kid.yaw) * ahead - sin(kid.yaw) * left)
}

const g = 9.81
// Use two parabolas with the same horizontal velocity for a bounce pass.
// Uphill they loft the ball directly, as they do with a snowball in winter.
function pass(a, b, seconds, bounce, ground, radius, returning) {
  const hit = bounce ? seconds * .55 : 0
  const point = bounce && a.clone().lerp(b, hit / seconds)
  if (point) point.y = ground(point.x, point.z) + radius
  return { a, b, seconds, hit, point, age: 0, returning }
}
function arc(at, a, b, dt, span) {
  at.lerpVectors(a, b, dt / span)
  at.y += .5 * g * dt * (span - dt)
}

export function courtyardPass(floor, winter) {
  // The two shallow steps of schoolFront.js. Ease the rise at the nosing
  // so a carried ball does not jump by the full height of a step.
  const base = floor(doorX, doorZ)
  const ground = (x, z) => {
    const yard = floor(x, z) + lift, w = forecourt(x, z)
    if (w > 2.25 || w < 0 || Math.abs(across(x, z)) > 1.5) return yard
    return yard + (base + .15 - yard) * ease((2.25 - w) / .3) + .15 * ease((1.9 - w) / .3)
  }
  const kids = [child(0), child(1)], ball = new Vector3(), radius = ballRadius(winter)
  let owner = 0, flight, age = .36, count = 0, clock = 0, turn = 0, blocker
  const hold = () => 1.06 + .17 * sin(count * 2.1) + (winter ? .18 : 0)

  // Keep a one-frame event even if the next picture is several frames
  // away. Once a ball has left the palms, finish the catch before turning.
  function listen({ notice, remaining = Infinity }) {
    if (!notice || remaining <= lastPass) return
    for (let i = 0; i < kids.length; i++) {
      const k = kids[i], event = notice(k)
      if (!event || clock < k.alarm || clock < k.quiet && event.kind !== 'blast') continue
      const { kind, x, z, radius = 1 } = event, cue = interruptions[kind]
      if (!cue) continue
      const close = ease(1 - hypot(x - k.x, z - k.z) / radius)
      const high = event.y ?? ground(x, z) + (kind === 'whistle' || kind === 'wave' ? 1.47 : 0)
      const delay = cue.dip ? .035 + i * .046 : .12 + i * .21
      const angle = atan2(x - k.x, z - k.z) - (k.yaw - k.twist)
      k.attention = {
        kind, at: new Vector3(x, high, z), age: -delay, span: cue.span, dip: cue.dip * (.57 + .43 * close),
        angle: max(-.81, min(.81, .74 * atan2(sin(angle), cos(angle)))),
        from: { twist: k.twist, reply: k.reply, duck: k.duck },
      }
      k.quiet = clock + cue.span + 2.6 + i * .47
      if (kind === 'blast') k.alarm = clock + 3.6
    }
  }

  function react(k, dt, remaining) {
    const cue = k.attention
    if (!cue) return
    cue.age += dt
    const { age, from } = cue, left = min(cue.span - age, remaining - 8.4)
    // A blast can cut a greeting short. Lower the same raised hand and
    // turn from the current pose rather than snapping back to the ball.
    const turn = ease(age / .39)
    k.twist = (from.twist + (cue.angle - from.twist) * turn) * ease(left / .4)
    k.yaw += k.twist
    k.reply = cue.kind === 'wave' ? ease((age - .08) / .34) * ease((left - .16) / .43) :
      from.reply * (1 - ease(age / .26)) * ease(left / .26)
    k.duck = (from.duck + (cue.dip - from.duck) * ease(age / .15)) * ease((.87 - age) / .55) * ease(left / .26)
    k.bob = -.204 * k.duck
    if (left <= 0) k.attention = null
  }

  function place() {
    for (const k of kids) {
      k.x = x0 + dx * k.along - dz * (.68 + k.side)
      k.z = z0 + dz * k.along + dx * (.68 + k.side)
      k.y = ground(k.x, k.z)
    }
    for (let i = 0; i < 2; i++) {
      const a = kids[i], b = kids[1 - i]
      a.yaw = atan2(b.x - a.x, b.z - a.z)
    }
  }
  function pose() {
    const holder = kids[owner], other = kids[1 - owner]
    if (flight) {
      const t = flight.age / flight.seconds
      if (flight.returning) {
        // They could be anywhere in a follow-through or a catch when a
        // pass is interrupted. Ease out of those exact positions.
        const { sender, receiver } = flight.returning
        holder.reach = sender.reach + (1 - sender.reach) * ease(t)
        holder.ready = sender.ready + (1 - sender.ready) * ease(t * 1.4)
        other.reach = receiver.reach * (1 - ease(t * 1.7))
        other.ready = receiver.ready * (1 - ease(t * 1.4))
      } else {
        holder.reach = 1 - ease(t * 2.4)
        holder.ready = 1 - ease(t * 4)
        other.reach = ease((t - .48) / .52)
        other.ready = ease((t - .28) / .6)
      }
    } else {
      holder.reach = 1 - ease(age / .26) + ease(1 - (hold() - age) / .24)
      holder.ready = 1
      other.reach = other.ready = 0
      palms(ball, holder, holder.reach)
    }
    for (const k of kids) {
      const focus = k.attention?.age > 0 && k.attention.at
      k.look = k.turn ? k.ahead : focus || (blocker && !flight ? blocker : ball)
      k.wave = max(k.reply, other === k ? ease(turn) : 0)
    }
  }

  function nearby(p) {
    if (!p || p.roof || p.busy === 'away' || p.onShoulders) return false
    const u = p.x - courtyard.x, v = p.z - courtyard.z
    return Math.abs(u * dx + v * dz) < 3.65 && Math.abs(v * dx - u * dz) < 1.08
  }
  function contact(p) {
    if (!nearby(p) || hypot(p.x - ball.x, p.z - ball.z) > .42) return false
    const feet = p.y ?? ground(p.x, p.z) + (p.jump || 0)
    return ball.y >= feet - radius && ball.y < feet + (p.seat || p.seatYaw != null ? 1.12 : 1.75 - .55 * (p.crouch || 0)) + radius
  }

  function catchBall() {
    if (!flight.returning) {
      owner = 1 - owner
      count++
    }
    flight = null
    age = 0
    // The receiver takes a small side step while the ball is held.
    const other = kids[1 - owner]
    other.from = other.side
    other.to = .29 * sin(1.68 * count + .8)
    other.shuffle = 0
  }

  function tick(dt, s, others, ambience, remaining) {
    clock += dt
    const leaving = remaining <= lastPass
    blocker = leaving ? null : nearby(s) ? s : others?.find(nearby)
    const paused = kids[0].attention || kids[1].attention
    turn = blocker && !paused && !flight ? min(1, turn + dt * 2.5) : max(0, turn - dt * 2.5)
    if (!flight) {
      const other = kids[1 - owner]
      other.shuffle = min(1, other.shuffle + dt / .72)
      other.side = other.from + (other.to - other.from) * ease(other.shuffle)
      place()
      if (paused) for (const k of kids) react(k, dt, remaining)
      if (leaving) for (let i = 0; i < 2; i++) home(kids[i], i, remaining, ground)
      if (blocker || leaving || paused) age += max(-dt, min(dt, .36 - age))
      else age += dt
      if (age >= hold()) {
        const a = palms(new Vector3(), kids[owner], 1), b = palms(new Vector3(), other, 1)
        flight = pass(a, b, .98 + .085 * sin(1.83 * count), !winter && owner === 0 && count % 6 !== 4, ground, radius)
        ball.copy(a)
        if (winter) ambience?.snowEffect?.('throw', ball)
      }
    } else {
      const f = flight, before = f.age
      f.age = min(f.seconds, before + dt)
      if (!f.hit) arc(ball, f.a, f.b, f.age, f.seconds)
      else if (f.age < f.hit) arc(ball, f.a, f.point, f.age, f.hit)
      else {
        if (before < f.hit) ambience?.forage?.('bounce', f.point, .67)
        arc(ball, f.point, f.b, f.age - f.hit, f.seconds - f.hit)
      }
      // A walker arriving after release can deflect the ball back into
      // the thrower's hands. They wait for the lane to clear afterwards.
      if (!f.returning && (contact(s) || others?.some(contact))) {
        const seconds = .31 + .085 * f.a.distanceTo(ball)
        const arms = ({ reach, ready }) => ({ reach, ready })
        flight = pass(ball.clone(), f.a, seconds, false, ground, radius, {
          sender: arms(kids[owner]), receiver: arms(kids[1 - owner]),
        })
        if (winter) ambience?.snowEffect?.('coat', ball)
        else ambience?.forage?.('bounce', ball, .36)
      } else if (f.age >= f.seconds) catchBall()
    }
  }
  place()
  pose()
  return {
    kids, ball, ground, radius, winter, listen,
    get clock() { return clock },
    get flight() { return flight },
    get passes() { return count },
    get owner() { return owner },
    step(dt, s, context) {
      const { others, ambience, remaining = Infinity } = context
      listen(context)
      // Resolve short contacts on a slow device too. A suspended tab
      // does not replay several minutes of throws on its first frame.
      for (let left = min(dt, .25); left > 0; left -= 1 / 90)
        tick(min(left, 1 / 90), s, others, ambience, remaining + max(0, left - 1 / 90))
      pose()
    },
  }
}
