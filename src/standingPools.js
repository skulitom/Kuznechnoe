import { Vector4 } from 'three'

// The road builders share one season uniform per world. Register their
// hollows as they are draped so footsteps and birds use the very same map.
const bySeason = new WeakMap()
export const maxRings = 8
export function standingPools(season) {
  if (bySeason.has(season)) return bySeason.get(season)
  const sites = []
  const rings = { value: Array.from({ length: maxRings }, () => new Vector4()) }
  const ringCount = { value: 0 }

  function add(H, spot, long, wide, lift) {
    const [x, z] = spot(0, 0), [a, b] = spot(-.1, 0), [c, d] = spot(.1, 0)
    const length = Math.hypot(c - a, d - b)
    const level = (x, z) => H(x, z) + lift
    sites.push({ x, y: level(x, z), z, dx: (c - a) / length, dz: (d - b) / length, long, wide, level })
  }

  function radius({ x, y, z }) {
    if (season.value?.z) return Infinity
    for (const p of sites) {
      const u = x - p.x, v = z - p.z
      if (Math.abs(u) > p.long + .2 || Math.abs(v) > p.long + .2) continue
      // Include the damp fringe. The shader trims the ripples to the
      // actual waterline, which shifts with the rain.
      const r = Math.hypot((u * p.dx + v * p.dz) / p.long, (u * p.dz - v * p.dx) / p.wide)
      if (r > 1.1) continue
      if (y != null && Math.abs(y - p.level(x, z)) > .28) continue
      return r
    }
    return Infinity
  }

  // Match the waterline in standingWater. Sound also works with motion off,
  // and a step on the damp rim alone shouldn't make a splash.
  function wet(at, rain) {
    const r = radius(at)
    if (!Number.isFinite(r)) return false
    const { x, z } = at
    const edge = .1 * Math.sin(5.1 * x + 2 * Math.sin(3.7 * z)) + .07 * Math.sin(9.3 * z - 6.1 * x) + .03 * Math.sin(31 * x + 23 * z)
    return r + edge + .08 - (rain ? .19 : 0) < .84
  }

  function ripple(at, strength = 1) {
    if (!(strength > 0) || !Number.isFinite(radius(at))) return false
    if (ringCount.value === maxRings) rings.value.push(rings.value.shift())
    else ringCount.value++
    rings.value[ringCount.value - 1].set(at.x, at.z, 0, Math.min(1.5, strength))
    return true
  }

  function step(dt, enabled) {
    if (!ringCount.value) return false
    if (!enabled || season.value?.z) ringCount.value = 0
    else {
      for (let i = 0; i < ringCount.value; i++) rings.value[i].z += dt
      while (ringCount.value && rings.value[0].z >= 1) {
        rings.value.push(rings.value.shift())
        ringCount.value--
      }
    }
    return true
  }

  const pools = { add, ripple, wet, step, sites, rings, ringCount }
  bySeason.set(season, pools)
  return pools
}
