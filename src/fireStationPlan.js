// Fire station No. 144, Sadovaya 1 (OSM 172835750). Local +u runs west along
// the doors from the northeast corner, +w points out over the forecourt.
// Heights are metres above the asphalt at the doors. Positions were fitted to
// eight street panoramas of 2025 and checked against the satellite view.
import { sampler } from './paving.js'

export const fireStationId = 172835750
export const front = { x: 1322.1, z: -250.9, a: Math.atan2(-7.6, -19.3) }
export const base = 21.72
export const main = { length: 13.2, depth: 18.5 }
export const annex = { right: 20.6, depth: 10.2 }

const c = Math.cos(front.a), s = Math.sin(front.a)
export const stationPoint = (u, w) => [front.x + c * u - s * w, front.z + s * u + c * w]
export const stationCoords = (x, z) => {
  const dx = x - front.x, dz = z - front.z
  return [dx * c + dz * s, dz * c - dx * s]
}

// The slate gable covers the first bay. The second bay has a lean-to roof
// that meets the west slope a little above its eave.
export const ridge = { u: 6.5, y: 8.3 }
export const mainRoof = u => ridge.y - 0.56 * Math.abs(u - ridge.u)
export const annexRoof = u => 4.99 - 0.166 * (u - 12.76)

// Left, right, bottom and top of the openings seen from the forecourt.
export const doors = {
  old: [1.54, 5.35, 0, 2.38],
  first: [8.06, 11.55, 0, 3.17],
  second: [13.23, 18.14, 0, 3.6],
}
// The staff door faces the yard, on the west wall of the main block.
export const entrance = { near: -11.83, far: -13.12, step: 0.2, reach: 0.95 }

export const pavingLift = 0.061
// The forecourt runs down to Pionerskaya. Older asphalt covers the drive
// along the painted wall and the worn corner at the lane.
export const forecourt = [
  [[-0.2, 0], [20.5, 0], [20.6, 3.9], [-2.2, 3.9]],
  [[-2.2, 3.9], [20.6, 3.9], [20.9, 13.8], [21.2, 24.9], [13.9, 21.1], [5.6, 14.9], [-5.6, 6.4], [-4.8, 4.5]],
]
export const oldAsphalt = [
  [[20.5, 0], [20.5, -10.05], [25.35, -10.05], [25.8, -2], [25.8, 3.9], [20.6, 3.9]],
  [[20.6, 3.9], [25.8, 3.9], [25.5, 9], [24.5, 15.3], [20.9, 13.8]],
  [[20.9, 13.8], [24.5, 15.3], [26.4, 19.3], [24.6, 27.6], [21.2, 24.9]],
  [[26.4, 19.3], [28.4, 18.7], [32.9, 17.5], [33.3, 32], [24.6, 27.6]],
]
// The yard is level with the drive. A white kerb separates it from the
// garden, which lies behind the retaining wall two metres above the street.
export const yardLevel = 0.09
export const yard = [
  [[13.2, -10], [26.3, -10], [26.42, -12.8], [13.2, -12.8]],
  [[13.2, -12.8], [26.42, -12.8], [26.95, -17.6], [24.6, -18.6], [20.8, -19.8], [13.2, -19.2]],
]
export const gardenLevel = 0.26
export const garden = [
  [[-0.2, -18.4], [13.2, -18.4], [13.2, -22.5], [-0.2, -22.3]],
  [[13.2, -19.2], [20.8, -19.8], [20.8, -22.6], [13.2, -22.5]],
  [[20.8, -19.8], [24.6, -18.6], [24.6, -22.65], [20.8, -22.6]],
  [[24.6, -18.6], [26.95, -17.6], [27.45, -22.7], [24.6, -22.65]],
]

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

// Rough stone steps climb from the lane to the garden gate.
export const stair = { top: 26.5, near: -11.2, far: -12.5, risers: 9, rise: 0.127, run: 0.37 }
export const stairEnd = stair.top + stair.risers * stair.run
export const treadLevel = u =>
  yardLevel - stair.rise * Math.min(stair.risers, Math.max(0, Math.ceil((u - stair.top) / stair.run - 1e-9)))
export const landing = [[stairEnd, -11.1], [stairEnd, -12.6], [stairEnd + 1.7, -12.8], [stairEnd + 1.6, -11]]

// Foundation blocks hold up the yard. A low course beside the gate gives way
// to a full block, then the wall turns east above the street.
export const wallCorner = [27.5, -22.7]
export const westWall = [[26.5, -12.72], [26.98, -17.5], wallCorner]
export const southWall = [wallCorner, [-0.2, -22.4]]
export const lowCourse = 0.15, parapet = 0.75, wallTop = -0.04

