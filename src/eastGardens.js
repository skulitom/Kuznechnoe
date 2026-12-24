import { parked, eastTrees, rings, fence, climbingFrame, playPosts, bench, pole } from './eastLayout.js'

import { onPorchPath } from './lane.js'
import { paths as bankPaths, forty } from './novostroyekAscent.js'
import { site } from './allotmentPlan.js'

const wornGround = bankPaths.flatMap((line) =>
  line.slice(1).map(([x, z], i) => {
    const [a, b] = line[i]
    return site((a + x) / 2, (b + z) / 2, Math.hypot(x - a, z - b) + 0.2, 1.46, Math.atan2(z - b, x - a))
  }),
)

// Clear the automatic tree samples only on the photographed approaches.
export const onEastLawn = (x, z) =>
  (x > 901 && x < 947 && z > -262 && z < -215 && Math.abs((x - 943) * 0.357 - (z + 235.4) * 0.934) < 14) ||
  (x > 1159 && x < 1214 && z > -461 && z < -377 && x + 0.38 * z > 1001) ||
  (x > 932 && x < 1057 && z > -345 && z < -155 && x + 0.38 * z > 856 && x + 0.38 * z < 938) ||
  (x > 1295 && x < 1366 && z > -202 && z < -138) ||
  (x > 1310 && x < 1381 && z > -228 && z < -201 && z > x * 0.98 - 1556) ||
  (x > 1203 && x < 1278 && z > -159 && z < -111) ||
  (x > 1120 && x < 1174 && z > -133 && z < -114) ||
  (x > 1286 && x < 1309 && z > -193 && z < -152) ||
  (x > 1144 && x < 1212 && z > -151 && z < -121) ||
  (x > 858 && x < 933 && z > -36 && z < 17) ||
  (x > 977 && x < 1020 && z > -23 && z < 10) ||
  (x > 994 && x < 1069 && z > -145 && z < -71) ||
  (x > 1033 && x < 1109 && z > -74 && z < -41) ||
  (x > 1120 && x < 1231 && onPorchPath(x, z, 10)) ||
  (x > 1124 && x < 1170 && z > -97 && z < -45) ||
  (x > 1140 && x < 1211 && z > 76 && z < 110) ||
  (x > 902 && x < 923 && z > 1031 && z < 1056) ||
  (x > 905 && x < 970 && z > 1087 && z < 1153)
