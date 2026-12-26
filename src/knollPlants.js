// What grows on the granite knolls. Cushions of reindeer lichen sit on the moss, grass comes out
// of the cracks, and heather, lingonberry and a few crooked young trees root wherever the ground
// shows soil. Boulders carry polypody, with male fern at their feet. The sorts, their sizes and
// how far apart they stand come from 190 photographs of the rocks round the village. Where
// each plant stands is an estimate.
import { hash } from './fallenSticks.js'
import { depthOf, jointAt, knollShares, lichenAt, sheetAt, soilDepth } from './knollGround.js'

const { cos, floor, hypot, min, sin, sqrt } = Math
const across = 1401, cell = 4

// The bare rock of the map as the ground's shader reads it. `mask` has red for natural granite
// and green for the quarries at every 4 m, `H` is the height of the ground.
export function knollField(mask, H) {
  // Keep one byte of granite and one quarry bit per sample. Quarries
  // take precedence wherever the colours overlap.
  const granite = new Uint8Array(mask.length / 4), quarries = new Uint8Array(Math.ceil(granite.length / 8))
  for (let k = 0; k < granite.length; k++) {
    if (mask[4 * k + 1] > 58) quarries[k >> 3] |= 1 << (k & 7)
    else granite[k] = mask[4 * k]
  }
  const at = (i, j) => granite[i + across * j] / 255
  return {
    // Use the nearest sample for planting. Plants adapted to knolls
    // can ignore natural granite but must still avoid the quarries.
    stony(x, z, rock = true) {
      const k = Math.round((x + 2800) / cell) + across * Math.round((z + 2800) / cell)
      const red = granite[k]
      if (red === 0) return !!(quarries[k >> 3] & (1 << (k & 7)))
      return rock && red > 166 && red > 166 + (sin(x * 43 + z * 18) * .5 + .5) * 118
    },
    // From 0 to 1.
    open(x, z) {
      const u = (x + 2800) / cell, v = (z + 2800) / cell, i = floor(u), j = floor(v), a = u - i, b = v - j
      if (i < 0 || j < 0 || i > across - 2 || j > across - 2) return 0
      return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
    },
    // One less the upright part of the normal: 0 on the level, .3 at 45 degrees.
    steep: (x, z) => 1 - 1 / hypot(1, (H(x + 2, z) - H(x - 2, z)) / 4, (H(x, z + 2) - H(x, z - 2)) / 4),
    // Whether a square has any.
    near(x, z, size) {
      const west = floor((x + 2800) / cell), north = floor((z + 2800) / cell), n = size / cell
      for (let i = west; i <= west + n; i++) for (let j = north; j <= north + n; j++)
        if (i >= 0 && j >= 0 && i < across && j < across && at(i, j) > .03) return true
      return false
    },
  }
}

// What lies on the rock at a spot: 0 for the stone itself, 1 for moss and 2 for soil.
export function coverAt(x, z, open, steep) {
  const [stone, soft] = knollShares(open, steep, sheetAt(x, z)), depth = soilDepth(x, z)
  return depth < depthOf(stone) ? 0 : depth < depthOf(soft) ? 1 : 2
}

// The plant for one candidate, some 45 cm from the next, or nothing. `trees` stand within 7 m,
// and `drift` gives hills and hollows between 0 and 1.
export function knollPlant(x, z, open, steep, trees, drift) {
  const chance = hash(x, z, 60), size = hash(x, z, 61), cover = coverAt(x, z, open, steep)
  if (cover === 0) {
    // Only cracks hold some earth. On a wall ferns grow in them.
    if (jointAt(x, z) > .16) return
    if (steep > .22) return chance < .2 ? ['polypody', .13 + .1 * size] : undefined
    return chance < .24 ? ['hairgrass', .15 + .16 * size] : chance < .27 ? ['orpine', .2 + .18 * size] : undefined
  }
  const light = 1 / (1 + .3 * trees)
  if (cover === 1) {
    if (steep < .16 && chance < .8 * open * lichenAt(x, z)) return ['lichen', .15 + .2 * size ** 1.5]
    const other = hash(x, z, 62)
    return other < .1 ? ['hairgrass', .17 + .2 * size] : other < .1 + .035 * light ? ['heath', .27 + .14 * size] : other < .15 ? ['heath', .08 + .06 * size] : undefined
  }
  const heather = .46 * light * min(1, 3 * (drift(x, z, 6, 41) - .3)), low = 2.4 * (drift(x, z, 2.7, 42) - .55)
  if (chance < heather) return ['heath', .26 + .28 * size]
  if (hash(x, z, 63) < low) return ['heath', .09 + .08 * size]
  const other = hash(x, z, 62)
  return other < .09 ? ['hairgrass', .28 + .22 * size]
    : other < .13 ? ['cowwheat', .2 + .13 * size]
    : other < .13 + .12 * (drift(x, z, 5, 43) > .72) ? ['seal', .28 + .16 * size]
    : other > .996 ? ['juniper', .7 + 1.1 * size ** 2] : other > .992 ? ['pine', .5 + 1.2 * size ** 2] : other > .989 ? ['rowan', .5 + .7 * size] : undefined
}

