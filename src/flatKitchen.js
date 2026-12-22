import { flatHeight as H, furniture, loft, rooms } from './flatPlan.js'

const enamel = 0xfff7df, cream = 0xf1e9d2, brass = 0xcf9a52, iron = 0x2c2829, cherry = 0x8d4220, dark = 0x542411,
  steel = 0xa9afaf, white = 0xfffcf4, oak = 0x8a5936
const half = Math.PI / 2
const magnets = [0x813131, 0x52796d, 0xecc281, 0x395272, 0xc9743a, 0xe6ddc2, 0xac6c39, 0xd64c3f, 0x4f9ac2]

// Cherry fronts face across the room. Doors are arched, drawers are plain.
function fronts({ box, face, rod }) {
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
    const y = 1.76 - Math.floor(i / 6) * 0.13 + 0.05 * rand(), z = -5.2 + (i % 6) * 0.083 + 0.03 * rand()
    if (z > -4.76 && y < 1.02) continue
    const c = magnets[Math.floor(rand() * 9)], w = 0.03 + 0.035 * rand(), h = 0.03 + 0.045 * rand(), tilt = 0.3 * (rand() - 0.5)
    if (i % 3) {
      box(0.714, y, z, 0.008, h, w, c, 0, tilt)
      box(0.719, y + h * 0.12, z, 0.004, h * 0.45, w * 0.72, magnets[Math.floor(rand() * 9)], 0, tilt)
    } else oval(0.715, y, z, 0.009, h * 0.5, w * 0.5, c)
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

function laundry({ box, cylinder, oval, lathe, rod }) {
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
  // Fruit and bananas on a tray under the microwave.
  box(0.44, 0.884, d, 0.3, 0.018, 0.42, 0x8a6a47)
  for (let i = 0; i < 9; i++)
    oval(0.42 + 0.07 * Math.cos(i * 2.1), 0.93 + (i > 5 ? 0.055 : 0), d - 0.06 + 0.09 * Math.sin(i * 2.1), 0.038, 0.037, 0.038, [0xf08a1d, 0xf08a1d, 0xd9502b, 0xa8b849][i % 4])
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
    const a = -0.7 + k * 0.45, b = a + 0.45, r = 0.1
    rod(0.52 + i * 0.022, 0.995 - r * Math.cos(a), d + 0.13 + r * Math.sin(a), 0, r * (Math.cos(a) - Math.cos(b)), r * (Math.sin(b) - Math.sin(a)), 0.016, k === 3 ? 0xb8952c : 0xf0c62f)
  }
  // Microwave on its wall brackets.
  const y = 1.39
  for (const z of [d - 0.2, d + 0.2]) box(0.33, y - 0.165, z, 0.36, 0.02, 0.03, white)
  box(0.34, y, d, 0.4, 0.31, 0.52, white)
  box(0.543, y, d, 0.012, 0.3, 0.51, white)
  box(0.55, y + 0.005, d - 0.075, 0.008, 0.21, 0.3, 0x3c3a36)
  box(0.555, y + 0.005, d - 0.075, 0.004, 0.17, 0.24, 0x24262a)
  for (const [z, w] of [[d - 0.235, 0.014], [d + 0.082, 0.014]]) box(0.553, y, z, 0.012, 0.25, w, white)
  box(0.551, y + 0.095, d + 0.172, 0.006, 0.04, 0.11, 0x18342a)
  box(0.555, y + 0.095, d + 0.172, 0.003, 0.018, 0.03, 0x4fd08c)
  for (let i = 0; i < 12; i++)
    box(0.551, y + 0.045 - Math.floor(i / 3) * 0.032, d + 0.138 + (i % 3) * 0.034, 0.005, 0.022, 0.027, i < 6 ? 0x7f9bc4 : 0xdfe3e6)
  box(0.553, y - 0.12, d + 0.172, 0.01, 0.026, 0.09, 0xe3dfd3)
  lathe(0.34, y + 0.156, d + 0.1, [[0.045, 0.06], [0.05, 0]], 0xa3834f, { segments: 14 })
}

