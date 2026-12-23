import * as T from 'three'
import { cells } from './flatFabrics.js'
import { furniture } from './flatPlan.js'

const walnut = 0x4c2f22,
  dark = 0x3a231a,
  oak = 0x8a5936,
  honey = 0xb9804a,
  bronze = 0xc19358,
  milk = 0xfffcf5,
  pearl = 0xe6e3dd,
  nickel = 0x96999b,
  ink = 0x28232a
const half = Math.PI / 2
const { min, max } = Math
const bindings = [0x8a3a30, 0x4d6a5c, 0xd8c096, 0x3f4256, 0x8a7356, 0xe4dcc4, 0x7a4d33, 0x5d7186, 0xb9a27c, 0x2f4a4b]

// A pair of slippers, clogs or boots with their toes pointing along `way`.
// Felt slippers and clogs are open at the heel, `tall` gives boots a shaft.
function shoes({ sheet, glaze, oval, lathe }, x, d, color, { way = [-1, 0], sole = 0x241d1c, inside = 0x2a2422, insole = color, gap = 0.076, tall = 0, holes, splay = 0.06, y: base = 0 } = {}) {
  const { sin, cos, abs, sign, PI } = Math, L = 0.136
  for (const side of [-1, 1]) {
    const a = Math.atan2(way[1], way[0]) + side * splay, c = cos(a), s = sin(a)
    const X = x - way[1] * side * gap, D = d + way[0] * side * gap
    const at = (u, v, y) => [X + c * u - s * v, base + y, D + s * u + c * v]
    const wide = u => (u > 0 ? 0.052 : 0.045) * (1 - min(1, abs(u) / L) ** 2.7) ** 0.45
    const ring = (y, k) => Array.from({ length: 29 }, (_, i) => {
      const q = -L * k * cos((i * PI) / 14), u = i <= 14 ? q : -L * k * cos(((28 - i) * PI) / 14)
      return at(u, sign(14 - i) * wide(u / k) * k, y)
    })
    sheet(glaze, [ring(0.022, 1), ring(0.014, 1.05), ring(0, 1.02)], { color: sole, closed: true })
    sheet(glaze, [ring(0.024, 0.02), ring(0.024, 0.98)], { color: insole, closed: true })
    // The upper springs from the sole and closes over the toes.
    const upper = (grow, tone) => sheet(glaze, Array.from({ length: 13 }, (_, i) => Array.from({ length: 9 }, (_, j) => {
      const v = i / 6 - 1, from = tall ? -0.13 : 0.012 - 0.052 * abs(v) ** 3, u = from + (L - 0.001 - from) * (j / 8)
      const high = (tall ? 0.085 : 0.056) * (1 - 0.5 * max(0, u / L) ** 1.7) * (1 - max(0, u / L) ** 9 * 0.7)
      return at(u, v * wide(u) * 1.05 * grow, 0.014 + high * grow * (1 - abs(v) ** 2.6) ** 0.55)
    })), { color: tone })
    upper(1, color)
    if (!tall) upper(0.93, inside)
    else {
      const [u, , w] = at(-0.075, 0, 0)
      lathe(u, base + 0.03, w, [[0.02, tall - 0.004], [0.048, tall], [0.05, tall * 0.7], [0.047, tall * 0.35], [0.052, 0]], color, { segments: 14 })
    }
    if (holes) for (let i = 0; i < 9; i++) {
      const u = 0.035 + 0.026 * Math.floor(i / 3), v = (i % 3) - 1
      oval(...at(u, v * 0.021, 0.0655 - 0.008 * abs(v) - 0.007 * Math.floor(i / 3)), 0.005, 0.003, 0.005, 0x6f675f)
    }
  }
}
function framed({ box, face }, key, x, y, d, h, nx, nd, frame = oak) {
  const [, , a, b] = cells[key], w = (h * a) / b
  box(x, y, d, nx ? 0.028 : w + 0.046, h + 0.046, nx ? w + 0.046 : 0.028, frame)
  face(key, x + nx * 0.016, y, d + nd * 0.016, w, h, nx, nd)
}

// A winter coat on its loop, hood on top and sleeves hanging. `puff` is the
// height of the quilted rolls of a down jacket.
// `hood` is the colour of a hood hanging inside out, `fur` that of its trim.
function coat({ sheet, glaze, oval, rod }, x, d, { hem, color, lining, puff, hood = color, fur }) {
  const { sin, cos, PI, abs, min } = Math
  const roll = y => (puff ? abs(sin((y * PI) / puff)) ** 0.5 : 0.6)
  // A tapering body or sleeve, listed as [height, middle, half width, half depth].
  const shell = (levels, z, folds, tone = color) => sheet(glaze, levels.map(([y, u, w, deep], i) => Array.from({ length: 25 }, (_, j) => {
    const a = (j / 24) * 2 * PI, fold = (0.93 + 0.1 * roll(y)) * (1 + folds * sin(a * 5 + y * 3))
    return [u + w * fold * sin(a), y, z - deep * fold * cos(a)]
  })), { color: tone, closed: true, shade: (i, j) => (0.72 + 0.4 * roll(levels[i][0])) * (1 + 1.6 * folds * sin((j / 24) * 10 * PI + levels[i][0] * 3)) })
  const n = 44, top = 1.765
  const body = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, y = top + (hem - top) * t, open = min(1, 0.36 + 3.2 * t) ** 0.7
    return [y, x, open * (0.122 + 0.02 * t), 0.055 + 0.03 * open + 0.012 * t]
  })
  shell([...body, [hem + 0.012, x, 0.12, 0.07], [hem + 0.02, x, 0.01, 0.01]], d, 0.03)
  for (const s of [-1, 1]) {
    const arm = Array.from({ length: 27 }, (_, i) => {
      const t = i / 26, r = min(1, 0.45 + 5 * t) * (0.05 - 0.01 * t)
      return [1.69 - 0.64 * t, x + s * (0.094 + 0.035 * min(1, t * 3)), r, r * 1.12]
    })
    shell([...arm, [1.055, x + s * 0.129, 0.028, 0.032]], d + 0.022, 0.04)
  }
  const front = i => d + body[i][3] * (puff ? 1.07 : 0.98)
  for (let i = 5; i < n - 2; i += 4) rod(x, body[i][0], front(i), 0, body[min(n, i + 4)][0] - body[i][0], front(min(n, i + 4)) - front(i), 0.0045, nickel)
  // The empty hood is gathered at the loop and sags over the collar, with a
  // little of its lining showing underneath.
  shell([[1.893, x, 0.012, 0.012], [1.875, x, 0.03, 0.026], [1.84, x, 0.058, 0.044], [1.8, x, 0.085, 0.06], [1.755, x, 0.1, 0.074], [1.722, x, 0.098, 0.08], [1.704, x, 0.084, 0.074], [1.71, x, 0.02, 0.02]], d + 0.006, 0.05, hood)
  // Fur along the edge of the hood: soft tufts with short hairs on them.
  if (fur) {
    const rim = t => [x + 0.094 * sin(t * 2.3), 1.785 - 0.07 * cos(t * 2.3), d + 0.066 + 0.02 * cos(t * 2.3)]
    for (let i = 0; i < 34; i++) {
      const [u, y, w] = rim((i / 33) * 2 - 1)
      oval(u, y + 0.004 * sin(i * 2.3), w, 0.018 + 0.003 * sin(i * 1.7), 0.019, 0.02, fur[i % fur.length])
    }
    for (let i = 0; i < 420; i++) {
      const t = (i / 419) * 2 - 1, [u, y, w] = rim(t), a = i * 2.4, out = 0.026 + 0.009 * sin(i * 2.7), near = 0.5
      const [p, q, v] = [cos(a) * 0.8 + 0.5 * sin(t * 2.3), sin(a) * 0.8 - 0.4, 0.7]
      rod(u + near * out * p, y + near * out * q, w + near * out * v, out * p * 0.75, out * q * 0.75, out * v * 0.5, 0.0013, fur[(i * 7) % fur.length])
    }
  }
  oval(x, 1.7, d + 0.03, 0.066, 0.02, 0.05, lining)
}

