import { cycle } from './shopKit.js'

// A piece of fabric wraps from the back of the stack over the fold facing
// the customer, then underneath. Shade the crease and the tucked-in ends.
const across = [-1, -.94, -.79, -.52, 0, .52, .79, .94, 1]
const profile = [
  [-1, .33, 0], [-.85, .49, 0], [.72, .49, 0], [.98, .43, 0],
  [1, .28, .24], [1, 0, .34], [1, -.32, .24], [.98, -.47, 0],
  [.67, -.5, 0], [-1, -.5, 0],
]
const height = { denim: .034, towels: .055, linen: .07 }

export function folded(w, t, y, v, wide, deep, layers, colors, kind) {
  const thick = height[kind]
  for (let k = 0; k < layers; k++) {
    const color = cycle(colors, k + Math.round(t * 7)), phase = k * 5 + t * 11
    const shift = .008 * Math.sin(phase), h = y + (k + .5) * thick
    const row = ([length, rise, bulge], u, lift = 0) => {
      const edge = u ** 8
      return [
        t + shift + wide / 2 * u * (1 - .02 * Math.abs(length)),
        h + thick * (rise * (1 - .36 * edge) + .018 * Math.sin(phase + 9 * u)) + lift,
        v + shift + deep / 2 * length * (1 - .075 * edge) + thick * bulge + .003 * Math.sin(phase + 5 * u),
      ]
    }
    const rows = profile.map(p => across.map(u => row(p, u)))
    w.cloth(w.plain, rows, color, (i, j) =>
      [.72, 1, 1.1, 1.17, 1.04, .92, .7, .58, .45, .45][i] * (j % 2 ? .94 : 1))
    // Close the two sides and the back where the lower layer is visible.
    for (const j of [0, across.length - 1]) {
      const end = rows.map(points => points[j])
      w.cloth(w.plain, [end.slice(0, 5), end.slice(5).reverse()], color, () => .66)
    }
    w.cloth(w.plain, [rows[0], rows.at(-1)], color, () => .7)

    const trim = (a, b, ink, start, stop) => {
      const line = profile.slice(start, stop).map(p => [a, b].map(u => {
        const point = row(p, u, .0012)
        if (p[0] > .9) point[2] += .002
        return point
      }))
      w.cloth(w.plain, line, ink)
    }
    if (kind === 'denim') {
      // Copper stitching and the small leather patch on the waistband.
      for (const u of [-.79, -.75]) trim(u, u + .012, 0xb99467, 1, 7)
      if (k === layers - 1 || k % 3 === 1) trim(.54, .8, 0xb07947, 2, 6)
    } else {
      for (const u of [.56, .69]) trim(u, u + .056, 0xe9dfc1, 1, 7)
    }
  }
}
