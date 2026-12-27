import { Group } from 'three'
import { furniture, monitor, pullout, studySleepers } from './flatPlan.js'

const cherry = 0x583728, dark = 0x3b2119, black = 0x1f1d20, iron = 0x2c2a2c, white = 0xf6f3ea, printer = 0xe5ddca, steel = 0xa9afaf
const half = Math.PI / 2
export const studyPrinter = { x: 5.23, d: -3.88 }
export const printerButton = { x: studyPrinter.x + .13, y: .943, d: studyPrinter.d + .123 }

// One wide bay of books behind sliding glass, on a deeper two-door base.
function bookcase(kit, books) {
  const { box, block, face, label, glass, cylinder } = kit
  const [l, a, r, b] = furniture.shelves
  const d = (a + b) / 2, long = b - a, front = l + 0.05, x = (front + r) / 2, w = r - front
  box(r - 0.012, 1.25, d, 0.022, 2, long - 0.02, dark)
  block('walnut', (l + r) / 2, 0.235, d, r - l, 0.43, long, { tint: 0xd8c6ba })
  block('walnut', (l + r) / 2, 0.462, d, r - l + 0.01, 0.024, long + 0.012, { tint: 0xeedccd })
  for (const [i, z] of [a + long * 0.26, b - long * 0.26].entries()) {
    box(l - 0.004 - 0.007 * i, 0.235, z, 0.012, 0.38, long / 2 + 0.01, 0x3f281d)
    face('walnut', l - 0.0105 - 0.007 * i, 0.235, z, long / 2, 0.37, -1, 0, 0xc4b2a6)
    cylinder(l - 0.013 - 0.007 * i, 0.36, z + (i ? 1 : -1) * (long / 4 - 0.05), 0.012, 0.006, steel, 0, half)
  }
  for (const z of [a + 0.012, b - 0.012]) block('walnut', x, 1.36, z, w, 1.8, 0.024, { tint: 0xeedccd, size: 1.6 })
  const levels = [0.474, 0.77, 1.07, 1.37, 1.67, 1.97]
  for (const y of [...levels.slice(1), 2.26]) {
    box(x, y - 0.01, d, w - 0.01, 0.022, long - 0.03, cherry)
    box(front + 0.004, y - 0.01, d, 0.01, 0.026, long - 0.03, 0x70472f)
  }
  for (const [i, y] of levels.entries()) books(kit, front + 0.035, y + 0.002, a + (i ? 0.03 : 0.3), long - (i ? 0.06 : 0.42), 0.26, -1, 0, 300 + i * 47, 0.17)
  // Flat stacks at the bottom, an old photograph and one upright cover.
  for (let i = 0; i < 6; i++) box(front + 0.09, 0.487 + i * 0.025, a + 0.17, 0.17, 0.023, 0.22, [0x5a3c33, 0x3f5b4e, 0xd8cbaa, 0x7a3a34, 0xe5ddc6, 0x34445a][i], 0.05 * i)
  for (let i = 0; i < 4; i++) box(l + 0.07, 0.49 + i * 0.03, b - 0.16, 0.16, 0.028, 0.22, [0xd9d2bf, 0xf0ead9, 0x8a7a60, 0xece5d2][i], -0.12 * i)
  box(front + 0.022, 1.74, a + 0.43, 0.006, 0.12, 0.17, 0xd8ccb4, 0, 0, 0.12)
  box(front + 0.0185, 1.74, a + 0.43, 0.003, 0.098, 0.145, 0x8d8272, 0, 0, 0.12)
  box(front + 0.02, 0.88, a + 0.24, 0.012, 0.21, 0.15, 0x9a7a62, 0, 0, 0.06)
  box(front + 0.0125, 0.9, a + 0.24, 0.003, 0.12, 0.11, 0x6a5a45, 0, 0, 0.06)
  for (const [z, x] of [[d - 0.16, 0.012], [d + 0.3, 0.004]]) {
    label(glass, front + x, 1.38, z, long * 0.5, 1.76, -1, 0)
    for (const s of [-1, 1]) box(front + x, 1.38, z + s * long * 0.25, 0.004, 1.75, 0.004, 0x9fb5b0)
  }
}