export function entrance(kit) {
  const { box, rod, cylinder, oval, face, mat, lathe, pad } = kit
  mat('runner', 3.095, 0.014, 0.166, 5.81, 1.075, 0xd8d2cc)
  box(0.51, 0.019, 0.025, 0.72, 0.011, 1.01, 0x3a322b)
  mat('fleece', 0.51, 0.026, 0.025, 0.716, 1.006, 0x7b6c5e, 0.2)
  shoes(kit, 0.5, 0.3, 0x40537a, { inside: 0x1f2740, insole: 0x55688f, gap: 0.083, y: 0.027 })
  // Pine casing and threshold around the steel door.
  for (const s of [-1, 1]) box(0.163, 1.09, s * 0.586, 0.026, 2.18, 0.042, 0xb87a4b)
  box(0.163, 2.186, 0, 0.026, 0.044, 1.214, 0xb87a4b)
  box(0.172, 0.022, 0, 0.05, 0.034, 1.13, 0xc08c58)
  // Stool on four turned legs, covered in smooth grey-blue leatherette.
  box(0.436, 0.43, 1.109, 0.4, 0.05, 0.346, walnut)
  pad('lino', 0.436, 0.462, 1.109, 0.42, 0.366, 0.05, { skirt: 0.045, tint: 0x8ba0b0 })
  for (const s of [-1, 1]) {
    rod(0.226, 0.42, 1.109 + s * 0.189, 0.42, 0, 0, 0.005, 0x71858f)
    rod(0.436 + s * 0.216, 0.42, 0.922, 0, 0, 0.374, 0.005, 0x71858f)
  }
  for (const x of [0.275, 0.597])
    for (const d of [0.973, 1.245])
      lathe(x, 0.01, d, [[0.024, 0.41], [0.03, 0.38], [0.018, 0.35], [0.032, 0.31], [0.017, 0.27], [0.026, 0.18], [0.016, 0.09], [0.029, 0.06], [0.017, 0]], dark, { segments: 10 })
  shoes(kit, 0.44, 1.108, pearl, { sole: 0xd8d5cd, inside: 0xb9b5ac, holes: true, splay: 0.12 })
  oval(0.422, 0.546, 1.089, 0.04, 0.04, 0.04, 0xf2641d)
  // Surface cable, switch, chime, key clock and pegs.
  box(0.166, 1.306, 0.83, 0.026, 2.58, 0.032, pearl)
  box(0.181, 1.44, 0.675, 0.037, 0.092, 0.092, pearl)
  box(0.201, 1.44, 0.675, 0.015, 0.073, 0.068, milk)
  box(0.179, 2.283, 0.657, 0.048, 0.184, 0.102, 0xcf8d55)
  for (let i = 0; i < 8; i++) box(0.2035, 2.302 + i * 0.0095, 0.657, 0.002, 0.004, 0.086, 0x7a4424)
  cylinder(0.213, 2.242, 0.657, 0.046, 0.035, 0x6d9c72, 0, half)
  cylinder(0.2315, 2.242, 0.657, 0.034, 0.003, 0x86b389, 0, half)
  cylinder(0.234, 2.242, 0.657, 0.007, 0.005, 0x3c5a44, 0, half)
  // The cable passes through a small junction box under the ceiling.
  box(0.176, 2.12, 0.83, 0.036, 0.05, 0.075, 0xd2d2cd)
  box(0.176, 2.429, 0.657, 0.032, 0.07, 0.105, pearl)
  oval(0.211, 2.435, 0.66, 0.062, 0.062, 0.062, 0xfffdda)
  // The key clock is a carved board with a crest, a dial and little reliefs.
  for (const [grow, z, c] of [[0.008, -0.536, 0x6d3f22], [0, -0.53, honey]]) {
    box(0.79, 1.735, z, 0.148 + 2 * grow, 0.27 + 2 * grow, 0.026, c)
    oval(0.79, 1.872, z, 0.052 + grow, 0.05 + grow, 0.014, c)
    for (const s of [-1, 1]) {
      oval(0.79 + s * 0.052, 1.862, z, 0.03 + grow, 0.026 + grow, 0.014, c)
      oval(0.79 + s * 0.046, 1.602, z, 0.032 + grow, 0.022 + grow, 0.014, c)
    }
  }
  cylinder(0.79, 1.815, -0.516, 0.058, 0.006, 0x6d3f22, half)
  face('dial', 0.79, 1.815, -0.5125, 0.104, 0.104, 0, 1)
  for (const [x, y, w, h, c] of [[0.752, 1.725, 0.015, 0.012, 0x8a4a2a], [0.79, 1.72, 0.02, 0.016, 0xe2b06c], [0.829, 1.724, 0.014, 0.017, 0x7d5a35], [0.76, 1.672, 0.018, 0.013, 0xdba765], [0.795, 1.67, 0.012, 0.019, 0x8a4a2a], [0.828, 1.671, 0.017, 0.013, 0xe2b06c]])
    oval(x, y, -0.515, w, h, 0.007, c)
  for (const x of [0.755, 0.79, 0.825]) {
    rod(x, 1.62, -0.51, 0, 0, 0.03, 0.005, bronze)
    box(x, 1.565, -0.487, 0.02, 0.085, 0.008, nickel, 0, 0, x - 0.79)
  }
  // Open hall tree. Coats and shelves run along the wall opposite the lounge.
  box(1.553, 2.256, -0.529, 0.929, 0.454, 0.056, dark)
  for (const y of [0.075, 0.289, 0.48, 2.04, 2.443]) box(1.553, y, -0.423, 0.94, 0.036, 0.294, 0x6a402a)
  for (const x of [1.103, 1.692, 2.006]) box(x, 1.243, -0.422, 0.038, 2.411, 0.286, walnut)
  for (const x of [1.26, 1.535]) {
    box(x, 1.25, -0.526, 0.109, 1.518, 0.055, 0x6a402a)
    rod(x, 1.9, -0.49, 0, 0.025, 0.13, 0.009, bronze)
  }
  coat(kit, 1.302, -0.39, { hem: 0.78, color: 0x1f2738, lining: 0x8f7c66, hood: 0xd3bda3 })
  coat(kit, 1.51, -0.35, { hem: 0.62, color: 0x5d563c, lining: 0xa5916c, puff: 0.085, fur: [0xb29a77, 0xa48b68, 0xc0aa88, 0x957c5b] })
  shoes(kit, 0.93, -0.4, 0x1b1a1d, { way: [0, 1], tall: 0.19, gap: 0.066, y: 0.014 })
  for (const [y, x, c, open] of [[0.308, 1.226, pearl, true], [0.094, 1.45, 0x2b2c33], [0.308, 1.522, 0x50546b, true], [0.094, 1.22, 0x394a3e]])
    shoes(kit, x, -0.415, c, { way: [0, 1], gap: 0.06, splay: 0.02, holes: open && c === pearl, y })
  const basket = (x, y, c) => {
    box(x, y, -0.411, 0.247, 0.141, 0.21, c)
    box(x, y + 0.077, -0.411, 0.268, 0.02, 0.229, c)
    for (let i = 0; i < 12; i++) box(x - 0.11 + i * 0.02, y, -0.304, 0.01, 0.089, 0.005, 0x23314a)
    box(x, y + 0.101, -0.41, 0.17, 0.036, 0.145, pearl, 0.1, 0, 0.074)
  }
  basket(1.341, 2.134, 0x358eca)
  basket(1.849, 0.904, 0x634471)
  box(1.849, 0.408, -0.41, 0.27, 0.756, 0.281, walnut)
  for (const [y, h] of [
    [0.304, 0.48],
    [0.679, 0.22],
  ]) {
    face('walnut', 1.849, y, -0.265, 0.264, h, 0, 1, 0xffeedd)
    box(1.849, y + 0.038, -0.245, 0.134, 0.016, 0.02, bronze)
  }
  box(1.849, 1.531, -0.529, 0.27, 0.949, 0.025, 0x94a09d)
  for (const y of [1.046, 0.801]) box(1.849, y, -0.424, 0.291, 0.031, 0.306, 0x6a402a)
  for (let i = 0; i < 4; i++) lathe(1.75 + i * 0.062, 1.062, -0.439, [[0.009, 0.13], [0.01, 0.1], [0.022, 0.08], [0.022, 0]], i % 2 ? 0x593326 : milk, { segments: 10 })

  // End cupboard behind the same paper, built-in side locker and a folded
  // clothes airer.
  box(6.158, 1.27, 0.187, 0.308, 2.534, 1.466, kit.papers.hall)
  box(5.988, 1.063, 0.18, 0.048, 2.083, 0.717, pearl)
  for (const d of [-0.209, 0.569]) box(5.978, 1.069, d, 0.068, 2.125, 0.05, milk)
  box(5.979, 2.116, 0.18, 0.067, 0.069, 0.829, milk)
  box(5.95, 1.016, -0.113, 0.023, 0.118, 0.04, nickel)
  box(5.912, 1.017, -0.057, 0.042, 0.022, 0.158, 0x615749)
  for (const [y, h] of [
    [1.053, 2.045],
    [2.337, 0.473],
  ]) {
    box(3.653, y, -0.552, 0.857, h, 0.048, pearl)
    box(3.391, y - 0.049, -0.512, 0.036, 0.034, 0.039, nickel)
  }
  for (const x of [3.231, 4.075]) box(x, 1.313, -0.512, 0.036, 2.59, 0.051, milk)
  // Two small pictures on the way to the bedroom.
  framed(kit, 'thistle', 3.36, 1.62, 0.932, 0.25, 0, -1, honey)
  framed(kit, 'berries', 3.59, 1.67, 0.932, 0.19, 0, -1, oak)
  // The airer is folded flat: navy legs, a steel frame and a shorter wing.
  for (const [x, d, high, back, c] of [[5.3, 0.735, 1.42, 0.165, 0x252b4d], [5.345, 0.725, 1.2, 0.13, nickel], [5.39, 0.72, 0.98, 0.09, 0x252b4d]]) {
    const wide = 0.4, slip = 0.05
    for (const q of [0, wide]) rod(x + q, 0.02, d, slip * (q ? -0.4 : 1), high, back, c === nickel ? 0.009 : 0.0135, c)
    for (let i = 0; i <= 8; i++) {
      const t = 0.06 + (0.93 * i) / 8, from = x + slip * t, to = x + wide - 0.4 * slip * t
      rod(from, 0.02 + high * t, d + back * t, to - from, 0, 0, i === 8 ? 0.0125 : 0.0042, i === 8 ? c : nickel)
    }
  }
}

