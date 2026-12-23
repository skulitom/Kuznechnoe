import { furniture } from './flatPlan.js'

// The table end of the kitchen, after photographs and a plan by its owner: a
// long table with a corner couch around it, stools, plants and small pictures.
const white = 0xfffcf4, steel = 0xa9afaf, oak = 0x8a5936, cherry = 0x6a3520, umber = 0x4b2b1f
const { sin, cos, PI, hypot, atan2, max, min, abs, sign } = Math

// A wooden panel with a curved outline. It stands across the room at depth
// `at`, or along it at x = `at`. Each level is [height, from, to], top first.
export function plank({ sheet, glaze }, along, at, thick, levels, color) {
  const point = (u, y, v) => (along === 'x' ? [u, y, at + v] : [at + v, y, u])
  // Rows run to the right for someone facing that side.
  const flip = along === 'x' ? 1 : -1
  for (const s of [-1, 1]) sheet(glaze, levels.map(([y, a, b]) => (s * flip > 0 ? [b, a] : [a, b]).map(u => point(u, y, (s * thick) / 2))), { color })
  for (const [k, s] of [[1, -1], [2, 1]])
    sheet(glaze, levels.map(level => [-s, s].map(v => point(level[k], level[0], (v * flip * thick) / 2))), { color })
  const [[y, a, b]] = levels
  sheet(glaze, [[point(a, y, thick / 2), point(b, y, thick / 2)], [point(a, y, -thick / 2), point(b, y, -thick / 2)]], { color })
}
// Smooth values between a few [height, from, to] stops, listed from the top.
const curve = (stops, n = 5) => [stops[0], ...stops.slice(1).flatMap((stop, i) => Array.from({ length: n }, (_, k) => {
  const t = (k + 1) / n, f = t * t * (3 - 2 * t)
  return stop.map((v, j) => stops[i][j] + (v - stops[i][j]) * (j ? f : t))
}))]

// Cloth over a table top. The overhang falls straight at the sides and
// gathers to a point at each corner, with an even print all over.
function cover({ sheet, print }, key, x, y, d, w, l, drop, size) {
  const [map, uv] = print(key)
  const stops = n => {
    const whole = n + 2 * drop, inner = 6
    return [...new Set([0, drop / 2, drop, ...Array.from({ length: inner }, (_, i) => drop + (n * (i + 1)) / inner), whole - drop / 2, whole,
      ...(size ? Array.from({ length: Math.floor(whole / size) }, (_, i) => (i + 1) * size) : [])].map(v => +v.toFixed(5)))]
      .sort((a, b) => a - b).map(v => v - whole / 2)
  }
  const over = (u, n) => max(0, abs(u) - n / 2)
  sheet(map, stops(l).reverse().map(v => stops(w).map(u => {
    const a = over(u, w), b = over(v, l), r = hypot(a, b)
    if (r < 1e-6) return [x + u, y, d + v]
    const turn = a && b ? sin(2 * atan2(b, a)) : 0, wave = a && b ? 0 : 0.006 * sin((a ? v : u) * 21) * (r / drop)
    // Both sides of a corner share one fold, which stands out diagonally.
    const out = 0.007 + r * (0.06 + 0.3 * turn) + wave, fall = r * cos(0.38 * turn)
    const p = a && b ? 0.3 + 0.7 * (a / r) : a ? 1 : 0, q = a && b ? 0.3 + 0.7 * (b / r) : b ? 1 : 0
    return [x + (a ? sign(u) * (w / 2 + out * p) : u), y - fall, d + (b ? sign(v) * (l / 2 + out * q) : v)]
  })), { uv, size })
}

