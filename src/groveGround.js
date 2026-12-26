import { terrainHalf, terrainSize, tileGrid, tileOrigin } from './terrainGrid.js'
import { closeness, greenness, within } from './greenness.js'

// How thick the woods are over each corner of the terrain, from 0 in the open
// to 255 among trees that stand as close as in the forest. The map leaves half of the woods out.
const { ceil, floor, max, min, round } = Math
const reach = 9, litter = 13

// How much of the wood round each corner is leafy, and how much spruce. Leaves blow farther than
// the shade falls, and where a wood has a gap its floor still belongs to the trees around it. So
// this looks farther than the thickness does, on every other corner. `count` includes the trees
// planted by hand, which follow the surveyed ones, and numbers from 8 on are no trees at all.
function litterKinds(rows, count, dim, species) {
  const wide = (dim + 1) / 2, cell = terrainSize / (wide - 1), r = litter / cell, square = r * r
  const all = new Float32Array(wide * wide), leafy = new Float32Array(wide * wide), spruce = new Float32Array(wide * wide)
  for (let n = 0; n < count; n++) {
    const kind = species[4 * n]
    if (kind >= 8 || rows[4 * n + 3] < 1.8) continue
    const x = (rows[4 * n] + terrainHalf) / cell, z = (rows[4 * n + 2] + terrainHalf) / cell, part = kind > 3.6 ? leafy : kind > .5 && spruce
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
  const cell = terrainSize / (dim - 1), r = reach / cell, square = r * r, sum = new Float32Array(dim * dim)
  for (let n = 0; n < count; n++) {
    if (rows[4 * n + 3] < 3) continue
    const x = (rows[4 * n] + terrainHalf) / cell, z = (rows[4 * n + 2] + terrainHalf) / cell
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

// The brooks give their tiles more corners than the grid has. For each of those: which of the tile's first
// corners is the nearest, and which one lies to the north-west of it.
export function besideGrid(position, tile, dim) {
  const { n, cell, points: first } = tileGrid(dim)
  const { west, north } = tileOrigin(tile, n)
  const list = new Uint16Array(2 * (position.length / 3 - first))
  const at = (i, j) => (j - north) * (n + 1) + i - west
  for (let m = 0, k = 3 * first; m < list.length; m += 2, k += 3) {
    const x = (position[k] + terrainHalf) / cell, z = (position[k + 2] + terrainHalf) / cell
    list[m] = at(round(x), round(z))
    list[m + 1] = at(floor(x), floor(z))
  }
  return list
}
// Four bytes for each corner of each tile: how thick the wood is, how closed the turf is, how much of the wood is
// leafy, and how much of it is not spruce. In that way the ground of a tile without any of this, which reads
// 0, 0, 0 and 1, is that of a pine wood, and there is null for it here. `cover` is the map of the land, every
// four metres, and `beside` has the lists from above. `greens` are the bytes for greenness.js. Without them only
// the meadows of the map have turf.
export function groves(rows, count, share, species, total, cover, beside, dim, greens) {
  const { thick, leafy, spruce } = groveGround(rows, count, dim, share, species, total)
  const { n, cell, points } = tileGrid(dim), across = dim - 1
  const green = greens && greenness(greens).green
  // The meadows of the map are closed. Farther out than the satellite pictures were read, the rest is middling.
  const turf = (kind, x, z) => max(kind === 8 ? .85 : 0, !green ? 0 : within(x, z) ? closeness(green(x, z)) : .45)
  return beside.map((more, tile) => {
    const near = new Uint8Array(4 * points + 2 * more.length)
    const { west, north } = tileOrigin(tile, n)
    let k = 0, used = false
    for (let j = north; j <= north + n; j++) for (let i = west; i <= west + n; i++, k += 4) {
      const at = j * dim + i, kind = i < across && j < across ? cover[j * across + i] : 0
      // In gardens and parks people keep the grass going under their trees.
      near[k] = kind === 7 || kind === 9 ? .4 * thick[at] : thick[at]
      near[k + 1] = 255 * turf(kind, i * cell - terrainHalf, j * cell - terrainHalf)
      near[k + 2] = leafy[at]
      near[k + 3] = 255 - spruce[at]
      used ||= near[k] + near[k + 1] + near[k + 2] + spruce[at] > 0
    }
    for (let m = 0; m < more.length; m += 2, k += 4) {
      const nearest = 4 * more[m]
      near.copyWithin(k, nearest, nearest + 4)
      near[k + 1] = near[4 * more[m + 1] + 1]
    }
    return used ? near : null
  })
}
