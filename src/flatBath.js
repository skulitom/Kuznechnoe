import * as T from 'three'
import { flatHeight as H, furniture, rooms } from './flatPlan.js'
import { tile, tiles } from './flatTiles.js'

const chrome = 0xc3c9ca, steel = 0xa5adae, iron = 0x2e2b2c, white = 0xfbfaf5, plastic = 0xf0f1ee, wood = 0xb9803f
const { sin, cos, PI, abs, sign, min, max, exp } = Math
const half = PI / 2
const centre = ([l, a, r, b]) => [(l + r) / 2, (a + b) / 2]

// The tiled faces of the bathroom, just clear of the plaster. The curtain
// hangs along the bath, at its near end, until somebody takes a shower.
export const wet = { end: 0.155, left: -3.105, right: -1.645, near: 1.985 }
export const curtain = { d: -2.352, from: 1.43, to: 1.94, top: 2, hem: 0.4 }

// A closed outline seen from above: rounder as `n` falls to two. The front
// edge can draw in at the middle.
function outline(cx, cd, rx, rd, y, n = 2, dip = 0) {
  const round = v => sign(v) * abs(v) ** (2 / n)
  return Array.from({ length: 37 }, (_, i) => {
    const s = sin(i * PI / 18), q = round(-cos(i * PI / 18))
    return [cx + rx * round(s) - (s > 0 ? dip * s * exp(-((q * 1.9) ** 2)) : 0), y, cd + rd * q]
  })
}

// Lay the courses from the floor up: cream, a brown band at the height of the
// basin, and cream again to the ceiling.
function tiled({ label, print }, across, top, place) {
  const { wide, course, band } = tile
  const courses = [['bamboo', band], ...[-4, -2, 1, 3, 5].map(i => ['cream', band + i * course])]
  const [from, to] = across, [low, high] = top
  for (const [key, base] of courses) {
    const tall = key === 'bamboo' ? course : 2 * course, a = max(low, base), b = min(high, base + tall)
    if (b - a < 0.002) continue
    const [ink, [u, v, w, h]] = print(key)
    for (let s = Math.floor(from / wide) * wide; s < to - 0.002; s += wide) {
      const l = max(from, s), r = min(to, s + wide)
      if (r - l < 0.002) continue
      const [x, d, nx, nd, tint] = place((l + r) / 2)
      label(ink, x, (a + b) / 2, d, r - l, b - a, nx, nd,
        [u + (w * (l - s)) / wide, v + (h * (base + tall - b)) / tall, (w * (r - l)) / wide, (h * (b - a)) / tall], tint)
    }
  }
}

function tiling(kit) {
  const { box, face } = kit
  const { end, left, right, near } = wet, long = near - end, wide = right - left, top = H - 0.02
  tiled(kit, [0, wide], [0, top], s => [end, left + s, 1, 0, 0xfffcf6])
  // Start the long walls from the corner behind the basin.
  tiled(kit, [2.25 - long, 2.25], [0, top], s => [end + 2.25 - s, left, 0, 1, 0xf1ece4])
  tiled(kit, [0, long], [0, top], s => [end + s, right, 0, -1, 0xf4efe7])
  const jamb = -2.2715, over = 2.137
  tiled(kit, [0, right - jamb], [0, top], s => [near, right - s, -1, 0, 0xeae4db])
  tiled(kit, [right - jamb, wide], [over, top], s => [near, right - s, -1, 0, 0xeae4db])
  // The brown tile covers the floor as well, and a plain course the skirting.
  const [ink, uv] = kit.print('bamboo')
  for (let x = end; x < near; x += tile.course) for (let k = 0; k < 2; k++) {
    const u = min(near, x + tile.course), a = left + k * tile.wide, b = min(right, a + tile.wide), q = (b - a) / tile.wide
    kit.panel(ink, [[x, 0.004, a], [x, 0.004, b], [u, 0.004, b], [u, 0.004, a]], [uv[0], uv[1], uv[2] * q, uv[3] * (u - x) / tile.course], 0xb59a92)
  }
  for (const d of [left + 0.012, right - 0.012]) box((end + near) / 2, 0.045, d, long, 0.09, 0.026, 0xd8c9b2)
  box(end + 0.012, 0.045, (left + right) / 2, 0.026, 0.09, wide, 0xd8c9b2)
  box(near - 0.012, 0.045, (right + jamb) / 2, 0.026, 0.09, right - jamb, 0xd8c9b2)
  // Little brown inserts, one here and there.
  for (const [d, y] of [[-2.485, 1.45], [-1.9, 2.21]]) face('decor', end + 0.003, y, d, 0.062, 0.094, 1, 0)
  for (const [x, y] of [[0.78, 2.06], [0.47, 1.5], [1.53, 1.5]]) face('decor', x, y, left + 0.003, 0.062, 0.094, 0, 1)
  face('decor', 1.03, 1.62, right - 0.003, 0.062, 0.094, 0, -1)
}