function counter(kit) {
  const { box, face, cylinder, oval, lathe, rod, label, glass, cushion } = kit
  const { door, drawer } = fronts(kit)
  const b = furniture.kitchen[3], from = -4.08, mid = (from + b) / 2
  box(0.37, 0.47, mid, 0.535, 0.8, b - from, dark)
  box(0.36, 0.06, mid, 0.5, 0.1, b - from, 0x2f1a12)
  for (const [d, w, grip] of [[-3.925, 0.3, 1], [-3.625, 0.3, -1]]) {
    drawer(0.648, 0.775, d, 0.165, w)
    door(0.648, 0.4, d, 0.57, w, grip, true)
  }
  door(0.648, 0.485, -3.352, 0.745, 0.236, -1, true)
  box(0.392, 0.888, mid, 0.594, 0.042, b - from, 0xd8c7a2)
  box(0.69, 0.888, mid, 0.006, 0.036, b - from, 0xb29b74)
  for (let i = 0; i < 70; i++)
    box(0.15 + 0.52 * ((i * 0.618) % 1), 0.9095, from + (b - from) * ((i * 0.381 + 0.1) % 1), 0.008, 0.001, 0.006, i % 2 ? 0x9a8157 : 0xf0e6cb)
  // The same dark tiles run on behind the washing machine.
  for (const [z, w] of [[mid, b - from], [from - 0.29, 0.58]]) face('greens', 0.1595, 1.245, z, w, 0.655, 1, 0)

  // Wall units: a plain door, two glazed ones and another plain door.
  box(0.28, 1.95, -3.94, 0.28, 0.742, 1.435, dark)
  for (const [d, grip] of [[-4.48, 1], [-3.4, -1]]) door(0.431, 1.946, d, 0.736, 0.352, grip, false)
  for (const d of [-4.123, -3.762]) {
    const inner = d < -3.96 ? 1 : -1
    box(0.422, 1.95, d, 0.006, 0.69, 0.344, 0xbdb4a4)
    // Plates, tumblers and tins stand right behind the panes.
    for (let i = 0; i < 6; i++) lathe(0.462, 1.628 + 0.012 * i, d + inner * 0.05, [[0.032, 0.008], [0.02, 0]], i % 3 ? 0xe9e5da : 0xb9c7cc, { segments: 12 })
    for (let i = 0; i < 4; i++) {
      const z = d - 0.11 + i * 0.07, c = [0xe9e2c8, 0x5b8a8e, 0xd9d4c4, 0xb5672f][(i + (inner > 0 ? 0 : 2)) % 4]
      lathe(0.455, 1.985, z, [[0.022, 0.12 + 0.03 * (i % 2)], [0.026, 0.1], [0.026, 0]], c, { segments: 12 })
    }
    for (let i = 0; i < 2; i++) lathe(0.458, 1.628, d - inner * (0.06 + i * 0.055), [[0.02, 0.09], [0.024, 0]], 0xdcebee, { glass: true, segments: 12 })
    for (const y of [1.6, 2.3]) box(0.489, y, d, 0.022, 0.05, 0.352, cherry)
    for (const z of [d - 0.156, d + 0.156]) box(0.489, 1.95, z, 0.022, 0.75, 0.042, cherry)
    box(0.489, 1.95, d, 0.02, 0.66, 0.018, cherry)
    box(0.489, 1.97, d, 0.02, 0.018, 0.28, cherry)
    label(glass, 0.484, 1.95, d, 0.27, 0.65, 1, 0)
    for (const s of [-1, 1]) rod(0.5, 1.76 + s * 0.065, d + inner * 0.156, 0.028, -s * 0.024, 0, 0.0055, brass)
    rod(0.528, 1.72, d + inner * 0.156, 0, 0.08, 0, 0.0065, brass)
  }
  box(0.3, 2.335, -3.94, 0.34, 0.03, 1.47, cherry)

  // Steel sink with an arched tap, set into the corner beside the cooker.
  const sx = 0.41, sd = -3.42
  box(sx, 0.9115, sd, 0.4, 0.006, 0.34, steel)
  lathe(sx + 0.03, 0.915, sd, [[0.155, 0.002], [0.147, 0.003], [0.13, -0.001], [0.03, -0.0015], [0, -0.0015]], 0x7d8484)
  lathe(sx + 0.03, 0.9155, sd, [[0.022, 0.001], [0, 0.001]], 0x4c5252, { segments: 12 })
  lathe(0.235, 0.914, sd, [[0.014, 0.05], [0.02, 0.04], [0.024, 0]], steel, { segments: 14 })
  for (let i = 0; i < 9; i++) {
    const p = (i / 9) * Math.PI, q = ((i + 1) / 9) * Math.PI, r = 0.075
    rod(0.235 + r - r * Math.cos(p), 1.1 + r * Math.sin(p), sd, r * (Math.cos(p) - Math.cos(q)), r * (Math.sin(q) - Math.sin(p)), 0, 0.009, 0xc3c9c9)
  }
  rod(0.235, 0.95, sd, 0, 0.15, 0, 0.0095, 0xc3c9c9)
  rod(0.385, 1.1, sd, 0, -0.03, 0, 0.009, 0xc3c9c9)
  for (const s of [-1, 1]) rod(0.235, 0.955, sd, 0.008, 0.018, s * 0.05, 0.008, 0xc3c9c9)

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
  // Floral board, kettle, hand blender, filter jug, bowl and detergent.
  box(wall + 0.02, 1.08, -4.04, 0.016, 0.31, 0.2, 0xd99a62, 0, 0, -0.06)
  face('roses', wall + 0.034, 1.08, -4.04, 0.185, 0.3, 1, 0)
  const top = 0.91
  lathe(0.4, top, -3.95, [[0, 0.225], [0.05, 0.215], [0.058, 0.2], [0.065, 0.11], [0.085, 0.03], [0.085, 0]], 0xf6efd9)
  rod(0.4, top + 0.19, -3.89, 0, 0.004, 0.055, 0.011, 0xf6efd9)
  rod(0.4, top + 0.194, -3.835, 0, -0.13, 0.012, 0.011, 0xf6efd9)
  rod(0.4, top + 0.17, -4.0, 0, 0.03, -0.035, 0.017, 0xf6efd9)
  lathe(0.24, top, -3.76, [[0.016, 0.34], [0.024, 0.32], [0.025, 0.2], [0.014, 0.17]], 0xf3f1ec, { segments: 14 })
  lathe(0.24, top, -3.76, [[0.0245, 0.27], [0.0275, 0.262], [0.0275, 0.232], [0.0245, 0.226]], 0x8c1f2b, { segments: 14 })
  lathe(0.24, top, -3.76, [[0.012, 0.17], [0.012, 0.03], [0.028, 0.02], [0.028, 0]], steel, { segments: 14 })
  lathe(0.26, top, -3.61, [[0.063, 0.2], [0.056, 0]], 0xbfd3da, { glass: true })
  lathe(0.26, top, -3.61, [[0, 0.225], [0.062, 0.222], [0.066, 0.2]], 0x24325c)
  lathe(0.262, top, -3.61, [[0.036, 0.19], [0.03, 0.1], [0.02, 0.09]], 0x34437a, { segments: 14 })
  lathe(0.47, top, -3.69, [[0.096, 0.075], [0.09, 0.05], [0.05, 0.008], [0.05, 0]], 0x54b53a)
  lathe(0.47, top + 0.012, -3.69, [[0.09, 0.06], [0.045, 0.004], [0, 0.002]], 0x3f9429)
  oval(0.52, top + 0.02, -3.83, 0.03, 0.026, 0.034, 0x8c2b45)
  lathe(0.215, top, -3.545, [[0.012, 0.2], [0.013, 0.17], [0.028, 0.14], [0.03, 0]], 0xf7f5ef, { segments: 14 })
  lathe(0.215, top, -3.545, [[0.008, 0.23], [0.013, 0.2]], 0xd8382f, { segments: 10 })
  lathe(0.21, top, -3.275, [[0.036, 0.13], [0.03, 0]], steel, { segments: 14 })
  for (let i = 0; i < 6; i++) rod(0.21 + 0.012 * Math.cos(i), top + 0.02, -3.275 + 0.012 * Math.sin(i), 0.03 * Math.cos(i), 0.21, 0.022 * Math.sin(i), 0.004, i % 2 ? 0xc6cbcb : iron)
  for (const [i, c] of [0xe58a2c, 0x58a742].entries()) box(0.33 + i * 0.012, top + 0.13, -3.226 - i * 0.012, 0.2, 0.24, 0.008, c, 0, 0.05)
  rod(0.55, top + 0.012, -3.74, -0.05, 0, -0.2, 0.008, iron)
}

