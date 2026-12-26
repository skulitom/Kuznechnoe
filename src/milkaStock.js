import * as T from 'three'
import { offered } from './grocerStock.js'
import { shopkeeper } from './sunStock.js'
import { bright, cycle, pierced, side, spread } from './shopKit.js'
import {
  beam, buffet, cases, china, desk, figures, finds, fridge, height, hostess, kettle, long, milka, pillar, room, settle, shut, tables, wide, windows,
} from './milkaPlan.js'

// What stands inside the Milka café: the museum corner by the road window,
// long pine tables, and everything that is carried to them.
const { PI, sin, cos } = Math
const wall = bright(0.86, 0.88, 0.93), boards = bright(1.03, 1.03, 1.01), white = bright(1.2, 1.2, 1.17), groove = 0x9da0a0
const pine = bright(1.05, 0.72, 0.4), top = 0xd9a866, darkWood = 0x4a2c1c, black = 0x1c1c1e, chrome = 0xb9bdbf, brass = 0xc79a3c, steel = 0xc4c8ca
const clay = [0x8a4a30, 0x6f3a28, 0x9c5a3a, 0x55302a]

// Where along each wall something is, as seen by someone facing it.
const spans = {
  front: { t: x => room.right - x, u: u => u, end: room.right - room.left, make: kit => side(kit, room.right, room.front, 0, 1) },
  right: { t: d => room.back - d, u: u => u, end: room.back - room.front, make: kit => side(kit, room.right, room.back, -1, 0) },
  back: { t: x => x - room.left, u: u => -u, end: room.right - room.left, make: kit => side(kit, room.left, room.back, 0, -1) },
  left: { t: d => d - room.front, u: u => -u, end: room.back - room.front, make: kit => side(kit, room.left, room.front, 1, 0) },
}
export const openings = [...milka.doors.map(({ wall, opening }) => ({ wall, ...opening, sill: 0, door: true })), ...windows]
function shellInside(kit, faces, floor) {
  const { panel, box } = kit, mid = (room.left + room.right) / 2, deep = (room.front + room.back) / 2
  panel(floor, [[0.02, 0.002, long - 0.02], [wide - 0.02, 0.002, long - 0.02], [wide - 0.02, 0.002, 0.02], [0.02, 0.002, 0.02]], [0, 0, 1, 1], bright(1.95))
  panel(null, [[room.left, height, room.front], [room.right, height, room.front], [room.right, height, room.back], [room.left, height, room.back]], [0, 0, 1, 1], bright(0.62, 0.62, 0.63))
  // Limewashed ceiling boards with a gap between each pair.
  spread(room.front, room.back, 40, d => box(mid, height - 0.011, d, room.right - room.left, 0.022, 0.128, bright(1.56, 1.52, 1.47)))
  for (const [name, w] of Object.entries(faces)) {
    const { t, u, end } = spans[name]
    const gaps = openings.filter(o => o.wall === name).map(o => {
      const [a, b] = [t(u(o.left)), t(u(o.right))].sort((p, q) => p - q)
      return { left: a, right: b, sill: o.sill || undefined, top: o.top, door: o.door }
    })
    pierced(0, end, 0.96, height, gaps.map(g => ({ ...g, sill: Math.max(0.96, g.sill ?? 0) })), (l, r, lo, hi) => w.box((l + r) / 2, (lo + hi) / 2, -0.02, r - l, hi - lo, 0.04, wall))
    pierced(0, end, 0, 0.96, gaps.map(g => ({ ...g, top: Math.min(g.top, 0.96) })), (l, r, lo, hi) => {
      w.box((l + r) / 2, (lo + hi) / 2, -0.012, r - l, hi - lo, 0.044, boards)
      for (let x = Math.ceil(l / 0.145) * 0.145; x < r - 0.02; x += 0.145) w.box(x, (lo + hi) / 2, 0.0105, 0.007, hi - lo, 0.002, groove)
      if (hi > 0.95) w.box((l + r) / 2, 0.965, 0.006, r - l, 0.03, 0.036, white)
      if (lo === 0) w.box((l + r) / 2, 0.045, 0.014, r - l, 0.09, 0.016, white)
    })
    for (const g of gaps) {
      const m = (g.left + g.right) / 2, low = g.sill ?? 0, wide = g.right - g.left
      for (const x of [g.left, g.right]) {
        const s = x === g.left ? -1 : 1
        w.box(x + s * 0.05, (low + g.top) / 2 + 0.03, 0.012, 0.1, g.top - low + 0.08, 0.026, white)
        w.box(x + s * 0.004, (low + g.top) / 2, -0.09, 0.012, g.top - low, 0.17, boards)
      }
      w.box(m, g.top + 0.055, 0.014, wide + 0.24, 0.11, 0.03, white)
      w.box(m, g.top + 0.004, -0.09, wide, 0.012, 0.17, boards)
      if (!g.door) w.box(m, low - 0.012, -0.03, wide + 0.18, 0.03, 0.26, white)
      else w.box(m, 0.008, -0.12, wide, 0.02, 0.26, 0x6a4d38)
    }
  }
  // One dark beam from gable to gable, and the post that carries it.
  box(beam.x, height - beam.deep / 2, deep, beam.wide, beam.deep, room.back - room.front, darkWood)
  box(pillar[0], (height - beam.deep) / 2, pillar[1], 0.17, height - beam.deep, 0.17, 0x3e261a)
}

function lamp({ box, cylinder, sheet, print }, x, d) {
  const y = height - 0.03, { map, uv } = print.crop('cone'), ring = (r, h) => Array.from({ length: 15 }, (_, i) => [x + r * sin(i * PI / 7), h, d - r * cos(i * PI / 7)])
  cylinder(x, y - 0.012, d, 0.075, 0.03, black)
  cylinder(x, y - 0.09, d, 0.024, 0.13, 0xb98548)
  sheet(map, [ring(0.028, y - 0.15), ring(0.072, y - 0.27), ring(0.115, y - 0.385)], { uv, color: bright(1.25), closed: true })
  cylinder(x, y - 0.33, d, 0.045, 0.02, bright(1.5, 1.4, 1.1))
}
function bunting({ panel, cylinder, print }, [x, y, d], [X, Y, D], sag) {
  const n = Math.round(Math.hypot(X - x, D - d) / 0.21), at = k => [x + (X - x) * k, y + (Y - y) * k - 4 * sag * k * (1 - k), d + (D - d) * k]
  const colors = [0x2f9a94, 0x67767a, 0x43b3ab, 0x3d6f78, 0x57c0b6, 0x7d8a8c]
  for (let i = 0; i < n; i++) {
    const a = at((i + 0.08) / n), b = at((i + 0.92) / n), m = at((i + 0.5) / n), low = [m[0] + 0.02 * sin(i * 3), m[1] - 0.225, m[2] + 0.02 * cos(i * 5)]
    print.glow([low, low, b, a], new T.Color(cycle(colors, i * 5 + (i >> 2))).multiplyScalar(1.1))
    const [p, q] = [at(i / n), at((i + 1) / n)]
    print.glow([[p[0], p[1] - 0.006, p[2]], [q[0], q[1] - 0.006, q[2]], [q[0], q[1] + 0.004, q[2]], [p[0], p[1] + 0.004, p[2]]], bright(0.5))
  }
}
// Twisted flex on porcelain knobs, down to a socket.
function flex(w, t, low, sockets = 1) {
  for (const s of [-0.03, 0.03]) {
    w.rod(t + s, (low + height) / 2, 0.03, 0.005, height - low, black)
    for (let y = low + 0.18; y < height; y += 0.34) w.ball(t + s, y, 0.024, 0.012, 0.012, 0.02, 0x2b2a2a)
  }
  for (let k = 0; k < sockets; k++) w.rod(t + (k - (sockets - 1) / 2) * 0.09, low, 0.02, 0.043, 0.035, black, PI / 2)
}
const framed = (w, id, t, y, wide, tall, frame = 0x33251b) => {
  w.box(t, y, 0.012, wide + 0.036, tall + 0.036, 0.022, frame)
  w.art(id, t, y, 0.026, wide, tall, bright(1.02))
}

