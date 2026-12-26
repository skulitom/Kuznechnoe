import * as T from 'three'
import { paving } from './paving.js'
import { shedDoor } from './yardDoors.js'

// Former 51/1 Privokzalnaya, between the junction and the tracks. Both
// 2013 and 2019 views show this lot, omitted by a present-day building query.
// The long axis points toward Novostroyek, positive depth toward the station road.
export const cornerId = 58278299
export const lot = {
  x: 655.3,
  z: 827.85,
  angle: Math.atan2(-24.2, -13.4),
  half: Math.hypot(13.4, 24.2) / 2,
  depth: Math.hypot(12.8, 7.1) / 2,
}
const c = Math.cos(lot.angle),
  s = Math.sin(lot.angle)
export function inStationYard(x, z) {
  if (Math.abs(x - lot.x) > 56 || Math.abs(z - lot.z) > 54) return false
  const u = (x - lot.x) * c + (z - lot.z) * s,
    w = (z - lot.z) * c - (x - lot.x) * s
  return u > -29 && u < 33 && w > -40 && w < 24 - u * 0.11
}

// Sheds and greenhouse are estimates. Share the outlines with walk mode.
const sheds = [
  [22.3, -8, 3.65, 12.8],
  [-22, 3.6, 4.3, 13.2],
  [6, -20, 6.1, 3.5],
]
export function yardObstacles() {
  return sheds.map(([u, w, a, b]) =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([i, j]) => {
      const x = u + (i * a) / 2,
        z = w + (j * b) / 2
      return [lot.x + c * x - s * z, lot.z + s * x + c * z]
    }),
  )
}