function cooker({ box, face, cylinder, oval, rod, lathe, cushion }) {
  // Turned from the counter, it stands against the wall with the door.
  const [l, a, r, b] = furniture.oven, x = (l + r) / 2, d = (a + b) / 2 - 0.003, w = r - l - 0.014, wall = -3.2135
  face('aqua', 0.42, 1.27, wall, 0.51, 0.72, 0, -1)
  face('greens', x, 1.36, wall, w + 0.03, 0.9, 0, -1)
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
  for (let i = 0; i < 8; i++) {
    const p = i / 8, q = (i + 1) / 8, y = t => 0.652 - 0.05 * Math.sin(t * Math.PI), z = t => front - 0.02 - 0.034 * Math.sin(t * Math.PI)
    rod(x - w / 2 + 0.04 + (w - 0.08) * p, y(p), z(p), (w - 0.08) / 8, y(q) - y(p), z(q) - z(p), 0.014, 0xfffbed)
  }
  box(x, 0.09, front, w, 0.05, 0.02, 0xefe8d2)
  // Frying pan, with its handle over the edge.
  lathe(x - 0.13, 0.932, d - 0.1, [[0.125, 0.05], [0.119, 0.05], [0.1, 0.006], [0, 0.004]], 0x201d1e)
  lathe(x - 0.13, 0.932, d - 0.1, [[0.127, 0.05], [0.104, 0], [0, 0]], 0x37302e)
  rod(x - 0.21, 0.975, d - 0.19, -0.12, 0.014, -0.07, 0.013, 0x1c1a1b)

  // Towels and a quilted mitt on the mosaic.
  box(0.45, 1.5, wall - 0.008, 0.26, 0.022, 0.012, white)
  for (const [i, u] of [0.35, 0.45, 0.55].entries()) {
    rod(u, 1.5, wall - 0.012, 0, 0.012, -0.028, 0.005, steel)
    if (i < 2) {
      for (let k = 0; k < 4; k++) box(u - 0.03 + k * 0.021, 1.29 - 0.03 * i, wall - 0.026 - 0.008 * (k % 2), 0.026, 0.4 - 0.02 * k, 0.02, (k + i) % 2 ? 0xd9486a : 0xb5273f, 0, 0, (k - 1.5) * 0.04)
      box(u, 1.16, wall - 0.04, 0.085, 0.016, 0.008, 0xf2c7b8)
    } else {
      cushion('roses', u + 0.01, 1.34, wall - 0.03, 0.13, 0.27, 0.036, 0, -1, { roll: 0.1 })
      cushion('roses', u + 0.07, 1.33, wall - 0.028, 0.06, 0.11, 0.03, 0, -1, { roll: -0.6 })
    }
  }
  for (const s of [-1, 1]) {
    rod(0.21, 1.42, wall - 0.012, s * 0.02, 0.09, 0, 0.004, steel)
    lathe(0.21 + s * 0.016, 1.395, wall - 0.012, [[0.018, 0.004], [0.022, 0], [0.018, -0.004]], 0x2d4c86, { segments: 12 })
  }

  // Wooden shelf with a clay jug, two coffee tins and a pepper mill.
  const y = 1.93, sd = wall - 0.075
  box(x + 0.05, y, sd, 0.6, 0.022, 0.15, 0xa85b2c)
  for (const s of [-1, 1]) box(x + 0.05 + s * 0.22, y - 0.05, wall - 0.03, 0.02, 0.09, 0.05, 0x8b4720)
  lathe(x - 0.15, y + 0.012, sd, [[0, 0.17], [0.02, 0.16], [0.026, 0.135], [0.05, 0.12], [0.062, 0.07], [0.048, 0.015], [0.05, 0]], 0x7e3b1c)
  rod(x - 0.21, y + 0.075, sd, -0.04, 0.04, 0, 0.009, 0x7e3b1c)
  for (const [u, c] of [[0.0, 0x2f5a3c], [0.095, 0x2e4778]]) {
    lathe(x + u, y + 0.012, sd, [[0.035, 0.1], [0.037, 0.09], [0.037, 0]], c, { segments: 16 })
    lathe(x + u, y + 0.012, sd, [[0, 0.118], [0.032, 0.115], [0.036, 0.1]], brass, { segments: 16 })
  }
  lathe(x + 0.2, y + 0.012, sd, [[0, 0.2], [0.014, 0.19], [0.01, 0.17], [0.024, 0.15], [0.013, 0.1], [0.026, 0.05], [0.027, 0]], 0x5d2c17, { segments: 14 })
  lathe(x + 0.29, y + 0.012, sd, [[0, 0.075], [0.03, 0.06], [0.036, 0.03], [0.02, 0]], 0xc9b189, { segments: 14 })
  for (const s of [-1, 1]) for (const [v, h] of [[0.016, 0.05], [-0.022, 0.034]])
    oval(x + 0.2 + s * 0.035, 1.835 + v, wall - 0.02, 0.036, h * 0.62, 0.006, s * v > 0 ? 0xf2802a : 0xe8641e, 0, s * 0.6)
}

