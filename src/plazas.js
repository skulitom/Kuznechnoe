import { retailGround, retailFloor } from './retailPlan.js'
import { onFairPaving, fairLevel } from './fairPlan.js'

// Yubileynaya 8A. Positive depth runs from the brick frontage to the street.
export const mail = {
  id: 17857370,
  front: [1174.4, -178.9, Math.atan2(8.3, 21.3)],
  trees: [[-6.7, 19.8], [-11.1, 14.2], [9.9, 16.1], [12.1, 17.1], [9.84, 5.1]],
  sign: [1161.62, -160.7],
  stairs: [4.09, 4.83, 3.02, 4.82],
}
export const club = {
  x: 1102.54,
  z: -121.26,
  angle: Math.atan2(-8.52, -23.04),
  floor: 21.65,
  width: Math.hypot(23.04, 8.52),
}
// Metres in the hall's local frame. The upper flight sits below the
// canopy. The lower one spans the gap between the two mapped stairways.
// Each floor change includes a last riser onto the pavement below.
export const porch = {
  left: 4.03,
  right: 14.92,
  back: 1.35,
  front: 2.7,
  count: 3,
  top: club.floor,
  rise: 0.15,
}
export const terrace = {
  left: -6.07,
  right: 19.98,
  back: 9.8,
  front: 12.6,
  count: 4,
  top: 20.97,
  rise: 0.134,
}
export const terraceStart = porch.top - (porch.count + 1) * porch.rise
export const squareHeight = terrace.top - (terrace.count + 1) * terrace.rise
export const stairPlanters = [
  [-6.5, 11.98],
  [20.41, 11.98],
]
export const squareTrees = [
  [-9.3, 12.2, 10.8],
  [-12.2, 10.2, 9.2],
  [-7.8, 5.3, 10.2],
  [27.05, 4.8, 10.9],
  [27.3, -2.2, 11.5],
  [27.46, -10.1, 12.6],
  [21.43, 44.8, 11.53],
  [26.63, 44.95, 12.46],
  [-2.95, 44.87, 11.5],
  [-8.82, 45.1, 12.2],
  [-16.18, 45.26, 13.2],
  [-11.25, 24.66, 11.92],
  [-8.43, 26.1, 12.58],
  // Roadside grove between the kindergarten and the northbound lane.
  [14.12, 56.24, 12.2],
  [14.64, 61.72, 13.9],
  [13.79, 69.53, 11.4],
  [14.48, 74.22, 12.8],
  [20.87, 55.68, 12.5],
  [23.16, 55.15, 14.6],
  [26.91, 56.74, 10.6],
  [31.45, 55.82, 11.7],
  [33.18, 56.13, 10.64],
  [14.07, 78.16, 11.47],
  [5.64, 58.08, 7.8],
  [4.77, 63.28, 8.4],
]
// Approximate trunk locations along the narrow strip behind the hall.
export const hallBirches = [
  [23.83, -41.63, 12.7],
  [22.84, -42.72, 14.28],
  [21.48, -41.74, 11.2],
  [19.34, -42.46, 15.3],
  [17.07, -43.16, 13.68],
  [15.62, -42.43, 14.62],
  [12.63, -41.73, 15.81],
  [11.75, -43.6, 12.9],
  [9.49, -42.56, 14.32],
  [7.03, -42.93, 13.44],
  [4.58, -41.51, 13.76],
  [2.3, -42.7, 15.21],
  [0.74, -41.68, 12.26],
]
export const hallSign = [33.69, -28.83]
export const bustCentre = [8.43, 30.58]
// The two paths run from the corners of the lower apron to the
// pavement on Yubileynaya, with a narrower tiled spur to the plinth.
export const island = {
  back: 24.45,
  front: 40.7,
  left: 3.3,
  right: 14.45,
  path: 2.36,
  drift: 0.61,
  crossStart: 28.9,
  crossEnd: 32.13,
  spur: 1.75,
}
export const islandEdge = (u, w) => u - (island.drift * (w - island.back)) / (island.front - island.back)
export function onIslandPath(u, w) {
  const { back, front, left, right, path, crossStart, crossEnd, spur } = island
  if (w < back || w > front) return false
  const a = islandEdge(left, w),
    b = islandEdge(right, w)
  return (
    u >= a - path &&
    u <= b + path &&
    (u <= a ||
      u >= b ||
      (w >= crossStart && w <= crossEnd) ||
      (w > crossEnd && Math.abs(u - bustCentre[0]) <= spur))
  )
}

