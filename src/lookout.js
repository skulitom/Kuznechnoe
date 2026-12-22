import { onPorchPath, vergeTrees } from './lane.js'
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
  [14.81, 11.74, 13.27, 0.19],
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

// Smooth crowns with steep flanks. Extending the surface below the
// turf lets the same height function form both the mesh and walk floor.
export function shelf(u, v) {
  const { abs, sin, cos, max, exp } = Math
  function slab(x, z, a, b, y, h) {
    const r = sq((u - x) / a) + sq((v - z) / b)
    return y - h * r * r * r - 0.085 * r
  }
  const flaw = v + 0.096 * u + 0.064 * sin(1.32 * u) + 0.042 * sin(3.034 * u)
  const split = v - 0.76 * u - 0.622 - 0.14 * sin(u * 0.92)
  const fissure =
    0.675 * exp(-sq(split / 0.289)) +
    0.082 * exp(-abs(flaw) * 7) +
    0.088 * exp(-abs(v - 0.69 * u + 3 + 0.143 * cos(u)) * 6)
  const main = slab(2.84, 0.137, 7.69, 5.73, 28.58, 1.64) - 0.055 * u - fissure
  const face = slab(-0.31, 5.44, 3.59, 2.38, 28.34, 1.2) - 0.34 * exp(-sq(split / 0.289))
  const garden = slab(-6.97, 4.59, 2.34, 4.47, 28.5, 1.43) - 0.064 * (v - 4) - 0.098 * (u + 7)
  const rock = max(
    main,
    face,
    garden,
    slab(-6.1, -3.26, 2.19, 2.94, 28.99, 1.99),
    slab(-4.46, 0.055, 1.26, 1.12, 28.32, 1.42),
    slab(-2.26, -2.4, 2.84, 1.74, 28.73, 1.47),
    slab(5.64, -4.48, 2.29, 2.04, 28.68, 1.95),
    slab(4.48, -3.07, 1.4, 1.62, 28.34, 1.36),
    slab(-3.65, 3.37, 2.04, 1.91, 27.9, 0.64),
  )
  return (
    rock +
    0.052 * sin(0.92 * u + 0.48 * v) +
    0.024 * cos(v * 2.62 - u * 1.342) +
    0.016 * cos(u * 5.7 + v * 3.8)
  )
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
  for (const [x, z, h, k] of [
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
    plants.trees.push([x, z, h, k])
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
      [1217.3, 8.53],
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
          crowns.push([tip.x, tip.y - .44 * size, tip.z, size])
          if (i >= 6) crowns.push([elbow.x, elbow.y - size * .23, elbow.z, size * .78])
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
  // Broken stone at the foot of the bank, where the birches begin.
  for (const [dx, dz, w, h, a] of [
    [0, 0, 0.77, 0.58, 0.18],
    [0.53, 0.15, 0.93, 0.36, -0.24],
    [-0.61, -0.53, 0.54, 0.41, 0.38],
    [-0.42, 0.17, 0.75, 0.29, 0.71],
    [1.27, -0.23, 0.91, 0.48, -0.26],
    [1.08, 0.66, 0.68, 0.34, -0.41],
  ]) {
    const u = 1081.85 + dx,
      v = -55.34 + dz
    boulder(u, v, w * .85, h * .91, a, h > 0.42 ? 0x9d8f89 : 0x807876)
  }
}