// Bentwood chair with a curved top rail. `faces` is where a sitter looks.
export function chair({ box, rod, pad, cushion }, name, faces, { seat = 'patches', loose, padded, wood = 0x87532f } = {}) {
  const [l, a, r, b] = furniture[name], x = (l + r) / 2, d = (a + b) / 2
  const [fx, fd] = { x: [1, 0], '-x': [-1, 0], d: [0, 1], '-d': [0, -1] }[faces]
  const at = (f, s) => [x + f * fx - s * fd, d + f * fd + s * fx]
  const span = (f, s, y, F, S, Y, w, tone = wood) => {
    const [u, v] = at(f, s), [U, V] = at(F, S)
    rod(u, y, v, U - u, Y - y, V - v, w, tone)
  }
  for (const s of [-1, 1]) {
    span(0.185, 0.18 * s, 0, 0.165, 0.165 * s, 0.42, 0.017)
    span(-0.2, 0.18 * s, 0, -0.17, 0.165 * s, 0.44, 0.017)
    span(-0.17, 0.165 * s, 0.42, -0.205, 0.175 * s, 0.86, 0.016)
  }
  box(x, 0.42, d, 0.39, 0.045, 0.38, wood)
  pad(seat, x, 0.442, d, 0.41, 0.4, 0.034, { skirt: 0.02, turn: !!fx })
  if (loose) pad(loose, x + 0.01 * fx, 0.478, d + 0.01 * fd, 0.4, 0.4, 0.05, { skirt: 0.012, turn: !!fx, wrinkle: 0.003 })
  if (padded) {
    const [u, v] = at(-0.18, 0)
    cushion(padded, u, 0.78, v, 0.4, 0.34, 0.07, fx, fd, { lean: 0.1 })
    return
  }
  const bow = s => -0.205 - 0.028 * (1 - (s / 0.2) ** 2)
  for (let i = -2; i <= 2; i++) span(-0.172, i * 0.055, 0.44, bow(i * 0.075), i * 0.075, 0.87, 0.0085)
  for (let i = 0; i < 8; i++) {
    const s = -0.2 + i * 0.05, t = s + 0.05
    for (const y of [0.855, 0.875, 0.895, 0.915]) span(bow(s), s, y, bow(t), t, y, 0.013)
    // The bent layers show as pale lines along the top edge.
    for (const q of [-0.006, 0.004]) span(bow(s) + q, s, 0.9265, bow(t) + q, t, 0.9265, 0.0026, 0xc08a58)
  }
}

// Rows of books along x or d, all facing the same way. Short runs share a
// binding and a size, as the volumes of a set do.
const spines = [0xc4baa0, 0x33425f, 0xb9ad8f, 0x5f7f8c, 0x6f2b2c, 0xd5cfbd, 0x2f554c, 0xb7a47d, 0x4b3a33, 0x9fb0b4, 0x8a4a34,
  0xd8d2c2, 0x25303f, 0x7d8f6c, 0x8c3f3a, 0xaaa185, 0x54616b, 0x8fa39a, 0x46586b, 0x6d7f86]
const pale = new Set([0xc4baa0, 0xb9ad8f, 0xd5cfbd, 0xd8d2c2, 0xaaa185, 0xb7a47d])
export function books({ box, face }, x, y, d, length, high, nx, nd, seed = 0, deep = 0.17) {
  let u = 0
  for (let i = seed; u < length - 0.012; i++) {
    const set = Math.floor(i * 0.42), odd = i % 7 === 3
    const k = odd ? i * 5 : set * 7
    const w = Math.min(length - u, 0.014 + 0.016 * Math.sin(k * 2.71 + 1) ** 2), h = high * (0.7 + 0.28 * Math.sin(k * 1.37) ** 2)
    const back = 0.012 * Math.sin(i * 4.1) ** 2, c = spines[k % spines.length], light = pale.has(c)
    const a = x + (nx ? 0 : u + w / 2) - nx * (back + deep / 2), z = d + (nx ? u + w / 2 : 0) - nd * (back + deep / 2)
    box(a, y + h / 2, z, nx ? deep : w - 0.001, h, nx ? w - 0.001 : deep, c)
    // Some pale spines carry small lettering, the rest plain gilt bands.
    const u1 = a + nx * (deep / 2), z1 = z + nd * (deep / 2)
    if (light && i % 2) face('volume' + (set % 6), u1 + nx * 0.002, y + h / 2, z1 + nd * 0.002, w - 0.002, h, nx, nd, c)
    else for (const t of [[0.84, 0.8, 0.18], [0.72, 0.62], [0.88], [0.8, 0.3]][k % 4])
      box(u1, y + h * t, z1, nx ? 0.003 : w - 0.004, t === 0.72 ? h * 0.03 : 0.003, nx ? w - 0.004 : 0.003, light ? [0x8a5a3c, 0x54616b, 0x7d3a34][k % 3] : 0xc9ab74)
    u += w
  }
}

// Square legs, tapered on the two sides that face the middle of the table.
function legs({ print }, x, d, high, cx, cd) {
  const [map, uv] = print('teak'), sx = Math.sign(cx - x), sd = Math.sign(cd - d)
  const ring = (y, w) => [[0, 0], [w, 0], [w, w], [0, w], [0, 0]].map(([u, v]) => [x + sx * (u - 0.025), y, d + sd * (v - 0.025)])
  return [map, [ring(high, 0.052), ring(high * 0.75, 0.052), ring(0, 0.032)], { uv, color: 0xc9ab95, size: 0.9 }]
}

export function pictureLamp({ lathe, rod, cylinder, oval }, x, y, d, color, reach) {
  lathe(x, y, d, [[0.012, 0.03], [0.07, 0.026], [0.088, 0.008], [0.088, 0]], color)
  rod(x, y + 0.02, d, 0.02 * reach, 0.25, 0, 0.008, nickel)
  rod(x + 0.02 * reach, y + 0.27, d, -0.1 * reach, 0.05, 0, 0.008, nickel)
  // The shade hangs open towards the work below it.
  lathe(x - 0.085 * reach, y + 0.22, d, [[0.006, 0.182], [0.03, 0.174], [0.056, 0.136], [0.073, 0.076], [0.08, 0.02]], color, { segments: 26 })
  lathe(x - 0.085 * reach, y + 0.22, d, [[0.081, 0.026], [0.085, 0.012], [0.086, -0.004], [0.074, -0.006]], 0xc6cbcd, { segments: 26 })
  oval(x - 0.085 * reach, y + 0.232, d, 0.05, 0.03, 0.05, 0xfff6c8)
  cylinder(x, y + 0.034, d, 0.01, 0.012, ink)
}

function homework(kit) {
  const { box, top, rod, face, block } = kit
  const x = 2.806,
    d = 3.868
  // A veneered table whose top opens out: two boards, one on the other.
  block('teak', x, 0.753, d, 0.66, 0.025, 1.236, { size: 1.3 })
  block('teak', x, 0.725, d, 0.652, 0.023, 1.228, { size: 1.3, tint: 0xd8c3b2, shift: 1 })
  block('teak', x, 0.665, d, 0.56, 0.095, 1.146, { tint: 0xc9ab95, shift: 2 })
  for (const u of [2.536, 3.076]) for (const z of [3.31, 4.426]) kit.sheet(...legs(kit, u, z, 0.71, x, d))
  chair(kit, 'spindle', 'x', { seat: 'patches', loose: 'quilting' })
  chair(kit, 'sideChair', '-d', { seat: 'patches', loose: 'gingham' })
  pictureLamp(kit, 3.02, 0.767, 4.33, 0x2fa9c4, 1)
  // Loose sheets slide out of the pile. A picture booklet lies beside it.
  for (let i = 0; i < 16; i++) box(2.735 + 0.05 * Math.sin(i * 2.4), 0.768 + i * 0.0006, 4.0 + 0.05 * Math.cos(i * 1.7), 0.297, 0.0012, 0.21, i % 5 === 2 ? 0xe9eef2 : milk, 0.42 * Math.sin(i * 1.3))
  box(2.6, 0.7705, 4.235, 0.2, 0.007, 0.145, 0xb9b4a6, 0.12)
  for (let i = 0; i < 14; i++) box(2.6 + 0.075 * Math.sin(i * 2.4), 0.7746, 4.235 + 0.052 * Math.cos(i * 1.9), 0.03 + 0.02 * Math.sin(i) ** 2, 0.001, 0.012, i % 2 ? 0x7f7a70 : 0xdedacd, i)
  for (let i = 0; i < 12; i++)
    box(
      2.75 + 0.022 * Math.sin(i),
      0.769 + i * 0.005,
      3.99 + 0.023 * Math.cos(i),
      0.315,
      0.004,
      0.22,
      i % 5 === 3 ? 0x5aa6d6 : i % 3 ? milk : pearl,
      0.16 * Math.sin(2 * i),
    )
  for (let i = 0; i < 10; i++) box(2.65 + 0.018 * i, 0.829, 3.99, 0.002, 0.002, 0.145, 0xb9bdc6)
  rod(2.674, 0.775, 3.821, 0.147, 0, 0.023, 0.006, 0x24835e)
  for (const [z, name, y] of [
    [3.684, 'geometry', 0.767],
    [3.438, 'algebra', 0.798],
  ]) {
    if (y > 0.78) box(2.764, 0.781, z, 0.293, 0.029, 0.204, 0x66437b)
    box(2.764, y + 0.011, z, 0.285, 0.021, 0.19, pearl)
    top(name, 2.764, y + 0.024, z, 0.291, 0.198)
  }
  box(3.022, 0.809, 3.775, 0.162, 0.083, 0.209, 0x4aa339)
  for (let i = 0; i < 9; i++) box(2.938, 0.806, 3.689 + i * 0.021, 0.008, 0.054, 0.012, 0x225622)
  for (let i = 0; i < 5; i++) box(3.024, 0.853, 3.7 + i * 0.035, 0.122, 0.019, 0.017, [0x2c5bb0, milk, 0x2f7fc1, 0xd9b04a, ink][i], 0, 0, i * 0.09)
  // Triple socket for the lamp, and the brown clock above the desk.
  box(3.156, 1.021, 4.52, 0.03, 0.074, 0.233, milk)
  for (const s of [-1, 0, 1]) box(3.139, 1.021, 4.52 + s * 0.072, 0.006, 0.05, 0.05, pearl)
  rod(3.128, 1.021, 4.52, -0.05, -0.236, -0.13, 0.005, ink)
  kit.cylinder(3.152, 2.0, 3.36, 0.158, 0.035, 0x6d3a22, 0, half)
  face('dial', 3.132, 2.0, 3.36, 0.264, 0.264, -1, 0)
}

