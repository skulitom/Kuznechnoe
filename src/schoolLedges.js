import { school, schoolPines, schoolSnags } from './stadiumPlan.js'
import { jointed, slabOutline } from './outcropPlan.js'

// The bare brow above the school, in school coordinates where v falls uphill. The
// rows by the viewpoint follow winter photographs taken there. The rest lie where pale
// granite shows from above, to about 3 m. Heights, joints and blocks are estimates.
// [centre u, v, half-length, half-depth, rise, skew]
export const ledges = [
  [-5, -98, 6.5, 3.1, 1.09, -0.12], [1, -99.7, 5.6, 4.4, 1.38, 0.22],
  [11.4, -99.2, 4.8, 3.6, 0.96, -0.17], [16.6, -101, 4.4, 3.4, 1.17, -0.24],
  [11.7, -104.6, 4.7, 2.85, 1.58, -0.22], [1.4, -105, 4.3, 2.6, 1.24, -0.15],
  [10.4, -110, 3.3, 2.6, 1.27, 0.35], [2.9, -109.3, 2.7, 1.65, 0.83, -0.18],
  [21, -102.2, 3.6, 2.9, 0.85, 0.23], [-10, -104.8, 3.9, 2.7, 0.83, 0.19],
  [-4.1, -114, 6.6, 3.7, 0.96, -0.21], [1.4, -113, 3.1, 2.1, 0.64, 0.22],
  [13.4, -114.6, 4.9, 2.8, 1.15, -0.08], [20, -115.9, 4.7, 2.7, 1.08, 0.22],
  [-1.7, -110.5, 1.86, 1.32, 0.64, -0.38], [12.2, -112, 2.1, 1.15, 0.74, 0.16],
  [14, -120, 6, 2.6, 0.84, -0.29], [-6, -124, 5.8, 2.5, 0.67, 0.17],
  [-9.6, -135, 6.7, 4.3, 1.26, 0.24], [-2, -135.1, 4.4, 2.5, 0.84, -0.15],
  [18, -138, 5.5, 2.9, 0.92, -0.17], [22, -139, 3.4, 3.2, 1.3, 0.3],
  [11, -130, 2.4, 1.72, 0.46, 0.36], [4, -140, 2.65, 1.9, 0.44, 0.24],
  // The slope down to the yard, and the open ground on both sides of the clearing.
  [18, -92.6, 5, 2.3, 0.7, 0.12], [26.2, -90.2, 5.4, 2.2, 0.62, -0.1], [32.4, -88.4, 3.6, 1.8, 0.5, 0.16],
  [33.4, -111, 4.2, 2.6, 0.86, 0.1], [27, -157, 3.6, 2, 0.94, -0.14], [-23.6, -147.6, 4, 2.2, 0.9, 0.2],
  // A long pale step behind the clearing.
  [-12.4, -152.4, 4.7, 1.9, 1.2, 0.24], [-6, -149.9, 4.5, 2.1, 1.3, 0.3], [0.8, -148.4, 4.1, 2.4, 0.82, 0.1],
]
const outlines = ledges.map((_, i) => slabOutline(i + 41, 7))
const { min, max, abs, sin, hypot, cos, floor } = Math
const ease = (t) => (t = min(1, max(0, t))) * t * (3 - 2 * t)

// The gap between the upper ledges that leads from the brow to the young pines.
const gap = (v) => 6.2 + 0.7 * sin(v * 0.21) + 0.3 * sin(v * 0.67)

