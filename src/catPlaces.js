import { carton } from './catCarton.js'
import { parked } from './eastLayout.js'
import { carPlan } from './carPlan.js'

// Probe the actual awnings and eaves. Use the same underside as the
// walker's collision check, so the porch stays dry even below a taller roof.
export function catPlaces({ roof, ground, sunny, cars = parked }) {
  const high = []
  for (const [x, z, yaw, , kind, lift] of cars) {
    if (kind !== 'offroad' && kind !== '4x4') continue
    const car = carPlan(x, z, yaw, kind, ground, lift)
    for (const side of [-1, 1]) {
      // Straight in from the side, halfway between the two tyres. Only
      // this last short stretch can be crossed by a cat but not a walker.
      const edge = side * car.body.wide
      const entry = car.point(0, edge + side * .74), to = car.point(0, edge - side * .31)
      const floor = car.plane(0, edge)
      if (floor - ground(...to) > -.02) high.push({ entry, to, floor })
    }
  }
  function cover(x, z) {
    const y = ground(x, z)
    return roof.lid(x, z, y + .6) < y + 5
  }
  function find(c, wet, free) {
    let best, reach = wet ? 12 : 4.5
    if (wet) for (const spot of high) {
      const [x, z] = spot.entry, d = Math.hypot(c.x - x, c.z - z)
      if (d < reach && free(spot.entry)) {
        best = spot
        reach = d
      }
    }
    // Start on a different spoke at each stop. Look for room for the
    // whole cat under an eave, or a sunny patch out of the road.
    for (let r = 1.4; r < reach; r += 1.2) {
      const n = Math.ceil(r * 5)
      for (let i = 0; i < n; i++) {
        const a = c.heading + 2 * Math.PI * i / n
        const x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r
        if (wet ? !cover(x, z) || !cover(x + .2, z) || !cover(x - .2, z) ||
            !cover(x, z + .2) || !cover(x, z - .2) : cover(x, z) || !sunny(x, z)) continue
        if (free([x, z])) return { to: [x, z] }
      }
    }
    return best
  }
  // Stay low between the tyres even on the way out after a fright, and
  // when following the host's positions on a shared walk.
  function low(x, z) {
    return high.find(({ to }) => (x - to[0]) ** 2 + (z - to[1]) ** 2 < .92 ** 2)
  }
  return { find, low, carton }
}