function bath({ box, cylinder, panel, lathe, glaze }) {
  // A rolled rim, sloping enamel sides and a flat bottom. Join rounded
  // rectangles in one batch so the bath has depth up close.
  function bowl(x, d, profiles) {
    let previous
    for (const [y, w, length, r, color] of profiles) {
      const ring = []
      for (let i = 0; i < 4; i++) {
        const cx = x + (i === 0 || i === 3 ? 1 : -1) * (w / 2 - r)
        const cz = d + (i < 2 ? 1 : -1) * (length / 2 - r)
        for (let j = 0; j <= 5; j++) {
          const a = (i + j / 5) * half
          ring.push([cx + r * cos(a), y, cz + r * sin(a)])
        }
      }
      if (previous) for (let i = 0; i < ring.length; i++) {
        const j = (i + 1) % ring.length
        panel(glaze, [previous[i], previous[j], ring[j], ring[i]], undefined, color)
      }
      previous = ring
    }
  }
  const [x, d] = centre(furniture.bath)
  // The door faces -x, so the long side of the bath is on the +d wall.
  for (const s of [-1, 1]) {
    box(x, 0.279, d + s * 0.305, 1.74, 0.504, 0.019, 0xd3dcd9)
    box(x, 0.536, d + s * 0.305, 1.75, 0.036, 0.03, 0xbfcfce)
    box(x + s * 0.866, 0.29, d, 0.019, 0.52, 0.624, 0xc9d3d0)
  }
  bowl(x, d, [
    [0.55, 1.79, 0.66, 0.03], [0.579, 1.79, 0.66, 0.03, 0xb4cbce],
    [0.59, 1.77, 0.642, 0.032, 0xd8ecec], [0.59, 1.6, 0.536, 0.126, 0xc6e0e2],
    [0.576, 1.565, 0.506, 0.13, 0xb9d6d9], [0.42, 1.47, 0.48, 0.145, 0x9dbfc4], [0.269, 1.38, 0.45, 0.16, 0x96babf],
    [0.21, 1.294, 0.4, 0.17, 0xa3c5c9], [0.182, 1.24, 0.35, 0.17, 0xadcdd0], [0.182, 0, 0, 0, 0xb4d2d4],
  ])
  // Strainer and overflow, at the end with the taps.
  lathe(0.52, 0.184, d, [[0, 0.006], [0.037, 0.006], [0.042, 0]], white, { segments: 18 })
  for (let i = 0; i < 8; i++) box(0.52 + 0.022 * cos(i * PI / 4), 0.1912, d + 0.022 * sin(i * PI / 4), 0.013, 0.001, 0.005, iron, i * PI / 4)
  for (const [r, u, c] of [[0.036, 0, chrome], [0.027, 0.004, iron], [0.012, 0.008, chrome]]) cylinder(0.221 + u, 0.468, d, r, 0.012, c, 0, half - 0.35)
  for (const a of [0, half]) box(0.232, 0.468, d, 0.004, 0.05, 0.006, chrome, 0, a, -0.35)

  // A cloth and a dish with a sponge on the corner by the basin.
  box(0.262, 0.6, d - 0.268, 0.16, 0.012, 0.11, 0x25406b, 0.08)
  box(0.24, 0.57, d - 0.327, 0.13, 0.07, 0.008, 0x25406b, 0.08)
  lathe(0.262, 0.606, d - 0.262, [[0.058, 0.016], [0.045, 0.004], [0, 0.004]], 0x8a5a34, { stretch: 0.72, segments: 16 })
  box(0.272, 0.63, d - 0.258, 0.072, 0.034, 0.048, 0xf0672a, -0.25)

  cylinder((wet.end + wet.near) / 2, curtain.top + 0.02, curtain.d, 0.0125, wet.near - wet.end, white, 0, half)
}
// What moves when the curtain is drawn is in waterView.js: its cloth, reaching from `start` to the
// wall, and the rings on the rod.
export const bathCurtain = (kit, start) => kit.drape('blossom', [start, curtain.d], [curtain.to, curtain.d], curtain.top, curtain.hem, { folds: 7, depth: 0.026, flare: 0.02 })
export function curtainRings({ tube }) {
  for (let i = 0; i < 9; i++) {
    const u = curtain.from + (i + 0.5) * (curtain.to - curtain.from) / 9
    tube(Array.from({ length: 9 }, (_, k) => [u, curtain.top + 0.012 + 0.022 * sin(k * PI / 4), curtain.d + 0.022 * cos(k * PI / 4)]), 0.003, white, { segments: 5 })
  }
}

function basin(kit) {
  const { sheet, glaze, cylinder, tube, lathe, box, oval } = kit
  const [, a, , b] = furniture.basin, d = (a + b) / 2 - 0.02, x = wet.end + 0.232, sky = 0x8fc0d8
  // Drawn from the drain out over the rim and down underneath.
  const rows = [
    outline(x + 0.03, d, 0.001, 0.001, 0.716), outline(x + 0.03, d, 0.05, 0.06, 0.717), outline(x + 0.034, d, 0.105, 0.155, 0.733, 2.2),
    outline(x + 0.037, d, 0.14, 0.205, 0.772, 2.5), outline(x + 0.037, d, 0.158, 0.232, 0.822, 2.7, 0.008), outline(x + 0.034, d, 0.17, 0.245, 0.845, 2.8, 0.014),
    outline(x + 0.016, d, 0.202, 0.268, 0.852, 3, 0.022), outline(x, d, 0.226, 0.284, 0.853, 3.2, 0.026), outline(x, d, 0.234, 0.292, 0.842, 3.2, 0.026),
    outline(x, d, 0.234, 0.293, 0.8, 3.2, 0.024), outline(x, d, 0.222, 0.277, 0.772, 3, 0.02), outline(x - 0.01, d, 0.165, 0.2, 0.722, 2.6),
    outline(x - 0.02, d, 0.1, 0.12, 0.682), outline(x - 0.02, d, 0.05, 0.05, 0.665),
  ]
  sheet(glaze, rows, { color: sky, closed: true, shade: i => [0.78, 0.8, 0.84, 0.88, 0.96, 1.04, 1.06, 1.07, 1.05, 1.03, 0.95, 0.8, 0.7, 0.6][i] })
  cylinder(x + 0.03, 0.718, d, 0.021, 0.005, steel)
  cylinder(x + 0.03, 0.7205, d, 0.012, 0.003, iron)

  // Soap in its dish, mouthwash and liquid soap on the back of the basin.
  lathe(x - 0.15, 0.856, d - 0.09, [[0.045, 0.02], [0.034, 0.004], [0, 0.004]], 0x6d5a52, { stretch: 1.3, segments: 18 })
  oval(x - 0.15, 0.876, d - 0.09, 0.026, 0.013, 0.038, 0xe9d7bd)
  const back = x - 0.175
  lathe(back, 0.852, d + 0.035, [[0.013, 0.158], [0.026, 0.142], [0.029, 0.12], [0.029, 0.006], [0.026, 0]], 0x1f6a48, { segments: 16 })
  lathe(back, 0.852, d + 0.035, [[0, 0.192], [0.015, 0.19], [0.016, 0.158]], white, { segments: 14 })
  box(back + 0.028, 0.925, d + 0.035, 0.004, 0.06, 0.036, 0xcfe0cd)
  lathe(back + 0.004, 0.852, d + 0.108, [[0.014, 0.142], [0.03, 0.128], [0.033, 0.1], [0.032, 0.006], [0.028, 0]], 0xf3ece0, { segments: 16, stretch: 1.1 })
  lathe(back + 0.004, 0.852, d + 0.108, [[0.007, 0.182], [0.007, 0.16], [0.015, 0.158], [0.015, 0.142]], 0x2a48a0, { segments: 12 })
  box(back + 0.02, 1.037, d + 0.108, 0.05, 0.012, 0.016, 0x2a48a0)
  box(back + 0.0355, 0.92, d + 0.108, 0.003, 0.05, 0.036, 0xf0b45e)
  oval(back + 0.036, 0.957, d + 0.108, 0.003, 0.011, 0.018, 0x274a94)

  // Bottle trap, its waste pipe and the pipes along the wall.
  const px = x - 0.02
  cylinder(px, 0.62, d, 0.019, 0.1, plastic)
  lathe(px, 0.44, d, [[0.026, 0.14], [0.036, 0.135], [0.036, 0.1], [0.032, 0.095], [0.032, 0.03], [0.036, 0.025], [0.034, 0]], plastic, { segments: 16 })
  tube([[px, 0.545, d + 0.02], [px, 0.552, d + 0.075], [px - 0.02, 0.53, d + 0.115], [px - 0.07, 0.42, d + 0.128], [px - 0.13, 0.27, d + 0.13], [px - 0.135, 0.17, d + 0.13]], 0.016, 0x8f8a84)
  cylinder(px - 0.135, 0.175, d + 0.13, 0.027, 0.06, plastic)
  cylinder(0.232, 0.112, (wet.left + wet.right) / 2 - 0.36, 0.045, 0.74, 0x6f7a86, half)
  cylinder(px - 0.135, 0.135, d + 0.13, 0.034, 0.05, 0x6f7a86)
  for (const y of [0.3, 0.39]) {
    cylinder(0.182, y, -2.71, 0.012, 0.78, 0xddcfb8, half)
    cylinder(0.182, y, -2.94, 0.018, 0.035, 0xc6b79f, half)
  }

  // Below it: nested washbowls, a dark bottle and a wooden washboard.
  const [gx, gd] = [0.5, -2.57]
  lathe(gx, 0, gd, [[0.176, 0.162], [0.182, 0.155], [0.176, 0.146], [0.142, 0.01], [0.13, 0]], 0x2f8f45, { segments: 26 })
  lathe(gx, 0.03, gd, [[0, 0.012], [0.1, 0.014], [0.146, 0.142], [0.16, 0.146], [0.163, 0.138], [0.15, 0.12]], 0xcdd2c4, { segments: 26 })
  lathe(0.3, 0, -2.865, [[0.013, 0.262], [0.015, 0.225], [0.043, 0.175], [0.044, 0.02], [0.038, 0]], 0x33201a, { segments: 16 })
  lathe(0.3, 0.25, -2.865, [[0, 0.03], [0.016, 0.029], [0.016, 0]], 0x2f6fae, { segments: 12 })
  lathe(0.3, 0.07, -2.865, [[0.0446, 0.07], [0.0446, 0]], 0xb0854f, { segments: 16 })
  // The board stands on the floor and leans back against the side wall.
  const lean = t => [0.74 * t, -2.93 - 0.135 * t], slope = Math.atan2(0.135, 0.74)
  for (const u of [0.24, 0.55]) { const [y, z] = lean(0.5); box(u, y, z, 0.032, 0.75, 0.028, 0x8a5226, 0, slope) }
  for (const [t, w] of [[0.05, 0.03], [0.8, 0.03], [0.97, 0.05]]) { const [y, z] = lean(t); box(0.395, y, z, 0.29, w, 0.024, 0x7c4822, 0, slope) }
  for (let i = 0; i < 25; i++) { const [y, z] = lean(0.08 + i * 0.0288); cylinder(0.395, y, z + 0.003, 0.0072, 0.28, i % 2 ? 0xb4babb : 0x8b9294, 0, half) }
}

