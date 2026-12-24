// What each tree of the survey is. The survey keeps a tree as three whole numbers: where it
// stands, in tenths of a metre from the north-western corner, and a third one. The low byte
// of that is its height, also in tenths, and 0 where a tree was left out. The bits above it
// say what kind of tree it is. tools/stands.py reads them from ten years of satellite views,
// so a pine wood of the real Kuznechnoe is a pine wood here.
export const treeHeight = tree => (tree & 255) / 10
export const treeKind = tree => tree >> 8

// Leafy trees are the odd ones.
export const treeKinds = { spruce: 0, birch: 1, pine: 2, alder: 3, aspen: 5, rowan: 7 }
export const isLeafy = kind => kind & 1

// The numbers that the shaders tell trees apart by: pine 0, spruce 1 to 3, birch 4 and 5, and
// from 6 to 7.5 the other leafy trees. A fraction means another shape of the same kind: a young
// pine, a spruce or a birch that grew up among others, or a slender leafy tree of the woods. The
// wide ones of the gardens and streets are 6 and 7.
export const drawnKinds = {
  pine: 0, youngPine: .25, spruce: 1, closedSpruce: 2.5, birch: 4, closedBirch: 4.5, garden: 6, alder: 6.25, rowan: 6.75, aspen: 7.25,
}
const { pine, youngPine, spruce, closedSpruce, birch, closedBirch, alder, rowan, aspen } = drawnKinds
const leafy = [birch, alder, aspen, rowan], anyLeafy = [birch, birch + 1, alder, aspen]

// How a tree is drawn. `dice` is 0 to 3 and picks among trees that look alike. Where a
// photograph shows leaves on a spot that the survey takes for a conifer, or the other way
// round, the photograph is right, and the dice choose which.
export function drawnKind(kind, broad, dice) {
  if (broad) return !isLeafy(kind) ? anyLeafy[dice] : kind === treeKinds.birch ? birch + dice % 2 : leafy[kind >> 1]
  return kind === treeKinds.pine || isLeafy(kind) && !dice ? pine : spruce + dice % 3
}
// The number of the modelled shape, see treeShape.
export function shapeOf(kind) {
  const other = kind % 1 > .1
  return kind < .5 ? (other ? 13 : 0) : kind < 3.5 ? (other ? 11 : 1) : kind < 5.5 ? (other ? 14 : 2) : other ? 12 : 3
}

// Give every tree the shape that its age and its neighbours have given it. A pine is green to
// the ground until it is some 7 m high. With others on every side a spruce loses its lowest
// boughs and a birch stays slim. `base` has x, foot, z and height of each tree and `species` its
// kind and variation, as the shaders read them. A top on a trunk of its own keeps its shape.
// `spared` are trees of the wood that this device does not draw. They count as well, because
// friends on other devices climb the same trees.
export function grownAmongOthers(base, species, spared = []) {
  const n = 560, count = new Uint8Array(n * n), cell = v => Math.floor((v + 2800) / 10)
  const own = i => species[i] < 7.5 && species[i + 3] < 1.5
  const at = (i, j) => i < 0 || j < 0 || i >= n || j >= n ? 0 : count[j * n + i]
  const stands = (x, z, height) => {
    const u = cell(x), v = cell(z)
    if (height > 6 && u >= 0 && v >= 0 && u < n && v < n) count[v * n + u]++
  }
  for (let i = 0; i < base.length; i += 4) if (species[i] < 7.5) stands(base[i], base[i + 2], base[i + 3])
  for (let i = 0; i < spared.length; i += 4) stands(spared[i], spared[i + 2], spared[i + 3])
  for (let i = 0; i < base.length; i += 4) {
    const kind = species[i], height = base[i + 3]
    if (kind % 1 || !own(i)) continue
    if (kind === pine) { if (height < 7.3) species[i] = youngPine; continue }
    if (height < 8 || kind > 5.5) continue
    // Cells of 10 m hold three trees on average.
    const u = cell(base[i]), v = cell(base[i + 2]), beside = [at(u - 1, v), at(u + 1, v), at(u, v - 1), at(u, v + 1)]
    if (Math.min(...beside) > 0 && at(u, v) + beside[0] + beside[1] + beside[2] + beside[3] > 8) species[i] = kind < 3.5 ? closedSpruce : closedBirch
  }
}

// What stands within a radius of a spot: the number of trees and how many are of each sort.
// `woods` comes from surveyWoods.
export function standAt(woods, x, z, r) {
  const stand = { trees: 0, leafy: 0, pine: 0, spruce: 0, birch: 0, alder: 0, aspen: 0, tall: 0, near: Infinity }
  woods.each(x, z, r, (a, b, tall, broad, n) => {
    const away = Math.hypot(a - x, b - z)
    if (away > r) return
    const kind = woods.kinds[n]
    stand.trees++
    stand.tall += tall
    stand.near = Math.min(stand.near, away)
    if (isLeafy(kind)) stand.leafy++
    if (kind === treeKinds.pine) stand.pine++
    else if (kind === treeKinds.spruce) stand.spruce++
    else if (kind === treeKinds.birch) stand.birch++
    else if (kind === treeKinds.aspen) stand.aspen++
    else stand.alder++
  })
  return stand
}