// Plants on the boulders and at their feet, for each corner of `side` metres. `strewn` holds twenty
// numbers for each stone, see outcropStones.js, `top` is the height of the stones over the ground
// and `clear` tells where a fern may stand.
export function boulderPlants(strewn, ground, top, side, clear) {
  // Only what is needed of the few that count, so that all the numbers can go.
  const corners = new Map()
  for (let i = 0; i < strewn.length; i += 20) {
    const r = hypot(strewn[i], strewn[i + 2]), x = strewn[i + 12], z = strewn[i + 14]
    if (strewn[i + 16] || r < .8) continue
    const key = floor(x / side) * 1000 + floor(z / side), stones = corners.get(key)
    if (stones) stones.push([x, z, r])
    else corners.set(key, [[x, z, r]])
  }
  return (a, b) => {
    const found = []
    for (const [x, z, r] of corners.get(1000 * a + b) ?? []) {
      const kind = hash(x, z, 70), turn = 6.28 * hash(x, z, 71)
      // Polypody roots in the moss on top, in clumps along one side.
      if (kind < .4) for (let n = 0; n < min(5, 1 + r * 1.5); n++) {
        const a = turn + .5 * (n - 1) + .3 * hash(x, z, 72 + n), out = r * (.28 + .3 * hash(x, z, 80 + n)), u = x + out * cos(a), v = z + out * sin(a), y = top(u, v)
        if (y > ground(u, v) + .25) found.push(['polypody', u, y - .015, v, .14 + .12 * hash(x, z, 90 + n)])
      }
      // Male fern stands at the foot, where the stone keeps the soil damp.
      if (kind > .25 && kind < .6) for (let n = 0; n < (r > 1.6 ? 2 : 1); n++) {
        const a = 4.7 + 2.2 * (hash(x, z, 100 + n) - .5) + n, out = r * .9 + .25 + .3 * sqrt(n), u = x + out * cos(a), v = z + out * sin(a), y = ground(u, v)
        if (top(u, v) < y + .12 && clear(u, v, .3)) found.push(['fern', u, y + .004, v, .62 + .36 * hash(x, z, 104 + n)])
      }
    }
    return found
  }
}

// What grows out of the seams of Lovers' Rock: tufts of hair-grass every half metre or two, some
// orpine, and small ferns where it is steep. `level` is the height of the rock, `ground` that of the
// land under it, and `joint` finds the nearest place on a joint and how much moss is in it.
export function seamPlants(boxes, level, ground, keep, joint, side) {
  const small = (x, y, z) => {
    const size = hash(x, z, 112), kind = hash(x, z, 113)
    return kind < .8 ? ['hairgrass', x, y - .02, z, .16 + .2 * size] : kind < .88 ? ['orpine', x, y - .02, z, .2 + .14 * size] : ['heath', x, y - .02, z, .1 + .06 * size]
  }
  return (i, j) => {
    const found = []
    if (boxes.some(([west, north, east, south]) => (i + 1) * side > west && i * side < east && (j + 1) * side > north && j * side < south)) {
      // Tufts stand in the moss along the joints.
      for (let n = 0; n < 420; n++) {
        const [x, z, moist] = joint((i + hash(i + n, j, 115)) * side, (j + hash(i, j + n, 116)) * side, n > 300)
        if (moist < .25 + .75 * hash(x, z, 117) || !keep(x, z)) continue
        const y = level(x, z)
        if (y - ground(x, z) > .05) found.push(small(x, y, z))
      }
      for (let n = 0; n < 500; n++) {
        const x = (i + hash(i + n, j, 110)) * side, z = (j + hash(i, j + n, 111)) * side, y = level(x, z)
        if (y - ground(x, z) < .05 || !keep(x, z)) continue
        const east = level(x + .3, z) - y, west = level(x - .3, z) - y, south = level(x, z + .3) - y, north = level(x, z - .3) - y
        // A seam lies lower than the rock on both its sides. In some stretches it holds more earth.
        if (east + west + south + north < .04 || hash(x, z, 114) > 1.6 * sheetAt(x, z)) continue
        if (hypot(east - west, south - north) <= .5) found.push(small(x, y, z))
        else if (hash(x, z, 113) < .5) found.push(['polypody', x, y - .02, z, .1 + .1 * hash(x, z, 112)])
      }
    }
    return found
  }
}
