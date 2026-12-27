import { panelRun, recessed } from './terracePlan.js'
import { terraceBalcony } from './terraceBalconies.js'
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
      terraceBalcony(side, { i, n, k, u, w, y, pitch, d, left, right, ten, grey, wall, sill })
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
