// The low plants of the forest. What comes up depends on the trees around: cow-wheat, small-reed
// and lily of the valley under pines, wood sorrel, May lily and oak fern on the needles of a spruce
// wood, little but cow-wheat and thin grass under birches, lilies and bracken under aspens, tall
// herbs and ferns under alders. They come up in drifts, and only in the corners of the forest
// that somebody visits.
import { drift, hash } from './fallenSticks.js'
import { atOnce } from './frameBudget.js'
import { floraRecords } from './floraRecords.js'
import { coverAt, knollPlant } from './knollPlants.js'
import { standAt } from './treeKinds.js'
import { kinds } from './wildPlants.js'

export { drift }
const { cos, sin } = Math
const side = 16, spots = 6

// How high the hills of `drift` are where they cover a share of the ground.
const above = share => share > 0 ? .5 + 1.053 * ((1 - share) ** .14 - share ** .14) : 2

// The share of the ground where each plant comes up in a pure wood of pines, of spruces, of
// birches, of aspens and of alders. They follow how often it was seen with these trees on 474
// photographs from the woods within a few kilometres of Kuznechnoe, but how much ground that
// makes is an estimate. Then how wide its drifts are, how many plants come up at one spot,
// how far apart, and how big the smallest is and how much more the biggest.
export const habits = {
  bracken: [[.05, .07, .01, .15, .04], 13, 5, .62, .62, .5],
  cowwheat: [[.17, .13, .19, .16, .02], 9, 13, .29, .22, .13],
  reed: [[.13, .09, .04, .11, .02], 11, 4, .62, .46, .24],
  hairgrass: [[.03, 0, .02, 0, 0], 8, 5, .5, .3, .24],
  sward: [[.14, .02, .32, .2, .2], 15, 12, .44, .2, .18],
  lily: [[.11, .06, .02, .2, .01], 10, 16, .28, .2, .12],
  bramble: [[.06, .03, .02, .12, .16], 8, 9, .4, .22, .12],
  strawberry: [[.1, .03, .09, .1, .1], 6, 9, .34, .18, .1],
  maylily: [[.04, .11, .02, .07, .04], 7, 8, .46, .22, .1],
  oakfern: [[0, .08, .01, .02, .05], 7, 10, .32, .2, .12],
  sorrel: [[.03, .15, .04, .13, .13], 8, 28, .11, .13, .11],
  fern: [[0, .04, .03, .04, .14], 6, 2, 1, .42, .34],
  seal: [[.02, .01, .01, .03, 0], 6, 3, .5, .3, .13],
  meadowsweet: [[0, 0, 0, .01, .26], 9, 3, .55, .75, .5],
  horsetail: [[0, 0, 0, 0, 0], 6, 5, .62, .34, .3],
}
const names = Object.keys(habits)

// The plants that visitors photographed, by corners of the forest. A drift of the same kind comes
// up round the spot, but a juniper or a rowan stands there alone and as tall as it was. Junipers
// of 5 m and more are made shorter, because these plants vanish some 40 m away. The places are
// not exact, so a plant that would come to stand on a path moves to the nearest free ground.
function* recorded(clear) {
  const corners = new Map()
  for (const name in floraRecords) for (const [x, z, tall] of floraRecords[name]) for (let n = 0; n < 60; n++) {
    if (n % 10 === 0) yield
    const out = 1.6 * Math.sqrt(n), a = x + cos(2.4 * n) * out, b = z + sin(2.4 * n) * out
    if (!clear(a, b, .5)) continue
    const key = Math.floor(a / side) * 1000 + Math.floor(b / side)
    corners.set(key, [...corners.get(key) ?? [], { name, x: a, z: b, size: habits[name] ? 0 : Math.min(3.2, tall / 115) }])
    break
  }
  return corners
}

// What grows at one spot: the plant that likes it best, and perhaps a second one between.
function choose(x, z, { trees, pine, spruce, birch, aspen, alder }, damp) {
  // Where the trees stand close together there is not enough light for much else, and wild
  // strawberries want the most of it.
  const light = Math.min(1, Math.max(.4, 1.45 - .075 * trees)) / trees
  const found = []
  names.forEach((name, k) => {
    const [[a, b, c, d, e], size] = habits[name]
    let share = (a * pine + b * spruce + c * birch + d * aspen + e * alder) * light
    if (name === 'strawberry') share *= Math.max(0, 1.5 - .14 * trees)
    if (damp) share = name === 'horsetail' ? .5 : name === 'fern' || name === 'meadowsweet' ? .25 : share * .5
    const more = drift(x, z, size, 11 + k) - above(share)
    if (more > 0) found.push([more, name])
  })
  return found.sort((a, b) => b[0] - a[0]).slice(0, 2).map(([, name]) => name)
}

// A root goes at the height just checked for clearance. Remember only
// the last spot, so walking through the whole forest costs no extra space.
export function plantingHeight(soil) {
  let lastX, lastZ, height
  return (x, z) => {
    if (x !== lastX || z !== lastZ) {
      height = soil(x, z)
      lastX = x
      lastZ = z
    }
    return height
  }
}