function table(kit) {
  const { box, lathe, oval, rod, cylinder } = kit
  const [l, a, r, b] = furniture.table, x = (l + r) / 2, d = (a + b) / 2, w = r - l, long = b - a
  // Dark trestles, narrow at the waist, joined by a rail.
  for (const z of [a + 0.13, b - 0.17]) {
    plank(kit, 'x', z, 0.034, curve([[0.72, x - 0.25, x + 0.25], [0.62, x - 0.2, x + 0.2], [0.4, x - 0.11, x + 0.11], [0.2, x - 0.17, x + 0.17], [0.06, x - 0.25, x + 0.25], [0, x - 0.25, x + 0.25]]), umber)
  }
  box(x, 0.31, d, 0.034, 0.1, long - 0.3, umber)
  box(x, 0.735, d, w - 0.016, 0.03, long - 0.016, 0x9b6a42)
  cover(kit, 'checks', x, 0.7525, d, w, long, 0.2, 0.4)
  cover(kit, 'clouds', x, 0.7575, d, w + 0.004, long + 0.004, 0.026, 0.5)

  // At the window end: three tiers of fruit, a carafe, the porcelain teapot
  // and sugar bowl. Then white bowls, biscuits and the striped mug.
  const top = 0.758
  const [fx, fd] = [x + 0.17, d - 0.2]
  cylinder(fx, top + 0.17, fd, 0.005, 0.34, steel)
  for (const [h, q, n, reach, list] of [[0.022, 0.125, 5, 0.078, [0xe8892a, 0xf0a030]], [0.145, 0.1, 4, 0.056, [0xf2bd33, 0xe9a52c]], [0.26, 0.082, 3, 0.043, [0xb8382a, 0xc9552f, 0xd98a3a]]]) {
    lathe(fx, top + h, fd, [[q, 0.012], [q - 0.012, 0.003], [0, 0]], 0xf0ede6, { segments: 22 })
    for (let i = 0; i < n; i++) oval(fx + reach * cos(i * 6.283 / n + h * 9), top + h + 0.038, fd + reach * sin(i * 6.283 / n + h * 9), 0.036, 0.034, 0.036, list[i % list.length])
  }
  oval(fx, top + 0.35, fd, 0.012, 0.012, 0.012, steel)
  const [cx, cd] = [x - 0.03, d - 0.36]
  lathe(cx, top, cd, [[0.036, 0.27], [0.024, 0.225], [0.03, 0.19], [0.062, 0.1], [0.064, 0.05], [0.05, 0]], 0xd9e8ec, { glass: true })
  lathe(cx, top, cd, [[0.038, 0.276], [0.038, 0.262]], 0x3a3a38)
  const posy = (u, y, v, r) => { for (let i = 0; i < 8; i++) oval(u + r * sin(i * 0.8), y + 0.011 * (i % 3 - 1), v + r * cos(i * 0.8), 0.011, 0.009, 0.011, [0xc65b6a, 0x7c9a57, 0x8d6aa0][i % 3]) }
  const [tx, td] = [x - 0.02, d - 0.18], china = 0xf5f1e6
  lathe(tx, top, td, [[0, 0.155], [0.012, 0.15], [0.01, 0.135], [0.04, 0.125], [0.075, 0.08], [0.066, 0.025], [0.045, 0]], china)
  rod(tx - 0.07, top + 0.055, td, -0.06, 0.06, 0, 0.012, china)
  rod(tx + 0.065, top + 0.1, td, 0.04, -0.03, 0, 0.007, china)
  rod(tx + 0.105, top + 0.07, td, -0.035, -0.035, 0, 0.007, china)
  posy(tx, top + 0.078, td, 0.073)
  const [ux, ud] = [x + 0.09, d - 0.02]
  lathe(ux, top, ud, [[0, 0.115], [0.01, 0.11], [0.008, 0.1], [0.034, 0.09], [0.052, 0.055], [0.046, 0.018], [0.034, 0]], china)
  posy(ux, top + 0.054, ud, 0.05)
  const [mx, md] = [x - 0.2, d - 0.05]
  lathe(mx, top, md, [[0.039, 0.095], [0.038, 0.04], [0.032, 0]], 0x2c4a78)
  for (const y of [0.018, 0.037, 0.056, 0.075]) lathe(mx, top + y, md, [[0.0398, 0.0045], [0.0392, 0]], 0xe9edf0)
  lathe(mx, top + 0.082, md, [[0.037, 0], [0, 0]], 0x5a3018)
  rod(mx - 0.037, top + 0.074, md, -0.026, -0.008, 0, 0.006, 0x2c4a78)
  rod(mx - 0.063, top + 0.066, md, 0.026, -0.036, 0, 0.006, 0x2c4a78)
  for (const [u, v, k] of [[x - 0.2, d - 0.28, 1], [x + 0.2, d + 0.08, 0.86]]) lathe(u, top, v, [[0.062 * k, 0.042], [0.057 * k, 0.042], [0.032 * k, 0.008], [0, 0.006]], 0xf6f5f0)
  const [bx, bd] = [x - 0.04, d + 0.2]
  lathe(bx, top, bd, [[0.095, 0.02], [0.06, 0.004], [0, 0.004]], 0xeef1f0)
  for (let i = 0; i < 6; i++) oval(bx + 0.042 * cos(i * 1.05), top + 0.018 + 0.006 * (i % 2), bd + 0.042 * sin(i * 1.05), 0.026, 0.009, 0.026, i % 2 ? 0xc98b4a : 0xa4632f)
}

