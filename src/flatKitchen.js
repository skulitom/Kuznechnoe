import { dining } from './flatDining.js'
import { cartonAt, flatHeight as H, furniture, loft, openings, ovenPull, panHandle, rooms } from './flatPlan.js'

const enamel = 0xfff7df, cream = 0xf1e9d2, brass = 0xcf9a52, iron = 0x2c2829, cherry = 0x8d4220, dark = 0x542411,
  steel = 0xa9afaf, white = 0xfffcf4
const half = Math.PI / 2
const magnets = [0x813131, 0x52796d, 0xecc281, 0x395272, 0xc9743a, 0xe6ddc2, 0xac6c39, 0xd64c3f, 0x4f9ac2]

// Cherry fronts face across the room. Doors are arched, drawers are plain.
export function fronts({ box, face, rod }) {
  const bow = (x, y, d, tall, length) => {
    const [dy, dd] = tall ? [length / 2, 0] : [0, length / 2]
    for (const s of [-1, 1]) {
      rod(x, y + s * dy, d + s * dd, 0.028, -s * dy * 0.35, -s * dd * 0.35, 0.0055, brass)
      rod(x + 0.028, y + s * dy * 0.65, d + s * dd * 0.65, 0, -s * dy * 0.65, -s * dd * 0.65, 0.0065, brass)
    }
  }
  return {
    // `grip` is the side of the handle along d, low or high on the door.
    door(x, y, d, h, w, grip, high) {
      box(x, y, d, 0.022, h, w - 0.005, cherry)
      face('arch', x + 0.0115, y, d, w - 0.008, h - 0.004, 1, 0)
      bow(x + 0.011, y + (high ? h * 0.24 : -h * 0.24), d + grip * (w / 2 - 0.036), true, 0.13)
    },
    drawer(x, y, d, h, w) {
      box(x, y, d, 0.022, h, w - 0.005, cherry)
      face('cherry', x + 0.0115, y, d, w - 0.012, h - 0.008, 1, 0)
      bow(x + 0.011, y, d, false, 0.13)
    },
  }
}

// Points round a rounded rectangle, from an ellipse (2) to nearly square.
const ring = (a, b, power, n = 32) => Array.from({ length: n + 1 }, (_, i) => {
  const t = (i / n) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t)
  return [a * Math.sign(c) * Math.abs(c) ** (2 / power), b * Math.sign(s) * Math.abs(s) ** (2 / power)]
})
// Pressed trays and sinks. Each ring is [half x, half d, height, corners], and
// the bowl inside may sit `back` from the middle.
function dish({ sheet, glaze }, x, y, d, rings, color, back = 0, tone) {
  sheet(glaze, rings.map(([a, b, h, power], i) => ring(a, b, power).map(([u, v]) => [x + (i > 3 ? back : 0) + u, y + h, d - v])), { color, closed: true, shade: tone && (i => tone[i]) })
}
// The same on an upright face that looks along +x.
function pane({ sheet, glaze }, x, y, d, rings, color, power) {
  sheet(glaze, rings.map(([a, b, h]) => ring(a, b, power).map(([u, v]) => [x + h, y + v, d + u])), { color, closed: true })
}

function refrigerator({ box, oval, cylinder, lathe, rod }) {
  const d = -4.958
  box(0.39, 0.934, d, 0.562, 1.85, 0.572, 0xe9e5d8)
  for (const [y, h] of [[0.303, 0.543], [1.211, 1.235]]) {
    box(0.686, y, d, 0.05, h, 0.564, enamel)
    box(0.722, y + (y > 1 ? -0.4 : 0.1), -4.71, 0.022, 0.2, 0.024, white)
  }
  let seed = 7
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 46; i++) {
    const y = 1.78 - Math.floor(i / 6) * 0.125 + 0.09 * rand(), z = -5.215 + (i % 6) * 0.08 + 0.055 * rand()
    if (z > -4.76 && y < 1.02) continue
    const c = magnets[Math.floor(rand() * 9)], w = 0.03 + 0.035 * rand(), h = 0.03 + 0.045 * rand(), tilt = 0.3 * (rand() - 0.5)
    if (i % 3) {
      box(0.714, y, z, 0.008, h, w, c, 0, tilt)
      box(0.719, y + h * 0.12, z, 0.004, h * 0.45, w * 0.72, magnets[Math.floor(rand() * 9)], 0, tilt)
    } else oval(0.715, y, z, 0.009, h * 0.5, w * 0.5, c)
  }
  // More of them round the side, above the washing machine.
  for (let i = 0; i < 20; i++) {
    const x = 0.578 + 0.105 * rand(), y = 1.8 - 0.043 * i + 0.02 * rand(), w = 0.026 + 0.03 * rand(), h = 0.034 + 0.05 * rand(), tilt = 0.4 * (rand() - 0.5)
    box(x, y, -4.669, w, h, 0.008, magnets[Math.floor(rand() * 9)], 0, 0, tilt)
    if (i % 2) box(x, y + h * 0.1, -4.664, w * 0.66, h * 0.44, 0.004, magnets[Math.floor(rand() * 9)], 0, 0, tilt)
  }
  // Paper towels, a doll and a stand of apples live on top.
  const top = 1.862
  lathe(0.46, top, -5.14, [[0.02, 0.24], [0.055, 0.24], [0.055, 0]], white)
  lathe(0.4, top, -4.86, [[0.012, 0.36], [0.012, 0.0]], brass, { segments: 8 })
  for (const [y, r] of [[0.015, 0.16], [0.16, 0.12], [0.29, 0.085]]) {
    lathe(0.4, top + y, -4.86, [[r, 0.028], [r * 0.92, 0], [0, 0]], 0xc9a56a)
    for (let i = 0; i < (r > 0.1 ? 5 : 3); i++)
      oval(0.4 + r * 0.55 * Math.cos(i * 1.257 + r * 30), top + y + 0.045, -4.86 + r * 0.55 * Math.sin(i * 1.257 + r * 30), 0.036, 0.034, 0.036, i % 3 ? 0xc93a2c : 0xd9b23c)
  }
  lathe(0.55, top, -4.72, [[0.02, 0.16], [0.032, 0.12], [0.022, 0.09], [0.055, 0]], 0x4f9a5c, { segments: 12 })
  oval(0.55, top + 0.2, -4.72, 0.034, 0.038, 0.032, 0xf0cbaa)
  oval(0.54, top + 0.215, -4.72, 0.04, 0.038, 0.038, 0x8c3b52)
  cylinder(0.39, 0.012, d, 0.02, 0.02, iron)
}

