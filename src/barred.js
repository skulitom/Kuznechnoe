import { underContactWire } from './crossingYard.js'
import { garageId, powerClearing } from './substationPlan.js'
import { platformWays, railLocal, yardFrames } from './stationPlan.js'

// Drawn things that hands leave alone. Behind the control room lies the yard with the open
// high-voltage lines, the small brick houses hold transformers, and the wire over the railway is
// live, so nobody climbs the wagons below it or the masts that carry it. And nobody climbs a church.
const houses = new Set([garageId, 147173540, 147173541, 183583309]), church = 23983780
// From the middle of a track to a hand on the far side of its masts.
const beside = 4.6
export function barred(data) {
  const around = ring => {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1])
    return [Math.min(...xs) - 1.6, Math.min(...zs) - 1.6, Math.max(...xs) + 1.6, Math.max(...zs) + 1.6]
  }
  const quiet = [], live = []
  for (const [id, ring] of data.buildings) if (id === church) quiet.push(around(ring))
  else if (houses.has(id)) live.push(around(ring))
  // The feet of the pylons are 5.2 m apart.
  for (const [line, high] of data.lines ?? []) if (high) for (const [x, z] of line) live.push([x - 4.6, z - 4.6, x + 4.6, z + 4.6])
  const tracks = []
  for (const [line, platform, main, ref] of data.rails ?? []) if (main && !platform && !platformWays.has(ref))
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1], [X, Z] = line[i], dx = X - x, dz = Z - z
      tracks.push({ x, z, dx, dz, l: dx * dx + dz * dz || 1, west: Math.min(x, X) - beside, east: Math.max(x, X) + beside, north: Math.min(z, Z) - beside, south: Math.max(z, Z) + beside })
    }
  // The sidings from the edge of the platform to the last wagon, all under wires.
  const from = yardFrames[0][0] - 6, to = yardFrames.at(-1)[0] + 6, far = Math.max(...yardFrames.map(f => f[2]))
  const yard = (x, z) => {
    if (x < 710 || x > 1010 || z < 1030 || z > 1420) return false
    const [u, w] = railLocal(x, z)
    return u > from && u < to && w > 2.1 && w < far + .5
  }
  const wired = (x, z) => underContactWire(x, z, beside) && tracks.some(t => {
    if (x < t.west || x > t.east || z < t.north || z > t.south) return false
    const k = Math.max(0, Math.min(1, ((x - t.x) * t.dx + (z - t.z) * t.dz) / t.l))
    return Math.hypot(x - t.x - t.dx * k, z - t.z - t.dz * k) < beside
  })
  const within = (boxes, x, z) => boxes.some(([west, north, east, south]) => x > west && x < east && z > north && z < south)
  // Says why, so that whoever tries gets an answer: 'live' or 'quiet'.
  return (x, z) => powerClearing(x, z, 1.5) || within(live, x, z) || yard(x, z) || wired(x, z) ? 'live' : within(quiet, x, z) ? 'quiet' : false
}