// Suitcase and a canvas of a summer meadow at the end of the bookcase.
function portfolio({ box, face }) {
  const [l, a, r, b] = furniture.portfolio, x = (l + r) / 2 + 0.03, d = (a + b) / 2
  box(x, 0.2, d, 0.15, 0.36, b - a, 0x5b6467)
  box(x, 0.2, d, 0.154, 0.008, b - a + 0.004, 0x31363a)
  box(x, 0.405, d, 0.03, 0.03, 0.12, 0x31363a)
  for (const z of [d - 0.12, d + 0.12]) box(x - 0.078, 0.36, z, 0.008, 0.04, 0.03, 0xb7a36c)
  box(l + 0.022, 0.25, d, 0.022, 0.5, b - a - 0.02, 0xd9c9a6, 0, 0, -0.06)
  face('painting', l + 0.0045, 0.25, d, b - a - 0.03, 0.48, -1, 0, 0xcfffe8)
}

function sofaBed(kit) {
  const { box, block, bolster, pad, cushion } = kit
  const [l, a, r, b] = furniture.sofaBed, d = (a + b) / 2, x = (l + r) / 2, long = b - a
  box(x, 0.06, d, r - l - 0.08, 0.1, long - 0.1, dark)
  block('sprigs', x, 0.25, d, r - l - 0.02, 0.28, long - 0.02, { tint: 0xb98f6d })
  pad('sprigs', x + 0.05, 0.385, d, r - l - 0.1, long - 0.24, 0.1, { skirt: 0.04, turn: true, tint: 0xe9c6a2, size: 0.9 })
  block('sprigs', l + 0.07, 0.64, d, 0.12, 0.54, long - 0.04, { tint: 0xc79d79, shift: 1 })
  bolster('sprigs', [l + 0.075, a + 0.03], [l + 0.075, b - 0.03], 0.92, 0.078, { tint: 0xd9b18b })
  for (let i = 0; i < 2; i++) cushion('sprigs', l + 0.17, 0.68, d + (i - 0.5) * 0.82, 0.82, 0.46, 0.16, 1, 0, { lean: 0.1, tint: 0xe2bd97 })
  for (const s of [-1, 1]) {
    const z = d + s * (long / 2 - 0.07)
    block('sprigs', x, 0.4, z, r - l - 0.02, 0.34, 0.13, { tint: 0xc79d79, shift: 2 + s })
    bolster('sprigs', [l + 0.03, z], [r - 0.01, z], 0.58, 0.074, { tint: 0xd9b18b })
  }
  // Made up for the night: a sheet, the pillow at the end by the desk, a blue quilt that has been
  // thrown back a little, and a striped blanket over the feet.
  pad('crochet', x + 0.09, 0.432, d, r - l - 0.18, long - 0.28, 0.066, { skirt: 0.07, wrinkle: 0.003 })
  pad('crochet', x + 0.09, 0.482, a + 0.37, 0.44, 0.42, 0.115, { skirt: 0.03, wrinkle: 0.006 })
  pad('swans', x + 0.1, 0.462, d + 0.26, r - l - 0.14, long - 0.8, 0.085, { skirt: 0.17, wrinkle: 0.009, tint: 0xc9d3dc })
  pad('kilim', x + 0.1, 0.49, b - 0.42, r - l - 0.12, 0.44, 0.075, { skirt: 0.19, turn: true, wrinkle: 0.006, tint: 0xe6c98f })
}

// The pull-out shares the blue quilt and striped foot blanket of the sofa.
function unfold({ box, pad, block }, x, head) {
  const [, a, edge, b] = furniture.sofaBed, d = (a + b) / 2
  const width = pullout.edge - edge, length = b - a
  for (const foot of [a + .17, b - .17]) {
    box(pullout.edge - .06, .17, foot, .045, .34, .05, dark)
    box(x, .32, foot, width, .06, .06, cherry)
  }
  block('sprigs', x, .369, d, width, .08, length - .06, { tint: 0xb98f6d })
  pad('crochet', x, .419, d, width, length - .06, .076, { skirt: .083 })
  pad('crochet', x, .485, head, .43, .415, .098, { skirt: .022, wrinkle: .006 })
  pad('swans', x, .465, d + .26, width, length - .8, .08, { skirt: .113, wrinkle: .009, tint: 0xc9d3dc })
  pad('kilim', x, .493, b - .42, width, .44, .075, { skirt: .14, turn: true, wrinkle: .006, tint: 0xe6c98f })
}

