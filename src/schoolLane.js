import { onBath, bathAxis, lower } from './bathPlan.js'
import { shedDoor } from './yardDoors.js'

// The street furniture, shrubs and vehicle locations are estimates from
// the summer views. Keep collision shapes and rendered details together.
export const schoolCars = [
  [1029.96, -305.36, 0.23, 0xb4b7bc, 'suv'],
  [1025.24, -262.26, -0.03, 0xadafb0, 'car'],
  [978.97, -261.41, -1.21, 0x242930, 'offroad'],
  [975.86, -236.59, -1.23, 0x495466, '4x4'],
  [1183.34, -395.1, 1.48, 0x94322a, 'van'],
  [1186.16, -394.4, 1.34, 0x998a79, 'car'],
  [1110.45, 28.19, -1.21, 0xadaca9, 'wagon'],
  [1107.41, 27.52, 1.97, 0x3b4c57, 'car'],
  [1135.4, 38.24, -1.2, 0x515960, 'suv'],
  [1138.11, 39.3, 1.947, 0xaeb6b7, 'car'],
  [1147.48, 42.98, -1.19, 0x726663, 'car'],
  [1158.49, 43.05, -1.21, 0x8d4436, 'car'],
  [1161.18, 41.28, 1.99, 0x44424b, '4x4'],
  [1170.4, 51.52, -1.21, 0xaba49c, 'car'],
]
export const schoolTrees = [
  [982.89, -236.3, 11.85, 2, 1.07],
  [983.48, -239.74, 13.71, 3, 1.21],
  [986.21, -243.38, 9.84, 2, 0.41],
  [1010, -270, 8.89, 2, 1.29],
  [1006.3, -264.87, 10.91, 3, 1.21],
  [1025, -242.5, 11.45, 3, 1.38],
  [1030, -250, 8.74, 1, 0.59],
  [1049, -311, 8.16, 0, 2.64],
  [1047, -278, 11.74, 1, 1.7],
  [955, -241, 10.2, 2, 0.34],
  [950, -250.6, 12.6, 0, 1.26],
  [941, -228.79, 9.9, 3, 0.48],
  [934.2, -196.14, 11.4, 2, 0.43],
  [1003.4, -178.04, 11.2, 3, 1.31],
  [1055.62, 17.88, 11.39, 3, 2.56],
  [1058.37, 13.48, 13.97, 1, 2.73],
  [1050.8, 15.27, 7.27, 3, 1.07],
  [1052.32, 10.33, 10.88, 1, 2.55],
  [1063.3, 1.12, 12.7, 0, 3.8],
  [1062.73, -8.62, 11.2, 3, 2.21],
  [1085.33, 28.69, 13.48, 1, 2.11],
  [1089.13, 27.32, 8.13, 3, 1.15],
  [1096, 23.4, 9.32, 3, 2.28],
  [1101.11, 24.56, 13.14, 0, 2.6],
  [1147.3, 30.28, 10.18, 2, 1.09],
  [1154.8, 31.37, 11.2, 0, 2.09],
  [1177.3, 39.84, 12.34, 2, 1.21],
  [1179.5, 46, 7.84, 1, 1.28],
]
export const warnings = [
  [994.39, -237.45],
  [972.25, -185.8],
]
export const lamps = [
  [991.62, -231.26],
  [1001.79, -260.42],
  [1016.54, -300.1],
  [1030.59, -337.39],
]
export const tyreBed = [953.54, -195.82, -1.209]
export const shed = [1134.76, 26.25, 0.36]
// The service yard runs behind Gagarina 1. Keep a single level parapet,
// but step the seven thresholds with the sloping lane.
export function serviceSills(H) {
  const [x, z, a] = shed
  const c = Math.cos(a),
    s = Math.sin(a)
  const floor = (t) => H(x + c * t - s * 3.1, z + s * t + c * 3.1)
  return Array.from({ length: 7 }, (_, i) => {
    const u = (i - 3) * 2.119
    const y = Math.max(floor(u - 0.94), floor(u), floor(u + 0.94)) + 0.073
    return { u, y }
  })
}

