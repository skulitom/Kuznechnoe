import { onPorchPath, vergeTrees } from './lane.js'
import { jointed, rockBack, slabOutline } from './outcropPlan.js'
import { bankPath, bankTrees, gablePath } from './gagarinaFork.js'

// Local axes run down the rock towards Gagarina and across its crown.
// Dimensions below the 4 m terrain resolution are visual estimates.
export const hill = { x: 1089, z: -24, angle: (-146 * Math.PI) / 180, rx: 13, rz: 11 }
const c = Math.cos(hill.angle),
  s = Math.sin(hill.angle)
export const hillPoint = (u, v) => [hill.x + c * u - s * v, hill.z + s * u + c * v]
const sq = (x) => x * x
export const hillTrees = [
  [15.93, -6.82, 12.4, 0.171, true],
  [15.49, -4.66, 11.57, 0.173, true],
  [17.66, -1.45, 11.98, 0.157, true],
  [14.12, 1.71, 10.3, 0.165, true],
  [14.38, 2.86, 9.24, 0.106],
  [18.31, 2.65, 10.58, 0.124, true],
  [13.88, 6.52, 10.75, 0.139],
  [12.4, 16.96, 13.27, 0.19],
  [11.17, 14.77, 9.83, 0.161],
  [5.78, 14.1, 14.17, 0.143],
  [-0.97, 11.52, 12.27, 0.134],
  [-5.21, 11.8, 14.5, 0.175],
  [-7.52, 13.35, 14.6, 0.171],
  [-15.87, 2.78, 9.84, 0.118],
  [-11.81, -3.66, 11.3, 0.144, true],
  [-5.05, -8.33, 12.63, 0.203],
  [-1.86, -5.49, 7.67, 0.11],
  [3.88, -7.58, 10.42, 0.122],
  [9.77, -10.13, 13.6, 0.21],
  [14.26, -11.94, 12.79, 0.18],
].map(([u, v, ...tree]) => [...hillPoint(u, v), ...tree])

// Low crowns with straight broken edges, lying in sheets. Extending the surface
// below the turf lets the same height function form both the mesh and walk floor.
const outlines = Array.from({ length: 9 }, (_, i) => slabOutline(i + 1))
function crown(u, v) {
  const { sin, cos, max, exp, abs } = Math
  const slab = (i, x, z, a, b, y, h) => {
    const r = outlines[i]((u - x) / a, (v - z) / b) ** 2
    return y - h * r * r * r - 0.085 * r
  }
  const main = slab(0, 2.84, 0.137, 7.69, 5.73, 28.58, 1.64) - 0.055 * u
  const garden = slab(1, -6.97, 4.59, 2.34, 4.47, 28.5, 1.43) - 0.064 * (v - 4) - 0.098 * (u + 7)
  const rock = max(
    main,
    garden,
    slab(2, -0.31, 5.44, 3.59, 2.38, 28.34, 1.2),
    slab(3, -6.1, -3.26, 2.19, 2.94, 28.99, 1.99),
    slab(4, -4.46, 0.055, 1.26, 1.12, 28.32, 1.42),
    slab(5, -2.26, -2.4, 2.84, 1.74, 28.73, 1.47),
    slab(6, 5.64, -4.48, 2.29, 2.04, 28.68, 1.95),
    slab(7, 4.48, -3.07, 1.4, 1.62, 28.34, 1.36),
    slab(8, -3.65, 3.37, 2.04, 1.91, 27.9, 0.64),
  )
  return rock + 0.052 * sin(0.92 * u + 0.48 * v) + 0.024 * cos(v * 2.62 - u * 1.342)
}
const sheets = jointed(crown, { angle: 0.65, wide: 1.7, long: 2.9, sheet: 0.2, uneven: 0.06, seam: 0.075 })
export function shelf(u, v) {
  const { abs, sin, exp } = Math
  // The open split runs right through the crown.
  const split = v - 0.76 * u - 0.622 - 0.14 * sin(u * 0.92)
  const flaw = v + 0.096 * u + 0.064 * sin(1.32 * u) + 0.042 * sin(3.034 * u)
  return sheets(u, v, 0.72) - (u > -4.4 ? 0.675 * exp(-sq(split / 0.289)) + 0.07 * exp(-abs(flaw) * 8) : 0)
}

// The long back of rock that runs down the bank to Gagarina, measured in the street
// views from the fork in August 2019 and spring 2025. Its west edge, bare crest and
// steep mossy toe are visible. The part behind the bushes is an estimate.
const back = rockBack([
  [1076.2, -55.1, 2.2, 0.72], [1078.4, -51.2, 3, 0.6], [1081.3, -45, 2.9, 0.34],
  [1085.6, -37.8, 2.6, 0.36], [1089.2, -31, 3.4, 0.55], [1090, -27, 3, 0.45],
], [1.9, 3])
const shoulder = rockBack([
  [1083.6, -51.4, 2.3, 0.4], [1084.7, -47.6, 3.2, 0.44], [1087.4, -41.5, 2.5, 0.3],
], [1.6, 2.4])
const bankSheets = jointed((x, z) => Math.max(back(x, z), shoulder(x, z)),
  { angle: 0.42, wide: 1.9, long: 3.4, sheet: 0.17, uneven: 0.05, seam: 0.05 })