function floorQuilt({ pad }, x, head, reverse) {
  const along = n => head + (reverse ? -n : n)
  pad('quilting', x, .012, along(.71), .467, 1.895, .032, { skirt: .01, tint: reverse ? 0xc8dacf : 0xf0ca99, size: .4 })
  pad('crochet', x, .04, head, .405, .36, .072, { skirt: .023, wrinkle: .004 })
  pad(reverse ? 'gingham' : 'sprigs', x, .042, along(1.375), .46, .5, .017, { skirt: .036, wrinkle: .005, size: .32 })
}

// Each extra place is made up only while occupied. Build it once, on
// demand, so a solo visit never needs any additional furniture.
export function studyBedding(root, make) {
  const places = []
  let previous = 0
  return (mask = 0) => {
    if (previous === mask) return
    previous = mask
    for (let i = 1; i < studySleepers.length; ++i) {
      const occupied = !!(mask & (1 << i))
      if (occupied && !places[i]) {
        const group = places[i] = new Group()
        const { head, floor, reverse } = studySleepers[i]
        const kit = make(group)
        if (floor) floorQuilt(kit, ...head, reverse)
        else unfold(kit, ...head)
        kit.finish()
        root.add(group)
      }
      if (places[i]) places[i].visible = occupied
    }
  }
}

