import { panelRun, recessed, loggias } from './terracePlan.js'
import { shoppingFront } from './retailCourt.js'
import { photoWall } from './projection.js'

// Artwork adapted from 3dfxVoodoo3, DomoPhoto 186269–71, CC BY-SA 4.0.
// Thin slab returns, fascias, reveals, sills and window frames project in 3D.
// Original photo coordinates are in the two-column terraces atlas.
const dark = 0x554a42,
  trim = 0xd1cfc4
const wallSamples = [
  [
    [356, 151],
    [450, 172],
    [450, 272],
    [356, 255],
  ],
  [
    [451, 173],
    [540, 191],
    [540, 288],
    [451, 273],
  ],
  [
    [357, 256],
    [451, 273],
    [451, 370],
    [357, 355],
  ],
  [
    [451, 274],
    [537, 287],
    [537, 383],
    [451, 370],
  ],
]
const glazing = [
  [
    [98, 110],
    [221, 136],
    [221, 188],
    [98, 165],
  ],
  [
    [96, 220],
    [218, 238],
    [218, 290],
    [96, 271],
  ],
  [
    [229, 449],
    [332, 458],
    [332, 506],
    [229, 498],
  ],
  [
    [104, 548],
    [213, 551],
    [213, 597],
    [104, 594],
  ],
  [
    [642, 325],
    [716, 337],
    [716, 376],
    [642, 369],
  ],
  [
    [228, 552],
    [331, 555],
    [331, 600],
    [228, 598],
  ],
  [
    [228, 241],
    [332, 257],
    [332, 306],
    [228, 292],
  ],
  [
    [230, 346],
    [329, 359],
    [329, 403],
    [230, 396],
  ],
  [
    [561, 214],
    [636, 229],
    [636, 269],
    [561, 256],
  ],
  [
    [563, 309],
    [637, 320],
    [637, 363],
    [563, 352],
  ],
  [
    [560, 575],
    [638, 577],
    [638, 614],
    [560, 614],
  ],
  [
    [98, 325],
    [217, 336],
    [217, 386],
    [98, 373],
  ],
]
// Ground floor first. Original dark timber enclosures at 12 are sparse.
// Keep the clear gaps in the loggias and avoid repeating dish shadows.
const panes = [
  [3, 11, 11, 1, 0],
  [5, 2, 7, 6, -1],
  [10, -1, 9, 9, 8],
  [-1, 2, 4, 4, 5],
  [-1, -1, -1, 8, -1],
  [-1, 6, 7, -1, 9],
  [-1, 1, 0, -1, -1],
  [4, -1, 5, 8, 6],
  [-1, 4, -1, 7, -1],
  [6, -1, 1, 5, 4],
  [-1, -1, -1, 1, 6],
  [0, 1, 4, -1, -1],
]
export function terraceHomes(side, skin) {
  const { id, L, angle, box, local, at, image, shadow, tube, entry, rect, doors, eaves } = side
  const p = local(0, 0, 0)
  const run = panelRun(id, angle, L, p.x, p.z)
  if (!run) return
  const wall = photoWall(skin, local)
  const grey = id === 170846912 || id === 39472082,
    ten = id === 39472081
  const pitch = 2.866,
    bottom = 0.91,
    top = bottom + 5 * pitch
  const number = Math.round(p.x * 7 + p.z * 3)
  for (let i = 0; i < L; i += 2.25) {
    const w = Math.min(2.25, L - i)
    wall(2, rect(353, 650, 544, 677), i, w, -0.04, 0.92, 0.016)
    if (w > 1.5 && i % 4.5 === 0) {
      box(i + 0.76, 0.387, 0.051, 0.452, 0.194, 0.069, 0x383634)
      for (let j = -1; j <= 1; j++) box(i + 0.76 + 0.108 * j, 0.387, 0.093, 0.021, 0.207, 0.028, 0x8a8780)
    }
  }
  const coping = (u, w, c) => {
    box(u, (top + eaves) / 2 - 0.06, 0.045, w - 0.036, eaves - top + 0.028, 0.104, c)
    box(u, eaves - 0.423, 0.109, 0.321, 0.177, 0.019, dark)
    box(u, eaves - 0.506, 0.125, 0.366, 0.037, 0.051, trim)
  }
  const sill = (u, y, w, d = 0.09) => {
    box(u, y, d, w, 0.065, 0.164, trim)
    shadow(u, y, w + 0.18, 0.296)
  }
  if (run.face === 'end') {
    // Southern gable of No. 10. The tree hides the lowest window.
    wall(
      0,
      [
        [1007, 14],
        [1344, 171],
        [1344, 618],
        [1007, 626],
      ],
      0,
      L,
      3.64,
      eaves - 0.176,
      0.024,
      10,
      15,
    )
    wall(
      0,
      [
        [1007, 492],
        [1342, 551],
        [1342, 621],
        [1007, 639],
      ],
      0,
      L,
      bottom,
      3.64,
      0.023,
      8,
      3,
    )
    image(2, L * 0.606, 1.599, 1.67, 1.473, 0.067)
    for (let n = 0; n < 5; n++) sill(L * 0.606, 1.562 + n * pitch, 1.76)
    for (let j = 0; j < 4; j++) {
      const u = (L * (j + 0.5)) / 4
      if (!grey && !ten) coping(u, L / 4, 0x673b31)
      box(u - L / 8, 8.2, 0.049, 0.052, 14.62, 0.051, 0xa6a499)
    }
    return
  }
  if (run.face === 'entry') {
    const count = Math.max(1, Math.round(L / 3.13)),
      width = L / count
    for (let j = 0; j < count; j++) {
      const u = (j + 0.5) * width
      if (doors.length && j === 1) {
        const center = doors[0].u
        const y = entry(center, 21, { roof: false, w: 2.32, d: 1.12, threshold: 0.155 })
        box(center, y, 0.592, 2.98, 0.139, 1.29, 0x706b64)
        box(center, y + 0.084, 1.207, 3.09, 0.092, 0.163, 0x98948d)
        const source = ten
          ? [
              [681, 168],
              [749, 143],
              [749, 636],
              [681, 660],
            ]
          : [
              [790, 220],
              [878, 211],
              [878, 557],
              [790, 558],
            ]
        wall(ten ? 0 : 1, source, u - width / 2, width, y + 0.052, eaves - 0.151, 0.048, 5, 14)
        for (let k = 0; k < 9; k++) {
          const v = y + 0.86 + 1.348 * k
          if (ten) box(u, v + 0.88, 0.198, 2.19, 0.134, 0.476, 0x8f8c82)
          sill(u, v, 1.47, ten ? 0.193 : 0.111)
        }
        for (let side of [-1, 1])
          box(u + side * (width / 2 - 0.083), 9.17, 0.112, 0.154, 12.96, 0.217, grey ? 0xa7a8a5 : 0x9f9485)
        continue
      }
      const burgundy = !grey && (ten ? count === 3 : count !== 3)
      const i = (number + j) & 1
      if (burgundy) {
        const x = i ? 1054 : 975,
          r = i ? 1133 : 1054
        wall(
          1,
          [
            [x, 237 - i * 7],
            [r, 230 - i * 7],
            [r, 540],
            [x, 540],
          ],
          j * width,
          width,
          bottom + pitch,
          top,
          0.023,
          4,
          12,
        )
        wall(1, rect(x, 456, r, 531), j * width, width, bottom, bottom + pitch, 0.024)
      } else if (grey) {
        for (let n = 0; n < 5; n++)
          wall(
            2,
            wallSamples[(number + j + n) & 3],
            j * width,
            width,
            bottom + n * pitch,
            bottom + (n + 1) * pitch,
            0.023,
          )
      } else {
        const x = i ? 887 : 726,
          r = i ? 945 : 778
        wall(
          1,
          [
            [x, i ? 242 : 255],
            [r, i ? 237 : 251],
            [r, 601],
            [x, 601],
          ],
          j * width,
          width,
          bottom,
          top,
          0.023,
          4,
          12,
        )
      }
      coping(u, width, burgundy ? 0x603c33 : 0xbfbeb6)
      for (let n = 0; n < 5; n++) sill(u, bottom + 0.72 + n * pitch, width * 0.691)
      if (j === 0 && count === 2) side.pipe(0.084)
    }
    return
  }
  const w = L / run.count
  for (let j = 0; j < run.count; j++) {
    const i = run.first + j,
      u = (j + 0.5) * w
    const balcony = recessed(i)
    coping(u, w, balcony ? 0xa6a69e : 0xd4d3cc)
    for (let n = 0; n < 5; n++) {
      const y = bottom + n * pitch,
        k = (number + n * 7 + i * 13) & 3
      if (!balcony) {
        if (!grey) {
          const x = i % 2 ? 1054 : 975
          wall(1, rect(x, 381 + 75 * (k % 2), x + 79, 456 + 75 * (k % 2)), u - w / 2, w, y, y + pitch)
        } else wall(2, wallSamples[k], u - w / 2, w, y, y + pitch)
        sill(u, y + 0.736, w * 0.69)
        continue
      }
      const d = 1.25
      box(u, y + 1.504, 0.047, w - 0.022, 2.82, 0.097, 0x746f65)
      image(2 + k, u, y + 0.718, 2.405, 1.746, 0.111)
      box(u, y, d * 0.5, w, 0.159, d + 0.106, 0x939189)
      box(u - w * 0.5 + 0.047, y + pitch * 0.5, d * 0.5, 0.109, pitch, d, 0xb8b6ac)
      if (!recessed(i + 1)) box(u + w * 0.5 - 0.054, y + pitch * 0.5, d * 0.5, 0.108, pitch, d, 0xb8b6ac)
      box(u, y + (ten ? 0.665 : 0.551), d - 0.022, w, ten ? 0.792 : 1.018, 0.147, trim)
      wall(
        2,
        k % 2
          ? [
              [97, 382],
              [211, 395],
              [211, 427],
              [97, 416],
            ]
          : [
              [231, 302],
              [330, 316],
              [330, 350],
              [231, 338],
            ],
        u - w / 2,
        w,
        y + (ten ? 0.272 : 0.033),
        y + 1.057,
        d + 0.058,
      )
      sill(u, y + 1.053, w, d + 0.038)
      if (ten) {
        // Between the squared posts each concrete spandrel curves up over the opening below.
        const arch = (k, high) =>
          local(
            u + w * (k / 12 - 0.5),
            y + (high ? 0.31 : 0.237 * Math.sin((k * Math.PI) / 12) - 0.033),
            d + 0.072,
          )
        for (let k = 0; k < 12; k++) {
          side.solid.face([arch(k, false), arch(k + 1, false), arch(k + 1, true), arch(k, true)], trim)
          const foot = (j) =>
            local(u + w * (j / 12 - 0.5), y + 0.237 * Math.sin((j * Math.PI) / 12) - 0.033, d - 0.194)
          side.solid.face([arch(k, false), foot(k), foot(k + 1), arch(k + 1, false)], 0x7f766f)
        }
      }
      const sample = panes[loggias.indexOf(i)][n]
      const open = grey ? sample < 0 : (i * 3 + n * 5) % 7 < 4
      if (!open) {
        const t = grey ? sample : (i * 3 + n * 11) % glazing.length
        wall(2, glazing[t], u - w * 0.48, w * 0.96, y + 1.059, y + pitch - 0.071, d, 3, 2)
        for (let b = 0; b < 5; b++)
          box(u + w * (b * 0.242 - 0.484), y + 1.921, d + 0.027, 0.046, 1.742, 0.061, t === 2 ? 0x6c4937 : trim)
      } else {
        for (let a = 0; a < 4; a++) box(u - w * 0.354 + a * w * 0.233, y + 1.183, d, 0.027, 0.266, 0.035, dark)
        box(u, y + 1.308, d, w, 0.048, 0.047, 0x726e68)
      }
      if (n === 4) box(u, top, d * 0.5, w, 0.143, d + 0.081, 0x88847b)
    }
    if (balcony && i % 2 === 0) {
      for (const a of [-1, 1]) {
        const v = u + w * 0.47 * a,
          low = at(v, 0.9)
        box(v, (low + bottom) / 2 - 0.04, 0.68, 0.136, bottom - low + 0.089, 1.176, 0x948d80)
      }
    }
    if (i === 1 || i === 5 || i === 10) {
      const h = (i === 1 ? 4 : 2) * pitch + 1.74
      tube([u - 0.93, h, 1.28], [u - 1.16, h + 0.188, 1.73], 0.042, dark)
      tube([u - 1.16, h + 0.168, 1.69], [u - 1.189, h + 0.236, 1.772], 0.301, 0xbdbcb6)
    }
  }
}

