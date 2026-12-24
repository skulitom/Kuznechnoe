// Fishing through the ice. The holes are there already: people from the town
// drill them on the way to the deep water, and leave something to sit on. They
// are the same for everybody, so friends need not be told where they are.
import { fish, lasts, lineOut } from './fishPlan.js'

const { hypot, sin, cos, max, min, PI } = Math
const ease = (v, a, b) => {
  const f = max(0, min(1, (v - a) / (b - a)))
  return f * f * (3 - 2 * f)
}

// Each hole is [x, z]. A third part is what stands beside it to sit on, and
// which way somebody on it looks.
export const icePlaces = [
  // Off the end of the beach on Okunovka, well away from the bathing hole.
  { level: 43.49, twig: [-826.6, -1505.6], holes: [
    [-820.6, -1509.2, 'box', PI - .3], [-824.2, -1505.9], [-821.4, -1503.2, 'log', PI + .25], [-825.6, -1501.3], [-829.2, -1503.4],
  ] },
  // The pond in Zelyonaya street, on the side of the gardens.
  { level: 16.58, twig: [561.4, -133.2], holes: [
    [560.5, -128.4, 'log', .35], [563.9, -130.6], [558.8, -132.6, 'box', -.2], [565.6, -135],
  ] },
  // The big lake, below the road to the church.
  { level: 12.12, twig: [1180.2, 519.9], holes: [
    [1180, 516.8, 'box', 1.35], [1175.8, 512.2], [1183.6, 523.2, 'log', 1.8], [1188, 518.6],
  ] },
]
// How far the seat is from the hole in front of it, and how high it is.
export const seatBack = 1.06, seatHigh = { box: .4, log: .37 }, holeWide = .1
export const iceHoles = icePlaces.flatMap(({ level, holes }) => holes.map(([x, z, seat, yaw]) => ({ x, z, level, seat, yaw })))
export const iceSeats = iceHoles.filter(h => h.seat).map(({ x, z, level, seat, yaw }) =>
  ({ x: x + seatBack * sin(yaw), z: z + seatBack * cos(yaw), level, kind: seat, yaw, high: seatHigh[seat] }))

export const holeAt = (x, z, near = .16) => iceHoles.find(h => hypot(h.x - x, h.z - z) < near)
// A few steps round the holes, where a cat may come out on the ice. It walks
// round the water.
export const byHoles = (x, z) => iceHoles.some(h => hypot(h.x - x, h.z - z) < 9) && !holeAt(x, z, .45)

// Clear ice, where somebody can lie down in the snow.
export const bareIce = (x, z) => !holeAt(x, z, .8) && !iceSeats.some(s => hypot(s.x - x, s.z - z) < .6)

// The nearest one that a short rod reaches, unless it is behind the back.
export const iceReach = 1.75, iceLeash = 2.7
export function nearHole({ x, z, yaw }, free = () => true) {
  let best, least = iceReach
  for (const h of iceHoles) {
    const dx = h.x - x, dz = h.z - z, far = hypot(dx, dz)
    if (far < least && (far < .5 || -dx * sin(yaw) - dz * cos(yaw) > .2 * far) && free(h)) [best, least] = [h, far]
  }
  return best
}
// Somebody else has a line in it, or a fish beside it.
export const taken = (hole, friends) => friends.some(p => p.line && (lineOut(p.line) || p.line === 'caught') && hypot(p.floatX - hole.x, p.floatZ - hole.z) < .3)

// The line goes down instead of out, so the times differ a little. `down` is
// how many metres of it have to come up again with a fish.
export const iceLasts = { ...lasts, flying: 1.5, lifting: 1.3, back: 1 }
export const lineDown = random => 3.4 + 2.2 * random(), deepest = 8

// Now and then the angler lifts the bait a little and lets it sink, twice.
// How far the end of the rod goes up, from 0 to 1.
export function jigging(age) {
  const t = age % 8.5 - 3.4
  return t > 0 && t < 1.7 ? sin(PI * (t % .85) / .85) ** 2 : 0
}

const knock = (age, at) => ease(age, at, at + .09) - ease(age, at + .12, at + .27)
// The nod is a strip of spring at the end of the rod. This is how far it bends
// down, in radians. Each fish does it differently.
export function nodOf(stage, age = 0, id) {
  const rest = .3
  if (stage === 'nibble') return rest + .34 * knock(age, .02) + .26 * knock(age, .3)
  if (stage === 'flying') return .16
  if (stage === 'playing') return 1.45
  if (stage === 'lifting') return 1.2
  if (stage === 'back') return .6
  if (stage !== 'bite') return rest
  const { sign, bite } = fish[id] ?? fish.okun, holds = 1 - ease(age, bite - .25, bite)
  // A pike draws it down slowly and leans on it. A perch knocks twice and pulls.
  if (sign === 'away') return rest + holds * (1.05 * ease(age, 0, .6) + .12 * sin(age * 5.2) * ease(age, .6, 1))
  if (sign === 'under') return rest + holds * (.5 * knock(age, 0) + .65 * knock(age, .3) + ease(age, .62, .8))
  // A roach makes it tremble, and a bream takes the weight off it first.
  if (sign === 'twitch') return rest + holds * (.5 * ease(age, 0, .12) + .3 * sin(age * 19) * ease(age, 0, .12))
  return rest + holds * (-.75 * ease(age, 0, .6) * (1 - ease(age, 1.2, 1.5)) + .95 * ease(age, 1.2, 1.7))
}

// The short rod: how far it leans over from upright, and how quickly.
export function iceRodPose({ stage, age = 0, out = false }) {
  const lift = stage === 'waiting' ? .13 * jigging(age) : 0
  if (stage === 'playing') return { tilt: .95, long: 1, pace: 7 }
  if (stage === 'lifting') return { tilt: .62, long: 1, pace: 6 }
  if (stage === 'caught') return { tilt: .8, long: 1, pace: 4 }
  if (stage === 'back') return { tilt: .92, long: 1, pace: 5 }
  if (stage === 'ready') return { tilt: out ? 1.12 : .5, long: out ? 1 : 0, pace: 5 }
  return { tilt: 1.3 - lift, long: 1, pace: lift ? 14 : 6 }
}

// The fish is laid across the snow behind the hole, where whoever caught it can
// see it. `turn` is which way its nose points.
export function layOn(hole, me) {
  const dx = hole.x - me.x, dz = hole.z - me.z, far = hypot(dx, dz)
  const [x, z] = far > .05 ? [dx / far, dz / far] : [0, -1]
  return { x: hole.x + .2 * z + .55 * x, z: hole.z - .2 * x + .55 * z, turn: Math.atan2(x, z) + 1.3 }
}
// It beats its tail on the snow a few times, less and less.
export const flapping = age => max(0, 1 - age / 7) * max(0, sin(age * 2.3 - .2)) ** 3
export const quiet = 7, flaps = [[.5, 1], [3.2, .55]]