// `patches` holds the rows of the plants already set out, by corners of 16 m. Its
// own `get` adds those of the forest the first time a corner is asked for. `knolls` is the
// granite of knollField, and `ledges(i, j)` lists what grows on boulders and shaped rock.
export function woodPlants(patches, woods, ground, clear, damp = () => false, knolls, ledges = () => []) {
  const done = new Set(), records = recorded(clear)
  let known
  function* grow(key) {
    const i = Math.round(key / 1000), j = key - 1000 * i
    const rows = [], rocky = knolls?.near(i * side, j * side, side)
    // Plants of the woods need soil, also on a knoll.
    const soft = (x, z) => { const open = knolls.open(x, z); return open < .03 || coverAt(x, z, open, knolls.steep(x, z)) > 1 }
    const put = (kind, x, y, z, size) => rows.push(x, y, z, size, kinds.indexOf(kind))
    const add = (kind, x, z, size, anywhere) => {
      if (clear(x, z, .3 * size) && (!rocky || anywhere || soft(x, z))) put(kind, x, ground(x, z) + .004, z, size)
    }
    // A few plants of one kind round a spot, `k` tells several such groups apart.
    const group = (name, x, z, count, k, ring) => {
      const [, , , apart, least, more] = habits[name]
      for (let n = 0; n < count; n++) {
        const turn = 2.4 * n + 6 * hash(x, z, 5 + k), out = apart * Math.sqrt(n + ring), stray = m => apart * (hash(x, z, m + n + k) - .5)
        add(name, x + cos(turn) * out + stray(200), z + sin(turn) * out + stray(300), least + more * hash(x, z, 20 + n + k))
      }
    }
    for (const plant of ledges(i, j)) put(...plant)
    while (!known) {
      const step = records.next()
      if (step.done) known = step.value
      else yield
    }
    for (const { name, x, z, size } of known.get(key) ?? []) {
      if (size) add(name, x, z, size, true)
      else group(name, x, z, 2.2 * habits[name][2], 100, 0)
    }
    for (let a = 0; a < spots; a++) for (let b = 0; b < spots; b++) {
      if (b % 2 === 0) yield
      const x = (i + (a + hash(i * spots + a, j * spots + b, 1)) / spots) * side, z = (j + (b + hash(i * spots + a, j * spots + b, 2)) / spots) * side
      const stand = standAt(woods, x, z, 7), { trees, leafy, pine, spruce, birch, near } = stand
      if (rocky && knolls.near(x - 2, z - 2, 4)) {
        const steep = knolls.steep(x, z)
        for (let n = 0; n < 25; n++) {
          const u = (i + (a + (n % 5 + hash(x, z, 200 + n)) / 5) / spots) * side, v = (j + (b + (Math.floor(n / 5) + hash(x, z, 240 + n)) / 5) / spots) * side, open = knolls.open(u, v)
          const plant = open > .03 && knollPlant(u, v, open, steep, trees, drift)
          if (plant) add(plant[0], u, v, plant[1], true)
        }
      }
      if (!trees) continue
      const wet = damp(x, z), broad = leafy / trees
      // Young firs come up on their own or a few together, where some light falls in, saplings
      // of rowan rather among leafy trees, and here and there a juniper, most of all where the
      // trees leave it some light.
      if (!wet && near > 1.1) {
        if (leafy < trees && hash(x, z, 3) < .05 + .3 * (drift(x, z, 17, 15) > .6)) add('fir', x, z, .45 + 1.5 * hash(x, z, 4) ** 1.7)
        else if (hash(x, z, 30) < .03 + .05 * broad) add('rowan', x, z, .5 + .9 * hash(x, z, 31) ** 1.4)
        else if (hash(x, z, 32) < .02 * (pine + .8 * spruce + .8 * birch) / trees * Math.min(1, 1.9 - .13 * trees)) add('juniper', x, z, .8 + 1.8 * hash(x, z, 33) ** 1.4)
      }
      choose(x, z, stand, wet).forEach((name, second) => group(name, x, z, habits[name][2] / (1 + second), 50 * second, second))
    }
    return new Float32Array(rows)
  }
  // Map choices are tentative. Keep at most one walking view of forest
  // rows, including unfinished corners. Only a visit changes the patch.
  const waiting = new Map()
  function further(key) {
    if (done.has(key)) return true
    let plot = waiting.get(key)
    if (!plot) {
      plot = { steps: grow(key) }
      if (waiting.size >= 49) waiting.delete(waiting.keys().next().value)
    } else waiting.delete(key)
    waiting.set(key, plot)
    if (plot.rows) return true
    const step = plot.steps.next()
    if (!step.done) return false
    plot.rows = step.value
    plot.steps = null
    return true
  }
  // In case of a turn, grow the ring just beyond the current view in
  // the same small steps. Leave the rows tentative until a patch is used.
  const ring = []
  let lastX, lastZ, radius
  function ahead(x, z, r = 4) {
    const a = Math.floor(x / side), b = Math.floor(z / side)
    if (a !== lastX || b !== lastZ || radius !== r) {
      lastX = a
      lastZ = b
      radius = r
      ring.length = 0
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j += Math.abs(i) === r ? 1 : 2 * r) {
        const key = (a + i) * 1000 + b + j
        if (!done.has(key)) ring.push(key)
      }
    }
    if (ring.length && further(ring.at(-1))) ring.pop()
    return !ring.length
  }
  return {
    further, ahead,
    get(key) {
      if (!done.has(key)) {
        const plot = waiting.get(key)
        const rows = plot?.rows ?? atOnce(plot?.steps ?? grow(key)), before = patches.get(key)
        waiting.delete(key)
        done.add(key)
        if (rows.length && !before?.length) patches.set(key, rows)
        else if (rows.length) {
          const all = new Float32Array(before.length + rows.length)
          all.set(before)
          all.set(rows, before.length)
          patches.set(key, all)
        }
      }
      return patches.get(key)
    },
  }
}
