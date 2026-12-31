import { Color } from 'three'
import { digits, makeReady, posedJoints } from './handShape.js'
import { trimColor, woolColor } from './handWool.js'
import { boot, gaiter, glovePose, grip, leather, sole } from './fittingMaterials.js'
import { shelfShoe } from './shelfShoes.js'
import { hatColor } from './hats.js'

// Hats, cuffs and gaiters are turned in rings on the existing white cloth swatch.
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

// Follow the same joints as the inspection model. One ring per knuckle
// is enough at this scale. The final two rings close each fingertip.
function workGlove(w, t, y, side, pose) {
  const k = .88, v = .257, wrist = y + .047
  profile(w, t, y, v, woolColor, [
    [.061, .034, .031], [.059, .04, .04], [.006, .05, .05], [0, .048, .048],
  ])
  for (const [h, r] of [[.024, .048], [.036, .046]])
    profile(w, t, y, v, trimColor, [[h + .003, r - .001, r - .001], [h - .002, r, r]])
  profile(w, t, wrist, v, leather, [
    [.093, 0, 0], [.087, .038, .015], [.077, .043, .02], [.033, .043, .023],
    [.018, .035, .019], [.014, .031, .017], [0, .032, .016],
  ])
  digits.forEach(({ r }, i) => {
    const joints = posedJoints(i, pose), [a, b, c] = joints[3]
    const ring = ([x, h, z], radius) => Array.from({ length: 9 }, (_, j) => {
      const angle = j * Math.PI / 4
      return [t + k * (side * x + radius * Math.sin(angle)), wrist + k * h, v + k * (z + radius * Math.cos(angle))]
    })
    const tip = (n, width) => ring([a, b + r * n, c], r * width)
    w.cloth(w.plain, [tip(1, 0), tip(.72, .71), ...joints.reverse().map(p => ring(p, r))], leather)
  })
}

function legWrap(w, t, y) {
  const v = .25
  profile(w, t, y, v, gaiter.cloth, [
    [.16, .054, .053], [.162, .058, .057], [.158, .061, .06], [.133, .059, .057],
    [.067, .056, .053], [.026, .059, .057], [.006, .061, .06], [0, .058, .056],
  ])
  profile(w, t, y, v, 0x283830, [[.004, .054, .052], [.16, .054, .053]])
  w.cloth(w.plain, [[.14, .059], [.067, .054], [.02, .059]].map(([h, depth]) =>
    [[t - .006, y + h, v + depth], [t + .006, y + h, v + depth]]), gaiter.seam)
  for (const h of [.02, .141]) {
    profile(w, t, y + h, v, gaiter.strap, [[.009, .062, .061], [-.009, .062, .061]])
    w.box(t, y + h, .313, .032, .022, .007, gaiter.buckle)
    w.box(t, y + h, .317, .021, .013, .003, gaiter.tongue)
    w.box(t + .006, y + h, .32, .013, .003, .003, gaiter.buckle)
  }
}

export function fittingWorkwear(w, t, y, id) {
  if (id === 'hands') {
    const pose = makeReady(glovePose)
    for (const side of [-1, 1]) workGlove(w, t + side * .092, y, side, pose)
  } else {
    for (const side of [-1, 1]) legWrap(w, t + side * .067, y)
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
