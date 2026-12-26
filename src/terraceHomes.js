import { panelRun, recessed, loggias } from './terracePlan.js'
import { shoppingFront } from './retailCourt.js'
import { photoPlane, photoWall } from './projection.js'
import { pierced } from './shopKit.js'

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
  const coping = (u, w, c, out = 0) => {
    // The ventilated attic steps out over the loggias. Carry the dark
    // folded edge of the roof round the returns as in 186271.
    box(u, (top + eaves) / 2 - 0.06, out / 2 + 0.045, w - 0.036, eaves - top + 0.028, out + 0.104, c)
    box(u, eaves - 0.423, out + 0.109, 0.321, 0.177, 0.019, dark)
    box(u, eaves - 0.506, out + 0.125, 0.366, 0.037, 0.051, trim)
    if (out) box(u, eaves - 0.047, out / 2 + 0.121, w, 0.083, out + 0.092, 0x494b4c)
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
  const w = L / run.count, d = 1.25
  for (let j = 0; j < run.count; j++) {
    const i = run.first + j,
      u = (j + 0.5) * w
    const balcony = recessed(i)
    coping(u, w, balcony ? 0xa6a69e : 0xd4d3cc, balcony ? d - 0.097 : 0)
    // One full-height web on each joint, with a foot directly underneath.
    // The two outer webs sit just inside the ends of the projecting slab.
    const left = u - w / 2 + (recessed(i - 1) ? 0 : 0.055)
    const right = u + w / 2 - (recessed(i + 1) ? 0 : 0.055)
    if (balcony) {
      for (const v of recessed(i + 1) ? [left] : [left, right]) {
        box(v, (bottom + top) / 2, d / 2, 0.11, top - bottom, d, 0xb8b6ac)
        const low = Math.min(at(v, 0.1), at(v, d)) - 0.12
        box(v, (low + bottom) / 2, d / 2, 0.11, bottom - low, d, 0x948d80)
      }
    }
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
      box(u, y + 1.504, 0.047, w - 0.022, 2.82, 0.097, 0x746f65)
      image(2 + k, u, y + 0.718, 2.405, 1.746, 0.111)
      const edge = ten ? d - 0.09 : d + 0.053
      box(u, y, edge / 2, w, 0.159, edge, 0x939189)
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
        y + (ten ? 0.31 : 0.033),
        y + 1.057,
        d + 0.064,
      )
      sill(u, y + 1.053, w, d + 0.038)
      if (ten) {
        // No. 10. The arch dies into the underside of the slab. End the
        // slab here so a straight concrete lip never crosses the opening.
        const arch = (k, high) =>
          local(
            u + w * (k / 12 - 0.5),
            y + (high ? 0.31 : 0.237 * Math.sin((k * Math.PI) / 12) - 0.033),
            d + 0.072,
          )
        const foot = (j, h = -0.0795) => local(u + w * (j / 12 - 0.5), y + h, edge)
        for (let k = 0; k < 12; k++) {
          side.solid.face([arch(k, false), arch(k + 1, false), arch(k + 1, true), arch(k, true)], trim)
          side.solid.face([arch(k, false), foot(k), foot(k + 1), arch(k + 1, false)], 0x7f766f)
        }
        side.solid.face([foot(0, 0.0795), foot(0, 0.31), foot(12, 0.31), foot(12, 0.0795)], 0x908e83)
        side.solid.face([foot(0, 0.31), arch(0, true), arch(12, true), foot(12, 0.31)], trim)
        if (!recessed(i - 1)) side.solid.face([foot(0), arch(0, false), arch(0, true), foot(0, 0.31)], trim)
        if (!recessed(i + 1)) side.solid.face([foot(12), foot(12, 0.31), arch(12, true), arch(12, false)], trim)
      }
      const sample = panes[loggias.indexOf(i)][n]
      const open = grey ? sample < 0 : (i * 3 + n * 5) % 7 < 4
      if (!open) {
        const t = grey ? sample : (i * 3 + n * 11) % glazing.length
        // Glazing fits between the webs and under the slab. On No. 10
        // the frames stand back behind the arch, on a wider bottom rail.
        const span = right - left - 0.11, mid = (left + right) / 2
        const z = ten ? edge - 0.043 : d + 0.008
        const timber = t === 2, paint = timber ? 0x6c4937 : trim
        wall(2, glazing[t], mid - span / 2, span, y + 1.059, y + pitch - 0.071, z, 3, 2)
        box(mid, y + pitch - 0.104, z, span, 0.066, 0.084, paint)
        if (ten) box(mid, y + 1.076, d - 0.094, span, 0.076, 0.172, paint)
        for (let b = 0; b < 5; b++)
          box(mid + (span - 0.046) * (b / 4 - 0.5), y + 1.921, z + 0.019, 0.046, 1.742, 0.061, paint)
        if (timber) box(mid, y + 2.38, z + 0.021, span, 0.057, 0.065, paint)
      } else {
        for (let a = 0; a < 4; a++) box(u - w * 0.354 + a * w * 0.233, y + 1.183, d, 0.027, 0.266, 0.035, dark)
        box(u, y + 1.308, d, w, 0.048, 0.047, 0x726e68)
      }
      if (n === 4) box(u, top, d * 0.5, w, 0.143, d + 0.081, 0x88847b)
    }
    if (i === 1 || i === 5 || i === 10) {
      const h = (i === 1 ? 4 : 2) * pitch + 1.74
      // A bracket through the parapet, with the receiver held off the
      // lower rim of the dish. Keep the original three locations.
      box(u - 0.93, h, 1.327, 0.18, 0.165, 0.048, 0x74716a)
      const hub = [u - 1.16, h + 0.168, 1.69]
      tube([u - 0.93, h, 1.33], hub, 0.042, dark)
      tube(hub, [u - 1.189, h + 0.236, 1.772], 0.301, 0xbdbcb6)
      const feed = [u - 1.287, h + 0.307, 2.061]
      tube([u - 1.238, h + 0.022, 1.923], feed, 0.014, 0x706e68)
      tube(feed, [u - 1.254, h + 0.279, 1.966], 0.038, 0x48484a)
    }
  }
}

