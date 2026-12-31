// The charcoal comes in folded kraft paper with inset side gussets. Bend
// the ink with the front of the bag so both edges of the print stay visible.
export function charcoal({ print, shop }, x, y, d) {
  const panels = [
    [.454, .142, .007], [.431, .144, .008], [.416, .142, .004], [.385, .144, .026],
    [.346, .147, .055], [.292, .15, .062], [.166, .153, .067], [.064, .15, .066],
    [.022, .148, .059], [.003, .133, .05], [0, .129, 0],
  ]
  const kraft = 0xb8996e
  const face = sign => panels.map(([h, half, r]) => Array.from({ length: 13 }, (_, j) => {
    const u = j / 6 - 1, fold = .08 * Math.sin(9 * u + h * 5) * u * u
    return [x + sign * r * (1 - .21 * u ** 6 + fold) - .01 * u, y + h, d + half * u]
  }))
  const front = face(1), back = face(-1)
  const light = (i, j) => (i === 2 || j === 1 || j === 11 ? .78 : 1) * (i < 9 ? 1.18 : .83)
  print.skin('coal', front, light)
  print.sheet(back, kraft, light, false)
  for (const j of [0, 12]) {
    const side = j === 0 ? -1 : 1
    const rows = panels.map(([h, half], i) =>
      [front[i][j], [x - side * .01, y + h, d + side * (half - .018)], back[i][j]])
    print.sheet(rows, kraft, (_, k) => k === 1 ? .44 : .85, false)
  }
  print.sheet([front[0], back[0]], 0x805c39, undefined, false)
  shop.wall(x, y + .20, d, .121, .4, .29)
}

// Woven sacks slump at the foot and gather where the twine is tied.
// Keep their broadest section inside the existing floor footprint.
export function grainSack(print, { id, x, d, rx, rd }) {
  const color = id === 'flour' ? 0xf0e9d6 : 0xeee0bf
  const ring = (h, width, folds, outside = 0) => Array.from({ length: 25 }, (_, j) => {
    const a = (j / 12 - 1) * Math.PI, c = Math.cos(a), s = Math.sin(a)
    const ripple = .68 * Math.sin(6 * a + h * 4) + .32 * Math.cos(9 * a)
    const r = width * (1 + ripple * folds) + outside
    return [x + .026 * h * h - rx * c * r, h + .016 * folds * ripple, d - rd * s * r]
  })
  const cloth = [
    [.65, .28, .14], [.602, .55, .18], [.55, .75, .07],
    [.496, .85, .04], [.415, .91, .022], [.334, .928, .014], [.248, .949, .02],
    [.163, .927, .036], [.124, .977, .018], [.083, .99, .008],
    [.035, .961, .027], [0, .824, 0], [0, 0, 0],
  ]
  const body = (rows, dye) => print.sheet(rows.map(p => ring(...p)), dye,
    (i, j) => (j % 4 ? 1.2 : 1.08) * (i === 7 ? .85 : 1))
  body(cloth, color)
  print.skin(id, cloth.slice(3, 7).map(p => ring(...p, .01).slice(9, 16)), () => 1.18)
  body([[.714, .14, .12], [.758, .33, .22], [.754, .41, .22],
    [.708, .385, .21], [.668, .294, .14], [.646, .283, .11]], color)
  print.sheet([ring(.68, 0, 0), ring(.714, .14, .12)], 0x726954)
  for (const h of [.647, .656, .665]) {
    print.sheet([ring(h + .006, .326, .09), ring(h, .342, .088), ring(h - .005, .32, .09)],
      0xa6814c, i => i === 0 ? 1.35 : i === 1 ? 1 : .63)
  }
}
