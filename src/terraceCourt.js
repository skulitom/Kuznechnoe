import { yardSeats, courtPoles, courtEdges } from './terracePlan.js'

export function terraceCourt({
  frame,
  rod,
  cable,
  shade,
  H,
  gravel,
  asphalt,
  footway,
  pad,
  clump,
  plants,
  random,
}) {
  // The press kiosk on the south side is part of the shopping forecourt.
  // Both viewpoints see the same gravel bay and the green wire enclosure.
  pad(
    gravel,
    [
      [1305, -196],
      [1298, -172],
      [1316, -170.8],
      [1318.5, -188.5],
    ],
    0.053,
    0xbcad99,
  )
  pad(
    gravel,
    [
      [1297.8, -162.9],
      [1296.1, -151],
      [1308.8, -149],
      [1312, -161.6],
    ],
    0.052,
    0xc2b19e,
  )
  pad(
    asphalt,
    [
      [1143, -149.8],
      [1142, -144.4],
      [1195, -124.4],
      [1199, -129.1],
    ],
    0.061,
    0xaba69e,
  )
  pad(
    asphalt,
    [
      [1193, -128.9],
      [1193, -123.8],
      [1210, -118.5],
      [1211, -123.1],
    ],
    0.062,
    0xafa99f,
  )
  pad(
    asphalt,
    [
      [1352.4, -225.5],
      [1348.6, -222.3],
      [1364, -207.1],
      [1366.6, -210.7],
    ],
    0.051,
    0xa29f9a,
  )
  pad(
    asphalt,
    [
      [1220, -143.35],
      [1219, -139.18],
      [1231, -134.63],
      [1232, -138.88],
    ],
    0.052,
    0xaba8a3,
  )
  // Rounded corners inside the three intersecting footways.
  pad(
    footway,
    [
      [1315.4, -158.5],
      [1343.3, -165],
      [1327.4, -181.7],
      [1322.9, -178.2],
    ],
    0.044,
    0xd5d0c3,
  )
  pad(
    asphalt,
    [
      [1317.1, -159.98],
      [1341.06, -165.93],
      [1327.07, -180.46],
      [1323.84, -177.99],
    ],
    0.05,
    0xb36359,
  )
  for (const [x, z, a, c] of yardSeats) {
    const { box, local } = frame(x, H(x, z), z, a)
    for (const k of [-1, 1]) {
      box(0.954 * k, 0.254, 0, 0.176, 0.513, 0.555, 0xaca69a)
      rod(local(0.954 * k, 0.277, -0.108), local(0.954 * k, 1.014, -0.351), 0.086, 0x9e988c)
    }
    for (let j = 0; j < 4; j++) {
      box(0, 0.539, j * 0.135 - 0.194, 2.04, 0.057, 0.118, c)
      box(0, 0.637 + j * 0.108, -0.23 - j * 0.035, 2.049, 0.078, 0.054, c)
    }
    shade(x, z, 1.752, 0.914, 0.841, a)
  }
  courtEdges((x, z, a, len) => {
    const { local } = frame(x, 0, z, a)
    function point(u, v) {
      const p = local(u, v, 0)
      p.y += H(p.x, p.z)
      return p
    }
    const green = 0x527945,
      n = Math.ceil(len / 2.23)
    for (let j = 0; j < n; j++) {
      const u = (j * len) / n,
        r = ((j + 1) * len) / n
      rod(point(u, -0.084), point(u, 1.301), 0.052, green)
      for (const y of [0.149, 1.217]) rod(point(u, y), point(r, y), 0.035, green)
      // Wire diamonds. Clip the diagonals at the uprights.
      for (let dir of [-1, 1]) {
        for (let t = u - 1.064; t < r; t += 0.175) {
          const lo = Math.max(t, u),
            hi = Math.min(r, t + 1.064)
          const end = (k) => point(k, 0.682 + dir * (k - t - 0.532))
          cable(end(lo), end(hi), 0x727b61)
        }
      }
    }
  })
  const lights = []
  for (const [x, z] of courtPoles) {
    const { lamp, local } = frame(x, H(x, z), z, 0.399)
    rod(local(0, -0.21, 0), local(0, 6.94, 0), 0.079, 0x868984)
    rod(local(0, -0.17, 0), local(0, 1.34, 0), 0.101, 0xa8a79f)
    for (const k of [-1, 1]) lamp([0, 6.55, 0], [0.902 * k, 7.123, 0], 0.62)
    lights.push(local(0, 6.84, 0))
  }
  const slack = (a, b) => {
    let p = a
    for (let i = 1; i <= 12; i++) {
      const q = a.clone().lerp(b, i / 12)
      q.y -= 0.45 * Math.sin((i * Math.PI) / 12)
      cable(p, q, 0x565148)
      p = q
    }
  }
  slack(lights[0], lights[1])
  slack(lights[1], frame(1292, 20, -175.8, 0).local(0, 3.35, 0))
  slack(lights[2], frame(1233, 23, -145.3, 0).local(0, 1.16, 0))
  // Above the parked cars the wire crosses back to No. 3.
  slack(lights[3], lights[4])
  slack(lights[3], frame(1214.2, H(1214.2, -358.8), -358.8, 0).local(0, 13.92, 0))
  for (const [x, z, r, h] of [
    [1326.1, -192.6, 2.1, 1.32],
    [1331.9, -189.91, 1.68, 1.35],
    [1357, -171.44, 2.22, 1.91],
    [1351, -177.8, 1.64, 1.45],
    [1349.56, -171.26, 1.53, 1.29],
    [1311, -162.94, 1.26, 1.37],
    [1306.4, -170.62, 1.25, 1.31],
    [1317.8, -167.49, 1.42, 1.15],
    [1312.51, -169.13, 1.6, 1.21],
    [1220.06, -151.38, 2.75, 2.55],
    [1228.31, -142.56, 2.02, 2.27],
    [1232.3, -141.18, 2.17, 2.15],
    [1217.81, -156.41, 1.84, 2.46],
    [1204.33, -144.18, 1.74, 1.42],
    [1224, -123.21, 2.26, 1.32],
    [1148.81, -125.8, 1.85, 1.66],
    [1153.72, -122.93, 2.82, 1.57],
    [1158.9, -121.33, 2.63, 1.7],
    [1197.6, -95.98, 1.6, 1.62],
    [1199.58, -99.9, 1.63, 1.91],
    [1293.71, -135.08, 1.79, 1.58],
    [1304.51, -139.06, 1.94, 1.34],
    [1300.77, -139.4, 1.724, 1.44],
    [1242.44, -118.22, 2.48, 1.18],
    [1284.8, -118.27, 2.34, 1.48],
    [1278.3, -124.5, 1.76, 1.22],
  ])
    clump(x, z, r, h, 22)
  for (let i = 0; i < 2600; i++) {
    const u = random(),
      x = 1317.7 + u * 47.3
    const z = -200.42 + u * 24.47 + random() * 7.82
    plants.meadow.push(x, H(x, z) - 0.014, z, 0.107 + 0.241 * random())
  }
}
