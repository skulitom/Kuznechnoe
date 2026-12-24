// How thick the woods are over each corner of the terrain, from 0 in the open
// to 255 among trees that stand as close as in the forest. The map leaves half of the woods out.
const { ceil, floor, max, min } = Math
const reach = 9

// `rows` has x, y, z and a height for each tree. A phone draws only a part of
// them, `share`, and the ground must not get barer for it. With `species`, four values for each
// tree that begin with its number in treeKinds.js, `leafy` and `spruce` say how much of the
// wood is of these. The rest are pines.
export function groveGround(rows, count, dim, share = 1, species) {
  const cell = 5600 / (dim - 1), r = reach / cell, square = r * r, sum = new Float32Array(dim * dim)
  const sums = species && [new Float32Array(dim * dim), new Float32Array(dim * dim)]
  for (let n = 0; n < count; n++) {
    if (rows[4 * n + 3] < 3) continue
    const x = (rows[4 * n] + 2800) / cell, z = (rows[4 * n + 2] + 2800) / cell
    const kind = species?.[4 * n], part = kind > 3.6 ? sums[0] : kind > .5 && sums[1]
    const west = max(0, ceil(x - r)), east = min(dim - 1, floor(x + r)), south = min(dim - 1, floor(z + r))
    for (let j = max(0, ceil(z - r)); j <= south; j++) {
      const v = (j - z) * (j - z)
      for (let i = west; i <= east; i++) {
        const d = ((i - x) * (i - x) + v) / square
        if (d >= 1) continue
        sum[j * dim + i] += 1 - d
        if (part) part[j * dim + i] += 1 - d
      }
    }
  }
  const thick = new Uint8Array(dim * dim), leafy = species && new Uint8Array(dim * dim), spruce = species && new Uint8Array(dim * dim)
  for (let i = 0; i < thick.length; i++) {
    if (!sum[i]) continue
    const t = min(1, max(0, (sum[i] / share - .8) / 1.5))
    thick[i] = 255 * t * t * (3 - 2 * t)
    if (!species) continue
    leafy[i] = 255 * sums[0][i] / sum[i]
    spruce[i] = 255 * sums[1][i] / sum[i]
  }
  return { thick, leafy, spruce }
}
