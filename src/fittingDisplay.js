import { Color } from 'three'
import { boot, grip, sole } from './fittingMaterials.js'
import { hatColor } from './hats.js'

// Turn the section through a fitting sample into rings on the existing
// white cloth swatch. Each row gives height, half-width, depth radius and
// any shift towards the toe. The ice grips face left to show their teeth.
function profile(w, t, y, v, color, sections, sideways = false) {
  w.cloth(w.plain, sections.map(([h, width, depth, shift = 0]) =>
    Array.from({ length: 17 }, (_, i) => {
      const a = (i / 8 - 1) * Math.PI, x = width * Math.sin(a), z = shift + depth * Math.cos(a)
      return sideways ? [t - z, y + h, v + x] : [t + x, y + h, v + z]
    })), new Color(color))
}

export function fittingShoes(w, t, y, id) {
  const { upper, rim, height } = boot[id], high = height / 1000
  const ice = id === 'studs', base = y + (ice ? .015 : 0)
  for (const side of [-1, 1]) {
    const x = t + side * (ice ? .014 : .051), v = .2 + (ice ? side * .055 : 0)
    const turn = (color, rows) => profile(w, x, base, v, color, rows, ice)
    // A rolled edge around a dark opening. Narrow the ankle before the
    // instep curves down into the toe. The sole projects just past the welt.
    turn(sole, [[high + .006, 0, 0, -.055], [high + .01, .039, .044, -.055]])
    turn(rim, [
      [high + .01, .038, .043, -.055], [high + .012, .046, .052, -.055],
      [high + .007, .049, .057, -.055], [high - .01, .049, .057, -.055],
      [high - .014, .045, .054, -.055],
    ])
    turn(upper, [
      [high - .01, .046, .055, -.055], [.099, .043, .058, -.052],
      [.082, .044, .071, -.04], [.069, .046, .103, -.009],
      [.053, .047, .116], [.034, .047, .118], [.022, .046, .117],
    ])
    turn(sole, [[.024, .046, .117], [.02, .05, .122], [.005, .05, .122], [0, .047, .118]])
    if (!ice) continue
    // Two orange bands wrap the forefoot and carry four metal studs.
    for (const [z, h, width] of [[.029, .079, .052], [.076, .07, .046]]) {
      const arch = [[0, -.005], [.87, -.005], [1, .005], [1, .047], [.9, h - .009], [.56, h], [0, h + .004]]
      const loop = arch.concat(arch.slice(0, -1).reverse().map(([a, b]) => [-a, b]))
      w.cloth(w.plain, [z + .011, z - .011].map(at =>
        loop.map(([a, b]) => [x - at, base + b, v + width * a])), new Color(grip))
      for (const sign of [-1, 1]) w.rod(x - z, y + .005, v + sign * .028, .008, .011, 0xb9cccd)
    }
  }
}

export function fittingHat(w, t, id) {
  const color = hatColor(id), trim = 0xf3dfb6
  if (id === 'pompom') {
    profile(w, t, 1.15, .105, color, [
      [.15, 0, 0], [.14, .047, .045], [.113, .078, .075], [.066, .088, .085], [.024, .086, .083],
    ])
    profile(w, t, 1.15, .105, trim, [
      [.047, .082, .08], [.04, .096, .094], [.009, .096, .094], [0, .083, .08],
    ])
    w.ball(t, 1.32, .105, .036, .034, .036, trim)
  } else {
    profile(w, t, 2.29, .127, color, [
      [.078, 0, 0], [.077, .057, .058], [.066, .074, .075], [.032, .083, .084],
      [.004, .085, .086], [-.028, .13, .122], [-.035, .129, .121], [-.009, .081, .082],
    ])
    profile(w, t, 2.29, .127, trim, [
      [.022, .083, .084], [.019, .087, .088], [.005, .088, .089], [.002, .085, .086],
    ])
  }
}
