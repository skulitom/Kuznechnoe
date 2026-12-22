// Settlement hospital, Gagarina 2А (OSM 166152625). Local +u runs west along
// the street front from its east corner, +w points out over the forecourt.
// Bays, doors and the split ground level follow the 2019 and 2025 street
// panoramas. The roof notches and paved outlines follow the satellite view.
export const hospitalId = 166152625
// The mapped outline southwest of the hospital is a fence around a small hut.
export const hospitalYardId = 166152617
export const front = { x: 1006.7, z: 121, a: Math.atan2(20.6, 77.2) + Math.PI, length: 79.9, depth: 14.7 }
export const bays = 24
export const bay = front.length / bays
export const storey = 3.3
export const groundFloor = 33.68

const c = Math.cos(front.a), s = Math.sin(front.a)
export const hospitalPoint = (u, w) => [front.x + c * u - s * w, front.z + s * u + c * w]
export const hospitalCoords = (x, z) => {
  const dx = x - front.x, dz = z - front.z
  return [dx * c + dz * s, dz * c - dx * s]
}

// Convex pieces. The patients' forecourt is one flat plane falling gently to
// the east. The service court beyond the retaining wall lies two metres lower.
export const retaining = [[40.6, 0], [42.165, 9]]
export const forecourt = [
  [[-1.5, 0], [40.6, 0], [42.165, 9], [-1.5, 9]],
  [[0, 9], [25, 9], [20.5, 15], [18.5, 17], [5.2, 17], [3.2, 14]],
]
// Beyond the level part, the mouth of the drive follows the hill.
export const throat = [[5.2, 17], [18.5, 17], [13.4, 22], [8.9, 22]]
export const serviceCourt = [
  [[40.6, 0], [60.6, 0], [61.5, 14], [44.5, 14], [42.165, 9]],
  [[44.5, 14], [61.5, 14], [62, 22.2], [47.5, 28.5]],
]
export const rearApron = [[3, -25], [13, -25], [15.6, -14.7], [3, -14.7]]
export const pavingLift = 0.061
export const forecourtLevel = u => 33.42 + 0.0125 * (u - 38)
export const courtLevel = 31.3
export const bermLevel = 32.7

// Distance to a convex outline, zero inside.
export function outside(ring, u, w) {
  let gap = Infinity, side = 0, within = true
  for (let i = 0; i < ring.length; i++) {
    const [a, b] = ring[i], [A, B] = ring[(i + 1) % ring.length]
    const du = A - a, dw = B - b
    const turn = Math.sign(du * (w - b) - dw * (u - a))
    if (turn && side && turn !== side) within = false
    side ||= turn
    const t = Math.min(1, Math.max(0, ((u - a) * du + (w - b) * dw) / (du * du + dw * dw)))
    gap = Math.min(gap, Math.hypot(u - a - t * du, w - b - t * dw))
  }
  return within ? 0 : gap
}
const nearest = (rings, u, w) => Math.min(...rings.map(ring => outside(ring, u, w)))

// Each landing meets a door. Risers continue down to the paving or the bank.
const eastRise = (groundFloor - 0.02 - forecourtLevel(1.2) - pavingLift) / 4
export const porches = [
  { left: 0.4, right: 2.05, landing: 1.25, top: groundFloor - 0.02, rise: eastRise, treads: 3, run: 0.3 },
  { left: 37.95, right: 40.3, landing: 1.72, top: groundFloor - 0.04, rise: 0.14, treads: 0, run: 0 },
  { left: front.length - 2.05, right: front.length - 0.4, landing: 1.4, top: groundFloor - 0.02, rise: 0.16, treads: 5, run: 0.3 },
]
export function porchLevel(p, w) {
  if (w <= p.landing) return p.top
  return p.top - p.rise * Math.min(p.treads, Math.ceil((w - p.landing) / p.run))
}

export const lampPole = [32.6, 10.2]
// Birches on the bank between the service court and the west door.
export const birches = [
  [63.3, 4.9, 11.2], [65.2, 7.6, 12.6], [66.8, 4.6, 10.4], [69.3, 6.5, 12.1],
  [71.6, 4.8, 9.8], [73.2, 8.1, 11.7], [64.1, 11.4, 10.7], [69.9, 10.6, 9.6],
]
// Clipped spirea behind the kerbs, open at the drive from Gagarina.
export const hedges = [
  [[40.6, 10.35], [26.2, 10.35]],
  [[25.7, 11.3], [21.5, 16.4], [16.8, 21.6]],
  [[6.3, 21.3], [2, 14.7], [-1.4, 10.6], [-2.9, 8.2], [-2.9, 0.4]],
]