export function stationYard({ garageBatches, frame, H, rod, cable, solid, tops, yard, plants, roadLookup }) {
  const { local } = frame(lot.x, 0, lot.z, lot.angle)
  const ground = (u, w) => {
    const p = local(u, 0, w)
    return H(p.x, p.z)
  }
  const base = (u, w, angle = 0) => frame(...local(u, ground(u, w), w), lot.angle + angle)
  let seed = 751
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  // The mask handles the soft edges of both entrances and their tyre ruts.
  const corners = [
    [-24, -5],
    [-24, 27],
    [32, 27],
    [32, -5],
  ]
  const quad = corners.map(([u, w]) => {
    const p = local(u, 0, w)
    return [p.x, p.z, u / 5.2, w / 5.2]
  })
  paving(yard, quad, 0.078, new T.Color(0xb5a698), H)
  // Ragged timber boards with a low lean-to roof, recessed locks and metal straps.
  for (const [u, w, a, b] of sheds.slice(0, 2)) {
    const { box, local: at } = base(u, w)
    box(0, 0.98, 0, a, 2.64, b, 0x403932)
    for (const d of [-1, 1]) {
      const edge = a * 0.5 * d
      // A continuous head plate closes the gap above the uneven boards.
      const soffit = 2.57 + 0.19 * edge / (a * 0.5 + 0.24)
      box(edge, soffit - 0.082, 0, 0.19, 0.17, b + 0.24, 0x55473b)
      for (let t = -b / 2 + 0.09; t < b / 2; t += 0.19) {
        const top = 2.53 + 0.18 * d - rand() * 0.08
        box(
          edge,
          top / 2 - 0.16,
          t,
          0.086,
          top + 0.32,
          0.182,
          [0x665548, 0x78675a, 0x544f47, 0x94806c, 0x685f51][Math.floor(rand() * 5)],
        )
      }
      box(0, 1.04, d * b * 0.5, a - 0.04, 2.56, 0.09, 0x514335)
      for (let i = -a / 2 + 0.09; i < a / 2; i += 0.179) {
        const high = 2.53 + (0.38 * i) / a
        box(
          i,
          high * 0.5 - 0.16,
          d * (b * 0.5 + 0.057),
          0.173,
          high + 0.32,
          0.07,
          [0x776e63, 0x857563, 0x8a7967, 0x6b5b4c][Math.floor(rand() * 4)],
        )
      }
      for (const h of [0.29, 1.83]) box(0, h, d * (b * 0.5 + 0.117), a, 0.113, 0.058, 0x53473f)
      for (let j = 0; j < 3; j++) {
        const z = -b / 2 + 2.18 + (j * b) / 3
        const pos = at(edge, 0, z)
        const panel = frame(...pos, lot.angle - (d * Math.PI) / 2)
        shedDoor(panel, garageBatches, 1.97, 2.04, [0x756458, 0x466864, 0x864438][j], j + 3, j === 0)
      }
    }
    const roof = (i, j) => at(i * (a * 0.5 + 0.24), 2.57 + 0.19 * i, j * (b * 0.5 + 0.21))
    garageBatches.cover(roof(1, -1), roof(1, 1), roof(-1, -1), 0x777474)
  }
  // Stacked firewood alongside the board sheds.
  for (const [u, w, rows, n] of [
    [21.6, -0.89, 8, 12],
    [25.7, 3.5, 5, 15],
    [-18.96, 5, 7, 10],
  ]) {
    const { on: log } = base(u, w)
    for (let j = 0; j < rows; j++)
      for (let k = 0; k < n - Math.floor(j / 2); k++) {
        const x = (k - (n - 1) * 0.5) * 0.189 + (j % 2) * 0.075,
          y = 0.078 + j * 0.169 + 0.029 * rand()
        const r = 0.079 + rand() * 0.023,
          z = 0.37 + rand() * 0.115
        rod(log(x, y, -0.47), log(x, y, z), r, rand() < 0.5 ? 0x684830 : 0xafa38c)
        rod(log(x, y, z), log(x, y, z + 0.012), r * 0.91, rand() < 0.5 ? 0xbd8861 : 0xd6b285)
      }
  }
  // Low glasshouse in the garden facing the train tracks.
  const [u, w, a, b] = sheds[2]
  glasshouse(base(u, w), a, b, rod, solid, tops)
  // Concrete lamp footing at the corner.
  const pole = base(24.7, 9.2)
  pole.box(0, 0.18, 0, 1.28, 0.49, 1.28, 0xb9b4a9)
  pole.box(0, 0.52, 0, 0.87, 0.27, 0.87, 0xccc8b9)
  rod(pole.local(0, 0, 0), pole.local(0, 10.4, 0), 0.132, 0x8e9090)
  pole.lamp([0, 10.28, 0], [2.26, 10.94, 0], 0.9)
  cable(pole.local(0, 7.05, 0), local(14, 17.39, 6.9))
  // Small groups leave the entrances, track bed and both roads clear.
  for (const [u, w, h, k] of [
    [23, -18, 15, 2],
    [25.9, -1.4, 15.8, 1],
    [24.8, -9.5, 13, 2],
    [18.4, 1.1, 14.1, 3],
    [-7.4, -23.7, 12.5, 0],
    [9.7, -12, 9, 3],
    [19, -12, 9, 3],
    [1, -14, 6.6, 1],
    [-10, -15, 14, 2],
    [-14, -10, 12, 0],
    [-19, -9, 8.5, 3],
    [-18, -24, 13.5, 0],
    [-26, -3, 9, 3],
    [-23, 14.5, 7, 2],
  ]) {
    const p = local(u, 0, w)
    plants.trees.push([p.x, p.z, h, k])
  }
  for (let i = 0; i < 190; i++) {
    const u = rand() * 49 - 24,
      w = -10 - rand() * 23
    if ((u > 15 && w > -15) || (Math.abs(u - 6) < 5 && Math.abs(w + 20) < 3) || (u > 4 && w < -27)) continue
    const p = local(u, ground(u, w), w)
    plants.shrubs.push(p.x, p.y - 0.12, p.z, 0.6 + rand() * 1.94, 5 + (i % 3), rand(), rand(), rand())
  }
  for (let i = 0; i < 24; i++) {
    const u = rand() * 5 - 2,
      w = 19.4 + rand() * 1.3,
      p = local(u, ground(u, w), w)
    plants.shrubs.push(p.x, p.y - 0.12, p.z, 0.5 + rand() * 0.83, 6, rand(), rand(), rand())
  }
  for (let k = 0; k < 270; k++) {
    const u = rand() * 85 - 54,
      w = 31 - u * 0.115 + rand() * 5
    const p = local(u, ground(u, w), w)
    if (u > 25) continue
    const height = 1.06 + rand() * 3.14
    const foliage = [height, 5 + (k % 3), rand(), rand(), rand()]
    if (!roadLookup.blocked(p.x, p.z, null, height * 0.94))
      plants.shrubs.push(p.x, p.y - 0.14, p.z, ...foliage)
  }
  for (let i = 0; i < 5200; i++) {
    const u = rand() * 47 - 20,
      w = rand() * 20 + 7
    if (
      (w > 9.4 && w < 16.78) ||
      (w >= 17 && (u > 13 || u < -7)) ||
      (u > 17 && w < 15) ||
      (w > 7 && Math.abs(Math.abs(u) - 4.85) < 2) ||
      w > 21 - u * 0.117
    )
      continue
    const p = local(u, ground(u, w), w)
    plants.meadow.push(p.x, p.y + 0.027, p.z, 0.17 + rand() ** 2 * 0.43)
    if (i % 43 === 1) plants.flowers.push(p.x, p.y, p.z, 0.43 + rand() * 0.46)
  }
  for (let i = 0; i < 2650; i++) {
    const u = rand() * 47 - 22,
      w = rand() * 49 - 28
    if (
      (w > -8 && w < 8 && Math.abs(u) < 14) ||
      (w > 9 && w < 17.5) ||
      (w > 17 && Math.abs(u) > 9) ||
      (u > 16 && w > -2) ||
      (w > 7 && Math.abs(Math.abs(u) - 4.85) < 2)
    )
      continue
    const p = local(u, ground(u, w), w)
    plants.meadow.push(p.x, p.y + 0.018, p.z, 0.19 + rand() * 0.42)
  }
}