function laundry(kit) {
  const { box, cylinder, oval, lathe, rod } = kit
  const d = -4.37
  box(0.38, 0.437, d, 0.57, 0.874, 0.572, cream)
  box(0.668, 0.782, d, 0.012, 0.16, 0.564, 0xf7f0dc)
  box(0.668, 0.05, d, 0.012, 0.09, 0.564, 0xe3dbc4)
  for (const [x, r, c] of [[0.676, 0.206, 0xe8e0cb], [0.69, 0.186, 0xf6efdc], [0.704, 0.152, 0x59605f], [0.712, 0.142, 0x39464a]])
    cylinder(x, 0.41, d, r, 0.024, c, 0, half)
  oval(0.722, 0.44, d - 0.03, 0.006, 0.075, 0.05, 0x8ea3a6)
  box(0.722, 0.41, d + 0.178, 0.02, 0.09, 0.03, 0xe8e0cb)
  box(0.676, 0.79, d - 0.165, 0.006, 0.08, 0.17, 0xe5dcc5)
  for (const z of [d + 0.075, d + 0.19]) {
    cylinder(0.685, 0.79, z, 0.042, 0.03, 0xfaf5e6, 0, half)
    box(0.703, 0.79, z, 0.012, 0.074, 0.013, 0xd8cfb8)
  }
  for (let i = 0; i < 4; i++) box(0.678, 0.75, d - 0.03 + i * 0.022, 0.008, 0.014, 0.014, 0xcfc6b0)
  // A black tin tray painted with leaves: bananas, a glass bowl of oranges
  // and a rolled towel beside it.
  dish(kit, 0.45, 0.875, d - 0.05, [[0.172, 0.2, 0.024, 7], [0.165, 0.193, 0.026, 7], [0.155, 0.183, 0.006, 7], [0, 0, 0.005, 7]], 0x35241c)
  for (let i = 0; i < 26; i++) oval(0.45 + 0.14 * Math.sin(i * 2.4), 0.8815, d - 0.05 + 0.17 * Math.sin(i * 1.7 + 1), 0.022, 0.0012, 0.01, [0x4d5a34, 0x7a3a2a, 0x86683a][i % 3])
  lathe(0.41, 0.881, d + 0.045, [[0.095, 0.085], [0.09, 0.05], [0.06, 0.012], [0.04, 0]], 0xdfeaec, { glass: true, segments: 24 })
  for (let i = 0; i < 10; i++) {
    const up = i > 6 ? 0.06 : 0, r = i === 6 ? 0 : i > 6 ? 0.032 : 0.054
    oval(0.41 + r * Math.cos(i * 1.047), 0.93 + up, d + 0.045 + r * Math.sin(i * 1.047), 0.035, 0.034, 0.035, i % 4 ? 0xf08a1d : 0xe8741a)
  }
  // A hand of bananas: every finger bends away from the shared stalk.
  for (let i = 0; i < 4; i++) {
    const at = t => {
      const turn = 0.25 + i * 0.36 + 0.9 * t, r = 0.17 * t
      return [0.555 - r * Math.sin(turn) + 0.012 * i, 0.905 + 0.01 * i + 0.035 * Math.sin(t * Math.PI) * (0.4 + 0.2 * i), d - 0.21 + r * Math.cos(turn)]
    }
    kit.tube(Array.from({ length: 9 }, (_, k) => at(0.12 + 0.88 * k / 8)), 0.0165, [0xf2c935, 0xeabf2a, 0xf5d148, 0xe8b825][i], { segments: 7 })
    const [p, q] = [at(0), at(0.14)], tip = at(1)
    rod(...p, ...q.map((v, j) => v - p[j]), 0.0085, 0xa88f35)
    oval(...tip, 0.013, 0.013, 0.013, 0x6a4a24)
  }
  kit.sheet(kit.glaze, Array.from({ length: 8 }, (_, i) => Array.from({ length: 11 }, (_, j) => [0.31 + 0.3 * i / 7, 0.904 + 0.03 * Math.cos(j * 0.6283), d + 0.215 + 0.03 * Math.sin(j * 0.6283) + 0.006 * Math.sin(i)])), { color: 0xf0ebdc, closed: true })
  // Microwave on its wall brackets.
  const y = 1.39
  for (const z of [d - 0.2, d + 0.2]) box(0.33, y - 0.165, z, 0.36, 0.02, 0.03, white)
  box(0.34, y, d, 0.4, 0.31, 0.52, white)
  box(0.543, y, d, 0.012, 0.3, 0.51, white)
  pane(kit, 0.5505, y + 0.004, d - 0.082, [[0.156, 0.118, 0], [0.15, 0.112, 0.004], [0.144, 0.106, 0.002]], 0xe9e5da, 4.4)
  pane(kit, 0.5525, y + 0.004, d - 0.082, [[0.144, 0.106, 0], [0, 0, 0.001]], 0x1d1f21, 4.4)
  pane(kit, 0.554, y + 0.03, d - 0.1, [[0.09, 0.04, 0], [0, 0, 0]], 0x34383b, 3)
  box(0.553, y, d + 0.092, 0.012, 0.27, 0.008, 0xd9d5c9)
  box(0.551, y + 0.095, d + 0.172, 0.006, 0.04, 0.11, 0x18342a)
  box(0.555, y + 0.095, d + 0.172, 0.003, 0.018, 0.03, 0x4fd08c)
  for (let i = 0; i < 12; i++)
    box(0.551, y + 0.045 - Math.floor(i / 3) * 0.032, d + 0.138 + (i % 3) * 0.034, 0.005, 0.022, 0.027, i < 6 ? 0x7f9bc4 : 0xdfe3e6)
  box(0.553, y - 0.12, d + 0.172, 0.01, 0.026, 0.09, 0xe3dfd3)
  lathe(0.34, y + 0.156, d + 0.1, [[0.045, 0.06], [0.05, 0]], 0xa3834f, { segments: 14 })
}

