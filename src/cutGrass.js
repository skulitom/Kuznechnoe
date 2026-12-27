import { besideCauseway, lowRoot } from './pondPlan.js'
import { clearPatches } from './foragePlan.js'
import { onBendPaving } from './railBendPlan.js'
import { cellKey } from './spatialBatches.js'
import { sow } from './waterside.js'

const flowerLift = .08

// Nothing that belongs in a meadow or a wood stands in a pond, or on the pavement by the station.
export function keepDry(rows, inPond, stride = 4, covered = () => false, bank, kind) {
  let kept = 0
  for (let i = 0; i < rows.length; i += stride) {
    const x = rows[i], z = rows[i + 2]
    if (inPond(x, z) || (stride === 4 && onBendPaving(x, z, 0)) || covered(x, rows[i + 1], z)) continue
    if (stride === 4 && bank && besideCauseway(x, z)) {
      // Match the near width of verges.js and the blade cluster in meadow.js.
      // The card already extends below its anchor. Keep the downhill end
      // buried as the card turns with the camera.
      const h = rows[i + 3], short = kind === 'meadow', flower = kind === 'flowers'
      const r = short ? .34 * (.68 + .85 * h) : (flower ? .56 : .64) * h
      const toe = lowRoot(bank, x, z, r)
      rows[i + 1] = Math.min(rows[i + 1], short ? toe : toe + .08 * h - (flower ? flowerLift : 0))
    }
    if (kept !== i) for (let k = 0; k < stride; k++) rows[kept + k] = rows[i + k]
    kept += stride
  }
  rows.length = kept
}
// Keeps the tufts off the paths, out of the strawberries and out of the ponds.
export function clearing(paths, inPond, onPad, H, bank) {
  // Grass creeps over the edge of a paved yard, but what grows from the ground does not come up through
  // the middle of it. Weeds in a joint are planted near the top of the paving and stay.
  const underPad = (x, y, z) => onPad(x, z) && y < H(x, z) + .02 && onPad(x - .4, z) && onPad(x + .4, z) && onPad(x, z - .4) && onPad(x, z + .4)
  return {
    trim(rows, stride = 4, kind) {
      paths.trim(rows, stride)
      clearPatches(rows, stride)
      keepDry(rows, inPond, stride, underPad, bank, kind)
    },
  }
}

// All grass of the town but that in the openings of the woods, which is sown with the trees. `along` is the grass by the
// roads. The tall tufts are sorted into the tiles in which they are drawn. Half a million tufts take a while, so the
// worker for the ground does it.
export function cutGrass({ grass, flowers, meadow }, along, cleared) {
  const tall = [], heads = [], short = []
  for (const [numbers, rows] of [[grass, tall], [along.tufts, tall], [flowers, heads], [meadow, short]]) sow(numbers, rows)
  cleared.trim(tall)
  cleared.trim(heads, 4, 'flowers')
  cleared.trim(short, 4, 'meadow')
  // A negative height selects the flower texture without another draw.
  for (let i = 0; i < heads.length; i += 4) tall.push(heads[i], heads[i + 1] + flowerLift, heads[i + 2], -heads[i + 3])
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