// A white case with a glass lid, and whatever lies in it at height y.
function vitrine(w, l, r, deep, glass) {
  const mid = (l + r) / 2, long = r - l
  w.box(mid, 0.3, deep / 2, long, 0.6, deep, bright(1.1, 1.1, 1.07))
  w.box(mid, 0.035, deep / 2, long - 0.04, 0.07, deep - 0.02, 0x7d8082)
  for (const x of [l + 0.012, r - 0.012]) {
    for (const v of [0.012, deep - 0.012]) w.box(x, 0.77, v, 0.022, 0.36, 0.022, steel)
    w.box(x, 0.945, deep / 2, 0.022, 0.022, deep, steel)
  }
  for (const v of [0.012, deep - 0.012]) w.box(mid, 0.945, v, long, 0.022, 0.022, steel)
  w.box(mid, 0.61, deep - 0.008, long, 0.03, 0.02, steel)
  w.pane(glass, [[l, 0.625, deep - 0.004], [r, 0.625, deep - 0.004], [r, 0.945, deep - 0.004], [l, 0.945, deep - 0.004]])
  w.pane(glass, [[l, 0.95, deep], [r, 0.95, deep], [r, 0.95, 0], [l, 0.95, 0]])
}
const lying = (w, id, t, y, v, a, b, color) => w.cloth(w.crop(id), [[[t - a / 2, y, v - b / 2], [t + a / 2, y, v - b / 2]], [[t - a / 2, y, v + b / 2], [t + a / 2, y, v + b / 2]]], color, () => 1.25)

function museum(kit, E, glass) {
  for (const [i, { left, right, back }] of finds.entries()) {
    const l = spans.front.t(right), r = spans.front.t(left), deep = back - room.front
    vitrine(E, l, r, deep, glass)
    lying(E, 'finds', (l + r) / 2, 0.735, deep / 2, (r - l) - 0.05, deep - 0.05, bright(1.35, 1.24, 1.02))
    // Warm lamps under the rim of the lid light the sand.
    E.glow([[l + 0.03, 0.93, 0.02], [r - 0.03, 0.93, 0.02], [r - 0.03, 0.74, 0.02], [l + 0.03, 0.74, 0.02]], bright(1.35, 1.08, 0.66))
    if (i) {
      // A yellow bowl and field stones, laid out on the sand itself.
      E.ball(l + 0.26, 0.79, 0.27, 0.125, 0.07, 0.125, 0xc9a232)
      E.ball(l + 0.26, 0.835, 0.27, 0.108, 0.022, 0.108, 0x6f5a1e)
      for (const [t, v, s] of [[0.5, 0.33, 0.06], [0.63, 0.24, 0.045], [1.1, 0.4, 0.05]]) E.ball(l + t, 0.755, v, s, s * 0.6, s * 0.8, 0xb79b74)
    } else {
      E.ball(r - 0.3, 0.775, 0.22, 0.09, 0.055, 0.09, 0x7a4630)
      E.ball(r - 0.3, 0.815, 0.22, 0.066, 0.014, 0.066, 0x3a231a)
    }
  }
  const t = spans.front.t
  framed(E, 'karelia', t(5.16), 1.68, 1.02, 1.11, 0x8a8576)
  spread(t(5.7), t(3.75), 3, (x, i) => E.art('note' + i, x, 1.085, 0.02, 0.32, 0.196, bright(1.05)))
  // The dark cupboard with a deep cornice and its little black glass.
  const c = t(4.16)
  E.box(c, 1.66, 0.11, 0.8, 1.06, 0.22, 0x3b2216)
  for (const [y, w, h, v] of [[2.2, 1.02, 0.05, 0.34], [2.155, 0.94, 0.05, 0.3], [2.11, 0.88, 0.05, 0.26], [1.12, 0.88, 0.06, 0.25]]) E.box(c, y, v / 2, w, h, v, 0x4a2c1c)
  E.box(c, 1.62, 0.225, 0.6, 0.82, 0.02, 0x6a4028)
  E.box(c, 1.62, 0.236, 0.44, 0.64, 0.016, 0x7d5236)
  E.box(c, 1.62, 0.246, 0.31, 0.5, 0.01, 0x101012)
  E.box(c, 2.02, 0.24, 0.52, 0.045, 0.014, 0xb7a58c)
  framed(E, 'village', t(0.98), 1.66, 1.16, 0.62)
  // Costume, one grown woman and a girl, on low wooden rounds.
  mannequin(kit, figures[0], 1, { gown: 'blue', color: bright(0.55, 0.62, 0.5), shirt: 0xe9ddb8, veil: 0x3a6673, belt: 0xc98a2e })
  mannequin(kit, figures[1], 0.76, { gown: 'sarafan', color: bright(1.2), shirt: 0xf4f0e6, belt: 0xd8b25a })
  const low = spans.front.t(1.84)
  for (const [i, c] of [0x2b2d33, 0xe9e2d2, 0xb8322e].entries()) E.box(low - 0.16 + i * 0.012, 0.968 + i * 0.022, 0.24, 0.27, 0.02, 0.2, c)
}
function mannequin({ sheet, cylinder, produce, print }, [x, d], k, { gown, color, shirt, veil, belt }) {
  // They stand with their backs to the road and face the room.
  const ring = (r, y, flat = 0.8) => Array.from({ length: 17 }, (_, i) => [x + k * r * sin(i * PI / 8), 0.04 + k * y, d - k * r * flat * cos(i * PI / 8)])
  const skin = 0xf0e0d0, { map, uv } = print.crop(gown), plain = print.plain
  cylinder(x, 0.02, d, 0.2 * k, 0.04, 0x8a5f38)
  for (const s of [-1, 1]) produce(x + s * 0.08 * k, 0.075, d + 0.04 * k, 0.045 * k, 0.035 * k, 0.1 * k, skin)
  sheet(map, [ring(0.115, 1.34), ring(0.155, 1.2), ring(0.15, 1.02), ring(0.2, 0.8), ring(0.255, 0.45), ring(0.31, 0.1)], { uv, color, closed: true })
  sheet(plain.map, [ring(0.05, 1.49), ring(0.11, 1.45), ring(0.158, 1.37, 0.66), ring(0.165, 1.25, 0.7)], { uv: plain.uv, color: new T.Color(shirt), closed: true })
  cylinder(x, 0.04 + 1.03 * k, d, 0.15 * k, 0.035, belt)
  for (const s of [-1, 1]) {
    produce(x + s * 0.195 * k, 0.04 + 1.27 * k, d + 0.01, 0.068 * k, 0.16 * k, 0.07 * k, shirt, 0, s * 0.3)
    produce(x + s * 0.225 * k, 0.04 + 1.02 * k, d + 0.07 * k, 0.058 * k, 0.16 * k, 0.06 * k, shirt, 0.5, s * 0.02)
    produce(x + s * 0.2 * k, 0.04 + 0.88 * k, d + 0.16 * k, 0.03 * k, 0.05 * k, 0.045 * k, skin)
  }
  produce(x, 0.04 + 1.6 * k, d, 0.082 * k, 0.11 * k, 0.09 * k, skin)
  cylinder(x, 0.04 + 1.49 * k, d, 0.045 * k, 0.1 * k, skin)
  if (veil) {
    // The shawl leaves only the face open.
    const drape = [[0.03, 1.735, 1], [0.095, 1.69, 1], [0.112, 1.6, 1], [0.15, 1.47, 0.9], [0.2, 1.33, 0.86]].map(r => ring(...r))
    sheet(plain.map, drape.map(row => [...row.slice(10), ...row.slice(1, 7)]), { uv: plain.uv, color: new T.Color(veil).multiplyScalar(1.4) })
  } else {
    cylinder(x, 0.04 + 1.67 * k, d, 0.088 * k, 0.026, 0xb8322e)
    for (let i = 0; i < 6; i++) produce(x + 0.03 * sin(i), 0.04 + (1.6 - i * 0.07) * k, d - 0.1 * k, 0.018, 0.04, 0.014, 0xb8322e)
  }
  const face = print.crop('face')
  sheet(face.map, [[-1, 1], [-1, 1]].map((row, j) => row.map(s => [x - s * 0.062 * k, 0.04 + (1.675 - j * 0.155) * k, d + 0.092 * k])), { uv: face.uv, color: bright(1.02), shade: () => 1.2 })
}

