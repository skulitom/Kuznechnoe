import { Color } from 'three'
import { boot, grip, sole } from './fittingMaterials.js'
import { shelfShoe } from './shelfShoes.js'
import { hatColor } from './hats.js'

// Hats are turned in rings on the existing white cloth swatch.
// Each row gives height, half-width and depth radius.
function profile(w, t, y, v, color, sections) {
  w.cloth(w.plain, sections.map(([h, width, depth]) =>
    Array.from({ length: 17 }, (_, i) => {
      const a = (i / 8 - 1) * Math.PI
      return [t + width * Math.sin(a), y + h, v + depth * Math.cos(a)]
    })), new Color(color))
}

export function fittingShoes(w, t, y, id) {
  const { upper, rim, height } = boot[id]
  const ice = id === 'studs', base = y + (ice ? .015 : 0)
  for (const side of [-1, 1]) {
    // Turn the grips across the shelf to show the studs below the sole.
    const x = t + side * (ice ? .014 : .051), v = .2 + (ice ? side * .055 : 0)
    shelfShoe(w, x, base, v, upper, sole, side, {
      k: .9, out: !ice, boot: height / 1000, rim, breadth: 1.1,
    })
    if (!ice) continue
    for (const [z, h] of [[.029, .074], [.076, .057]]) {
      const arch = [[0, -.005], [.88, -.005], [1, .003], [1, .035], [.89, h - .013], [.55, h - .003], [0, h]]
      const loop = arch.concat(arch.slice(0, -1).reverse().map(([a, b]) => [-a, b]))
      w.cloth(w.plain, [z + .011, z - .011].map(at =>
        loop.map(([a, b]) => [x - at, base + b, v + .05 * a])), grip)
      for (const sign of [-1, 1]) {
        w.rod(x - z, y + .005, v + sign * .028, .007, .011, 0xb9cccd)
        w.ball(x - z, base + .013, v + sign * .05, .004, .004, .002, 0x76361e)
      }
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