// The fainter half of the reflections, for varnished wood.
const shine = ({ print }) => { const [, [u, v, w, h]] = print('gloss'); return [u, v + h / 2, w, h / 2] }

// Two storeys of glassware behind a sliding pane.
function crystal({ lathe }, x, y, d, n, across, seed) {
  for (let i = 0; i < n; i++) {
    const k = i + seed, tall = 0.1 + 0.055 * Math.sin(k * 2.3) ** 2, r = 0.026 + 0.012 * Math.cos(k * 1.7) ** 2
    const px = x + (across ? i * 0.078 : 0.022 * (i % 2)), pd = d + (across ? 0.022 * (i % 2) : i * 0.078)
    lathe(px, y, pd, k % 3
      ? [[r, tall + 0.05], [r * 1.12, tall + 0.02], [r * 0.7, tall - 0.028], [0.005, tall - 0.04], [0.005, 0.01], [r * 0.95, 0.003], [r * 0.95, 0]]
      : [[r * 0.8, tall], [r * 1.2, tall * 0.6], [r * 0.7, 0.004]], 0xdcebee, { glass: true, segments: 12 })
  }
}

// The unit by the doorway: books towards the tree, glass towards the door.
function bookUnit(kit) {
  const { box, oval, cylinder, face, label, block, lathe, glass, rod, top } = kit
  const [l, a, r, b] = furniture.cabinet, split = 2.6
  const mid = (a + b) / 2, deep = b - a
  box((l + r) / 2, 1.18, a + 0.012, r - l, 2.3, 0.022, dark)
  for (const [i, x] of [l + 0.012, split, r - 0.012].entries()) block('walnut', x, 1.16, mid, 0.024, 2.32, deep, { shift: i })
  const bay = (from, to, heights) => {
    for (const y of heights) block('walnut', (from + to) / 2, y, mid - 0.01, to - from, 0.022, deep - 0.03, { shift: y })
  }
  bay(l, split, [0.56, 1.42, 1.86, 2.31])
  bay(split, r, [0.56, 0.9, 1.2, 1.52, 1.86, 2.31])
  for (const [from, to] of [[l, split], [split, r]]) {
    const w = (to - from) / 2 - 0.004
    for (const s of [-1, 1]) {
      const x = (from + to) / 2 + s * (w / 2 + 0.001)
      for (const [y, h] of [[2.085, 0.42], [0.29, 0.5]]) {
        block('walnut', x, y, b - 0.012, w, h, 0.02, { shift: x + y, tint: 0xfff1e6, upright: true })
        oval(x - s * (w / 2 - 0.03), y - (y > 1 ? 0.15 : -0.17), b + 0.008, 0.01, 0.01, 0.012, bronze)
        label(kit.sheer, x, y, b - 0.0012, w, h, 0, 1, shine(kit), 0xb7a79a)
      }
    }
  }
  const front = b - 0.05
  for (const [i, y] of [0.911, 1.211, 1.531].entries()) books(kit, split + 0.03, y, front, i === 1 ? 0.36 : 0.49, [0.25, 0.24, 0.27][i], 0, 1, i * 29 + 5)
  // Family frames, a carved box and small keepsakes in front of the books.
  const print = (x, y, w, h, c, angle = 0) => {
    box(x, y + h / 2, front + 0.022, w, h, 0.012, oak, angle, -0.12)
    box(x, y + h / 2, front + 0.0295, w - 0.024, h - 0.024, 0.004, c, angle, -0.12)
  }
  print(2.7, 1.531, 0.075, 0.13, 0xb7b0a4)
  print(2.86, 1.531, 0.11, 0.15, 0x6d675f)
  lathe(2.99, 1.531, front + 0.03, [[0.022, 0.06], [0.036, 0.04], [0.036, 0.014], [0.024, 0]], 0x9fc3cf, { segments: 14 })
  box(3.045, 1.24, front - 0.03, 0.12, 0.06, 0.11, 0x9a6236)
  box(3.045, 1.273, front - 0.03, 0.126, 0.012, 0.116, 0xb9804a)
  for (let i = 0; i < 4; i++) box(3.045, 1.293 + i * 0.024, front - 0.05, 0.13, 0.022, 0.15, bindings[(i * 3 + 2) % 10], 0.05 * i)
  cylinder(2.68, 1.252, front + 0.028, 0.02, 0.078, milk)
  cylinder(2.68, 1.298, front + 0.028, 0.021, 0.014, 0xf3f3ee)
  box(2.84, 0.945, front + 0.024, 0.13, 0.065, 0.06, 0xe5cfa8)
  top('lace', 2.86, 0.573, mid + 0.02, 0.42, 0.24, 0xffe2cf)
  lathe(2.72, 0.572, mid, [[0.008, 0.13], [0.011, 0.1], [0.03, 0.07], [0.036, 0.015], [0.045, 0]], 0xc9ccd0, { segments: 14 })
  for (const x of [2.84, 2.96, 3.05]) lathe(x, 0.575, mid + 0.03, [[0.042, 0], [0.042, 0.004], [0.006, 0.016], [0.005, 0.09], [0.03, 0.115], [0.041, 0.16], [0.033, 0.2]].reverse(), 0xdcebee, { glass: true, segments: 14 })

  // A toy lamb and a chocolate bear live on the shelf by the door.
  for (const x of [2.255, 2.355]) for (const z of [mid + 0.02, mid + 0.09]) lathe(x, 1.432, z, [[0.02, 0.09], [0.021, 0.03], [0.026, 0.028], [0.025, 0]], z > mid + 0.05 ? 0xf6f2e8 : 0xe9e2d2, { segments: 10 })
  for (let i = 0; i < 16; i++) oval(2.305 + 0.062 * Math.cos(i * 2.4), 1.56 + 0.05 * Math.sin(i * 1.9), mid + 0.05 + 0.045 * Math.sin(i * 2.4), 0.038, 0.036, 0.036, 0xf8f4ea)
  oval(2.305, 1.625, mid + 0.115, 0.05, 0.056, 0.05, 0xf8f4ea)
  oval(2.305, 1.607, mid + 0.152, 0.036, 0.038, 0.028, 0xb9956c)
  for (const s of [-1, 1]) {
    oval(2.305 + 0.017 * s, 1.632, mid + 0.166, 0.006, 0.008, 0.005, ink)
    oval(2.305 + 0.062 * s, 1.638, mid + 0.1, 0.031, 0.014, 0.017, 0xb9956c, 0, -s * 0.4)
  }
  for (const [y, r] of [[1.468, 0.034], [1.524, 0.026]]) oval(2.47, y, mid + 0.09, r, r * 1.1, r, 0x7c4524)
  for (const s of [-1, 1]) oval(2.47 + s * 0.02, 1.55, mid + 0.09, 0.01, 0.01, 0.008, 0x7c4524)
  for (let i = 0; i < 6; i++) box(2.17, 1.444 + i * 0.024, mid, 0.11, 0.022, 0.18, bindings[(i * 3) % 10], 0.03 * i)

  // Crystal on glass shelves, a nutcracker and the green clock.
  box((l + split) / 2, 0.99, a + 0.026, split - l - 0.03, 0.82, 0.006, 0x8f8a80)
  label(glass, (l + split) / 2, 1.0, mid - 0.02, split - l - 0.03, 0.006, 0, 1)
  box((l + split) / 2, 0.995, mid - 0.01, split - l - 0.03, 0.008, deep - 0.08, 0xa9c0bd)
  crystal(kit, l + 0.07, 0.572, mid + 0.02, 5, true, 0)
  crystal(kit, l + 0.06, 1, mid - 0.06, 6, true, 3)
  crystal(kit, l + 0.08, 1, mid + 0.05, 5, true, 8)
  cylinder(2.41, 0.635, mid + 0.11, 0.02, 0.066, 0xe9e5dc)
  cylinder(2.41, 0.705, mid + 0.11, 0.025, 0.075, 0xb02c2a)
  oval(2.41, 0.763, mid + 0.11, 0.021, 0.024, 0.021, 0xf0c7a4)
  cylinder(2.41, 0.797, mid + 0.11, 0.023, 0.034, 0xb02c2a)
  oval(2.41, 0.745, mid + 0.129, 0.013, 0.018, 0.008, milk)
  for (const s of [0, 1]) label(glass, l + 0.14 + s * 0.24, 0.99, b - 0.02 + s * 0.012, 0.26, 0.83, 0, 1)
  box(2.2, 0.611, b - 0.055, 0.19, 0.076, 0.055, ink)
  face('digits', 2.2, 0.611, b - 0.0255, 0.168, 0.062, 0, 1)
  // Light switch by the door, and the clock's black adapter in its socket.
  const u = l - 0.047, v = 1.512
  box(u, 1.47, v + 0.006, 0.07, 0.07, 0.012, milk)
  box(u, 1.47, v + 0.014, 0.042, 0.05, 0.008, pearl)
  box(u, 0.96, v + 0.006, 0.072, 0.072, 0.012, milk)
  box(u, 0.955, v + 0.03, 0.045, 0.062, 0.04, ink)
  kit.tube([[u, 0.925, v + 0.03], [u - 0.006, 0.8, v + 0.018], [u + 0.012, 0.66, v + 0.014], [u + 0.03, 0.6, v + 0.05], [l + 0.01, 0.6, b - 0.05]], 0.0035, ink, { segments: 6 })
}

