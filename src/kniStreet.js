import * as T from 'three'
import { cornerPoint } from './crossroads.js'
import { highwayTrees, hedgeLamp, nestPole, wellRing, culvert, kniTrees, kniStop, notice, seats, litterBins, gardenSpans, shelterPad } from './kniPlan.js'
import { stopArtwork } from './stopArtwork.js'
import { onTrim } from './spatialBatches.js'

export function kniStreet({
  H,
  frame,
  scene,
  rod,
  cable,
  shade,
  strip,
  asphalt,
  gravel,
  footway,
  pad,
  solid,
  tops,
  Batch,
  surface,
  plants,
  clump,
  grass,
  random,
  roadLookup,
}) {
  const art = new Batch()
  const teal = 0x315a61,
    steel = 0x6f7774,
    oxide = 0x70594a,
    trim = 0x384745
  function panel(local, u, v, w, width, height, [a, b, c, d], side = 1, tint = 0xffffff) {
    const pt = (x, y) => local(u + side * x * width * 0.5, v + height * 0.5 * y, w)
    art.face(
      [pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1)],
      tint,
      [a, 1024 - d, c, 1024 - d, c, 1024 - b, a, 1024 - b].map((n) => n / 1024),
    )
  }
  const [x, z, yaw] = kniStop
  const y = H(x, z) + shelterPad.rise
  const { local, box } = frame(x, y, z, yaw)
  const steelSheet = [314, 176, 1017, 587]
  // A continuous landing running out to the bus door, then the low kerb.
  const ground = (u, w) => {
    const p = local(u, 0, w)
    return [p.x, p.z]
  }
  pad(
    asphalt,
    [ground(-4.6, -1.34), ground(-5.85, 3.97), ground(6.3, 4.34), ground(4.1, -1.34)],
    0.071,
    0xa69f91,
  )
  for (let i = -5; i < 5; i++) {
    const [a, b] = ground(i + 0.5, 3.89)
    frame(a, H(a, b), b, yaw).box(0, 0.032, 0, 0.992, 0.162, 0.18, i % 3 ? 0xb9b4a9 : 0x97938b)
  }
  box(0, -0.194, 0, 5.26, 0.39, 2.229, 0x8c8d84)
  box(0, -0.035, 0, shelterPad.width, 0.07, shelterPad.depth, 0xb6b1a4)
  // Joints and rusty mounting plates on the raised concrete pad.
  for (const u of [-1.325, 0, 1.325]) box(u, 0.002, 0, 0.012, 0.005, 2.245, 0x79766c)
  for (const u of [-2.34, 2.34])
    for (const w of [-0.88, 0.72]) {
      box(u, 0.013, w, 0.225, 0.025, 0.202, oxide)
      for (const k of [-1, 1]) box(u + 0.078 * k, 0.032, w + 0.069, 0.031, 0.033, 0.029, steel)
    }
  const blue = 0x4277a5
  const up = (w) => 2.48 + 0.083 * w
  for (const u of [-2.34, 0, 2.34]) {
    for (const w of [-0.88, 0.72]) {
      // Hang the timetable from the front beam, leaving the bench approach open.
      const base = !u && w > 0 ? 1.87 : 0
      box(u, (up(w) + base) / 2, w, 0.068, up(w) - base, 0.071, blue)
      if (!base) box(u, 0.116, w, 0.078, 0.232, 0.081, oxide)
    }
    rod(local(u, up(-1.14) - 0.05, -1.14), local(u, up(1.12) - 0.05, 1.12), 0.042, blue)
  }
  for (const side of [-1, 1]) {
    const u = side * 2.34
    const end = frame(...local(u, 0, 0), yaw + Math.PI / 2)
    panel(end.local, -0.08, 0.93, 0, 1.59, 1.07, steelSheet)
    panel(local, side * 1.17, 0.93, -0.88, 2.33, 1.07, steelSheet, 1, 0xdddddd)
    for (const h of [0.39, 1.47]) box(u, h, -0.08, 0.052, 0.042, 1.6, blue)
    rod(local(u, 2.18, 0.72), local(u - 0.32 * side, up(0.72) - 0.07, 0.72), 0.019, blue)
  }
  for (const h of [0.39, 1.47]) box(0, h, -0.88, 4.74, 0.048, 0.055, blue)
  for (const [u, v, width] of [[-1.9, 1.31, 0.15], [-1.54, 1.22, 0.09], [-0.62, 1.3, 0.17], [1.8, 1.37, 0.08]])
    box(u, v, -0.874, width, 0.067, 0.009, 0xc7c3ad)
  for (const w of [-0.88, -0.08, 0.72]) box(0, up(w) - 0.047, w, 4.97, 0.075, 0.059, oxide)
  // Folded, weathered sheets. Each crease continues across the underside.
  const edge = (i, w) => local(-2.625 + i * 0.075, up(w) + (i % 2) * 0.035, w)
  for (let i = 0; i < 70; i++) {
    const sheet = [edge(i, -1.18), edge(i, 1.19), edge(i + 1, 1.19), edge(i + 1, -1.18)]
    tops.face(sheet, i % 12 < 6 ? 0x837162 : 0x74665e)
    solid.face(sheet.slice().reverse().map((p) => p.clone().setY(p.y - 0.012)), 0x765142)
  }
  box(0.304, 2.17, 0.727, 0.53, 0.593, 0.039, trim)
  panel(local, 0.304, 2.17, 0.751, 0.502, 0.566, [751, 604, 1020, 1020])
  for (const [u, w, h] of [[-3.2, -2.9, 1.4], [-1.7, -3.1, 1.9], [0.8, -3.45, 1.45], [2.95, -3.6, 1.8]]) {
    const [a, b] = ground(u, w)
    plants.shrubs.push(a, H(a, b), b, h, 5, 0.3, 0.62, h)
  }
  shade(x, z, 4.16, 0.52, 2.08, yaw)
  function seat([a, b, t], width = 2.02, dy = 0.081) {
    const f = frame(a, H(a, b) + dy, b, t)
    for (const s of [-1, 1]) {
      const u = s * width * 0.368
      for (const w of [-0.19, 0.18]) f.box(u, 0.087, w, 0.068, 0.693, 0.065, trim)
      f.box(u, 0.38, 0, 0.075, 0.063, 0.53, teal)
      rod(f.local(u, 0.357, -0.213), f.local(u, 0.909, -0.315), 0.029, trim)
    }
    for (let i = 0; i < 4; i++)
      f.box(0, 0.439, i * 0.122 - 0.18, width, 0.051, 0.107, i % 2 ? 0x907058 : 0xa47b54)
    for (let j = 0; j < 3; j++)
      f.box(0, 0.61 + j * 0.115, -0.288 - j * 0.022, width, 0.097, 0.045, j === 0 ? 0x856247 : 0x97704e)
    shade(a, b, width * 0.787, 0.54, 1.003, t)
  }
  seat([...ground(0, -0.45), yaw], 3.76, shelterPad.rise)
  for (const p of seats) seat(p)
  for (const [a, b, t] of litterBins) {
    const f = frame(a, H(a, b), b, t)
    for (const s of [-1, 1]) {
      f.box(s * 0.231, 0.318, 0, 0.045, 0.922, 0.045, teal)
      f.box(0, 0.445, s * 0.189, 0.395, 0.522, 0.029, 0x526c66)
      f.box(0, 0.712, s * 0.189, 0.428, 0.028, 0.052, steel)
      f.box(s * 0.189, 0.445, 0, 0.028, 0.522, 0.365, 0x50635f)
      f.box(s * 0.189, 0.712, 0, 0.054, 0.028, 0.385, steel)
    }
    f.box(0, 0.41, 0, 0.375, 0.045, 0.37, 0x272a27)
    f.box(0.05, 0.445, -0.04, 0.13, 0.035, 0.1, 0xb9b4a4)
    f.box(-0.08, 0.44, 0.06, 0.1, 0.03, 0.13, 0x7d8f9b)
    shade(a, b, 0.743, 0.53)
  }
  const [nx, nz, na] = notice
  const board = frame(nx, H(nx, nz), nz, na)
  for (const u of [-1.13, 1.13]) {
    board.box(u, 0.947, 0, 0.078, 2.664, 0.082, trim)
    board.box(u, 0.138, 0, 0.17, 0.41, 0.17, 0x8a8476)
  }
  board.box(0, 1.44, 0, 2.504, 1.49, 0.115, teal)
  board.box(0, 2.23, 0, 2.69, 0.067, 0.465, 0x597378)
  panel(board.local, 0, 1.44, 0.061, 2.408, 1.372, [5, 606, 736, 1020])
  shade(nx, nz, 2.26, 0.26, 1.1, na)
  const atlas = stopArtwork(surface)
  atlas.wrapS = atlas.wrapT = T.ClampToEdgeWrapping
  art.finish(scene, atlas, onTrim, true)
  // Beyond the verge a low wire fence runs along the two elevated plots.
  // Use continuous inclined rails and narrow vertical gate leaves.
  strip(gravel, [[-88.31, -163.12], [-85.85, -165.37]], 4.37, 0.037, 0xb6b0aa, 3)
  gardenSpans(([a, b, t], length, gate, frontage) => {
    const f = frame(a, 0, b, t),
      r = length * 0.5
    function pt(u, h, w = 0) {
      const p = f.local(u, 0, w)
      p.y = H(p.x, p.z) + h
      return p
    }
    if (frontage) {
      const drive = frontage === 'drive'
      const steel = 0x383c3b
      if (!drive) {
        // Short staggered courses follow the rise of the stone plinth.
        const granite = [0x7e7770, 0x948f80, 0x686358, 0x85817b, 0x78736c]
        const n = Math.ceil(length / 0.51)
        for (let j = 0; j < 3; j++) {
          const shift = (j % 2) * 0.5
          for (let i = 0; i < n + shift; i++) {
            const l = Math.max(0, i - shift), h = Math.min(n, i + 1 - shift)
            const u = -r + (l + h) / 2 * length / n
            const y = pt(u, j * 0.21 - 0.075).y
            f.box(u, y, 0, (h - l) * length / n - 0.006, 0.215, 0.39 + (i % 3) * 0.019 + (2 - j) * 0.006,
              granite[(i + 2 * j) % granite.length])
          }
        }
        for (const u of [-r/2, r/2]) f.box(u, pt(u, 0.465).y, 0, r, 0.09, 0.495, 0xb5b1a8)
      }
      rod(pt(-r, -0.17), pt(-r, 1.59), 0.048, steel)
      for (const h of [drive ? 0.104 : 0.55, 1.296, 1.428])
        rod(pt(-r, h), pt(r, h), 0.023, steel)
      const n = Math.ceil(length / 0.18)
      for (let i = 1; i < n; i++) {
        const u = length * i / n - r
        rod(pt(u, drive ? 0.11 : 0.53), pt(u, 1.44), 0.014, steel)
      }
      if (drive) {
        f.box(0, pt(0, 1.357).y, 0, 0.16, 0.07, 0.036, 0x636565)
        for (const u of [-r + 0.062, r - 0.062])
          rod(pt(u, 0.11), pt(u, 1.45), 0.025, steel)
      }
      shade(a, b, length * 0.77, 0.29, 0.66, t)
      return
    }
    const paint = b < -191 ? 0x506858 : 0x405955
    rod(pt(-r, -0.21), pt(-r, 1.533), 0.038, paint)
    for (const h of [0.144, 1.302]) rod(pt(-r, h), pt(r, h), 0.022, paint)
    if (gate) {
      for (const s of [-1, 1]) rod(pt(s * (r - 0.06), 0.11), pt(s * (r - 0.06), 1.368), 0.023, trim)
      rod(pt(-r, 0.14, 0.026), pt(r, 1.3, 0.026), 0.018, steel)
      for (let i = 0; i < 14; i++) {
        const u = length * ((i + 0.5) / 14 - 0.5)
        rod(pt(u, 0.119), pt(u, 1.381), 0.016, paint)
      }
      for (const h of [0.32, 1.19]) rod(pt(-r + 0.06, h), pt(-r + 0.06, h + 0.088), 0.049, oxide)
    } else {
      for (let i = 0; i <= 16; i++) {
        const u = length * (i / 16 - 0.5)
        cable(pt(u, 0.15), pt(u, 1.302), 0x454d48)
      }
      for (let j = 1; j < 7; j++) cable(pt(-r, 0.145 + 0.166 * j), pt(r, 0.145 + 0.166 * j), 0x525853)
    }
    shade(a, b, length * 0.74, 0.19, 0.69, t)
  })
  // Gravel spreads outside the mapped lane opposite the gables. Keep the
  // tyre ruts and pale aggregate below the surface of the through road.
  pad(
    gravel,
    [
      [-154.9, -243.86],
      [-151.4, -251.44],
      [-135.4, -253.07],
      [-128.53, -240.26],
    ],
    0.058,
    0xb5a797,
  )
  pad(
    gravel,
    [
      [-128.53, -240.26],
      [-119.83, -238.99],
      [-113.6, -231.4],
      [-118.6, -227.2],
    ],
    0.061,
    0xb5a695,
  )
  pad(
    gravel,
    [
      [-102.6, -209.42],
      [-97.72, -208.61],
      [-90.03, -202.19],
      [-93.1, -195.9],
      [-98.2, -195.9],
    ],
    0.058,
    0xb0a291,
  )
  pad(
    gravel,
    [
      [-111.64, -212.34],
      [-103.68, -213.31],
      [-95.12, -201.53],
      [-101.02, -192.55],
    ],
    0.059,
    0xb6a899,
  )
  pad(
    gravel,
    [
      [-263.68, -298.88],
      [-260.4, -306.2],
      [-253.6, -308.6],
      [-255.45, -298.16],
    ],
    0.051,
    0xb2a994,
  )
  for (const side of [-1, 1]) {
    strip(
      footway,
      [
        [-97.4, -193.9],
        [-92.84, -190.94],
        [-88.94, -188.4],
        [-84.5, -188.6],
        [-80.9, -190.95],
      ],
      0.46,
      0.028,
      0x998676,
      1.37,
      side * 0.754,
    )
    strip(
      footway,
      [
        [-122.7, -238.4],
        [-117.2, -233.26],
        [-116, -231.4],
      ],
      0.428,
      0.068,
      0x968678,
      1.37,
      side * 0.72,
    )
  }
  for (const [a, b, w, h] of [
    [-100.2, -175.1, 1.33, 1.65],
    [-110.66, -183.8, 1.4, 2.94],
    [-118.4, -193.2, 1.3, 1.64],
    [-78.8, -151.49, 1.9, 2.68],
    [-98.73, -171.84, 1.59, 2.28],
    [-65.31, -134.7, 1.92, 1.73],
    [-61.8, -121.8, 2.3, 2.8],
    [-52, -111.9, 1.7, 1.73],
    [-133, -251.4, 1.4, 1.53],
    [-153.51, -253.4, 2.1, 1.41],
    [-77.5, -193.54, 1.72, 2.16],
    [-77.28, -191.72, 1.4, 1.6],
    [-102.39, -224, 1.53, 2.46],
    [-99.97, -229.5, 2.3, 2.37],
    [-93.2, -233.81, 1.53, 1.66],
  ]) {
    clump(a, b, w, h)
  }
  // Trees and hedges at the pine crossroads are modelled in oldTrees.js. Here are
  // the shadows at their feet and the small things along the verge.
  for (const [x, z, , r] of highwayTrees) shade(x, z, r * 4.6, 0.4, r * 4.6)
  {
    const [x, z, h] = hedgeLamp, y = H(x, z), wood = 0x4d463d
    // The pole leans out over the hedge, the steel arm curves back up from it.
    const lean = (t) => new T.Vector3(x + 0.5 * t, y + h * 0.72 * t, z + 0.62 * t)
    rod(lean(-0.06), lean(1), 0.105, wood)
    const top = lean(0.9)
    let last = top
    const arm = frame(top.x, top.y, top.z, Math.PI / 2 - 0.55)
    for (let i = 1; i <= 7; i++) {
      const t = i / 7, next = arm.local(1.6 * t * t, 3.3 * Math.sin(t * 1.45), 0)
      rod(last, next, 0.032, 0x565b59)
      last = next
    }
    arm.lamp([1.6, 3.27, 0], [2.05, 3.31, 0], 0.7)
  }
  {
    const [x, z, h] = nestPole, { local, box } = frame(x, H(x, z), z, 0.4)
    rod(local(0, -0.3, 0), local(0.12, h, 0), 0.12, 0x5a4e41)
    box(0.02, h - 2.3, 0.2, 0.22, 0.42, 0.22, 0x7a6448)
    box(0.02, h - 2.07, 0.22, 0.3, 0.04, 0.32, 0x5b4c3a)
    box(0.02, h - 2.24, 0.315, 0.05, 0.05, 0.01, 0x15120f)
    for (const v of [4.4, 5.3]) box(0.06, v, 0.1, 0.2, 0.3, 0.02, 0xc7ab3c)
  }
  {
    // Concrete ring of a drain well, and the pipe where the ditch goes under the verge.
    const [x, z] = wellRing, y = H(x, z)
    const ring = (r, h, i) => new T.Vector3(x + r * Math.cos(i * 0.4488), y + h, z + r * Math.sin(i * 0.4488))
    for (let i = 0; i < 14; i++) {
      solid.face([ring(0.51, -0.3, i), ring(0.51, -0.3, i + 1), ring(0.51, 0.42, i + 1), ring(0.51, 0.42, i)], i % 5 ? 0x8d897e : 0x7c786d)
      solid.face([ring(0.42, 0, i + 1), ring(0.42, 0, i), ring(0.42, 0.42, i), ring(0.42, 0.42, i + 1)], 0x45423c)
      tops.face([ring(0.42, 0.42, i), ring(0.51, 0.42, i), ring(0.51, 0.42, i + 1), ring(0.42, 0.42, i + 1)], 0x9a968a)
    }
    const [a, b, turn] = culvert, { box } = frame(a, H(a, b), b, turn)
    box(0, 0.08, 0, 1.3, 0.2, 0.5, 0x8b877c)
    box(0, 0.0, 0.26, 0.86, 0.2, 0.04, 0x161412)
  }
  for (const [a, b, h, k] of kniTrees) plants.trees.push([a, b, h, k])
  for (const [a, b] of [
    [-61, -121],
    [-55, -112],
    [-77.78, -186.9],
    [-101.43, -221.24],
    [-92.2, -239.3],
    [-135.2, -256.26],
    [-112.52, -233.43],
    [-214, -265],
    [-171.11, -218.55],
  ]) {
    grass(a, b, 7, 5, 411)
  }
  // Aerial leads visible against the sky at Nos. 14 and 18.
  const leads = [
    [
      [-110.36, -239.7],
      [-94.03, -223.41],
    ],
    [
      [-72.1, -183.87],
      [-94.25, -170.8],
    ],
    [
      [-70.69, -181.84],
      [-94.25, -170.8],
    ],
  ]
  {
    const [a, b] = leads[1][1]
    const { box, local } = frame(a, H(a, b), b, -0.71)
    rod(local(0, -0.41, 0), local(0.084, 8, 0), 0.111, 0x817461)
    box(0, 7.55, 0, 1.49, 0.096, 0.1, trim)
    for (let i = -1; i <= 1; i++) rod(local(i * 0.47, 7.56, 0), local(i * 0.47, 7.77, 0), 0.054, 0x615950)
  }
  for (const [j, points] of leads.entries()) {
    const [[a, b], [c, d]] = points
    const count = j === 0 ? 4 : 1
    for (let k = 0; k < count; k++) {
      const from = H(a, b) + 6.72,
        to = H(c, d) + (j === 0 ? 6.84 : 7.72)
      const shift = j === 0 ? k - 1.5 : j - 1
      let prev
      for (let l = 0; l <= 10; l++) {
        const t = l / 10
        const p = new T.Vector3(
          a + (c - a) * t + shift * 0.29,
          from + (to - from) * t - 1.33 * t * (1 - t),
          b + (d - b) * t - shift * 0.28,
        )
        if (prev) cable(prev, p, 0x333638)
        prev = p
      }
    }
  }
  // Leads between the gable anchors and the courtyard.
  for (const [a, d, h, b, e, k, sag] of [
    [-16.3, -8.1, 6.61, -14, 11.45, 8.48, 0.91],
    [-17.2, -7.81, 6.53, -14.7, 11.43, 8.51, 1.23],
    [-30.6, -7.7, 6.1, -26.72, 12.44, 7.61, 0.89],
    [-26.72, 12.44, 7.61, -72, -6.05, 11.24, 2.13],
  ]) {
    const [x, z] = cornerPoint(a, d), [u, v] = cornerPoint(b, e)
    const from = new T.Vector3(x, H(x, z) + h, z)
    const to = new T.Vector3(u, H(u, v) + k, v)
    let prev = from
    for (let i = 1; i <= 14; i++) {
      const t = i / 14, p = from.clone().lerp(to, t)
      p.y -= sag * 4 * t * (1 - t)
      cable(prev, p, 0x333638)
      prev = p
    }
  }
  // Seeded ground contact along the façades. Slight irregularity keeps
  // the cabinets and garden edges from sitting on a clean strip of lawn.
  for (const [a, b, c, d] of [
    [-76.3, -186.8, -66.4, -177.9],
    [-99.6, -217.1, -89.5, -207.8],
    [-121.9, -245.4, -113, -236.9],
  ]) {
    for (let i = 0; i <= 12; i++) {
      const t = i / 12
      const nx = a + (c - a) * t - 0.533,
        nz = b + (d - b) * t + 0.56
      shade(nx, nz, 1.19 + random() * 0.57, 0.45, 1.14, 0.756)
      if (!roadLookup.blocked(nx - 0.8, nz + 0.8, null, 0.09)) grass(nx - 0.71, nz + 0.84, 1.56, 1.02, 37)
    }
  }
}