// A cup on its saucer, a glass of tea, and plates of every pattern.
const cup = (w, t, y, v, color = 0xf4f3ee) => { w.rod(t, y + 0.005, v, 0.068, 0.008, 0xf6f4ec); w.rod(t, y + 0.045, v, 0.038, 0.07, color); w.rod(t, y + 0.079, v, 0.033, 0.004, 0x7a4322); w.ball(t + 0.045, y + 0.045, v, 0.012, 0.022, 0.006, color) }
const dish = (w, t, y, v, id, r = 0.115) => { w.rod(t, y + 0.006, v, r * 0.93, 0.012, 0xf2f0e8); lying(w, id, t, y + 0.0145, v, 2 * r, 2 * r, bright(1.02)) }
const tumbler = (w, t, y, v, color, full = 0.08) => { w.rod(t, y + full / 2, v, 0.031, full, color); w.rod(t, y + 0.1, v, 0.035, 0.012, 0xdfe8e6) }
const spoons = (w, t, y, v) => { for (let i = 0; i < 4; i++) { const a = 0.24 * (i - 1.5); w.rod(t + a * 0.15, y + 0.12, v + 0.012 * (i % 2), 0.0035, 0.17, brass, 0, -a); w.ball(t + a * 0.3, y + 0.205, v + 0.012 * (i % 2), 0.013, 0.02, 0.005, brass) } }
function teapot(w, t, y, v, color, k = 1) {
  w.ball(t, y + 0.075 * k, v, 0.088 * k, 0.075 * k, 0.088 * k, color)
  w.rod(t, y + 0.148 * k, v, 0.045 * k, 0.012 * k, color)
  w.ball(t, y + 0.168 * k, v, 0.014 * k, 0.014 * k, 0.014 * k, brass)
  w.rod(t + 0.105 * k, y + 0.095 * k, v, 0.013 * k, 0.1 * k, color, 0, -0.75)
  for (const h of [0.05, 0.08, 0.11]) w.ball(t - 0.1 * k - 0.012 * k * (h === 0.08), y + h * k, v, 0.01 * k, 0.022 * k, 0.01 * k, color)
}

