import { hash, treeIndex } from './fallenSticks.js'
import { isLeafy, treeHeight, treeKind } from './treeKinds.js'

// The mushrooms of the woods round Kuznechnoe. All but the last are good to
// eat once cooked. `pine` and `birch` say how often each comes up among the
// conifers and the leafy trees, `group` the fewest that stand together and how
// many more there may be, and `gap` how far apart. Some wait for autumn.
export const mushrooms = {
  bely: { name: ['белый гриб', 'белый гриб', 'cep'], pine: 3, birch: 3, group: [1, 2], gap: .42 },
  osinovik: { name: ['подосиновик', 'подосиновик', 'red-capped bolete'], pine: 2, birch: 7, group: [1, 2], gap: .4 },
  berezovik: { name: ['подберёзовик', 'подберёзовик', 'birch bolete'], pine: 1, birch: 9, group: [1, 3], gap: .36 },
  maslenok: { name: ['маслёнок', 'маслёнок', 'slippery jack'], pine: 8, birch: 0, group: [3, 4], gap: .2 },
  mokhovik: { name: ['моховик', 'моховик', 'suede bolete'], pine: 6, birch: 3, group: [1, 3], gap: .3 },
  lisichka: { name: ['лисичка', 'лисичку', 'chanterelle'], pine: 6, birch: 4, group: [4, 5], gap: .13 },
  syroezhka: { name: ['сыроежка', 'сыроежку', 'russula'], pine: 7, birch: 7, group: [1, 3], gap: .36 },
  ryzhik: { name: ['рыжик', 'рыжик', 'saffron milk cap'], pine: 5, birch: 0, group: [2, 4], gap: .22, late: true },
  // A whole bunch at the foot of a tree, picked in one go.
  openok: { name: ['опята', 'опята', 'bunch of honey mushrooms'], pine: 5, birch: 14, group: [1, 2], gap: .1, late: true, trunk: true },
  // Poisonous, and only there to be admired.
  muhomor: { name: ['мухомор', 'мухомор', 'fly agaric'], group: [1, 2], gap: .34 },
}
export const mushroomIds = Object.keys(mushrooms)
export const isMushroom = id => Object.hasOwn(mushrooms, id ?? '')
export const poisonous = id => id === 'muhomor'
export const goodMushrooms = mushroomIds.filter(id => !poisonous(id))

const { sin, cos, sqrt, floor, ceil, hypot, PI } = Math
const cell = 8
// How many corners of the forest have some, and how many of those are fly agarics.
const share = .5, rare = .02
// How far the roots reach out from the middle of a trunk, for each metre of the tree.
const spread = .03
export function rooted(woods, x, z) {
  let hit = false
  woods.each(x, z, 1, (a, b, tall) => { hit ||= hypot(a - x, b - z) < Math.max(.3, spread * tall + .06) })
  return hit
}

// Every tree of the survey, with 1 for a leafy one where its height above the
// sea would be, and in `kinds` what each of them is. Phones draw fewer of them,
// but mushrooms grow in the same places.
export function surveyWoods(trees) {
  const all = new Float32Array(trees.length / 3 * 4), kinds = new Uint8Array(trees.length / 3)
  let count = 0
  for (let i = 0; i < trees.length; i += 3) {
    const tall = treeHeight(trees[i + 2]), n = 4 * count
    if (tall < 4) continue
    kinds[count] = treeKind(trees[i + 2])
    all[n] = trees[i] / 10 - 2800
    all[n + 1] = isLeafy(kinds[count])
    all[n + 2] = trees[i + 1] / 10 - 2800
    all[n + 3] = tall
    count++
  }
  return { ...treeIndex(all, count), kinds }
}

function pickKind(leafy, byTree, dice) {
  const odds = goodMushrooms.map(id => mushrooms[id].trunk && !byTree ? 0 : mushrooms[id].pine * (1 - leafy) + mushrooms[id].birch * leafy)
  let at = dice * odds.reduce((a, b) => a + b)
  return goodMushrooms.find((_, i) => (at -= odds[i]) < 0) ?? goodMushrooms[0]
}

// What grows within a radius, deep enough among the trees. Each corner is
// worked out once, so a mushroom that was picked stays the same one.
// `glades` are spots that always have some, and `grown` hears of each new one.
export function mushroomSpots(woods, ground, clear = () => true, glades = [], grown = () => {}) {
  const known = new Map(), always = new Map(), key = (i, j) => i * 4096 + j
  for (const [x, z] of glades) {
    const k = key(floor(x / cell), floor(z / cell))
    always.set(k, [...always.get(k) ?? [], [x, z]])
  }
  function group(x, z, found) {
    let trees = 0, leafy = 0, least = Infinity, trunk
    woods.each(x, z, 8, (a, b, tall, broad) => {
      const d = hypot(a - x, b - z)
      if (d > 8) return
      trees++
      leafy += broad
      if (d < least) {
        least = d
        trunk = [a, b, tall]
      }
    })
    if (trees < 5) return
    const id = hash(x, z, 2) < rare ? 'muhomor' : pickKind(leafy / trees, least < 1.8, hash(x, z, 3))
    const { group: [fewest, more], gap, late, trunk: foot } = mushrooms[id], [u, v] = foot ? trunk : [x, z]
    const count = fewest + floor((more + 1) * hash(x, z, 4)), turn = 2 * PI * hash(x, z, 5), autumn = late || hash(x, z, 6) < .5
    for (let i = 0; i < count; i++) {
      const a = turn + i * 2.39996 + .5 * hash(x, z, 10 + i), r = foot ? gap + .06 * i + spread * trunk[2] : gap * sqrt(i) * (.9 + .5 * hash(x, z, 30 + i))
      const px = u + r * cos(a), pz = v + r * sin(a)
      if (!clear(px, pz) || rooted(woods, px, pz)) continue
      const y = ground(px, pz)
      if (!Number.isFinite(y)) continue
      found.push({
        kind: 'mushroom', food: id, late: autumn, x: px, y, z: pz, seed: hash(px, pz, 7), yaw: 2 * PI * hash(px, pz, 8),
        // The young ones stand round the oldest.
        size: i ? .85 + .45 * hash(px, pz, 9) : 1.2 + .25 * hash(px, pz, 9), crop: 1,
      })
    }
  }
  function corner(i, j) {
    const k = key(i, j)
    if (known.has(k)) return known.get(k)
    const found = []
    for (const [x, z] of always.get(k) ?? []) group(x, z, found)
    if (!found.length && hash(i, j, 1) < share) group((i + .1 + .8 * hash(i, j, 12)) * cell, (j + .1 + .8 * hash(i, j, 13)) * cell, found)
    known.set(k, found)
    found.forEach(grown)
    return found
  }
  return (x, z, r) => {
    const near = []
    // A group can reach over into the next corner.
    for (let i = floor((x - r - 3) / cell); i < ceil((x + r + 3) / cell); i++) for (let j = floor((z - r - 3) / cell); j < ceil((z + r + 3) / cell); j++)
      for (const p of corner(i, j)) if (hypot(p.x - x, p.z - z) < r) near.push(p)
    return near
  }
}