// The coarse terrain put the bust well below the foot of the staircase
// in the long-lens view. Ease the drop into the side walks and leave the
// road and the lower riser untouched. Values in metres are estimates.
export function gradeSquare(grid) {
  const size = Math.sqrt(grid.length),
    step = 5600 / (size - 1)
  const ease = (x) => {
    x = Math.min(1, Math.max(0, x))
    return x * x * (3 - 2 * x)
  }
  for (let j = Math.ceil((2800 - 175) / step); j <= (2800 - 128) / step; j++)
    for (let i = Math.ceil((2800 + 1078) / step); i <= (2800 + 1128) / step; i++) {
      const [u, w] = planCoordinates(club, i * step - 2800, j * step - 2800)
      const blend = ease((w - 18) / 5) * ease((42 - w) / 6) * ease((u + 8) / 10) * ease((26 - u) / 11)
      if (!blend) continue
      const h = 20.06 - 0.066 * (w - 18) - 0.039 * Math.max(0, w - 31) + 0.013 * (u - bustCentre[0])
      const k = j * size + i
      grid[k] = Math.round(grid[k] + (100 * h - grid[k]) * blend)
    }
}
// A break between the two planted strips lets pedestrians cross to
// the avenue. Low concrete half-spheres guard the mouths of both paths.
export const opening = [-1.4, 18.1]
export const bollards = [
  [0, 42.97],
  [1.83, 43.21],
  [3.68, 43.16],
  [13.25, 43.19],
  [15.05, 43.07],
  [16.91, 43.22],
]
export const speedSign = [28.39, 45.62]
export const cornerSign = [34.4, 40.02]
export const serviceCover = [23.53, 32.85]
// The shelter is open on the playground side. These three edges
// are shared by the timber panels and the walker's collision shapes.
export const shelter = { near: 58.6, far: 68.3, lane: 16.32, yard: 20.52 }
export const yardFence = [
  [15.4, 57.33, 34.68, 57.33],
  [15.4, 57.33, 15.4, 75.52],
]
// The kindergarten fence continues from the last playground post. Pass
// between the lamp and the limewashed trunks, returning to the verge
// before the hedge starts.
export const playPath = [
  [15.38, 52.6], [16.36, 53.87], [17.23, 54.64], [18.14, 54.9], [19.02, 54.79], [20.73, 54.18],
  [23.16, 53.93], [25.36, 54.13], [28.44, 54.61], [31.6, 54.56],
  [34.18, 54.19], [35.82, 53.55], [37.05, 52.58],
].map(([u, w]) => clubPoint(u, w))
// Estimated from the glimpses either side of the blue and green shelter.
// The little gabled house has two open ends. Leave both routes through it clear.
export const playHouse = { u: 30.3, w: 61.25, halfWidth: 1.17, halfDepth: 1.06 }
export const climbingFrame = { u: 19.42, w: 72.96, halfWidth: 1.38, halfDepth: 0.52 }
export function shelterFloor(height) {
  return height(...clubPoint(shelter.yard, shelter.far)) + 0.09
}
export const seats = [
  [16.36, 27.56],
  [16.45, 24.98],
]
// The litter bin outside the last pair of doors of the hall.
export const hallBin = [11.54, 0.25]
export const pots = [
  [8.46, 40.45],
  [4.71, 30.51],
  [12.63, 30.51],
  [13.48, 25.34],
  [17.97, 43.39],
  [28.7, 43.06],
]
export function clubPoint(u, w) {
  const c = Math.cos(club.angle),
    s = Math.sin(club.angle)
  return [club.x + c * u - s * w, club.z + s * u + c * w]
}
// The fir stands to the right of the hall doors on the upper terrace.
export const firSite = { u: 16.6, w: 6.2, radius: 3.1 }
export const [firX, firZ] = clubPoint(firSite.u, firSite.w)
export function treeVisit(slot = 0) {
  const [x, z] = clubPoint(12.4 + slot * 1.45, 21.7)
  const [aimX, aimZ] = clubPoint(firSite.u - 1, firSite.w)
  return { x, z, yaw: Math.atan2(x - aimX, z - aimZ), pitch: -.28, fov: 56 }
}
export function squareObstacles() {
  const rings = []
  function add(u, w, a, b, height) {
    rings.push({ height, ring: [
      clubPoint(u - a, w - b),
      clubPoint(u + a, w - b),
      clubPoint(u + a, w + b),
      clubPoint(u - a, w + b),
    ] })
  }
  for (const [u, w] of pots) add(u, w, 0.39, 0.39)
  add(...serviceCover, 0.94, 0.81)
  const { near, far, lane, yard } = shelter
  add(lane, (near + far) / 2, 0.06, (far - near) / 2)
  for (const w of [near, far]) add((lane + yard) / 2, w, (yard - lane) / 2, 0.06)
  add(yard, (near + far) / 2, 0.055, 0.055)
  for (const { u, w, halfWidth, halfDepth } of [playHouse, climbingFrame]) {
    for (const side of [-1, 1]) add(u + side * halfWidth, w, 0.064, halfDepth + 0.054)
  }
  for (const [u, w, v, t] of yardFence)
    add((u + v) / 2, (w + t) / 2, Math.abs(v - u) / 2 + 0.036, Math.abs(t - w) / 2 + 0.036, 1.66)
  for (const [u] of stairPlanters) add(u, 11.22, 0.42, 1.43)
  for (const u of [porch.left - 0.28, porch.right + 0.28]) add(u, 2.02, 0.27, 0.68)
  add(-6.82, 6.25, 0.14, 3.56)
  add(11.54, 0.25, 0.225, 0.18)
  add(...bustCentre, 0.54, 0.51)
  return rings
}
export function stepSurface(f, i) {
  const run = (f.front - f.back) / f.count
  return { start: f.back + i * run, end: f.back + (i + 1) * run, y: f.top - (i + 1) * f.rise }
}
export function terraceLevel(w) {
  return terraceStart + ((terrace.top - terraceStart) * (w - porch.front)) / (terrace.back - porch.front)
}
export function squareLevel(w, ground) {
  // Join the common bottom riser to the modelled slope of the lane.
  const t = Math.min(1, Math.max(0, (w - terrace.front) / 1.8))
  return squareHeight + t * (ground + 0.103 - squareHeight)
}
function stairLevel(f, u, w) {
  if (u < f.left || u > f.right || w <= f.back) return f.top
  const k = Math.ceil(((w - f.back) * f.count) / (f.front - f.back))
  return f.top - Math.min(k, f.count) * f.rise
}

