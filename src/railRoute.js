// The way marked "main" in the station is occupied by the standing freight.
// Use the adjoining through road, between the two rows of parked stock.
// Negative IDs run against the order of the mapped nodes.
const through = [257711253, 883944422, -701315583, -883068617, 701287380]

// Replace angular survey chords with tangent curves over up to 18 m
// either side of the corner. The same points carry the ballast, steel
// and wheels. Leave switches, road panels and the creek boards in place.
export function easeBends(ref, points) {
  if (!through.includes(ref) && !through.includes(-ref)) return
  const bends = [], at = [0]
  let tx, tz, s = 0
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1], q = points[i]
    const length = Math.hypot(q.x - p.x, q.z - p.z)
    const x = (q.x - p.x) / length, z = (q.z - p.z) / length
    if (i > 1 && Math.hypot(x - tx, z - tz) > .001) bends.push({ i: i - 1, s, dx: x - tx, dz: z - tz })
    tx = x
    tz = z
    s += length
    at.push(s)
  }
  for (const { i, s: centre, dx, dz } of bends) {
    const p = points[i]
    const reach = Math.min(18, centre, s - centre,
      Math.hypot(p.x - 587.4, p.z - 826.9) - 6, Math.hypot(p.x - 316, p.z - 31) - 4)
    if (reach < 4) continue
    // Integral of a linear change of tangent over the two half curves.
    for (let j = Math.max(1, i - 10); j <= Math.min(points.length - 2, i + 10); j++) {
      const q = points[j]
      const left = Math.max(0, reach - Math.abs(at[j] - centre))
      const offset = left * left / (4 * reach)
      q.x += dx * offset
      q.z += dz * offset
    }
  }
}

export function throughRoute(runs, beds) {
  const points = []
  let length = 0, crossing
  for (const id of through) {
    const stretches = runs.filter(run => run.ref === Math.abs(id)).map(run => run.points)
    if (!stretches.length) return null
    // The detailed line over the marsh replaces a section of ordinary
    // track. Follow its actual raised sleepers, including both end frames.
    const bed = beds.find(b => b.ref === Math.abs(id))
    if (bed) {
      const first = bed.segments[0].a
      const i = stretches.findIndex(p => p.at(-1).x === first.x && p.at(-1).z === first.z)
      if (i < 0) return null
      stretches.splice(i + 1, 0, [first, ...bed.segments.map(s => s.b)])
    }
    if (id < 0) stretches.reverse()
    for (const part of stretches) {
      const line = id < 0 ? part.slice().reverse() : part
      for (const [i, { x, y, z }] of line.entries()) {
        const p = points.at(-1)
        if (p) {
          const gap = Math.hypot(x - p.x, z - p.z)
          if (!i && gap > .001) return null
          if (!gap) continue
          length += gap
        }
        if (x === 587.4 && z === 826.9) crossing = length
        points.push({ x, y: y + .21, z, s: length })
      }
    }
  }
  if (!crossing || points[0].z !== -2800 || points.at(-1).x !== 2800) return null

  function segment(s) {
    let lo = 0, hi = points.length - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (points[mid].s > s) hi = mid
      else lo = mid
    }
    return lo
  }
  function sample(s, out) {
    const i = segment(s), a = points[i], b = points[i + 1]
    return out.copy(a).lerp(b, (s - a.s) / (b.s - a.s))
  }
  function nearest(x, z, from = 0, to = length) {
    let best = Infinity, at
    const last = segment(to)
    for (let i = segment(from); i <= last; i++) {
      const a = points[i], b = points[i + 1]
      const dx = b.x - a.x, dz = b.z - a.z
      const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)))
      const d2 = (x - a.x - dx * t) ** 2 + (z - a.z - dz * t) ** 2
      if (d2 < best) {
        best = d2
        at = a.s + (b.s - a.s) * t
      }
    }
    return { s: at, distance: Math.sqrt(best) }
  }
  return { length, crossing, sample, nearest }
}
