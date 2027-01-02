import * as T from 'three'
import { paving } from './paving.js'
import { stopPad, stopPole, stopBay, stopShelter, townSign, signLegs, arch, braces, grille, sidePosts, stopPlate } from './entrancePlan.js'
import { onTrim } from './spatialBatches.js'

// Bent rod lettering. Each stroke has its own tangent at the weld, so
// even the counters in З, Ч and О are open to the trees behind them.
function ironwork({ frame, H, rod, solid, plants }) {
  const { x, z, a } = townSign
  const base = H(x, z)
  const { local: p, box } = frame(x, base, z, a)
  const enamel = 0xe9e5d4,
    pewter = 0xa8a694
  function stroke(points, r = 0.011, colour = enamel, depth = 0) {
    const path = points.map(([u, h]) => p(u, h, depth))
    if (path.length === 2) {
      rod(path[0], path[1], r, colour)
      return
    }
    const curve = new T.CatmullRomCurve3(path)
    const count = Math.ceil(curve.getLength() * 14) + path.length
    const tube = new T.TubeGeometry(curve, count, r, 5)
    const pos = tube.getAttribute('position')
    solid.face(
      Array.from({ length: pos.count }, (_, i) => new T.Vector3().fromBufferAttribute(pos, i)),
      colour,
      null,
      tube.index.array,
    )
    tube.dispose()
  }
  function spiral(x, y, R, theta, turn, mirror = 1) {
    stroke(
      Array.from({ length: 19 }, (_, i) => {
        const a = theta + turn * i * 0.43,
          r = R * (1 - i * 0.044)
        return [mirror * (x + r * Math.cos(a)), y + r * Math.sin(a)]
      }),
      0.0095,
    )
  }
  for (const u of signLegs) {
    const [X, Z] = townSign.point(u, 0)
    const h = H(X, Z) - base
    const top = u * 1.29
    rod(p(u, h - 0.11, 0), p(top, 2.42, 0), 0.023, pewter)
    box(u, h + 0.018, 0, 0.125, 0.105, 0.132, 0x81796b)
    rod(p(u, h + 0.054, 0), p(u * 1.02, h + 0.16, 0), 0.027, 0x776450)
    box(top, 2.408, 0, 0.068, 0.072, 0.052, 0xc8c4b6)
  }
  for (const s of [-1, 1]) {
    const side = (arr, r) =>
      stroke(
        arr.map(([u, h]) => [s * u, h]),
        r,
      )
    side(
      [
        [0, 2.4],
        [1.14, 2.4],
      ],
      0.017,
    )
    side(
      [
        [0.19, 3.3],
        [0.65, 3.18],
        [1.07, 3.04],
        [1.18, 2.91],
        [1.19, 2.48],
        [1.24, 2.27],
        [1.335, 2.245],
      ],
      0.014,
    )
    spiral(1.325, 2.33, 0.086, -1.46, 1, s)
    side([
      [0.15, 3.245],
      [0.28, 3.225],
      [0.393, 3.16],
      [0.39, 3.088],
      [0.325, 3.069],
      [0.302, 3.122],
      [0.339, 3.138],
    ])
    side(
      [
        [0.008, 3.015],
        [0.124, 3.048],
        [0.189, 3.139],
        [0.184, 3.52],
        [0.235, 3.605],
      ],
      0.014,
    )
    spiral(0.244, 3.547, 0.062, 1.68, -1, s)
    side([
      [1.149, 2.401],
      [1.088, 2.452],
      [1.121, 2.542],
      [1.194, 2.572],
      [1.245, 2.537],
      [1.225, 2.494],
    ])
  }
  // Small enamel escutcheon suspended between two finials.
  const shield = (k, d, col) =>
    solid.face(
      [
        [-0.142, 0.159],
        [0.142, 0.159],
        [0.139, -0.058],
        [0.086, -0.127],
        [0, -0.168],
        [-0.086, -0.127],
        [-0.139, -0.058],
      ].map(([u, h]) => p(k * u, 3.316 + k * h, d)),
      col,
      null,
      [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6],
    )
  shield(1.07, -0.006, 0x4f5144)
  shield(1, 0.003, 0xcab57f)
  shield(0.91, 0.008, 0x903632)
  stroke(
    [
      [-0.092, 3.433],
      [-0.092, 3.296],
      [-0.064, 3.243],
      [0, 3.201],
      [0.064, 3.243],
      [0.092, 3.296],
      [0.092, 3.433],
    ],
    0.006,
    0xc6a866,
    0.014,
  )
  const upright = [
    [0.03, 0.04],
    [0.12, 0.12],
    [0.2, 0.84],
    [0.28, 0.977],
    [0.39, 0.96],
  ]
  const E = [
    [
      [0.93, 0.81],
      [0.87, 0.96],
      [0.54, 0.99],
      [0.29, 0.91],
      [0.22, 0.69],
      [0.37, 0.538],
      [0.72, 0.538],
    ],
    [
      [0.38, 0.54],
      [0.15, 0.37],
      [0.129, 0.16],
      [0.33, 0.045],
      [0.72, 0.081],
      [0.89, 0.26],
    ],
  ]
  const N = [
    upright,
    [
      [0.86, 0.98],
      [0.72, 0.12],
      [0.83, 0.045],
      [0.95, 0.12],
    ],
    [
      [0.155, 0.49],
      [0.792, 0.542],
    ],
  ]
  const letters = [
    [
      upright,
      [
        [0.21, 0.51],
        [0.49, 0.61],
        [0.78, 0.959],
        [0.93, 0.94],
        [0.919, 0.83],
      ],
      [
        [0.21, 0.51],
        [0.54, 0.48],
        [0.74, 0.12],
        [0.861, 0.047],
        [0.95, 0.142],
      ],
    ],
    [
      [
        [0.012, 0.84],
        [0.16, 0.98],
        [0.283, 0.814],
        [0.285, 0.47],
        [0.507, 0.434],
        [0.768, 0.67],
        [0.86, 0.991],
      ],
      [
        [0.86, 0.991],
        [0.66, 0.258],
        [0.413, 0.055],
        [0.163, 0.053],
        [0.156, 0.2],
        [0.289, 0.201],
      ],
    ],
    [
      [
        [0.06, 0.77],
        [0.25, 0.944],
        [0.64, 0.984],
        [0.84, 0.847],
        [0.65, 0.612],
        [0.36, 0.554],
        [0.777, 0.51],
        [0.85, 0.275],
        [0.61, 0.064],
        [0.174, 0.073],
        [0.059, 0.264],
      ],
    ],
    N,
    E,
    [
      [
        [0.043, 0.86],
        [0.205, 0.978],
        [0.248, 0.54],
        [0.426, 0.47],
        [0.786, 0.53],
      ],
      [
        [0.901, 0.976],
        [0.725, 0.111],
        [0.87, 0.044],
        [0.991, 0.116],
      ],
    ],
    N,
    [
      [
        [0.59, 0.989],
        [0.211, 0.798],
        [0.088, 0.362],
        [0.211, 0.092],
        [0.503, 0.044],
        [0.855, 0.26],
        [0.958, 0.726],
        [0.817, 0.916],
        [0.59, 0.989],
      ],
    ],
    E,
  ]
  for (const [i, runs] of letters.entries())
    for (const run of runs)
      stroke(
        run.map(([s, t]) => [(i + s - 4.5) * 0.24, 2.46 + t * 0.483]),
        0.0135,
        enamel,
        0.004,
      )
  for (let i = 0; i < 126; i++) {
    const [x, z] = townSign.point(Math.sin(i * 7.032) * 1.19, Math.cos(i * 5.43) * 0.45)
    const y = H(x, z)
    plants.meadow.push(x, y - 0.044, z, 0.22 + 0.127 * Math.sin(i))
    if (i % 3 === 0) plants.flowers.push(x, y, z, 0.274 + 0.101 * Math.cos(i))
  }
}

