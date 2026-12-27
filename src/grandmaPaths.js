import { beds, flatDepth, flatStep, openings, roomAt, walls } from './flatPlan.js'
import { blocks, flatAt } from './fortPlan.js'
import { halfWidth, rise, stairBay, stairPoint } from './stairPlan.js'

const level = stairBay.sill + flatStep * rise
const point = (x, d) => stairPoint(halfWidth + x, -flatDepth - d)

// Across and along the flat, then the spot to face when stopping.
// The entry leaf can swing either way. Stay on the far side of the coat rack.
const plan = {
  bedroom: [4.87, -1.38, ...beds[0].head],
  television: [5.255, -1.515, 5.9, -.94],
  lamp: [5.265, -2.93, 4.58, -3.85],
  study: [4.6, -1.17],
  landing: [4.55, .22],
  linen: [5.555, .16, 6.1, -.2],
  cactus: [4.36, 2.51, 6.35, 2.4],
  chest: [3.63, 2.48, 3.7, 3.6],
  passage: [2.62, .22],
  hall: [1.61, .4, 1.47, -.4],

  // Turn round the front corner of the cooker, between the two stools.
  cupboard: [2.62, -2.8, 2.47, -3.46],
  basin: [1.53, -2.69, .55, -2.67],
  threshold: [2.47, -3.46],
  corner: [2.23, -3.87],
  bend: [2.045, -4.04],
  kitchen: [1.496, -4.162, 1.496, -3.63],
  kettle: [1.09, -4.04, .4, -3.95],
  table: [1.83, -4.52, 2.56, -4.725],

  rug: [1.35, 1.99],
  chair: [.32, 2.103, -.28, 2.8],
  lounge: [1.12, 2.98, -.28, 3.81],
  desk: [1.62, 3.94, 2.84, 4.03],
  shelves: [.45, 4.23, -.38, 4.23],
  sofa: [1.67, 5.27, -.14, 6.14],
  window: [1.95, 7.1, 1.73, 8.12],
  cat: [4.51, 5.39, 5.37, 5.38],
  cushion: [4.85, 4.413, 5.37, 5.38],
  quilt: [4.8, 5.98, 3.8, 5.98],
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
aisle('bedroom', 'television', 'lamp')
aisle('study', 'television')
aisle('landing', 'linen')
aisle('landing', 'cactus', 'chest')
aisle('passage', 'cupboard', 'threshold', 'corner', 'bend', 'kitchen', 'kettle')
aisle('cupboard', 'basin')
aisle('kitchen', 'table')
aisle('lounge', 'shelves', 'sofa')
aisle('sofa', 'cat', 'quilt')
aisle('rug', 'chair')
aisle('cat', 'cushion')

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

export function grandmaPath(from, to, cushions, open) {
  if (from === to || !neighbours.has(from) || !neighbours.has(to)) return []
  return findPath(from, name => name === to, cushions, open)
}

function findPath(from, arrive, cushions, open) {
  const fort = cushions?.some(p => p.at === 'up' || p.at === 'roof')
  const queue = [from], via = new Map([[from, null]])
  for (const a of queue) {
    for (const b of neighbours.get(a)) {
      if (via.has(b) || fort && !clear(a, b, cushions) || open && !open(grandmaStops[a], grandmaStops[b])) continue
      via.set(b, a)
      if (arrive(b)) {
        const route = []
        for (let at = b; at !== from; at = via.get(at)) route.push(grandmaStops[at])
        return route.reverse()
      }
      queue.push(b)
    }
  }
  return []
}

// Keep the through routes free, especially the long single-file passage to the
// kitchen. The extra branches all end beside furniture, clear of the doors.
const quiet = new Set(['television', 'lamp', 'linen', 'basin', 'chest', 'chair', 'shelves', 'window', 'cushion', 'kettle', 'table'])
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

// Check the whole aisle. Let her step away if a walker is already beside
// her, allowing two centimetres for a slightly oblique sideways step.
function clearOf(a, b, p, radius) {
  const dx = b.x - a.x, dz = b.z - a.z
  const dot = (p.x - a.x) * dx + (p.z - a.z) * dz
  if (dot <= 0) return true
  const t = Math.min(1, dot / (dx * dx + dz * dz)), x = a.x + t * dx, z = a.z + t * dz
  return Math.hypot(x - p.x, z - p.z) >= Math.min(radius, distance(a, p) - .02) || !grandmaSees({ x, z }, p)
}

export function grandmaTraffic() {
  const tracks = new Map(), space = []
  function update(visitors, dt) {
    space.length = 0
    for (const key of tracks.keys()) if (!visitors.some(p => (p.slot ?? -1) === key)) tracks.delete(key)
    for (const p of visitors) {
      const key = p.slot ?? -1
      let q = tracks.get(key)
      if (!q) {
        q = { x: p.x, z: p.z, hold: 0 }
        tracks.set(key, q)
      }
      const d = distance(q, p), seated = p.seat || p.seatYaw != null
      // Project a short part of a real stride, never a jump to another room.
      // Hold it across the small gaps between a friend's position updates.
      if (seated || d > .9) q.hold = 0
      else if (d > .002 && dt > 0) {
        const scale = Math.min(.65 / dt, 1.65 / d)
        q.dx = (p.x - q.x) * scale
        q.dz = (p.z - q.z) * scale
        q.hold = .15
      } else q.hold -= dt
      q.x = p.x
      q.z = p.z
      q.radius = seated ? .55 : .97
      space.push(q)
      if (q.hold > 0) for (const t of [.5, 1]) {
        const ahead = { x: p.x + t * q.dx, z: p.z + t * q.dz, radius: .7 }
        if (!grandmaSees(p, ahead)) break
        space.push(ahead)
      }
    }
  }
  const open = (a, b) => space.every(p => clearOf(a, b, p, p.radius))
  const crowded = a => space.some(p => distance(a, p) < p.radius * .85 && grandmaSees(a, p))
  function aside(pose, previous, cushions) {
    const walkers = [...tracks.values()]
    const rest = name => quiet.has(name) && walkers.every(p => distance(grandmaStops[name], p) >= p.radius)
    const safe = (a, b) => walkers.every(p => clearOf(a, b, p, Math.min(.64, p.radius)))
    const at = distance(pose, grandmaStops[pose.stop]) < .001
    const ends = at ? neighbours.get(pose.stop) : [pose.stop, previous]
    let best = [], least = Infinity
    // In an aisle she can only continue or retrace her steps. Rejoin the
    // graph at an endpoint, never cut through the corner on a guest's page.
    for (const end of ends) {
      const first = grandmaStops[end]
      if (!first || !safe(pose, first) || at && cushions && !clear(pose.stop, end, cushions)) continue
      const back = at || end !== pose.stop ? pose.stop : previous
      const path = rest(end) ? [] : findPath(end, rest, cushions, (a, b) => b.name !== back && safe(a, b))
      if (!path.length && !rest(end)) continue
      // Crossing to one side frees the aisle sooner than hurrying ahead
      // of a faster walker. Prefer the nearer refuge for equal directions.
      const length = distance(first, pose)
      let score = length + .5 * path.length
      for (const p of walkers) {
        if (p.hold <= 0 || !length || distance(pose, p) > 2.5) continue
        const along = ((first.x - pose.x) * p.dx + (first.z - pose.z) * p.dz) / (length * Math.hypot(p.dx, p.dz))
        score += (along < 0 ? 10 : 5) * Math.abs(along)
      }
      if (score < least) {
        best = [first, ...path]
        least = score
      }
    }
    return best
  }
  return { update, open, crowded, aside }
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
