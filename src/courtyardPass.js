import { Vector3 } from 'three'
import { paved } from './schoolFrontPlan.js'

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
  }
}

// The same pair of points serves as catches, release positions and the
// targets for the palms. Both arms cushion a catch before the next pass.
export const handHeight = reach => .91 + .072 * reach
export const handAhead = reach => .254 + .15 * reach
function palms(at, kid, reach) {
  const ahead = handAhead(reach) * kid.scale
  return at.set(kid.x + sin(kid.yaw) * ahead, kid.y + handHeight(reach) * kid.scale,
    kid.z + cos(kid.yaw) * ahead)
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
  const ground = (x, z) => floor(x, z) + lift
  const kids = [child(0), child(1)], ball = new Vector3(), radius = ballRadius(winter)
  let owner = 0, flight, age = .36, count = 0, clock = 0, turn = 0, blocker
  const hold = () => 1.06 + .17 * sin(count * 2.1) + (winter ? .18 : 0)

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
      k.look = blocker && !flight ? blocker : ball
      k.wave = other === k ? ease(turn) : 0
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

  function tick(dt, s, others, ambience) {
    clock += dt
    blocker = nearby(s) ? s : others?.find(nearby)
    turn = blocker && !flight ? min(1, turn + dt * 2.5) : max(0, turn - dt * 2.5)
    if (!flight) {
      const other = kids[1 - owner]
      other.shuffle = min(1, other.shuffle + dt / .72)
      other.side = other.from + (other.to - other.from) * ease(other.shuffle)
      place()
      if (blocker) age += max(-dt, min(dt, .36 - age))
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
    kids, ball, ground, radius, winter,
    get clock() { return clock },
    get flight() { return flight },
    get passes() { return count },
    get owner() { return owner },
    step(dt, s, { others, ambience }) {
      // Resolve short contacts on a slow device too. A suspended tab
      // does not replay several minutes of throws on its first frame.
      for (let left = min(dt, .25); left > 0; left -= 1 / 90) tick(min(left, 1 / 90), s, others, ambience)
      pose()
    },
  }
}