// No. 1. The upper apartments sit on a taller shop floor. Count outward
// from each OSM door to keep the staircase glazing on the centreline.
export function tradingBlock(ctx, skin) {
  const { L, box, local, doors, pipe, entry, rect, shadow, tube, image } = ctx
  const wall = photoWall(skin, local)
  const high = 4.09,
    pitch = 2.94
  box(L / 2, 1.862, 0.029, L, 4.356, 0.062, 0xddd6c7)
  for (let i = 0; i < 4; i++) box(L / 2, 0.62 + 0.833 * i, 0.094, L, 0.116, 0.194, 0xa5a19b)
  box(L / 2, 4.04, 0.132, L, 0.189, 0.264, 0x857e76)
  const stair = [
    [1153, 229],
    [1235, 214],
    [1235, 569],
    [1153, 570],
  ]
  const windows = [
    [
      [1340, 206],
      [1414, 194],
      [1414, 565],
      [1340, 566],
    ],
    [
      [1257, 217],
      [1320, 209],
      [1320, 566],
      [1257, 567],
    ],
    [
      [924, 267],
      [986, 258],
      [986, 572],
      [924, 575],
    ],
  ]
  function strip(left, right, k, isStair = false) {
    wall(5, isStair ? stair : windows[k % 3], left, right - left, high, high + pitch * 4, 0.021, 4, 11)
    for (let j = 0; j < 4; j++) {
      const y = high + (isStair ? 0.26 : 0.76) + pitch * j
      box((left + right) / 2, y, 0.106, (right - left) * 0.71, 0.067, 0.218, 0x99978e)
      shadow((left + right) / 2, y, (right - left) * 0.78, 0.301)
    }
  }
  const frontage = doors.length > 0
  if (frontage) {
    let from = 0
    for (const [i, { u }] of doors.entries()) {
      const n = i ? 5 : 2,
        step = (u - 1.613 - from) / n
      for (let j = 0; j < n; j++) strip(from + j * step, from + (j + 1) * step, i + j)
      strip(u - 1.613, u + 1.613, 0, true)
      from = u + 1.613
      pipe(u - 1.794)
      box(u, 16.497, -4.36, 0.272, 1.411, 5.36, 0xb8b9b1)
      box(u, 17.214, -4.36, 0.361, 0.072, 5.5, 0x575656)
      const top = entry(u, 21, { d: 1.86, w: 1.526, threshold: 0.664, canopy: 0x565d5f })
      for (const dir of [-1, 1]) {
        const x = u + dir * 1.095
        tube([x, 0.665, 1.695], [x, top, 1.695], 0.043)
        tube([x, 1.63, 0.11], [x, 1.63, 1.797])
        tube([x, 1.63, 1.797], [x, 1.04, 2.961])
        tube([x, 0.12, 2.961], [x, 1.04, 2.961])
        for (let j = 0; j < 9; j++) tube([x, 0.64, 0.15 + j * 0.18], [x, 1.63, 0.15 + j * 0.18], 0.013)
      }
    }
    for (let i = 0; i < 2; i++) strip(from + ((L - from) * i) / 2, from + ((L - from) * (i + 1)) / 2, 4 + i)
    box(L - 3.14, 1.202, 0.192, 1.876, 2.564, 0.193, 0xedeae1)
    image(21, L - 3.14, 0.163, 1.57, 2.134, 0.296)
    box(L - 3.14, 2.52, 0.618, 2.244, 0.092, 1.32, 0x53514b)
    for (let j = 0; j < 22; j++) {
      const u = ((j + 0.5) * L) / 22
      if (doors.some((d) => Math.abs(u - d.u) < 2.46)) continue
      if (u > 42) {
        wall(5, rect(1348, 592, 1406, 617), u - 0.89, 1.78, 2.69, 3.34, 0.153)
      } else {
        box(u, 1.974, 0.199, 3.05, 3.181, 0.158, 0x464b4b)
        image(8 + (j % 5), u, 0.46, 2.78, 2.994, 0.292, 0x999e9d)
      }
    }
  } else {
    if (L >= 14) shoppingFront(ctx, L)
    const count = L < 14 ? 4 : 23
    for (let j = 0; j < count; j++) {
      const w = L / count
      strip(j * w, (j + 1) * w, 3 + j)
    }
  }
}