function counter(kit) {
  const { box, face, cylinder, oval, lathe, rod, label, glass, cushion } = kit
  const { door } = fronts(kit)
  const b = furniture.kitchen[3], from = -4.08, mid = (from + b) / 2
  // The worktop and the carcass stop short of the sink bowl.
  const sink = -3.54
  // Leave the two drawer bays and the cupboard towards the washer hollow.
  // The moving fronts, trays and contents are fitted in kitchenStoreModel.
  const centre = (from + sink) / 2
  box(0.117, 0.47, centre, 0.029, 0.8, sink - from, 0x956444)
  for (const d of [from + 0.006, -3.803, sink - 0.006])
    box(0.383, 0.487, d, 0.503, 0.754, 0.012, 0xad7644)
  for (const y of [0.119, 0.688, 0.858])
    box(0.383, y, centre, 0.504, 0.018, sink - from - 0.024, 0x9b6237)
  box(0.383, 0.403, -3.675, 0.504, 0.551, 0.246, dark)
  box(0.37, 0.42, (sink + b) / 2, 0.535, 0.7, b - sink, dark)
  box(0.64, 0.82, (sink + b) / 2, 0.01, 0.12, b - sink, dark)
  box(0.36, 0.06, mid, 0.5, 0.1, b - from, 0x2f1a12)
  door(0.648, 0.4, -3.666, 0.57, 0.274, -1, true)
  door(0.648, 0.485, -3.38, 0.745, 0.295, -1, true)
  box(0.392, 0.888, (from + sink) / 2, 0.594, 0.042, sink - from, 0xd8c7a2)
  box(0.69, 0.888, (from + sink) / 2, 0.006, 0.036, sink - from, 0xb29b74)
  for (let i = 0; i < 70; i++)
    box(0.15 + 0.52 * ((i * 0.618) % 1), 0.9095, from + (sink - from) * ((i * 0.381 + 0.1) % 1), 0.008, 0.001, 0.006, i % 2 ? 0x9a8157 : 0xf0e6cb)
  // Two courses of dark tiles, running on behind the washing machine.
  for (let i = 0; i < 3; i++) face('greens', 0.1595, 1.245, b + 0.015 - (i + 0.5) * 0.48, 0.48, 0.655, 1, 0)

  // Wall units: a pair of plain doors, a glazed pair and one more by the wall.
  const each = 0.287, unit = i => -4.508 + i * each
  box(0.28, 1.95, -3.94, 0.28, 0.742, 1.435, dark)
  for (const [i, grip] of [[0, 1], [1, -1], [4, -1]]) door(0.431, 1.946, unit(i), 0.736, each, grip, false)
  for (const d of [unit(2), unit(3)]) {
    const inner = d < -3.8 ? 1 : -1
    box(0.422, 1.95, d, 0.006, 0.69, each - 0.008, 0xbdb4a4)
    // Plates, tumblers and tins stand right behind the panes.
    for (let i = 0; i < 6; i++) lathe(0.462, 1.628 + 0.012 * i, d + inner * 0.05, [[0.032, 0.008], [0.02, 0]], i % 3 ? 0xe9e5da : 0xb9c7cc, { segments: 12 })
    for (let i = 0; i < 4; i++) {
      const z = d - 0.087 + i * 0.058, c = [0xe9e2c8, 0x5b8a8e, 0xd9d4c4, 0xb5672f][(i + (inner > 0 ? 0 : 2)) % 4]
      lathe(0.455, 1.985, z, [[0.022, 0.12 + 0.03 * (i % 2)], [0.026, 0.1], [0.026, 0]], c, { segments: 12 })
    }
    for (let i = 0; i < 2; i++) lathe(0.458, 1.628, d - inner * (0.045 + i * 0.05), [[0.02, 0.09], [0.024, 0]], 0xdcebee, { glass: true, segments: 12 })
    for (const y of [1.6, 2.3]) box(0.489, y, d, 0.022, 0.05, each, cherry)
    for (const z of [d - 0.124, d + 0.124]) box(0.489, 1.95, z, 0.022, 0.75, 0.039, cherry)
    box(0.489, 1.95, d, 0.02, 0.66, 0.018, cherry)
    box(0.489, 1.97, d, 0.02, 0.018, 0.22, cherry)
    label(glass, 0.484, 1.95, d, 0.21, 0.65, 1, 0)
    for (const s of [-1, 1]) rod(0.5, 1.76 + s * 0.065, d + inner * 0.124, 0.028, -s * 0.024, 0, 0.0055, brass)
    rod(0.528, 1.72, d + inner * 0.124, 0, 0.08, 0, 0.0065, brass)
  }
  box(0.3, 2.335, -3.94, 0.34, 0.03, 1.47, cherry)

  // The end of the worktop is one pressed steel sink with an arched tap.
  const sx = 0.42, sd = -3.386
  dish(kit, sx, 0.9115, sd, [[0.278, 0.152, -0.04, 9], [0.278, 0.152, 0.006, 9], [0.27, 0.146, 0.008, 9], [0.262, 0.139, 0.003, 9], [0.176, 0.122, 0.003, 5], [0.168, 0.115, -0.001, 5], [0.158, 0.106, -0.1, 4.5], [0.13, 0.085, -0.124, 4], [0.03, 0.03, -0.128, 2], [0, 0, -0.128, 2]], steel, 0.03,
    [1, 1, 1.1, 0.9, 1, 1.12, 0.62, 0.72, 0.86, 0.8])
  lathe(sx + 0.03, 0.787, sd, [[0.02, 0.001], [0, 0.001]], 0x4c5252, { segments: 12 })
  lathe(sx + 0.05, 0.787, sd + 0.02, [[0.05, 0.02], [0.03, 0.004], [0, 0.003]], 0xf4f4f0)
  lathe(0.205, 0.918, sd, [[0.014, 0.05], [0.02, 0.04], [0.024, 0]], steel, { segments: 14 })
  for (let i = 0; i < 9; i++) {
    const p = (i / 9) * Math.PI, q = ((i + 1) / 9) * Math.PI, r = 0.075
    rod(0.205 + r - r * Math.cos(p), 1.1 + r * Math.sin(p), sd, r * (Math.cos(p) - Math.cos(q)), r * (Math.sin(q) - Math.sin(p)), 0, 0.009, 0xc3c9c9)
  }
  rod(0.205, 0.95, sd, 0, 0.15, 0, 0.0095, 0xc3c9c9)
  rod(0.355, 1.1, sd, 0, -0.03, 0, 0.009, 0xc3c9c9)
  for (const s of [-1, 1]) rod(0.205, 0.955, sd, 0.008, 0.018, s * 0.05, 0.008, 0xc3c9c9)
  // A sponge by the tap and a cloth over the front edge.
  box(0.2, 0.93, sd + 0.085, 0.05, 0.026, 0.075, 0xe2c23f, 0.2)
  box(0.62, 0.922, -3.275, 0.11, 0.006, 0.075, 0xd98a3a, 0.3)

  // Things hanging on the tiles, then the row along the back of the worktop.
  const wall = 0.166
  const hook = (d, y) => {
    lathe(wall + 0.004, y, d, [[0.006, 0.006], [0.02, 0], [0.006, -0.006]], 0xe9e4d4, { segments: 12 })
    oval(wall + 0.012, y - 0.006, d, 0.01, 0.007, 0.007, steel)
  }
  hook(-3.83, 1.46)
  rod(wall + 0.01, 1.37, -3.83, 0, 0.085, 0, 0.006, steel)
  for (const [x, r, c] of [[0.012, 0.098, steel], [0.034, 0.088, 0xc9cfcf], [0.05, 0.07, 0x6b7070], [0.057, 0.045, 0x4b4f50]])
    cylinder(wall + x, 1.29, -3.83, r, 0.018, c, 0, half)
  cushion('thistle', wall + 0.02, 1.16, -3.85, 0.13, 0.1, 0.03, 1, 0, { tint: 0xf5d83a })
  for (let i = 0; i < 8; i++) oval(wall + 0.034, 1.13 + 0.02 * (i % 4), -3.9 + 0.028 * Math.floor(i / 2) + 0.006 * (i % 2), 0.004, 0.007, 0.008, iron)
  hook(-3.5, 1.47)
  rod(wall + 0.01, 1.22, -3.5, 0, 0.23, 0, 0.008, 0xe0592a)
  lathe(wall + 0.018, 1.17, -3.5, [[0.016, 0.06], [0.026, 0.05], [0.028, 0]], 0xe9e4d4, { segments: 12 })
  // Floral board, hand blender, filter jug, bowl and detergent. The kettle
  // between them can be used, and is in teaView.js.
  box(wall + 0.02, 1.08, -4.04, 0.016, 0.31, 0.2, 0xd99a62, 0, 0, -0.06)
  face('roses', wall + 0.034, 1.08, -4.04, 0.185, 0.3, 1, 0)
  const top = 0.91
  lathe(0.24, top, -3.76, [[0.016, 0.34], [0.024, 0.32], [0.025, 0.2], [0.014, 0.17]], 0xf3f1ec, { segments: 14 })
  lathe(0.24, top, -3.76, [[0.0245, 0.27], [0.0275, 0.262], [0.0275, 0.232], [0.0245, 0.226]], 0x8c1f2b, { segments: 14 })
  lathe(0.24, top, -3.76, [[0.012, 0.17], [0.012, 0.03], [0.028, 0.02], [0.028, 0]], steel, { segments: 14 })
  lathe(0.26, top, -3.61, [[0.063, 0.2], [0.056, 0]], 0xbfd3da, { glass: true })
  lathe(0.26, top, -3.61, [[0, 0.225], [0.062, 0.222], [0.066, 0.2]], 0x24325c)
  lathe(0.262, top, -3.61, [[0.036, 0.19], [0.03, 0.1], [0.02, 0.09]], 0x34437a, { segments: 14 })
  lathe(0.47, top, -3.69, [[0.096, 0.075], [0.09, 0.05], [0.05, 0.008], [0.05, 0]], 0x54b53a)
  lathe(0.47, top + 0.012, -3.69, [[0.09, 0.06], [0.045, 0.004], [0, 0.002]], 0x3f9429)
  // A drainer under the bowl with ladles and forks, and a glass board in front.
  dish(kit, 0.47, top, -3.7, [[0.128, 0.14, 0.032, 6], [0.12, 0.132, 0.034, 6], [0.114, 0.126, 0.01, 6], [0, 0, 0.008, 6]], 0x4aa832)
  for (let i = 0; i < 7; i++) rod(0.4 + 0.02 * i, top + 0.04, -3.6 - 0.012 * (i % 3), 0.03 - 0.012 * i, 0.012, -0.17, 0.0042, i % 3 ? 0x26282a : 0xc6cbcb)
  oval(0.385, top + 0.055, -3.79, 0.036, 0.022, 0.034, 0x3a3d3f)
  rod(0.385, top + 0.06, -3.79, -0.07, 0.05, 0.06, 0.005, 0xb9bfbf)
  box(0.545, top + 0.004, -4.0, 0.24, 0.006, 0.16, 0x4a241b)
  kit.top('pastry', 0.545, top + 0.0085, -4.0, 0.232, 0.152)
  lathe(0.27, top, -4.075, [[0.056, 0.05], [0.05, 0.03], [0.03, 0.004], [0, 0.004]], 0xe6eef0, { glass: true })
  for (const [u, v, c] of [[0.262, -4.09, 0x8c2b55], [0.29, -4.06, 0xd9b36a], [0.25, -4.055, 0x8c2b55]]) oval(u, top + 0.03, v, 0.023, 0.021, 0.023, c)
  lathe(0.215, top, -3.545, [[0.012, 0.2], [0.013, 0.17], [0.028, 0.14], [0.03, 0]], 0xf7f5ef, { segments: 14 })
  lathe(0.215, top, -3.545, [[0.008, 0.23], [0.013, 0.2]], 0xd8382f, { segments: 10 })
  lathe(0.21, top, -3.275, [[0.036, 0.13], [0.03, 0]], steel, { segments: 14 })
  for (let i = 0; i < 6; i++) rod(0.21 + 0.012 * Math.cos(i), top + 0.02, -3.275 + 0.012 * Math.sin(i), 0.03 * Math.cos(i), 0.21, 0.022 * Math.sin(i), 0.004, i % 2 ? 0xc6cbcb : iron)
  for (const [i, c] of [0xe58a2c, 0x58a742].entries()) box(0.33 + i * 0.012, top + 0.13, -3.226 - i * 0.012, 0.2, 0.24, 0.008, c, 0, 0.05)
  rod(0.6, top + 0.008, -3.62, -0.012, 0, -0.1, 0.008, 0x5a2f1c)
  box(0.594, top + 0.006, -3.79, 0.02, 0.0025, 0.14, 0xcfd3d3, -0.1)
}

