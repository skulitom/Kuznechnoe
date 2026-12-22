// Priozerskoye Shosse between the bus stop and the southern hill: No. 10 (OSM
// 136895476), the empty house north of it, the gabion wall opposite and the
// growth on both verges. Measured in the 2025 street panoramas. The camera by
// No. 10 stands ten metres off its recorded place, so the wall may be a few
// metres out along the road. The empty house is not in OpenStreetMap. Its
// outline is an estimate from the map under the panorama.
import { sampler } from './paving.js'

export const hallId = 136895476

const site = (x, z, dx, dz, length, depth, base) => {
  const a = Math.atan2(dz, dx), c = Math.cos(a), s = Math.sin(a)
  return {
    x, z, a, length, depth, base,
    at: (u, w) => [x + c * u - s * w, z + s * u + c * w],
    from: (X, Z) => [(X - x) * c + (Z - z) * s, (Z - z) * c - (X - x) * s],
  }
}
// +u runs along the front, left to right for a visitor facing it. +w points out.
export const hall = { ...site(30, -45.2, 0.6035, 0.7974, 37.65, 12.5, 26.55), eaves: 8.7, ridge: 10.5, lap: 0.55 }
// The empty house is a U around a yard that faces No. 10.
export const empty = { ...site(24.1, -81.6, 0.6646, 0.7472, 21.8, 21.4, 25.7), eaves: 3.4 }
const wing = (u, w, turn, length, depth, ridge) => {
  const [x, z] = empty.at(u, w), a = empty.a + turn
  return { ...site(x, z, Math.cos(a), Math.sin(a), length, depth, empty.base), eaves: empty.eaves, ridge, lap: 0.4 }
}
export const wings = [
  wing(0, 0, 0, 21.8, 5.6, 5.3), wing(0, -14.2, 0, 18.2, 7.2, 5.4), wing(0, -17.8, Math.PI / 2, 15, 10.8, 5.2),
]
// The lane by the north end of No. 10 and the path from it to the garages.
export const lane = [[17.9, -40.2], [23.7, -44.8], [31, -50.6], [37.6, -55.9]]
export const path = [[36.8, -55.3], [48.1, -59.8], [58.6, -67.2], [69.3, -74.1], [73.2, -76.6]]
export const parking = [38.6, -52.9]

// Openings as left, right, sill and head. Rooms on three floors fill the north
// end of No. 10. The gym has one row of tall windows, high above the ground.
export const hallWindows = [
  [8.2, 9.35, 3.75, 5.15, 'slim'], [8.2, 9.35, 6.6, 8, 'slim'],
  [11.3, 12.95, 1, 2.35, 'room'], [11.3, 12.95, 3.7, 5.1, 'room'], [11.3, 12.95, 6.6, 8.05, 'room'], [14.6, 15.2, 7.05, 7.65, 'vent'],
  ...[16.1, 20.55, 25, 29.45, 33.9].map(u => [u, u + 2.35, 3.6, 6.1, 'gym']),
]
export const hallDoor = [5.9, 7.05, 0.05, 2.45]
// No photograph shows the far side or the ends. They repeat the same rows.
export const hallBack = [
  ...[1.6, 6.05, 10.5, 14.95, 19.4].map(u => [u, u + 2.35, 3.6, 6.1, 'gym']),
  ...[24.6, 29.6, 34].flatMap(u => [[u, u + 1.65, 1, 2.35, 'room'], [u, u + 1.65, 3.7, 5.1, 'room'], [u, u + 1.65, 6.6, 8.05, 'room']]),
]
export const emptyOpenings = length => Array.from({ length: Math.round((length - 1.8) / 3.1) }, (_, i) => [1.4 + i * 3.1, 2.55 + i * 3.1, 0.95, 2.6])

// Distances run northwest from the bend by No. 10, offsets to the northeast.
export const bend = [30.9, -21.17]
export const beside = (s, o) => [bend[0] - 0.5635 * s + 0.826 * o, bend[1] - 0.826 * s - 0.5635 * o]
export const alongside = (x, z) => [-0.5635 * (x - bend[0]) - 0.826 * (z - bend[1]), 0.826 * (x - bend[0]) - 0.5635 * (z - bend[1])]
// The wall with a return towards the road at each end, and the gravel before it.
export const gabions = [beside(5, -9.4), beside(5, -12.5), beside(46, -12.5), beside(46, -7.2)]
export const layby = { from: 3.5, to: 46, offset: -7.7, width: 9.4 }
// The steel rail stands on the lake side of the dip, where the bank is steep.
export const rail = { from: 812, to: 852, offset: 4.6 }