// The pale brick corner shops at 5 and 7 have different window closures.
// Model the roller slats and brick courses below the shallow metal fascia.
export function shopCorner({ id, L, angle, box, local, doors, image }, skin) {
  const seven = id === 23984021
  const wall = photoWall(skin, local)
  const nearEnd = L < 14 && (seven ? angle > 1.8 : angle < -2)
  const back = !doors.length && L > 40 && seven
  if (!nearEnd && !back && !doors.length) return
  const width = nearEnd ? L : back ? 8.69 : 5.98
  const front = (left, w) => {
    const center = left + w / 2
    box(center, 1.362, 0.039, w, 3.684, 0.089, 0xd9c8ad)
    box(center, 3.227, 0.694, w + 0.154, 0.149, 1.523, 0x57524c)
    box(center, 3.314, 0.67, w + 0.223, 0.044, 1.563, 0x853127)
    for (let pos = left; pos < left + w - 0.01; pos += 2.13) {
      const segment = Math.min(2.13, left + w - pos)
      wall(
        4,
        [
          [363, 727],
          [504, 729],
          [504, 798],
          [363, 791],
        ],
        pos,
        segment,
        0.02,
        3.131,
        0.097,
        2,
        3,
      )
    }
  }
  const shutter = (u, w) => {
    box(u, 1.727, 0.137, w + 0.103, 2.001, 0.165, 0x706961)
    for (let j = 0; j < 23; j++) box(u, 0.813 + j * 0.082, 0.223, w, 0.076, 0.085, 0xb9b6ad)
    box(u, 2.731, 0.205, w + 0.137, 0.184, 0.287, 0xe0dcd1)
  }
  front(0, width)
  if (nearEnd && seven) {
    box(L / 2, 0.091, 0.118, L, 0.88, 0.041, 0x8d5145)
    wall(
      4,
      [
        [278, 721],
        [356, 721],
        [356, 806],
        [278, 801],
      ],
      L * 0.164,
      1.67,
      1.309,
      2.851,
      0.135,
    )
    wall(
      4,
      [
        [554, 725],
        [630, 728],
        [630, 835],
        [554, 841],
      ],
      L * 0.64,
      1.451,
      0.211,
      2.79,
      0.14,
    )
    box(L * 0.652, 1.39, 0.212, 0.056, 0.327, 0.107, 0x393330)
    box(L * 0.698, 0.098, 0.67, 2.23, 0.289, 1.329, 0x8f8a7f)
  } else if (nearEnd || back) {
    for (let j = 0; j < 3; j++) shutter(((j + 0.5) * width) / 3, width / 3 - 0.6)
  } else {
    shutter(4.29, 1.31)
    if (seven) front(L - 5.736, 5.736)
  }
}

