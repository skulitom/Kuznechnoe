// The way marked "main" in the station is occupied by the standing freight.
// Use the adjoining through road, between the two rows of parked stock.
// Negative IDs run against the order of the mapped nodes.
const through = [257711253, 883944422, -701315583, -883068617, 701287380]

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