// Keep the eight existing bays, with old sash frames like those in the
// garden streets. The pane tints and position of the door are estimates.
function glasshouse({ local, box }, length, depth, rod, solid, tops) {
  const end = length / 2, side = depth / 2, eave = 1.58, ridge = 2.29
  const wood = 0xb1aba2, bars = 0xc4c8c4
  const panes = [0x78908d, 0x869a97, 0x7d9392, 0x798987, 0x889c96, 0x7b9291, 0x748784, 0x809392]
  box(0, -0.14, 0, length, 0.68, depth, 0x574e42)
  box(0, ridge + 0.026, 0, length + 0.13, 0.078, 0.104, wood)
  for (const sign of [-1, 1]) {
    const z = sign * side, x = sign * end
    const at = (i, h, w = z) => local(sign * (length * i / 8 - end), h, w)
    for (let i = 0; i <= 8; i++) {
      rod(at(i, -0.48), at(i, eave), 0.04, 0xddd7c7)
      rod(at(i, eave), at(i, ridge + 0.028, 0), 0.042, bars)
      if (i === 8) continue
      const pane = (low, high, colour) =>
        solid.face([at(i, low), at(i + 1, low), at(i + 1, high), at(i, high)], colour)
      pane(0.2, 0.91, panes[i] - 0x192013)
      pane(0.91, eave, panes[i])
      tops.face([at(i, eave), at(i + 1, eave), at(i + 1, ridge, 0), at(i, ridge, 0)], panes[i] + 0x192124)
    }
    for (const h of [0.19, eave]) box(0, h, z, length + 0.12, 0.126, 0.087, wood)
    box(0, 0.91, z, length, 0.047, 0.058, bars)

    // The door head runs up into the pitched end. Stop the horizontal
    // rails at the jambs on that side so they do not run across the leaf.
    const gable = (w, h) => local(x, h, sign * w)
    solid.face([gable(side, 0.2), gable(-side, 0.2), gable(-side, eave), gable(0, ridge), gable(side, eave)],
      0x788b88, null, [0, 1, 2, 0, 2, 4, 2, 3, 4])
    box(x, 0.19, 0, 0.085, 0.126, depth, wood)
    const jamb = 0.43
    for (const s of [-1, 1]) {
      box(x, 1.15, s * jamb, 0.064, 1.94, 0.061, wood)
      for (const h of [0.91, eave]) box(x, h, s * (side + jamb) / 2, 0.067, 0.059, side - jamb, bars)
    }
    box(x, sign > 0 ? 2 : eave, 0, 0.078, 0.067, jamb * 2, wood)
    box(x, 0.91, 0, 0.077, 0.061, jamb * 2, wood)
  }
  box(end + 0.013, 1.1, 0, 0.017, 1.77, 0.802, 0x68807b)
  for (const h of [0.43, 1.74]) box(end + 0.04, h, -0.36, 0.027, 0.038, 0.14, 0x575545)
  box(end + 0.049, 0.91, 0.36, 0.04, 0.055, 0.189, 0x494739)
}