// The long unit between the armchair and the corner sofa.
function wallUnit(kit) {
  const { box, block, oval, lathe, label, glass, rod } = kit
  const [l, a, r, b] = furniture.wallUnit, split = (a + b) / 2, mid = (l + r) / 2
  box(l + 0.012, 1.18, split, 0.022, 2.3, b - a, dark)
  for (const [i, d] of [a + 0.012, split, b - 0.012].entries()) block('walnut', mid, 1.16, d, r - l, 2.32, 0.024, { shift: i })
  for (const [i, y] of [0.5, 0.96, 1.42, 1.86, 2.31].entries())
    for (const s of [0, 1]) if (!(s === 0 && y === 0.96)) block('walnut', mid - 0.01, y, a + (b - a) * (0.25 + 0.5 * s), r - l - 0.02, 0.024, (b - a) / 2 - 0.02, { shift: i + s })
  for (let i = 0; i < 4; i++) {
    const w = (b - a) / 4, d = a + w * (i + 0.5), s = i % 2 ? -1 : 1
    for (const [y, h] of [[2.085, 0.42], [0.255, 0.46]]) {
      block('walnut', r - 0.01, y, d, 0.022, h, w - 0.006, { shift: i + y, tint: 0xffe9db, upright: true })
      oval(r + 0.01, y - (y > 1 ? 0.16 : -0.15), d + s * (w / 2 - 0.035), 0.013, 0.012, 0.012, bronze)
      label(kit.sheer, r + 0.0018, y, d, w - 0.01, h, 1, 0, shine(kit), 0xb7a79a)
    }
  }
  const front = r - 0.04
  books(kit, front, 1.432, a + 0.03, 0.4, 0.3, 1, 0, 61)
  books(kit, front, 1.432, split + 0.03, 0.79, 0.29, 1, 0, 90)
  books(kit, front, 0.972, split + 0.03, 0.79, 0.3, 1, 0, 140)
  books(kit, front, 0.512, split + 0.03, 0.5, 0.3, 1, 0, 190)
  // Branch coral, a painted vase and a seashell dish.
  for (let i = 0; i < 26; i++) {
    const t = i * 2.4, q = 0.035 + 0.05 * Math.sin(i * 1.3) ** 2
    rod(front - 0.06, 1.44, a + 0.56, q * Math.cos(t), 0.08 + 0.075 * Math.cos(i * 0.9) ** 2, 1.4 * q * Math.sin(t), 0.011, 0xe9dcc3)
  }
  lathe(front - 0.05, 1.432, split - 0.1, [[0.019, 0.16], [0.014, 0.14], [0.03, 0.1], [0.036, 0.06], [0.02, 0]], 0x9a4a26, { segments: 14 })
  oval(front - 0.05, 1.555, split - 0.1, 0.021, 0.024, 0.021, 0xe3b873)
  // Glass display with a green edge.
  box(l + 0.028, 0.96, (a + split) / 2, 0.006, 0.88, split - a - 0.03, 0x9b9285)
  box(mid, 0.955, (a + split) / 2, r - l - 0.09, 0.008, split - a - 0.03, 0xa9c0bd)
  crystal(kit, mid - 0.08, 0.96, a + 0.09, 9, false, 2)
  crystal(kit, mid + 0.05, 0.96, a + 0.12, 8, false, 5)
  crystal(kit, mid, 0.512, a + 0.1, 9, false, 11)
  for (const s of [0, 1]) {
    const w = (split - a) / 2
    label(glass, r - 0.03 + s * 0.012, 0.96, a + w * (s + 0.5), w + 0.02, 0.87, 1, 0)
    box(r - 0.028 + s * 0.012, 0.96, a + w * (s + 0.5) + (s ? -1 : 1) * (w / 2 + 0.008), 0.006, 0.87, 0.006, 0x7fae9f)
  }
}

// Low armchair in dark honeycomb cloth, under a fringed throw.
export function armchair(kit, name, way) {
  const { box, block, bolster, pad, print, sheet, rod } = kit
  const [l, a, r, b] = furniture[name], d = (a + b) / 2, len = b - a, back = way > 0 ? l : r
  // The scales of the cloth are about three centimetres wide.
  const at = f => back + way * f, deep = r - l, size = 0.48
  const between = (f, F) => [(at(f) + at(F)) / 2, Math.abs(F - f)]
  const [seat, w] = between(0.1, deep - 0.02)
  box(seat, 0.12, d, w - 0.05, 0.05, len - 0.06, oak)
  block('hex', seat, 0.27, d, w, 0.27, len - 0.24, { size })
  pad('hex', seat, 0.4, d, w + 0.01, len - 0.25, 0.075, { turn: true, size })
  const [spine, thick] = between(0.03, 0.21)
  block('hex', spine, 0.55, d, thick, 0.75, len - 0.1, { shift: 1, size })
  bolster('hex', [spine, a + 0.05], [spine, b - 0.05], 0.925, thick / 2 + 0.004, { size })
  for (const s of [-1, 1]) {
    const z = d + s * (len / 2 - 0.066), [arm, reach] = between(0.08, deep)
    block('hex', arm, 0.36, z, reach, 0.42, 0.125, { shift: s + 2, size })
    bolster('hex', [at(0.08), z], [at(deep), z], 0.57, 0.066, { flat: 0.8, size })
    for (const f of [0.12, deep - 0.08]) box(at(f), 0.05, z, 0.05, 0.1, 0.05, oak)
  }
  // The throw runs over the back, across the seat and off its front edge.
  const path = [[0.03, 0.8], [0.02, 0.96], [0.06, 1.025], [0.12, 1.042], [0.175, 1.024], [0.214, 0.975], [0.238, 0.85], [0.262, 0.62], [0.3, 0.505], [0.42, 0.489], [0.6, 0.487], [deep - 0.06, 0.482], [deep - 0.008, 0.452], [deep + 0.01, 0.4]]
  const wide = len - 0.262, [cloth, uv] = print('throw'), n = 10
  const span = y => wide + 0.11 * min(1, max(0, (y - 0.63) / 0.07))
  // Even steps along the way, so that the square print keeps its shape.
  const gaps = path.slice(1).map(([f, y], i) => Math.hypot(f - path[i][0], y - path[i][1]))
  const total = gaps.reduce((a, b) => a + b), step = wide / 8
  const along = q => {
    let i = 0
    while (i < gaps.length - 1 && q > gaps[i]) q -= gaps[i++]
    const t = Math.min(1, q / gaps[i])
    return [0, 1].map(k => path[i][k] + (path[i + 1][k] - path[i][k]) * t)
  }
  // Keep the bends of the path too, or the cloth would cut into the chair.
  let run = 0
  const bends = gaps.map(q => (run += q)).filter(q => Math.abs(q / step - Math.round(q / step)) > 0.08)
  const stops = [...Array.from({ length: Math.floor(total / step) + 1 }, (_, i) => i * step), ...bends].sort((p, q) => p - q)
  sheet(cloth, stops.map(along).map(([f, y], i) => Array.from({ length: n + 1 }, (_, j) =>
    [at(f), y + 0.006 * Math.sin(j * 1.7 + i), d + way * span(y) * (0.5 - j / n)])), { uv, size: wide })
  // The fringe goes on up both sides of the back, where the arms leave it free.
  for (let i = 0; i < 24; i++) for (const s of [-1, 1]) {
    const t = i / 23, f = 0.258 - 0.04 * t, y = 0.66 + 0.3 * t
    rod(at(f), y, d + s * span(y) / 2, way * 0.004, -0.048 - 0.01 * Math.sin(i * 2.3), s * (0.02 + 0.006 * Math.sin(i * 1.9)), 0.0024, 0xefe5d0)
  }
  for (let i = 0; i < 44; i++) rod(at(deep + 0.012), 0.402, d - wide / 2 + (i * wide) / 43, way * 0.008 * Math.sin(i * 2.1) ** 2, -0.085 - 0.012 * Math.sin(i * 1.7), 0.008 * Math.sin(i * 3), 0.0026, 0xefe5d0)
}

