// 1ЛГ-502В, six entrance bays. End panels and fenestration sampled
// from 3dfxVoodoo3, DomoPhoto 186263 (CC BY-SA 4.0, see licenses.txt).
// Railings, balcony slabs and the alternating offsets are modelled separately.
import { photoWall } from './projection.js'

const panes = [
  [
    [710, 125],
    [805, 133],
    [805, 243],
    [710, 235],
  ],
  [
    [710, 295],
    [805, 301],
    [805, 405],
    [710, 404],
  ],
  [
    [710, 467],
    [805, 468],
    [805, 569],
    [710, 569],
  ],
  [
    [710, 633],
    [805, 630],
    [805, 729],
    [710, 734],
  ],
  [
    [710, 792],
    [805, 785],
    [805, 883],
    [710, 891],
  ],
  [
    [1066, 162],
    [1149, 172],
    [1149, 271],
    [1066, 262],
  ],
  [
    [1066, 322],
    [1148, 329],
    [1148, 421],
    [1066, 417],
  ],
  [
    [1066, 475],
    [1147, 476],
    [1147, 565],
    [1066, 565],
  ],
]
const iron = 0x423b38
const concrete = 0xa19783
// Stay inside the reveals of the eight photographic samples. Each pair
// shares one room, even where a balcony door replaces the lower half.
const glass = [.5, .5, .78, .84]