export function hospitalFloor(x, z, ground) {
  if (x < 915 || x > 1022 || z < 68 || z > 152) return ground
  const [u, w] = hospitalCoords(x, z)
  for (const p of porches)
    if (u >= p.left && u <= p.right && w >= -0.2 && w <= p.landing + p.treads * p.run) return porchLevel(p, w)
  if (nearest(forecourt, u, w) < 1e-6) return forecourtLevel(u) + pavingLift
  if (nearest([...serviceCourt, rearApron, throat], u, w) < 1e-6) return ground + pavingLift
  return ground
}

export function onHospital(x, z, pad = 0) {
  if (x < 862 || x > 1022 || z < 66 || z > 164) return false
  const [u, w] = hospitalCoords(x, z)
  if (u > -pad - 0.5 && u < front.length + pad + 0.5 && w < pad && w > -front.depth - pad) return true
  return nearest([...forecourt, ...serviceCourt, rearApron, throat, fencedYard], u, w) < pad + 1e-6 ||
    porches.some(p => u > p.left - pad && u < p.right + pad && w > 0 && w < p.landing + p.treads * p.run + pad)
}

const ease = t => {
  t = Math.min(1, Math.max(0, t))
  return t * t * (3 - 2 * t)
}
// Extend the low ground beneath the forecourt slab, so the 4 m terrain grid
// turns the corner behind the retaining wall instead of in front of it.
const lowGround = [
  [[35.6, -6], [60.6, -6], [60.6, 5.5], [35.6, 5.5]],
  [[43.4, 5], [60.6, 5], [61.5, 14], [44.9, 14]],
]
// The far end eases into Gagarina instead of making a hump in the street.
const courtDrive = [[[44.9, 14], [61.5, 14], [61.7, 18], [46, 21]]]
const bank = [[[64.6, -6], [81, -6], [81, 6.4], [64.6, 6.4]]]
export function gradeHospital(raw) {
  const n = Math.sqrt(raw.length), step = 5600 / (n - 1)
  for (let z = 60; z <= 160; z += step)
    for (let x = 904; x <= 1044; x += step) {
      const [u, w] = hospitalCoords(x, z)
      const k = Math.round(((z + 2800) * n + x + 2800) / step)
      let h = raw[k]
      h += (100 * forecourtLevel(u) - h) * ease(1 - (nearest(forecourt, u, w) - 4.6) / 5.5)
      h += (100 * bermLevel - h) * ease(1 - (nearest(bank, u, w) - 0.8) / 6.5)
      h += (100 * courtLevel - h) * ease(1 - (nearest(courtDrive, u, w) - 0.8) / 12)
      h += (100 * courtLevel - h) * ease(1 - (nearest(lowGround, u, w) - 0.8) / 3.5)
      raw[k] = Math.round(h)
    }
}

// The enclosure keeps its mapped outline. The hut and gate are approximate.
const yardCorners = [[871.4, 146.2], [894.5, 152.6], [898.5, 138.2], [875.4, 131.8]]
export const fencedYard = yardCorners.map(p => hospitalCoords(...p))
export const yardHut = { x: 885.1, z: 144.6, w: 7.4, d: 4.5, a: Math.atan2(6.4, 23.1) }

const box = (u, w, width, depth) => [[-1, -1], [-1, 1], [1, 1], [1, -1]]
  .map(([a, b]) => hospitalPoint(u + a * width / 2, w + b * depth / 2))
export const railHeight = 1.2
export function hospitalObstacles() {
  const [[a, b], [A, B]] = retaining
  const top = groundFloor + railHeight
  return [
    // A parapet with a handrail above, sitting on the edge of the slab.
    { ring: [[a, b], [a + 0.42, b], [A + 0.42, B + 0.2], [A, B + 0.2]].map(p => hospitalPoint(...p)), top: () => top },
    { ring: box(0.19, 0.52, 0.38, 1.04) },
    { ring: box(front.length - 0.19, 0.52, 0.38, 1.04) },
    { ring: box(...lampPole, 0.28, 0.28) },
    ...birches.map(([u, w]) => ({ ring: box(u, w, 0.28, 0.28) })),
  ]
}