export function bankRock(x, z) {
  // Broken at the toe and smooth on the slope that faced the ice.
  const toe = Math.min(1, Math.max(0, (-48 - z) / 6)), east = Math.min(1, Math.max(0, (x - 1081) / 4))
  return bankSheets(x, z, 0.22 + 0.24 * toe + 0.2 * east) + 0.04 * Math.sin(1.7 * x + 0.8 * z)
}

const cosine = Math.cos(hill.angle), sine = Math.sin(hill.angle)
export const hillRock = {
  box: [1070, -60, 1104, -8],
  // Turn the grid to the joints of the bank.
  angle: 0.42,
  step: 0.14,
  top(x, z, ground) {
    const dx = x - hill.x, dz = z - hill.z
    const u = dx * cosine + dz * sine, v = dz * cosine - dx * sine
    const crest = Math.abs(u) < hill.rx && Math.abs(v) < hill.rz ? shelf(u, v) : -Infinity
    return Math.max(crest, ground + bankRock(x, z))
  },
  // Cushions cover the steep toe and the shoulder under the trees, with a bare strip between.
  moss(x, z) {
    const strip = Math.exp(-(((x - 1080.4 - 0.58 * (z + 45)) / 2.1) ** 2)), toe = Math.min(1, Math.max(0, (-51 - z) / 4))
    return z > -32 ? 0.2 : 0.74 - 0.66 * strip * (1 - toe) + 0.22 * toe
  },
}

