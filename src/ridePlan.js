import { hillPlay, hillSlide, hillSwing, benchAngle, courtPlay, courtSlide, stationSlide, stationSwing, swingSeats, slideProfile } from './playgroundPlan.js'
import { swing } from './molodyozhnayaPlan.js'
import { playYard } from './stationGardens.js'

const { PI, sin, cos, abs, atan2, exp, min, max, sign } = Math
export const turn = a => atan2(sin(a), cos(a))
const mix = (a, b, f) => a + (b - a) * f
const unit = f => min(1, max(0, f))
const smooth = f => unit(f) ** 2 * (3 - 2 * unit(f))

// The same names identify the moving batches in streetProps. Each swing
// has its own axle, whereas the riders on a board must share one angle.
const swingSeat = (site, u, pivot, height, grip, v = 0, lift = 0) =>
  ({ kind: 'swing', site, count: 1, u, v, pivot, height, grip, lift, pitch: .22, limit: .83, fastest: 2.16 })
const slide = (site, track, lift = 0) => ({ kind: 'slide', site, track, lift, pitch: .26, count: 1 })
const siteOf = plot => [...plot.xz, plot.angle]
export const rides = {
  [hillSwing(-1)]: swingSeat(hillPlay.swing, -.92, 2.414, .5475, .276, 0, .015),
  [hillSwing(1)]: swingSeat(hillPlay.swing, .92, 2.414, .5475, .276, 0, .015),
  seesaw: { kind: 'seesaw', site: hillPlay.seeSaw, count: 2, lift: .015, back: .275, pitch: .225, limit: .204, fastest: .84 },
  roundabout: { kind: 'roundabout', site: hillPlay.roundabout, count: 4, lift: .015, back: .15, pitch: .265, limit: PI, fastest: 1.6 },
  tower: slide(hillPlay.hut, hillSlide, .015),
  court: slide(courtPlay.slide, courtSlide),
  street: swingSeat(swing, 0, 2.4, .5025, .32, .05),
}
for (const i of [0, 3]) {
  const plot = playYard[i + 1]
  rides[i ? 'southSlide' : 'northSlide'] = slide(siteOf(playYard[i]), stationSlide)
  for (const u of swingSeats) rides[stationSwing(plot, u)] = swingSeat(siteOf(plot), u, 2.116, .5075, .24)
}

export function pointOn(ride, u, v, h = 0, floor = 0, face = 0) {
  const [x, z, angle] = ride.site
  return { x: x + cos(angle) * u - sin(angle) * v, z: z + sin(angle) * u + cos(angle) * v,
    y: floor + ride.lift + h, yaw: turn(face - angle) }
}

// Seconds along the ladder, across the deck, then accelerating down the
// actual profile. Anchor the body at sitting height even while climbing.
export const deckTime = 2.1, chuteTime = 2.98, slideTime = 4.16
export function slideAt(ride, q) {
  const { steps, deck, chute } = ride.track
  const first = steps[0], start = deck[0] - deck[3] / 2 + .075, top = deck[1] + deck[4] / 2
  if (q < deckTime) {
    const t = unit(q / deckTime), step = t * (steps.length + 1), i = Math.floor(step)
    const last = steps[i - 1], next = steps[i]
    const u = mix(last?.[0] ?? first[0] - .24, next?.[0] ?? start, step - i)
    const h = mix(last ? last[1] + last[4] / 2 : 0, next ? next[1] + next[4] / 2 : top, smooth(step - i))
    return { u, h, lift: .548 - .028 * smooth((t - .64) / .36), step, climb: 1, slope: 0 }
  }
  if (q < chuteTime) {
    const t = (q - deckTime) / (chuteTime - deckTime)
    return { u: mix(start, chute[0][0], smooth(t)), h: top, lift: .52 * (1 - smooth(t)),
      step: steps.length + 1 + t * 2, climb: 1 - smooth(t), slope: 0 }
  }
  const t = unit((q - chuteTime) / (slideTime - chuteTime))
  const u = mix(chute[0][0], chute.at(-1)[0], t * (.23 + t * (1.32 - .55 * t)))
  const slope = atan2(slideProfile(chute, u - .13) - slideProfile(chute, u + .13), .26)
  return { u, h: slideProfile(chute, u), lift: 0, step: 0, climb: 0, slope }
}

