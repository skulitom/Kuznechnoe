// The granite on the south shore of Okunovka, across the water from the beach. Visitor
// photos from 2023 to 2025 show pink rock about 46 m wide and five to seven metres high,
// long rounded ledges with moss and cracks, two flat slabs that run into the water at the
// cape, and a twisted pine at the edge. Its place and height come from the survey and from
// two street panoramas of 2025. Single joints, blocks and plants are estimates.
import { jointed } from './outcropPlan.js'
import { outlineDistance } from './outline.js'
import { swell } from './loversRockPlan.js'

const { sin, cos, min, max, hypot, floor, PI } = Math
const ease = (t) => (t = min(1, max(0, t))) * t * (3 - 2 * t)
function dice(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

export const lakeLevel = 43.49
export const okunovka = (lakes) => lakes?.find(([, ring]) => ring.some(([x, z]) => x === -818.7 && z === -1515.3))
// Where the map opens the walk: on the brow above the ledges, looking over the lake.
export const shoreLookout = [-803.8, -1273.6]

const area = [-846, -1304, -732, -1254]
const near = (x, z) => x > area[0] && x < area[2] && z > area[1] && z < area[3]
const wave = (x, z) => 0.8 * sin(0.61 * x + 0.35 * z) + 0.6 * sin(1.13 * z - 0.47 * x + 2) + 0.35 * sin(2.3 * x + 1.1 * z)

// Metres inland from the waterline, on a grid of one metre.
const banks = new WeakMap()
function inland(ring) {
  if (banks.has(ring)) return banks.get(ring)
  const [west, north, east, south] = area, cols = east - west + 1, rows = south - north + 1
  const deep = new Float32Array(cols * rows)
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) deep[j * cols + i] = -outlineDistance(ring, west + i, north + j)
  const at = (x, z) => {
    const u = min(cols - 1.001, max(0, x - west)), v = min(rows - 1.001, max(0, z - north))
    const i = floor(u), j = floor(v), a = u - i, b = v - j, k = j * cols + i
    return (deep[k] * (1 - a) + deep[k + 1] * a) * (1 - b) + (deep[k + cols] * (1 - a) + deep[k + cols + 1] * a) * b
  }
  banks.set(ring, at)
  return at
}

// How far a spot lies inside the bare rock. Below zero it is soil or water.
// West of the bend stands the high rock with the cape. East of it low ledges come through
// the turf in four places seen from above.
const ledges = [[-787, -1281, 6], [-776.5, -1276.4, 5.4], [-760.6, -1270.4, 6.2], [-744.4, -1268.6, 5.6]]
// `part` 0 is the high rock and 1 the ledges to its east.
function bareness(ring, part) {
  const shore = inland(ring)
  return (x, z) => {
    const d = shore(x, z), w = wave(x, z)
    const high = min(d + 3.4, 9.6 - d + 1.5 * w, 0.9 * (x + 836) + w, 0.8 * (-784 - x) + w)
    if (part === 0) return high
    let low = -9
    for (const [a, b, r] of ledges) low = max(low, r - hypot(x - a, (z - b) * 1.35) + 0.9 * w)
    low = min(low, d + 3)
    return part === 1 ? low : max(high, low)
  }
}
export function shoreRock(lakes) {
  const lake = okunovka(lakes)
  if (!lake) return null
  const ring = lake[1], bare = bareness(ring), shore = inland(ring)
  return { bare: (x, z) => (near(x, z) ? bare(x, z) : -9), shore: (x, z) => (near(x, z) ? shore(x, z) : 9) }
}