function cornerSofa(kit) {
  const { box, block, bolster, cushion, pad, oval } = kit
  const [l, a, r, b] = furniture.sofa, [, , end] = furniture.returnSeat
  const depth = r - l, mid = (l + r) / 2, long = b - a, w = end - l
  // Plinth and seats of both arms of the corner.
  const velour = { size: 0.3, tint: 0x957a60 }
  block('plush', mid, 0.225, (a + b) / 2, depth - 0.01, 0.33, long - 0.02, velour)
  block('plush', (r + end) / 2, 0.225, 7.24, end - r, 0.33, 0.8, velour)
  box(mid, 0.035, (a + b) / 2, depth - 0.06, 0.07, long - 0.08, walnut)
  box((r + end) / 2, 0.035, 7.27, end - r, 0.07, 0.7, walnut)
  pad('plush', mid + 0.06, 0.38, a + 1.26, depth - 0.12, 2.2, 0.11, { skirt: 0.05, turn: true, size: 0.3, tint: 0xb99d7d })
  pad('plush', (r + end) / 2, 0.38, 7.18, end - r, 0.68, 0.11, { skirt: 0.05, size: 0.3, tint: 0xb99d7d })
  // Along the wall the back is stitched into upright rolls. Under the window
  // it is buttoned in diamonds. Between them the back cuts across the corner
  // below an open shelf, and a thick pad runs on top of all three.
  const cut = 0.56, u = l + cut, v = b - cut
  kit.quilt('sprigs', [l + 0.17, a + 0.16], [l + 0.17, v], 0.97, 0.44, 0.06, { columns: 12, lean: 0.05 })
  kit.quilt('sprigs', [u, b - 0.165], [end - 0.02, b - 0.165], 0.97, 0.44, 0.055, { columns: 5, rows: 3, lean: 0.05 })
  kit.quilt('sprigs', [l + 0.17, v], [u, b - 0.165], 0.68, 0.44, 0.03, { columns: 5, lean: 0.03 })
  kit.sheet(kit.glaze, [[[l + 0.17, 0.68, v], [u, 0.68, b - 0.165]], [[l + 0.09, 0.68, b - 0.07], [l + 0.09, 0.68, b - 0.07]]], { color: walnut })
  box(l + 0.1, 0.78, (v + b) / 2, 0.012, 0.32, cut, dark)
  box((l + u) / 2, 0.78, b - 0.07, cut, 0.32, 0.012, dark)
  for (let i = 0; i < 4; i++) box(l + 0.29 - 0.008 * i, 0.692 + 0.022 * i, b - 0.27, 0.21, 0.02, 0.15, [0xb5402f, 0xd9d4c4, 0x7a3a30, 0x4f7f62][i], 0.785 + 0.06 * (i % 2))
  for (const [q, h] of [[0.13, 0], [0.13, 0.055], [0.1, 0.1]]) {
    const out = 0.03 + q / 1.4, y = 0.965 + h * 0.6, soft = { flat: 0.82 }
    bolster('sprigs', [l + out, a + 0.06], [l + out, v + 0.01], y, 0.095, soft)
    bolster('sprigs', [l + out + 0.01, v - 0.01], [u + 0.01, b - out - 0.01], y - 0.004, 0.092, { flat: 0.82, shift: 2 })
    bolster('sprigs', [u, b - out], [end - 0.01, b - out], y, 0.095, soft)
  }
  block('sprigs', l + 0.05, 0.62, (a + b) / 2, 0.09, 0.64, long - 0.04, { shift: 2 })
  block('sprigs', (l + end) / 2, 0.62, b - 0.03, w - 0.02, 0.64, 0.06, { shift: 3 })
  // The near arm is a fat roll over a plain velour side.
  block('plush', mid, 0.32, a + 0.1, depth - 0.02, 0.5, 0.17, velour)
  bolster('sprigs', [l + 0.02, a + 0.115], [r + 0.012, a + 0.115], 0.6, 0.12, { flat: 0.86, shift: 4 })
  oval(r + 0.012, 0.6, a + 0.115, 0.012, 0.085, 0.1, 0xb39a80)
  oval(r + 0.022, 0.6, a + 0.115, 0.006, 0.014, 0.014, 0x7d6149)
  block('plush', end - 0.05, 0.36, 7.24, 0.09, 0.36, 0.76, velour)
  bolster('sprigs', [end - 0.055, 6.875], [end - 0.055, 7.5], 0.56, 0.062, { flat: 0.9 })
  // Blue blanket over the seat and a feather-print pillow in the corner.
  pad('swans', mid + 0.07, 0.492, 6.03, depth - 0.1, 1.22, 0.022, { skirt: 0.2, turn: true, wrinkle: 0.004, tint: 0xe6ebf0 })
  cushion('feathers', 0.02, 0.67, 7.16, 0.6, 0.38, 0.16, 0.66, -0.75, { lean: 0.34, roll: 0.04 })
  // A pink sewing basket with a camera in it, at the end of the seat.
  kit.lathe(0.9, 0.495, 7.28, [[0.105, 0.105], [0.118, 0.1], [0.125, 0.06], [0.1, 0.004], [0, 0]], 0xcf8fa5, { segments: 22 })
  kit.lathe(0.9, 0.5, 7.28, [[0, 0.075], [0.108, 0.078], [0.112, 0.096]], 0x9c6277, { segments: 22 })
  box(0.89, 0.602, 7.27, 0.1, 0.055, 0.06, ink, 0.5)
  kit.cylinder(0.875, 0.602, 7.235, 0.022, 0.03, 0x3c3a40, half)
  box(0.62, 0.509, 7.03, 0.05, 0.022, 0.17, ink, 0.6)
}

function sittingArea(kit, plant) {
  const { box, rod, oval, cylinder, lathe, board, cushion } = kit
  armchair(kit, 'armchair', 1)
  cushion('plush', -0.24, 0.66, 2.98, 0.42, 0.42, 0.16, 0.95, -0.3, { lean: 0.35, tint: 0xa8713a })
  cornerSofa(kit)
  // Oval tea table on two uprights, with magazines on the lower deck.
  const tx = 0.864, td = 6.155
  for (const [y, rx, rd] of [[0.05, 0.25, 0.34], [0.33, 0.2, 0.28], [0.6, 0.274, 0.365]]) {
    board(tx, y, td, rx, rd, 0.03, 0x55321f)
    box(tx, y + 0.002, td, 0.3, 0.031, 0.3, 0x55321f)
  }
  for (const s of [-1, 1]) box(tx, 0.325, td + s * 0.2, 0.2, 0.54, 0.022, walnut)
  for (let i = 0; i < 5; i++) box(tx, 0.078 + 0.024 * i, td - 0.01, 0.19, 0.022, 0.26, bindings[i * 2], 0.05 * i)
  for (let i = 0; i < 3; i++) box(tx, 0.359 + 0.02 * i, td, 0.17, 0.018, 0.22, bindings[i * 3 + 1], 0.1 * i)
  box(tx - 0.03, 0.619, td + 0.06, 0.24, 0.004, 0.27, 0xd8d65a, 0.12)
  lathe(tx + 0.1, 0.616, td + 0.09, [[0.036, 0.12], [0.031, 0]], 0xdcebee, { glass: true })
  box(tx - 0.03, 0.642, td + 0.03, 0.06, 0.03, 0.1, ink, 0.5)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) rod(tx + 0.05 + s * 0.03 + 0.024 * Math.cos(i * 0.785), 0.623, td - 0.13 + 0.02 * Math.sin(i * 0.785), -0.018 * Math.sin(i * 0.785), 0, 0.016 * Math.cos(i * 0.785), 0.002, 0x4a3a30)
  }
  // Oil-filled radiator in front of the window.
  const [l, a, r, b] = furniture.heater
  const hd = (a + b) / 2
  for (let i = 0; i < 9; i++) {
    const x = l + 0.09 + i * ((r - l - 0.13) / 8)
    box(x, 0.36, hd, 0.026, 0.5, b - a - 0.02, 0xf4f1e8)
    oval(x, 0.61, hd, 0.013, 0.028, (b - a) / 2 - 0.01, 0xf4f1e8)
  }
  for (const y of [0.17, 0.55]) cylinder((l + r) / 2, y, hd, 0.026, r - l - 0.06, pearl, 0, half)
  box(l + 0.03, 0.42, hd, 0.05, 0.38, 0.12, 0xf4f1e8)
  cylinder(l - 0.002, 0.5, hd, 0.026, 0.022, ink, 0, half)
  for (const x of [l + 0.09, r - 0.06]) box(x, 0.075, hd, 0.03, 0.03, b - a + 0.02, 0x4d4a48)
  // Wide television on the wall, above a bow-fronted cabinet.
  box(3.14, 1.476, 6.572, 0.045, 0.728, 1.284, ink)
  box(3.114, 1.48, 6.572, 0.012, 0.7, 1.262, 0x17191f)
  box(3.106, 1.131, 6.071, 0.005, 0.006, 0.012, 0xec5142)
  rod(3.14, 1.123, 6.467, 0, -0.4, 0.094, 0.006, ink)
  const cx = 2.965, cd = 6.51
  for (const [y, k] of [[0.06, 1], [0.7, 1.04]]) {
    box(3.05, y, cd, 0.18, 0.03, 1.09, walnut)
    board(cx, y, cd, 0.232 * k, 0.53 * k, 0.03, walnut)
  }
  box(3.128, 0.38, cd, 0.02, 0.62, 1.05, dark)
  for (const z of [6.02, 6.3, 6.73, 7.0]) box(2.99, 0.38, z, z > 6.1 && z < 6.9 ? 0.34 : 0.27, 0.61, 0.022, walnut)
  for (const y of [0.3, 0.51]) box(2.97, y, cd, 0.33, 0.016, 0.42, walnut)
  for (const z of [6.16, 6.865]) box(3, 0.41, z, 0.24, 0.016, 0.25, walnut)
  books(kit, 2.86, 0.077, 6.335, 0.36, 0.2, -1, 0, 210, 0.13)
  box(2.96, 0.345, cd, 0.27, 0.06, 0.37, 0x1b1c20)
  box(2.96, 0.549, cd, 0.27, 0.05, 0.37, 0x35363b)
  books(kit, 2.92, 0.077, 6.05, 0.22, 0.24, -1, 0, 230, 0.13)
  // Two smoked panes with dark edges close the middle of it.
  for (const s of [-1, 1]) {
    kit.label(kit.glass, 2.8, 0.29, cd + s * 0.102, 0.2, 0.42, -1, 0)
    for (const q of [0.004, 0.2]) box(2.798, 0.29, cd + s * q, 0.008, 0.42, 0.007, 0x1d1716)
    oval(2.79, 0.3, cd + s * 0.026, 0.006, 0.013, 0.007, nickel)
  }
  for (let i = 0; i < 4; i++) box(2.822, 0.352, cd - 0.13 + i * 0.045, 0.004, 0.012, 0.02, i ? 0x4b4d54 : 0x3f8a5a)
  box(2.822, 0.56, cd + 0.06, 0.004, 0.014, 0.12, 0x101114)
  for (let i = 0; i < 5; i++) box(2.95, 0.432 + i * 0.024, 6.16, 0.17, 0.022, 0.2, [0xe8e6e0, 0x3d6ea8, 0xb23a35, 0xe8e6e0, 0x4d4a55][i], 0.05 * i)
  for (let i = 0; i < 3; i++) oval(2.92, 0.12 + 0.1 * i, 6.865, 0.045 - 0.008 * i, 0.06, 0.05 - 0.008 * i, 0xf1eee6)
  plant(kit, 2.955, 0.715, 6.88, 0.27)
  lathe(2.94, 0.716, 6.69, [[0.008, 0.13], [0.02, 0.11], [0.012, 0.08], [0.026, 0.03], [0.022, 0]], 0xc9a25a, { segments: 12 })
  cylinder(2.95, 0.812, 6.45, 0.075, 0.012, 0x4f97b8, 0, half)
  cylinder(2.943, 0.812, 6.45, 0.052, 0.012, 0xd6e6ea, 0, half)
  box(2.96, 0.728, 6.45, 0.05, 0.024, 0.09, walnut)
  oval(2.93, 0.782, 6.27, 0.036, 0.055, 0.032, 0xf0ede4)
  oval(2.93, 0.85, 6.27, 0.027, 0.028, 0.026, 0x2b2623)
  oval(2.905, 0.862, 6.262, 0.02, 0.018, 0.018, 0xb9342c)
  // Three opal bells on a turned stem, with the lamps on.
  const lit = (c, k) => new T.Color(c).multiplyScalar(k)
  const lx = 1.25, ld = 4.67
  lathe(lx, 2.47, ld, [[0.05, 0.21], [0.055, 0.19], [0.02, 0.16], [0.016, 0.09], [0.035, 0.05], [0.022, 0], [0, -0.03]], 0x5a3a26)
  for (let j = 0; j < 3; j++) {
    const c = Math.cos(j * 2.094 + 0.4), s = Math.sin(j * 2.094 + 0.4), x = lx + 0.3 * c, z = ld + 0.3 * s
    rod(lx, 2.52, ld, 0.17 * c, 0.055, 0.17 * s, 0.013, 0xd9c7a4)
    rod(lx + 0.17 * c, 2.575, ld + 0.17 * s, 0.13 * c, -0.045, 0.13 * s, 0.013, 0xd9c7a4)
    lathe(x, 2.4, z, [[0.026, 0.13], [0.032, 0.1], [0.075, 0.088], [0.1, 0.06], [0.098, 0.05], [0.133, 0.034], [0.148, 0.006], [0.146, -0.012], [0.118, -0.012]], lit(0xfff8ea, 1.3), { segments: 24 })
    oval(x, 2.4, z, 0.047, 0.043, 0.047, lit(0xfff4d6, 1.9))
  }
}