// Brown suede couch around the corner, its back cut across the corner itself.
function couch(kit) {
  const { box, sheet, print, pad, lathe, oval, glaze } = kit
  const [seat, end, wall, near] = furniture.bench, [far, , , front] = furniture.windowBench
  const high = 0.875, thick = 0.075, cut = 0.32
  // Closed boxes below, a hand's width behind the seat's edge.
  for (const [a, b, c, e] of [[seat + 0.05, end + 0.02, wall - 0.02, near - 0.05], [far + 0.05, end + 0.02, seat + 0.05, front - 0.05]]) {
    box((a + c) / 2, 0.225, (b + e) / 2, c - a, 0.33, e - b, cherry)
    box((a + c) / 2, 0.03, (b + e) / 2, c - a - 0.05, 0.06, e - b - 0.05, 0x33180f)
  }
  pad('suede', (seat + wall) / 2 - 0.01, 0.395, (end + near) / 2 + 0.01, wall - seat - 0.02, near - end - 0.05, 0.075, { skirt: 0.055, turn: true })
  pad('suede', (far + seat) / 2 + 0.02, 0.395, (end + front) / 2, seat - far - 0.01, front - end, 0.075, { skirt: 0.055 })

  // Padded backs, rolled over at the top, one along each side and one across
  // the corner. `part` picks a stretch of the cloth.
  const [cloth, [u, v, w, h]] = print('suede')
  const roll = [[0.012, 0.44], [0.062, 0.5], [0.075, 0.6], [0.073, 0.72], [0.06, 0.815], [0.03, 0.862], [-0.012, 0.876], [-0.03, 0.85], [-0.03, 0.44]].reverse()
  const back = ([x, d], [X, D], from, to) => {
    const length = hypot(X - x, D - d), ax = (X - x) / length, ad = (D - d) / length, n = 14
    sheet(cloth, roll.map(([out, y]) => Array.from({ length: n + 1 }, (_, j) => {
      const q = j / n, e = 1 - abs(2 * q - 1) ** 9, o = out > 0 ? out * (0.45 + 0.55 * e) : out
      return [x + ax * length * q - ad * o, y - 0.012 * (1 - e), d + ad * length * q + ax * o]
    })), { uv: [u + w * from, v, w * (to - from), h] })
  }
  const line = wall - 0.045, sill = end + 0.045
  // Left to right for someone facing each back.
  back([line, near - 0.03], [line, end + cut + 0.02], 0, 0.62)
  back([line, end + cut], [wall - cut, sill], 0.6, 1)
  back([wall - cut - 0.02, sill], [far + 0.03, sill], 0.3, 1)
  box(wall - 0.012, 0.64, (near + end + cut) / 2, 0.018, 0.44, near - end - cut - 0.02, cherry)
  box((far + wall - cut) / 2, 0.64, end + 0.012, wall - cut - far - 0.02, 0.44, 0.018, cherry)

  // Shaped ends, high at the back and rounded down to the seat.
  const shape = (at, s) => curve([[high + 0.025, at + s * 0.01, at + s * 0.1], [0.8, at, at + s * 0.12], [0.6, at, at + s * 0.16], [0.49, at, at + s * 0.32], [0.43, at, at + s * 0.44], [0.12, at, at + s * 0.41], [0, at, at + s * 0.43]])
  plank(kit, 'x', near - 0.012, 0.024, shape(wall - 0.004, -1).map(([y, a, b]) => [y, b, a]), 0x5b2c1a)
  plank(kit, 'd', far + 0.012, 0.024, shape(end + 0.004, 1), 0x5b2c1a)

  // A small shelf fills the corner behind the back, with some cut glass.
  const y = high - 0.005, point = (a, b) => [a, y, b]
  sheet(glaze, [[point(wall - 0.002, end + 0.004), point(wall - cut + 0.03, end + 0.004)], [point(wall - 0.002, end + cut - 0.03), point(wall - cut / 2 + 0.01, end + cut / 2 - 0.01)]], { color: 0x8a4c2c })
  lathe(wall - 0.08, y, end + 0.09, [[0.044, 0.07], [0.034, 0.03], [0.012, 0.022], [0.012, 0.012], [0.03, 0]], 0xe3eef0, { glass: true })
  lathe(wall - 0.055, y, end + 0.19, [[0.012, 0.13], [0.01, 0.1], [0.026, 0.07], [0.028, 0]], 0xe9f0ee, { glass: true, segments: 14 })
  lathe(wall - 0.18, y, end + 0.05, [[0.026, 0.06], [0.024, 0]], 0xf2ece0, { segments: 14 })
  oval(wall - 0.18, y + 0.062, end + 0.05, 0.018, 0.012, 0.018, 0xd9b36a)

  // The tea towel over the window end, longer in front.
  const [towel, sheen] = print('lozenge')
  const hang = [[-0.052, 0.72], [-0.05, 0.84], [-0.03, 0.892], [0.0, 0.902], [0.05, 0.886], [0.098, 0.82], [0.112, 0.7], [0.115, 0.585]]
  sheet(towel, hang.map(([out, q]) => Array.from({ length: 9 }, (_, j) => [far + 0.27 - 0.29 * j / 8, q - (out > 0.09 ? 0.02 * sin(j * 1.1) : 0), sill + out + 0.006 * sin(j * 1.7)])), { uv: sheen })
}

