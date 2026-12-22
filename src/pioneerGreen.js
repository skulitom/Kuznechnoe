import { addCrown, dandelion } from './treePlacement.js'
import { photoPlane, panels } from './projection.js'
import { courtPoint } from './fountainPlan.js'
import { roadIndex } from './roads.js'
import { elevations } from './frontage.js'

export const hallId = 170846913
// The asphalt service drive is west of the path through the meadow.
export const cutThroughs = [
  [
    [1296, -299.9],
    [1293, -307.1],
    [1294, -312.6],
    [1296.6, -321.9],
    [1299.7, -330.5],
    [1301.7, -339.2],
  ],
  [
    [1293, -307.1],
    [1298, -308.6],
    [1302.9, -309.2],
    [1311.7, -308.4],
  ],
  // Looking down from Ladozhskaya, the shortcut crosses the driveway
  // before splitting at No. 3. Keep the spur behind the bank of shrubs.
  [
    [1191.7, -372.1],
    [1197.8, -369.5],
    [1203.3, -366.4],
    [1209.1, -364.1],
    [1213.8, -361.6],
    [1216.3, -361.1],
    [1220.4, -360.3],
    [1220.7, -359.3],
  ],
  [
    [1216.3, -361.1],
    [1219.1, -362.2],
    [1225, -360.3],
    [1235.9, -356.1],
    [1251.1, -350.5],
    [1266.4, -344.7],
  ],
  [[1237.4, -368.1], [1236.5, -361.2], [1235.9, -356.1], [1235.5, -353.4]],
  [[1255.4, -360.6], [1252.3, -355.9], [1251.1, -350.5], [1250.5, -347.6]],
  [[1270.4, -354.1], [1268.2, -349.5], [1266.4, -344.7], [1265.4, -341.9]],
]
export const hatch = courtPoint(-65, -104)
export const spans = [
  [-115, -75],
  [-89, -75.5],
  [-55, -71],
  [-27, -74],
  [-10, -76],
].map((p) => courtPoint(...p))
const bays = [
  [
    [
      [1223.2, -275.7],
      [1246.7, -266.63],
      [1255, -263.9],
      [1278.2, -255.17],
    ],
    7.69,
    0.073,
    0x766d68,
  ],
  [
    [
      [1220, -271],
      [1232.3, -265.7],
      [1239.6, -263],
      [1247, -260],
    ],
    5.94,
    0.072,
    0x82776e,
  ],
  [
    [
      [1210, -279.22],
      [1215, -277.45],
      [1224, -274.1],
    ],
    6.61,
    0.074,
    0x898077,
  ],
  [
    [
      [1309.2, -356],
      [1323.5, -351.9],
      [1331.35, -350.8],
    ],
    4.09,
    0.074,
    0x837d77,
  ],
]
const parking = [
  [[[1202.9, -368.4], [1205.1, -373.7]], 4.68],
  [[[1213.8, -377.6], [1221.4, -374.9], [1228, -372.1]], 6.28],
]
const paving = roadIndex([...bays, ...parking, ...cutThroughs.map((line) => [line, 1.2])])
export const onPioneerPaving = (x, z, pad) =>
  x > 1186 && x < 1340 && z < -243 && z > -385 && paving.blocked(x, z, null, pad)
const cornerLawn = (x, z) =>
  x > 1180 && x < 1209 && z < -346.5 && z > -374 &&
  x + (z + 363.3) * 0.56 > 1183 && x + (z + 339.2) * 0.3875 < 1196.7
export const hallMeadow = (x, z) =>
  cornerLawn(x, z) || (x > 1286 && x < 1338 && z < -302 && z > -361 && x < 1319 - (z + 320) * 0.43)