export const depot = { x: 802.725, z: 1070.125, angle: Math.atan2(17.7, 12.5) }
// Local to the timber station. Both porches are repeated on opposite
// faces. Share tread limits with the model so they work from either side.
export const stationPaving = [
  [-10.1, -7.84, 13.1, 10.46],
  [-12.5, 10.46, 17.5, 15.23],
]
export const stationTreads = []
for (const sign of [-1, 1]) {
  for (let i = 0; i < 4; i++) {
    const h = 0.68 - i * 0.137
    stationTreads.push(
      { u: -2.97 * sign, w: (4.65 + i * 0.34) * sign, width: 3.69, depth: 1.26, h },
      { u: (6 + i * 0.32) * sign, w: 0.13 * sign, width: 1.05, depth: 2.94, h },
    )
  }
}

export function planCoordinates(site, x, z) {
  const c = Math.cos(site.angle),
    s = Math.sin(site.angle)
  return [(x - site.x) * c + (z - site.z) * s, (z - site.z) * c - (x - site.x) * s]
}

// Existing approaches and the space between the building and the tracks
// are paved. Keep trees and verge growth off the two forecourts.
export function onPlaza(x, z) {
  if (onFairPaving(x, z) || retailGround(x,z)) return true
  // School grounds, the corner shop and the pedestrian islands on the square.
  if (x > 986 && x < 1048 && z > -438 && z < -372) return true
  if (x > 1217 && x < 1258 && z > -154 && z < -125) return true
  if (x > 1057 && x < 1081 && z > -180 && z < -147) return true
  // Paved strip at No. 7, from the grocer past the pharmacy steps.
  if (x > 1143 && x < 1196 && z > -149 && z < -123) {
    const offset = z + 143.2 - (x - 1144.1) * 19.2 / 50.5
    if (offset > -4.1 && offset < .48) return true
  }
  if (Math.abs(x - 1100) < 50 && Math.abs(z + 132) < 75) {
    const [u, w] = planCoordinates(club, x, z)
    // Keep generated pines out of the nursery's entrance and sand pads.
    if (w > 54 && w < 79.5 && u > 13 && u < 37) return true
    if (u > 24.3 && u < 29.8 && w < 0 && w > -39.3) return true
    if (u > -11 && u < 30 && w > -2 && w < 18) return true
    if (u > -4 && u < 34 && w >= 18 && w < 47) return true
  }
  if (Math.abs(x - depot.x) < 27 && Math.abs(z - depot.z) < 27) {
    const [u, w] = planCoordinates(depot, x, z)
    if (u > -13 && u < 19 && w > -10 && w < 18) return true
  }
  return false
}

