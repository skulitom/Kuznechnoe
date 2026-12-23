// The low plants of the forest: bracken under pines, wood sorrel in the shade of
// firs, horsetail on damp ground, lily of the valley among birches, and young firs.
// They come up in drifts, and only in the corners of the forest that somebody visits.
import { hash } from './fallenSticks.js'
import { kinds } from './wildPlants.js'

const { floor, hypot, cos, sin } = Math
const side = 16, spots = 6

// Smooth hills and hollows between 0 and 1, `size` metres apart.
export function drift(x, z, size, k) {
  const u = x / size, v = z / size, i = floor(u), j = floor(v), a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b)
  const low = hash(i, j, k) * (1 - p) + hash(i + 1, j, k) * p, high = hash(i, j + 1, k) * (1 - p) + hash(i + 1, j + 1, k) * p
  return low * (1 - q) + high * q
}

// What grows at one spot: the kind, how many plants, how far apart and how big.
function choose(x, z, trees, leafy, damp) {
  if (trees < 1) return
  const broad = leafy / trees
  if (damp && drift(x, z, 6, 11) > .38) return ['horsetail', 4, .8, .34, .3]
  if (broad > .2 && trees < 9 && drift(x, z, 7, 12) > .66) return ['lily', 5, .75, .2, .12]
  if (trees < 7 && drift(x, z, 13, 13) > .62) return ['bracken', 2, 1.1, .62, .5]
  if (broad < .75 && trees > 2 && drift(x, z, 8, 14) > .56) return ['sorrel', 11, .42, .13, .15]
}

// `patches` holds the rows of the plants already set out, by corners of 16 m. Its
// own `get` adds those of the forest the first time a corner is asked for.
export function woodPlants(patches, woods, ground, clear, damp = () => false) {
  const done = new Set()
  function grow(i, j) {
    const rows = []
    const add = (kind, x, z, size) => {
      if (clear(x, z, .3 * size)) rows.push(x, ground(x, z) + .004, z, size, kinds.indexOf(kind))
    }
    for (let a = 0; a < spots; a++) for (let b = 0; b < spots; b++) {
      const x = (i + (a + hash(i * spots + a, j * spots + b, 1)) / spots) * side, z = (j + (b + hash(i * spots + a, j * spots + b, 2)) / spots) * side
      let trees = 0, leafy = 0, least = Infinity
      woods.each(x, z, 7, (u, v, tall, broad) => {
        const d = hypot(u - x, v - z)
        if (d > 7 || tall < 4) return
        trees++
        leafy += broad
        least = Math.min(least, d)
      })
      if (!trees) continue
      const wet = damp(x, z)
      // Young firs come up on their own or a few together, where some light falls in.
      if (!wet && leafy < trees && least > 1.1 && hash(x, z, 3) < .05 + .3 * (drift(x, z, 17, 15) > .6)) add('fir', x, z, .45 + 1.5 * hash(x, z, 4) ** 1.7)
      const found = choose(x, z, trees, leafy, wet)
      if (!found) continue
      const [kind, count, apart, least2, more] = found
      for (let n = 0; n < count; n++) {
        const turn = 2.4 * n + 6 * hash(x, z, 5), out = apart * Math.sqrt(n + .3 * hash(x, z, 6 + n))
        add(kind, x + cos(turn) * out, z + sin(turn) * out, least2 + more * hash(x, z, 20 + n))
      }
    }
    return rows
  }
  return {
    get(key) {
      if (!done.has(key)) {
        done.add(key)
        const i = Math.round(key / 1000), rows = grow(i, key - 1000 * i), before = patches.get(key)
        if (rows.length) {
          const all = new Float32Array((before?.length ?? 0) + rows.length)
          if (before) all.set(before)
          all.set(rows, before?.length ?? 0)
          patches.set(key, all)
        }
      }
      return patches.get(key)
    },
  }
}
