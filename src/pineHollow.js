import { pathDistance, sandDistance, sedgeDistance, trailX } from './ridgeClearings.js'
import { belt, clumps, fork, pineBasin, thicket } from './hollowPlan.js'
import { outlineDistance } from './outline.js'

// Plants of the hollow. The view from above gives the outline, the belt of trees, the
// thicket and the even rows of small dots. The January 2017 views from the entrance and
// the opposite rim show those rows below eye level, taller towards the sandy fork.
// Heights and kinds of single plants are estimates.
export function plantHollow({ tuft, bush, birch, pine, young, meadow, clear, small }) {
  const { sin, cos, hypot, min, max, round, sqrt } = Math
  let seed = 8011
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const open = (x, z, margin) =>
    pathDistance(x, z) > margin && sandDistance(x, z) > 1.2 && clear(x, z) &&
    (z > 347 || Math.abs(x - trailX(z)) > 1.8)
  // Visit points on a loose grid inside an outline.
  const fill = (ring, step, visit) => {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1])
    for (let a = min(...xs); a < max(...xs); a += step)
      for (let b = min(...zs); b < max(...zs); b += step) {
        const x = a + step * rand(), z = b + step * rand(), d = outlineDistance(ring, x, z)
        if (d > 0) visit(x, z, d)
      }
  }

  // Planted pines, with gaps where they failed. The branching models stand by the fork
  // and by the entrance, and lighter shapes fill the rest.
  for (let row = -42; row <= 42; row++) {
    const spacing = row * 3.5 + 0.7 * rand(), growth = 0.74 + rand() * 0.47
    for (let j = -48; j <= 48; j++) {
      const along = j * 2.85 + rand() * 1.1
      const across = spacing + sin(along * 0.061 + row * 0.08) + 0.5 * rand()
      const x = 1760 - 0.68 * along + 0.733 * across, z = 345 + 0.733 * along + 0.68 * across
      const chance = rand(), size = rand(), other = rand()
      if (outlineDistance(pineBasin, x, z) < 1 || !open(x, z, 2.5) || chance < 0.22) continue
      if (sin(x * 0.13 - z * 0.09) + cos(z * 0.17 + x * 0.05) < -1.15) continue
      if (outlineDistance(belt, x, z) > -1 || outlineDistance(thicket, x, z) > -1) continue
      const d = hypot(x - fork[0], z - fork[1])
      const h = growth * (0.55 + size * 1.2) * (1 + 1.3 * max(0, 1 - d / 63))
      if (min(d, hypot(x - 1831, z - 345)) < (small ? 9 : 15)) young[0].push([x, z, h])
      else if (other > 0.1) pine(x, z, h)
      else birch(x, z, h)
    }
  }
  seed = 90533
  fill(belt, 2.5, (x, z, d) => {
    if (!open(x, z, 2.4)) return
    const edge = min(1, 0.45 + d / 7)
    birch(x, z, (4 + 6.2 * rand()) * edge, rand() < 0.24)
    if (rand() < 0.4) bush(x + 1.2 * rand(), z - 1.2 * rand(), 0.8 + 1.5 * rand())
  })
  fill(thicket, 2.1, (x, z, d) => {
    if (!open(x, z, 2.2)) return
    if (rand() < 0.62) birch(x, z, (1.7 + 3.1 * rand()) * min(1, 0.6 + d / 8), rand() < 0.14)
    else bush(x, z, 0.8 + 1.5 * rand())
  })
  for (const [a, b, reach] of clumps) {
    const count = round(2 + 0.2 * reach * reach)
    for (let i = 0; i < count * 4; i++) {
      const r = reach * sqrt(rand()), angle = 6.283 * rand(), low = i >= count
      const x = a + r * cos(angle), z = b + r * sin(angle)
      if (!open(x, z, low ? 1.9 : 2.5) || hypot(x - 1822, z - 331.6) < 5) continue
      if (low) bush(x, z, 0.5 + 1.5 * rand())
      else birch(x, z, (3.6 + 5 * rand()) * (1.15 - 0.4 * r / reach), rand() < 0.36)
    }
  }

  // Dry grass in drifts across the open ground, thinnest where lichen has taken over.
  seed = 31337
  fill(pineBasin, 1.05, (x, z) => {
    const swath = sin(x * 0.31 - z * 0.19) + cos(x * 0.14 + z * 0.27) + 0.6 * sin(x * 0.9 + z * 0.7)
    if (swath + 1.1 * rand() < 0.35 || !open(x, z, 1.7)) return
    const h = 0.16 + 0.2 * rand() + 0.05 * swath
    // The tallest dry stems still stand above the snow.
    tuft(x, z, h > 0.34 ? -h - 0.08 : h, true)
    tuft(x + 0.24, z - 0.19, h * 0.82, rand() < 0.75)
  })
  // Ragged verges keep the tracks legible at eye level.
  for (let i = 0; i < 9000; i++) {
    const x = 1682 + 156 * rand(), z = 216 + 200 * rand(), d = pathDistance(x, z)
    if (d < 1.55 || d > 3.4 || !open(x, z, 1.5)) continue
    const h = 0.12 + 0.26 * rand()
    tuft(x, z, h, i % 3 === 0)
    tuft(x + 0.15, z + 0.19, h * 0.75, true)
  }
  // The lower opening is damp: sedge in tall tussocks, with willow round the rim.
  for (let x = 1772; x < 1889; x += 0.85)
    for (let z = 418; z < 454; z += 0.85) {
      const u = x + 0.85 * rand(), v = z + 0.85 * rand(), d = sedgeDistance(u, v), pick = rand()
      if (d < 0 || !clear(u, v) || pathDistance(u, v) < 1.6) continue
      if (d < 2.6 && pick < 0.09) bush(u, v, 1.1 + 1.6 * rand())
      else if (pick < 0.8) (pick < 0.5 ? meadow : tuft)(u, v, 0.42 + 0.4 * rand(), true)
    }
}