export function livingRoom(kit, plant) {
  kit.mat('carpet', 1.234, 0.012, 4.818, 3.482, 5.351, 0xe8e0d6)
  bookUnit(kit)
  homework(kit)
  sittingArea(kit, plant)
  wallUnit(kit)
}

// A fitted blanket with a softly rounded drop, a free hem and a raised
// pillow end. The print rolls over the edge with the cloth.
function blanket({ print, sheet }, name, motif, across) {
  const [l, a, r, b] = furniture[name]
  const width = across ? b - a : r - l,
    length = across ? r - l : b - a
  const at = (u, v, y) => (across ? [l + v, y, a + u] : [l + u, y, b - v])
  const strip = [
    [-0.017, 0.24],
    [-0.024, 0.33],
    [-0.02, 0.43],
    [0.009, 0.487],
    [0.078, 0.513],
    [width * 0.3, 0.52],
    [width * 0.6, 0.52],
    [width - 0.075, 0.513],
    [width - 0.017, 0.485],
    [width + 0.005, 0.43],
    [width + 0.012, 0.259],
  ]
  const n = 26
  const edge = (i, j) => {
    const [u, y] = strip[i], v = -0.012 + (j * (length + 0.024)) / n, hem = i < 2 || i === 10
    const wave = 0.004 * Math.sin(j * 1.73 + i) + 0.005 * Math.cos(j * 0.842)
    const fold = hem ? 0.011 * Math.sin(j * 1.3) : 0
    // The cloth also turns down over the open end of the mattress.
    const drop = j === 0 || j === n ? 0.05 : 0
    return at(u - (i < 2 ? 1 : -1) * Math.abs(fold), v, y + wave - drop + Math.max(0, 0.085 - v * 0.26))
  }
  const [cloth, [x, y, w, h]] = print(motif), last = strip.length - 1
  // Columns run to the right of someone standing at the open side.
  const rows = strip.map((_, k) => Array.from({ length: n + 1 }, (_, j) => edge(last - k, across ? j : n - j)))
  sheet(cloth, rows, { uv: [x, y, w, h] })
}

function nyushaRoom(kit) {
  const { box, mat, oval, cylinder, rod, cushion, drape, lathe, block } = kit
  // Bed opposite the doorway from the lounge. Keep Nyusha's sleeping
  // place clear and the balcony accessible between chair and bed.
  mat('persian', 4.823, 0.014, 5.405, 2.789, 2.442, 0xcfc6bc)
  box(5.743, 0.22, 5.36, 1.04, 0.36, 1.97, 0x6d3226)
  box(5.743, 0.42, 5.36, 1.02, 0.09, 1.95, pearl)
  blanket(kit, 'catBed', 'crochet', false)
  cushion('crochet', 5.72, 0.61, 6.08, 0.7, 0.46, 0.2, 0, -1, { lean: 1.42, tint: 0xfff6ea, plump: 2 })
  cushion('crochet', 5.76, 0.79, 6.24, 0.62, 0.4, 0.17, 0, -1, { lean: 0.42, tint: 0xf3dcc0, plump: 2 })
  cushion('patches', 6.2, 0.72, 4.86, 0.4, 0.36, 0.13, -1, 0, { lean: 0.25 })

  // Small television on a walnut cabinet, with the iron beside it.
  const [l, a, r, b] = furniture.bedroomTV, x = (l + r) / 2, d = (a + b) / 2
  block('walnut', x, 0.39, d, r - l, 0.46, b - a, { tint: new T.Color(0xfff0dc).multiplyScalar(1.22) })
  for (const u of [l + 0.05, r - 0.05]) for (const z of [a + 0.07, b - 0.07]) rod(u, 0, z, 0, 0.17, 0, 0.017, dark)
  block('walnut', x, 0.632, d, r - l + 0.02, 0.026, b - a + 0.02, { tint: new T.Color(0xfff0e2).multiplyScalar(1.28), shift: 1 })
  for (const s of [-1, 1]) {
    const z = d + s * 0.175
    block('walnut', r + 0.005, 0.39, z, 0.012, 0.42, 0.335, { tint: new T.Color(0xffe9d6).multiplyScalar(1.12), shift: s, upright: true })
    // Red-brown beading in two steps round each door.
    for (const [q, w, out, c] of [[0, 0.02, 0.012, 0x8a4629], [0.014, 0.008, 0.016, 0xa35a36]]) {
      for (const v of [-0.17 + q, 0.17 - q]) box(r + out, 0.39 + v, z, 0.009, w, 0.28 - 2 * q, c)
      for (const v of [-0.13 + q, 0.13 - q]) box(r + out, 0.39, z + v, 0.009, 0.34 - 2 * q + w, w, c)
    }
    oval(r + 0.019, 0.5, d + s * 0.028, 0.009, 0.011, 0.011, bronze)
  }
  box(3.553, 0.654, 6.25, 0.17, 0.014, 0.25, 0x17181c)
  box(3.535, 0.695, 6.25, 0.03, 0.08, 0.07, ink)
  box(3.529, 0.9, 6.25, 0.022, 0.345, 0.57, ink)
  box(3.512, 0.87, 6.25, 0.02, 0.2, 0.34, ink)
  box(3.542, 0.906, 6.25, 0.006, 0.312, 0.545, 0x1a2028)
  oval(3.6, 0.664, 6.6, 0.12, 0.02, 0.05, 0xb6c9cf)
  oval(3.58, 0.7, 6.6, 0.095, 0.034, 0.044, milk)
  rod(3.5, 0.72, 6.6, 0.03, 0.05, 0, 0.012, 0x7ea9b2)
  rod(3.53, 0.77, 6.6, 0.1, 0, 0, 0.014, milk)
  rod(3.63, 0.77, 6.6, 0.03, -0.05, 0, 0.012, milk)
  for (let i = 0; i < 22; i++) {
    const q = i * 0.42
    rod(3.6 + 0.045 * Math.cos(q), 0.652 + i * 0.0022, 6.5 + 0.035 * Math.sin(q), -0.02 * Math.sin(q), 0.002, 0.015 * Math.cos(q), 0.005, i % 2 ? 0xe7e3da : 0x8d8a86)
  }
  chair(kit, 'bagChair', '-d', { seat: 'patches' })
  // A grey rucksack hangs from the chair back by its loop.
  const bx = 3.932, bd = 6.72
  oval(bx, 0.6, bd, 0.135, 0.2, 0.07, 0x7a7c78)
  box(bx, 0.56, bd, 0.245, 0.27, 0.12, 0x7a7c78)
  oval(bx, 0.52, bd + 0.05, 0.105, 0.115, 0.045, 0x6c6e6b)
  box(bx, 0.6, bd + 0.094, 0.17, 0.008, 0.006, 0x3e403f)
  for (const s of [-1, 1]) {
    rod(bx + 0.07 * s, 0.77, bd, 0.02 * s, 0.14, -0.05, 0.014, 0x5f6160)
    rod(bx + 0.09 * s, 0.48, bd - 0.03, 0.03 * s, -0.24, 0.01, 0.006, 0x5f6160)
  }
  cylinder(3.63, 2.46, 6.704, 0.013, 0.78, ink, 0, half)
  drape('tulips', [3.29, 6.69], [3.87, 6.69], 2.44, 0.05, { folds: 5, depth: 0.026 })
  lathe(3.88, 2.46, 6.704, [[0, 0.03], [0.026, 0.015], [0.026, -0.015], [0, -0.03]], ink, { segments: 10 })
}

