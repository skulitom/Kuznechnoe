import { Color } from 'three'
import { site } from './allotmentPlan.js'
import { courtSlide, slideLandings } from './playgroundPlan.js'
import { paving } from './paving.js'
import { elevations } from './frontage.js'
import { forkRim } from './gagarinaFork.js'

// The mapped triangle is bounded by ways 60382273 and 1302596845
// and the drive to 5A. The play equipment is estimated from overhead.
const slide = [988.46, -59.01, 1.14]
const frameBars = [984.67, -52.82, 0.362]
const sandpit = [992.56, -59.1, 0.362]
export const bench = [981.72, -48.47, -1.205]
const fence = [1031.91, -60.12, -2.782]
export const courtParked = [
  [1048.71, -88.33, 1.885, 0xe3e1d7, 'wagon'],
  [1046.24, -89.11, 1.939, 0xb5a88b, 'hatch'],
  [1026.6, -69.87, -0.218, 0x9d9d99, 'car'],
  [1022.98, -83.8, 0.342, 0x454646, 'car'],
  [1021.59, -81.09, 0.384, 0xc2c1b9, 'wagon'],
  [1019.52, -78.86, 0.429, 0x393d46, 'suv'],
  [942.4, -35.85, 0.355, 0xbdb8b2, 'hatch'],
  [936.88, -37.91, 3.497, 0x363c3f, 'van'],
]
// The trail from the turnout to No. 4. Ease the middle of the walk
// north of the surveyed trunk, keeping the two driveway joins.
export const courtTrail = [
  [[933.62, -35.7], [928.32, -38.7], [926.11, -40.78],
    [924.48, -41.93], [921.92, -43.03], [918.62, -44.16]],
  1.63,
]
// 5A has no mapped entrance. Keep the planting strip and the modelled
// steps aligned to the same point on the long wall facing the court.
export const officeDoor = length => length * .45
export const officePorch = { w: 1.79, d: 2.082, threshold: .825, canopy: 0x817259 }

function officeClearance(buildings) {
  const office = buildings.find(([id]) => id === 60382270)
  if (!office) return
  const front = elevations(office[1], []).find(side => side.length > 14 && Math.cos(side.angle) > 0)
  if (!front) return
  const { x, z, angle, length } = front
  const c = Math.cos(angle), s = Math.sin(angle), door = officeDoor(length)
  const back = Math.min(...office[1].map(([a, b]) => (b - z) * c - (a - x) * s))
  return (px, pz, height) => {
    const u = (px - x) * c + (pz - z) * s
    const d = (pz - z) * c - (px - x) * s
    if (u < 0 || u > length || d < back) return false
    // The landing is wider than the door. Allow room for the outer
    // leaves on both sides, down to the last tread.
    const reach = .6 * height
    return d < 0 || (d < officePorch.d + 2.2 + reach &&
      Math.abs(u - door) < officePorch.w / 2 + .28 + reach)
  }
}

export const officeTrees = [
  [1004.24, -65.59, 7.35, 1, 1.03],
  [996.34, -68.36, 10.62, 0, 1.44],
  [993.14, -69.51, 9.37, 1, 1.51],
  [989.46, -71.12, 8.51, 2, 0.54],
  [978.66, -75.22, 9.85, 0, 0.62],
  [978.28, -44.51, 6.69, 1, 0.51],
  [971.99, -28.17, 4.96, 3, 0.31],
  [938.15, -43.34, 11.26, 2, 0.49],
  [942.48, -41.36, 12.87, 1, 1.63],
  [933.75, -28.17, 7.26, 3, 0.38],
  [953.73, -57.61, 11.68, 0, 1.11],
  [941.27, -64.66, 8.57, 1, 0.79],
  [944.17, -75.21, 13.24, -2, 1.78],
  [930.41, -71.88, 8.72, 2, 0.91],
  [929.14, -62.37, 12.52, 0, 1.8],
  [920.78, -63.98, 11.52, -3, 2.46],
  [910.71, -63.42, 9.46, 0, 0.15],
  [903.72, -66.75, 13.59, -3, 1.29],
  [899.76, -64.35, 7.57, 1, 0.47],
  [891.87, -61.23, 14.64, -1, 0.79],
]
export function officeObstacles(at) {
  // One walks under the bars, between the ladder and the two posts.
  at(frameBars)(-1.42, 0, 0.07, 1.05)
  for (const w of [-0.492, 0.492]) at(frameBars)(1.427, w, 0.07, 0.07)
  at(fence)(5.89, 0, 11.83, 0.083, 0.67)
}