const { max, min, abs, hypot, ceil } = Math
const rect = (place, pad = 0) => [[-pad, pad], [place.length + pad, pad], [place.length + pad, -place.depth - pad], [-pad, -place.depth - pad]]
const gapTo = (place, x, z) => {
  const [u, w] = place.from(x, z)
  return hypot(max(-u, 0, u - place.length), max(w, 0, -place.depth - w))
}
const toLine = (line, x, z) => min(...line.slice(1).map(([X, Z], i) => {
  const [a, b] = line[i], t = min(1, max(0, ((x - a) * (X - a) + (z - b) * (Z - b)) / ((X - a) ** 2 + (Z - b) ** 2 || 1)))
  return hypot(x - a - t * (X - a), z - b - t * (Z - b))
}))
export const nearPineRoad = (x, z) => x > -45 && x < 85 && z > -110 && z < 20
export function onPineRoad(x, z, pad = 0) {
  if (!nearPineRoad(x, z)) return false
  if (min(gapTo(hall, x, z), gapTo(empty, x, z)) < 0.6 + pad) return true
  if (toLine(lane, x, z) < 2.1 + pad || toLine(path, x, z) < 0.7 + pad) return true
  const [s, o] = alongside(x, z)
  return s > layby.from - 1 - pad && s < layby.to + 1 + pad && o > -13 - pad && o < -2
}

const ease = t => {
  t = min(1, max(0, t))
  return t * t * (3 - 2 * t)
}
// Level the lay-by with the road and the ground under the two houses.
export function gradePineRoad(raw) {
  const n = Math.sqrt(raw.length), grid = 5600 / (n - 1), survey = sampler(raw.slice())
  for (let z = -108; z <= 12; z += grid)
    for (let x = -44; x <= 84; x += grid) {
      const k = Math.round(((z + 2800) * n + x + 2800) / grid)
      let h = survey(x, z)
      const [s, o] = alongside(x, z)
      const stand = ease((o + 17.6) / 3.8) * ease((-2 - o) / 2) * ease((s + 2) / 5) * ease((52 - s) / 5)
      h += (survey(...beside(s, -3)) - 0.03 - h) * stand
      for (const place of [hall, empty]) {
        const [, w] = place.from(x, z)
        const level = place.base - 0.04 + (place === hall ? 0.034 : 0.01) * min(0, max(w, -place.depth))
        h += (level - h) * ease(1 - (gapTo(place, x, z) - 1.4) / 5) * ease((abs(o) - 4) / 3)
      }
      raw[k] = Math.round(h * 100)
    }
}

// Rows of young growth. Each has its side, the distances along the mapped road,
// the nearest and farthest offset, the spacing, the height and the kinds of tree.
const maple = [2, 3, 2, 3, 1], mixed = [1, 2, 3, 1], pine = [-4, -3, -2, 1]
const rows = [
  // Green walls opposite No. 10 and south of it.
  [-1, 985, 1078, 7.5, 13, 1.9, 5.5, 11, maple], [-1, 1085, 1128, 15, 21, 1.9, 8, 14, mixed], [-1, 1130, 1183, 8.5, 18, 1.5, 8, 14, maple],
  // Young maples between the empty house, the lane and No. 8A.
  [1, 1140, 1180, 7.5, 20, 1.15, 7, 13, maple], [1, 1108, 1140, 7.5, 15, 2.6, 8, 15, mixed], [1, 1000, 1056, 8.5, 18, 1.35, 7, 12, maple],
  // Willows in the hollow by No. 6A and pines above the garages.
  [1, 905, 962, 9.5, 17, 3.1, 5, 8, [3, 2]], [-1, 905, 985, 9, 20, 3.4, 13, 19, pine],
  // The dip before the hill is wooded on both sides.
  [1, 800, 868, 7.5, 16, 1.7, 7, 13, mixed], [-1, 800, 872, 7.5, 16, 1.9, 8, 15, mixed],
]
const thickets = [
  [-1, 985, 1080, 5.6, 8.4, 0.95, 1.7, 3.3], [-1, 1130, 1180, 7, 10, 2.2, 1, 2], [1, 1000, 1058, 7, 10, 1.25, 1.4, 2.9],
  [1, 1112, 1178, 7.5, 13, 1.8, 1, 2.2], [1, 905, 965, 7.5, 14, 1.35, 1.8, 3.6], [1, 800, 868, 5.7, 9.5, 1.15, 1.5, 3], [-1, 800, 868, 6, 9.5, 1.4, 1.2, 2.6],
]
export const frontTrees = [[43.6, -16.6, 11.5, 1], [25.2, -56.4, 9.6, 2], [19.6, -59.4, 15.5, 1], [16.2, -68.2, 17, -4]]