export const gate = { hinge: [26.31, -11.2], latch: [26.36, -12.67], height: 1.95 }
// Position, height of the foot and height of the top.
export const fencePosts = [
  [26.8, -2.9, -0.1, 1.45], [26.8, -5.7, -0.1, 1.54], [26.75, -8.4, -0.1, 1.58], [...gate.hinge, -0.1, 1.99],
  [...gate.latch, -0.1, 2.03], [26.72, -17.55, lowCourse, 2.33], [27.05, -20.2, parapet, 2.44], [27.2, -22.6, wallTop, 2.55],
]
// The pipe rail along the lawn ends above the same slope.
export const railing = { u: -6.4, from: 1.75, step: -2.5, posts: 9, height: 0.95 }

// The third value is the height, the fourth the kind used by the forest.
export const trees = [
  // Young spruces planted on the bank beside the drive.
  [26.6, 9.7, 5, -1], [27.9, 10.6, 4, -2], [26.4, 8.3, 3.2, -1], [27, 6.7, 2.9, -2], [27.4, 5.2, 2.7, -1],
  [27.8, 3.3, 2.7, -2], [28.1, 1.5, 2.7, -1], [28.1, -0.2, 3, -2], [27.9, -3, 3.3, -1], [28.1, -4.9, 3.8, -2],
  [27.2, 11.4, 5.6, -3], [27.6, 8.6, 3.1, -3], [26.6, 7.2, 2.4, -2], [27.9, 5.9, 2.2, -3], [26.9, 4.2, 2.3, -3],
  [27.3, 2.4, 2.2, -1], [27.4, 0.6, 2.4, -3], [28.6, 0.9, 1.9, -2], [27.5, -1.6, 2.6, -1], [28.7, -2.2, 2.3, -3],
  [28.7, -4, 2.7, -1], [27.5, -5.9, 2.5, -3], [28.9, -6.3, 2.9, -2],
  // Birches and a pine at the head of the steps.
  [29.3, -8.2, 2.4, -2], [27.6, -7.9, 9.4, 0], [28.1, -9.2, 10.2, 1], [28, -10.7, 5.2, -4],
  // Spruces along the east wall.
  [-4.4, -3.2, 6.4, -1], [-3.6, -6, 7.2, -2], [-4, -8.8, 7.4, -1], [-3.9, -11.6, 6.6, -2],
  [-5.6, -4.7, 5.3, -3], [-2.8, -4.5, 4.4, -1], [-5.2, -7.4, 5.8, -2], [-2.7, -7.4, 4.9, -3], [-5.3, -10.3, 5.6, -1],
  [-2.8, -10.1, 4.7, -2], [-4.9, -2.1, 3.9, -3],
  // A broad tree in front of the house across Sadovaya.
  [38.2, 3.6, 11.5, 2],
  // Maples above the bend.
  [-18.2, -6.4, 15.8, 3], [-17.7, -9.6, 16.4, 2], [-16.6, -11.7, 14.3, 3], [-13.6, -8.6, 15.2, 2],
  [-11.2, -8.2, 13.6, 3], [-15.1, -13.6, 14.8, 2], [-13.8, -16, 13.9, 3], [-20.4, -12.9, 15.5, 2],
]
// These grow from the garden soil, above the graded terrain.
export const gardenTrees = [
  [23.3, -21, 10.4, 2], [10.9, -20.7, 4.7, -1], [7.8, -20.9, 5.3, -2], [4.6, -20.5, 4.4, -1], [1.7, -20.9, 5.1, -2],
]
export const flagpoles = [[15.4, -20.6], [17.1, -20.6], [18.8, -20.6]]
export const streetPole = [28.45, -21.5]
export const streetLamps = [[12.9, -23.6], [-13.9, -23.4]]
export const yieldSign = [29.4, 11.5]
// Loose fittings around the yard: u, w, their size along u and w, and the top.
export const chest = [13.62, -11.2, 0.74, 1.02, yardLevel + 1.01]
export const cabinet = [22.1, -20.9, 0.72, 0.5, gardenLevel + 0.94]
export const planters = flagpoles.map(([u, w]) => [u + 0.85, w - 0.4, 0.95, 0.42, gardenLevel + 0.26])
export const arbour = [[23.6, -18.95], [22.5, -21.9], [21.5, -20.35]]

// Cars in the 2025 panoramas: a derelict Niva by the lane, and a van and a
// hatchback in front of the boarded gate.
export const stationCars = [
  [...stationPoint(31.4, -15.6), -1.196, 0x4f373c, '4x4'],
  [...stationPoint(4.7, 6.5), 0.375, 0x25282d, 'van'],
  [...stationPoint(3.2, 2.7), 0.375 + Math.PI, 0x9da2a6, 'hatch'],
]
export const table = { u: 25.4, w: -20, length: 2.3, depth: 0.75, top: gardenLevel + 0.82 }

