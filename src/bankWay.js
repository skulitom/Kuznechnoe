// The bank as a way round a lake. It runs where the ground dips under the water, a little inside
// the outline of the map. `near` tells how far along it a spot lies and how far out on the water,
// or below zero how far inland, and `at` turns that round. Only the sides that `known` names are
// there for `near`, as nobody asks about the far end of a long lake.
import { outlineDistance } from './outline.js'
import { shoreLine } from './pondPlan.js'
import { shoreWander } from './shoreline.js'

const { floor, hypot, max, min, sqrt } = Math

export function bankWay(ring, wander = shoreWander, known = () => true) {
  const reach = 18, cell = 9, sides = [], filed = new Map(), key = (i, j) => i * 4096 + j
  let area = 0, long = 0
  ring.forEach(([a, b], k) => {
    const [u, v] = ring[(k + 1) % ring.length], length = hypot(u - a, v - b)
    area += a * v - b * u
    if (length) sides.push({ a, b, dx: (u - a) / length, dz: (v - b) / length, length, from: long })
    long += length
  })
  const inward = area > 0 ? 1 : -1
  sides.forEach((side, k) => {
    const { a, b, dx, dz, length } = side, last = sides.at(k - 1), next = sides[(k + 1) % sides.length]
    if (!known(a, b)) return
    // At a corner both sides count, or a spot behind it would seem to lie on the wrong side.
    side.out = [last, side, next].map((p, n) => n === 1 ? [-dz * inward, dx * inward] : [-(p.dz + dz) * inward, (p.dx + dx) * inward])
    for (let i = floor((min(a, a + dx * length) - reach) / cell); i <= (max(a, a + dx * length) + reach) / cell; i++)
      for (let j = floor((min(b, b + dz * length) - reach) / cell); j <= (max(b, b + dz * length) + reach) / cell; j++) {
        const place = key(i, j)
        if (!filed.has(place)) filed.set(place, [])
        filed.get(place).push(side)
      }
  })
  // The side that a length along the bank ends on.
  function sideAt(along) {
    let low = 0, high = sides.length - 1
    while (low < high) {
      const half = (low + high) >> 1
      if (along <= sides[half].from + sides[half].length) high = half
      else low = half + 1
    }
    return sides[low]
  }
  return {
    long, cells: [...filed.keys()].map(k => [floor(k / 4096 + .5) * cell, (k - 4096 * floor(k / 4096 + .5)) * cell, cell]),
    near(x, z) {
      let least = reach * reach, found
      for (const side of filed.get(key(floor(x / cell), floor(z / cell))) ?? []) {
        const { a, b, dx, dz, length, from, out } = side, t = min(length, max(0, (x - a) * dx + (z - b) * dz))
        const u = x - a - t * dx, v = z - b - t * dz, d = u * u + v * v
        if (d >= least) continue
        const [m, n] = out[t === 0 ? 0 : t === length ? 2 : 1]
        least = d
        found = { along: from + t, out: u * m + v * n < 0 ? -1 : 1 }
      }
      if (found) found.out = found.out * sqrt(least) - wander(x, z)
      return found
    },
    at(along, out = 0) {
      const { a, b, dx, dz, from } = sideAt(along), t = along - from
      const x = a + dx * t, z = b + dz * t, off = out + wander(x, z)
      return [x - dz * inward * off, z + dx * inward * off]
    },
  }
}

// The long lake in the woods to the west. A walk reaches only its eastern shore and the arm there. The
// small bays are part of its outline already.
export function westernLake(lakes) {
  const lake = lakes.find(([, outline]) => outlineDistance(outline, -1206, -1522.5) > 0)
  return lake && { level: lake[0], way: bankWay(shoreLine(lake[1]), () => 0, (x, z) => x > -1345 && z > -1715) }
}

// The swimming beach of lake Okunovka and the granite below the lookout stay open.
export const onBeach = (x, z) => x > -870 && x < -760 && z < -1490
export const onGranite = (x, z) => x > -846 && x < -732 && z > -1304 && z < -1254
