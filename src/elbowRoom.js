// No tree grows out of another one. The plans of the streets, yards and woods know nothing of each other
// or of the survey, so their trees are compared here before any of them is drawn.
const { floor, hypot, max, min } = Math
const cell = 4, across = 1400, edge = 2800
// Bark to bark. Birches do stand as close as this.
export const gap = .35
// About how thick a trunk is, from its middle to the bark, by the height of the tree.
export const trunkOf = h => .012 * h
const widest = .6

// Where trunks stand, in metres, each with its radius.
export function elbowRoom() {
  // The number of the last trunk of each cell, and for each trunk the one before it there. 0 is none.
  const last = new Int32Array(across * across), before = [0], stems = [0, 0, 0]
  const at = v => max(0, min(across - 1, floor((v + edge) / cell)))
  function free(x, z, r) {
    const far = r + gap + widest
    for (let i = at(x - far); i <= at(x + far); i++) for (let j = at(z - far); j <= at(z + far); j++)
      for (let n = last[j * across + i]; n; n = before[n])
        if (hypot(stems[3 * n] - x, stems[3 * n + 1] - z) < r + gap + stems[3 * n + 2]) return false
    return true
  }
  function add(x, z, r) {
    const c = at(z) * across + at(x)
    stems.push(x, z, min(widest, r))
    before.push(last[c])
    last[c] = before.length - 1
  }
  return { free, add, take: (x, z, r) => free(x, z, r) && (add(x, z, r), true) }
}

// A tree from the ground, not foliage on a branch and not a tree on a terrace of its own.
export const isRooted = (k, lift = 0, crowns) => !crowns && k < 4 && lift <= .5

// Which of the trees that the town plants itself have a place, and where their roots find a hold: `spots` has
// nothing for the others. The tallest choose first, to the metre. `posts` are the trunks that are modelled one
// by one, four numbers each: x, top, z and radius. `room` then knows them all.
export function* rootedApart(trees, posts, { refused, foothold }) {
  const room = elbowRoom(), spots = [], byHeight = []
  for (const [n, [x, z, h, k, lift = 0, crowns]] of trees.entries()) {
    if (n % 256 === 0) yield
    const rooted = isRooted(k, lift, crowns)
    if (refused(x, z, h, rooted, lift, crowns)) continue
    spots[n] = rooted ? foothold(x, z) : [x, z]
    if (!crowns && k < 4) (byHeight[max(0, floor(h))] ??= []).push(n)
  }
  for (let i = 0; i < posts.length; i += 4) room.add(posts[i], posts[i + 2], posts[i + 3])
  for (const row of byHeight.reverse()) {
    yield
    for (const n of row ?? []) if (!room.take(...spots[n], trunkOf(trees[n][2]))) spots[n] = undefined
  }
  yield
  return { spots, room }
}