// Mixer for both the basin and the bath, with a long spout, and the shower.
function taps({ cylinder, rod, tube, lathe, oval, box }) {
  const x = wet.end + 0.07, y = 0.972, d = -2.262
  for (const s of [-1, 1]) {
    cylinder(wet.end + 0.008, y, d + s * 0.076, 0.033, 0.016, chrome, 0, half)
    cylinder(wet.end + 0.02, y, d + s * 0.076, 0.026, 0.012, 0xe2e6e6, 0, half)
    tube([[wet.end + 0.02, y, d + s * 0.076], [x + 0.012, y, d + s * 0.076]], 0.014, chrome, { segments: 14, metal: true })
    tube([[x, y, d + s * 0.06], [x, y, d + s * 0.094]], 0.0205, chrome, { segments: 14, metal: true })
  }
  tube([[x, y, d - 0.07], [x, y, d], [x, y, d + 0.07]], 0.0175, 0xd3d8d8, { segments: 16, metal: true })
  lathe(x, y - 0.005, d, [[0, 0.096], [0.018, 0.094], [0.021, 0.085], [0.021, 0.052], [0.018, 0.048], [0.019, 0]], chrome, { segments: 16 })
  box(x + 0.024, y + 0.09, d, 0.06, 0.009, 0.015, 0xdfe3e3, 0, 0, 0.18)
  // The spout is turned over the basin.
  lathe(x, y - 0.05, d, [[0.015, 0.05], [0.017, 0.012], [0.013, 0]], chrome, { segments: 14 })
  tube([[x, y - 0.032, d - 0.012], [x + 0.03, y - 0.034, d - 0.08], [x + 0.085, y - 0.045, d - 0.22], [x + 0.122, y - 0.053, d - 0.325], [x + 0.127, y - 0.062, d - 0.342], [x + 0.127, y - 0.078, d - 0.344]], 0.0095, 0xd3d8d8, { segments: 12, metal: true })
  // The hose drops in a loop and climbs to the head on the wall.
  const hook = [wet.end + 0.055, 1.88, -2.08]
  const path = [[x, y - 0.03, d + 0.05], [x + 0.006, y - 0.1, d + 0.048], [x + 0.014, y - 0.185, d + 0.014], [x + 0.03, y - 0.222, d + 0.026], [x + 0.04, y - 0.185, d + 0.062], [x + 0.038, y - 0.07, d + 0.075],
    [x + 0.05, 1.12, d + 0.092], [x + 0.055, 1.38, d + 0.124], [x + 0.05, 1.62, d + 0.152], [x + 0.03, 1.78, d + 0.172], [hook[0] + 0.012, 1.84, hook[2]]]
  const curve = new T.CatmullRomCurve3(path.map(p => new T.Vector3(...p))).getPoints(52).map(p => p.toArray())
  tube(curve, 0.0068, 0xaeb4b5, { segments: 7 })
  for (let i = 1; i < 52; i += 1) { const [u, v, w] = curve[i]; oval(u, v, w, 0.0078, 0.0045, 0.0078, 0xd6dada) }
  cylinder(wet.end + 0.008, 1.87, hook[2], 0.031, 0.016, chrome, 0, half)
  rod(wet.end + 0.012, 1.87, hook[2], 0.045, 0.004, 0, 0.012, chrome)
  tube([[hook[0] + 0.012, 1.845, hook[2]], [hook[0] + 0.04, 1.995, hook[2]]], 0.0115, 0xd3d8d8, { segments: 12, metal: true })
  const [hx, hy] = [hook[0] + 0.05, 2.02]
  cylinder(hx, hy, hook[2], 0.047, 0.022, chrome, 0, half - 0.55)
  cylinder(hx + 0.011, hy - 0.007, hook[2], 0.04, 0.008, 0x8f9799, 0, half - 0.55)
}