function northWall(kit, N, glass) {
  const { t } = spans.right
  {
    // China from the old houses, on dark cloth under the window.
    const l = t(china.back), r = t(china.front), deep = room.right - china.left
    vitrine(N, l, r, deep, glass)
    N.glow([[l + 0.03, 0.64, deep - 0.02], [r - 0.03, 0.64, deep - 0.02], [r - 0.03, 0.64, 0.02], [l + 0.03, 0.64, 0.02]], bright(0.14, 0.15, 0.19))
    for (const [k, [a, v, id, s]] of [[0.2, 0.2, 'plate1', 0.12], [0.55, 0.16, 'plate0', 0.11], [0.3, 0.44, 'plate2', 0.1], [1.42, 0.2, 'plate0', 0.13], [1.62, 0.44, 'plate1', 0.1]].entries()) dish(N, l + a, 0.645 + 0.0004 * k, v, id, s)
    const tureen = l + 0.93
    N.ball(tureen, 0.74, 0.33, 0.115, 0.072, 0.09, 0xf6f4ec)
    N.rod(tureen, 0.665, 0.33, 0.045, 0.04, 0xf6f4ec)
    N.ball(tureen, 0.805, 0.33, 0.1, 0.035, 0.08, 0xe9eef2)
    N.ball(tureen, 0.85, 0.33, 0.014, 0.018, 0.014, 0x3f6fa8)
    for (const [a, v] of [[0.68, 0.42], [1.16, 0.46], [1.2, 0.2]]) cup(N, l + a, 0.645, v)
    // On the glass: a tall white jug, a lidded pot, a brass candlestick and a toy cannon.
    N.ball(l + 1.02, 1.03, 0.17, 0.065, 0.08, 0.065, 0xf3f1ea)
    N.rod(l + 1.02, 1.13, 0.17, 0.034, 0.1, 0xf3f1ea)
    N.ball(l + 1.02, 1.18, 0.17, 0.045, 0.016, 0.04, 0xf3f1ea)
    for (const y of [1.02, 1.06, 1.1, 1.14]) N.ball(l + 1.1 - (y === 1.02 || y === 1.14 ? 0.014 : 0), y, 0.17, 0.008, 0.024, 0.008, 0xf3f1ea)
    N.ball(l + 1.5, 1.015, 0.18, 0.1, 0.065, 0.09, 0xeef0f2)
    N.ball(l + 1.5, 1.09, 0.18, 0.016, 0.016, 0.016, 0xeef0f2)
    dish(N, l + 1.25, 0.952, 0.26, 'plate2', 0.1)
    N.box(l + 0.3, 0.985, 0.36, 0.26, 0.05, 0.1, 0x3a5f94)
    N.rod(l + 0.3, 1.035, 0.36, 0.026, 0.3, 0x2b2c2f, 0, PI / 2 - 0.12)
    for (const v of [0.29, 0.43]) N.rod(l + 0.4, 0.99, v, 0.042, 0.014, 0x1e1f21, PI / 2)
    N.rod(l + 0.12, 1.01, 0.16, 0.045, 0.12, 0x2f3b4a)
    for (const s of [-1, 0, 1]) { N.rod(l + 0.7 + s * 0.06, 1.03, 0.18, 0.006, 0.12, brass); N.rod(l + 0.7 + s * 0.06, 1.115, 0.18, 0.009, 0.06, 0xf4ecd8) }
    N.rod(l + 0.7, 0.96, 0.18, 0.045, 0.014, brass)
  }
  {
    // Black wire uprights with shelves of soap, books and clay pots.
    const l = t(4.18), r = t(3.22), mid = (l + r) / 2, deep = 0.24
    for (const x of [l, r]) {
      for (const v of [0.02, deep]) N.rod(x, 1.53, v, 0.005, 1.02, black)
      for (let y = 1.06; y < 2.03; y += 0.115) N.rod(x, y, deep / 2, 0.0035, deep, black, PI / 2)
    }
    for (const y of [1.14, 1.46, 1.82]) {
      N.box(mid, y, deep / 2, r - l - 0.02, 0.022, deep, bright(1.22))
      N.cloth(N.crop('lace'), [[[l, y + 0.006, deep + 0.004], [r, y + 0.006, deep + 0.004]], [[l, y - 0.12, deep + 0.012], [r, y - 0.12, deep + 0.012]]], bright(1.12))
    }
    for (const [i, [a, k]] of [[0.13, 1], [0.35, 0.86], [0.6, 0.94], [0.82, 1.08]].entries()) {
      const c = clay[i]
      N.ball(l + a, 1.83 + 0.068 * k, 0.12, 0.092 * k, 0.062 * k, 0.092 * k, c)
      N.rod(l + a, 1.83 + 0.122 * k, 0.12, 0.066 * k, 0.03 * k, c)
      N.rod(l + a, 1.83 + 0.138 * k, 0.12, 0.052 * k, 0.004, 0x1d110d)
      if (i % 2) N.ball(l + a + 0.1 * k, 1.83 + 0.075 * k, 0.12, 0.014, 0.034, 0.012, c)
    }
    for (let i = 0; i < 6; i++) { N.box(l + 0.07 + i * 0.034, 1.55, 0.13, 0.03, 0.15, 0.12, cycle([0x5b3a24, 0x2f4a3a, 0x7a2f2a, 0x38445a], i)) }
    N.art('book1', l + 0.43, 1.58, 0.2, 0.15, 0.215, bright(1.05))
    N.box(l + 0.43, 1.58, 0.185, 0.156, 0.22, 0.024, 0xe6ded0)
    for (const [a, c, h] of [[0.6, 0x4a5f78, 0.17], [0.69, 0x7a4a1e, 0.14], [0.79, 0x2f5a34, 0.12]]) { N.rod(l + a, 1.47 + h / 2, 0.13, 0.036, h, c); N.rod(l + a, 1.485 + h, 0.13, 0.014, 0.04, 0xd8c9a8) }
    for (let i = 0; i < 9; i++) for (let j = 0; j < 2 + i % 2; j++) {
      const x = l + 0.09 + i * 0.097, y = 1.182 + j * 0.064
      N.box(x, y, 0.15, 0.088, 0.06, 0.12, i % 4 < 2 ? 0x7d5636 : 0xa88860)
      if (i % 4 > 1) N.art('soap', x, y, 0.2115, 0.078, 0.052, bright(1.02))
    }
    // Rag dolls and a slice of birch hang from the uprights.
    N.rod(r + 0.035, 1.62, deep + 0.02, 0.07, 0.018, 0xc79a68, PI / 2)
    for (const [x, y, c] of [[l - 0.03, 1.3, 0xe7a9b7], [l - 0.04, 1.12, 0xf0d9dd], [r + 0.04, 1.2, 0xb8322e], [r + 0.03, 1.05, 0x4a3f7a]]) {
      N.ball(x, y, deep, 0.026, 0.026, 0.024, 0xf0d3bb)
      N.ball(x, y + 0.012, deep - 0.006, 0.03, 0.026, 0.026, c)
      N.ball(x, y - 0.062, deep, 0.036, 0.05, 0.03, c)
      N.rod(x, y + 0.09, deep, 0.0025, 0.13, 0x3a2a22)
    }
  }
  {
    // An old settle under a rag runner, a basket and a box of samplers.
    const l = t(settle.back), r = t(settle.front), mid = (l + r) / 2, deep = room.right - settle.left
    N.box(mid, 0.41, deep / 2, r - l, 0.05, deep, 0x3a251a)
    for (const x of [l + 0.05, r - 0.05]) N.box(x, 0.2, deep / 2, 0.06, 0.4, deep - 0.05, 0x3a251a)
    N.box(mid, 0.3, deep - 0.05, r - l - 0.12, 0.12, 0.025, 0x4a3020)
    N.cloth(N.crop('rug'), [[[l + 0.03, 0.442, 0.02], [r - 0.03, 0.442, 0.02]], [[l + 0.03, 0.442, deep], [r - 0.03, 0.442, deep]], [[l + 0.03, 0.27, deep + 0.012], [r - 0.03, 0.27, deep + 0.012]]], bright(1.25))
    const b = r - 0.36, ring = (q, y) => Array.from({ length: 15 }, (_, i) => [b + q * sin(i * PI / 7), y, deep / 2 + 0.75 * q * cos(i * PI / 7)])
    N.cloth(N.crop('wicker'), [ring(0.18, 0.58), ring(0.165, 0.51), ring(0.135, 0.447)], bright(1.3))
    for (let i = 0; i <= 12; i++) N.ball(b + 0.17 * cos(i * PI / 12), 0.57 + 0.2 * sin(i * PI / 12), deep / 2, 0.017, 0.02, 0.012, 0x8f5f34)
    for (let i = 0; i < 7; i++) N.ball(b - 0.09 + (i * 0.063) % 0.19, 0.555, deep / 2 - 0.05 + (i * 0.041) % 0.1, 0.045, 0.034, 0.04, cycle([0xf0ead8, 0xb8322e, 0x5f7f8f], i))
    N.box(l + 0.3, 0.5, deep / 2, 0.4, 0.12, 0.3, 0xb08a5a)
    N.cloth(N.crop('linen'), [[[l + 0.1, 0.564, deep / 2 - 0.15], [l + 0.5, 0.564, deep / 2 - 0.15]], [[l + 0.1, 0.564, deep / 2 + 0.155], [l + 0.5, 0.564, deep / 2 + 0.155]], [[l + 0.1, 0.49, deep / 2 + 0.158], [l + 0.5, 0.49, deep / 2 + 0.158]]], bright(1.15))
    N.cloth(N.crop('ribbon'), [[[l + 0.1, 0.512, deep / 2 + 0.16], [l + 0.5, 0.512, deep / 2 + 0.16]], [[l + 0.1, 0.48, deep / 2 + 0.16], [l + 0.5, 0.48, deep / 2 + 0.16]]], bright(1.2))
  }
  {
    // The writing desk with its two typewriters, and a dog asleep beneath.
    const l = t(desk.back), r = t(desk.front), mid = (l + r) / 2, deep = room.right - desk.left
    N.box(mid, 0.755, deep / 2, r - l, 0.04, deep, 0x4f3020)
    N.box(mid, 0.778, deep / 2, r - l - 0.14, 0.006, deep - 0.12, 0x2f5a94)
    N.box(mid, 0.69, deep - 0.03, r - l - 0.04, 0.1, 0.03, darkWood)
    for (const x of [l + 0.2, r - 0.2]) {
      N.box(x, 0.36, deep / 2, 0.36, 0.7, deep - 0.05, 0x40261a)
      for (let j = 0; j < 3; j++) N.art('drawer', x, 0.16 + j * 0.205, deep - 0.02, 0.31, 0.17, bright(1.5))
    }
    typewriter(N, l + 0.4, 0.782, 0.3)
    typewriter(N, r - 0.42, 0.782, 0.3, 0x2c3a34)
    N.rod(mid + 0.03, 0.86, 0.2, 0.04, 0.16, 0x9db7c9)
    for (let i = 0; i < 11; i++) { const a = i * 2.4; N.ball(mid + 0.03 + 0.07 * cos(a), 1.06 + 0.05 * sin(i * 1.7), 0.2 + 0.055 * sin(a), 0.028, 0.026, 0.028, i % 3 ? 0xa3232c : 0x5f8a3a) }
    for (let i = 0; i < 4; i++) N.rod(mid + 0.03, 0.98, 0.2, 0.004, 0.16, 0x4f7a34, 0.2 * cos(i * 1.6), 0.2 * sin(i * 1.6))
    const fur = 0xa8713c
    N.box(mid, 0.012, 0.32, 0.62, 0.02, 0.44, 0x5d4a63)
    N.ball(mid - 0.02, 0.1, 0.32, 0.21, 0.085, 0.14, fur)
    N.ball(mid - 0.2, 0.1, 0.38, 0.095, 0.072, 0.085, 0xb98148)
    N.ball(mid - 0.27, 0.075, 0.42, 0.06, 0.036, 0.042, 0xd9b684)
    N.ball(mid - 0.325, 0.082, 0.43, 0.012, 0.01, 0.014, 0x1b1412)
    for (const v of [0.31, 0.45]) N.ball(mid - 0.17, 0.125, v, 0.036, 0.05, 0.014, 0x7a4c24)
    N.ball(mid + 0.13, 0.055, 0.43, 0.13, 0.028, 0.03, 0xd9b684)
    for (const v of [0.4, 0.45]) N.ball(mid - 0.12, 0.04, v, 0.08, 0.022, 0.02, 0xe6cfa6)
    framed(N, 'costume1', l + 0.38, 1.66, 0.3, 0.385, 0x3b2a20)
    framed(N, 'costume2', l + 0.82, 1.66, 0.3, 0.385, 0x3b2a20)
  }
  {
    // Five suitcases, a hat box on top, and today's menu over them.
    const l = t(cases.back), r = t(cases.front), mid = (l + r) / 2, deep = room.right - cases.left
    let y = 0
    for (const [i, [w, h, c]] of [[0.66, 0.2, 0x6b3a24], [0.64, 0.17, 0x7d3422], [0.6, 0.19, 0x8a4a2a], [0.62, 0.16, 0x5b4632], [0.55, 0.15, 0x2f4d55]].entries()) {
      const s = 0.014 * sin(i * 4)
      N.box(mid + s, y + h / 2, deep / 2, w, h - 0.008, deep - 0.06 - 0.01 * i, c)
      N.art('case', mid + s, y + h / 2, deep - 0.028 - 0.005 * i, w, h - 0.01, new T.Color(c).multiplyScalar(1.7))
      for (const x of [-0.05, 0.05]) N.box(mid + s + x, y + h * 0.62, deep - 0.012, 0.014, 0.02, 0.03, 0x2a1b14)
      N.box(mid + s, y + h * 0.62, deep + 0.004, 0.12, 0.02, 0.014, 0x2a1b14)
      y += h
    }
    N.box(mid - 0.05, y + 0.06, deep / 2, 0.36, 0.12, 0.26, 0xe8e6de)
    cup(N, mid + 0.2, y, deep / 2)
    framed(N, 'menu', mid + 0.02, 1.72, 0.42, 0.56, 0x8a5f32)
  }
}
function typewriter(w, t, y, v, color = 0x202124) {
  w.box(t, y + 0.03, v, 0.33, 0.06, 0.34, color)
  w.box(t, y + 0.1, v - 0.06, 0.3, 0.1, 0.18, color)
  w.box(t, y + 0.13, v + 0.04, 0.2, 0.06, 0.05, color, -0.4)
  w.cloth(w.crop('keys'), [[[t - 0.14, y + 0.105, v + 0.05], [t + 0.14, y + 0.105, v + 0.05]], [[t - 0.14, y + 0.066, v + 0.175], [t + 0.14, y + 0.066, v + 0.175]]], bright(1.35), () => 1.2)
  w.rod(t, y + 0.185, v - 0.09, 0.027, 0.42, 0x2a2b2e, 0, PI / 2)
  for (const s of [-1, 1]) w.rod(t + s * 0.215, y + 0.185, v - 0.09, 0.024, 0.02, 0x0f0f10, 0, PI / 2)
  w.box(t, y + 0.215, v - 0.09, 0.36, 0.008, 0.012, chrome)
  w.box(t - 0.2, y + 0.2, v - 0.05, 0.012, 0.012, 0.12, chrome)
  w.box(t, y + 0.29, v - 0.115, 0.21, 0.2, 0.002, 0xf1ede0, 0.25)
  for (const s of [-1, 1]) w.rod(t + s * 0.07, y + 0.158, v + 0.0, 0.032, 0.01, 0x3a3b3e)
}