// The desk runs under the window. From left to right it carries the printer,
// two wooden speakers with the monitor between them, and a tall white lamp.
function desk({ box, block, cylinder, rod, oval, lathe, sheet, glaze }) {
  const [l, a, r, b] = furniture.desk, x = (l + r) / 2, d = (a + b) / 2, top = 0.78
  block('walnut', x, top - 0.02, d, r - l, 0.038, b - a, { tint: 0xc9a08c, size: 1.8 })
  for (const u of [l + 0.03, r - 0.03]) block('walnut', u, 0.37, d, 0.026, 0.74, b - a - 0.04, { tint: 0xb58d7a })
  box(x, 0.52, a + 0.05, r - l - 0.08, 0.4, 0.018, dark)
  for (const [u, n] of [[r - 0.24, 3], [l + 0.22, 1]]) {
    block('walnut', u, n > 1 ? 0.41 : 0.64, d - 0.01, 0.37, n > 1 ? 0.66 : 0.2, b - a - 0.07, { tint: 0xa9826f })
    for (let i = 0; i < n; i++) {
      const y = (n > 1 ? 0.19 : 0.64) + i * 0.215
      box(u, y, b - 0.036, 0.35, 0.2, 0.016, 0x54301f)
      cylinder(u, y + 0.03, b - 0.02, 0.013, 0.022, 0xc19358, half)
    }
  }
  // White-framed monitor on a round foot.
  const mx = monitor.x, md = monitor.d - 0.026
  lathe(mx, top, md, [[0.02, 0.09], [0.024, 0.03], [0.1, 0.018], [0.115, 0]], white)
  box(mx, 1.09, md, 0.43, 0.375, 0.05, white, 0, -monitor.lean)
  box(mx, monitor.y, monitor.d, monitor.width, monitor.height, 0.006, 0x14171c, 0, -monitor.lean)
  box(mx - 0.09, 1.14, md + 0.0285, 0.1, 0.16, 0.003, 0x232a33, 0, -monitor.lean, 0.2)
  for (let i = 0; i < 4; i++) box(mx + 0.09 + i * 0.022, 0.925, md + 0.037, 0.012, 0.007, 0.006, 0xc9c5b9)
  oval(mx, 1.298, md, 0.035, 0.022, 0.024, 0x26272a)
  // Wood-cased speakers with a black cone and tweeter.
  for (const u of [mx - 0.31, mx + 0.29]) {
    block('walnut', u, top + 0.105, md + 0.03, 0.1, 0.21, 0.12, { tint: 0xf0bfa0, size: 0.4 })
    box(u, top + 0.105, md + 0.092, 0.088, 0.196, 0.005, 0x25201f)
    for (const [y, q] of [[0.07, 0.036], [0.155, 0.02]])
      for (const [k, c] of [[1, 0x4b4747], [0.8, 0x1b191a], [0.34, 0x5d5856]]) cylinder(u, top + y, md + 0.096 + (1 - k) * 0.004, q * k, 0.005, c, half)
  }
  // Cream printer with a sheet waiting in its raised tray.
  const { x: px, d: pd } = studyPrinter
  box(px, top + 0.085, pd, 0.42, 0.15, 0.27, printer)
  box(px, top + 0.15, pd - 0.02, 0.39, 0.06, 0.2, 0xefe8d8)
  box(px, top + 0.055, pd + 0.137, 0.3, 0.05, 0.012, 0x38342f)
  box(px, top + 0.022, pd + 0.19, 0.27, 0.01, 0.13, printer)
  box(px, top + 0.03, pd + 0.18, 0.21, 0.003, 0.14, 0xffffff)
  box(px, top + 0.26, pd - 0.125, 0.26, 0.2, 0.012, printer, 0, 0.3)
  box(px, top + 0.29, pd - 0.115, 0.21, 0.24, 0.003, 0xffffff, 0, 0.3)
  for (const s of [0, 1, 2]) box(printerButton.x + s * .022, printerButton.y, printerButton.d, .012, .008, .012, [0x5da86a, 0x555555, 0xd8a53a][s])
  // Keyboard, mouse, plate and scattered pens.
  box(mx + 0.02, top + 0.012, -3.68, 0.44, 0.02, 0.15, 0x2b2b2e)
  for (let j = 0; j < 4; j++) for (let i = 0; i < 14; i++) box(mx - 0.17 + i * 0.029, top + 0.025, -3.725 + 0.029 * j, 0.024, 0.007, 0.023, 0x4b4b50)
  oval(mx + 0.33, top + 0.016, -3.67, 0.03, 0.02, 0.05, 0x29292c)
  lathe(mx - 0.42, top, -3.76, [[0.115, 0.016], [0.112, 0.018], [0.07, 0.005], [0, 0.005]], 0xf4f3ee)
  oval(mx - 0.44, top + 0.03, -3.76, 0.034, 0.018, 0.027, 0xc48d4a)
  for (const [u, z, a, c] of [[4.98, -3.73, 0.5, 0xd2352b], [5.02, -3.66, -0.3, 0xe2b33c], [4.9, -3.6, 0.1, 0x2c5bb0]])
    rod(u, top + 0.007, z, 0.13 * Math.cos(a), 0, 0.13 * Math.sin(a), 0.004, c)
  // Articulated lamp: two thick white arms and a long flat head.
  const lx = 3.93, ld = -3.74
  lathe(lx, top, ld, [[0.02, 0.05], [0.04, 0.045], [0.1, 0.02], [0.105, 0]], white)
  rod(lx, top + 0.04, ld, 0.16, 0.36, -0.09, 0.02, white)
  oval(lx + 0.16, top + 0.4, ld - 0.09, 0.027, 0.027, 0.027, 0xd8d5cb)
  const head = [[0.14, 0.4, -0.08], [-0.03, 0.66, 0.02]]
  const n = 8
  sheet(glaze, Array.from({ length: 9 }, (_, i) => {
    const t = i / 8, w = 0.03 + 0.03 * Math.sin(Math.min(1, t * 1.6) * half), q = head[0].map((v, k) => v + (head[1][k] - v) * t)
    return Array.from({ length: n + 1 }, (_, j) => {
      const c = (j * 2 * Math.PI) / n
      return [lx + q[0] + 0.02 * Math.cos(c) * 0.8, top + q[1] + 0.016 * Math.cos(c), ld + q[2] + w * Math.sin(c)]
    })
  }), { color: white, closed: true })
}

// Swivel chair on five castors.
export function swivelChair({ cylinder, rod, oval, cushion }) {
  const [s, t, e, f] = furniture.chair, cx = (s + e) / 2, cd = (t + f) / 2
  cylinder(cx, 0.27, cd, 0.028, 0.34, iron)
  for (let i = 0; i < 5; i++) {
    const c = Math.cos(i * 1.257), k = Math.sin(i * 1.257)
    rod(cx, 0.115, cd, 0.24 * c, -0.045, 0.24 * k, 0.02, iron)
    oval(cx + 0.245 * c, 0.03, cd + 0.245 * k, 0.026, 0.03, 0.026, black)
  }
  cushion(null, cx, 0.47, cd - 0.005, 0.47, 0.47, 0.1, 0, -1, { lean: half, tint: 0x2f2d30 })
  rod(cx, 0.44, cd + 0.17, 0, 0.32, 0.075, 0.021, iron)
  cushion(null, cx, 0.86, cd + 0.225, 0.44, 0.52, 0.1, 0, -1, { lean: 0.08, tint: 0x2f2d30, plump: 3 })
}