function stools(kit) {
  const { box, rod, pad, lathe } = kit
  // White stools with splayed, tapering legs.
  for (const key of ['kitchenStool', 'windowStool']) {
    const [l, a, r, b] = furniture[key], x = (l + r) / 2, d = (a + b) / 2, k = (r - l) / 2 - 0.055
    box(x, 0.452, d, r - l, 0.022, b - a, white)
    box(x, 0.425, d, r - l - 0.06, 0.036, b - a - 0.06, 0xe9e5da)
    for (const s of [-1, 1]) for (const q of [-1, 1]) {
      rod(x + s * k, 0.44, d + q * k, s * 0.028, -0.24, q * 0.028, 0.0175, 0xf1eee4)
      rod(x + s * (k + 0.028), 0.2, d + q * (k + 0.028), s * 0.022, -0.2, q * 0.022, 0.0135, 0xf1eee4)
    }
  }
  // Washing liquid put away under the one by the window.
  const [l, a, r, b] = furniture.windowStool, x = (l + r) / 2 + 0.02, d = (a + b) / 2 - 0.03
  lathe(x, 0, d, [[0.02, 0.215], [0.026, 0.2], [0.062, 0.165], [0.068, 0.12], [0.068, 0.02], [0.06, 0]], 0xeef0f0, { stretch: 0.62, segments: 18 })
  lathe(x, 0.2, d, [[0, 0.056], [0.024, 0.054], [0.027, 0]], 0xe0572c, { segments: 14 })
  box(x, 0.095, d + 0.043, 0.075, 0.075, 0.003, 0x4f86b5)

  // The low bench of the same set, pushed under the long side of the table.
  const [p, f, q, n] = furniture.trestle, mid = (p + q) / 2
  pad('plush', mid, 0.41, (f + n) / 2, q - p, n - f, 0.055, { skirt: 0.045, turn: true, tint: 0x8a5a45 })
  box(mid, 0.38, (f + n) / 2, q - p - 0.05, 0.03, n - f - 0.05, umber)
  for (const z of [f + 0.09, n - 0.09])
    plank(kit, 'x', z, 0.03, curve([[0.38, mid - 0.12, mid + 0.12], [0.3, mid - 0.1, mid + 0.1], [0.19, mid - 0.065, mid + 0.065], [0.08, mid - 0.11, mid + 0.11], [0, mid - 0.14, mid + 0.14]]), umber)
  box(mid, 0.2, (f + n) / 2, 0.028, 0.08, n - f - 0.2, umber)
}