export function eastGardens({
  plants,
  shade,
  grass,
  shrub,
  random,
  H,
  frame,
  rod,
  roadLookup,
  pad,
  gravel,
  asphalt,
}) {
  const base = ([x, z, a = 0]) => frame(x, H(x, z), z, a)
  const paint = 0x437656,
    steel = 0x525452
  const hedge = (x, z, a, b, h, w = 1) => {
    const n = Math.ceil(Math.hypot(a - x, b - z) * 3.64)
    for (let j = 0; j <= n; j++) {
      const u = x + ((a - x) * j) / n + (random() - 0.5) * w,
        v = z + ((b - z) * j) / n + (random() - 0.5) * w
      if (!roadLookup.blocked(u, v, null, 0.36) && !parked.some(([x, z]) => Math.hypot(x - u, z - v) < 2.48))
        shrub(u, v, h * (0.52 + 0.5 * random()))
    }
  }
  for (const [x, z, h, k, lift] of eastTrees) {
    const { local } = base([x, z])
    const c = k < 0 ? 0x684b38 : 0x534c42
    const radius = h * (k < 0 ? 0.016 : 0.0126)
    const point = (v, u = 0, w = 0) => local(u + (k < 0 ? 0 : 0.009) * v, v, w - (k < 0 ? 0 : 0.011) * v)
    rod(point(-0.27), point(h * 0.44 + lift), radius, c)
    // Lime wash lies over the bark, whose thickness follows from the hue of the tree.
    const white = (x > 935 && x < 997 && z > -260 && z < -220) || x === 902.5 || (x > 1170 && z > -143 && z < -112)
    const hue = white ? Math.abs(x * 0.37) % 1 : undefined
    if (white) {
      const bark = Math.max(radius, h * 0.0187 * (0.82 + 0.36 * hue)) + 0.006
      rod(point(-0.091), point(0.4), bark * 1.24, 0xc6c5b7)
      rod(point(0.36), point(1.46), bark, 0xc6c5b7)
    }
    for (let j = 0; j < 8; j++) {
      const a = j * 2.39,
        d = h * (0.073 + 0.08 * random())
      const y = lift + 0.25 * h + j * h * 0.027
      rod(point(y - 0.26), point(y + 0.081 * h, d * Math.cos(a), d * Math.sin(a)), radius * 0.37, c)
    }
    plants.trees.push([x, z, h, k, lift, undefined, undefined, hue])
    shade(x, z, 0.92, 0.432)
  }
  for (const [x, z, dx, dz, n] of [
    [959, 1092, 24, 9, 922],
    [939, 1133, 19, 9, 752],
    [922, 1115, 17, 12, 1157],
    [907, 1044, 11, 15, 390],
    [779, 839, 9, 12, 380],
    [1170, 89, 33, 16, 1261],
    [900, -4, 22, 17, 1453],
    [882, -31, 21, 16, 585],
    [1001, -6, 9, 21, 490],
    [988, 4, 12, 7, 470],
    [1024, -90, 28, 10, 1030],
    [1039, -99, 24, 9, 922],
    [1021, -125, 9, 34, 697],
    [1148, -67, 29, 28, 2677],
  ])
    grass(x, z, dx, dz, n)
  // Grass between the long stair and the worn tracks on either side.
  for (const side of [-1, 1])
    for (let j = 0; j < 1246; j++) {
      const t = random(),
        w = side * (0.85 + random() ** 2 * 3.313)
      const [u, v] = forty.point(forty.len * t, -w)
      if (!roadLookup.blocked(u, v, null, 0.097)) {
        const height = 0.074 + random() * 0.262
        if (Math.abs(w) > forty.width / 2 + 0.21 && !wornGround.some((p) => p.contains(u, v, 0.16)))
          plants.meadow.push(u, H(u, v) - 0.024, v, height)
      }
    }
  // Taller meadow on the uncut plots, including the garden at No. 8.
  for (const [x, z, w, d, n] of [
    [1150, -66, 22, 21, 1781],
    [902, -3, 13, 15, 637],
    [920, 1117, 10, 6, 424],
    [1160, 89, 23, 8, 685],
  ]) {
    for (let j = 0; j < n; j++) {
      const u = x + (random() - 0.5) * w,
        v = z + (random() - 0.5) * d
      if (!roadLookup.blocked(u, v, null, 0.53))
        plants.meadow.push(u, H(u, v) - 0.029, v, 0.236 + random() * 0.473)
    }
  }
  for (const args of [
    [946, 1097, 947, 1108, 0.94],
    [952, 1097, 948, 1099, 0.625],
    [945, 1133, 939, 1138, 1.47],
    [951, 1131, 959, 1145, 1.34],
    [918, 1119, 926, 1116, 1.56, 3.08],
    [921, 1118, 930, 1117, 1.19, 1.83],
    [892, 1021, 898, 1032, 1.43],
    [778.6, 838.1, 780.4, 841.2, 2.59],
    [789.6, 855, 791.1, 860, 1.72],
    [783.6, 846.7, 782.6, 845.6, 3.26],
    [1152, 81, 1157, 83, 1.42],
    [907, -9, 912, -5, 1.33, 3.5],
    [900, 1, 909, 3, 0.94],
    [882, -29, 890, -48, 1.41, 1.92],
    [1005, 1, 1009, -7, 1.82],
    [985, 4.45, 989, 5.3, 1.49],
    [966, -28, 967.6, -32, 1.01],
    [970, -34, 973, -41, 1.39],
    [1033, -86, 1031, -86.5, 1.16],
    [1014, -91.4, 1011, -92.9, 1.36],
    [1005, -92.94, 999, -95.1, 1.488],
    [1037, -96, 1047, -100, 1.54, 2.87],
    [1021, -112, 1022, -107, 2.41],
    [1016, -104, 1021, -107, 1.66],
    [1014, -126, 1027, -137, 2.77, 2.26],
    [1147, -67, 1157, -72, 2.47, 2.69],
  ])
    hedge(...args)
  // Local gravel paths, parking aprons and hardstandings. Keep the top
  // slightly below the road mesh. Each is split along the terrain grid.
  for (const quad of [
    [
      [960, 1090],
      [962, 1090],
      [972, 1108],
      [971, 1109],
    ],
    [
      [970, 1107.5],
      [979, 1101],
      [981, 1103],
      [971, 1108.7],
    ],
    [
      [964, 1103],
      [974, 1096],
      [973, 1094],
      [963, 1101],
    ],
    [
      [937.6, 1126],
      [940.4, 1137],
      [945, 1134.8],
      [945.7, 1127.2],
    ],
    [
      [907, 1055.5],
      [889, 1060],
      [889, 1057],
      [907.6, 1052.35],
    ],
    [
      [785, 841],
      [790, 851],
      [784, 855],
      [779, 845],
    ],
    [
      [1010, -131],
      [1024, -125],
      [1014, -102],
      [1001, -104],
    ],
    [
      [1004, -129],
      [1010, -131],
      [1001, -104],
      [991, -107],
    ],
    [
      [1029, -83],
      [1039, -91],
      [1056, -83],
      [1051, -74],
    ],
    [
      [1046, -93],
      [1052, -91],
      [1049, -84],
      [1043, -86],
    ],
  ])
    pad(gravel, quad, 0.039, 0xb6afaa)
  for (const quad of [
    [
      [986, -5],
      [995, 0],
      [1004, -21],
      [994, -23],
    ],
    [
      [965, -24],
      [976, -32],
      [981, -27],
      [967, -19],
    ],
    [
      [779, 846],
      [785, 841],
      [779, 832],
      [773, 836.8],
    ],
  ])
    pad(asphalt, quad, 0.041, 0x969390)
  // Concrete chambers at No. 8. The low cover and the upright ring are
  // separate and their tops are set relative to the nearby ground.
  for (const [x, z, r, h] of rings) {
    const { local } = base([x, z])
    const upright = h > 0.5
    rod(local(0, -0.177, 0), local(0, h, 0), r, 0x868078)
    rod(local(0, h, 0), local(0, h + 0.036, 0), r + 0.016, 0x9a9690)
    rod(local(0, h + 0.03, 0), local(0, h + 0.096, 0), upright ? r * 0.83 : r * 0.57, 0x4f4e4b)
    if (!upright) rod(local(0, h + 0.083, 0), local(0, h + 0.142, 0), r * 0.529, 0x796a5c)
    shade(x, z, r * 1.81, 0.57)
  }
  {
    const { box, local } = base(fence)
    for (let j = 0; j < 33; j++) {
      const u = j * 0.256,
        p = local(u, 0, 0),
        b = H(p.x, p.z) - H(fence[0], fence[1]),
        h = 1.426 - 0.173 * random()
      box(u, b + h / 2, 0, 0.133, h, 0.058, [0x7f786d, 0x958e7f, 0x908273, 0x6c6762][j % 4])
      if (j % 8 === 0) box(u, b + 0.671, -0.072, 0.103, 1.573, 0.113, 0x6b6258)
    }
    for (const y of [0.448, 1.08]) box(4.14, y, -0.056, 8.33, 0.097, 0.046, 0x766f60)
    // Prunings piled against the station-side pickets in photo 186284.
    for (let i = 0; i < 68; i++) {
      const x = 6.7 + 2.2 * Math.sin(4.18 * i)
      const z = 0.91 + 0.53 * Math.cos(1.6 * i)
      const tip = (u, v, w) => {
        const p = local(u, 0, w)
        p.y = H(p.x, p.z) + v
        return p
      }
      const h = 0.11 + 0.5 * (1 - Math.abs(z - 0.91)) * (i % 9) / 8
      const c = [0x645343, 0x957b59, 0x746554, 0x4c4738][i % 4]
      const mid = tip(x, h, z)
      rod(tip(x - 0.94, 0.015, z - 0.22), mid, 0.023, c)
      rod(mid, tip(x + 0.74, h * 0.72, z + 0.17), 0.017, c)
      rod(mid, tip(x + 0.41, h + 0.19, z - 0.24), 0.011, c)
    }
  }
  {
    const { box, local } = base(bench)
    for (let j = 0; j < 4; j++) {
      box(0, 0.477, j * 0.129 - 0.197, 2.62, 0.055, 0.11, paint)
      box(0, 0.627 + j * 0.113, 0.222, 2.62, 0.088, 0.05, paint)
    }
    for (const u of [-0.985, 0.985]) {
      for (const w of [-0.195, 0.197]) box(u, 0.192, w, 0.063, 0.542, 0.05, steel)
      box(u, 0.417, 0, 0.067, 0.059, 0.562, steel)
      rod(local(u, 0.362, 0.239), local(u, 1.016, 0.262), 0.031, steel)
    }
    shade(bench[0], bench[1], 1.74, 0.41, 0.7, bench[2])
  }
  {
    const { local, lamp } = base(pole)
    rod(local(0, -0.218, 0), local(0, 8.281, 0), 0.098, 0x655345)
    rod(local(0, -0.271, 0), local(0, 2.317, 0), 0.108, 0xa79f8f)
    lamp([0, 8.04, 0], [0.84, 8.67, 0.467], 0.71)
    for (const s of [-1, 1]) {
      const last = local(0, 7.87 + 0.227 * s, 0)
      for (let j = 1; j < 13; j++) {
        const v = j / 12,
          p = local(23 * v, 7.87 + 0.227 * s - 0.77 * Math.sin(v * Math.PI), 8.65 * v)
        rod(last, p, 0.01, steel)
        last.copy(p)
      }
    }
  }
  // Horizontal bars in the grass at Gagarina 8. Leave room below the
  // beams for walking. The vertical ladder has its own collision surface.
  {
    const { local } = base(climbingFrame)
    const tube = (a, b, c = 0xa34632) => rod(local(...a), local(...b), 0.031, c)
    for (const [u, w, y, c] of playPosts) {
      tube([u, -0.44, w], [u, y + 0.071, w], c)
      const p = local(u, 0, w)
      shade(p.x, p.z, 0.439, 0.292)
    }
    for (const w of [-0.693, 0.693]) {
      tube([-0.33, 2.08, w], [0.93, 2.08, w], 0x467343)
      tube([-1.74, 1.84, w], [-0.33, 1.84, w], 0xb49134)
    }
    for (let j = 0; j < 8; j++)
      tube([-0.33, 0.261 + j * 0.248, -0.693], [-0.33, 0.261 + j * 0.248, 0.693], 0xbca237)
    for (let j = 0; j < 5; j++)
      tube([-0.33 + j * 0.315, 2.08, -0.693], [-0.33 + j * 0.315, 2.08, 0.693], 0x3e7a52)
    tube([0.93, 1.43, 0.693], [2.08, 1.43, 0.693], 0x315d92)
  }
}