function southWall(kit, S) {
  const { t } = spans.left
  S.art('survey', t(2.3), 1.72, 0.012, 1.02, 1.39, bright(1.0))
  flex(S, t(3.35), 1.05)
  {
    // The dark door with a round window, in a white case.
    const l = t(-shut.right), r = t(-shut.left), mid = (l + r) / 2, long = r - l
    S.box(mid, shut.top / 2, 0.006, long, shut.top, 0.03, 0x37322f)
    for (const x of [l - 0.05, r + 0.05]) S.box(x, shut.top / 2, 0.02, 0.1, shut.top, 0.045, white)
    S.box(mid, shut.top + 0.055, 0.02, long + 0.2, 0.11, 0.045, white)
    S.rod(mid, 1.5, 0.024, 0.165, 0.022, 0x24211f, PI / 2)
    S.rod(mid, 1.5, 0.027, 0.13, 0.024, bright(0.4, 0.44, 0.46), PI / 2)
    for (const y of [0.35, 1.0]) S.box(mid, y, 0.024, long - 0.22, 0.012, 0.01, 0x24211f)
    S.box(l + 0.09, 1.02, 0.05, 0.12, 0.02, 0.02, 0x8d8468)
  }
  framed(S, 'costume0', t(5.55), 1.68, 0.36, 0.463, 0xd9d2c0)
  S.box(t(5.55), 1.2, 0.07, 0.26, 0.2, 0.13, 0x242528)
  // Aneroid in a wooden ring.
  S.rod(t(6.35), 1.72, 0.022, 0.085, 0.04, 0x5b3a24, PI / 2)
  S.rod(t(6.35), 1.72, 0.035, 0.06, 0.024, 0xf1ead6, PI / 2)
  S.box(t(6.35), 1.74, 0.049, 0.006, 0.045, 0.004, 0x1c1c1e, 0, 0.6)
  {
    // The carved sideboard in the corner.
    const l = t(buffet.front), r = t(buffet.back), mid = (l + r) / 2, long = r - l, deep = buffet.right - room.left
    S.box(mid, 0.45, deep / 2, long, 0.86, deep, 0x3b2216)
    S.box(mid, 0.05, deep / 2 + 0.01, long + 0.05, 0.1, deep + 0.03, 0x2c1910)
    S.box(mid, 0.9, deep / 2 + 0.01, long + 0.07, 0.05, deep + 0.04, 0x54321f)
    spread(l + 0.05, r - 0.05, 2, x => {
      S.art('carved', x, 0.39, deep + 0.004, long / 2 - 0.13, 0.52, bright(1.7))
      S.art('drawer', x, 0.76, deep + 0.004, long / 2 - 0.13, 0.16, bright(1.6))
    })
    S.box(mid, 1.72, 0.2, long - 0.06, 0.84, 0.4, 0x3b2216)
    for (const [y, a, h, v] of [[2.17, 0.1, 0.06, 0.52], [2.115, 0.03, 0.05, 0.47], [1.31, 0, 0.05, 0.43]]) S.box(mid, y, v / 2, long + a, h, v, 0x4a2c1c)
    spread(l + 0.12, r - 0.12, 2, x => S.art('carved', x, 1.72, 0.404, long / 2 - 0.17, 0.7, bright(1.35)))
    for (const x of [l + 0.06, mid, r - 0.06]) {
      for (let y = 1.38; y < 2.08; y += 0.115) S.ball(x, y, 0.42, 0.03, 0.055, 0.03, 0x5b3622)
      if (x !== mid) for (const y of [0.99, 1.07, 1.15, 1.23]) S.ball(x, y, 0.37, 0.034, 0.045, 0.034, 0x5b3622)
    }
    S.box(mid, 1.1, 0.02, long - 0.1, 0.36, 0.02, 0x2c1910)
    // Teapots, a lilac basin, jars of tea and a stack of plates.
    const y = 0.926
    S.ball(l + 0.72, y + 0.07, 0.36, 0.17, 0.075, 0.13, 0xb58fc9)
    S.ball(l + 0.72, y + 0.12, 0.36, 0.15, 0.02, 0.112, 0xf3efe4)
    teapot(S, l + 0.3, y, 0.36, 0xb8322e, 1.05)
    for (let i = 0; i < 7; i++) S.rod(r - 0.24, y + 0.008 + i * 0.012, 0.36, 0.12 - 0.002 * i, 0.008, i % 2 ? 0xf6f4ec : 0xe6e3d6)
    for (const [k, c] of [0x7a5a2a, 0x5a6b34, 0x8a3a2a].entries()) { S.rod(l + 0.5 + k * 0.09, y + 0.06, 0.12, 0.037, 0.12, c); S.rod(l + 0.5 + k * 0.09, y + 0.128, 0.12, 0.039, 0.02, 0xc9a24a) }
  }
}
function westWall(kit, W) {
  const { t } = spans.back, { map, uv: [x, y, w, h] } = kit.print.crop('survey')
  W.art({ map, uv: [x + w, y, -w, h] }, t(2.12), 1.72, 0.012, 1.02, 1.39, bright(0.94))
  W.art('note0', t(1.05), 1.55, 0.012, 0.34, 0.208, bright(1))
  flex(W, t(2.86), 1.06, 2)
  {
    // The fridge, covered in magnets, then tea things on a small table.
    const m = t((fridge.left + fridge.right) / 2), wide = fridge.right - fridge.left - 0.03, deep = room.back - fridge.front
    W.box(m, 0.83, deep / 2, wide, 1.62, deep, bright(1.2, 1.2, 1.17))
    W.box(m, 1.18, deep + 0.002, wide - 0.004, 0.012, 0.006, 0x8f9496)
    for (const [y, h] of [[0.98, 0.26], [1.36, 0.2]]) W.box(m + 0.23, y, deep + 0.025, 0.022, h, 0.028, chrome)
    W.art('magnets', m - 0.05, 1.42, deep + 0.005, 0.27, 0.34, bright(1))
    W.box(m, 1.66, 0.3, 0.3, 0.03, 0.24, 0xe9c93a)
    for (const s of [-0.08, 0.03, 0.12]) W.rod(m + s, 1.72, 0.3, 0.036, 0.09, 0xf0ede2)
    const l = t(kettle.left), r = t(kettle.right), c = (l + r) / 2, d = room.back - kettle.front
    W.box(c, 0.88, d / 2, r - l, 0.035, d, 0x6a4a32)
    for (const x of [l + 0.03, r - 0.03]) for (const v of [0.05, d - 0.05]) W.box(x, 0.43, v, 0.035, 0.86, 0.035, 0x3f2c20)
    W.box(c, 0.3, d / 2, r - l - 0.1, 0.44, d - 0.14, 0x3a5f94)
    samovar(W, c, 0.898, 0.3)
  }
}
function samovar(w, t, y, v) {
  w.box(t, y + 0.012, v, 0.2, 0.024, 0.2, brass)
  w.rod(t, y + 0.05, v, 0.05, 0.07, 0xb58a30)
  w.ball(t, y + 0.2, v, 0.118, 0.145, 0.118, brass)
  w.rod(t, y + 0.33, v, 0.122, 0.018, 0xdab458)
  w.rod(t, y + 0.355, v, 0.085, 0.04, 0xb58a30)
  w.rod(t, y + 0.39, v, 0.058, 0.03, 0xdab458)
  teapot(w, t, y + 0.402, v, 0xf4f1e6, 0.8)
  for (const s of [-1, 1]) { w.rod(t + s * 0.145, y + 0.255, v, 0.009, 0.055, 0x3a2418, 0, PI / 2); w.ball(t + s * 0.168, y + 0.275, v, 0.012, 0.03, 0.012, 0x3a2418) }
  w.rod(t, y + 0.12, v + 0.15, 0.012, 0.09, 0xdab458, PI / 2)
  w.rod(t, y + 0.15, v + 0.17, 0.007, 0.055, 0xdab458)
  w.ball(t, y + 0.182, v + 0.17, 0.022, 0.007, 0.007, 0x3a2418)
}