// A dark blue bag of recycling, tied at the neck, with a carton beside it.
function recycling({ sheet, glaze, rod }) {
  const [l, a, r, b] = furniture.binBag, x = (l + r) / 2 - 0.02, d = (a + b) / 2
  const profile = [[0.055, 0.4], [0.03, 0.365], [0.016, 0.34], [0.04, 0.325], [0.092, 0.28], [0.118, 0.19], [0.122, 0.09], [0.1, 0.012], [0, 0.004]]
  const crease = (i, k) => 1 + (i < 3 ? 0.3 : 0.085) * Math.sin(k * 1.9 + i * 0.7) * Math.cos(k * 0.8 - i * 1.3)
  sheet(glaze, profile.map(([q, y], i) => Array.from({ length: 25 }, (_, j) => {
    const k = j % 24, t = (k / 12) * Math.PI
    return [x + q * crease(i, k) * Math.sin(t), y, d - 0.94 * q * crease(i, k) * Math.cos(t)]
  })), { color: 0x2c3350, closed: true, shade: (i, k) => 0.86 + 0.5 * Math.max(0, crease(i + 1, k % 24) - 1) * (i < 3 ? 1 : 5) })
  rod(x - 0.018, 0.342, d - 0.012, 0.036, 0.004, 0, 0.006, 0xb9c0cc)
}

