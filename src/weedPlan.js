// Stinging nettles and greater plantain: where they grow. Nettles like rich damp
// ground that nobody walks on, plantain the hard edge of a path. Both are the
// same for everyone.
import { hash } from './fallenSticks.js'

const { ceil, cos, floor, hypot, min, sin, sqrt, PI } = Math

// Each stand was looked at in the game: behind sheds and garages, along old fences
// and walls, in ditches and by the brooks. It is a strip `long` metres each way
// from the middle and `wide` deep, turned by `turn` as a wall runs.
export const nettleStands = [
  [-1573.1, 584.5, 0.01, 2.1], [-1478.2, 595.7, 1.59, 1.8], [-984.3, -2781.5, 1.05, 1.4], [-935, -2681.7, 1.05, 2],
  [-838.9, -307.5, 1.07, 1.6], [-830.9, -220.2, 2.63, 1.4], [-732.3, -322.9, 2.69, 1.6], [-629.5, -590.5, 3.02, 1.5],
  [-586.7, -372.3, 2.17, 2], [-384.1, -202.1, 2.6, 1.7], [-340.8, -666.3, 1.32, 2], [-334.4, -717.8, 2.74, 1.2],
  [-332.6, -253.7, 2.69, 1.8], [-297.4, -468.7, 1.31, 1.6], [-237.3, -399.5, 0.99, 1.6], [-204.2, -478.9, 2.94, 1.9],
  [-173.2, -311.9, 0.96, 2], [-84.9, -369, 2.62, 1.7], [33.4, -201, 0.86, 1.7], [80.5, -295, 2.7, 1.5],
  [170, 2696.1, 3, 2.2], [176.2, -36.2, 1.11, 2], [222.7, 676.4, 0.36, 1.2, 0.8], [258.3, 76.1, 2.72, 2.1],
  [280.8, 311.3, 2.1, 2.2], [283.3, 876.4, 3.14, 1.8], [304, -134.9, 1.57, 1.4, 0.8], [311.7, 731.6, 2.49, 1.4],
  [322.7, -106, 1.57, 1.2, 0.8], [322.7, -83.9, 1.57, 1.2, 0.8], [329.5, -58.4, 1.57, 1.7, 0.8],
  [446.9, -395.3, 2.08, 1.6], [461.8, 1124.1, 1.41, 1.9], [485.4, 757.6, 2.03, 1.4, 0.8], [499, 503.9, 2.9, 1.8],
  [538.5, 1246.3, 1.09, 2.2], [548, 764.4, 2.76, 1.3], [549.1, 538.1, 2.72, 1.6], [550.5, 447.2, 3.14, 1.4],
  [604.3, 499.1, 2.77, 2.2], [665.2, -439.3, 0.68, 1.6], [679.7, 635.8, 1.21, 2.2], [751.5, 213.7, 1.27, 1.9],
  [765.6, 820.7, 0.98, 1.7], [845.7, 1122.7, 2.53, 1.7], [849.2, 1030.8, 1.12, 1.4], [921.7, 1168.6, 1.05, 2],
  [923.7, -375.9, 1.93, 1.2], [963.3, -357.2, 0.53, 1.5], [971.7, 1179.6, 1.05, 1.7], [985, 708.9, 2.69, 1.6],
  [1019.8, -360.3, 1.57, 2], [1086.1, 210.5, 0.51, 1.3], [1099.4, 202.5, -1.06, 1.4], [1124.7, -888.4, 0.65, 1.4],
  [1138.9, -225.4, 0.34, 1.8], [1168.6, -75.8, 0.42, 1.9], [1169.2, 1379.8, 1.13, 1.3], [1171.2, -392.8, 0.38, 1.3],
  [1201.6, -201.6, 1.92, 1.7], [1207.9, 1440.4, 2.07, 2], [1248.2, -139.4, 0.35, 1.8], [1266.8, -677.7, 0.02, 2.2],
  [1267.9, -555.5, 0.15, 2], [1278.9, -61.6, 1.12, 1.4, 0.8], [1297.8, -527, 1.67, 1.7, 0.8],
  [1302.2, -579.8, 1.77, 1.5, 0.8], [1319.9, -644.6, 1.62, 2], [1320.6, -464.4, 0.75, 1.7, 0.8],
  [1343.8, -64.6, 0.03, 1.8, 0.8], [1350.8, -155, 1.93, 1.6], [1482.3, 1513.1, 1.95, 2.2],
  [1611.6, -154.1, 0.34, 1.2], [1677.3, -144.4, 1.17, 1.3], [1918.3, 1201, 1.34, 1.4],
  [2675.5, 2751.8, 1.05, 2.2],
]