export function pioneerGreen({
  data,
  scene,
  assets,
  H,
  frame,
  solid,
  tops,
  rod,
  cable,
  plants,
  strip,
  footway,
  asphalt,
  roadLookup,
  petals,
  gravel,
}) {
  const [, ring] = data.buildings.find(([id]) => id === hallId)
  const art = panels(scene, assets.pioner13)
  const floor = H(1319.5, -357.8)
  const { local, box } = frame(1312.7, floor, -360.4, 0.363)
  const steel = 0x737572
  // The flanking walls step back from the doors. Keep the perimeter on
  // the original eight corners even though the fascia leans over it.
  for (const { length: w, x, z, angle } of elevations(ring, [])) {
    const side = frame(x, floor, z, angle)
    if (x === 1312.7) continue
    side.box(w / 2, 0.026, -0.06, w, 3.71, 0.132, 0x867f73)
    side.box(w / 2, 4.617, -0.03, w, 5.586, 0.098, 0xcac7b9)
    side.box(w / 2, 7.799, -0.02, w, 1.261, 0.107, 0x47494a)
    side.box(w / 2, 8.491, 0, w + 0.09, 0.19, 0.201, steel)
    for (let j = 0; j < w; j += 1.862) {
      side.box(j, 4.44, 0.034, 0.044, 8.076, 0.081, 0x7a7974)
      side.box(j, 4.355, 0.077, 0.16, 0.12, 0.034, steel)
    }
    if (w > 10 && Math.cos(angle) > 0.9) {
      side.box(w / 2, 2.59, 0.063, w, 1.12, 0.084, 0x72797a)
      for (let k = 0; k < w; k += 3.6) side.box(k, 2.563, 0.153, 0.19, 1.21, 0.228, 0xa29681)
    }
  }
  const a = local(-12.99, 8.51, -3.69),
    b = local(28.28, 8.51, -3.69),
    c = local(28.28, 8.51, -28.31),
    d = local(-12.99, 8.51, -28.31)
  tops.face([a, b, c, d], 0x807e79)
  for (const [x, s] of [
    [-12.97, -1],
    [28.24, 1],
  ]) {
    const edge = (dir) => local(x + dir, 0, -3.49),
      top = local(x - s * 2.43, 9.74, -3.52)
    solid.face([edge(-3.1 * s), edge(0.38 * s), top], 0xaaa99c, null, [0, 1, 2])
    solid.face([top, local(x, 8.42, -3.7), local(x, 8.49, -12.46)], 0xa2a59f, null, [0, 1, 2])
    rod(top, edge(0.38 * s), 0.198, 0xc5c2b5)
    rod(top, local(x - 1.86 * s, 8.448, -12.46), 0.114, 0xbcbeba)
  }
  const pt = (x, y) => local(x, y, (y - 3.62) * 0.186)
  const upper = photoPlane([775, 342], [1104, 349], [1127, 496], [790, 490])
  art.add((s, t) => pt(14.67 * s, 9.98 - 6.35 * t), upper, 20, 8)
  for (let n = 0; n <= 23; n++)
    rod(
      pt((n * 14.67) / 23, 3.62),
      pt((n * 14.67) / 23, 9.98),
      n % 23 ? 0.016 : 0.085,
      n % 23 ? 0xaaa9a1 : 0x65635d,
    )
  for (const x of [0, 14.67]) {
    solid.face([pt(x, 9.98), pt(x, 3.62), local(x, 3.62, -3.75), local(x, 8.76, -3.75)], 0x909089)
    rod(local(x, 0, 0), pt(x, 3.62), 0.087, steel)
  }
  tops.face([pt(0, 9.98), pt(14.67, 9.98), local(14.67, 8.51, -4.32), local(0, 8.51, -4.32)], 0x94928d)
  box(7.34, 1.31, -0.14, 14.69, 4.72, 0.29, 0x565751)
  box(7.34, 3.653, 0.917, 15.67, 0.44, 2.43, 0x8d8b85)
  box(7.34, 3.423, 1.048, 15.6, 0.086, 2.03, 0x403e39)
  box(7.34, 3.88, 2.087, 15.77, 0.14, 0.124, 0xc3bfb2)
  for (let i = 0; i < 13; i++) box(0.31 + 1.17 * i, 3.397, 0.939, 0.068, 0.106, 2.11, steel)
  for (let n = 0; n < 10; n++) {
    const u = 1.168 + 1.371 * n
    box(u, 1.391, 0.081, 1.341, 2.239, 0.183, n % 3 === 2 ? 0x626c75 : 0x53626c)
    for (let j = 0; j < 10; j++) box(u - 0.61 + 0.133 * j, 1.411, 0.183, 0.029, 2.196, 0.032, 0x717b81)
    box(u, 2.76, 0.089, 1.326, 0.368, 0.153, 0x282f37)
  }
  box(7.34, 0.081, 0.395, 14.97, 0.28, 1.29, 0x8c8980)
  box(7.34, 2.23, 0.258, 0.981, 0.36, 0.082, 0xae9066)
  art.finish()
  for (const [i, path] of cutThroughs.entries()) strip(footway, path, i ? 0.75 : 1.19, 0.056, 0x92775b, 2.97)
  for (const [line, w, h, c] of bays) strip(asphalt, line, w, h, c, 4.2)
  for (const [line, w] of parking) strip(gravel, line, w, 0.063, 0xa99580, 4.2)
  // The grass behind the two-storey houses has a cast-iron cover set up
  // above the ground on a concrete collar.
  const y = H(...hatch),
    pipe = frame(hatch[0], y, hatch[1], 0.36)
  function disk(a, b, r, tint) {
    rod(pipe.local(0, a, 0), pipe.local(0, b, 0), r, tint)
  }
  disk(-0.34, 0.48, 0.524, 0x666156)
  pipe.box(0, 0.504, 0, 1.176, 0.168, 1.21, 0x928575)
  disk(0.585, 0.619, 0.433, 0x322c27)
  disk(0.618, 0.645, 0.392, 0x574238)
  for (let i = -4; i <= 4; i++)
    pipe.box(0, 0.648, 0.081 * i, 2 * Math.sqrt(0.138 - 0.00656 * i * i), 0.022, 0.018, 0x302721)
  for (const s of [-1, 1]) pipe.box(s * 0.204, 0.657, 0, 0.024, 0.031, 0.573, 0x392a23)
  // The small road opens up to the walls of 12 and 14, with a pocket of parking opposite.
  for (const [u, v] of [
    [-110, -139],
    [-82, -139],
    [-54, -138],
  ]) {
    const [x, z] = courtPoint(u, v)
    const { local, lamp } = frame(x, H(x, z), z, 0.36)
    rod(local(0, -0.28, 0), local(0, 7.45, 0), 0.119, 0x77746b)
    for (let i = 0; i < 7; i++)
      rod(local(0, 0.2 * i, 0), local(0, 0.2 * (i + 1), 0), 0.128, i % 2 ? 0x343335 : 0xe7dbcb)
    lamp([0, 6.65, 0], [0, 7.59, 2.51])
  }
  // White kerbs and short, worn dashes stop before the junction.
  const start = [1198.4, -338.6],
    angle = Math.atan2(29.8, 80.3)
  const lane = (t, d) => [
    start[0] + Math.cos(angle) * t - Math.sin(angle) * d,
    start[1] + Math.sin(angle) * t + Math.cos(angle) * d,
  ]
  for (const offset of [-2.988, 2.988]) {
    for (let u = -114; u < -33; u += 1.57) {
      const [x, z] = lane(u + 118, offset)
      frame(x, H(x, z), z, angle).box(0, 0.09, 0, 1.563, 0.17, 0.175, 0x8d8981)
    }
  }
  for (let u = -111; u < -35; u += 6.43) {
    const [x, z] = lane(u + 118, 0)
    const p = frame(x, 0, z, angle)
    const paint = (a, b) => {
      const v = p.local(a, 0, b)
      v.y = H(v.x, v.z) + 0.102
      return v
    }
    solid.face([paint(-1.01, -0.056), paint(1.01, -0.056), paint(1.01, 0.056), paint(-1.01, 0.056)], 0xd4cdb9)
  }
  for (const [u, v] of [
    [-90, -82.85],
    [-86.17, -82.85],
    [-83, -83],
    [-78.5, -83],
    [-107, -82.7],
    [-98.3, -83.6],
    [-97, -83.2],
    [-91.9, -82.8],
    [-81, -82.42],
    [-106, -83.1],
    [-109, -82.33],
  ]) {
    const [x, z] = courtPoint(u, v)
    if (!roadLookup.blocked(x, z, null, 0.51))
      plants.shrubs.push(
        x,
        H(x, z) - 0.16,
        z,
        1.562 + 0.674 * Math.sin(u),
        4 + Math.abs(Math.floor(u) % 4),
        0.71,
        0.36,
        0.74,
      )
  }
  for (const [x, z, h] of [
    [1307.36, -306.3, 3.49],
    [1308.81, -307.2, 3.04],
    [1305.73, -306.92, 2.93],
    [1287.15, -321.1, 4.9],
  ]) {
    const { local } = frame(x, H(x, z), z, 0.36)
    for (let j = 0; j < 9; j++) {
      const t = j * 0.698
      const branch = (r, v) => local(r * Math.cos(t), v, r * Math.sin(t))
      const fork = branch(0.338 + 0.089 * Math.sin(7 * t), (0.33 + 0.055 * Math.cos(3 * t)) * h)
      rod(branch(0.06, -0.19), fork, 0.062, 0x453c34)
      for (let k = -1; k <= 1; k++) {
        const az = t + k * 0.39,
          span = 0.966 + 0.25 * Math.sin(2.13 * j + k)
        const next = local(span * Math.cos(az), h * (0.56 + 0.09 * Math.sin(j + 3 * k)), span * Math.sin(az))
        rod(fork, next, 0.023, 0x493e34)
        for (let a = -1; a <= 1; a++) {
          const tip = local(
            (span + 0.41) * Math.cos(az + a * 0.18),
            h * (0.772 + 0.141 * Math.cos(j * 2.19 + k + a)),
            (span + 0.41) * Math.sin(az + a * 0.18),
          )
          cable(next, tip, 0x443b31)
          const base = next.clone().lerp(tip, 0.48)
          cable(base, tip.clone().addScalar(0.11 * Math.sin(j + a + 0.2)), 0x57483c)
        }
      }
      const q = branch(1.05, 0.28 * h)
      addCrown(plants, q.x, q.y, q.z, h * 0.71, 4 + (j % 4), 0.54, (0.29 * j) % 1, 0.77)
    }
  }
  let last
  for (const [x, z] of spans) {
    const p = frame(x, H(x, z), z, 0.36)
    const tip = p.local(0, 7.23, 0)
    rod(p.local(0, -0.24, 0), tip, 0.114, 0x7f7769)
    rod(p.local(0, 0.02, 0), p.local(0, 1.195, 0), 0.123, 0xd6cfc0)
    p.lamp([0, 6.52, 0], [0, 7.188, 1.74], 0.85)
    if (last) {
      const sag = (j) =>
        last
          .clone()
          .lerp(tip, j / 10)
          .setY(last.y + ((tip.y - last.y) * j) / 10 - 0.97 * Math.sin((j * Math.PI) / 10))
      for (let i = 0; i < 10; i++) cable(sag(i), sag(i + 1), 0x464239)
    }
    last = tip
  }
  let seed = 10013
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const [x, z, rx, rz] of [
    [1293, -320, 14, 11],
    [1296, -324, 12, 14],
    [1305, -316, 10, 10],
    [1303, -335, 8, 14],
    [1239, -299, 9, 6],
    [1317, -329, 15, 12],
    [1302, -345, 15, 3],
    [1227, -310, 31, 5],
    [1217, -268, 32, 3],
    [1260, -225, 4, 13],
    [1240, -228, 3, 10],
  ]) {
    for (let j = 0; j < 460; j++) {
      const a = x + rx * (random() * 2 - 1),
        b = z + rz * (random() * 2 - 1)
      if (
        roadLookup.blocked(a, b, null, 0.62) ||
        onPioneerPaving(a, b, 0.36) ||
        Math.hypot(a - hatch[0], b - hatch[1]) < 0.96
      )
        continue
      plants.grass.push(a, H(a, b) - 0.064, b, 0.33 + 0.31 * random())
      if (j % 41 === 0 && (b > -305 || a < 1289 || a > 1319))
        plants.shrubs.push(
          a,
          H(a, b) - 0.136,
          b,
          1.04 + 1.62 * random(),
          4 + (j % 3),
          0.515,
          random(),
          random(),
        )
    }
  }

  // The low, sunny patch opens up the view of the end wall. Beyond the
  // drive the same flowers run up the slope, stopping shy of the house.
  for (let j = 0; j < 2900; j++) {
    const x = 1182 + 31 * random(), z = -373 + 29 * random()
    const endBank = x > 1200 && z < -347 && z > -362 && x + (z + 347.9) * 0.385 < 1206.8
    if ((!cornerLawn(x, z) && !endBank) || roadLookup.blocked(x, z, null, 0.36) || onPioneerPaving(x, z, 0.18)) continue
    const ground = H(x, z)
    plants.grass.push(x, ground - 0.031, z, 0.17 + 0.12 * random())
    if (j % 11 === 0) plants.flowers.push(x, ground - 0.056, z, 0.217)
    else if (Math.sin(x * 1.82) + Math.cos(z * 1.3) > 0.05) dandelion(petals, x, ground, z, j)
  }
  for (let j = 0; j < 96; j++) {
    const x = 1212 + 29 * random(), z = -366 + (x - 1212) * 0.38 + 4.36 * random()
    const size = 0.68 + random() * 1.09
    if (roadLookup.blocked(x, z, null, size * 0.8) || onPioneerPaving(x, z, size * 0.79)) continue
    plants.shrubs.push(x, H(x, z) - 0.06, z, size, 4 + (j % 4), 0.62, random(), random())
  }
}