// No. 1. The upper apartments sit on a taller shop floor. Count outward
// from each OSM door to keep the staircase glazing on the centreline.
export function tradingBlock(ctx, skin) {
  const { L, box, local, doors, pipe, entry, rect, shadow, tube, image, gaps } = ctx
  const wall = photoWall(skin, local)
  const high = 4.09,
    pitch = 2.94
  // One shop on the street side can be walked into. See sweetShop.js.
  pierced(0, L, -0.316, 4.04, gaps, (l, r, lo, hi) => box((l + r) / 2, (lo + hi) / 2, 0.029, r - l, hi - lo, 0.062, 0xddd6c7))
  if (!gaps.length) for (let i = 0; i < 4; i++) box(L / 2, 0.62 + 0.833 * i, 0.094, L + 0.012, 0.116, 0.194, 0xa5a19b)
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
        tube([x, -0.4, 1.695], [x, top, 1.695], 0.043)
        for (const y of [0.65, 1.63]) tube([x, y, 0.11], [x, y, 1.797])
        tube([x, 1.63, 1.797], [x, 1.04, 2.961])
        tube([x, -0.4, 2.961], [x, 1.04, 2.961])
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
    if (L >= 14) shoppingFront(ctx, L, gaps)
    const count = L < 14 ? 4 : 23
    for (let j = 0; j < count; j++) {
      const w = L / count
      strip(j * w, (j + 1) * w, 3 + j)
    }
  }
}

// The pale brick corner shops at 5 and 7 have different window closures.
// Model the roller slats and brick courses below the shallow metal fascia. The
// stone facing goes round the openings of a shop that can be entered.
export function shopCorner({ id, L, angle, box, local, doors, gaps }, skin) {
  const seven = id === 23984021
  const wall = photoWall(skin, local)
  const nearEnd = L < 14 && (seven ? angle > 1.8 : angle < -2)
  const back = !doors.length && L > 40 && seven
  if (!nearEnd && !back && !doors.length) return
  const width = nearEnd ? L : back ? 8.69 : 5.98
  const stone = photoPlane([363, 727], [504, 729], [504, 798], [363, 791])
  const front = (left, w) => {
    const center = left + w / 2
    const holes = (l, r) => gaps.map(g => ({ ...g, left: Math.max(l, g.left), right: Math.min(r, g.right) })).filter(g => g.right > g.left)
    pierced(left, left + w, -0.48, 3.204, holes(left, left + w), (l, r, lo, hi) => box((l + r) / 2, (lo + hi) / 2, 0.039, r - l, hi - lo, 0.089, 0xd9c8ad))
    box(center, 3.227, 0.694, w + 0.154, 0.149, 1.523, 0x57524c)
    box(center, 3.314, 0.67, w + 0.223, 0.044, 1.563, 0x853127)
    for (let pos = left; pos < left + w - 0.01; pos += 2.13) {
      const segment = Math.min(2.13, left + w - pos), s = u => (u - pos) / segment, t = y => (3.131 - y) / 3.111
      pierced(pos, pos + segment, 0.02, 3.131, holes(pos, pos + segment), (l, r, lo, hi) =>
        wall(4, [[l, hi], [r, hi], [r, lo], [l, lo]].map(([u, y]) => stone(s(u), t(y))), l, r - l, lo, hi, 0.097, 2, 3))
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
// The door and the room behind it are in apteka.js.
export function pharmacySteps({ u, at, base, local, angle, box, rod, steps, terrace, porchLight }) {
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
  box(u, 3.218, .83, 2.85, .115, 1.75, 0x545c51)
  porchLight(u, 3.09)
}