export function walkingLevel(x, z, ground, height) {
  if (Math.abs(x - 1100) < 39 && Math.abs(z + 136) < 61) {
    const [u, w] = planCoordinates(club, x, z)
    if (height && u >= shelter.lane && u <= shelter.yard && w >= shelter.near && w <= shelter.far) {
      const seat =
        Math.abs(u - shelter.yard + 0.64) < 0.19 &&
        Math.min(w - shelter.near, shelter.far - w, Math.abs(w - (shelter.near + shelter.far) / 2)) > 0.16
      return shelterFloor(height) + (seat ? 0.432 : 0)
    }
    if (u >= club.width && u <= club.width + 1.41 && Math.abs(w + 28.74) < 1.22) return club.floor + 0.028
    if (u >= club.width && u <= 29.55 && w >= -38.94 && w <= -10.84) return ground + 0.064
    if (w >= 0 && w <= porch.front && u >= 0 && u <= club.width) return stairLevel(porch, u, w)
    if (w >= 0 && w < porch.front && u >= -6.8 && u < 0)
      return 20.81 + ((terraceStart - 20.81) * w) / porch.front
    if (w >= porch.front && w <= terrace.back && u >= -6.8 && u <= 24.57) return terraceLevel(w)
    if (w > terrace.back && w <= terrace.front && u >= -6.9 && u <= 20.82) return stairLevel(terrace, u, w)
    if (w > terrace.front && w <= 18.45 && u >= -6.9 && u <= 20.82) return squareLevel(w, ground)
    if (Math.abs(u - bustCentre[0]) < 0.97 && Math.abs(w - bustCentre[1]) < 0.91)
      return (height ? height(...clubPoint(...bustCentre)) : ground) + 0.284
    if (w > 18.45 && w <= 24.45 && u >= -0.75 && u <= 17.95) return ground + 0.103
    for (const [a, b] of seats) {
      if (Math.abs(a - u) < 0.265 && Math.abs(b - w) < 0.94) return ground + 0.548
    }
    if (onIslandPath(u, w)) return ground + 0.103
    if (w >= island.front && w <= 46.68 && u >= opening[0] && u <= opening[1]) {
      for (const [x, z] of bollards) {
        const r2 = (u - x) ** 2 + (w - z) ** 2
        if (r2 < 0.09) return ground + 0.096 + 0.79 * Math.sqrt(0.09 - r2)
      }
      return ground + 0.096
    }
    if (w > 40.19 && w < 43.04 && u > -26 && u < 35) return ground + 0.079
  }
  if (Math.abs(x - depot.x) < 24 && Math.abs(z - depot.z) < 24) {
    const [u, w] = planCoordinates(depot, x, z)
    for (const step of stationTreads) {
      if (Math.abs(u - step.u) <= step.width / 2 && Math.abs(w - step.w) <= step.depth / 2)
        return ground + step.h
    }
    for (const [left, back, right, front] of stationPaving)
      if (u >= left && u <= right && w >= back && w <= front) return ground + 0.114
  }
  return fairLevel(x, z, retailFloor(x,z,ground))
}
