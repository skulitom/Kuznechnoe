// How thick the woods are over each corner of the terrain, from 0 in the open
// to 255 among trees that stand as close as in the forest. The map leaves half of the woods out.
const { ceil, floor, max, min } = Math
const reach = 9, litter = 13

// How much of the wood round each corner is leafy, and how much spruce. Leaves blow farther than
// the shade falls, and where a wood has a gap its floor still belongs to the trees around it. So
// this looks farther than the thickness does, on every other corner. `count` includes the trees
// planted by hand, which follow the surveyed ones, and numbers from 8 on are no trees at all.
function litterKinds(rows, count, dim, species) {
  const wide = (dim + 1) / 2, cell = 5600 / (wide - 1), r = litter / cell, square = r * r
  const all = new Float32Array(wide * wide), leafy = new Float32Array(wide * wide), spruce = new Float32Array(wide * wide)
  for (let n = 0; n < count; n++) {
    const kind = species[4 * n]
    if (kind >= 8 || rows[4 * n + 3] < 1.8) continue
    const x = (rows[4 * n] + 2800) / cell, z = (rows[4 * n + 2] + 2800) / cell, part = kind > 3.6 ? leafy : kind > .5 && spruce
    const west = max(0, ceil(x - r)), east = min(wide - 1, floor(x + r)), south = min(wide - 1, floor(z + r))
    for (let j = max(0, ceil(z - r)); j <= south; j++) {
      const v = (j - z) * (j - z)
      for (let i = west; i <= east; i++) {
        const w = 1 - ((i - x) * (i - x) + v) / square
        if (w <= 0) continue
        all[j * wide + i] += w
        if (part) part[j * wide + i] += w
      }
    }
  }
  const out = { leafy: new Uint8Array(dim * dim), spruce: new Uint8Array(dim * dim) }
  for (let j = 0; j < dim; j++) for (let i = 0; i < dim; i++) {
    // The corners between are the mean of their neighbours.
    const a = (j >> 1) * wide + (i >> 1), b = a + (i & 1), c = a + (j & 1) * wide, d = c + (i & 1), sum = all[a] + all[b] + all[c] + all[d]
    if (!sum) continue
    out.leafy[j * dim + i] = 255 * (leafy[a] + leafy[b] + leafy[c] + leafy[d]) / sum
    out.spruce[j * dim + i] = 255 * (spruce[a] + spruce[b] + spruce[c] + spruce[d]) / sum
  }
  return out
}

// `rows` has x, y, z and a height for each tree. A phone draws only a part of
// them, `share`, and the ground must not get barer for it. With `species`, four values for each
// tree that begin with its number in treeKinds.js, `leafy` and `spruce` say how much of the
// wood is of these. The rest are pines. `total` rows count for that, and `count` for the rest.
export function groveGround(rows, count, dim, share = 1, species, total = count) {
  const cell = 5600 / (dim - 1), r = reach / cell, square = r * r, sum = new Float32Array(dim * dim)
  for (let n = 0; n < count; n++) {
    if (rows[4 * n + 3] < 3) continue
    const x = (rows[4 * n] + 2800) / cell, z = (rows[4 * n + 2] + 2800) / cell
    const west = max(0, ceil(x - r)), east = min(dim - 1, floor(x + r)), south = min(dim - 1, floor(z + r))
    for (let j = max(0, ceil(z - r)); j <= south; j++) {
      const v = (j - z) * (j - z)
      for (let i = west; i <= east; i++) {
        const d = ((i - x) * (i - x) + v) / square
        if (d < 1) sum[j * dim + i] += 1 - d
      }
    }
  }
  const thick = new Uint8Array(dim * dim)
  for (let i = 0; i < thick.length; i++) {
    if (!sum[i]) continue
    const t = min(1, max(0, (sum[i] / share - .8) / 1.5))
    thick[i] = 255 * t * t * (3 - 2 * t)
  }
  return { thick, ...species && litterKinds(rows, total, dim, species) }
}
