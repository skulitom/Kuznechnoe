// How thick the woods are over each corner of the terrain, from 0 in the open
// to 255 among trees that stand as close as in the forest. The map leaves half of the woods out.
const { ceil, floor, max, min } = Math
const reach = 9

// `rows` has x, y, z and a height for each tree. A phone draws only a part of
// them, `share`, and the ground must not get barer for it.
export function groveGround(rows, count, dim, share = 1) {
  const cell = 5600 / (dim - 1), sum = new Float32Array(dim * dim), out = new Uint8Array(dim * dim)
  for (let n = 0; n < count; n++) {
    const x = (rows[4 * n] + 2800) / cell, z = (rows[4 * n + 2] + 2800) / cell, r = reach / cell
    if (rows[4 * n + 3] < 3) continue
    for (let j = max(0, ceil(z - r)); j <= min(dim - 1, floor(z + r)); j++) for (let i = max(0, ceil(x - r)); i <= min(dim - 1, floor(x + r)); i++) {
      const d = ((i - x) ** 2 + (j - z) ** 2) / (r * r)
      if (d < 1) sum[j * dim + i] += 1 - d
    }
  }
  for (let i = 0; i < out.length; i++) {
    const t = min(1, max(0, (sum[i] / share - .8) / 1.5))
    out[i] = 255 * t * t * (3 - 2 * t)
  }
  return out
}
