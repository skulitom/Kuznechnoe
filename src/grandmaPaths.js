import { beds, flatDepth, flatStep, openings, roomAt, walls } from './flatPlan.js'
import { blocks, flatAt } from './fortPlan.js'
import { halfWidth, rise, stairBay, stairPoint } from './stairPlan.js'

const level = stairBay.sill + flatStep * rise
const point = (x, d) => stairPoint(halfWidth + x, -flatDepth - d)

// Across and along the flat, then the spot to face when stopping.
// The entry leaf can swing either way. Stay on the far side of the coat rack.
const plan = {
  bedroom: [4.87, -1.38, ...beds[0].head],
  study: [4.6, -1.17],
  landing: [4.55, .22],
  cactus: [4.36, 2.51, 6.35, 2.4],
  quilt: [5.05, 2.64, 5.05, 1.64],
  passage: [2.62, .22],
  hall: [1.61, .4, 1.47, -.4],

  // Turn round the front corner of the cooker, between the two stools.
  cupboard: [2.62, -2.8, 2.47, -3.46],
  threshold: [2.47, -3.46],
  corner: [2.23, -3.87],
  bend: [2.045, -4.04],
  kitchen: [1.496, -4.162, 1.496, -3.63],
  kettle: [1.09, -4.04, .4, -3.95],
  table: [1.83, -4.52, 2.56, -4.725],

  rug: [1.35, 1.99],
  lounge: [1.12, 2.98, -.28, 3.81],
  desk: [1.62, 3.94, 2.84, 4.03],
  shelves: [.45, 4.23, -.38, 4.23],
  sofa: [1.67, 5.27, -.14, 6.14],
  window: [1.95, 7.1, 1.73, 8.12],
  cat: [4.51, 5.39, 5.37, 5.38],
}

export const grandmaStops = Object.fromEntries(Object.entries(plan).map(([name, [u, d, look = u, at = d + 1]]) => {
  const [x, z] = point(u, d), [tx, tz] = point(look, at)
  return [name, { name, x, y: level, z, yaw: Math.atan2(tx - x, tz - z), room: roomAt(u, d) }]
}))

const neighbours = new Map(Object.keys(plan).map(name => [name, []]))
function aisle(first, ...next) {
  for (const last of next) {
    neighbours.get(first).push(last)
    neighbours.get(last).push(first)
    first = last
  }
}
aisle('bedroom', 'study', 'landing', 'passage', 'hall', 'rug', 'lounge', 'desk', 'sofa', 'window')
aisle('landing', 'cactus', 'quilt')
aisle('passage', 'cupboard', 'threshold', 'corner', 'bend', 'kitchen', 'kettle')
aisle('kitchen', 'table')
aisle('lounge', 'shelves', 'sofa')
aisle('sofa', 'cat')

export function grandmaBlocked(x, z, cushions) {
  if (!cushions) return false
  const p = flatAt(x, z)
  return !!p && blocks(cushions, p.x, p.d, .25)
}

// A fort may occupy either side of the rug or close a doorway altogether.
function clear(a, b, cushions) {
  const [x, d] = plan[a], [u, v] = plan[b]
  const steps = Math.ceil(Math.hypot(u - x, v - d) / .1)
  for (let i = 0; i <= steps; i++) {
    if (blocks(cushions, x + (u - x) * i / steps, d + (v - d) * i / steps, .25)) return false
  }
  return true
}

export function grandmaPath(from, to, cushions) {
  if (from === to || !neighbours.has(from) || !neighbours.has(to)) return []
  const fort = cushions?.some(p => p.at === 'up' || p.at === 'roof')
  const queue = [from], via = new Map([[from, null]])
  for (const a of queue) {
    for (const b of neighbours.get(a)) {
      if (via.has(b) || fort && !clear(a, b, cushions)) continue
      via.set(b, a)
      if (b === to) {
        const route = []
        for (let at = b; at !== from; at = via.get(at)) route.push(grandmaStops[at])
        return route.reverse()
      }
      queue.push(b)
    }
  }
  return []
}

// Both the frame and the folded leaf can cut across a glance through a doorway.
const dividers = [...walls]
for (const { a, b, leaf } of openings) {
  if (!leaf) continue
  const { at, vertical, hinge, swing } = leaf, end = at + (b - a) * swing
  dividers.push({ vertical: !vertical, at: hinge, a: Math.min(at, end), b: Math.max(at, end) })
}

export function grandmaSees(from, to) {
  const p = flatAt(from.x, from.z), q = flatAt(to.x, to.z)
  if (!p || !q || !roomAt(p.x, p.d) || !roomAt(q.x, q.d)) return false
  return !dividers.some(({ vertical, at, a, b }) => {
    const start = (vertical ? p.x : p.d) - at, end = (vertical ? q.x : q.d) - at
    if (start * end > 0) return false
    const u = vertical ? p.d : p.x, v = vertical ? q.d : q.x
    if (start === end) return Math.min(u, v) <= b && Math.max(u, v) >= a
    const cross = u + (v - u) * start / (start - end)
    return cross >= a - .045 && cross <= b + .045
  })
}

// Recover the end she came from when a friend takes over midway along an aisle.
// Allow five millimetres for rounding. At rest both ends are the same.
function origin({ x, z, stop }) {
  if (!Number.isFinite(x) || !Number.isFinite(z) || !neighbours.has(stop)) return
  const p = grandmaStops[stop]
  if (Math.hypot(x - p.x, z - p.z) <= .005) return stop
  let closest, best = .005
  for (const name of neighbours.get(stop)) {
    const q = grandmaStops[name], u = q.x - p.x, v = q.z - p.z
    const t = Math.max(0, Math.min(1, ((x - p.x) * u + (z - p.z) * v) / (u * u + v * v)))
    const distance = Math.hypot(x - p.x - u * t, z - p.z - v * t)
    if (distance <= best) {
      best = distance
      closest = name
    }
  }
  return closest
}
export function isGrandmaPosition(pose) {
  return origin(pose) !== undefined
}
export function grandmaPrevious(pose) {
  const name = origin(pose)
  return name === pose.stop ? undefined : name
}