// The pharmacy shares the block with the corner grocer. A short sideways
// flight fits under the two neighbouring balconies and leaves the walk clear.
export function pharmacySteps({ u, at, base, local, angle, box, rod, image, steps, terrace, porchLight }) {
  const reach = 1.63, tread = .315
  const ground = at(u - 2.2, .85) + .052
  const landing = ground + .64
  const metal = 0x464e4f
  terrace(u - .62, 0, 3.69, reach + .18)
  for (let j = 0; j < 4; j++) {
    const width = j ? tread : 2.14
    const center = j ? u - 1.07 - (j - .5) * tread : u
    const height = landing - .16 * j
    const low = ground - .32
    box(center, (low + height) / 2, reach / 2, width, height - low, reach, 0x89847d)
    box(center, height - .029, reach / 2, width + .026, .074, reach + .045, 0xbdb8ac)
    steps.add(local(center, 0, reach / 2), angle, width + .001, reach, base + height)
    const post = center + (j ? 0 : .98)
    box(post, height + .45, reach, .044, .92, .047, metal)
  }
  box(u - .99, landing + .45, reach, .044, .92, .047, metal)
  for (const h of [.47, .91]) {
    box(u, landing + h, reach, 2.142, .043, .048, metal)
    box(u + .99, landing + h, reach / 2, .047, .043, reach, metal)
    rod(local(u - 1.07, landing + h, reach), local(u - 2.015, landing + h - .48, reach), .025, metal)
  }
  box(u, landing + 1.06, .087, 1.86, 2.16, .2, 0x36594c)
  image(30, u, landing, 1.74, 2.08, .2)
  for (const sign of [-1, 1]) box(u + sign * .096, landing + .99, .256, .04, .36, .12, 0xd6d3cb)
  box(u, 3.218, .83, 2.85, .115, 1.75, 0x545c51)
  porchLight(u, 3.09)
}