export function courtPlayLandings(terrain, add) {
  slideLandings(slide, courtSlide, terrain, add)
  // The sand follows the ground. The two seats and the end boards sit level.
  const [x, z, a] = sandpit, base = terrain(x, z), sand = site(x, z, 2.07, 1.62, a)
  add(sand.ring, (X, Z) => terrain(X, Z) + .169)
  for (const side of [-1, 1]) {
    add(site(...sand.point(0, side * .81), 2.26, .223, a).ring, () => base + .326)
    add(site(...sand.point(side * 1.036, 0), .093, 1.526, a).ring, () => base + .295)
  }
}

const begins = (line, x, z) => line[0][0] === x && line[0][1] === z
// Round both inside corners at the T on the Gagarina drive. The ends
// tuck just under the edges of the 4 m strips, which share the same
// world-space asphalt projection. Clip each triangle to the terrain.
function driveCorners(asphalt, H) {
  const colour = new Color(0x808080)
  for (const [start, bend, end] of [
    [[1108.19, 32.68], [1106.08, 31.76], [1106.82, 29.57]],
    [[1099.74, 31.81], [1102.02, 31.19], [1102.94, 29.02]],
  ]) {
    const vertex = (x, z) => [x, z, x / 5.2, z / 5.2]
    const centre = vertex(1103.5, 32.9)
    let previous = vertex(...start)
    for (let i = 1; i <= 6; i++) {
      const t = i / 6, s = 1 - t
      const point = (j) => start[j] * s * s + 2 * s * t * bend[j] + t * t * end[j]
      const next = vertex(point(0), point(1))
      paving(asphalt, [centre, previous, next], 0.062, colour, H)
      previous = next
    }
  }
}

export function courtRoad(line, w, { strip, asphalt, stationRoad, footway, gravel, roads, apron, H }) {
  // Ways 39485026 and 1302596852. These share a paved junction by the
  // transformer. Solnishko's parking apron already covers the east end.
  const main = begins(line, 1203.9, 77)
  if (w === 4 && (main || begins(line, 1108.2, 20.7))) {
    const path = main ? line.slice(1) : line
    strip(roads, path, w + 0.56, 0.049, 0xa49780)
    strip(asphalt, path, w, main ? 0.076 : 0.07, 0x808080, 5.2)
    if (!main) driveCorners(asphalt, H)
    return true
  }
  if (w < 2 && (begins(line, 1011.4, -60.6) || begins(line, 960.9, -13.3))) {
    // The plates stop at the edge of the lanes they lead to.
    const cut = ([x, z], [u, v], d) => { const t = d / Math.hypot(u - x, v - z); return [x + (u - x) * t, z + (v - z) * t] }
    const [first, last] = begins(line, 960.9, -13.3) ? [4.2, 3.2] : [2.3, 0]
    line = [cut(line[0], line[1], first), ...line.slice(1, -1), cut(line.at(-1), line.at(-2), last)]
    strip(gravel, line, 1.944, 0.031, 0xa89b84, 2.8)
    strip(roads, line, 1.55, 0.051, 0x62584b)
    // Long concrete plates set individually into the gravel. Clip the
    // sloping surface at each terrain triangle, including the joints.
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        dx = line[i][0] - x,
        dz = line[i][1] - z
      const length = Math.hypot(dx, dz),
        n = Math.round(length / 2.97)
      for (let j = 0; j < n; j++) {
        const l = ((j * length) / n + 0.017) / length,
          r = (((j + 1) * length) / n - 0.017) / length
        const k = (j * 31 + i * 19) % 7,
          half = 0.759 - (k % 3) * 0.009
        const q = (t, v) => [
          x + dx * t - (dz * v) / length,
          z + dz * t + (dx * v) / length,
          0.05 + 0.43 * t,
          0.05 + (0.41 * (v + 0.75)) / 1.5,
        ]
        paving(
          apron,
          [q(l, -half), q(l, half), q(r, half), q(r, -half)],
          0.074 + 0.002 * k,
          new Color([0xc4bdae, 0xbbb1a1, 0xb1a99e, 0xbdb6ab][k % 4]),
          H,
        )
      }
    }
    return true
  }
  if (begins(line, 913.5, -55.5)) {
    strip(footway, line, 1.94, 0.057, 0xbfac8f, 2.81)
    return true
  }
  if (
    w === 4 &&
    (begins(line, 1056.3, -108.4) ||
      begins(line, 1067.3, -78.5) ||
      begins(line, 943.3, -20.1) ||
      begins(line, 985, -70.5) ||
      begins(line, 1011.2, -98.6))
  ) {
    strip(roads, line, 5.5, 0.05, 0xa49780)
    strip(stationRoad, line, 4.847, 0.079, 0x9a9795, 6.4)
    return true
  }
  return false
}