// A full plastic carrier: creased white sides printed with coloured badges
// above a green band, and two loose handles.
function carrier({ sheet, glaze, print, tube }) {
  const [l, a, r, b] = furniture.bag, x = (l + r) / 2, d = (a + b) / 2, w = (r - l) / 2 - 0.01, e = (b - a) / 2 - 0.005
  const at = (t, y) => {
    const c = Math.cos(t), s = Math.sin(t), full = 0.9 + 0.14 * Math.sin(Math.min(1, y / 0.42) * Math.PI * 0.8)
    const crease = 1 + 0.03 * Math.sin(t * 7 + y * 19) + 0.02 * Math.sin(t * 13 - y * 31), lean = 0.02 * y * Math.sin(t * 2)
    const round = v => Math.sign(v) * Math.abs(v) ** 0.45
    return [x + w * full * crease * round(s) + lean, y + (y > 0.38 ? 0.012 * Math.sin(t * 5) : 0), d - e * full * crease * round(c)]
  }
  const n = 48
  const band = (levels, color, key) => {
    const [map, uv] = key ? print(key) : [glaze]
    sheet(map, levels.map(y => Array.from({ length: n + 1 }, (_, j) => at((j % n) * 2 * Math.PI / n, y))), { uv, size: key && 0.21, color, closed: true,
      shade: (i, j) => 1 + 0.07 * Math.sin((j % n) * 0.92 + levels[i] * 19) })
  }
  band([0.42, 0.38, 0.33, 0.28, 0.23, 0.19, 0.155], 0xf6f5f1, 'badges')
  band([0.155, 0.12, 0.08, 0.05], 0x79b83c)
  band([0.05, 0.02, 0.002], 0xf1efe9)
  for (const s of [-1, 1]) tube(Array.from({ length: 9 }, (_, i) => {
    const t = i / 8
    return [x - 0.055 + 0.11 * t + s * 0.01, 0.4 + 0.085 * Math.sin(t * Math.PI), d + s * (0.05 + 0.03 * Math.sin(t * Math.PI))]
  }), 0.007, 0xf3f1ea, { segments: 6 })
}

export function study(kit, { books, armchair }) {
  const { box, cylinder, lathe, board, ficus, face, oval } = kit
  bookcase(kit, books)
  portfolio(kit)
  sofaBed(kit)
  desk(kit)
  // Honeycomb armchair between the television and the books, with a still
  // life standing behind it and a watercolour above.
  armchair(kit, 'studyChair', -1)
  const wall = 6.318, d = (furniture.studyChair[1] + furniture.studyChair[3]) / 2
  box(wall - 0.012, 1.19, d + 0.02, 0.016, 0.4, 0.58, 0x2a2438)
  face('nasturtiums', wall - 0.021, 1.19, d + 0.02, 0.575, 0.395, -1, 0, 0xd2c6cc)
  box(wall - 0.012, 1.86, d - 0.1, 0.02, 0.58, 0.43, 0xa0653a)
  face('wash', wall - 0.0235, 1.86, d - 0.1, 0.37, 0.52, -1, 0)
  // Shopping bag with coloured dots beside the television.
  carrier(kit)
  // Rolled window screens behind the open door, and the ficus by the desk.
  const [p, q, u, v] = furniture.deskPlant, px = (p + u) / 2, pd = (q + v) / 2
  lathe(px, 0, pd, [[0.13, 0.27], [0.138, 0.262], [0.136, 0.23], [0.092, 0]], 0xf3f1ea)
  board(px, 0.245, pd, 0.125, 0.125, 0.01, 0x35261c)
  ficus(px, 0.25, pd, 1.9, 0.29, { count: 128, from: 0.08, lean: [0.1, -0.03], broad: 1.25, tints: [0xb9cfa4, 0xa5bd93, 0xcadcae, 0x93ab86], limits: [[3.33, 4.0], [-4.13, -3.5]] })
  cylinder(3.36, 1.329, -4.27, 0.022, 2.658, 0xf5f2ed)
}
