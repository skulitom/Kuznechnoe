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

// The numbers that the shaders tell trees apart by: pine 0, spruce 1 to 3, birch 4 and 5,
// from 6 to 7.5 the other leafy trees. 6 itself is any tree of the gardens and streets.
export const drawnKinds = { pine: 0, spruce: 1, birch: 4, garden: 6, alder: 6.25, rowan: 6.75, aspen: 7 }
const { pine, spruce, birch, alder, rowan, aspen } = drawnKinds
const leafy = [birch, alder, aspen, rowan], anyLeafy = [birch, birch + 1, alder, aspen]

// How a tree is drawn. `dice` is 0 to 3 and picks among trees that look alike. Where a
// photograph shows leaves on a spot that the survey takes for a conifer, or the other way
// round, the photograph is right, and the dice choose which.
export function drawnKind(kind, broad, dice) {
  if (broad) return !isLeafy(kind) ? anyLeafy[dice] : kind === treeKinds.birch ? birch + dice % 2 : leafy[kind >> 1]
  return kind === treeKinds.pine || isLeafy(kind) && !dice ? pine : spruce + dice % 3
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