// One long bend of steel pipe, warmed by the hot water.
function dryer({ tube, box, cylinder }) {
  const x = wet.end + 0.07, r = 0.1, from = -2.415, to = -1.955, path = [[x, 1.805, -1.79]]
  for (const [i, y] of [1.805, 1.605, 1.405].entries()) {
    const left = i % 2 === 0, z = left ? from : to
    for (let k = 0; k <= 10; k++) {
      const a = (k * PI) / 10
      path.push([x, y - r + r * cos(a), z + (left ? -1 : 1) * r * sin(a)])
    }
  }
  path.push([x, 1.205, -1.79])
  tube(path, 0.0165, 0xc2c6c4, { segments: 16, metal: true })
  for (const y of [1.805, 1.205]) {
    cylinder((x + wet.end) / 2, y, -1.79, 0.0165, 0.078, 0xb3b9ba, 0, half)
    cylinder(wet.end + 0.006, y, -1.79, 0.034, 0.012, chrome, 0, half)
    cylinder(x, y, -1.8, 0.021, 0.03, chrome, half)
  }
  for (const [y, d] of [[1.805, -2.36], [1.205, -1.93]]) {
    box((x + wet.end) / 2, y + 0.02, d, 0.075, 0.012, 0.018, steel)
    box(wet.end + 0.004, y + 0.032, d, 0.006, 0.05, 0.02, steel)
  }
}

// White cabinet with a lit canopy, two open shelves and a mirror whose left
// edge is cut in a slow wave.
function cabinet(kit) {
  const { box, cylinder, lathe, oval, face, rod } = kit
  const l = -3.09, r = -2.56, d = (l + r) / 2, X = wet.end, split = -2.968
  box(X + 0.012, 1.575, d, 0.02, 0.79, r - l, 0xf5f0e4)
  box(X + 0.008, 1.32, l - 0.006, 0.02, 1.3, 0.013, wood)
  // Canopy, with a lamp in its underside and a socket at the left.
  box(X + 0.095, 1.976, d, 0.19, 0.046, r - l + 0.02, 0xf3efe5)
  box(X + 0.2, 1.976, d, 0.05, 0.046, r - l - 0.06, 0xf3efe5)
  for (const u of [l + 0.03, r - 0.03]) cylinder(X + 0.185, 1.976, u, 0.04, 0.046, 0xf3efe5)
  cylinder(X + 0.13, 1.951, d + 0.03, 0.035, 0.006, 0x3b3532)
  lathe(X + 0.13, 1.9455, d + 0.03, [[0.024, 0.004], [0.024, 0], [0, 0]], new T.Color(0xfff3cf).multiplyScalar(2.2), { key: 'bulb' })
  box(X + 0.075, 1.922, split - 0.06, 0.13, 0.06, 0.1, 0xf0ebdf)
  box(X + 0.142, 1.924, split - 0.06, 0.006, 0.048, 0.085, white)
  for (const s of [-1, 1]) cylinder(X + 0.146, 1.924, split - 0.06 + s * 0.012, 0.004, 0.003, iron, 0, half)
  // Shelves.
  box(X + 0.082, 1.187, d, 0.165, 0.02, r - l + 0.006, white)
  box(X + 0.062, 1.53, l + 0.062, 0.125, 0.018, 0.124, white)

  // Upper shelf: brushes in a teal cup and a box of toothpaste.
  const brush = (x, y, z, dx, dd, c) => {
    rod(x, y, z, dx, 0.13, dd, 0.0036, c)
    box(x + dx * 1.1, y + 0.143, z + dd * 1.1, 0.01, 0.028, 0.012, 0xeaf0f2)
    box(x + dx * 1.1 + 0.006, y + 0.143, z + dd * 1.1, 0.007, 0.024, 0.01, c)
  }
  lathe(X + 0.068, 1.539, l + 0.042, [[0.028, 0.092], [0.033, 0.096], [0.031, 0.01], [0.029, 0]], 0x1f8290, { segments: 18 })
  for (const [i, c] of [0x4f9fd0, 0xf0f2f2, 0x2f6fb0, 0x57b3a5, 0xe6e9ea].entries()) brush(X + 0.068, 1.575, l + 0.042, 0.015 * cos(i * 1.3), 0.024 * sin(i * 1.9), c)
  box(X + 0.075, 1.598, l + 0.098, 0.032, 0.118, 0.036, 0x2c62b0, 0.1)
  box(X + 0.0925, 1.61, l + 0.097, 0.003, 0.05, 0.026, 0xe8eef6, 0.1)
  // Lower shelf: a tumbler of brushes and two teal pump bottles.
  lathe(X + 0.06, 1.198, l + 0.032, [[0.029, 0.105], [0.024, 0]], 0xd5e6ec, { glass: true, segments: 16 })
  for (const [i, c] of [0x2f9f98, 0xf2f3f2, 0x3b7fc0].entries()) brush(X + 0.06, 1.21, l + 0.032, 0.014 * cos(i * 2), 0.018 * sin(i * 2.3) - 0.004, c)
  for (const [x, z, c] of [[0.075, 0.135, 0x1a8f8a], [0.112, 0.098, 0x1fa99f]]) {
    lathe(X + x, 1.198, l + z, [[0.012, 0.152], [0.017, 0.142], [0.03, 0.112], [0.034, 0.02], [0.031, 0]], c, { segments: 18, stretch: 0.95 })
    lathe(X + x, 1.198, l + z, [[0.006, 0.19], [0.006, 0.172], [0.014, 0.17], [0.014, 0.15]], white, { segments: 12 })
    box(X + x + 0.012, 1.392, l + z, 0.048, 0.012, 0.016, white)
  }
  lathe(X + 0.112, 1.198, l + 0.098, [[0.0345, 0.07], [0.0353, 0.022]], 0xeaf3f1, { segments: 18, stretch: 0.95 })
  oval(X + 0.14, 1.203, l + 0.158, 0.01, 0.006, 0.01, 0x7fc33a)

  // On top: cotton, a packet, two clear bottles and a bowl.
  box(X + 0.1, 2.06, l + 0.06, 0.15, 0.118, 0.13, 0xf6f3ee, 0.05)
  face('pack', X + 0.1765, 2.06, l + 0.058, 0.115, 0.1, 1, 0)
  box(X + 0.1, 2.075, l + 0.19, 0.12, 0.15, 0.105, 0xf3f1ec, -0.04)
  face('pack', X + 0.1615, 2.075, l + 0.192, 0.1, 0.14, 1, 0)
  for (const [z, c] of [[0.272, 0xe9edf0], [0.318, 0xe08a4a]]) {
    lathe(X + 0.1, 1.999, l + z, [[0.009, 0.125], [0.021, 0.1], [0.022, 0]], 0xdbe5ea, { glass: true, segments: 14 })
    lathe(X + 0.1, 1.999, l + z, [[0.0215, 0.07], [0.0215, 0.02]], 0xe7ecee, { segments: 14 })
    lathe(X + 0.1, 1.999, l + z, [[0, 0.15], [0.011, 0.148], [0.011, 0.12]], c, { segments: 10 })
  }
  lathe(X + 0.11, 1.999, r - 0.075, [[0, 0.012], [0.05, 0.016], [0.068, 0.075], [0.073, 0.076], [0.074, 0.068], [0.05, 0]], 0x8c9fb5, { segments: 22 })
}

