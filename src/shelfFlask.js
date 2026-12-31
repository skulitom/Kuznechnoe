import { steelLight } from './flaskPrint.js'

// Profiles in millimetres, from the inverted drinking cup down to the foot.
// Only the exterior of the closed flask is needed in the shop.
const cup = [
  [251, 0], [251, 24, .77], [252, 25], [252, 27], [250, 28.5], [244, 29], [243, 28.6, .42],
  [242, 29], [240, 29.4], [234, 30.2], [212, 32.2], [211, 32.4, .47], [209, 32.4], [207, 33.8], [204, 33], [204, 26, .38],
]
const shoulder = [
  [205, 26, .4], [201, 30], [186, 38.5], [184, 39.5], [182, 40], [175, 40], [174, 40.2, .36], [173, 40.5], [171, 40.5], [170, 39],
]
const foot = [
  [19, 39], [18, 40.5], [16, 40.5], [15, 40], [7, 40], [6, 40.1, .4], [5, 40.5], [3, 40.5], [0, 38], [0, 35, .65], [2, 32], [2, 0],
]
const steps = 20
const angles = Array.from({ length: steps + 1 }, (_, i) => Math.PI * (2 * i / steps - .5))

export function shelfFlask(w, t, y, v, colour) {
  const turn = (profile, layer, tint, shade) => w.cloth(layer, profile.map(([h, r]) =>
    angles.map(a => [t + .001 * r * Math.sin(a), y + .001 * h, v + .001 * r * Math.cos(a)])), tint, shade)
  for (const profile of [cup, shoulder, foot])
    turn(profile, w.plain, 0xc7cfd1, (i, j) => steelLight(angles[j]) * (profile[i][2] ?? 1) * 1.32)
  turn([[240, 30], [234, 30.7]], w.plain, 0x31554c)
  turn([[171, 39.5], [18, 39.5]], w.crop('flask_' + colour), 0xffffff,
    (i, j) => .95 + .14 * i + .48 * Math.max(0, Math.cos(angles[j] + .63)) ** 18)
}