function breakfast(kit) {
  const { box, pad, block, cushion, cylinder, lathe, oval, rod, face, ficus, board } = kit
  const [l, a, r, b] = furniture.table, x = (l + r) / 2, d = (a + b) / 2
  // Dark trestles, narrow at the waist, under a checked cloth and oilcloth.
  for (const z of [a + 0.09, b - 0.17]) for (let i = 0; i < 18; i++) {
    const y = (i + 0.5) / 18
    box(x, y * 0.72, z, 0.2 + 0.26 * Math.abs(2 * y - 1) ** 1.7, 0.041, 0.036, 0x4b2b1f)
  }
  box(x, 0.3, d - 0.04, 0.05, 0.09, b - a - 0.28, 0x4b2b1f)
  box(x, 0.735, d, r - l - 0.02, 0.03, b - a - 0.02, 0x9b6a42)
  pad('checks', x, 0.751, d, r - l, b - a, 0.004, { skirt: 0.23, size: 0.42 })
  pad('clouds', x, 0.757, d, r - l + 0.004, b - a + 0.004, 0.006, { skirt: 0.03, size: 0.5 })
  // Three tiers of fruit, a carafe, the porcelain teapot, a striped mug, a
  // white bowl and biscuits.
  const top = 0.764
  const [fx, fd] = [x + 0.21, d + 0.03]
  cylinder(fx, top + 0.17, fd, 0.005, 0.34, steel)
  for (const [h, q, n, reach, list] of [[0.022, 0.125, 5, 0.078, [0xe8892a, 0xf0a030]], [0.145, 0.1, 4, 0.056, [0xf2bd33, 0xe9a52c]], [0.26, 0.082, 3, 0.043, [0xb8382a, 0xc9552f, 0xd98a3a]]]) {
    lathe(fx, top + h, fd, [[q, 0.012], [q - 0.012, 0.003], [0, 0]], 0xf0ede6, { segments: 22 })
    for (let i = 0; i < n; i++) oval(fx + reach * Math.cos(i * 6.283 / n + h * 9), top + h + 0.038, fd + reach * Math.sin(i * 6.283 / n + h * 9), 0.036, 0.034, 0.036, list[i % list.length])
  }
  oval(fx, top + 0.35, fd, 0.012, 0.012, 0.012, steel)
  lathe(x + 0.0, top, d - 0.21, [[0.036, 0.27], [0.024, 0.225], [0.03, 0.19], [0.062, 0.1], [0.064, 0.05], [0.05, 0]], 0xd9e8ec, { glass: true })
  lathe(x + 0.0, top, d - 0.21, [[0.038, 0.276], [0.038, 0.262]], 0x3a3a38)
  const [tx, td] = [x + 0.15, d - 0.2]
  lathe(tx, top, td, [[0, 0.155], [0.012, 0.15], [0.01, 0.135], [0.04, 0.125], [0.075, 0.08], [0.066, 0.025], [0.045, 0]], 0xf5f1e6)
  rod(tx - 0.07, top + 0.055, td, -0.06, 0.06, 0, 0.012, 0xf5f1e6)
  rod(tx + 0.065, top + 0.1, td, 0.04, -0.03, 0, 0.007, 0xf5f1e6)
  rod(tx + 0.105, top + 0.07, td, -0.035, -0.035, 0, 0.007, 0xf5f1e6)
  for (let i = 0; i < 7; i++) oval(tx + 0.072 * Math.sin(i * 0.9), top + 0.075 + 0.012 * (i % 2), td + 0.072 * Math.cos(i * 0.9), 0.012, 0.01, 0.012, i % 2 ? 0xc65b6a : 0x7c9a57)
  const [mx, md] = [x + 0.02, d + 0.17]
  lathe(mx, top, md, [[0.037, 0.09], [0.036, 0.04], [0.03, 0]], 0x2c4a78)
  for (const y of [0.018, 0.036, 0.054, 0.072]) lathe(mx, top + y, md, [[0.0378, 0.004], [0.0372, 0]], 0xe9edf0)
  lathe(mx, top + 0.078, md, [[0.035, 0], [0, 0]], 0x5a3018)
  rod(mx + 0.036, top + 0.07, md, 0.026, -0.008, 0, 0.006, 0x2c4a78)
  rod(mx + 0.062, top + 0.062, md, -0.026, -0.036, 0, 0.006, 0x2c4a78)
  lathe(x + 0.18, top, d + 0.22, [[0.058, 0.042], [0.053, 0.042], [0.03, 0.008], [0, 0.006]], 0xf6f5f0)
  lathe(x - 0.2, top, d - 0.02, [[0.095, 0.02], [0.06, 0.004], [0, 0.004]], 0xeef1f0)
  for (let i = 0; i < 6; i++) oval(x - 0.2 + 0.042 * Math.cos(i * 1.05), top + 0.018 + 0.006 * (i % 2), d - 0.02 + 0.042 * Math.sin(i * 1.05), 0.026, 0.009, 0.026, i % 2 ? 0xc98b4a : 0xa4632f)
  // White stool with splayed, tapering legs.
  {
    const [l, a, r, b] = furniture.kitchenStool, x = (l + r) / 2, d = (a + b) / 2
    box(x, 0.452, d, r - l, 0.022, b - a, white)
    box(x, 0.425, d, r - l - 0.06, 0.036, b - a - 0.06, 0xe9e5da)
    for (const s of [-1, 1]) for (const q of [-1, 1]) {
      rod(x + s * 0.105, 0.44, d + q * 0.105, s * 0.028, -0.24, q * 0.028, 0.0175, 0xf1eee4)
      rod(x + s * 0.133, 0.2, d + q * 0.133, s * 0.022, -0.2, q * 0.022, 0.0135, 0xf1eee4)
    }
  }

  // Patchwork corner bench with a checked blanket over its back.
  const [s, t, e, f] = furniture.bench, mid = (s + e) / 2, end = (t + f) / 2
  box(mid, 0.21, end, e - s - 0.05, 0.34, f - t - 0.03, 0x6a4429)
  pad('patches', mid - 0.02, 0.4, end + 0.02, e - s - 0.06, f - t - 0.04, 0.075, { skirt: 0.06, turn: true })
  block('patches', e - 0.035, 0.64, end, 0.07, 0.42, f - t - 0.01)
  block('patches', mid - 0.03, 0.64, t + 0.035, e - s - 0.08, 0.42, 0.07, { shift: 2 })
  cushion('patches', e - 0.115, 0.65, end + 0.04, 0.5, 0.36, 0.1, -1, 0, { lean: 0.1 })
  pad('gingham', e - 0.035, 0.852, end + 0.13, 0.1, 0.26, 0.012, { skirt: 0.2 })
  box(mid, 0.875, t + 0.035, e - s - 0.02, 0.02, 0.09, 0x6a4429)

  // The ficus grows from the floor to the ceiling by the open door.
  const [p, q, u, v] = furniture.climber, px = (p + u) / 2, pd = (q + v) / 2
  lathe(px, 0, pd, [[0.13, 0.25], [0.138, 0.24], [0.138, 0.2], [0.095, 0]], 0xe9e4d8)
  board(px, 0.225, pd, 0.125, 0.125, 0.01, 0x35261c)
  ficus(px, 0.23, pd, 2.22, 0.36, { count: 150, from: 0.24, lean: [0.03, -0.08], limits: [[2.73, 3.15], [-4.86, -4.27]] })

  // Two forest paintings, a paper face by the plant and small wallpaper sprigs.
  const wall = 3.193
  const picture = (key, u, y, z, w, h, nx, nd, c) => {
    box(u, y, z, nx ? 0.022 : w + 0.05, h + 0.05, nx ? w + 0.05 : 0.022, c)
    face(key, u + nx * 0.0125, y, z + nd * 0.0125, w, h, nx, nd)
  }
  picture('lane', wall - 0.006, 1.63, -5.02, 0.31, 0.23, -1, 0, oak)
  picture('berries', 1.02, 2.31, -3.222, 0.2, 0.25, 0, -1, 0x4d2c1c)
  picture('pines', 1.72, 1.72, -3.222, 0.31, 0.23, 0, -1, oak)
  face('poppet', wall, 1.72, -4.62, 0.2, 0.4, -1, 0)
  const sprig = (x, y, d, nx, nd) => kit.label(kit.sheer, x, y, d, 0.046, 0.092, nx, nd, kit.print('motif')[1])
  for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) {
    const z = -5.2 + i * 0.26 + (j % 2) * 0.13, y = 1.02 + j * 0.27
    if (z < -3.3 && !(Math.abs(y - 1.65) < 0.25 && (z < -4.8 || z > -4.8))) sprig(wall + 0.001, y, z, -1, 0)
  }
  for (let j = 0; j < 6; j++) for (let i = 0; i < 3; i++) {
    const u = 1.42 + i * 0.24 + (j % 2) * 0.12, y = 1.02 + j * 0.27
    if (u < 2.05 && !(Math.abs(u - 1.72) < 0.24 && Math.abs(y - 1.72) < 0.24)) sprig(u, y, -3.2125, 0, -1)
  }
}