// The mapped road, measured from its southern end.
export function pineRoad(roads) {
  const line = roads.find(([p]) => p[0][0] === 577 && p[0][1] === 832.4)?.[0]
  if (!line) return null
  const marks = [0]
  for (let i = 1; i < line.length; i++) marks.push(marks[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  // Offsets are positive to the northeast, towards the houses.
  const at = (d, o = 0) => {
    let i = 1
    while (i < line.length - 1 && marks[i] < d) i++
    const [x, z] = line[i - 1], [X, Z] = line[i], run = marks[i] - marks[i - 1], t = (d - marks[i - 1]) / run
    return [x + (X - x) * t - (Z - z) / run * o, z + (Z - z) * t + (X - x) / run * o]
  }
  return { line, at }
}

export function growth(data) {
  const road = pineRoad(data.roads)
  if (!road) return { trees: [], bushes: [] }
  let seed = 4021
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const homes = data.buildings.map(([, ring]) => ring).filter(ring => ring.some(([x, z]) => x > -80 && x < 260 && z > -160 && z < 240))
  const streets = data.roads.filter(([line]) => line !== road.line && line.some(([x, z]) => x > -90 && x < 270 && z > -170 && z < 250))
  // Off the lanes and at least 2.6 m from any wall.
  const clear = (x, z) => streets.every(([line, width]) => toLine(line, x, z) > width / 2 + 0.9) && homes.every(ring => {
    let gap = Infinity, within = false
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = ring[i], [A, B] = ring[j]
      const t = min(1, max(0, ((x - a) * (A - a) + (z - b) * (B - b)) / ((A - a) ** 2 + (B - b) ** 2)))
      gap = min(gap, hypot(x - a - t * (A - a), z - b - t * (B - b)))
      if (b > z !== B > z && x < a + (z - b) / (B - b) * (A - a)) within = !within
    }
    return !within && gap > 2.6
  })
  const spots = (side, from, to, near, far, spacing, put) => {
    for (let k = 0; k < ceil((to - from) / spacing); k++) {
      const depth = random() ** 1.3, [x, z] = road.at(from + (k + random()) * spacing, side * (near + (far - near) * depth))
      const size = random(), pick = random()
      if (clear(x, z) && !onPineRoad(x, z, 0.9)) put(x, z, size, pick)
    }
  }
  const trees = frontTrees.map(tree => [...tree]), bushes = []
  for (const [side, from, to, near, far, spacing, low, high, kinds] of rows)
    spots(side, from, to, near, far, spacing, (x, z, size, pick) => trees.push([x, z, low + (high - low) * size, kinds[Math.floor(pick * kinds.length)]]))
  for (const [side, from, to, near, far, spacing, low, high] of thickets)
    spots(side, from, to, near, far, spacing, (x, z, size, pick) => bushes.push([x, z, low + (high - low) * size, 5 + Math.floor(pick * 3)]))
  // Nobody mows round the empty house. Birch saplings have come up in its yard.
  for (let i = 0; i < 74; i++) {
    const [x, z] = empty.at(-5 + 33 * random(), 6 - 34 * random()), size = random()
    if (onPineRoad(x, z, 0.7) || !clear(x, z)) continue
    if (i % 9) bushes.push([x, z, 0.7 + 1.5 * size, 5 + i % 3])
    else trees.push([x, z, 3 + 3 * size, 1])
  }
  return { trees, bushes }
}

export function pineRoadObstacles(data) {
  const wall = gabions.slice(1).map(([X, Z], i) => {
    const [x, z] = gabions[i], run = hypot(X - x, Z - z), a = (X - x) / run * 0.5, b = (Z - z) / run * 0.5
    return { ring: [[x - b, z + a], [X - b, Z + a], [X + b, Z - a], [x + b, z - a]], height: 1.6 }
  })
  const trunks = growth(data).trees.filter(([, , h]) => h > 8).map(([x, z, h]) => {
    const r = 0.012 * h + 0.06
    return [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]
  })
  return [...trunks, ...wall, ...wings.map(place => ({ ring: rect(place).map(p => place.at(...p)) }))]
}