// West shop entrance of No. 7, facing the pedestrian crossing. The sign,
// window decals and price cards share a small atlas in this wall's frame.
export function cornerGrocer({ Batch, surface, scene, face, box, u, landing, L, image, pharmacy }) {
  const print = surface(1024, 512, (c) => {
    c.textAlign = 'center'
    c.shadowColor = '#251a17'
    c.shadowBlur = 7
    c.shadowOffsetY = 5
    c.font = 'bold 112px Arial'
    c.fillStyle = '#e31518'
    c.fillText('Красное', 295, 116, 560)
    c.fillStyle = '#edece5'
    c.fillText('&Белое', 787, 116, 443)
    c.shadowBlur = c.shadowOffsetY = 0
    c.fillStyle = '#154937'
    c.fillRect(0, 180, 615, 126)
    c.fillStyle = '#e1ffbe'
    c.font = 'bold 92px Arial'
    c.fillText('АПТЕКА', 343, 275, 465)
    c.fillRect(51, 207, 27, 72)
    c.fillRect(29, 229, 71, 27)
    const glass = c.createLinearGradient(676, 192, 953, 501)
    glass.addColorStop(0, '#20252b')
    glass.addColorStop(0.4, '#545759')
    glass.addColorStop(0.42, '#303a42')
    glass.addColorStop(1, '#211e1d')
    c.fillStyle = glass
    c.fillRect(672, 174, 352, 338)
    c.fillStyle = '#f3eee0'
    c.fillRect(701, 221, 66, 87)
    c.fillRect(904, 267, 82, 63)
    c.fillStyle = '#952d1d'
    c.fillRect(699, 208, 71, 17)
    c.fillRect(902, 260, 86, 12)
    c.fillStyle = '#302d2a'
    for (let j = 0; j < 6; j++) {
      c.fillRect(709, 238 + 8 * j, 49, 3)
      c.fillRect(912, 280 + 6 * j, 64, 2)
    }
    for (const [x, y, r] of [
      [839, 277, 49],
      [844, 427, 78],
      [134, 411, 93],
    ]) {
      for (const [size, tint] of [
        [1, '#b5131b'],
        [0.88, '#f7ecda'],
        [0.79, '#ce181e'],
      ]) {
        c.fillStyle = tint
        c.beginPath()
        c.arc(x, y, size * r, 0, 2 * Math.PI)
        c.fill()
      }
      c.fillStyle = '#fff'
      c.font = 'bold ' + r * 0.85 + 'px Georgia'
      c.fillText('КБ', x, y + 0.28 * r, r * 1.32)
    }
  })
  const decals = new Batch()
  function label(x, y, w, h, z, a, b, d, e) {
    decals.face(face(x - w / 2, x + w / 2, y, y + h, z), 0xffffff, [
      a / 1024,
      1 - e / 512,
      d / 1024,
      1 - e / 512,
      d / 1024,
      1 - b / 512,
      a / 1024,
      1 - b / 512,
    ])
  }
  for (const [l, r] of [
    [L - 5.74, u - 0.81],
    [u + 0.81, L],
  ])
    box((l + r) / 2, 0.086, 0.116, r - l, 0.89, 0.033, 0x935447)
  const window = u - 2.15
  image(9, window, 1.24, 1.74, 1.33, 0.158, 0x879395)
  box(window, 1.195, 0.207, 1.92, 0.092, 0.21, 0xa9a69e)
  for (const side of [-1, 1]) {
    box(u + side * 0.728, landing + 1.19, 0.208, 0.088, 2.39, 0.139, 0xc2c1bd)
    box(window + side * 0.893, 1.914, 0.193, 0.069, 1.368, 0.081, 0x9a9691)
  }
  box(u, landing + 2.31, 0.17, 1.519, 0.337, 0.134, 0x272a2c)
  label(u, landing + 0.021, 1.37, 2.114, 0.224, 673, 175, 1023, 511)
  box(u + 0.59, landing + 0.936, 0.299, 0.048, 0.464, 0.076, 0xc2bbaa)
  for (const y of [0.75, 1.123]) box(u + 0.59, landing + y, 0.266, 0.049, 0.047, 0.113, 0x91928f)
  box(u - 1.04, 2.847, 0.245, 3.73, 0.047, 0.055, 0x4a4341)
  label(u - 1.04, 2.614, 3.73, 0.542, 0.304, 0, 0, 1024, 153)
  label(window + 0.28, 1.69, 0.54, 0.54, 0.203, 31, 310, 239, 512)
  if (pharmacy) {
    box(pharmacy, 2.995, 1.703, 2.914, .552, .132, 0x424c43)
    label(pharmacy, 2.744, 2.86, .507, 1.78, 1, 181, 614, 305)
  }
  decals.finish(scene, print, { alphaTest: 0.31 })
}