export function hillGarden(H, ground, plants, roads, tree) {
  let seed = 42157
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const bush = (x, z, h) =>
    plants.shrubs.push(
      x,
      ground(x, z) - 0.15 * h,
      z,
      h,
      4 + Math.floor(4 * rand()),
      rand() * 0.8,
      rand() * 0.74,
      rand(),
    )
  const clump = (x, z, h, r, n) => {
    for (let j = 0; j < n; j++) {
      const a = rand() * 6.28,
        d = r * Math.sqrt(rand())
      const X = x + d * Math.cos(a),
        Z = z + d * Math.sin(a)
      if (!roads.blocked(X, Z, null, 0.45)) {
        const size = h * (0.36 + rand() * 0.72)
        if (onPorchPath(X, Z, size) || (X >= 1118 && roads.blocked(X, Z, null, size * 0.82 + 0.49))) {
          rand()
          rand()
          rand()
          rand()
        } else bush(X, Z, size)
      }
    }
  }
  // On the crest and the three pines just above the road the orange
  // limbs show through small, separated fans of needles.
  const needles = []
  const spray = (x, y, z, size) => needles.push([x, y, z, size * 1.12])
  for (const [x, z, h, r, pine] of hillTrees)
    tree(x, z, h, r, pine, pine && spray)
  for (const [x, z, h, r, pine, open] of bankTrees) {
    if (open) continue
    if (pine) tree(x, z, h, r, true, spray)
    else plants.trees.push([x, z, h * .85, x > 1070 ? 2 : 0])
  }
  for (const [u, v, h, r, n] of [
    [-1.64, -4.51, 3.34, 1.49, 19],
    [2.76, -8.9, 5.6, 3.25, 18],
    [11, -12.3, 6.4, 4.73, 33],
    [-7.54, -5.86, 3.89, 2.24, 13],
    [-9, -2.43, 1.66, 2, 10],
    [-11.17, 0.53, 3.37, 1.51, 19],
    [-14.32, 0.71, 3.84, 2.15, 20],
    [-3.26, 9.77, 5.8, 2.34, 25],
    [-5.4, 12.7, 5.63, 3.32, 26],
    [-9.01, 13.2, 4.33, 2.03, 17],
    [3.76, 10.5, 4.71, 1.88, 17],
    [10.12, 13.45, 2.46, 1.51, 12],
    [12, 8.03, 1.62, 1.14, 10],
  ])
    clump(...hillPoint(u, v), h, r, n)
  for (let j = 0; j < 5600; j++) {
    const u = rand() * 26 - 10.5,
      v = rand() * 21 - 10.5
    const [x, z] = hillPoint(u, v),
      groundY = ground(x, z)
    const height = groundY - H(x, z)
    const split = Math.abs(v - 0.76 * u - 0.622 - 0.14 * Math.sin(u * 0.92))
    if (height > 0.083 && (split > 0.24 || u < -0.38 || rand() > 0.77)) continue
    if (roads.blocked(x, z, null, 0.15)) continue
    const h = height > 0.08 ? 0.14 + rand() * 0.244 : 0.08 + rand() * (u > 9 ? 0.39 : 0.25)
    plants.meadow.push(x, groundY - 0.032, z, h)
  }
  // Thin tussocks tucked under the ledges and along the cracks. Sample
  // the same height at their roots that the camera follows on the rock.
  for (let i = 0; i < 550; i++) {
    const u = 9.18 * Math.sin(i * 1.874),
      v = 7.46 * Math.cos(i * 1.127)
    const [x, z] = hillPoint(u, v)
    const y = ground(x, z)
    if (y - H(x, z) < 0.093 || roads.blocked(x, z, null, 0.46)) continue
    const slope = Math.abs(ground(x + 0.24, z) - y) + Math.abs(ground(x, z + 0.243) - y)
    if (slope < 0.085 || slope > 0.54) continue
    plants.grass.push(x, y - 0.022, z, 0.154 + 0.195 * Math.sin(i) ** 2)
  }
  // Tree cover by the turn, including the low birches and the darker
  // understorey visible behind the roadway.
  for (const planted of [
    [1047, -47, 7.2, 2],
    [1043, -39, 3.8, 0],
    [1044, -43, 4.6, 1],
    [1042, -34, 9, 0],
    [1039, -46, 2.8, 1],
    [1045, -53, 4.7, 1],
    [1041, -54, 3.5, 1],
    [1049, -51, 4.3, 1],
    [1051, -49, 5.8, 0],
    [1089, -47, 5.8, 0],
    [1097, -49, 7.5, 2],
    [1106, -52, 6.3, 0],
    [1109, -45, 9, 1],
    [1111, -43, 11.4, 0],
    [1114, -38, 12.1, 2],
    [1110, -12.5, 11.5, 1],
    [1112, -17, 9.43, 1],
    [1109, -38, 11.5, 2],
    [1122, -47, 7.6, 1],
    [1118, -41, 6.3, 1],
    ...vergeTrees,
    [1225, 5, 5, 2],
    [1224, 19, 10.13, 1],
    [1202, 10.47, 13.2, 1],
  ]) {
    const [x, z, h] = planted
    // Those of the verge are planted with the lane.
    if (!vergeTrees.includes(planted)) plants.trees.push(planted)
    clump(x, z, h * 0.32, 2.92, 8)
  }
  for (const [x, z, h, r, n] of [
    [1049, -44, 2.1, 5, 27],
    [1048, -51, 1.57, 3, 15],
    [1108, -44, 1.76, 3, 14],
    [1115, -40, 3.3, 2, 15],
    [1121, -46, 3.6, 2.33, 18],
    [1133, -41, 1.74, 2, 14],
    [1230.9, 10.07, 3.26, 1.69, 13],
    [1229, 19.5, 4.6, 1.91, 11],
    [1216, 16.5, 6.31, 3, 21],
  ])
    clump(x, z, h, r, n)
  // Moss and the band of grass between the smaller slabs.
  for (let i = 0; i < 2070; i++) {
    const u = -6.83 + rand() * 3.18,
      v = rand() * 6.39 - 0.55
    const [x, z] = hillPoint(u, v)
    const y = ground(x, z)
    if (y < 28.19 + 0.109 * Math.sin(u * 2.3 + v)) plants.meadow.push(x, y - 0.04, z, 0.127 + rand() * 0.258)
  }
  for (let i = 0; i < 1930; i++) {
    const x = 1068 + rand() * 44,
      z = -60 + rand() * 22
    if (roads.blocked(x, z, null, 0.24)) continue
    plants.meadow.push(x, H(x, z) - 0.018, z, 0.11 + rand() * 0.25)
  }
  for (let i = 0; i < 81; i++) {
    const u = 9 + rand() * 88,
      v = 5 + rand() * 7.6
    const x = 1121.7 + 0.9328 * u - 0.3615 * v,
      z = -30.8 + 0.3615 * u + 0.9328 * v
    if (roads.blocked(x, z, null, 0.78)) continue
    if (i % 4 === 0) plants.trees.push([x, z, 6.34 + rand() * 7.43, i % 3])
    clump(x, z, 1.56 + rand() * 2.72, 1.19, 5)
  }
  return needles
}

// Worn shortcuts at the junction, approximate between mapped drives.
export const hillPaths = [
  [bankPath, .82],
  [gablePath, .82],
  [
    [
      [1120.2, -30.4],
      [1121.2, -28.9],
      [1146.2, -19.21],
      [1186.6, -3.72],
      // Ease towards the gable before the utility pole at the steps.
      [1211.25, 6.12],
      [1217.3, 7.93],
      [1220.9, 8.35],
    ],
    0.83,
  ],
]
export const gardenLamp = [1207.54, 10.73]