// The original two boxes can now leave the room together.
export function emptyCarton({ box }) {
  const [x, d] = cartonAt
  box(x, 0.1, d, 0.07, 0.2, 0.095, 0xdfe7ee, 0.2)
  box(x - 0.001, 0.115, d - 0.001, 0.072, 0.07, 0.097, 0x5b92c4, 0.2)
}

function cooker(kit) {
  const { box, face, cylinder, oval, rod, lathe, cushion } = kit
  // It faces the window, in front of its own block of green tiles. White and
  // aqua mosaic fills the wall from there to the sink.
  const [l, a, r, b] = furniture.oven, x = (l + r) / 2, d = (a + b) / 2 - 0.003, w = r - l - 0.014, wall = -3.2135
  const block = l - 0.04, tiles = r - block + 0.045, middle = block + tiles / 2, high = 1.64, corner = 0.16, proud = 0.045
  for (const i of [0, 1, 2]) face('aqua', corner + (i + 0.5) * (block - corner) / 3, high - 0.375, wall, (block - corner) / 3, 0.75, 0, -1)
  // The block stands proud of the wall and ends at the frame of the door.
  box(middle, high / 2, wall - proud / 2, tiles, high, proud, 0xd6d4b6)
  face('greens', middle, high - 0.36, wall - proud - 0.001, tiles - 0.012, 0.7, 0, -1)
  face('greens', middle, high - 0.91, wall - proud - 0.001, tiles - 0.012, 0.38, 0, -1)
  box(x, 0.47, d, w, 0.84, b - a - 0.05, enamel)
  box(x, 0.03, d, w - 0.04, 0.06, b - a - 0.09, iron)
  box(x, 0.9, d, w + 0.02, 0.03, b - a - 0.02, 0xfffbed)
  box(x, 0.94, b - 0.03, w + 0.01, 0.06, 0.02, 0xfffbed)
  const front = a + 0.018
  for (const [i, u] of [x - 0.13, x + 0.13].entries())
    for (const [j, z] of [d - 0.115, d + 0.105].entries()) {
      const s = (i + j) % 2 ? 0.075 : 0.09
      cylinder(u, 0.918, z, s + 0.014, 0.006, 0xc6c3b8)
      for (let k = 0; k < 4; k++) lathe(u, 0.923, z, [[s - k * 0.021, 0.006], [s - k * 0.021 - 0.008, 0.009], [s - k * 0.021 - 0.015, 0.002]], 0x2b2526, { segments: 20 })
    }
  // Control panel, a wide curved handle and ribbed black glass.
  box(x, 0.775, front, w, 0.13, 0.024, 0xfffbed)
  for (let j = 0; j < 4; j++) {
    const u = x - 0.19 + j * 0.125
    cylinder(u, 0.775, front - 0.024, 0.027, 0.032, 0xe4dcc6, half)
    box(u, 0.775, front - 0.043, 0.01, 0.046, 0.01, 0xf8f2e0)
    oval(u, 0.818, front - 0.013, 0.004, 0.004, 0.003, 0x3a3432)
  }
  box(x, 0.41, front, w, 0.57, 0.022, 0xfffbed)
  box(x, 0.385, front - 0.013, w - 0.09, 0.34, 0.006, iron)
  for (let i = 0; i < 13; i++) box(x, 0.24 + i * 0.024, front - 0.0175, w - 0.13, 0.009, 0.005, 0x4c4643)
  const grip = ovenPull.right - ovenPull.left
  for (let i = 0; i < 8; i++) {
    const p = i / 8, q = (i + 1) / 8, y = t => 0.652 - 0.05 * Math.sin(t * Math.PI), z = t => ovenPull.d - ovenPull.bow * Math.sin(t * Math.PI)
    rod(ovenPull.left + grip * p, y(p), z(p), grip / 8, y(q) - y(p), z(q) - z(p), ovenPull.radius, 0xfffbed)
  }
  box(x, 0.09, front, w, 0.05, 0.02, 0xefe8d2)
  // Frying pan, with its handle over the edge.
  lathe(x - 0.13, 0.932, d - 0.1, [[0.125, 0.05], [0.119, 0.05], [0.1, 0.006], [0, 0.004]], 0x201d1e)
  lathe(x - 0.13, 0.932, d - 0.1, [[0.127, 0.05], [0.104, 0], [0, 0]], 0x37302e)
  rod(panHandle.x, 0.975, panHandle.d, panHandle.dx, 0.014, panHandle.dd, panHandle.radius, 0x1c1a1b)

  // Towels and a quilted mitt hang from a rail of hooks beside the cooker.
  const hang = block - 0.23
  box(hang, 1.5, wall - 0.008, 0.26, 0.022, 0.012, white)
  const [terry, pile] = kit.print('plush')
  const towel = (u, wide, low, color) => {
    // Gathered at the loop, then falling in a few soft pleats.
    kit.sheet(terry, [1.492, 1.44, 1.34, 1.1, 0.9, low].map((y, i) => Array.from({ length: 13 }, (_, k) => {
      const t = k / 12 - 0.5, open = [0.3, 0.62, 0.84, 0.95, 1, 1.03][i]
      // One corner is caught on the hook, so the hem hangs at a slant.
      return [u - t * wide * open + 0.012 * Math.sin(i * 1.3), y - (0.035 + 0.05 * i) * Math.abs(t) * (i < 3) - 0.09 * (t + 0.5) * (i > 4), wall - 0.034 - 0.017 * Math.cos(k * 1.57 + 0.2 * i) * Math.min(1, 0.4 + i * 0.2)]
    })), { uv: pile, color, shade: (i, k) => 0.86 + 0.16 * Math.cos(k * 1.57 + 0.2 * i) })
  }
  for (const [i, u] of [hang - 0.09, hang, hang + 0.09].entries()) {
    rod(u, 1.5, wall - 0.012, 0, 0.012, -0.028, 0.005, steel)
    if (i === 0) towel(u - 0.02, 0.15, 0.98, 0xd9587c)
    else if (i === 1) towel(u + 0.02, 0.13, 0.78, 0xb8324a)
    else {
      cushion('roses', u + 0.03, 1.34, wall - 0.05, 0.14, 0.27, 0.036, 0, -1, { roll: 0.22 })
      cushion('roses', u - 0.04, 1.33, wall - 0.046, 0.06, 0.11, 0.03, 0, -1, { roll: -0.6 })
    }
  }
  // Scissors on a hook of their own.
  const snip = block - 0.56
  oval(snip, 1.512, wall - 0.01, 0.018, 0.022, 0.006, 0x3d68a8)
  for (const s of [-1, 1]) {
    rod(snip, 1.42, wall - 0.012, s * 0.02, 0.09, 0, 0.004, steel)
    lathe(snip + s * 0.016, 1.395, wall - 0.012, [[0.018, 0.004], [0.022, 0], [0.018, -0.004]], 0x2d4c86, { segments: 12 })
  }

  recycling(kit)

  // Wooden shelf with a clay jug, two coffee tins and a pepper mill.
  const y = 1.93, sd = wall - 0.075
  box(x - 0.01, y, sd, 0.62, 0.022, 0.15, 0xa85b2c)
  for (const s of [-1, 1]) box(x - 0.01 + s * 0.22, y - 0.05, wall - 0.03, 0.02, 0.09, 0.05, 0x8b4720)
  lathe(x - 0.15, y + 0.012, sd, [[0, 0.17], [0.02, 0.16], [0.026, 0.135], [0.05, 0.12], [0.062, 0.07], [0.048, 0.015], [0.05, 0]], 0x7e3b1c)
  rod(x - 0.21, y + 0.075, sd, -0.04, 0.04, 0, 0.009, 0x7e3b1c)
  for (const [u, c] of [[0.0, 0x2f5a3c], [0.095, 0x2e4778]]) {
    lathe(x + u, y + 0.012, sd, [[0.035, 0.1], [0.037, 0.09], [0.037, 0]], c, { segments: 16 })
    lathe(x + u, y + 0.012, sd, [[0, 0.118], [0.032, 0.115], [0.036, 0.1]], brass, { segments: 16 })
  }
  lathe(x + 0.2, y + 0.012, sd, [[0, 0.2], [0.014, 0.19], [0.01, 0.17], [0.024, 0.15], [0.013, 0.1], [0.026, 0.05], [0.027, 0]], 0x5d2c17, { segments: 14 })
  lathe(x + 0.29, y + 0.012, sd, [[0, 0.075], [0.03, 0.06], [0.036, 0.03], [0.02, 0]], 0xc9b189, { segments: 14 })
  for (const s of [-1, 1]) for (const [v, h] of [[0.016, 0.05], [-0.022, 0.034]])
    oval(x + 0.21 + s * 0.035, 1.62 + v, wall - proud - 0.014, 0.036, h * 0.62, 0.006, s * v > 0 ? 0xf2802a : 0xe8641e, 0, s * 0.6)
  // Red currants in a frame above the shelf.
  box(x + 0.02, 2.31, wall - 0.0085, 0.25, 0.3, 0.022, 0x4d2c1c)
  face('berries', x + 0.02, 2.31, wall - 0.021, 0.2, 0.25, 0, -1)
}