// Ice slid over the hill from behind the school rock. It left long smooth backs on the
// uphill side and pulled blocks away towards the school, where the steps are steep.
const joints = { angle: 0.16, wide: 1.55, long: 2.5, sheet: 0.27, uneven: 0.09, seam: 0.085 }
const along = cos(joints.angle), across = sin(joints.angle)
const snap = (t, size) => {
  const i = floor(t / size), f = t / size - i
  return (i + 0.5 + (f < 0.12 ? -0.5 + f / 0.24 : f > 0.88 ? (f - 0.88) / 0.24 : 0)) * size
}
let facing = 0, lastU, lastV, last
const cells = new Map()
ledges.forEach(([x, z, a, b, , skew], i) => {
  const w = 1.4 * a, d = 1.9 * b + w * abs(skew)
  for (let c = Math.floor((x - w) / 4); c <= (x + w) / 4; c++)
    for (let r = Math.floor((z - d) / 4); r <= (z + d) / 4; r++) {
      const key = c * 1024 + r
      if (!cells.has(key)) cells.set(key, [])
      cells.get(key).push(i)
    }
})
function dome(u, v) {
  if (u === lastU && v === lastV) return last
  lastU = u
  lastV = v
  facing = 0
  const list = cells.get(Math.floor(u / 4) * 1024 + Math.floor(v / 4))
  if (!list) return (last = -2)
  let best = -2
  // The steep faces run along the joints, in corners and short straight lengths.
  const row = snap(v * along - u * across, 0.74), shift = 0.9 * sin(floor(row / 0.74) * 2.4)
  const col = snap(u * along + v * across + shift, 1.23) - shift
  const cornerU = col * along - row * across, cornerV = col * across + row * along
  for (const i of list) {
    const [x, z, a, b, rise, skew] = ledges[i], du = u - x
    if (abs(du) > a * 1.4) continue
    const p = du / a, q = (v - z - skew * du) / b
    if (abs(q) > 1.9) continue
    const front = ease((q + 0.25) / 0.8), broken = 0.8 * front
    const U = u + (cornerU - u) * broken, V = v + (cornerV - v) * broken
    // Most ledges are too low to show here, whatever their outline.
    const most = rise * (0.66 + 0.34 * ease((q + 1) / 1.5))
    if (most <= best) continue
    const slope = min(a, b) * (0.5 + 3.1 * front)
    const r = outlines[i]((U - x) / a, (V - z - skew * (U - x)) / b, 1 - (best - 0.08) / slope + 1e-6)
    if (r === Infinity) continue
    const cap = most - 0.1 * rise * r * r
    const y = min(cap, 0.08 + (1 - r) * min(a, b) * (0.5 + 3.1 * front))
    if (y > best) (best = y), (facing = front)
  }
  if (v < -86 && v > -128) best = min(best, -0.35 + 1.7 * max(0, abs(u - gap(v)) - 0.95))
  return (last = best)
}
const steps = jointed(dome, joints)
export function ledgeRise(u, v) {
  if (dome(u, v) < -0.7) return -2
  return steps(u, v, 0.36 + 0.6 * facing) + 0.03 * sin(1.9 * u + 0.8 * v) + 0.02 * sin(3.1 * v - u)
}

const corners = [[-34, -162], [40, -162], [-34, -84], [40, -84]].map(([u, v]) => school.point(u, v))
const xs = corners.map((p) => p[0]), zs = corners.map((p) => p[1])
export const schoolSite = {
  box: [min(...xs), min(...zs), max(...xs), max(...zs)],
  // Turn the grid to the joints.
  angle: school.angle + joints.angle,
  step: 0.17,
  open: 0.16,
  // The way through stays trodden.
  keep(x, z) {
    const [u, v] = school.axes(x, z)
    return v < -128 || abs(u - gap(v)) > 0.9
  },
  top(x, z, ground) {
    return ground + ledgeRise(...school.axes(x, z))
  },
  // Thick cushions in the shade under the pines, thin on the open brow.
  moss(x, z) {
    const [u, v] = school.axes(x, z)
    let shade = 0
    for (const [a, b] of schoolPines) if (abs(u - a) < 5 && abs(v - b) < 5) shade = max(shade, 1 - hypot(u - a, v - b) / 5)
    return 0.1 + 0.34 * shade + 0.13 * sin(0.31 * u + 0.23 * v)
  },
}

// Blocks that came off the steep sides lie just below them, sunk into the turf.
export function ledgeBlocks() {
  let seed = 77041
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const blocks = []
  for (const [x, z, a, b, rise, skew] of ledges) {
    const count = rise > 0.8 ? 2 + Math.floor(3.4 * rand()) : Math.floor(2 * rand())
    for (let i = 0; i < count; i++) {
      const du = (rand() * 1.7 - 0.85) * a, r = 0.22 + 0.62 * rand() ** 2
      const u = x + du, v = z + skew * du + b * (1.02 + 0.1 * rand()) + r * 0.7 + 1.9 * rand() ** 2
      const block = { r, spin: 6.283 * rand(), flat: 0.42 + 0.36 * rand(), deep: 0.6 + 0.36 * rand(), cut: 0 }
      if (ledgeRise(u, v) > 0.05 || (abs(u - gap(v)) < 1.3 + r && v < -86) || hypot(u - 8, v + 117) < 2) continue
      if ([...schoolPines, ...schoolSnags].some(([p, q]) => hypot(u - p, v - q) < r + 0.5)) continue
      const [X, Z] = school.point(u, v)
      blocks.push({ x: X, z: Z, ...block })
    }
  }
  return blocks
}