// Physical seat tops in world space. Positive swing angle means moving
// forward (-v). The handles, boots, camera and friends use this same pose.
export function seatAt({ key, seat, q }, floor = 0) {
  const ride = rides[key]
  if (ride.kind === 'swing') {
    const { u, v, pivot, height } = ride, length = pivot - height
    return pointOn(ride, u, v * cos(q) - length * sin(q), pivot - length * cos(q) - v * sin(q), floor)
  }
  if (ride.kind === 'seesaw') {
    const side = seat ? 1 : -1, u = side * 1.38, h = .1325
    return pointOn(ride, u * cos(q) - h * sin(q), 0, .49 + h * cos(q) + u * sin(q), floor, side * PI / 2)
  }
  if (ride.kind === 'roundabout') {
    const a = benchAngle(seat) + q
    return pointOn(ride, .697 * cos(a), .697 * sin(a), .609, floor, PI / 2 - a)
  }
  const { u, h, lift } = slideAt(ride, q)
  return pointOn(ride, u, 0, h + lift, floor, -PI / 2)
}

export const freshMotion = key => ({ key, q: 0, v: 0 })

// Follow the rider's head along the chains, keeping a level horizon
// even when looking sideways. Other seats need just a little clearance
// for the forearms and knees in first person.
export function rideView({ play, yaw }, reduced) {
  // On a shared seat, leave space for the opposite rider's face above
  // and our own grip below, even at the bottom of the seesaw stroke.
  const ride = rides[play.key]
  const arc = !reduced && ride.kind === 'swing' ? play.q : 0
  const back = (ride.back ?? .08) + .42 * sin(arc)
  return { dx: back * sin(yaw), dz: back * cos(yaw), dy: .23 * (cos(arc) - 1) }
}

// Riders push with their legs at the favourable part of each stroke.
// A friend's shove gives an impulse even from rest. Clamp the energy
// before the top of the arc, so the seat never hits an invisible stop.
export function shove(m, seat = 0) {
  const { kind, fastest, pivot, height, limit } = rides[m.key]
  if (kind === 'slide') return
  const direction = kind === 'seesaw' ? (seat ? 1 : -1) : sign(m.v) || 1
  const kick = kind === 'swing' ? .96 : kind === 'seesaw' ? .54 : .8
  const cap = kind === 'swing'
    ? Math.sqrt(max(0, 2 * 9.81 / (pivot - height) * (cos(m.q) - cos(limit - .01)))) : fastest
  m.v = min(cap, max(-cap, m.v + kick * direction))
}

export function advanceRide(m, seconds, inputs = []) {
  const { kind, limit, fastest, pivot, height } = rides[m.key]
  if (kind === 'slide') {
    m.q = min(slideTime, m.q + seconds)
    return
  }
  let drive = 0, brake = 0, load = 0, count = 0
  for (let i = 0; i < inputs.length; i++) {
    const f = inputs[i]
    if (f == null) continue
    count++
    if (kind === 'seesaw') load += i ? -1 : 1
    if (f === -1) brake++
    else drive += f === -2 ? -1 : f
  }
  const steps = max(1, Math.ceil(seconds / .012)), dt = seconds / steps
  let { q, v } = m
  for (let i = 0; i < steps; i++) {
    if (kind === 'roundabout') {
      v += dt * .88 * drive
      v *= exp(-dt * ((count ? .41 : .91) + brake * 3.2))
    } else if (kind === 'swing') {
      const g = 9.81 / (pivot - height)
      const energy = 1 - cos(q) + v * v / (2 * g)
      const pump = drive * 1.48 * max(0, 1 - energy / (1 - cos(.81)))
      v += dt * (-g * sin(q) + (sign(v) || 1) * pump)
      v *= exp(-dt * ((count ? .165 : .68) + brake * 2.65))
    } else {
      // A lone rider weighs down their end. When the other seat fills,
      // their weight balances it and both can take longer strokes.
      const direction = sign(v) || (inputs[0] === 1 ? -1 : 1)
      const legs = inputs[direction > 0 ? 1 : 0] === 1
      const pump = drive && direction * (legs ? 1 : .38)
      v += dt * (load * 1.52 - 11.2 * q + pump)
      v *= exp(-dt * ((count ? 1.04 : 2.36) + brake * 3.2))
    }
    v = max(-fastest, min(fastest, v))
    q += v * dt
    if (kind === 'roundabout') q = turn(q)
    else if (abs(q) > limit) {
      q = sign(q) * limit
      v *= kind === 'seesaw' ? -.2 : 0
    }
  }
  const rest = load * 1.52 / 11.2
  if (!drive && abs(v) < .004 && (kind === 'roundabout' || abs(q - rest) < .002)) {
    v = 0
    if (kind !== 'roundabout') q = rest
  }
  m.q = q
  m.v = v
}