// A stop name has the same artwork on both kinds of shelter.
const stopBoards = new WeakMap()

// Lightweight green shelter, shallow arched roof and inset bench at Ровное.
export function shelter(
  { frame, rod, H, solid, tops, Batch, scene, surface },
  hut = stopShelter, pole = stopPole, lift = 0.173, name = 'Ровное', poleLift = lift, galvanized = false,
) {
  const { x, z, a } = hut
  const { local: p, box } = frame(x, H(x, z) + lift, z, a)
  const panel = galvanized ? 0x92999b : 0x296448,
    trim = galvanized ? 0x60696c : 0x294d40
  for (const u of sidePosts) {
    for (const v of [-0.766, 0.76]) box(u, 0.965, v, 0.072, 2.79, 0.072, trim)
    box(u, 0.207, 0, 0.049, 1.021, 1.521, panel)
    for (const h of braces) box(u, h, 0, 0.075, 0.049, 1.536, trim)
    for (const v of grille) box(u, 1.389, v, 0.02, 1.24, 0.02, panel)
  }
  for (let j = -1; j <= 1; j++) {
    const u = j * 1.246
    box(u, 1.017, -0.78, 1.224, 2.54, 0.037, panel)
    for (let i = -5; i <= 5; i++) box(u + 0.109 * i, 1.104, -0.752, 0.041, 2.25, 0.038, galvanized ? 0xa9afb2 : 0x326e4e)
  }
  for (const u of [-0.625, 0.625]) box(u, 1.036, -0.738, 0.06, 2.753, 0.055, trim)
  for (const u of [-1.37, 0, 1.37]) box(u, 0.084, -0.337, 0.074, 0.74, 0.41, trim)
  for (let j = 0; j < 4; j++) box(0, 0.464, -0.512 + j * 0.126, 3.27, 0.064, 0.11, 0x926341)
  for (const y of [0.698, 0.856, 0.991]) box(0, y, -0.598, 3.27, 0.105, 0.044, 0x9a6b44)
  const edge = (u, i) => p(u, ...arch[i])
  for (let i = 0; i < arch.length - 1; i++) {
    const corners = [edge(-2, i), edge(-2, i + 1), edge(2, i + 1), edge(2, i)]
    tops.face(corners, galvanized ? 0x99a4aa : 0x668273)
    for (const u of [-2, -0.64, 0.64, 2]) rod(edge(u, i), edge(u, i + 1), 0.035, trim)
  }
  for (const v of [-0.967, 1.104]) box(0, 2.306, v, 4.062, 0.105, 0.065, trim)
  // Blue 5.16 stop marker and the paper timetable inside the shelter.
  const plate = new Batch()
  for (const sign of Array.isArray(pole) ? pole : [pole]) {
    const { local: q, box: b } = frame(sign.x, H(sign.x, sign.z) + poleLift, sign.z, sign.a)
    const metal = 0x868884
    rod(q(0, -0.35, 0), q(0, 3.096, 0), 0.036, metal)
    b(0, -0.064, 0, 0.18, 0.273, 0.18, 0x66615a)
    b(...stopPlate, metal)
    if (!sign.paired) for (const y of [2.5, 3.094]) {
      b(0, y, 0.009, 0.63, 0.069, 0.037, 0x6b716e)
      for (const u of [-0.26, 0.26]) b(u, y, -0.014, 0.024, 0.024, 0.019, 0x404546)
    }
    plate.face(
      [q(-0.35, 2.31, 0.064), q(0.35, 2.31, 0.064), q(0.35, 3.3, 0.064), q(-0.35, 3.3, 0.064)],
      0xffffff,
      [0, 0, 1, 0, 1, 1, 0, 1],
    )
    if (sign.paired) plate.face(
      [q(0.35, 2.31, 0.012), q(-0.35, 2.31, 0.012), q(-0.35, 3.3, 0.012), q(0.35, 3.3, 0.012)],
      0xffffff,
      [0, 0, 1, 0, 1, 1, 0, 1],
    )
  }
  if (scene && !stopBoards.has(scene)) stopBoards.set(scene, new Map())
  const boards = stopBoards.get(scene)
  const tex = boards?.get(name) ?? surface(512, 720, (c) => {
    c.fillStyle = '#f5f4ee'
    c.fillRect(0, 0, 512, 720)
    c.fillStyle = '#174da8'
    c.fillRect(9, 9, 494, 702)
    c.fillStyle = 'white'
    c.fillRect(51, 56, 410, 408)
    c.fillStyle = '#161d24'
    c.beginPath()
    c.roundRect(74, 162, 364, 181, 21)
    c.fill()
    for (const x of [149, 364]) {
      c.beginPath()
      c.arc(x, 343, 28, 0, Math.PI * 2)
      c.fill()
    }
    c.fillStyle = '#f7f7f2'
    for (let i = 0; i < 6; i++) c.fillRect(91 + 56 * i, 184, 45, i === 5 ? 114 : 68)
    c.textAlign = 'center'
    c.font = 'bold 64px Arial'
    c.fillText(name, 256, 594, 442)
  })
  boards?.set(name, tex)
  plate.finish(scene, tex, onTrim)
  box(1.26, 1.57, -0.7, 0.471, 0.548, 0.044, 0xeae5d6)
  for (let i = 0; i < 11; i++)
    box(1.26, 1.8 - 0.039 * i, -0.675, i === 0 ? 0.4 : 0.349, i === 0 ? 0.037 : 0.01, 0.008, 0x464f60)
}