// Pine chairs with a cross in the back. A quarter turn is never needed: they
// either face in from the road side or out from the hill side.
function chair({ box, cylinder }, x, d, angle) {
  const s = cos(angle), honey = 0xc78a48, deep = 0xa8703a
  box(x, 0.45, d, 0.42, 0.032, 0.41, honey)
  for (const a of [-0.18, 0.18]) {
    box(x + a, 0.22, d + s * 0.17, 0.036, 0.44, 0.036, deep)
    box(x + a, 0.46, d - s * 0.19, 0.034, 0.92, 0.034, deep)
  }
  box(x, 0.9, d - s * 0.195, 0.4, 0.075, 0.026, honey)
  box(x, 0.56, d - s * 0.192, 0.34, 0.03, 0.022, honey)
  for (const r of [-1, 1]) box(x, 0.715, d - s * 0.193, 0.024, 0.42, 0.018, honey, 0, 0, r * 0.88)
  box(x, 0.2, d, 0.36, 0.024, 0.02, deep)
}
function dining(kit) {
  const { box } = kit
  for (const table of tables) {
    const { left, right, front, back, cloth } = table, mid = (left + right) / 2, deep = (front + back) / 2, w = right - left, l = back - front
    if (cloth) {
      box(mid, 0.738, deep, w, 0.03, l, pine)
      for (const x of [left + 0.08, right - 0.08]) for (const d of [front + 0.08, back - 0.08]) box(x, 0.36, d, 0.06, 0.72, 0.06, 0xa8703a)
      // White linen, falling in soft folds at the edge.
      const { map, uv } = kit.print.crop('linen'), hang = (a, b) => 0.52 + 0.012 * sin(a * 21 + b * 13), out = 0.018
      kit.panel(map, [[left - 0.01, 0.757, back + 0.01], [right + 0.01, 0.757, back + 0.01], [right + 0.01, 0.757, front - 0.01], [left - 0.01, 0.757, front - 0.01]], uv, bright(1.32))
      const fall = (pts, nx, nd) => kit.sheet(map, [pts.map(([x, d]) => [x, 0.757, d]), pts.map(([x, d], i) => [x + nx * out * (1 + (i % 2)), 0.65, d + nd * out * (1 + (i % 2))]), pts.map(([x, d], i) => [x + nx * out * (1 + 1.4 * (i % 2)), hang(x, d), d + nd * out * (1 + 1.4 * (i % 2))])], { uv, color: bright(1.05), shade: (i, j) => (j % 2 ? 1.1 : 0.96) * 1.18 })
      const along = Array.from({ length: 25 }, (_, i) => left - 0.01 + i * (w + 0.02) / 24), across = Array.from({ length: 11 }, (_, i) => front - 0.01 + i * (l + 0.02) / 10)
      fall(along.map(x => [x, front - 0.01]), 0, -1)
      fall([...along].reverse().map(x => [x, back + 0.01]), 0, 1)
      fall([...across].reverse().map(d => [left - 0.01, d]), -1, 0)
      fall(across.map(d => [right + 0.01, d]), 1, 0)
    } else {
      for (let i = 0; i < 5; i++) box(mid, 0.735, front + (i + 0.5) * l / 5, w, 0.055, l / 5 - 0.004, i % 2 ? top : 0xcf9c58)
      for (const d of [front + 0.05, back - 0.05]) box(mid, 0.665, d, w - 0.12, 0.09, 0.035, pine)
      for (const x of [left + 0.09, right - 0.09]) {
        for (const d of [front + 0.07, back - 0.07]) box(x, 0.355, d, 0.09, 0.71, 0.09, 0xc08a4a)
        box(x, 0.15, deep, 0.06, 0.06, l - 0.16, 0xb07c40)
      }
    }
    for (const [x, d, a] of table.chairs) chair(kit, x, d, a)
  }
}
// Laid for whoever comes in, so help yourself: the hostess soon brings more.
// x and d are map directions of the room here.
function laid(kit) {
  const w = side(kit, 0, 0, 0, -1), y = 0.76
  const serve = (id, x, y, v, size, lay) => offered(kit, id, w.at(x, y, v), size, lay, { refill: 20, open: true })
  const drink = (id, x, y, v, color) => serve(id, x, y, v, [0.075, 0.11, 0.075], () => tumbler(w, x, y, v, color, 0.094))
  {
    const d = -tables[0].front - 0.4
    // The red pot with white spots, napkins in one glass and spoons in another.
    const ring = (r, h, x, z) => Array.from({ length: 13 }, (_, i) => [x + r * sin(i * PI / 6), h, z + r * cos(i * PI / 6)])
    w.cloth(w.crop('dots'), [ring(0.045, y + 0.13, 1.62, d), ring(0.078, y + 0.1, 1.62, d), ring(0.086, y + 0.06, 1.62, d), ring(0.06, y, 1.62, d)], bright(1.3))
    w.rod(1.62, y + 0.134, d, 0.047, 0.012, brass)
    for (const s of [-1, 1]) w.ball(1.62 + s * 0.095, y + 0.075, d, 0.008, 0.026, 0.008, steel)
    tumbler(w, 1.8, y, d + 0.02, 0xe8eeec, 0.1)
    for (const [a, b] of [[-0.3, 0.1], [0.24, -0.12], [0.02, 0.28]]) w.box(1.8 + a * 0.1, y + 0.13, d + 0.02 + b * 0.08, 0.075, 0.13, 0.003, 0xffffff, b, a)
    tumbler(w, 1.95, y, d - 0.03, 0xdbe4e2, 0.1)
    spoons(w, 1.95, y, d - 0.03)
    w.ball(1.42, y + 0.045, d - 0.05, 0.095, 0.045, 0.095, 0xa9cf9c)
    w.rod(1.42, y + 0.07, d - 0.05, 0.088, 0.006, 0xd9ecd0)
    for (const [x, v, id] of [[1.18, 0.2, 'plate0'], [2.2, 0.2, 'plate2'], [2.45, -0.18, 'plate0'], [1.05, -0.2, 'plate2']]) {
      dish(w, x, y, d + v, id, 0.125)
      w.rod(x + 0.17, y + 0.006, d + v, 0.004, 0.18, brass, PI / 2)
      w.ball(x + 0.17, y + 0.008, d + v - 0.1, 0.012, 0.003, 0.022, brass)
    }
    cup(w, 1.4, y, d + 0.22)
    drink('travyanoy', 2.0, y, d + 0.24, 0xb8791c)
    w.rod(2.3, y + 0.03, d - 0.04, 0.05, 0.05, 0xc79a68)
  }
  {
    // Kalitki in a ring, soup, and cranberry mors.
    const d = -(tables[1].front + tables[1].back) / 2, Y = 0.763
    w.rod(1.9, Y + 0.008, d, 0.19, 0.014, 0xf4f1e6)
    for (let i = 0; i < 7; i++) {
      const a = i * PI / 3, r = i < 6 ? 0.117 : 0
      const x = 1.9 + r * cos(a), v = d + r * sin(a)
      serve('kalitka', x, Y + 0.012, v, [0.115, 0.04, 0.095], () => {
        w.ball(x, Y + 0.026, v, 0.057, 0.013, 0.045, 0x8f5a2c)
        w.ball(x, Y + 0.032, v, 0.046, 0.0125, 0.034, 0xeccb84)
        for (let k = 0; k < 14; k++) w.ball(x + 0.052 * cos(k * PI / 7), Y + 0.034, v + 0.04 * sin(k * PI / 7), 0.0095, 0.0075, 0.0085, k % 2 ? 0xa56c36 : 0x7f4e27)
        for (let k = 0; k < 4; k++) w.ball(x + 0.022 * cos(k * 1.9 + i), Y + 0.0435, v + 0.016 * sin(k * 1.9 + i), 0.008, 0.0015, 0.006, 0xc98a36)
      })
    }
    for (const [x, v] of [[1.15, 0.17], [2.75, 0.17]]) {
      dish(w, x, Y, d + v, 'plate1', 0.12)
      serve('uha', x, Y + 0.012, d + v, [0.18, 0.075, 0.18], () => {
        w.ball(x, Y + 0.045, d + v, 0.088, 0.034, 0.088, 0xf6f4ec)
        w.rod(x, Y + 0.071, d + v, 0.081, 0.012, 0xfbf8ef)
        w.rod(x, Y + 0.0735, d + v, 0.073, 0.01, 0xd2a94e)
        for (let k = 0; k < 15; k++) {
          const a = k * 2.4, r = 0.062 * ((k + 0.5) / 15) ** 0.5
          w.ball(x + r * cos(a), Y + 0.078, d + v + r * sin(a), k % 3 ? 0.0075 : 0.012, 0.003, k % 3 ? 0.0075 : 0.008, [0xfaf3e4, 0xe8842c, 0x4c7a2c][k % 3])
        }
      })
      w.rod(x + 0.17, Y + 0.004, d + v, 0.004, 0.17, steel, PI / 2)
    }
    w.rod(2.35, Y + 0.09, d - 0.06, 0.055, 0.18, 0xb5283c)
    w.rod(2.35, Y + 0.2, d - 0.06, 0.05, 0.05, 0xdfe8e6)
    for (const [x, v] of [[1.42, 0.1], [2.5, 0.16], [1.55, -0.2]]) drink('mors', x, Y, d + v, 0xb8243a)
    w.box(1.2, Y + 0.012, d - 0.16, 0.34, 0.02, 0.2, 0xb98548)
    for (let i = 0; i < 6; i++) w.box(1.08 + i * 0.045, Y + 0.06, d - 0.16, 0.03, 0.085, 0.11, i % 2 ? 0x5a3520 : 0x6b4228, 0, 0.22)
  }
  {
    // Cream buns on a glass plate, a red tray and tea.
    const d = -(tables[2].front + tables[2].back) / 2, Y = 0.763
    w.rod(2.6, Y + 0.008, d, 0.18, 0.012, 0xdfe6df)
    for (let i = 0; i < 9; i++) {
      const a = i * PI / 3.5, r = i < 7 ? 0.118 : 0.04, x = 2.6 + r * cos(a), v = d + r * sin(a)
      serve('slivochnaya', x, Y + 0.012, v, [0.085, 0.07, 0.085], () => {
        w.ball(x, Y + 0.034, v, 0.042, 0.022, 0.042, 0xc07c38)
        for (let k = 0; k < 8; k++) w.ball(x + 0.029 * cos(k * PI / 4), Y + 0.05, v + 0.029 * sin(k * PI / 4), 0.0125, 0.01, 0.0125, 0xfffaf0)
        w.ball(x, Y + 0.062, v, 0.034, 0.014, 0.034, 0xd6924a)
      })
    }
    w.box(1.95, Y + 0.008, d - 0.02, 0.46, 0.014, 0.32, 0xc4262e)
    teapot(w, 1.9, Y + 0.016, d - 0.04, 0x3f6fa8, 1.1)
    cup(w, 2.1, Y + 0.016, d + 0.06)
    for (const [x, v] of [[1.25, 0.2], [2.25, 0.24]]) drink('travyanoy', x, Y, d + v, 0xb8791c)
    dish(w, 1.05, Y, d - 0.12, 'plate2', 0.12)
    for (const [x, v] of [[1.01, -0.14], [1.09, -0.14], [1.05, -0.07]]) serve('chernichnik', x, Y + 0.013, d + v, [0.078, 0.05, 0.078], () => {
      w.rod(x, Y + 0.026, d + v, 0.036, 0.024, 0xcf8f44)
      for (let k = 0; k < 17; k++) { const a = k * 2.4, r = 0.028 * ((k + 0.5) / 17) ** 0.5; w.ball(x + r * cos(a), Y + 0.0405, d + v + r * sin(a), 0.0062, 0.0055, 0.0062, k % 4 ? 0x343a78 : 0x5a63a8) }
    })
    w.rod(1.5, Y + 0.07, d - 0.18, 0.035, 0.14, 0xc9b28a)
    for (let i = 0; i < 9; i++) w.ball(1.5 + 0.06 * cos(i * 2.4), Y + 0.2 + 0.05 * sin(i * 1.3), d - 0.18 + 0.05 * sin(i * 2.4), 0.022, 0.022, 0.022, i % 3 ? 0xf6f3e4 : 0xf0c23a)
  }
}

export function* fitOut(kit, floor, glass) {
  const faces = Object.fromEntries(Object.entries(spans).map(([name, { make }]) => [name, make(kit)]))
  shellInside(kit, faces, floor)
  yield
  museum(kit, faces.front, glass)
  yield
  northWall(kit, faces.right, glass)
  yield
  southWall(kit, faces.left)
  westWall(kit, faces.back)
  yield
  dining(kit)
  yield
  laid(kit)
  yield
  for (const [x, d] of [[4.55, 1.55], [1.1, 1.5], [4.55, 4.4], [1.25, 4.1], [4.55, 7.3], [1.35, 6.6]]) lamp(kit, x, d)
  bunting(kit, [2.4, 2.42, room.front + 0.03], [6.3, 2.4, room.back - 0.03], 0.2)
  bunting(kit, [room.right - 0.03, 2.42, 0.9], [2.9, 2.42, room.back - 0.03], 0.24)
  shopkeeper(kit, kit.print, { position: hostess, skin: 0xffcfab, hair: 0x7a4a2c, apron: 0xd8c19a, shirt: 0xb5503f })
}