export function yubileynaya(side, art, steps) {
  const { L, forward, doors, box, local, image, tube, shadow, eaves, rect, terrace } = side
  const end = L < 15
  const wall = photoWall(art, local)
  const pitch = 2.84
  const base = 0.81
  const coat = (coords, left, w, y, top, off = 0.018) => wall(0, coords, left, w, y, top, off, 2, 2)
  const tile = rect(804, 319, 841, 447)
  const h = eaves - 0.034
  box(L / 2, h, 0.32, L + 1.45, 0.175, 0.88, 0x494849)
  box(L / 2, h - 0.101, 0.31, L + 1.3, 0.072, 0.766, 0x736b60)
  for (let u = 1.23; u < L; u += 3.16) {
    box(u, h - 0.319, 0.026, 0.058, 0.418, 0.058, iron)
    box(u, h - 0.146, 0.366, 0.047, 0.047, 0.74, iron)
  }
  // The end stacks have three broad bays, the outer long wall has a
  // blank half bay next to the corner. Across the lane, centre each
  // staircase on its own surveyed doorway.
  let bounds = end
    ? [0, L * 0.35, L * 0.667, L]
    : doors.length
      ? [0, ...doors.flatMap(({ u }) => [-2.5, -1.5, -0.5, 0.5, 1.5].map((i) => u + i * 3.2)), L - 4, L]
      : [0, ...Array.from({ length: 31 }, (_, i) => ((i + 1.1) * L) / 32.2), L]
  if (doors.length) bounds[bounds.length - 2] = doors.at(-1).u + 8
  for (const [j, l] of bounds.slice(0, -1).entries()) {
    const r = bounds[j + 1],
      w = r - l
    const u = (l + r) / 2
    const stair = doors.find((d) => Math.abs(d.u - u) < 0.3)
    box(l + 0.024, (h + base) / 2, 0.027, 0.064, h - base, 0.036, 0x85817e)
    if (j === bounds.length - 2) box(r - 0.039, (h + base) / 2, 0.027, 0.082, h - base, 0.036, 0x888583)
    coat(tile, l, w, base + 5 * pitch, h - 0.11)
    if (stair) porch(stair.u, doors.indexOf(stair))
    if (end || j % 3 === 2) {
      box(u, 0.437, 0.031, 0.78, 0.43, 0.07, 0x585457)
      coat(rect(763, 940, 803, 963), u - 0.34, 0.68, 0.243, 0.604, 0.071)
    }
    for (let f = 0; f < 5; f++) {
      const y = base + f * pitch
      // A single small patch contains enough tiles to give the separate
      // precast panels their own relief at window height.
      for (let k = 0; k < 4; k++) coat(tile, l + 0.02 + (k * (w - 0.04)) / 4, (w - 0.04) / 4, y, y + pitch)
      if (!stair || f) box(u, y + 0.013, 0.034, w, 0.062, 0.037, 0x858182)
      if (!doors.length && !end && (j === 0 || j === 31)) continue
      if (stair) {
        if (f)
          for (const offset of [-0.51, 0.86]) {
            const low = y + offset
            box(u, low + 0.358, 0.061, 2.75, 0.736, 0.075, 0x474342)
            image(10 + ((f + j) % 5), u, low, 2.672, 0.675, 0.112, 0x9c978d)
            box(u, low, 0.121, 2.772, 0.044, 0.21, concrete)
            for (const side of [-1, 1]) box(u + side * 0.479, low + 0.34, 0.119, 0.047, 0.68, 0.037, 0x666359)
          }
        continue
      }
      const low = y + 0.673
      const width = doors.length ? 1.969 : 1.635
      const height = 1.714
      const pick =
        end && forward
          ? j === 0
            ? 4 - f
            : j === 2 && f > 1
              ? 9 - f
              : f === 4
                ? 5
                : (j + f + 1) % 7
          : (3 * j + 7 * f + (forward ? 1 : 2)) % 8
      const balcony =
        f > 0 &&
        (end
          ? j === 1
          : !stair &&
            (doors.length
              ? f % 2
                ? j % 10 === 6
                : j % 10 === 0
              : j === 2
                ? f !== 4
                : f % 2
                  ? j % 5 === 0
                  : [2, 4].includes(j % 5)))
      const sill = pick === 0 ? iron : 0xbab9b4
      box(u, low + height / 2, 0.039, width + 0.083, height + 0.073, 0.038, 0x68625b)
      wall(0, panes[pick], u - width / 2, width, low, low + height, .077, 2, 2, glass)
      box(u, low + height + 0.038, 0.085, width + 0.104, 0.05, 0.098, 0xb7b3a9)
      if (!balcony) {
        box(u, low - .012, .124, width + .116, .052, .226, sill)
        continue
      }
      // The door is on the left at the photographed end. Run the sill
      // only under the fixed sash and bring the other leaf down to the slab.
      const half = width / 2, sign = end && forward ? -1 : 1
      const door = u + sign * half / 2
      box(u - sign * (half + .06) / 2, low - .012, .124, half + .06, .052, .226, sill)
      box(door, y + .37, .054, half, .64, .084, sill)
      box(door, y + .37, .101, half - .142, .471, .023, 0x918f85)
      box(door, y + .077, .127, half, .05, .216, 0x716b60)
      box(u, y + 1.227, .092, .056, 2.316, .067, sill)
      box(u + sign * .063, y + 1.09, .105, .025, .143, .072, iron)
      ledge(u, y, end ? 3.43 : 2.88, j, f)
    }
  }
  if (!end && !doors.length) {
    // Keep the foot strip tight against the basement below the bank.
    terrace(L / 2, 0, L, 1.09)
  }
  // Use the same winter-aware, aggregate-textured slab as the approach.
  // Keep UVs continuous over the treads and the longer elevated footway.
  function slab(l, r, back, front, y, tint) {
    side.apron.face(
      [
        local(l, y + 0.005, back),
        local(l, y + 0.005, front),
        local(r, y + 0.005, front),
        local(r, y + 0.005, back),
      ],
      tint,
      [l / 4, back / 4, l / 4, front / 4, r / 4, front / 4, r / 4, back / 4],
    )
  }
  function finish(l, r, lo, hi, w, tint) {
    side.concrete.face(
      [local(l, lo, w), local(r, lo, w), local(r, hi, w), local(l, hi, w)],
      tint,
      [0.072, 0.045, 0.936, 0.045, 0.936, 0.962, 0.072, 0.962],
    )
  }
  function porch(u, index) {
    const { at, base: pad, angle } = side
    const top = 0.354
    const landing = 2.64
    const n = [7, 7, 7, 5, 5, 3][index]
    const run = 0.326
    const toe = landing + (n - 1) * run
    const rise = (top - at(u, toe + 0.072)) / n
    terrace(u, 0, 2.213, 7.94)
    for (let i = 0; i < n; i++) {
      const y = top - rise * i,
        w = landing + i * run
      const low = Math.min(at(u, w), at(u, 0)) - 0.32
      box(u, (y + low) / 2, w / 2, 2.21, y - low, w, 0x7f7972)
      box(u, y - 0.036, w - 0.12, 2.24, 0.072, 0.274, 0xaaa69f)
      slab(u - 1.113, u + 1.113, i ? w - run : 0, w, y, i % 2 ? 0xc5baaf : 0xc1b8ae)
      finish(u - 1.104, u + 1.104, y - rise, y - 0.068, w + 0.012, 0x9b948c)
      steps.add(local(u, 0, w / 2), angle, 2.21, w, pad + y)
    }
    const rail = 0x6f4037
    for (const sign of [-1, 1]) {
      const x = u + sign * 1.014
      for (let i = 0; i < n; i++) {
        const y = top - i * rise,
          w = landing + i * run
        box(x, y + 0.415, w - 0.148, 0.031, 0.86, 0.032, rail)
        box(x, y + 0.393, w - 0.019, 0.024, 0.815, 0.025, rail)
      }
      for (const h of [0.16, 0.871]) {
        tube(
          [x, top + h, landing - 0.16],
          [x, top + h - rise * (n - 1), toe - 0.16],
          h > 0.6 ? 0.031 : 0.019,
          rail,
        )
        tube([x, top + h, landing - 0.77], [x, top + h, landing - 0.16], 0.027, rail)
      }
      box(x, top + 0.45, landing - 0.76, 0.042, 0.88, 0.042, rail)
    }
    const paint = index % 3 === 1 ? 0x512e26 : 0x5b3932
    shadow(u, top + 2.376, 3.08, 2.09)
    box(u, top + 1.09, 0.069, 2.62, 2.23, 0.128, iron)
    for (const sign of [-1, 1]) {
      box(u + sign * 0.633, top + 1.076, 0.14, 1.251, 2.145, 0.076, paint)
      finish(u + sign * 0.633 - 0.619, u + sign * 0.633 + 0.619, top + 0.013, top + 2.144, 0.181, paint)
      box(u + sign * 1.192, top + 1.07, 0.196, 0.028, 2.12, 0.032, 0x392822)
      tube([u + sign * 1.32, top + 0.72, 0.15], [u + sign * 1.32, top + 1.955, 0.15], 0.022, 0xb5b1a5)
      tube([u + sign * 1.32, top + 0.72, 0.15], [u + sign * 1.58, top + 0.649, 0.097], 0.022, 0xb5b1a5)
    }
    box(u, top + 2.281, 0.708, 3.01, 0.144, 1.531, 0x685b51)
    box(u, top + 2.373, 0.73, 3.125, 0.042, 1.587, 0x484340)
    box(u - 0.541, top + 1.392, 0.186, 0.281, 0.403, 0.015, 0xbd426c)
    for (let i = 0; i < 5; i++) box(u - 0.541, top + 1.518 - i * 0.038, 0.197, 0.204, 0.009, 0.008, 0x742745)
    tube([u - 0.143, top + 0.882, 0.247], [u - 0.143, top + 1.13, 0.247], 0.027, iron)
    for (const v of [0.882, 1.13]) tube([u - 0.143, top + v, 0.182], [u - 0.143, top + v, 0.247], 0.028, iron)
    box(u + 1.253, top + 1.93, 0.214, 0.231, 0.187, 0.161, 0xaea793)
    // Door closer, push plate, intercom keypad and rain hood.
    box(u + 0.37, top + 2.031, 0.212, 0.322, 0.108, 0.07, iron)
    tube([u + 0.37, top + 2.091, 0.225], [u + 0.57, top + 2.169, 0.36], 0.017, iron)
    tube([u + 0.57, top + 2.169, 0.36], [u + 0.724, top + 2.201, 0.203], 0.015, iron)
    box(u - 0.143, top + 1.002, 0.186, 0.125, 0.414, 0.01, 0x45302a)
    box(u + 0.31, top + 1.355, 0.208, 0.142, 0.314, 0.056, 0x303335)
    box(u + 0.31, top + 1.438, 0.241, 0.109, 0.037, 0.021, 0x1c2223)
    for (let i = 0; i < 12; i++)
      box(
        u + 0.31 + ((i % 3) - 1) * 0.032,
        top + 1.375 - Math.floor(i / 3) * 0.032,
        0.242,
        0.022,
        0.021,
        0.012,
        0xb0a999,
      )
    box(u - 1.646, top + 0.721, 0.361, 0.414, 0.029, 0.142, 0x736c68)
    for (let i = 0; i < 4; i++) box(u - 1.646, top + 0.552 + i * 0.031, 0.351, 0.248, 0.012, 0.01, 0x454644)
    box(u - 1.647, top + 0.521, 0.176, 0.41, 0.566, 0.323, 0x8d9090)
    box(u - 1.647, top + 0.5, 0.34, 0.123, 0.113, 0.01, 0xc8a34f)
  }
  if (doors.length) {
    const landing = 0.239
    tube([0, 2.988, 0.135], [L, 2.988, 0.135], 0.039, 0x58534c)
    for (let i = 0; i < doors.length - 1; i++) {
      tube([doors[i].u + 1.56, 0.89, 0.131], [doors[i + 1].u - 1.56, 0.89, 0.131], 0.037, 0x58534c)
    }
    for (const [j, d] of doors.slice(0, -1).entries()) {
      const span = doors[j + 1].u - d.u - 2.21
      const mid = d.u + 1.105 + span / 2
      const low = Math.min(side.at(mid, 2), side.at(mid + span / 2, 2), side.at(mid - span / 2, 2)) - 0.18
      box(mid, (landing + low) / 2, 1.011, span, landing - low, 2.023, 0x918d82)
      box(mid, landing - 0.054, 1.895, span, 0.094, 0.354, 0xbab4a9)
      slab(mid - span / 2, mid + span / 2, 0.01, 2.057, landing, 0xc7bfb4)
      for (let i = 0; i < 6; i++) {
        const l = d.u + 1.105 + (span * i) / 6
        finish(l, l + span / 6 - 0.016, low, landing - 0.101, 2.057, i % 2 ? 0x989284 : 0x9a9389)
      }
      steps.add(local(mid, 0, 1.026), side.angle, span, 2.053, side.base + landing)
      for (let i = 1; i < 6; i++)
        box(d.u + 1.105 + (span * i) / 6, landing, 1.014, 0.028, 0.013, 1.99, 0x676058)
    }
  }
  // One continuous cloth over the support, with a shorter return on
  // the inside. The creases deepen and twist towards the bottom hem.
  function cloth(left, right, top, depth, drop, tint, pieces, skew) {
    const edge = i => {
      const t = i / pieces, x = left + t * (right - left)
      const fold = Math.sin(2.24 * i) + .35 * Math.sin(1.36 * i)
      return [
        local(x, top - .22, depth - .074 - .015 * fold),
        local(x, top, depth - .042),
        local(x, top, depth + .044),
        local(x + skew * .26, top - drop * .42, depth + .068 + .014 * fold),
        local(x + skew, top - drop + .047 * t + .019 * fold, depth + .105 + .042 * fold),
      ]
    }
    let a = edge(0)
    for (let i = 1; i <= pieces; i++) {
      const b = edge(i)
      for (let j = 1; j < b.length; j++) side.solid.face([a[j], b[j], b[j - 1], a[j - 1]], tint)
      a = b
    }
  }
  function ledge(u, y, w, j, f) {
    const east = end && forward
    const style = (j * 7 + f * 3) % 11
    const glazed =
      j === 2 && !end && !doors.length
        ? false
        : end
          ? !east && f < 4
          : style === 2 || style === 5 || style === 7
    const colour = east ? iron : [0x777c77, 0x677e79, 0xa39587, 0x3e6e7a, 0x8b7f68, 0x61767c][(style + f) % 6]
    const d = 1.068
    const rail = glazed ? 0.96 : 1.024
    const bars = east ? 19 : 13
    box(u, y - 0.024, d / 2, w, 0.153, d, concrete)
    box(u, y - 0.061, d - 0.014, w + 0.022, 0.077, 0.066, 0x605c50)
    shadow(u, y - 0.085, w + 0.32, 1.39)
    if (glazed) {
      box(u, y + 0.51, d - 0.05, w, 0.94, 0.085, colour)
      box(u, y + 1.856, d - 0.07, w, 1.798, 0.096, iron)
      image(16 + (style % 4), u, y + 0.962, w, 1.75, d + 0.009)
      box(u, y + 2.774, d / 2, w + 0.133, 0.135, d + 0.136, 0x65615b)
    } else {
      box(u, y + rail, d, w + 0.03, 0.038, 0.039, iron)
      box(u, y + 0.123, d, w, 0.031, 0.033, iron)
      for (let i = 0; i <= bars; i++) {
        const foot = i === 0 || i === bars ? .043 : .123
        box(u + w * (i / bars - .5), y + (rail + foot) / 2, d, .024, rail - foot, .026, iron)
      }
      if (!east && style % 3 === 0) box(u, y + 0.538, d + 0.018, w - 0.069, 0.818, 0.032, colour)
    }
    for (const sign of [-1, 1]) {
      const x = u + sign * (w / 2 - 0.028)
      if (glazed) {
        box(x, y + 1.417, d / 2, 0.06, 2.696, d, colour)
        box(x + sign * 0.038, y + 1.87, d / 2, 0.024, 1.545, d - 0.105, 0x53676a)
        box(x + sign * 0.064, y + 1.87, d / 2, 0.027, 1.545, 0.05, 0xc0b9ad)
      } else {
        tube([x, y + rail, 0.02], [x, y + rail, d], 0.023, iron)
        for (let i = 1; i < 5; i++) box(x, y + .535, (i * d) / 5, .023, .977, .023, iron)
        if (east) tube([x, y + rail, d], [x, y + .046, d * .58], .014, iron)
      }
    }
    if (!end && !doors.length && j === 2 && f === 2) {
      // The blue sheet seen from the granite hill hangs below the slab.
      cloth(u - .89, u + 1.14, y + rail + .021, d, 1.81, 0x3d7585, 17, -.041)
    } else if (east && f === 2) {
      // In 186263 the pink washing hangs from two projecting arms,
      // above the pale metal trough hooked to the lower part of the rail.
      const out = d + .34, line = y + 1.716, left = u - .615, right = u - .022
      for (const sign of [-1, 1]) {
        const x = u + sign * (w / 2 - .028), end = [x, y + 1.81, out]
        tube([x, end[1], .02], end, .018, iron)
        tube([x, y + rail, d], end, .013, iron)
        const peg = sign < 0 ? left : right
        tube(end, [peg, line, out], .007, iron)
        box(peg, line + .013, out, .033, .102, .108, 0xd1ad73)
      }
      tube([left, line, out], [right, line, out], .007, iron)
      cloth(left, right, line + .007, out, 1.057, 0xc79caa, 7, .115)
      box(u - .5, y + .31, d + .148, 1.29, .229, .264, 0xb2b5b1)
      box(u - .5, y + .43, d + .148, 1.335, .035, .283, 0xd0d0c8)
      box(u - .5, y + .449, d + .148, 1.231, .012, .208, 0x56504a)
      for (const i of [4, 9]) {
        const x = u + w * (i / bars - .5)
        box(x, y + .185, d + .131, .043, .033, .299, iron)
        box(x, y + .32, d + .012, .043, .302, .038, iron)
      }
    } else if (east && f === 3) {
      // Tall brown cupboard tucked against the left return on the floor above.
      const x = u - 1.234
      box(x, y + .585, .469, .586, 1.067, .655, 0x573c34)
      box(x, y + 1.142, .469, .647, .055, .706, 0x966b51)
      for (const sign of [-1, 1]) {
        box(x + sign * .143, y + .602, .805, .271, .963, .029, 0x674238)
        box(x + sign * .053, y + .782, .834, .028, .116, .037, 0xc2b599)
      }
    } else if (!glazed && style % 3 === 1) {
      const x = u + (east ? 1.12 : -.72)
      box(x, y + 0.457, 0.63, 0.72, 0.83, 0.543, 0x685444)
      box(x, y + 0.893, 0.63, 0.78, 0.044, 0.57, 0x927965)
    }
  }
}
