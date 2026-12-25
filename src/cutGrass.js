import { clearPatches } from './foragePlan.js'
import { onBendPaving } from './railBendPlan.js'
import { cellKey } from './spatialBatches.js'
import { sow } from './waterside.js'

// Nothing that belongs in a meadow or a wood stands in a pond, or on the pavement by the station.
export function keepDry(rows, inPond, stride = 4, covered = () => false) {
  let kept = 0
  for (let i = 0; i < rows.length; i += stride) {
    if (inPond(rows[i], rows[i + 2]) || (stride === 4 && onBendPaving(rows[i], rows[i + 2], 0)) || covered(rows[i], rows[i + 1], rows[i + 2])) continue
    if (kept !== i) for (let k = 0; k < stride; k++) rows[kept + k] = rows[i + k]
    kept += stride
  }
  rows.length = kept
}
// Keeps the tufts off the paths, out of the strawberries and out of the ponds.
export function clearing(paths, inPond, onPad, H) {
  // Grass creeps over the edge of a paved yard, but what grows from the ground does not come up through
  // the middle of it. Weeds in a joint are planted near the top of the paving and stay.
  const underPad = (x, y, z) => onPad(x, z) && y < H(x, z) + .02 && onPad(x - .4, z) && onPad(x + .4, z) && onPad(x, z - .4) && onPad(x, z + .4)
  return {
    trim(rows, stride) {
      paths.trim(rows, stride)
      clearPatches(rows, stride)
      keepDry(rows, inPond, stride, underPad)
    },
  }
}

// All grass of the town but that in the openings of the woods, which is sown with the trees. `along` is the grass by the
// roads. The tall tufts are sorted into the tiles in which they are drawn. Half a million tufts take a while, so the
// worker for the ground does it.
export function cutGrass({ grass, flowers, meadow }, along, cleared) {
  const tall = [], heads = [], short = []
  for (const [numbers, rows] of [[grass, tall], [along.tufts, tall], [flowers, heads], [meadow, short]]) sow(numbers, rows)
  for (const rows of [tall, heads, short]) cleared.trim(rows)
  // A negative height selects the flower texture without another draw.
  for (let i = 0; i < heads.length; i += 4) tall.push(heads[i], heads[i + 1] + .08, heads[i + 2], -heads[i + 3])
  return { grass: Float64Array.from(tall), flowers: Float64Array.from(heads), meadow: Float64Array.from(short), tiles: grassTiles(tall, 160), sown: along.sown }
}

// Each tile has the box round its tufts and the height of the tallest one.
export function grassTiles(tufts, span) {
  const all = Float32Array.from(tufts), cells = new Map()
  for (let i = 0; i < all.length; i += 4) {
    const key = cellKey(all[i], all[i + 2], span)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(i)
  }
  return [...cells.values()].map(starts => {
    const base = new Float32Array(4 * starts.length), box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
    let high = 0
    starts.forEach((from, n) => {
      for (let k = 0; k < 3; k++) {
        const at = base[4 * n + k] = all[from + k]
        if (at < box[k]) box[k] = at
        if (at > box[k + 3]) box[k + 3] = at
      }
      high = Math.max(high, Math.abs(base[4 * n + 3] = all[from + 3]))
    })
    return { base, box, high }
  })
}