// White cupboards line one side of the passage, and another is built over the
// door at its end. The patchwork runner carries on across the threshold.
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
  sheet(ink, [1.42, 2.2, 3.02].map(x => [-3.79, -3.5, -3.21].map(z => [x, 0.008, z])), { uv: [u + w * 0.32, v, w * 0.68, h * 0.7] })
}

// The refrigerator, laundry and washing-up area form one continuous run.
// The cooker turns the corner, facing the table by the window.
export function kitchen(kit) {
  refrigerator(kit)
  laundry(kit)
  counter(kit)
  cooker(kit)
  breakfast(kit)
  // Square foam tiles on the ceiling.
  const [near, far] = [rooms.kitchen[1] + 0.06, rooms.kitchen[3] - 0.06]
  for (let x = 0.5; x < 3.2; x += 0.5) kit.box(x, H - 0.001, (near + far) / 2, 0.007, 0.003, far - near, 0xc9c1b0)
  for (let d = far - 0.5; d > near; d -= 0.5) kit.box(1.66, H - 0.001, d, 3.02, 0.003, 0.007, 0xc9c1b0)
  kit.top('leaves', 1.42, 0.014, (rooms.kitchen[1] + rooms.kitchen[3]) / 2 - 0.02, 1.52, 1.06)
}