export function townEntrance(ctx) {
  const { H, frame, asphalt, apron, plants, strip } = ctx
  const pave = (batch, points, offset, c) =>
    paving(
      batch,
      points.map(([x, z]) => [x, z, x / 5, z / 5]),
      offset,
      new T.Color(c),
      H,
    )
  for (const section of stopBay) pave(asphalt, section, 0.088, 0x878482)
  pave(apron, stopPad.ring, 0.173, 0xb4b0aa)
  for (const v of [-2.403, 2.403])
    for (let j = -6; j < 6; j++) {
      const [x, z] = stopPad.point((j + 0.5) * 1.2, v)
      frame(x, H(x, z), z, stopPad.a).box(0, 0.037, 0, 1.197, 0.27, 0.119, 0x96948e)
    }
  // Short cut-through at the narrow end of the traffic island.
  strip(
    asphalt,
    [
      [1578.9, -62.6],
      [1579.3, -68.8],
      [1579.91, -72.1],
    ],
    5.37,
    0.071,
    0x8e8982,
    4.36,
  )
  for (let i = 0; i < 630; i++) {
    const x = 1544 + Math.sin(47.41 * i) * 23,
      z = -67.1 - 0.39 * (1574 - x) * (0.54 + 0.46 * Math.cos(i * 0.653))
    if (stopPad.contains(x, z, 0.42) || (z > -68.7 && x < 1543) || Math.abs(x - 1559) < 1.36) continue
    plants.flowers.push(x, H(x, z) - 0.03, z, 0.172 + 0.057 * Math.cos(i))
  }
  ironwork(ctx)
  shelter(ctx)
}
