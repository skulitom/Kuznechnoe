import { addCrown, dandelion } from './treePlacement.js'
import { trodden } from './pionerskayaPlan.js'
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
  [[1237.1, -365.5], [1236.5, -361.2], [1235.9, -356.1], [1235.5, -353.4]],
  [[1254.3, -358.9], [1252.3, -355.9], [1251.1, -350.5], [1250.5, -347.6]],
  [[1269.9, -353], [1268.2, -349.5], [1266.4, -344.7], [1265.4, -341.9]],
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

// The blue gates in pioner13.jpg have lost their paint unevenly. Fold
// three sides of each raised rib out of the sheet so it catches the sun
// from either end of the drive. The flat trough is the fourth face.
function hallGates({ local, box }, solid, grade) {
  const pitch = 1.372, start = .48, head = 2.58
  // The worn ridges stay lighter even in the shade beneath the canopy.
  const zinc = [
    [0x899da8, 0xa3b4be, 0x708491], [0x7898ac, 0x93aec1, 0x607d91],
    [0x9aabb3, 0xb1bfc5, 0x80939b], [0xa6b1b7, 0xc1c8c9, 0x909ba3],
    [0x809eb0, 0x9fb8c6, 0x678596],
  ]
  // One straight track above all ten leaves. The drive climbs over a
  // metre across the opening, so each pair has its own level threshold.
  box(7.34, 3.157, .056, 13.78, .49, .151, 0x807d74)
  box(7.34, head + .017, .135, 13.84, .079, .233, 0x424545)
  box(7.34, 2.956, .097, 13.82, .078, .195, 0x64655f)
  for (const k of [-1, 1]) {
    const x = 7.34 + 5 * pitch * k
    const jamb = (offset, y, z) => local(x + offset * k, y, z)
    solid.face([jamb(0, -1, .219), jamb(.387, -1, .042), jamb(.387, 3.4, .042), jamb(0, 3.4, .219)], 0xb6b6aa)
    solid.face([jamb(0, -1, .219), jamb(0, -1, 0), jamb(0, 3.4, 0), jamb(0, 3.4, .219)], 0x4a5255)
  }
  for (let pair = 0; pair < 5; pair++) {
    const a = start + pair * 2 * pitch, b = a + 2 * pitch
    const left = grade(local(a, 0, .31)), right = grade(local(b, 0, .31))
    const low = Math.min(left, right) - .17, top = Math.max(left, right) + .06, sill = top + .052
    box(a + pitch, (low + top) / 2, .178, 2 * pitch, top - low, .39, 0x817e75)
    box(a + pitch, sill - .026, .212, 2 * pitch, .052, .367, 0xaca69c)
    for (let leaf = 0; leaf < 2; leaf++) {
      const l = a + leaf * pitch, u = l + pitch / 2
      box(u, 2.763, .068, pitch - .06, .348, .124, 0x30393f)
      box(u, sill + .044, .128, pitch - .012, .088, .21, 0x59686d)
      const fold = (x1, d1, x2, d2, tint) => solid.face([
        local(x1, sill + .06, d1), local(x2, sill + .06, d2),
        local(x2, head, d2), local(x1, head, d1),
      ], tint)
      const rib = (pitch - .046) / 9
      for (let j = 0; j < 9; j++) {
        const x = l + .023 + j * rib
        const [paint, ridge, crease] = zinc[(2 * pair + leaf + (j % 4 === 2 ? 1 : 0)) % zinc.length]
        fold(x, .141, x + .024, .186, crease)
        fold(x + .024, .186, x + .069, .186, ridge)
        fold(x + .069, .186, x + .093, .141, crease)
        fold(x + .093, .141, x + rib, .141, paint)
      }
      // Return the crimped edges into the jambs and the central joint.
      for (const k of [-1, 1]) {
        const x = u + k * (pitch / 2 - .023)
        fold(x, .141, x + k * .019, .024, 0x576b75)
      }
    }
  }
}

