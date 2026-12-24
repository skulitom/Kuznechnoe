import { footings, mast, mastHeight, radioHut, hutPath, galleries, hatch } from './mastPlan.js'

// A square lattice with a tapered lower shaft, straight head and two
// railed galleries. Heights refer to the same plane at all four piers.
export function radioMast({ frame, rod, H, strip, gravel, tops, cable }) {
  const base = H(mast.x, mast.z)
  const { local: p, box: b } = frame(mast.x, base, mast.z, mast.a)
  const oxide = 0x713e31,
    shade = 0x4c322b,
    faded = 0x875242,
    steel = 0x574d43
  const radius = (h) => 0.91 + (mast.w / 2 - 0.91) * Math.max(0, 1 - h / 50)
  const signs = [-1, 1]
  const brace = (a, b, width, tint) => rod(p(...a), p(...b), width, tint)
  // Feet and cast-in steel base plates.
  for (const f of footings) {
    const { box } = frame(f.x, base, f.z, f.a)
    box(0, -0.185, 0, f.w, 1.6, f.d, 0x8c877f)
    box(0, 0.724, 0, 0.81, 0.231, 0.81, 0xada79b)
    box(0, 0.864, 0, 0.76, 0.057, 0.76, shade)
    for (const i of signs) for (const j of signs) box(0.27 * i, 0.924, 0.27 * j, 0.069, 0.092, 0.069, steel)
  }
  // Keep the first set of diagonals above head height.
  const lower = 2.92
  for (const i of signs)
    for (const j of signs)
      brace(
        [(i * mast.w) / 2, 0.88, (j * mast.d) / 2],
        [i * radius(lower), lower, j * radius(lower)],
        0.111,
        i === j ? oxide : shade,
      )
  const heights = [
    lower,
    6.2,
    11.45,
    16.56,
    21.52,
    26.25,
    30.85,
    35.02,
    39.16,
    42.99,
    46.62,
    50,
    53.42,
    56.8,
    60.2,
    63.6,
  ]
  for (let n = 1; n < heights.length; n++) {
    const lo = heights[n - 1],
      hi = heights[n],
      a = radius(lo),
      c = radius(hi)
    for (const k of signs) {
      for (const j of signs) brace([k * a, lo, j * a], [k * c, hi, j * c], 0.103, k === j ? oxide : shade)
      // Two adjacent faces share each corner column.
      for (const swap of [true, false]) {
        const q = (side, h, r) => (swap ? [k * r, h, side * r] : [side * r, h, k * r])
        brace(q(-1, hi, c), q(1, hi, c), 0.065, oxide)
        if (n === 1) brace(q(-1, lo, a), q(1, lo, a), 0.068, oxide)
        const direction = (n % 2 ? 1 : -1) * (swap ? 1 : -1)
        brace(q(-direction, lo, a), q(direction, hi, c), 0.05, faded)
        if (n < 5 || n > 13) brace(q(direction, lo, a), q(-direction, hi, c), 0.042, shade)
      }
    }
  }
  // Ladder and bundled feeder descending through the frame.
  for (const h of heights) b(0, h, 0, 2 * radius(h), 0.108, 0.126, steel)
  for (const i of signs) b(0.235 * i, 33.125, 0, 0.046, 61.25, 0.053, steel)
  for (let i = 0; i < 185; i++) b(0, 2.57 + i * 0.331, 0, 0.489, 0.027, 0.034, steel)
  for (let i = 0; i < 3; i++)
    brace([0.39 + i * 0.086, lower, -0.21], [0.39 + i * 0.086, 63.7, -0.21], 0.037, 0x393837)
  for (const { h, top } of galleries) {
    // Four plates round the hatch.
    const { left, right, back, front } = hatch, edge = 1.37
    for (const [a, c, d, e] of [[-edge, left, -edge, edge], [right, edge, -edge, edge], [left, right, -edge, back], [left, right, front, edge]]) {
      b((a + c) / 2, h, (d + e) / 2, c - a, 0.158, e - d, shade)
      tops.roof.face([p(a, top, d), p(c, top, d), p(c, top, e), p(a, top, e)])
    }
    for (const k of signs) {
      for (const t of [0.58, 1.08]) {
        b(0, h + t, k * 1.34, 2.72, 0.041, 0.039, oxide)
        b(k * 1.34, h + t, 0, 0.039, 0.041, 2.72, oxide)
      }
      for (const j of [-1, 0, 1]) {
        b(k * 1.34, h + 0.56, 1.34 * j, 0.05, 1.1, 0.05, faded)
        if (j === 0) b(0, h + 0.56, k * 1.34, 0.05, 1.1, 0.05, faded)
      }
      for (const j of signs) brace([0.91 * j, h - 1.24, 0.91 * k], [1.34 * j, h, 1.34 * k], 0.051, oxide)
    }
  }
  // Narrow radomes stand clear of the tower, with small bracket arms.
  for (const [i, h] of [
    [0, 46.62],
    [1, 51.7],
    [2, 55.5],
    [3, 58.7],
    [0, 62.12],
    [2, 62.1],
    [1, 64.21],
    [3, 64.25],
  ]) {
    const a = (i * Math.PI) / 2
    const dx = Math.cos(a),
      dz = Math.sin(a)
    const q = (r, y) => [dx * r, y, dz * r]
    const offset = h > 60 ? 1.91 : 1.64
    for (const y of [h - 0.63, h + 0.63]) brace(q(radius(y) - 0.08, y), q(offset, y), 0.047, steel)
    brace(q(offset, h - 1.41), q(offset, h + 1.5), 0.041, steel)
    b(...q(offset + 0.107, h), 0.187, 2.13, 0.346, 0xbebbb0, a)
    b(...q(offset + 0.206, h), 0.02, 1.979, 0.305, 0xdddcd1, a)
  }
  for (const k of signs)
    brace([k * 0.91, 63.5, 0.91], [k * 0.91, mastHeight - (k + 1) * 0.65, 0.91], 0.032, steel)
  b(-0.91, mastHeight, 0.91, 0.104, 0.15, 0.104, 0x9c372a)
  // Low service shed in the clearing. Its dimensions are inferred.
  strip(gravel, hutPath, 2.87, 0.048, 0xa59681, 4.6)
  const s = radioHut,
    y = H(s.x, s.z),
    { box, local } = frame(s.x, y, s.z, s.a)
  box(0, 0.966, 0, s.w, 3.124, s.d, 0x999a93)
  for (const i of signs) {
    for (let j = -18; j <= 18; j++) box(i * 1.383, 1.32, j * 0.14, 0.036, 2.35, 0.042, 0xb6b8b3)
    box(0, 1.18, i * 2.65, 2.72, 2.67, 0.064, 0x87908f)
  }
  box(0, 1.206, -2.71, 1.298, 2.207, 0.127, 0x424d52)
  box(0, 1.201, -2.783, 1.137, 2.094, 0.036, 0x627177)
  box(0.42, 1.03, -2.826, 0.049, 0.214, 0.062, 0x363430)
  for (let j = 0; j < 8; j++) box(-1.438, 1.77 + j * 0.063, 0.957, 0.067, 0.043, 1.11, 0x494e4a)
  box(0, 2.546, 0, 3.01, 0.128, 5.56, steel)
  tops.face(
    [local(-1.51, 2.62, -2.79), local(1.51, 2.62, -2.79), local(1.51, 2.62, 2.79), local(-1.51, 2.62, 2.79)],
    0x646c68,
  )
  // Carry the feeder tray over the passage between tower and hut.
  for (const v of [-1.5, -1.25]) {
    cable(p(0.45, lower, -0.21), p(5.22, 2.45, v), steel)
    brace([0.45, lower - 0.045, -0.21], [5.22, 2.405, v], 0.038, steel)
  }
}