const parts = [
  // Along the high rock the shore runs from west to east.
  { box: [-840, -1300, -781, -1264], angle: 1.52, step: 0.24, wide: 2.3, long: 6.2, sheet: 0.5 },
  { box: [-794, -1290, -735, -1260], angle: 1.87, step: 0.26, wide: 1.8, long: 4.4, sheet: 0.36 },
]
export function shoreSites(H, lakes) {
  const lake = okunovka(lakes)
  if (!lake) return []
  const { shore } = shoreRock(lakes), hill = swell(H, area)
  return parts.map(({ box, angle, step, wide, long, sheet }, part) => {
    const bare = bareness(lake[1], part)
    // The survey steps from water to a high bank between two samples. Let the rock rise
    // from under the water instead, gently at the cape and steeply beside it.
    const dome = (x, z) => {
      const d = shore(x, z), up = hill(x, z) - lakeLevel, deep = bare(x, z)
      const cape = ease((-1279 - z) / 5) * ease((x + 834) / 3) * ease((-815 - x) / 3)
      const slab = 0.22 + 0.34 * max(0, z + 1296.4) - 0.017 * (x + 824) ** 2
      let y = d < 0 ? -0.16 + (0.5 - 0.26 * cape) * d : -0.16 + (max(0.06 * d, up) + 0.16) * ease((d + 0.5) / 3.4)
      if (d > -4) y += (max(slab, d > 0 ? up + 0.1 : slab) - y) * cape
      // The upper edge of a level step lies below a smooth slope, so lift steep rock clear of the soil.
      const steep = hypot(hill(x + 1.5, z) - hill(x - 1.5, z), hill(x, z + 1.5) - hill(x, z - 1.5)) / 3
      const lift = (0.35 + 0.55 * ease((steep - 0.35) / 0.5) * (1 - cape)) * ease((d + 0.5) / 2)
      return lakeLevel + max(-2.4, y) + (deep > 0 ? lift * ease(deep / 2.6) : max(-0.9, 0.55 * deep))
    }
    const slope = (x, z) => hypot(dome(x + 1.2, z) - dome(x - 1.2, z), dome(x, z + 1.2) - dome(x, z - 1.2)) / 2.4
    const ledge = jointed(dome, { angle, wide, long, sheet, uneven: 0.26, seam: 0.1, wander: 1.9, rim: 0.34, hold: 0.8 })
    return {
      box, angle, step, open: 0.2, lichen: 0.4,
      keep: (x, z) => shore(x, z) > 1.2 && hypot(x - shoreLookout[0], z - shoreLookout[1]) > 1.4,
      top(x, z, ground) {
        const deep = bare(x, z)
        if (deep < -1.8) return ground - 0.9
        // Broad smooth backs where the rock lies flat, broken ledges where it is steep.
        const y = ledge(x, z, 0.42 + 0.54 * ease((slope(x, z) - 0.3) / 0.35)) + 0.035 * sin(1.4 * x + 0.6 * z) + 0.05 * wave(2.1 * z, 1.7 * x)
        // The ends dive into the soil instead of stopping at a cut.
        return deep > 0 ? y : y + (min(y, ground - 0.5) - y) * ease(-deep / 1.8)
      },
      // Waves and ice keep the foot clean. Cushions thicken towards the wood above.
      moss: (x, z) => -0.25 + 0.3 * ease((shore(x, z) - 1) / 3) + 0.45 * (1 - ease((bare(x, z) + 0.4) / 2.8)) * ease((shore(x, z) - 1.5) / 2) + 0.12 * wave(z, x),
    }
  })
}

// Pines rooted in cracks: x, z, height, trunk radius. The first is the leaning one at the edge.
export const shorePines = [
  [-815.6, -1278.6, 8.6, 0.16], [-809.8, -1275.6, 11.4, 0.19], [-824.6, -1280.6, 9.2, 0.15],
  [-798.2, -1275.2, 10.2, 0.17], [-790.6, -1277, 8.8, 0.14], [-829.4, -1276.6, 12.2, 0.2], [-776, -1273.2, 9.4, 0.15],
  [-822.2, -1286.4, 2.6, 0.045], [-811.2, -1280.2, 1.9, 0.035], [-802.8, -1278.2, 2.4, 0.04], [-794.4, -1277.8, 1.6, 0.03],
]
// Young birches in the joints near the water: x, z, height.
export const shoreBirches = [
  [-818.8, -1280.8, 4.2], [-816.9, -1279.6, 3.1], [-804.9, -1280.6, 2.7], [-800.4, -1277.4, 4.6], [-787.6, -1278.6, 3.8],
  [-826.8, -1283.6, 2.4], [-772.4, -1272.6, 3.4], [-764.8, -1270.4, 4.4], [-752.6, -1263.6, 3.6],
]

// Keep the generic wood off the open rock and out of the view from its brow.
export function shoreClearing(rock, x, z, margin = 0) {
  if (!rock || !near(x, z)) return false
  if (rock.bare(x, z) > 0.3 - margin) return true
  return [...shorePines, ...shoreBirches].some(([a, b, h]) => hypot(a - x, b - z) < (h > 5 ? 1.7 : 0.9)) ||
    (x > -811.5 && x < -801 && z < -1268.5)
}
export function shoreBlocked(x, z) {
  return near(x, z) && shorePines.some(([a, b, h, r]) => h > 3 && hypot(a - x, b - z) < r + 0.25)
}

// Blocks that came off the ledges lie in the shallows and at the foot of the steps.
export function shoreBlocks(lakes) {
  const rock = shoreRock(lakes), blocks = []
  if (!rock) return blocks
  const rand = dice(90217)
  const add = (x, z, r) => blocks.push({ x, z, r, spin: 2 * PI * rand(), flat: 0.5 + 0.34 * rand(), deep: 0.66 + 0.32 * rand(), cut: 0 })
  for (const [x, z, r] of [
    [-834.4, -1284.8, 1.5], [-816.2, -1286.2, 1.25], [-811.4, -1285.2, 0.95], [-806.8, -1285.6, 1.35], [-799.2, -1284.6, 1.05],
    [-792.6, -1284.2, 1.4], [-781.4, -1281.6, 1.15], [-771.6, -1276.6, 1.3], [-765.4, -1275.8, 0.9], [-756.2, -1269.6, 1.2],
    [-745.2, -1274.2, 1.05], [-738.6, -1267.8, 0.85],
  ]) add(x, z, r)
  for (let i = 0; i < 900 && blocks.length < 84; i++) {
    const x = -838 + 100 * rand(), z = -1298 + 38 * rand(), r = 0.16 + 0.55 * rand() ** 2.2, d = rock.shore(x, z)
    if (d < -0.4 - 2.4 * rand() || d > 0.7 || rock.bare(x, z) < -3) continue
    add(x, z, r)
  }
  return blocks
}