export function pioneerHall({ data, scene, assets, H, frame, solid, tops, rod }) {
  const [, ring] = data.buildings.find(([id]) => id === hallId)
  const art = panels(scene, assets.pioner13)
  const floor = H(1319.5, -357.8)
  const entrance = frame(1312.7, floor, -360.4, 0.363)
  const { local, box } = entrance
  const grade = p => H(p.x, p.z) - floor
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
    const front = w > 10 && Math.cos(angle) > .9
    for (let j = 0; j < w; j += 1.862) {
      if (front) side.box(j, 4.519, .034, .044, 5.36, .081, 0xb3b2a8)
      else side.box(j, 4.44, .034, .044, 8.076, .081, 0x7a7974)
      side.box(j, 4.355, .077, .16, .12, .034, steel)
    }
    if (!front) continue
    // The high strip in pioner13.jpg is a run of separate, unevenly
    // clouded lights. Its divisions are closer than the seams below it.
    const count = Math.round(w / 1.03), pitch = w / count
    for (let j = 0; j < count; j++) {
      const a = pitch * j, b = pitch * (j + 1), point = (u, y) => side.local(u, y, .064)
      solid.face([point(a, 7.2), point(b, 7.2), point(b, 8.38), point(a, 8.38)],
        [0x515252, 0x585852, 0x494b49, 0x626461, 0x4c4a46][j % 5])
      side.box(a, 7.788, .098, .045, 1.24, .128, 0x8f8b7a)
    }
    side.box(w, 7.788, .098, .045, 1.24, .128, 0x8f8b7a)
    side.box(w / 2, 7.229, .101, w, .041, .127, 0x65645b)
    side.box(w / 2, 8.316, .081, w, .089, .123, 0x373937)
    side.box(w / 2, 7.167, .089, w, .092, .19, 0xbebeb6)
    side.box(w / 2, 8.39, .14, w, .076, .294, 0x383937)
    if (x < 1312.7) continue
    // The right-hand low screen stops at the sloping end. Turn the
    // horizontal folds up on the narrow blue leaf in its middle.
    const l = .92, r = w - 3, leaf = (l + r) / 2
    // The right wing stands uphill from the gates. Keep the folds and the
    // jambs together, with the step bedded into the earth at both ends.
    const base = Math.max(...[-.58, .58].map(dx => grade(side.local(leaf + dx, 0, .58))))
    const sill = base + 1.874
    for (const [a, b] of [[l, leaf - .51], [leaf + .51, r]]) {
      const u = (a + b) / 2
      side.box(u, base + .794, .094, b - a, 2.186, .198, 0xb9b6a8)
      side.box(u, base + 2.478, .093, b - a, 1.215, .191, 0x626d72)
      for (let k = 0; k < 8; k++) {
        const y = sill + .148 * k, p = (x, h, d) => side.local(x, y + h, d)
        solid.face([p(a, 0, .257), p(b, 0, .257), p(b, .122, .187), p(a, .122, .187)], 0x98a2a2)
      }
      for (const y of [base + .893, sill]) side.box(u, y, .19, b - a, .033, .055, 0x878780)
      side.box(u, base + .9, .194, .035, 1.82, .038, 0x989588)
    }
    side.box(leaf, base + 1.595, .118, 1, 2.96, .13, 0x9caaaf)
    for (let i = 0; i < 7; i++) side.box(leaf + (i - 3) * .132, base + 2.478, .201, .027, 1.14, .065, 0x81898b)
    side.box(leaf, base - .015, .297, 1.153, .36, .58, 0x815547)
    for (const k of [-1, 1]) side.box(leaf + k * .506, base + 1.609, .197, .044, 2.93, .058, 0x636d71)
    side.box(leaf, sill, .211, 1.04, .067, .107, 0x788087)
    side.box(leaf, base + 1.184, .234, .39, .032, .043, steel)
    for (const k of [-1, 1]) side.box(leaf + k * .17, base + 1.184, .194, .041, .046, .077, steel)
    side.box(leaf, base + 3.121, .134, r - l + .18, .091, .363, 0x484d50)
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
  // The ribbed canopy fascia has a repeating shallow V brace. Keep
  // the same projection and tuck both ends of each brace under the cap.
  box(7.34, 3.94, 2.087, 15.77, .102, .194, 0xc3bfb2)
  for (let k = 0; k < 5; k++) {
    const y = 3.455 + k * .097
    box(7.34, y, 2.135, 15.66, .042, .076, 0xb2aca3)
    for (const x of [-.493, 15.173]) box(x, y, 1.077, .074, .042, 2.131, 0xa39d95)
  }
  box(7.34, 3.398, 2.109, 15.74, .058, .159, 0x675e58)
  const span = 15.62 / 13
  for (let k = 0; k < 13; k++) {
    const x = 7.34 + (k - 6) * span
    for (const s of [-1, 1]) rod(local(x, 3.41, 2.178), local(x + s * span / 2, 3.932, 2.178), .018, 0x655a51)
  }
  for (const x of [3.52, 11.16]) {
    box(x, 3.364, 1.879, .48, .083, .251, 0x52514b)
    box(x, 3.301, 1.879, .356, .061, .196, 0xc6bfac)
  }
  for (let i = 0; i < 13; i++) box(0.31 + 1.17 * i, 3.397, 0.939, 0.068, 0.106, 2.11, steel)
  hallGates(entrance, solid, grade)
  // Two paper notices against the blue gates. Their contents are illegible.
  box(7.34, 2.064, .225, .981, .667, .082, 0x684b37)
  box(7.34, 2.064, .276, .894, .582, .029, 0xb49b6e)
  box(7.133, 1.944, .301, .369, .234, .023, 0xe1dfd1)
  box(7.562, 2.029, .302, .339, .436, .025, 0xd0ab71)
  for (const k of [-1, 1]) {
    box(7.133 + k * .148, 2.035, .315, .019, .019, .012, 0x734638)
    box(7.562 + k * .135, 2.216, .317, .019, .019, .012, 0x52606b)
  }
  for (let j = 0; j < 3; j++) box(7.12, 1.959 - j * .036, .316, j === 2 ? .181 : .289, .013, .011, 0x817770)
  art.finish()
}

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
  pioneerHall({ data, scene, assets, H, frame, solid, tops, rod })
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
      addCrown(plants, q.x, q.y, q.z, h * 0.71, 4 + (j % 4), 0.54, (0.29 * j) % 1, 0.77, 0)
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
    const ground = H(x, z), high = 0.17 + 0.12 * random()
    if (trodden(x, z)) continue
    plants.grass.push(x, ground - 0.031, z, high)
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