// A leafy twig that starts at a point, heads along (out, up) at the given angle
// and bends down under its own weight. `keep` holds it off the walls.
function twig({ sheet, print }, key, [x, y, d], angle, { long, wide, up = 0, droop = 0, roll = 0, tint, keep = p => p }) {
  const [map, uv] = print(key), c = cos(angle), s = sin(angle), n = 6
  const rows = [-0.5, 0, 0.5].map(v => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, bend = up - droop * t, run = long * t
    // Travelled distance along a curve that keeps bending down.
    const out = run * cos((up + bend) / 2), rise = run * sin((up + bend) / 2)
    const side = v * wide, lift = abs(v) * -0.12 * wide
    return keep([x + out * c - side * s * cos(roll), y + rise + side * sin(roll) + lift, d + out * s + side * c * cos(roll)])
  }))
  sheet(map, rows, { uv, color: tint, shade: () => 1.12 })
}

function greenery(kit) {
  const { lathe, board, box, rod, tube, cylinder } = kit
  let seed = 11
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const wall = 3.193
  // The ficus grows from the floor to the ceiling between the door and the
  // couch, in a brown pot, with two white boards put away behind it.
  const [p, q, u, v] = furniture.climber, px = (p + u) / 2, pd = (q + v) / 2
  lathe(px, 0, pd, [[0.128, 0.235], [0.14, 0.23], [0.142, 0.2], [0.13, 0.19], [0.1, 0]], 0x7a4a2e)
  for (const y of [0.05, 0.1, 0.15]) lathe(px, y, pd, [[0.1105 + y * 0.158, 0.008], [0.1085 + y * 0.158, 0]], 0x5a331f)
  board(px, 0.212, pd, 0.127, 0.127, 0.01, 0x35261c)
  const stem = (k, t) => [px + 0.02 * k + 0.03 * sin(t * 5 + k * 2) * t, 0.21 + (2.3 - 0.35 * k) * t, pd - 0.02 * k + 0.035 * sin(t * 4 + k * 3) * t]
  for (const k of [0, 1, 2]) tube(Array.from({ length: 9 }, (_, i) => stem(k, i / 8)), 0.0125 - 0.003 * k, [0x86684a, 0x7d6142, 0x8c7352][k], { segments: 6 })
  const inside = ([x, y, d]) => [min(3.182, max(2.78, x)), min(2.62, max(0.3, y)), min(-3.225, max(-4.1, d))]
  for (let i = 0; i < 84; i++) {
    const t = 0.2 + 0.79 * (i + rand()) / 84, long = (0.26 + 0.13 * rand()) * (1.1 - 0.35 * t)
    twig(kit, 'sprig', stem(i % 3, min(1, t * (1 + 0.12 * (i % 3)))), i * 2.4 + rand(), { long, wide: long * 0.72, up: 0.7 - 0.5 * rand(), droop: 1.7 + 0.7 * rand(), roll: 0.5 * (rand() - 0.5),
      tint: [0xffffff, 0xe6efd8, 0xf6ffe6, 0xd3dfc6][i % 4], keep: inside })
  }
  box(3.176, 0.3, pd - 0.15, 0.012, 0.6, 0.26, 0xf4f1e8, 0, 0, 0.035)
  box(3.17, 0.24, pd + 0.1, 0.012, 0.48, 0.24, 0xe9e6dc, 0, 0, 0.04)
  for (const [x, d, h] of [[3.11, -3.9, 0.2], [3.05, -3.98, 0.15]]) {
    lathe(x, 0, d, [[0.011, h], [0.012, h - 0.03], [0.031, h - 0.075], [0.032, 0.01], [0.027, 0]], 0xb9d6e4, { glass: true, segments: 14 })
    cylinder(x, h + 0.005, d, 0.013, 0.018, 0x2f6fb0)
  }

  // A feathery asparagus trails from a high shelf by the window.
  const d = -4.97, y = 1.86
  box(wall - 0.09, y, d, 0.18, 0.018, 0.3, 0xe7e2d4)
  for (const s of [-1, 1]) {
    box(wall - 0.006, y - 0.05, d + s * 0.1, 0.008, 0.1, 0.016, steel)
    rod(wall - 0.012, y - 0.09, d + s * 0.1, -0.12, 0.08, 0, 0.004, steel)
  }
  lathe(wall - 0.1, y + 0.009, d, [[0.062, 0.1], [0.066, 0.09], [0.047, 0]], 0xa35c3b)
  // Most fronds hang into the room, a few stand up behind them.
  for (let i = 0; i < 24; i++) {
    const back = i % 6 === 5, a = PI + (back ? 2.6 : 1.5) * (rand() - 0.5) * 1.3
    twig(kit, 'frond', [wall - 0.1 + 0.03 * cos(a), y + 0.1, d + 0.04 * sin(a)], a, { long: (back ? 0.17 : 0.24) + 0.24 * rand(), wide: 0.1 + 0.05 * rand(), up: back ? 1.4 : 0.85 - 0.5 * rand(), droop: back ? 1.3 : 2.5 + 0.6 * rand(),
      roll: 0.7 * (rand() - 0.5), tint: [0xffffff, 0xeef4de, 0xdfe9cc][i % 3], keep: ([x, h, z]) => [min(wall - 0.008, x), h, max(-5.13, z)] })
  }
  // Heating pipe in the corner and an old aerial lead down the wall.
  cylinder(3.085, 1.34, -5.285, 0.021, 2.66, 0xf1ecdd)
  for (const q of [0.95, 2.3]) box(3.085, q, -5.3, 0.06, 0.02, 0.05, 0xe4decd)
  tube([[wall - 0.005, 1.86, -4.79], [wall - 0.006, 1.62, -4.815], [wall - 0.006, 1.3, -4.83], [wall - 0.006, 1.05, -4.87], [wall - 0.006, 0.88, -4.88]], 0.0035, 0x2f2c28, { segments: 5 })
}