export function gagarinaCourt({
  data,
  H,
  frame,
  strip,
  asphalt,
  apron,
  gravel,
  footway,
  rod,
  cable,
  solid,
  plants,
  roadLookup,
}) {
  const patch = (batch, polygon, dy, c, scale = 5.1) =>
    paving(
      batch,
      polygon.map(([x, z]) => [x, z, x / scale, z / scale]),
      dy,
      new Color(c),
      H,
    )
  // Pale, worn forecourt beside the steel stair and the junction with
  // the lane. Leave the sloping strip against the long brick wall green.
  patch(
    gravel,
    [
      [948.52, -26.07],
      [962.36, -20.89],
      [959.55, -13.89],
      [946.01, -19.33],
    ],
    0.049,
    0xc7b9a2,
  )
  patch(
    gravel,
    [
      [963.27, -25.41],
      [961.42, -20.36],
      [959.51, -20.99],
      [961.14, -25.46],
    ],
    0.054,
    0xb6a992,
  )
  const line = (a, b, drop) => {
    const sag = (t) => {
      const p = a.clone().lerp(b, t)
      p.y -= 4 * drop * t * (1 - t)
      return p
    }
    for (let j = 0; j < 16; j++) cable(sag(j / 16), sag((j + 1) / 16), 0x49423f)
  }
  const pole = frame(959.8, H(959.8, -18.2), -18.2, 0.359)
  const end = frame(950.4, H(961.6, -21.7), -25.9, 0.359)
  line(pole.local(0, 6.96, 0), end.local(7.32, 7.31, 0.18), 0.473)
  const corner = frame(1019.4, H(1019.4, -85.9), -85.9, 0.36)
  line(corner.local(-1, 16.04, 0), corner.local(9.64, 18.21, 20.453), 1.05)
  line(corner.local(-0.26, 15.96, 0), corner.local(10.1, 15.57, -18.72), 0.51)
  // Flared shoulders and junctions. The angle between the street and
  // the shortcut changes considerably in front of the balcony block.
  for (const [j, points] of [
    [
      [1053.3, -110],
      [1059.3, -109],
      [1059.23, -102],
      [1053.12, -97.74],
      [1047.7, -98.25],
    ],
    [
      [1053.1, -99.2],
      [1059.35, -102],
      [1062.52, -96.12],
      [1059.9, -86.77],
      [1053.78, -92.36],
    ],
    [
      [1055.83, -88.93],
      [1063.16, -91.76],
      [1070.84, -79.69],
      [1066.8, -73.77],
      [1058.88, -81],
    ],
    [
      [1066.56, -81.82],
      [1079.58, -75.28],
      ...forkRim,
      [1063.07, -70.28],
    ],
    [
      [1035.74, -91.5],
      [1043.78, -91.85],
      [1044.43, -85.83],
      [1036.86, -81.95],
      [1033.23, -87.08],
    ],
    [
      [1020.55, -70.36],
      [1015.8, -61.73],
      [1011.51, -56.18],
      [1008.61, -60.64],
      [1015.65, -69.08],
    ],
  ].entries())
    // Split the flares into triangles before clipping to the height grid.
    // The rounded grass island makes the outline at the fork concave.
    for (let i = 2; i < points.length; i++)
      patch(asphalt, [points[0], points[i - 1], points[i]], 0.056 + j * 0.002, 0x89837e)
  patch(
    apron,
    [
      [1046.36, -93.43],
      [1051.25, -91.74],
      [1048.47, -84.54],
      [1042.47, -86.81],
    ],
    0.068,
    0xbdb6aa,
  )
  patch(
    gravel,
    [
      [1019.44, -86.42],
      [1026.16, -83.92],
      [1022.52, -74.78],
      [1015.72, -77.33],
    ],
    0.062,
    0xaa9e92,
  )
  patch(
    gravel,
    [
      [1019.56, -71.38],
      [1022.34, -74.06],
      [1031.32, -69.67],
      [1029.86, -66.23],
      [1021.17, -68.38],
    ],
    0.055,
    0xb4a99b,
  )
  // The edge of the blacktop is visible across the flat parking pad
  // (1302596846). The trail to 4 takes off north of this turnout.
  patch(
    asphalt,
    [
      [942.7, -27],
      [946.2, -36.2],
      [933.5, -40.9],
      [930.1, -31.8],
    ],
    0.081,
    0x8a8884,
  )
  strip(footway, ...courtTrail, 0.046, 0xafa087, 2.16)
  const curb = (a, b) => {
    const [x, z] = a,
      dx = b[0] - x,
      dz = b[1] - z,
      n = Math.ceil(Math.hypot(dx, dz) / 1.22)
    for (let i = 0; i < n; i++) {
      const v = (i + 0.5) / n,
        px = x + dx * v,
        pz = z + dz * v
      frame(px, H(px, pz), pz, Math.atan2(dz, dx)).box(
        0,
        0.097,
        0,
        Math.hypot(dx, dz) / n - 0.014,
        0.195,
        0.157,
        i % 3 ? 0xb2ac9f : 0x998e82,
      )
    }
  }
  curb([985.13, -64.98], [973.38, -34.36])
  curb([933.54, -41.02], [946.27, -36.31])
  const amber = 0xe4b025,
    red = 0x993f29,
    green = 0x31756b,
    blue = 0x335d8b,
    metal = 0x494c49
  const base = ([x, z, r]) => frame(x, H(x, z), z, r)
  const play = [
    [985.7, -64.8],
    [999.6, -59.6],
    [972.8, -32.5],
  ]
  patch(gravel, play, 0.041, 0xd6b479, 4.45)
  // Yellow slide with rolled sides, a small deck and rung ladder.
  {
    const { box, local } = base(slide)
    const beam = (a, b, r, c) => rod(local(...a), local(...b), r, c)
    const face = (v, w, y, h, c) =>
      solid.face([local(v[0], v[1], y), local(w[0], w[1], y), local(w[0], w[1], h), local(v[0], v[1], h)], c)
    for (const s of [-1, 1]) {
      for (const a of [-0.67, 0.43]) box(a, 1.021, s * 0.5, 0.088, 2.416, 0.088, green)
      beam([-0.67, 2.18, s * 0.5], [0.43, 2.18, s * 0.5], 0.036, red)
      for (let j = 0; j < 6; j++) box(-0.582 + j * 0.178, 1.876, s * 0.5, 0.081, 0.546, 0.048, amber)
      beam([-1.341, 0.014, s * 0.413], [-0.71, 1.49, s * 0.413], 0.048, green)
      beam([-0.73, 2.18, s * 0.488], [-1.389, 0.79, s * 0.488], 0.033, red)
      beam([-1.389, 0.79, s * 0.488], [-1.285, 0.12, s * 0.414], 0.03, red)
      beam([2.27, 0.01, s * 0.328], [2.27, 0.543, s * 0.328], 0.041, green)
    }
    box(...courtSlide.deck, 0x845936)
    for (const rung of courtSlide.steps) box(...rung, amber)
    const { chute, half } = courtSlide
    for (let j = 1; j < chute.length; j++) {
      const p = chute[j - 1],
        q = chute[j]
      face(p, q, -half, half, 0xf3c648)
      for (const s of [-half, half]) {
        const tip = ([u, y]) => local(u, y + 0.18, s)
        solid.face([local(...p, s), local(...q, s), tip(q), tip(p)], amber)
        rod(tip(p), tip(q), 0.026, amber)
      }
    }
  }
  {
    const { box, local } = base(frameBars)
    // There is a ten-centimetre fall across the frame. Seat each socket
    // in its own concrete foot and keep the overhead rails level.
    for (const s of [-1, 1]) {
      const z = s * 0.492
      box(0, 1.98, z, 2.94, 0.068, 0.069, red)
      for (const u of [-1.427, 1.427]) {
        const p = local(u, 0, z), y = H(p.x, p.z) - p.y
        box(u, y + 0.012, z, 0.166, 0.14, 0.166, 0x9c9384)
        box(u, y + 0.123, z, 0.091, 0.09, 0.091, metal)
        box(u, 0.9, z, 0.069, 2.092, 0.069, blue)
        rod(local(u, 1.706, z), local(u * 0.81, 1.97, z), 0.025, blue)
      }
    }
    // The round grips stop short of the rails, exposing the steel pins
    // that pass through the box section and show on the outside.
    const grip = (u, y, paint) => {
      rod(local(u, y, -0.535), local(u, y, 0.535), 0.017, metal)
      rod(local(u, y, -0.431), local(u, y, 0.431), 0.023, paint)
    }
    for (let j = 0; j <= 10; j++) grip(-1.41 + j * 0.282, 1.978, amber)
    for (let j = 1; j <= 5; j++) grip(-1.427, 0.315 * j, green)
  }
  {
    const { box, local } = base(sandpit)
    for (const s of [-1, 1]) {
      // Two courses of boards, darker against the ground. The cleats
      // carry a pair of planks with a narrow gap between them.
      box(0, 0.037, s * 0.81, 2.18, 0.206, 0.097, 0x294c72)
      box(0, 0.213, s * 0.81, 2.18, 0.146, 0.085, blue)
      box(1.036 * s, 0.037, 0, 0.093, 0.206, 1.526, 0x24584e)
      box(1.036 * s, 0.2175, 0, 0.083, 0.155, 1.538, green)
      for (const u of [-1.036, 0, 1.036])
        box(u, 0.113, s * 0.869, 0.084, 0.346, 0.038, 0x426f9f)
      for (const side of [-1, 1]) {
        const z = s * (0.81 + side * 0.057)
        box(0, 0.306, z, 2.26, 0.04, 0.109, side > 0 ? amber : 0xeebf42)
        for (const u of [-1.036, 1.036])
          rod(local(u, 0.321, z), local(u, 0.329, z), 0.011, metal)
      }
    }
    // Run the fine sand into the boards on all four sides, following
    // exactly the sloping surface in courtPlayLandings.
    const [x, z, a] = sandpit
    patch(gravel, site(x, z, 2.07, 1.62, a).ring, 0.169, 0xd6b483, 1.45)
  }
  {
    const { box } = base(bench)
    for (const u of [-0.731, 0.731]) {
      box(u, 0.231, 0, 0.067, 0.592, 0.452, metal)
      box(u, 0.626, 0.226, 0.05, 0.627, 0.045, metal)
    }
    for (let j = 0; j < 3; j++) {
      box(0, 0.527, -0.181 + j * 0.175, 1.91, 0.053, 0.159, green)
      box(0, 0.68 + j * 0.112, 0.235, 1.91, 0.094, 0.047, green)
    }
  }

  // The low fence runs along the blank gable. Follow the slope rather
  // than extrapolating the building floor over the grass.
  {
    const { local } = base(fence)
    const point = (u, h) => {
      const p = local(u, 0, 0)
      p.y = H(p.x, p.z) + h
      return p
    }
    for (let i = 0; i <= 8; i++) {
      const u = i * 1.473
      rod(point(u, -0.11), point(u, 0.751), 0.035, metal)
      if (i === 8) break
      for (const h of [0.167, 0.625]) rod(point(u, h), point(u + 1.473, h), 0.019, metal)
      for (let k = 0; k < 5; k++) {
        const v = u + 0.294 * k
        rod(point(v, 0.626), point(v + 0.147, 0.18), 0.012, metal)
        rod(point(v + 0.147, 0.18), point(v + 0.294, 0.626), 0.012, metal)
      }
    }
  }
  const obstructsOffice = officeClearance(data.buildings)
  let seed = 235478231
  const rnd = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
  // Narrow banks below the slab footpath, the screen along the
  // administration offices and a rough, wooded cut behind the last block.
  for (const [x, z, a, b, n, h] of [
    [1013, -72, 958, -93, 79, 1.16],
    [1018.86, -88.14, 1014.41, -90.1, 23, 1.473],
    [1038.3, -99.48, 1041.96, -110.66, 34, 1.679],
    [1040.5, -101.1, 1041.42, -104.3, 19, 3.12],
    [967.49, -32.1, 971.68, -39.22, 24, 2.31],
    [967.29, -24.46, 965.68, -25.32, 19, 0.947],
    [978, -65, 965, -29, 34, 0.94],
    [960, -76, 940, -77, 38, 1.61],
    [952, -64, 931, -60, 43, 1.81],
    [935, -73, 914, -61, 44, 1.71],
    [944, -47, 922, -45, 69, 1.14],
    [1034, -98, 1049, -137, 65, 1.26],
    [1076, -81, 1086, -79, 29, 0.76],
  ])
    for (let i = 0; i < n; i++) {
      const v = rnd(),
        px = x + (a - x) * v + 3.5 * (rnd() - 0.5),
        pz = z + (b - z) * v + 4.1 * (rnd() - 0.5)
      if (roadLookup.blocked(px, pz, null, 0.75)) continue
      // Draw all four values first so clearing a step leaves the rest
      // of the court and the next meadow in exactly the same places.
      const height = h * (.61 + rnd()), hue = .35 + rnd() * .42, shade = rnd(), turn = rnd()
      if (obstructsOffice?.(px, pz, height)) continue
      plants.shrubs.push(px, H(px, pz) - .106, pz, height, 5 + (i % 3), hue, shade, turn)
    }
  for (const [x, z, a, b, n] of [
    [1042, -80, 1056, -75, 971],
    [1036, -98, 1049, -130, 1131],
    [957, -67, 925, -47, 1540],
    [1007, -69, 978, -80, 923],
  ]) {
    for (let j = 0; j < n; j++) {
      const v = rnd(),
        px = x + (a - x) * v + 7 * (rnd() - 0.5),
        pz = z + (b - z) * v + 7 * (rnd() - 0.5)
      if (roadLookup.blocked(px, pz, null, 0.36)) continue
      plants.meadow.push(px, H(px, pz) - 0.027, pz, 0.097 + 0.269 * rnd())
    }
  }

  // The summer photograph of No. 1 shows a rough verge by the service
  // pipe and flowers below the east balconies. Keep the six walks clear.
  const block = data.buildings.find(([id]) => id === 166152622)
  if (block) {
    const [id, ring] = block
    for (const side of elevations(ring, data.architecture[id].entrances)) {
      const { x, z, length, angle, doors } = side
      const { local } = frame(x, 0, z, angle)
      const end = length < 14
      const reach = end ? 1.77 : doors.length ? 1.09 : 1.55
      for (let i = 0; i < length * (doors.length ? 8 : 16); i++) {
        const u = rnd() * length
        if (doors.some(door => Math.abs(door.u - u) < 1.27)) continue
        const w = 0.16 + reach * rnd() * (0.75 + 0.25 * Math.sin(u * 0.87))
        const p = local(u, 0, w)
        if (roadLookup.blocked(p.x, p.z, null, 0.46)) continue
        const y = H(p.x, p.z)
        const height = (doors.length ? 0.22 : 0.59) * (0.39 + rnd()) * (1.18 - 0.38 * w)
        plants.meadow.push(p.x, y - 0.034, p.z, height)
        if (end && Math.sin(angle) < 0 && i % 6 === 0)
          plants.flowers.push(p.x, y, p.z, 0.31 + 0.39 * rnd())
      }
    }
  }
}