// Panoramas put Sadovaya and the side street two or three metres farther out
// than the map does, which leaves room for the bank and the retaining wall.
const lane = new Map([['1283.7,-242.6', [34.9, -21.8]], ['1286.6,-250.1', [34.9, -13.75]]])
export function pastFireStation(road) {
  const [line, ...meta] = road
  if (!line.some(p => lane.has(p.join()))) return road
  const moved = line.map(p => lane.has(p.join()) ? stationPoint(...lane.get(p.join())) : p)
  const [x, z] = line[0]
  if (x === 1283.7 && z === -242.6)
    return [[stationPoint(34.4, -26.6), stationPoint(24, -26.6), stationPoint(8, -26.5), ...line.slice(2)], ...meta]
  const i = line.findIndex(([X, Z]) => X === 1283.7 && Z === -242.6)
  if (i > 0) moved.splice(i, 0, stationPoint(34.4, -26.6))
  return [moved, ...meta]
}

const step = (u, w) => u >= main.length - 0.1 && u <= main.length + entrance.reach &&
  w <= entrance.near + 0.12 && w >= entrance.far - 0.12
export function fireStationFloor(x, z, ground) {
  if (x < 1276 || x > 1342 || z < -296 || z > -218) return ground
  const [u, w] = stationCoords(x, z)
  if (step(u, w)) return base + entrance.step
  // Start under the threshold, which bridges the edge of the yard.
  if (u >= stair.top - 0.25 && u <= stairEnd && w <= stair.near && w >= stair.far) return Math.max(ground, base + treadLevel(u))
  if (nearest(yard, u, w) < 1e-6) return base + yardLevel
  if (nearest(garden, u, w) < 1e-6) return base + gardenLevel
  if (nearest([...forecourt, ...oldAsphalt, landing], u, w) < 1e-6) return ground + pavingLift
  return ground
}

// Everything solid or paved. The mapped trees keep clear of a wider plot,
// where the individual trees have been placed from the photographs.
export function onFireStation(x, z, pad = 0) {
  if (x < 1276 || x > 1342 || z < -296 || z > -218) return false
  const [u, w] = stationCoords(x, z)
  if (u > -pad - 0.3 && u < main.length + pad + 0.3 && w < pad && w > -main.depth - pad) return true
  if (u > 0 && u < annex.right + pad + 0.3 && w < pad && w > -annex.depth - pad) return true
  return nearest([...forecourt, ...oldAsphalt, ...yard, ...garden, landing], u, w) < pad + 1e-6 ||
    (u > stair.top - pad && u < stairEnd + pad && w > stair.far - pad && w < stair.near + pad)
}
const plot = [[-9, 7], [-21.5, -4], [-21.5, -17], [-7, -22.6], [31, -23], [31, 15], [26.4, 19.3]]
// The forest tests every potential trunk. Reject distant trees before
// transforming coordinates or walking the station's irregular boundary.
const plotRadius = Math.max(...plot.map(([u, w]) => Math.hypot(u, w))) + 1e-6
export const fireStationPlot = (x, z) =>
  Math.abs(x - front.x) <= plotRadius && Math.abs(z - front.z) <= plotRadius &&
  outside(plot, ...stationCoords(x, z)) < 1e-6

// The strip of lawn beside the east wall is mown. The bank above Sadovaya has
// its own grass. Keep the general verge planting, with its saplings, off both.
export function stationGrounds(x, z) {
  const [u, w] = stationCoords(x, z)
  return (u > -6.3 && u < 0.5 && w > -16.5 && w < 4.6) || (u > 24 && u < 33.5 && w > -24 && w < 22)
}

