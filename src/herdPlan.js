// The cows outside the town. A herder takes them round the grove in the big meadow south-west
// of the quarry, partly along the old track, and lets them graze on the way. They never come near
// the houses. The clock on the wall says where they are, so friends see the same herd. That
// cows were moved about out here is remembered. The way they go is made up.
import { hash } from './fallenSticks.js'

const { cos, floor, hypot, max, min, sin, PI } = Math
const smooth = t => t * t * (3 - 2 * t)
const clamp01 = t => max(0, min(1, t))

export const herdSize = 9
export const drivePace = .8
// Corners of the round in metres, and how many minutes they graze where it says so.
export const round = [
  [-590, 420, 7], [-668, 478], [-704, 580], [-708, 680], [-692, 766], [-648, 836, 7], [-566, 822], [-500, 808], [-400, 868], [-332, 912],
  [-346, 955], [-392, 972, 7], [-384, 912], [-334, 838], [-330, 770], [-354, 705], [-386, 650], [-430, 598], [-472, 536], [-512, 462],
]

// The round as a smooth line with a point every metre or so.
const line = [], stops = []
{
  const n = round.length
  let long = 0
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map(k => round[(i + k + n) % n])
    if (b[2]) stops.push({ at: long, rest: b[2] * 60 })
    const steps = Math.ceil(hypot(c[0] - b[0], c[1] - b[1]) / 1.5)
    for (let k = 0; k < steps; k++) {
      const t = k / steps, at = m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3), p = [at(0), at(1), long], last = line.at(-1)
      if (last) p[2] = long = last[2] + hypot(p[0] - last[0], p[1] - last[1])
      line.push(p)
    }
  }
  // The stops were noted one step early.
  for (const stop of stops) stop.at = line.find(p => p[2] >= stop.at)[2]
}
const [first] = line, end = line.at(-1)
export const roundLength = end[2] + hypot(first[0] - end[0], first[1] - end[1])
export const roundTime = roundLength / drivePace + stops.reduce((sum, s) => sum + s.rest, 0)

// A place so far along the round, and the way it goes there.
export function along(far) {
  far = (far % roundLength + roundLength) % roundLength
  let low = 0, high = line.length - 1
  while (low < high) {
    const mid = (low + high + 1) >> 1
    if (line[mid][2] <= far) low = mid
    else high = mid - 1
  }
  const a = line[low], b = line[(low + 1) % line.length], to = low + 1 < line.length ? b[2] : roundLength, t = (far - a[2]) / (to - a[2] || 1), d = hypot(b[0] - a[0], b[1] - a[1]) || 1
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx: (b[0] - a[0]) / d, dz: (b[1] - a[1]) / d }
}

// How far the first cow has come, and how much they have spread out to graze, from 0 to 1.
export function herdAt(clock) {
  let t = (clock % roundTime + roundTime) % roundTime, from = 0
  for (const { at, rest } of stops) {
    const walk = (at - from) / drivePace
    if (t < walk) return { far: from + t * drivePace, spread: 0 }
    t -= walk
    if (t < rest) return { far: at, spread: smooth(clamp01(t / 50)) * smooth(clamp01((rest - t) / 50)) }
    t -= rest
    from = at
  }
  return { far: from + t * drivePace, spread: 0 }
}
// Where one of the cows should be. The herder comes last and has the number `herdSize`.
export function herdSpot(i, clock) {
  const { far, spread } = herdAt(clock), herder = i === herdSize, row = herder ? herdSize / 2 + 1.1 : floor(i / 2) + .55 * hash(i, 1, 441)
  const p = along(far - row * 5.2 * (1 - .45 * spread)), side = herder ? 1.6 * sin(clock / 23) : (i % 2 ? 1 : -1) * (1.5 + 1.3 * hash(i, 2, 441)) + .7 * sin(clock / 17 + 2 * i)
  let x = p.x - p.dz * side, z = p.z + p.dx * side
  if (spread) {
    // From one tuft to the next. The herder stands by.
    const each = herder ? 150 : 26 + 16 * hash(i, 3, 441), k = floor(clock / each + hash(i, 4, 441)), a = 2 * PI * hash(i, k, 442), r = herder ? 15 : 3 + 14 * hash(i, k, 443), mid = along(far - 9)
    x += (mid.x + r * cos(a) - x) * spread
    z += (mid.z + r * sin(a) - z) * spread
  }
  return { x, z, spread, dx: p.dx, dz: p.dz }
}
export const herdMiddle = clock => along(herdAt(clock).far - 10)