// The mirror looks into a painted copy of the room behind the viewer. Follow
// the reflected ray to the tiles, the curtain or out through the door. A long
// shower steams it over, and then a face shows that a finger once drew there.
function mirror(root, map, light, { mist, cloth }) {
  const steps = 22, low = 1.2, high = 1.93, x = wet.end + 0.0265, right = -2.566
  const points = [], index = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, y = low + (high - low) * t
    points.push(x, y, 2.952 - 0.016 * sin(t * 5.2 + 0.6) + 0.02 * t, x, y, -right)
    if (i < steps) index.push(2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(new Array(points.length / 3 * 2).fill(0), 2))
  geometry.setIndex(index)
  const material = new T.MeshBasicMaterial({ map, side: T.DoubleSide })
  light(material)
  const lit = material.onBeforeCompile
  const n = v => v.toFixed(4), region = key => `vec4(${tiles[key].map(n).join()})`
  material.onBeforeCompile = function (shader, renderer) {
    lit.call(this, shader, renderer)
    Object.assign(shader.uniforms, { bathMist: mist, bathCloth: cloth })
    shader.vertexShader = 'varying vec3 vEye;\n' + shader.vertexShader.replace('#include <project_vertex>', `
      vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;
      #include <project_vertex>
    `)
    // The helpers read the map, so they go after its declaration.
    const helpers = `varying vec3 vEye; uniform float bathMist, bathCloth;
      float finger(vec2 p) {
        float ring = abs(length(p) - .088), smile = abs(length(p - vec2(0., .006)) - .05);
        if (p.y > -.012) smile = min(length(p - vec2(.047, -.012)), length(p + vec2(.047, .012)));
        vec2 eye = vec2(abs(p.x) - .031, max(0., abs(p.y - .026) - .009));
        return 1. - smoothstep(.0045, .0085, min(min(ring, smile), length(eye)));
      }
      vec3 inked(vec4 box, vec2 at) {
        return textureLod(map, vec2(box.x + at.x * box.z, 1. - box.y - (1. - at.y) * box.w), 1.).rgb;
      }
      vec3 tiled(vec2 at) {
        float course = (at.y - ${n(tile.band)}) / ${n(tile.course)}, along = fract(at.x / ${n(tile.wide)});
        if (course > 0. && course < 1.) return inked(${region('bamboo')}, vec2(along, course));
        return inked(${region('cream')}, vec2(along, fract((course - 1.) * .5)));
      }
      // Side walls keep z, the walls at either end keep x.
      vec3 behind(vec3 p, vec3 r) {
        vec3 t = (vec3(${n(wet.near)}, r.y > 0. ? ${n(H - 0.03)} : .01, r.z > 0. ? ${n(-wet.left)} : ${n(-wet.right)}) - p) / r;
        float reach = min(t.x, min(t.y, t.z));
        vec3 q = p + r * reach, seen;
        if (reach == t.y) seen = r.y > 0. ? vec3(.86,.8,.68) : inked(${region('bamboo')}, fract(q.zx / vec2(.75,.35))) * .6;
        else if (reach == t.z) {
          bool leaf = r.z > 0. && q.x > 1.262 && q.y < 2.05;
          seen = leaf ? vec3(.78,.76,.71) : tiled(vec2(q.x - ${n(wet.end)}, q.y));
        } else if (q.z > 2.27 && q.y < 2.14) {
          seen = vec3(.86,.84,.79);
          if (q.z > 2.34 && q.z < 3.042 && q.y < 2.07) {
            // Out in the dim passage stands the open door of the kitchen.
            vec3 e = p + r * ((3.135 - p.x) / r.x);
            seen = e.y < 0. ? vec3(.2,.11,.075) : e.y > 2.03 ? vec3(.17,.14,.1) : vec3(.4,.37,.33);
            if (e.y > 1.03 && e.y < 1.9 && e.z > 2.25 && e.z < 3.03) seen = inked(${region('reeds')}, vec2((e.z - 2.25) / .78, (e.y - 1.03) / .87)) * .62;
            else if (e.y > 1. && e.y < 1.93 && e.z > 2.22 && e.z < 3.06) seen = vec3(.3,.275,.24);
          }
        } else seen = tiled(vec2(q.z - ${n(-wet.right)}, q.y));
        // Contact shading in the corners of the reflected room.
        vec3 edge = min(q - vec3(${n(wet.end)}, 0., ${n(-wet.right)}), vec3(${n(wet.near)}, ${n(H)}, ${n(-wet.left)}) - q);
        float middle = edge.x + edge.y + edge.z - min(edge.x, min(edge.y, edge.z)) - max(edge.x, max(edge.y, edge.z));
        seen *= .74 + .26 * smoothstep(0., .4, middle);
        float cloth = (${n(-curtain.d)} - p.z) / r.z;
        vec3 c = p + r * cloth;
        if (cloth > 0. && cloth < reach && c.x > bathCloth && c.x < ${n(curtain.to)} && c.y > ${n(curtain.hem)} && c.y < ${n(curtain.top)}) {
          float u = (c.x - bathCloth) / (${n(curtain.to)} - bathCloth);
          seen = inked(${region('blossom')}, vec2(1. - u, (c.y - ${n(curtain.hem)}) / ${n(curtain.top - curtain.hem)})) * (.8 + .17 * sin(u * 44.));
        }
        return seen;
      }
    `
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', helpers + 'void main() {')
      .replace('#include <opaque_fragment>', `
        vec3 way = normalize(vFlat - vEye);
        way.x = abs(way.x);
        // A little silver, and the glow of the lamp above.
        outgoingLight = behind(vFlat, way) * vec3(.9,.83,.74) * min(lit, 1.15) + vec3(.02,.024,.024) * field.a;
        outgoingLight *= 1. + .5 * field.a * exp(-9. * (${n(high)} - vFlat.y));
        // It starts at the top, where the air is warmest.
        float fog = smoothstep(0., 1., 1.9 * bathMist - 1.1 * (${n(high)} - vFlat.y));
        fog *= .9 - .8 * finger(vec2(2.745 - vFlat.z, vFlat.y - 1.56));
        outgoingLight = mix(outgoingLight, vec3(.8,.81,.79) * min(lit, 1.15), fog);
        #include <opaque_fragment>
      `)
  }
  root.add(new T.Mesh(geometry, material))
}

// Chrome rail with loose hooks, and the towels hanging from them.
function towels({ cylinder, tube, sheet, print, oval, lathe, rod }) {
  const y = 1.74, wall = wet.left, d = wall + 0.075, from = 0.36, to = 0.98
  tube([[from, y, d], [to, y, d]], 0.0095, chrome, { segments: 14, metal: true })
  lathe(from, y - 0.013, d, [[0, 0.026], [0.012, 0.02], [0.013, 0.007], [0, 0]], chrome, { segments: 12 })
  for (const u of [to - 0.02, from + 0.05]) {
    for (const [r, s, h] of [[0.036, 0.006, 0.012], [0.028, 0.016, 0.01], [0.012, 0.045, 0.06]]) cylinder(u, y, wall + s, r, h, chrome, half)
    oval(u, y, d, 0.016, 0.016, 0.016, 0xd9dddd)
  }
  const hook = u => {
    cylinder(u, y, d, 0.014, 0.012, 0xd9dddd, 0, half)
    tube([[u, y - 0.01, d + 0.004], [u, y - 0.04, d + 0.012], [u, y - 0.075, d + 0.004], [u, y - 0.088, d + 0.02], [u, y - 0.08, d + 0.04], [u, y - 0.06, d + 0.046]], 0.0042, chrome, { segments: 9, metal: true })
  }
  // Cloth caught at one point: it opens out below and its hem runs to a tip.
  const hang = (key, u, depth, wide, long, { tint = 0xffffff, tip = 0.35, folds = 3, slant = 0, part = [0, 1] } = {}) => {
    const [map, [p, q, w, h]] = print(key), levels = [0, 0.05, 0.14, 0.3, 0.5, 0.75, 1], n = 24
    for (const face of [1, -1]) sheet(map, levels.map(t => Array.from({ length: n + 1 }, (_, j) => {
      const s = 2 * (face > 0 ? j : n - j) / n - 1, open = 0.09 + 0.91 * min(1, t * 1.9) ** 0.8
      const wave = sin(s * folds * PI + 1.1 + t) * 0.026 * (0.35 + t) * (1 - 0.3 * abs(s))
      return [u - 0.5 * wide * s * open + slant * t, y - 0.085 - long * t * (1 - tip * abs(s) ** 1.4) + 0.012 * (1 - s * s) * (1 - t),
        depth + wave + face * (0.004 + 0.012 * (1 - t))]
    })), { uv: face > 0 ? [p + part[0] * w, q, (part[1] - part[0]) * w, h] : [p + part[1] * w, q, (part[0] - part[1]) * w, h], color: tint,
      shade: (i, j) => 0.9 + 0.13 * sin((2 * (face > 0 ? j : n - j) / n - 1) * folds * PI + 1.1 + levels[i]) })
  }
  for (const u of [0.44, 0.53, 0.62, 0.73, 0.87]) hook(u)
  hang('plush', 0.45, d - 0.012, 0.2, 0.8, { tint: 0xe48a9c, tip: 0.12, folds: 2 })
  hang('plush', 0.54, d + 0.0, 0.2, 0.62, { tint: 0xf4f0ea, tip: 0.2, folds: 2 })
  hang('terry', 0.65, d + 0.03, 0.22, 0.88, { tip: 0.1, folds: 2, slant: -0.03 })
  hang('waffle', 0.87, d + 0.025, 0.38, 0.8, { tip: 0.42, folds: 2.4, slant: 0.02 })
  // The striped one hangs by a wide green loop.
  tube([[0.65, y - 0.076, d + 0.024], [0.652, y - 0.1, d + 0.036], [0.65, y - 0.135, d + 0.034]], 0.013, 0x557f7d)
  rod(0.62, y - 0.02, d + 0.01, 0.004, -0.09, 0.004, 0.006, 0x3f7f4a)
}

export function bathroom(kit, root, glass) {
  tiling(kit)
  bath(kit)
  basin(kit)
  taps(kit)
  dryer(kit)
  cabinet(kit)
  mirror(root, kit.wet, kit.light, glass)
  towels(kit)
}

// The lid is up while somebody sits there, and until the water has gone down.
const seat = 0.7
export function toiletLid({ sheet, glaze }) {
  const [, d] = centre(furniture.wc)
  sheet(glaze, [outline(seat, d, 0.001, 0.001, 0.443), outline(seat, d, 0.15, 0.12, 0.44, 2.3), outline(seat, d, 0.212, 0.18, 0.434, 2.4), outline(seat, d, 0.222, 0.188, 0.426, 2.4),
    outline(seat, d, 0.222, 0.188, 0.418, 2.4), outline(seat, d, 0.2, 0.165, 0.416, 2.4), outline(seat, d, 0.001, 0.001, 0.418)], { color: 0xfdfdfb, closed: true, shade: i => i < 5 ? 1 : 1.42 })
}

// Honey-coloured panels hide the pipes behind the toilet. The water heater
// fills the open niche above, over a cupboard with a round white knob.
export function toilet(kit) {
  const { box, cylinder, lathe, oval, rod, tube, face, print, sheet, glaze } = kit
  const [, a, , b] = rooms.toilet, l = a + 0.05, r = b - 0.05, X = 0.47, honey = 0xe2c698, trim = 0xf6f3ea
  const [, d] = centre(furniture.wc)
  const slab = (y0, y1, d0, d1) => box(X - 0.012, (y0 + y1) / 2, (d0 + d1) / 2, 0.024, y1 - y0, d1 - d0, honey)
  // Panel with a stepped opening around the cistern.
  slab(0, 0.945, l, d - 0.205)
  slab(0, 0.945, d + 0.205, r)
  slab(0, 0.405, d - 0.205, d + 0.205)
  slab(0.822, 0.945, d - 0.205, d - 0.11)
  box(0.2, 0.68, d, 0.02, 0.6, 0.5, 0x33261d)
  for (const [y, z, h, w] of [[0.822, d - 0.158, 0.008, 0.095], [0.88, d - 0.11, 0.125, 0.008], [0.61, d - 0.205, 0.425, 0.008], [0.67, d + 0.205, 0.55, 0.008]]) box(X + 0.002, y, z, 0.03, h, w, trim)
  box(0.33, 0.4, d, 0.28, 0.012, 0.41, 0x2c2119)
  for (const s of [-1, 1]) box(0.33, 0.68, d + s * 0.214, 0.27, 0.58, 0.012, 0x33261d)
  // Cupboard doors, in three boards.
  const low = 0.965, high = 1.4, wide = r - l - 0.05
  slab(low, high, l + 0.02, r - 0.02)
  for (const y of [0.952, 1.408]) box(X + 0.002, y, (l + r) / 2, 0.034, 0.024, r - l, trim)
  for (const z of [l + 0.012, r - 0.012]) box(X + 0.002, H / 2, z, 0.034, H - 0.1, 0.024, trim)
  for (const s of [-1, 1]) box(X + 0.0005, (low + high) / 2, (l + r) / 2 + (s * wide) / 6, 0.002, high - low, 0.004, 0x9a7c50)
  oval(X + 0.02, 1.185, l + 0.055, 0.017, 0.02, 0.02, trim)
  cylinder(X + 0.006, 1.185, l + 0.055, 0.01, 0.02, trim, 0, half)
  for (const y of [low + 0.05, high - 0.05]) cylinder(X + 0.003, y, r - 0.04, 0.005, 0.004, iron, 0, half)
  // Wooden sill and posts of the niche.
  box(0.32, 1.432, (l + r) / 2, 0.34, 0.026, r - l, wood)
  for (const z of [l + 0.042, r - 0.042]) box(X - 0.02, (1.445 + H) / 2, z, 0.05, H - 1.445, 0.036, wood)
  box(X - 0.02, H - 0.09, (l + r) / 2, 0.05, 0.05, r - l, wood)

  // Water heater with its panel, a sheet of instructions and the pipes.
  const hx = 0.365, hd = d + 0.01, base = 1.55
  lathe(hx, base, hd, [[0, 0.97], [0.15, 0.962], [0.2, 0.935], [0.212, 0.9], [0.212, 0.05], [0.204, 0.022], [0.17, 0.004], [0, 0]], 0xfaf9f6, { segments: 34 })
  lathe(hx, base, hd, [[0.2135, 0.06], [0.2135, 0.052]], 0xc9ccca, { segments: 34 })
  box(hx + 0.211, base + 0.19, hd - 0.035, 0.012, 0.2, 0.088, iron)
  face('heater', hx + 0.2175, base + 0.19, hd - 0.035, 0.084, 0.194, 1, 0)
  const [paper, uv] = print('sticker')
  sheet(paper, [0.56, 0.44, 0.32].map(y => Array.from({ length: 7 }, (_, i) => {
    const q = 0.28 + i * 0.105
    return [hx + 0.2136 * cos(q), base + y, hd + 0.2136 * sin(q)]
  })), { uv, shade: () => 1.12 })
  for (const [z, c, w] of [[-0.09, 0xc48a5e, 0.012], [-0.03, 0xd8d2c4, 0.014], [0.03, 0xc48a5e, 0.012], [0.07, 0xb87f54, 0.012]]) cylinder(0.33, 1.5, hd + z, w, 0.13, c)
  for (const z of [-0.09, 0.03]) cylinder(0.33, 1.5, hd + z, 0.02, 0.03, 0xc9a24a)
  box(0.17, 1.5, r - 0.13, 0.02, 0.075, 0.075, white)
  cylinder(0.182, 1.5, r - 0.13, 0.024, 0.006, 0xd9d6cd, 0, half)
  // Drain stack at the right, ribbed lining and a coiled hose at the left.
  cylinder(0.3, 2.02, r - 0.105, 0.052, 1.2, 0xc9c4b8)
  lathe(0.4, 1.446, r - 0.085, [[0.02, 0.1], [0.055, 0.1], [0.055, 0], [0.02, 0]], white, { segments: 20 })
  for (let i = 0; i < 6; i++) box(0.2 + 0.008 * (i % 2), 2.03, l + 0.075 + i * 0.026, 0.018, 1.14, 0.025, i % 2 ? 0xe4e2dc : 0xf7f5f0)
  tube([[0.4, 2.6, l + 0.075], [0.41, 2.3, l + 0.07], [0.42, 2.05, l + 0.085], [0.41, 1.93, l + 0.12], [0.39, 1.96, l + 0.15], [0.38, 2.1, l + 0.15]], 0.011, 0xe6e4dd)

  // Close-coupled toilet: the cistern sits in the opening.
  const pot = 0xfbfbf7
  sheet(glaze, [outline(0.385, d, 0.001, 0.001, 0.8), outline(0.385, d, 0.09, 0.178, 0.799, 6), outline(0.385, d, 0.097, 0.187, 0.79, 6), outline(0.385, d, 0.097, 0.187, 0.772, 6),
    outline(0.385, d, 0.09, 0.18, 0.768, 6), outline(0.385, d, 0.084, 0.162, 0.45, 5), outline(0.385, d, 0.07, 0.14, 0.42, 5)], { color: pot, closed: true })
  cylinder(0.385, 0.806, d - 0.05, 0.02, 0.014, 0x4a3a34)
  oval(0.385, 0.82, d - 0.05, 0.016, 0.012, 0.016, 0x3b2d29)
  const [ex, ed] = [0.39, d + 0.075]
  box(ex, 0.806, ed, 0.09, 0.006, 0.11, 0xc23a34)
  for (const s of [-1, 1]) {
    for (const y of [0.822, 0.842, 0.862]) { box(ex + s * 0.045, y, ed, 0.004, 0.008, 0.11, 0xc23a34); box(ex, y, ed + s * 0.055, 0.09, 0.008, 0.004, 0xc23a34) }
    for (const t of [-1, 0, 1]) { box(ex + s * 0.045, 0.835, ed + t * 0.053, 0.004, 0.06, 0.006, 0xc23a34); box(ex + t * 0.042, 0.835, ed + s * 0.055, 0.006, 0.06, 0.004, 0xc23a34) }
  }
  // The bowl with its water, under the seat.
  sheet(glaze, [outline(seat, d, 0.001, 0.001, 0.262), outline(seat, d, 0.07, 0.056, 0.262), outline(seat, d, 0.112, 0.086, 0.315), outline(seat, d, 0.15, 0.114, 0.385, 2.1), outline(seat, d, 0.166, 0.13, 0.402, 2.2)],
    { color: 0xeef2f0, closed: true, shade: i => [0.74, 0.8, 0.88, 0.96, 1][i] })
  sheet(glaze, [outline(seat, d, 0.001, 0.001, 0.264), outline(seat, d, 0.069, 0.055, 0.264)], { color: 0xa9c4cc, closed: true })
  sheet(glaze, [outline(seat, d, 0.215, 0.178, 0.398, 2.3), outline(seat, d, 0.222, 0.184, 0.372, 2.3), outline(seat - 0.02, d, 0.185, 0.145, 0.27, 2.2),
    outline(seat - 0.05, d, 0.135, 0.103, 0.17), outline(seat - 0.06, d, 0.128, 0.098, 0.08), outline(seat - 0.06, d, 0.155, 0.115, 0.018), outline(seat - 0.06, d, 0.155, 0.115, 0)], { color: pot, closed: true })
  sheet(glaze, [outline(seat, d, 0.158, 0.122, 0.401, 2.2), outline(seat, d, 0.156, 0.12, 0.412, 2.2), outline(seat, d, 0.17, 0.134, 0.4165, 2.3), outline(seat, d, 0.208, 0.174, 0.4165, 2.4),
    outline(seat, d, 0.219, 0.185, 0.41, 2.4), outline(seat, d, 0.219, 0.185, 0.4, 2.4)], { color: 0xfdfdfb, closed: true, shade: i => [0.8, 0.92, 1, 1, 1, 0.95][i] })
  for (const s of [-1, 1]) cylinder(0.492, 0.43, d + s * 0.075, 0.012, 0.045, 0xf0f0ec, half)

  // Left wall: paper under a steel flap, and the brush in its cup.
  const px = 1.02, wall = l + 0.004
  cylinder(px, 0.86, wall + 0.008, 0.029, 0.016, chrome, half)
  cylinder(px, 0.86, wall + 0.05, 0.013, 0.09, chrome, half)
  tube([[px, 0.86, wall + 0.09], [px, 0.835, wall + 0.094], [px, 0.79, wall + 0.092]], 0.009, chrome, { segments: 12, metal: true })
  cylinder(px, 0.738, wall + 0.062, 0.05, 0.1, 0xf4f1ea, 0, half)
  sheet(glaze, Array.from({ length: 9 }, (_, i) => {
    const t = 0.35 + (i * PI) / 9
    return [px + 0.062, px - 0.062].map(u => [u, 0.738 + 0.058 * sin(t), wall + 0.062 - 0.058 * cos(t)])
  }), { color: 0xb4babb })
  for (let i = 0; i < 9; i++) oval(px - 0.035 + (i % 3) * 0.012, 0.757 - Math.floor(i / 3) * 0.012, wall + 0.1205, 0.0032, 0.0032, 0.002, iron)
  box(px, 0.63, wall + 0.113, 0.1, 0.19, 0.003, 0xf7f4ee)
  const bx = 1.1, bd = wall + 0.058
  cylinder(bx, 0.36, wall + 0.006, 0.024, 0.012, chrome, half)
  tube(Array.from({ length: 13 }, (_, i) => [bx + 0.05 * sin(i * PI / 6), 0.4, bd - 0.05 * cos(i * PI / 6)]), 0.0045, chrome, { segments: 6, metal: true })
  lathe(bx, 0.28, bd, [[0.049, 0.13], [0.045, 0.02], [0.034, 0]], 0xe9ede9, { glass: true })
  lathe(bx, 0.284, bd, [[0, 0.002], [0.04, 0]], 0xdfe3df, { segments: 14 })
  rod(bx, 0.33, bd, 0.02, 0.37, 0.012, 0.0062, 0xf7f3e8)
  for (let i = 0; i < 14; i++) rod(bx, 0.33 + 0.004 * (i % 4), bd, 0.034 * cos(i * 0.9), 0.012 * sin(i * 2), 0.034 * sin(i * 0.9), 0.005, 0xfdfcf8)

  // Beside it a bucket with a packet on its blue lid, a dustpan and a broom.
  const [kx, kd] = [0.83, l + 0.115]
  lathe(kx, 0, kd, [[0.098, 0.235], [0.096, 0.2], [0.082, 0]], 0xf0f1ef, { segments: 24 })
  lathe(kx, 0.225, kd, [[0, 0.024], [0.088, 0.026], [0.104, 0.024], [0.105, 0]], 0x24489c, { segments: 24 })
  kit.block('wipes', kx + 0.01, 0.268, kd - 0.004, 0.125, 0.032, 0.135, { size: 0.15 })
  box(0.62, 0.21, l + 0.05, 0.014, 0.3, 0.085, 0x2550ae, 0, 0, 0.16)
  box(0.628, 0.21, l + 0.094, 0.03, 0.3, 0.006, 0x1f4596, 0, 0, 0.16)
  rod(0.597, 0.35, l + 0.05, -0.034, 0.17, 0, 0.012, 0x2550ae)
  // The broom stands on its straw between the bucket and the pan.
  const [sx, sd] = [0.625, l + 0.16]
  for (let i = 0; i < 26; i++) {
    const t = i * 2.4, q = 0.05 * Math.sqrt(i / 26)
    rod(sx - 0.05 + q * 0.4 * cos(t), 0.46, sd + 0.2 * q * sin(t), 0.05 + q * cos(t), -0.45, q * 0.75 * sin(t), 0.0062, [0xd9b26a, 0xc79a52, 0xe6c584][i % 3])
  }
  rod(sx - 0.05, 0.42, sd, -0.018, 0.17, 0, 0.018, 0xcfa65e)
  for (const y of [0.38, 0.43, 0.48]) cylinder(sx - 0.048, y, sd, 0.024, 0.008, 0x9c3a2c)
  rod(sx - 0.066, 0.58, sd, -0.022, 0.2, 0, 0.0165, 0xc62f2b)

  // Right: the cat's tray, dark green under a yellow rim, with its scoop.
  const tx = 0.735, td = r - 0.142
  sheet(glaze, [outline(tx, td, 0.215, 0.128, 0.115, 6), outline(tx, td, 0.19, 0.105, 0, 6)], { color: 0x1c4434, closed: true })
  sheet(glaze, [outline(tx, td, 0.178, 0.098, 0.09, 6), outline(tx, td, 0.19, 0.108, 0.142, 6), outline(tx, td, 0.205, 0.121, 0.15, 6), outline(tx, td, 0.222, 0.136, 0.137, 6), outline(tx, td, 0.224, 0.138, 0.11, 6)],
    { color: 0xf0cf1c, closed: true })
  sheet(glaze, [outline(tx, td, 0.001, 0.001, 0.092), outline(tx, td, 0.186, 0.106, 0.09, 6)], { color: 0x9ba69d, closed: true })
  for (let i = 0; i < 46; i++) oval(tx + 0.166 * sin(i * 2.4) * Math.sqrt(i / 46), 0.091, td + 0.09 * cos(i * 2.4) * Math.sqrt(i / 46), 0.013, 0.005, 0.01, [0xb5beb4, 0x879289, 0xa7b2a8][i % 3])
  for (const s of [-1, 1]) rod(0.505, 0.17, td + 0.035 + s * 0.03, -0.014, 0.12, 0, 0.0045, white)
  tube(Array.from({ length: 9 }, (_, i) => [0.506 - 0.002 * i, 0.16 - 0.028 * sin(i * PI / 8), td + 0.035 - 0.03 * cos(i * PI / 8)]), 0.0045, white, { segments: 6 })
  rod(0.49, 0.29, td + 0.035, -0.012, 0.13, 0, 0.008, white)

  // Ribbed brown runner on white floor covering.
  const [ribs, cut] = print('ribs')
  sheet(ribs, [0.95, 1.45, 1.955].map(x => [-0.227, 0.035, 0.297].map(z => [x, 0.007, d + z])), { uv: cut })
}
