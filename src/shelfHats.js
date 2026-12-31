import { Color } from 'three'
import { hatColor } from './hats.js'

const cream = 0xf3dfb6
const shade = dye => new Color(dye).multiplyScalar(.62)

// Trace a hat from the crown down to the lining. For a soft brim the
// last number is the sag on either side, measured at the outer edge.
function turn(w, t, y, v, dye, profile, light, sides = 18) {
  w.cloth(w.plain, profile.map(([h, width, depth, drop = 0]) =>
    Array.from({ length: sides + 1 }, (_, j) => {
      const a = (j * 2 / sides - 1) * Math.PI, u = Math.sin(a)
      return [t + width * u, y + h - drop * Math.abs(u) ** 1.5, v + depth * Math.cos(a)]
    })), dye, light)
}

export function sunHat(w, t, i, fitting) {
  const dye = fitting ? hatColor('brim') : [0xf0ece0, 0xe5ddc7, 0xf4f1e8, 0x2a2d35, 0x55614a][i]
  const band = fitting ? cream : [0x7b8596, 0xb4544a, 0x3a5a8a, 0x8f9298, 0x2c3325][i]
  const cloth = (color, rows, light) => turn(w, t, 2.29, .127, color, rows, light)
  cloth(dye, [
    [.086, 0, 0], [.085, .054, .055], [.074, .074, .075], [.036, .082, .084],
    [.007, .084, .086], [-.011, .126, .122, .009], [-.017, .129, .124, .01],
    [-.021, .127, .122, .01], [-.001, .077, .08], [.004, .075, .078],
  ], i => i === 5 ? 1.3 : i > 6 ? .75 : 1)
  cloth(band, [[.027, .082, .084], [.024, .086, .088], [.01, .087, .089], [.007, .084, .086]])
  cloth(shade(dye), [[.045, 0, 0], [.044, .069, .072], [.004, .075, .078]], () => .6)
}

export function knitHat(w, t, i, fitting) {
  const dye = fitting ? hatColor('pompom') : [0x4d5a40, 0x2288c8, 0xf0dd63, 0xf4f3ee, 0x26282e, 0x8a2f49][i]
  const band = fitting ? cream : shade(dye)
  turn(w, t, 1.15, .105, dye, [
    [.137, 0, 0], [.134, .025, .025], [.119, .055, .056], [.086, .079, .08],
    [.052, .088, .089], [.025, .084, .085],
  ], (_, j) => j % 4 === 0 ? .8 : 1, 24)
  // A brighter rolled edge above the ribbed turn-up.
  turn(w, t, 1.15, .105, band, [
    [.046, .085, .086], [.043, .096, .096], [.037, .097, .097],
    [.008, .096, .096], [0, .086, .086], [.005, .079, .079],
  ], (i, j) => (j % 2 ? .78 : 1.05) * (i === 1 ? 1.3 : 1), 40)
  if (fitting || i % 2) w.ball(t, 1.312, .105, .036, .034, .036, fitting ? cream : 0xf7f3ea)
}

export function peakedCap(w, t, y, color, peak, badge) {
  const shadow = shade(color)
  turn(w, t, y, .104, color, [
    [.068, 0, 0], [.064, .036, .037], [.049, .072, .071], [.018, .09, .092],
    [-.012, .092, .095], [-.033, .087, .09],
  ], (_, j) => j % 3 ? 1 : .82)
  turn(w, t, y, .104, shadow, [
    [-.02, .09, .094], [-.023, .092, .095], [-.038, .09, .094], [-.042, .079, .082],
    [.02, .074, .075], [.031, 0, 0],
  ], i => i < 3 ? 1 : .46)

  // The underside is visible on the high hooks. Roll the front edge
  // back to the sweatband, arching the peak across its full width.
  const brim = (f, lower) => Array.from({ length: 13 }, (_, i) => {
    const u = i / 6 - 1
    return [t + u * .076, y - .019 - .024 * f - .014 * u * u - lower,
      .159 + f * (.086 - .033 * u * u) - .02 * u * u]
  })
  const panels = [brim(0, 0), brim(.86, 0), brim(1, .001), brim(1, .006), brim(0, .006)]
  w.cloth(w.plain, panels, peak, i => [1, 1.13, .93, .75, .6][i])
  for (const j of [0, 12]) {
    const [a, b, c, d, e] = panels.map(row => row[j])
    w.cloth(w.plain, [[a, b, c], [e, d, d]], peak, () => .8)
  }
  w.ball(t, y + .068, .104, .01, .006, .01, shadow)
  if (badge) {
    // A little mountain badge wraps around the front panel.
    const at = (x, h, raised = 0) => [t + x, y + h, .2 - h * .2 - x * x * 5 + raised]
    const outline = (h, width) => [at(-width, h), at(width, h)]
    w.cloth(w.plain, [outline(.026, .019), outline(.002, .019), outline(-.009, 0)], badge)
    const peaks = [[-.015, .004], [-.005, .02], [.002, .01], [.008, .016], [.015, .004]]
    w.cloth(w.plain, peaks.map(([x, h]) => [at(x, h, .002), at(x, .003, .002)]),
      badge === 0xc23a34 ? cream : 0x233755)
  }
}
