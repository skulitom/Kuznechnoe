import { bogLake, bogLevel } from './volkovskoye.js'
import { joinMarsh, marshCrossing, marshLevel } from './railMarsh.js'
import { onMat } from './railMat.js'

// Keep the player and reflected surface on the very same shoreline and datum.
export function waterLevels(lakes) {
  return lakes.map((lake) => (bogLake(lake) ? [bogLevel, lake[1], lake[2]] : joinMarsh(lake)))
}

// The terrain only dips a few centimetres under some lakes. Estimate the
// shallows by distance from the bank, including the shores of islands.
const shallows = 4.5
const band = (z) => Math.floor(z / 16)
export function waterField(lakes) {
  const rows = new Map(), banks = new Set()
  for (const lake of waterLevels(lakes)) {
    const [, outer, holes = []] = lake
    for (const ring of [outer, ...holes]) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [x, z] = ring[j],
          [endX, endZ] = ring[i]
        const dx = endX - x,
          dz = endZ - z
        if (!dx && !dz) continue
        const edge = { x, z, endZ, dx, dz, inv: 1 / (dx * dx + dz * dz) }
        // Include nearby edges even if the horizontal test ray misses them.
        const last = band(Math.max(z, endZ) + shallows), east = band(Math.max(x, endX) + shallows)
        for (let k = band(Math.min(z, endZ) - shallows); k <= last; k++) {
          if (!rows.has(k)) rows.set(k, new Map())
          const row = rows.get(k)
          if (!row.has(lake)) row.set(lake, Object.assign([], { west: Infinity, east: -Infinity }))
          const edges = row.get(lake)
          edges.push(edge)
          edges.west = Math.min(edges.west, x, endX)
          edges.east = Math.max(edges.east, x, endX)
          for (let j = band(Math.min(x, endX) - shallows); j <= east; j++) banks.add(j * 4096 + k)
        }
      }
    }
  }
  function sample(x, z) {
    const row = rows.get(band(z))
    if (!row || marshCrossing(x, z)) return null
    for (const [[level], edges] of row) {
      if (x < edges.west || x > edges.east) continue
      let inside = false
      let dist2 = shallows * shallows
      for (const e of edges) {
        const u = x - e.x,
          v = z - e.z
        if (e.z > z !== e.endZ > z && u < (v * e.dx) / e.dz) inside = !inside
        const t = Math.max(0, Math.min(1, (u * e.dx + v * e.dz) * e.inv))
        dist2 = Math.min(dist2, (u - e.dx * t) ** 2 + (v - e.dz * t) ** 2)
      }
      if (inside) {
        // The floating mat of the railway lake carries a walker.
        if (level === marshLevel && onMat(x, z)) return null
        const d = Math.sqrt(dist2) / shallows
        return { level, depth: d * d * (3 - 2 * d) }
      }
    }
    return null
  }
  // The nearest shoreline within a few metres, from the land or from the water.
  function shore(x, z) {
    // Hardly any spot in the woods and streets has a bank close by.
    if (!banks.has(band(x) * 4096 + band(z))) return null
    let best = shallows * shallows, near = null
    for (const [[level], edges] of rows.get(band(z)) ?? []) for (const e of edges) {
      const u = x - e.x, v = z - e.z
      // Most of a row lies far off to the side.
      if (Math.abs(u) > Math.abs(e.dx) + shallows) continue
      const t = Math.max(0, Math.min(1, (u * e.dx + v * e.dz) * e.inv)), d = (u - e.dx * t) ** 2 + (v - e.dz * t) ** 2
      if (d < best) [best, near] = [d, level]
    }
    return near === null ? null : { away: sample(x, z) ? 0 : Math.sqrt(best), level: near }
  }
  // Support height, movement and the camera often query the same spot.
  let lastX, lastZ, last
  return Object.assign((x, z) => {
    if (x !== lastX || z !== lastZ) {
      lastX = x
      lastZ = z
      last = sample(x, z)
    }
    return last
  }, { shore })
}