export function hillFixtures({ H, V, frame, rod, cable, strip, footway, boulder, plants }) {
  // The three slender trees beside the stones have tall forked trunks.
  // Leave the bank visible through the lower branches even in summer.
  for (const [x, z, h, r, , open] of bankTrees) {
    if (!open) continue
    const { local } = frame(x, H(x, z), z, x * 3.65)
    const bark = 0x736b59, tips = 0x514f40, crowns = []
    let base = local(0, -.19, 0)
    for (let i = 0; i < 9; i++) {
      const f = (i + 1) / 9
      const next = local(.49 * f + .11 * Math.sin(6 * f), h * f, .28 * f * f)
      rod(base, next, r * (1.09 - f), i < 4 ? 0x958b76 : bark)
      if (i > 1) {
        for (const side of [-1, 1]) {
          const a = 2.34 * i + side * 1.43, d = h * (.235 - .159 * f)
          const tip = local(.46 * f + Math.sin(a) * d, h * (f + .078 + side * .024), Math.cos(a) * d)
          const elbow = base.clone().lerp(tip, .53)
          elbow.y -= .22
          rod(base, elbow, .052 - .035 * f, bark)
          rod(elbow, tip, .029 - .021 * f, tips)
          for (const k of [-1, 1]) {
            const end = tip.clone().add(V(k * .56, .78, -.46 * side))
            cable(elbow, end, tips)
            cable(tip, end.clone().add(V(.15, .21, .32)), tips)
            cable(end, end.clone().add(V(k * .27, .4, side * .31)), tips)
          }
          const size = (1.21 + .44 * Math.cos(i * 5.6 + a + x)) * (i < 4 ? .59 : 1.08)
          crowns.push([tip.x, tip.y - .44 * size, tip.z, size, .44])
          if (i >= 6) crowns.push([elbow.x, elbow.y - size * .23, elbow.z, size * .78, .23 / .78])
        }
      }
      base = next
    }
    plants.trees.push([x, z, h, 1, 0, crowns])
  }
  for (const [line, w] of hillPaths)
    strip(footway, line, w + 0.32, 0.043, line === gablePath ? 0xe9decc : 0xb19f8c, 2.9)
  // The flared asphalt at the turn is laid once by gagarinaCourt.
  const steel = 0x555151
  function span(a, b, sag) {
    let p = a
    for (let i = 1; i <= 18; i++) {
      const t = i / 18,
        q = a.clone().lerp(b, t)
      q.y -= 4 * sag * t * (1 - t)
      cable(p, q, 0x393634)
      p = q
    }
  }
  const [x, z] = gardenLamp
  const { local, lamp } = frame(x, H(x, z), z, 0.37)
  rod(local(0, -0.38, 0), local(0, 5.77, 0), 0.101, 0x8c8175)
  lamp([0, 5.48, 0], [0, 5.96, -0.75], 0.65)
  span(local(0, 5.48, 0), V(1228.36, H(1228.36, 9.03) + 4.88, 9.03), 0.68)
  rod(V(1228.36, H(1228.36, 9.03) - 0.32, 9.03), V(1228.36, H(1228.36, 9.03) + 5, 9.03), 0.074, steel)
  for (const [a, b] of [
    [
      [1123.4, 37.75, -32.5],
      [1086.17, 46.7, 4.67],
    ],
    [
      [1123.4, 37.75, -32.5],
      [1030.08, 40.7, -57.3],
    ],
    [
      [1216.9, 37.75, 4.2],
      [1230.7, 42.4, 44.68],
    ],
  ]) {
    const p = V(...a),
      q = V(...b)
    rod(p.clone().setY(p.y - 0.83), p.clone().setY(p.y + 0.72), 0.028, steel)
    rod(q.clone().setY(q.y - 2.49), q.clone().setY(q.y + 0.72), 0.028, steel)
    for (let i = 0; i < 2; i++)
      span(p.clone().setY(p.y + 0.36 * i), q.clone().setY(q.y + 0.29 * i), 2.53 + i * 0.21)
  }
  // Broken stone at the foot of the bank, left of the tall aspen in both street views.
  for (const [dx, dz, w, h, a] of [
    [0, 0, 1.22, 0.86, 0.18],
    [0.86, 0.42, 1.02, 0.74, -0.24],
    [0.28, 0.83, 0.94, 1.06, 0.38],
    [-0.74, 0.42, 0.86, 0.6, 0.71],
    [1.62, 0.12, 0.8, 0.52, -0.26],
    [-0.62, -0.42, 0.56, 0.36, -0.41],
  ]) boulder(1078.2 + dx, -57.1 + dz, w * 0.638, h * 0.769, a, h > 0.42 ? 0xa79a94 : 0x8b827f)
}