export function schoolLane({
  garageBatches,
  H,
  frame,
  rod,
  cable,
  clump,
  pad,
  asphalt,
  gravel,
  plants,
  grass,
  shade,
  random,
  roadLookup,
}) {
  const site = ([x, z, a = 0]) => frame(x, H(x, z), z, a)
  // Gravel turning bays on the west, garden track to the east.
  for (const corners of [
    [
      [1024.4, -310.12],
      [1022.1, -304.3],
      [1033.45, -299.6],
      [1035.7, -305.97],
    ],
    [
      [1017.3, -266.85],
      [1014.51, -260.42],
      [1024.63, -256.97],
      [1027.3, -263.6],
    ],
    [
      [947.21, -188.94],
      [946.44, -183.98],
      [960.24, -182.25],
      [962.17, -189],
    ],
    [
      [948.67, -192.24],
      [956.15, -187.54],
      [963.43, -204.37],
      [957.17, -210.31],
    ],
    [
      [1068.1, -1.97],
      [1059.68, 21.43],
      [1064.27, 23.86],
      [1074.83, 0.73],
    ],
    [
      [1104.7, 23.65],
      [1101.48, 32.44],
      [1115.57, 37.83],
      [1118.55, 29.84],
    ],
    [
      [1126.77, 30.7],
      [1124.1, 39.09],
      [1175.84, 61.23],
      [1178.31, 52.91],
    ],
  ])
    pad(gravel, corners, 0.054, 0xb4a99a)
  pad(
    asphalt,
    [
      [970, -240],
      [965.37, -224.91],
      [978.81, -219.54],
      [981.21, -236.07],
    ],
    0.092,
    0x979594,
  )
  pad(
    asphalt,
    [
      [969.4, -242],
      [979.41, -236.93],
      [988.5, -260.21],
      [977.9, -265.1],
    ],
    0.094,
    0x9c9993,
  )
  // The signposted corner has a raised kerb against the grass.
  for (const [x, z, a, n] of [
    [985.7, -222.65, -1.21, 35],
    [969.17, -225.66, -1.214, 33],
  ]) {
    const { local } = frame(x, 0, z, a)
    for (let i = 0; i < n; i++) {
      const p = local(i + 0.5, 0, 0)
      frame(p.x, H(p.x, p.z), p.z, a).box(0, 0.036, 0, 0.988, 0.23, 0.14, i % 6 === 1 ? 0x9e998e : 0xaca79e)
    }
  }
  // Fill low growth right up to the wall and leave door walks clear.
  for (const [x, z, dx, dz, n] of [
    [1027, -300, 25, 17, 900],
    [1023, -261, 24, 22, 1108],
    [997, -239, 8, 27, 756],
    [960, -235, 25, 16, 510],
    [952, -194, 27, 23, 1172],
    [983, -171, 28, 15, 931],
    [1187, -397, 36, 32, 2620],
    [1057, 18, 28, 29, 1366],
    [1096, 19, 22, 27, 1190],
    [1151, 35, 64, 26, 1998],
  ])
    grass(x, z, dx, dz, n)
  for (const [x, z, a, b, h] of [
    [993.2, -231.41, 996.67, -241.28, 2.26],
    [996.74, -241.53, 1002.12, -255.3, 0.9],
    [995.09, -229.97, 1001.2, -227.71, 1.15],
    [1008.1, -271.54, 1014.7, -289.66, 1.32],
    [1011.38, -268.76, 1013.2, -268.22, 2.54],
    [1034.8, -305.55, 1036.79, -306.99, 0.74],
    [1037.17, -308.58, 1038.3, -312.81, 0.65],
    [1028.11, -309.26, 1032.61, -307.22, 0.87],
    [1021.5, -267.41, 1022.66, -272.28, 0.81],
    [948.1, -188.53, 953.21, -198.87, 0.67],
    [970.08, -169.25, 978.82, -165.98, 1.19],
    [968.9, -171.11, 971.31, -178.13, 1.69],
    [973.41, -184.96, 976.88, -194.61, 0.936],
    [938.57, -191.58, 946.43, -188.59, 1.22],
    [955.95, -203.57, 959.25, -212.21, 1.69],
    [1054.28, 13.28, 1043.65, 12.13, 1.79],
    [1085, 24, 1098, 23.41, 1.65],
    [1103.6, 24.1, 1109.42, 19.13, 1.32],
    [1147, 30.82, 1169.52, 38.51, 1.34],
  ]) {
    const n = Math.ceil(Math.hypot(a - x, b - z) * 1.22)
    for (let i = 0; i <= n; i++) {
      const u = x + ((a - x) * i) / n,
        v = z + ((b - z) * i) / n
      if (!roadLookup.blocked(u, v, null, 0.18)) clump(u, v, 0.63, h * (0.69 + 0.48 * random()), 6)
    }
  }
  for (const [x, z, dx, dz] of [
    [1186, -398, 28, 22],
    [947, -190.3, 12, 3],
    [1028, -308, 11, 2.6],
    [1036.25, -305, 5, 3],
    [1017, -266.4, 7, 2.7],
    [983, -171, 13, 6],
  ]) {
    for (let j = 0; j < 452; j++) {
      const a = x + dx * (random() - 0.5),
        b = z + dz * (random() - 0.5)
      if (
        !roadLookup.blocked(a, b, null, 0.16) &&
        !schoolCars.some((c) => Math.hypot(c[0] - a, c[1] - b) < 2.28)
      )
        plants.meadow.push(a, H(a, b) - 0.024, b, 0.14 + random() ** 2 * 0.522)
    }
  }
  // Half-buried painted tyres along one edge of the first entrance at No. 8.
  const bed = site(tyreBed)
  for (let j = 0; j < 5; j++) {
    const x = 0.27 * j - 0.54
    const arc = (a) => bed.local(x, 0.064 + 0.328 * Math.sin(a), 0.328 * Math.cos(a))
    for (let k = 0; k < 9; k++)
      rod(
        arc(k * 0.393 - 0.19),
        arc((k + 1) * 0.393 - 0.19),
        0.126,
        [0x8d6657, 0xbdbcb0, 0x49738c, 0x383637, 0xb39c67][j],
      )
  }
  // The wood poles have limewashed feet and a single bent steel arm.
  for (let i = 0; i < lamps.length; i++) {
    const { local, box } = site([...lamps[i], 0.36])
    rod(local(0, -0.22, 0), local(0, 7.69, 0), 0.108, 0x5d5041)
    rod(local(0, -0.16, 0), local(0, 1.075, 0), 0.119, 0xc8c5bd)
    for (const h of [1.17, 5.82, 6.87, 7.43]) box(0, h, 0, 0.25, 0.078, 0.25, 0x393c3b)
    rod(local(0, 7.29, 0), local(-0.39, 7.93, 0), 0.038, 0x393c3d)
    rod(local(-0.39, 7.93, 0), local(-1.37, 8.19, 0), 0.04, 0x393c3d)
    box(-1.52, 8.23, 0, 0.61, 0.116, 0.219, 0x4f5351)
    box(-1.53, 8.17, 0, 0.48, 0.061, 0.19, 0xc5c6bb)
    if (!i) continue
    const prev = site(lamps[i - 1]).local
    for (const y of [6.87, 7.43]) {
      const pt = (t) => local(0, y, 0).lerp(prev(0, y, 0), t)
      let last = pt(0)
      for (let j = 1; j <= 14; j++) {
        const p = pt(j / 14)
        p.y -= 0.74 * Math.sin((j * Math.PI) / 14)
        cable(last, p, 0x292724)
        last = p
      }
    }
  }
  const { box, local } = site(shed)
  const { stone, cover } = garageBatches
  const ground = H(shed[0], shed[1])
  const top = (v) => 2.54 + 0.028 * v
  for (const [u, v, U, V] of [
    [-7.7, 3.035, 7.7, 3.035],
    [7.7, 3.035, 7.7, -3.035],
    [7.7, -3.035, -7.7, -3.035],
    [-7.7, -3.035, -7.7, 3.035],
  ]) {
    const run = Math.hypot(U - u, V - v) / 4.68
    stone.face([local(u, -0.84, v), local(U, -0.84, V), local(U, top(V), V), local(u, top(v), v)], 0xdcd7ca, [
      0,
      0,
      run,
      0,
      run,
      (top(V) + 0.84) / 3.35,
      0,
      (top(v) + 0.84) / 3.35,
    ])
  }
  const edge = (u, v) => local(u, top(v) + 0.07, v)
  cover(edge(-7.92, 3.34), edge(7.92, 3.34), edge(-7.92, -3.34), 0x767775)
  for (const v of [-3.15, 3.15]) box(0, top(v) - 0.027, v, 15.79, 0.176, 0.25, 0x584f43)
  const point = (u, v) => {
    const p = local(u, 0, v)
    return [p.x, p.z]
  }
  pad(gravel, [point(-7.84, 2.99), point(7.85, 2.99), point(7.97, 7.39), point(-7.94, 7.55)], 0.046, 0x9d907d)
  const paints = [0x914a3b, 0x64686a, 0x72827a, 0x855e4e, 0x437571, 0x5c6262, 0x844136]
  for (const [i, { u, y }] of serviceSills(H).entries()) {
    const t = local(u, y - ground, 3.035)
    shedDoor(frame(t.x, t.y, t.z, shed[2]), garageBatches, 1.884, 2.19, paints[i], i)
    box(u, y - ground - 0.094, 3.147, 2.03, 0.188, 0.262, 0x82776c)
    if (i % 2 === 1) {
      box(u + 0.59, 2.368, 3.05, 0.284, 0.121, 0.043, 0x423e36)
      for (const h of [2.339, 2.38, 2.415]) box(u + 0.59, h, 3.075, 0.29, 0.012, 0.026, 0x998f80)
    }
  }
  shade(shed[0], shed[1], 8, 0.72, 3.86, shed[2])

  // Street View looks from the corner across a broad unmarked apron.
  pad(
    asphalt,
    [onBath(-38, -3.63), onBath(-38, 3.63), onBath(-2.1, 4.28), onBath(-2.1, -4.28)],
    0.114,
    0x999591,
  )
  pad(
    asphalt,
    [onBath(-2.19, -4.28), onBath(-2.19, 4.28), onBath(0.3, 5.97), onBath(0.3, -5.97)],
    0.115,
    0x999591,
  )
  pad(
    gravel,
    [onBath(-23, -3.61), onBath(-12, -3.91), onBath(-12, -12.19), onBath(-23, -12.19)],
    0.081,
    0x98887c,
  )
  for (let j = 2; j < 33; j++)
    for (const s of [-1, 1]) {
      if (s < 0 && j > 11) continue
      const [x, z] = onBath(-j - 0.5, s * (4.38 - (j - 2) * 0.018))
      frame(x, H(x, z), z, bathAxis[2]).box(0, 0.096, 0, 0.985, 0.273, 0.192, j % 3 ? 0xbcb8ae : 0xada497)
    }
  const yard = frame(bathAxis[0], 0, bathAxis[1], bathAxis[2])
  for (let j = 0; j < 39; j++) {
    const u = 1.19 + 1.8 * random(),
      v = -3.34 + 6.68 * random()
    const [x, z] = onBath(u, v)
    clump(x, z, 0.345, 1.19 + random() * 0.84, 5)
    if (j % 2) continue
    for (let k = 0; k < 6; k++)
      plants.flowers.push(
        ...yard.local(0.93 + random() * 0.23, lower + 0.171, v + 0.334 * random()),
        0.45 + random() * 0.25,
      )
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 10; j++) clump(...onBath(random() * 4 + 3, s * (7.22 + 1.14 * j)), 0.88, 1.51, 11)
    const a = onBath(-4, s * 10.97)
    grass(...a, 14, 8, 650)
  }
  for (let j = 0; j < 13; j++) clump(981.4 + 0.368 * j, -233.19 - j * 0.74, 0.887, 1.54 + random() * 0.67, 11)
  pad(
    asphalt,
    [
      [978, -224.45],
      [975.35, -217.67],
      [985.23, -213.48],
      [988.11, -220.96],
    ],
    0.12,
    0x858384,
  )
  pad(
    asphalt,
    [
      [965.8, -213.12],
      [967.92, -208.71],
      [982.42, -217.12],
      [980.13, -221.71],
    ],
    0.098,
    0x898682,
  )
  for (let j = 0; j < 1824; j++) {
    const u = random() * 28 - 22,
      v = (random() < 0.5 ? -1 : 1) * (4.48 + random() * 7)
    if ((Math.abs(v) < 6.28 && u > -2) || (v < 0 && u < -12) || (u < -11 && v > 9)) continue
    const [x, z] = onBath(u, v)
    plants.meadow.push(x, H(x, z) - 0.052, z, 0.147 + random() ** 2 * 0.405)
  }
  for (let j = 0; j < 3; j++) {
    const start = yard.local(-19, 29.03 + 0.19 * j, -13.95)
    for (let i = 1, p = start; i <= 13; i++) {
      const q = yard.local(
        -19 - (0.74 * i) / 13,
        29.03 + 0.19 * j - 0.927 * Math.sin((i * Math.PI) / 13),
        -13.95 + 2.18 * i,
      )
      cable(p, q, 0x393635)
      p = q
    }
  }
}