function pictures(kit) {
  const { box, face, cylinder, rod } = kit
  const wall = 3.193
  const picture = (key, y, d, w, h, c) => {
    box(wall - 0.009, y, d, 0.022, h + 0.05, w + 0.05, c)
    face(key, wall - 0.0215, y, d, w, h, -1, 0)
  }
  // From the door to the window: a paper face, a lane and a stand of pines.
  face('poppet', wall - 0.002, 1.67, -4.04, 0.21, 0.42, -1, 0)
  picture('lane', 1.83, -4.34, 0.32, 0.235, 0xb48a4c)
  picture('pines', 1.5, -4.62, 0.31, 0.225, oak)
  // A double socket above the end of the couch.
  box(wall - 0.008, 1.02, -4.2, 0.018, 0.078, 0.145, 0xf0ead8)
  for (const s of [-1, 1]) {
    cylinder(wall - 0.0185, 1.02, -4.2 + s * 0.034, 0.027, 0.004, 0xd9d1bc, 0, PI / 2)
    for (const q of [-1, 1]) cylinder(wall - 0.021, 1.02, -4.2 + s * 0.034 + q * 0.009, 0.003, 0.003, 0x2c2829, 0, PI / 2)
  }
  cylinder(wall - 0.034, 1.02, -4.166, 0.019, 0.03, 0xf4efe2, 0, PI / 2)
  rod(wall - 0.042, 1.015, -4.166, 0, -0.14, -0.012, 0.0035, 0xe8e2d2)

  // Small sprigs on the wallpaper, left out behind the frames.
  const sprig = (x, y, d, nx, nd) => kit.label(kit.sheer, x, y, d, 0.046, 0.092, nx, nd, kit.print('motif')[1])
  const framed = [[1.67, -4.04, 0.16, 0.29], [1.83, -4.34, 0.24, 0.21], [1.5, -4.62, 0.23, 0.2], [1.02, -4.2, 0.12, 0.1]]
  for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) {
    const z = -5.2 + i * 0.26 + (j % 2) * 0.13, y = 1.02 + j * 0.27
    if (z < -3.3 && framed.every(([q, d, w, h]) => abs(z - d) > w || abs(y - q) > h)) sprig(wall + 0.001, y, z, -1, 0)
  }
  // By the door, clear of the cooker's tiles and shelf.
  for (let j = 0; j < 6; j++) for (let i = 0; i < 2; i++) {
    const u = 1.76 + i * 0.2 + (j % 2) * 0.1, y = 1.02 + j * 0.27
    if (u < 2.03) sprig(u, y, -3.2125, 0, -1)
  }
  for (const [x, y] of [[0.42, 1.9], [0.72, 1.78], [0.6, 2.2], [0.94, 2.4]]) sprig(x, y, -3.2125, 0, -1)
  for (const [x, y] of [[0.6, 1.4], [0.68, 1.85], [2.86, 1.5], [2.92, 2.2], [2.9, 1.15]]) sprig(x, y, -5.3125, 0, 1)
}

export function dining(kit) {
  table(kit)
  couch(kit)
  stools(kit)
  greenery(kit)
  pictures(kit)
}