// White cupboards line one side of the passage, and another is built over the
// door at its end. The patchwork runner carries on across the threshold.
// A red towel with a crocheted flower hangs over the kitchen door, which
// stands open along the cupboards.
function towelOnDoor({ sheet, print, oval, glaze }) {
  const { leaf } = openings.find(o => !o.vertical && o.at === rooms.kitchen[3])
  const x = leaf.hinge, top = 2.049, wide = 0.7, d = leaf.at + 0.6
  const [plush, pile] = print('plush')
  const fall = [[0.034, 1.72], [0.031, 1.97], [0.022, top + 0.003], [0, top + 0.01], [-0.024, top + 0.003], [-0.031, 1.97], [-0.034, 1.72], [-0.036, 1.42], [-0.038, 1.12]]
  const drop = i => Math.max(0, i - 4) / 4
  sheet(plush, fall.map(([out, y], i) => Array.from({ length: 23 }, (_, j) => {
    const t = j / 22 - 0.5
    return [x + out - 0.005 * drop(i) * (1 + Math.sin(j * 1.15 + 0.4 * i)), y - 0.012 * drop(i) * Math.cos(t * 5), d + t * wide * (1 - 0.03 * drop(i))]
  })), { uv: pile, color: 0xdc4a3c, shade: (i, j) => (i === 8 ? 0.8 : 1) * (0.92 + 0.1 * drop(i) * Math.sin(j * 1.15 + 0.4 * i)) })
  // A band of coarser weave near the hem.
  sheet(glaze, [1.215, 1.19].map(y => [-0.5, 0.5].map(t => [x - 0.0485, y, d + t * wide * 0.97])), { color: 0xc23c31 })
  const flower = [x - 0.049, 1.4]
  for (let i = 0; i < 6; i++) oval(flower[0], flower[1] + 0.042 * Math.sin(i * 1.047), d + 0.042 * Math.cos(i * 1.047), 0.008, 0.028, 0.028, i % 2 ? 0xffc23a : 0xffcf52)
  oval(flower[0] - 0.006, flower[1], d, 0.009, 0.021, 0.021, 0xd98a22)
}