const ease = t => {
  t = Math.min(1, Math.max(0, t))
  return t * t * (3 - 2 * t)
}
const mix = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t))
const apron = [[-1, -1], [20.6, -1], [20.6, 1.4], [-1, 1.4]]
const drive = [[20, 1], [20, -11], [26.6, -11], [26.6, 1]]
const lawn = [[-5.6, 0], [-5.6, -14.4], [1, -15.4], [1, 0]]
const steps = [[stair.top, stair.near], [stairEnd, stair.near], [stairEnd, stair.far], [stair.top, stair.far]]
// The bank beside the fence is level with the drive. Beyond the steps the
// grass falls from the first course to the foot of the corner.
const bankFoot = w => w > -9.2 ? mix(-0.62, -0.06, (w + 10.6) / 1.4) : mix(-1.55, -0.62, (w + 22.7) / 9.5)
// The survey is level across both streets where the map draws them. Carry each
// height out to the line in the photographs, so neither street tilts sideways.
const laneU = w => w > -21.8 ? 34.9 : w > -26.6 ? mix(34.4, 34.9, (w + 26.6) / 4.8) : mix(32.6, 34.4, (w + 37.6) / 11)
const mappedU = w => mix(32.7, 34.95, (w + 13.75) / 49.5)
const sideW = u => u > 8 ? mix(-26.5, -26.6, (u - 8) / 16) : mix(-23.2, -26.5, (u + 5.9) / 13.9)
const mappedW = u => u > 24.4 ? mix(-24.2, -21.8, (u - 24.4) / 8.3) : mix(-23.2, -24.2, (u + 5.9) / 30.3)
export function gradeFireStation(raw) {
  const n = Math.sqrt(raw.length), grid = 5600 / (n - 1), survey = sampler(raw.slice())
  for (let z = -292; z <= -208; z += grid)
    for (let x = 1268; x <= 1344; x += grid) {
      const [u, w] = stationCoords(x, z)
      const k = Math.round(((z + 2800) * n + x + 2800) / grid)
      let h = raw[k]
      const set = (level, weight) => { h += (100 * (base + level) - h) * weight }
      set(survey(...stationPoint(u, mappedW(u))) - base,
        ease(1 - (Math.abs(w - sideW(u)) - 4.4) / 6) * ease((u + 6) / 3) * ease((38 - u) / 4))
      set(survey(...stationPoint(mappedU(w), w)) - base,
        ease(1 - (Math.abs(u - laneU(w)) - 3.2) / 4) * ease((w + 38) / 5) * ease((16 - w) / 8))
      set(-pavingLift, ease(1 - (outside(apron, u, w) - 0.4) / 5))
      set(-0.03, ease(1 - (outside(lawn, u, w) - 0.2) / 4))
      set(mix(-pavingLift, yardLevel - pavingLift, -w / 10), ease(1 - (outside(drive, u, w) - 0.2) / 4.6))
      set(bankFoot(w), mix(1, 0, (u - 26.6) / 3.2) * ease((u - 24.4) / 2) * ease((w + 25.4) / 2.4) * ease((2 - w) / 4))
      // Keep the 4 m terrain grid below the treads at the foot of the steps.
      const over = Math.max(0, outside(steps, u, w) - 3) * 0.5
      h = Math.min(h, 100 * (base + treadLevel(u) - 0.1 + over))
      raw[k] = Math.round(h)
    }
}

const block = (u, w, width, depth) => [[-1, -1], [-1, 1], [1, 1], [1, -1]]
  .map(([a, b]) => stationPoint(u + a * width / 2, w + b * depth / 2))
// A strip along a line, as thick as the wall or fence standing on it.
const strip = ([u, w], [U, W], width) => {
  const length = Math.hypot(U - u, W - w), a = -(W - w) / length * width / 2, b = (U - u) / length * width / 2
  return [[u - a, w - b], [u + a, w + b], [U + a, W + b], [U - a, W - b]].map(p => stationPoint(...p))
}
export const openGate = [gate.hinge[0] - 1.38, gate.hinge[1] + 0.22]
export function fireStationObstacles() {
  const level = y => () => base + y
  const post = ([u, w], size = 0.28) => ({ ring: block(u, w, size, size) })
  const rail = railing.from + (railing.posts - 1) * railing.step
  const fence = fencePosts.map(([u, w]) => [u, w])
  return [
    { ring: strip(fence[0], fence[3], 0.06), top: level(1.5) },
    { ring: strip(fence[4], fence[5], 0.06), top: level(2) },
    { ring: strip(fence[5], fence[7], 0.06), top: level(2.3) },
    { ring: strip(gate.hinge, openGate, 0.06), top: level(gate.height) },
    { ring: strip(...southWall, 0.3), top: level(0.75) },
    { ring: strip(westWall[1], wallCorner, 0.44), top: level(parapet) },
    { ring: strip([railing.u, railing.from], [railing.u, rail], 0.07), height: railing.height },
    { ring: block(table.u, table.w, table.depth, table.length), top: level(table.top) },
    ...[chest, cabinet, ...planters].map(([u, w, width, depth, top]) => ({ ring: block(u, w, width, depth), top: level(top) })),
    ...[...trees, ...gardenTrees].filter(([, , h]) => h > 5.5).map(p => post(p, 0.32)),
    ...[...flagpoles, ...arbour, ...streetLamps, streetPole, yieldSign].map(p => post(p, 0.16)),
  ]
}
