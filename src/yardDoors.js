// Door coordinates are centred on the sill. Positive depth faces the lane.
// The boards hang from concealed ledges on the inside. Only hinge straps,
// the latch and a padlock sit proud of the face.
export function shedDoor({ local: p, box }, { metal, boards }, width, height, paint, index, timber = false) {
  const side = width * 0.5,
    pair = width > 1.55
  const steel = 0x484843,
    rust = 0x614836
  box(0, height * 0.5, 0.026, width + 0.105, height + 0.08, 0.093, timber ? 0x3e332a : 0x393733)
  box(0, height + 0.039, 0.073, width + 0.174, 0.071, 0.115, timber ? 0x797367 : paint)
  box(0, 0.02, 0.071, width + 0.142, 0.041, 0.085, steel)
  for (const s of [-1, 1]) box(side * s, height * 0.5, 0.077, 0.044, height, 0.056, timber ? 0x584638 : paint)
  const leaves = pair ? 2 : 1
  for (let part = 0; part < leaves; part++) {
    const start = -side + (part * width) / leaves + 0.018
    const end = start + width / leaves - 0.036
    if (timber) {
      // An occasional split end, open knot or replacement plank exposes
      // the dark backing. Non-uniform edges survive even at grazing angles.
      const n = Math.max(5, Math.round((end - start) / 0.136))
      for (let k = 0; k < n; k++) {
        const key = index * 5 + k + part * 11
        const x = start + ((end - start) * k) / n + 0.003
        const X = start + ((end - start) * (k + 1)) / n - 0.003
        const low = 0.034 + 0.014 * Math.cos(key * 8.3) ** 2 + (key % 9 === 0 ? 0.14 : 0)
        const high = height - 0.015 - 0.011 * Math.sin(key * 6.74)
        const u = (key % 16) / 16
        const colour = key % 7 === 1 ? 0xb39773 : key % 5 === 0 ? 0x857b67 : paint
        const depth = 0.083 + 0.005 * Math.sin(key * 3.1)
        const notch = key % 4 === 1 ? 0.138 : 0.021
        boards.face(
          [
            p(x, low, depth),
            p(x + (X - x) * 0.36, low + notch, depth),
            p(X, low + 0.014, depth),
            p(X, high, depth),
            p(x, high, depth),
          ],
          colour,
          [u, 0.02, u + 0.022, 0.02 + notch / height, u + 0.061, 0.027, u + 0.061, 0.972, u, 0.972],
          [0, 1, 4, 1, 2, 3, 1, 3, 4],
        )
      }
    } else {
      const l = part ? 0.981 : 0.02,
        r = part ? 0.023 : 0.978
      metal.face(
        [
          p(start, 0.032, 0.08),
          p(end, 0.032, 0.08),
          p(end, height - 0.013, 0.08),
          p(start, height - 0.013, 0.08),
        ],
        paint,
        [l, 0.003, r, 0.003, r, 0.992, l, 0.992],
      )
    }
    const hinge = part ? end : start,
      sign = part ? -1 : 1
    for (const level of [0.255, height - 0.31]) {
      box(hinge, level, 0.116, 0.046, 0.176, 0.062, timber ? rust : paint)
      const w = timber ? 0.246 : 0.107
      box(hinge + sign * w * 0.5, level, 0.105, w, 0.049, 0.03, timber ? steel : paint)
      if (timber)
        for (const t of [0.069, 0.208]) box(hinge + sign * t, level, 0.124, 0.012, 0.012, 0.01, 0xa79b80)
    }
  }
  const latch = pair ? 0 : side - 0.088
  box(latch, 0.918, 0.115, 0.199, 0.056, 0.037, steel)
  box(latch, 0.884, 0.141, 0.038, 0.089, 0.047, 0x51402c)
  box(latch, 0.837, 0.155, 0.076, 0.066, 0.055, index % 3 ? 0x95856a : 0x777570)
  box(latch, 0.834, 0.184, 0.012, 0.019, 0.006, 0x241e18)
}