export function passage(kit) {
  const { box, cylinder, oval, mat, print, sheet } = kit
  const paint = 0xf1eee6, seam = 0xb9b2a2, black = 0x26221f
  const knob = (x, y, d, nx, nd) => {
    oval(x + 0.012 * nx, y, d + 0.012 * nd, nx ? 0.016 : 0.013, 0.013, nd ? 0.016 : 0.013, black)
  }
  const [l, a, r, b] = loft, x = (l + r) / 2, low = 2.16, wide = r - l - 0.09
  // Its underside is lit from below, unlike the bottom of a shelf.
  box(x, (low + H) / 2, (a + b) / 2 + 0.01, wide, H - low, b - a - 0.05, 0xffe9c4)
  box(x, (low + H) / 2, b - 0.008, wide, H - low, 0.022, paint)
  for (const s of [-1, 1]) {
    box(x + s * 0.262, 2.405, b + 0.008, 0.5, 0.4, 0.018, 0xf6f3ec)
    knob(x + s * 0.05, 2.4, b + 0.017, 0, 1)
  }
  box(x, 2.405, b + 0.004, 0.008, 0.4, 0.018, seam)

  const face = r - 0.05, from = b + 0.05, to = -0.76, mid = (from + to) / 2, each = (to - from) / 2
  box(face - 0.004, 1.09, mid, 0.024, 2.18, to - from + 0.09, paint)
  for (const [i, z] of [from + each / 2, to - each / 2].entries()) {
    box(face - 0.022, 1.08, z, 0.02, 2.02, each - 0.012, 0xf6f3ec)
    for (const s of [-1, 1]) box(face - 0.017, 1.08, z + s * (each / 2 - 0.003), 0.018, 2.02, 0.005, seam)
    for (const y of [0.28, 1.9]) cylinder(face - 0.034, y, z + (each / 2 - 0.008), 0.007, 0.07, 0xd9d4c8)
    knob(face - 0.034, 1.02, z - each / 2 + 0.045 + i * 0.002, -1, 0)
  }
  // Switches above a socket, on a worn patch between the two small rooms.
  const wall = 2.09, d = -1.92
  box(wall + 0.0015, 1.52, d, 0.003, 0.205, 0.108, 0x5b4a40)
  box(wall + 0.012, 1.52, d + 0.006, 0.024, 0.19, 0.088, 0xf3efe2)
  for (const s of [-1, 1]) box(wall + 0.027, 1.565, d + 0.006 + s * 0.019, 0.008, 0.068, 0.035, 0xfbf8ee, 0, 0, s * 0.06)
  cylinder(wall + 0.0255, 1.473, d + 0.006, 0.034, 0.004, 0xe2dccb, 0, Math.PI / 2)
  cylinder(wall + 0.027, 1.473, d + 0.006, 0.027, 0.004, 0xcfc8b5, 0, Math.PI / 2)
  for (const s of [-1, 1]) cylinder(wall + 0.029, 1.473, d + 0.006 + s * 0.009, 0.0035, 0.004, black, 0, Math.PI / 2)

  mat('patchwork', 2.61, 0.009, -1.92, 0.86, 2.28)
  // A cut piece of the same carpet lies across the way in.
  const [ink, [u, v, w, h]] = print('patchwork')
  sheet(ink, [2.02, 2.6, 3.18].map(x => [-3.79, -3.5, -3.21].map(z => [x, 0.008, z])), { uv: [u + w * 0.49, v, w * 0.51, h * 0.7] })
  towelOnDoor(kit)
}

// The refrigerator, laundry and washing-up area form one continuous run.
// Around the corner the cooker stands by itself against the wall with the door.
export function* kitchen(kit) {
  refrigerator(kit)
  laundry(kit)
  yield
  counter(kit)
  cooker(kit)
  yield
  yield* dining(kit)
  // Square foam tiles on the ceiling.
  const [near, far] = [rooms.kitchen[1] + 0.06, rooms.kitchen[3] - 0.06]
  for (let x = 0.5; x < 3.2; x += 0.5) kit.box(x, H - 0.001, (near + far) / 2, 0.007, 0.003, far - near, 0xc9c1b0)
  for (let d = far - 0.5; d > near; d -= 0.5) kit.box(1.66, H - 0.001, d, 3.02, 0.003, 0.007, 0xc9c1b0)
  // The rug starts at the washing machine and runs in under the table.
  kit.top('leaves', 1.575, 0.014, -4.48, 1.55, 1.28)
}