// The clumps of one stand, thickest in the middle.
export function nettleBed(stand, clear = () => true) {
  const [x, z, turn = 0, long = 1.6, wide = .55] = stand, c = cos(turn), s = sin(turn), plants = []
  const rows = wide > .4 ? [-1, 0, 1] : [-.5, .5], step = .46
  for (const row of rows) for (let i = -ceil(long / step); i <= ceil(long / step); i++) {
    const h = k => hash(x * 7.3 + i, z * 3.1 + 5 * row, k)
    const u = (i + .5 * (row !== 0) + .5 * (h(61) - .5)) * step, w = row * wide * .72 + .22 * (h(62) - .5)
    const edge = hypot(u / long, .8 * w / wide)
    if (edge > 1 || h(63) > 1.35 - .6 * edge) continue
    const px = x + c * u - s * w, pz = z + s * u + c * w
    if (!clear(px, pz)) continue
    // Those in the middle have had the best of the light and stand highest.
    plants.push({ kind: 'nettle', x: px, z: pz, seed: h(64), yaw: 2 * PI * h(65), size: .78 + .34 * h(66) * (1 - .4 * edge) - .16 * edge, crop: 0 })
  }
  return plants
}

// Worked out the first time somebody comes near.
export function nettleBeds(ground, clear) {
  const beds = nettleStands.map(stand => ({ stand, plants: null }))
  return (x, z, r) => {
    const near = []
    for (const bed of beds) {
      const [a, b, , long = 1.6] = bed.stand
      if (hypot(a - x, b - z) > r + long + 1) continue
      if (!bed.plants) {
        bed.plants = nettleBed(bed.stand, clear)
        for (const p of bed.plants) p.y = ground(p.x, p.z)
      }
      for (const p of bed.plants) if (hypot(p.x - x, p.z - z) < r) near.push(p)
    }
    return near
  }
}

// Plantain keeps to the trodden margin, no farther than this from the path itself.
export const verge = .52
const cell = 24, spacing = 6.2
// `ways` gives the stretches of road and path around a place, `clear` says where
// the ground is free and `lived` how much it is trodden there, from 0 to 1.
// `grown` hears of each new patch, so that the grass can make room.
export function plantainSpots(ways, ground, clear = () => true, lived = () => 1, grown = () => {}) {
  const known = new Map()
  function corner(i, j) {
    const k = i * 4096 + j
    if (known.has(k)) return known.get(k)
    const found = []
    known.set(k, found)
    for (const w of ways((i + .5) * cell, (j + .5) * cell) ?? []) {
      if (w.stairs) continue
      const long = sqrt(w.d2), ux = w.dx / long, uz = w.dz / long, h = (n, m) => hash(w.x + .37 * n, w.z - .61 * n, m)
      for (let n = 0, count = floor(long / spacing + h(0, 41)); n < count; n++) {
        const t = long * (n + h(n, 42)) / count, side = h(n, 43) < .5 ? -1 : 1, off = .13 + .3 * h(n, 44)
        const at = (along, out) => [w.x + ux * (t + along) - uz * side * (w.width / 2 + out), w.z + uz * (t + along) + ux * side * (w.width / 2 + out)]
        const [x, z] = at(0, off)
        if (floor(x / cell) !== i || floor(z / cell) !== j || h(n, 45) > lived(x, z) || found.some(p => hypot(p.x - x, p.z - z) < 1.3)) continue
        const from = found.length
        for (let m = 0, more = 1 + floor(3.6 * h(n, 46)); m < more; m++) {
          // The others stand along the path, before and behind the first.
          const along = m ? (m % 2 ? 1 : -1) * (.24 * ceil(m / 2) + .1 * h(n, 47 + m)) : 0
          const [px, pz] = at(along, min(verge, off + .16 * (h(n, 52 + m) - .3)))
          if (!clear(px, pz)) continue
          found.push({ kind: 'plantain', x: px, z: pz, y: ground(px, pz), seed: h(n, 57 + m), yaw: 2 * PI * h(n, 62 + m), size: .72 + .42 * h(n, 67 + m), crop: 7 })
        }
        if (found.length > from) grown(found.slice(from))
      }
    }
    return found
  }
  return (x, z, r) => {
    const near = []
    for (let i = floor((x - r - 1) / cell); i * cell < x + r + 1; i++) for (let j = floor((z - r - 1) / cell); j * cell < z + r + 1; j++)
      for (const p of corner(i, j)) if (hypot(p.x - x, p.z - z) < r) near.push(p)
    return near
  }
}