function cactusRoom(kit, plant) {
  const { box, mat, oval, cylinder, rod, cushion, lathe, board, block, ficus } = kit
  // Rust and cream textile, two small animal cushions and a walnut chest.
  mat('persian', 4.889, 0.013, 2.3, 2.6, 2.1, 0xc4a898)
  box(5.227, 0.22, 3.481, 1.96, 0.36, 0.8, 0x5a3524)
  box(5.227, 0.42, 3.481, 1.93, 0.09, 0.79, pearl)
  for (const [x, h] of [[4.225, 0.62], [6.25, 0.58]]) block('walnut', x, h / 2 + 0.04, 3.49, 0.028, h, 0.84)
  blanket(kit, 'cactusBed', 'coverlet', true)
  cushion('tabby', 4.42, 0.76, 3.66, 0.43, 0.43, 0.13, 0.75, -0.66, { lean: 0.42, roll: 0.08, rope: 0xcfa97e })
  cushion('pups', 5.16, 0.73, 3.8, 0.44, 0.42, 0.13, 0, -1, { lean: 0.22, roll: -0.14, rope: 0xb07a4e })

  const [l, a, r, b] = furniture.chest, x = (l + r) / 2, d = (a + b) / 2 + 0.01
  block('walnut', x, 0.42, d, r - l - 0.03, 0.82, b - a - 0.05)
  block('walnut', x, 0.848, d - 0.005, r - l, 0.026, b - a, { tint: 0xffe3cb })
  for (let j = 0; j < 4; j++) {
    const y = 0.135 + j * 0.197
    block('walnut', x, y, a + 0.012, r - l - 0.04, 0.188, 0.02, { shift: j, tint: 0xffeadb })
    cylinder(x, y + 0.03, a - 0.026, 0.0038, 0.55, 0xc6c9cb, 0, half)
    for (const s of [-1, 1]) {
      cylinder(x + 0.275 * s, y + 0.03, a - 0.012, 0.007, 0.026, nickel, half)
      oval(x + 0.275 * s, y + 0.03, a - 0.028, 0.0125, 0.0125, 0.0125, 0xc9cbca)
      oval(x + 0.275 * s - 0.003, y + 0.036, a - 0.0365, 0.0045, 0.0045, 0.0045, 0xffffff)
    }
  }
  // Ring lamp, and a doll in a gold gown with small golden horns.
  lathe(3.95, 0.862, 3.69, [[0.012, 0.04], [0.05, 0.036], [0.07, 0.016], [0.07, 0]], milk)
  for (let i = 0; i < 7; i++) {
    const p = i / 7, q = (i + 1) / 7, f = t => [0.07 * Math.sin(t * 1.5) * t, 0.03 + 0.24 * Math.sin(t * 1.5)]
    const [u, v] = f(p), [U, V] = f(q)
    rod(3.95 + u, 0.862 + v, 3.69, U - u, V - v, 0, 0.008, milk)
  }
  lathe(4.05, 1.118, 3.69, [[0.024, 0.012], [0.06, 0.012], [0.068, 0], [0.06, -0.01], [0.024, -0.01]], milk)
  lathe(3.67, 0.862, 3.7, [[0.008, 0.29], [0.02, 0.282], [0.026, 0.25], [0.016, 0.215], [0.042, 0.17], [0.03, 0.15], [0.024, 0.09], [0.036, 0.04], [0.075, 0]], 0xe2c374, { segments: 16 })
  oval(3.67, 1.176, 3.7, 0.026, 0.032, 0.026, 0xf3cfae)
  oval(3.67, 1.18, 3.712, 0.032, 0.04, 0.026, 0x41241a)
  for (const s of [-1, 1]) {
    rod(3.67 + 0.022 * s, 1.17, 3.712, 0.012 * s, -0.15, 0.004, 0.012, 0x41241a)
    rod(3.67 + 0.024 * s, 1.1, 3.695, 0.026 * s, -0.1, -0.01, 0.005, 0xf3cfae)
    rod(3.67 + 0.012 * s, 1.21, 3.7, 0.024 * s, 0.018, 0, 0.0055, 0xd6a94c)
    rod(3.67 + 0.036 * s, 1.228, 3.7, 0.006 * s, 0.022, 0, 0.0045, 0xd6a94c)
    oval(3.67 + 0.009 * s, 1.18, 3.675, 0.003, 0.004, 0.002, ink)
  }
  framed(kit, 'cathedral', 4.18, 1.74, 3.934, 0.55, 0, -1, 0x6b472f)
  for (const [u, y] of [[3.4, 1.47], [3.5, 0.98]]) {
    box(u, y, 3.94, 0.082, 0.082, 0.02, pearl)
    box(u, y, 3.928, 0.05, 0.05, 0.012, milk)
  }

  // Cat tree under the window: a carpeted house, two posts and platforms.
  const cx = 5.95, cd = 2.56, fleece = { size: 0.16 }
  block('fleece', cx, 0.17, cd, 0.385, 0.33, 0.405, { ...fleece, tint: 0xd9d6d2 })
  kit.pad('fleece', cx, 0.332, cd, 0.385, 0.405, 0.024, { ...fleece, skirt: 0.02, tint: 0xe9e6e2 })
  // The round way in, with a soft rim.
  for (const [q, c] of [[0.108, 0x8b8884], [0.094, 0x1b1918]]) cylinder(cx - 0.1932 - (q < 0.1 ? 0.0012 : 0), 0.165, cd, q, 0.003, c, 0, half)
  for (const [z, x, y, r, g] of [[cd - 0.05, cx, 0.93, 0.185, 0xffffff], [cd + 0.1, cx - 0.05, 0.64, 0.15, 0xe4e2df]]) {
    lathe(x, 0.36, z, [[0.042, y - 0.36], [0.042, 0]], 0xb58a5c)
    for (let i = 0; i < (y - 0.38) / 0.03; i++) lathe(x, 0.37 + i * 0.03, z, [[0.0425, 0.012], [0.046, 0.007], [0.0425, 0]], 0xa37748, { segments: 14 })
    // A dished platform with a thick furry rim.
    lathe(x, y - 0.012, z, [[0.002, 0.05], [r - 0.075, 0.05], [r - 0.045, 0.066], [r - 0.02, 0.07], [r, 0.052], [r + 0.004, 0.026], [r - 0.016, 0.004], [0.04, 0]], g, { segments: 30, key: 'fleece', size: 0.16 })
  }
  oval(cx - 0.12, 0.7, cd + 0.08, 0.034, 0.015, 0.02, 0x7d7a78)
  rod(cx - 0.09, 0.698, cd + 0.09, 0.05, 0.002, 0.03, 0.003, 0x7d7a78)
  box(cx + 0.02, 0.695, cd + 0.14, 0.02, 0.012, 0.11, honey, 0.7)
  for (const [i, c] of [0xd2352b, 0xe8a03a, 0xd2352b].entries()) rod(cx - 0.12 + i * 0.04, 0.374, cd - 0.14, 0.05, 0.004, 0.04, 0.009, c)

  // Dark table along the wall, with two of the old chairs pulled up.
  const [tl, ta, tr, tb] = furniture.worktable, tx = (tl + tr) / 2, td = (ta + tb) / 2
  block('walnut', tx, 0.742, td, tr - tl, 0.034, tb - ta, { tint: 0xb79a8a })
  for (const u of [tl + 0.02, tr - 0.02]) block('walnut', u, 0.363, td, 0.026, 0.724, tb - ta - 0.05, { tint: 0xb79a8a })
  block('walnut', tx, 0.6, ta + 0.05, tr - tl - 0.06, 0.24, 0.02, { tint: 0xa58878 })
  chair(kit, 'deskChair', '-d', { seat: 'patches', loose: 'gingham' })
  chair(kit, 'spareChair', '-d', { seat: 'patches' })
  books(kit, 5.42, 0.76, 1.33, 0.3, 0.24, 0, 1, 260)
  lathe(5.88, 0.76, 1.3, [[0.036, 0.09], [0.033, 0]], 0x4f7f97, { segments: 14 })
  for (let i = 0; i < 5; i++) rod(5.88 + 0.01 * Math.cos(i * 2), 0.77, 1.3 + 0.01 * Math.sin(i * 2), 0.02 * Math.cos(i * 1.3), 0.13, 0.02 * Math.sin(i * 1.3), 0.004, [0xd2352b, 0x2c5bb0, 0xe2b33c, 0x24835e, ink][i])

  // The ficus by the window stands on a bracket at the foot of the bed.
  box(6.17, 0.8, 3.76, 0.26, 0.024, 0.26, oak)
  rod(6.29, 0.6, 3.76, -0.16, 0.18, 0, 0.012, oak)
  lathe(6.17, 0.812, 3.77, [[0.088, 0.17], [0.098, 0.165], [0.1, 0.14], [0.068, 0]], 0x9d5a36)
  board(6.17, 0.965, 3.77, 0.084, 0.084, 0.01, 0x35261c)
  ficus(6.17, 0.97, 3.77, 1.42, 0.44, { count: 66, from: 0.1, lean: [-0.24, -0.06], limits: [[5.35, 6.28], [3.44, 3.93]] })
  for (const [i, u] of [1.62, 1.8, 2.02, 2.24, 2.5].entries()) plant(kit, 6.262, 0.985, u, [0.3, 0.24, 0.34, 0.27, 0.3][i], true)
}

export function bedrooms(kit, plant) {
  nyushaRoom(kit)
  cactusRoom(kit, plant)
}
