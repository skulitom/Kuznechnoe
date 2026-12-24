import { garageId, powerClearing } from './substationPlan.js'

// Drawn things that hands leave alone. Behind the control room lies the yard with the open
// high-voltage lines, the small brick houses hold transformers, and nobody climbs a church.
const houses = new Set([garageId, 147173540, 147173541, 183583309, 23983780])
export function barred(data) {
  const boxes = data.buildings.filter(([id]) => houses.has(id)).map(([, ring]) => {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1])
    return [Math.min(...xs) - 1.6, Math.min(...zs) - 1.6, Math.max(...xs) + 1.6, Math.max(...zs) + 1.6]
  })
  // The feet of the pylons are 5.2 m apart.
  for (const [line, high] of data.lines ?? []) if (high) for (const [x, z] of line) boxes.push([x - 4.6, z - 4.6, x + 4.6, z + 4.6])
  return (x, z) => powerClearing(x, z, 1.5) || boxes.some(([west, north, east, south]) => x > west && x < east && z > north && z < south)
}
