// The green around the south end of 4 Novostroyek. Views from above of September 2016 and May 2022
// show a closed roof of leaves in three places: behind the house from its back wall to the lane,
// across the lane from the end wall, and between the lane and the road. Only a few crowns among
// them are the dark ones of spruces, and from the windows one looks right into the branches. The
// map's own trees are far too few here. Which tree stands where is a guess.
const { abs, floor, hypot, max, min } = Math

export const homeWoods = [
  { name: 'behind', gap: 3.5, tall: [8, 5.4], dark: .08, ring: [[1221.5, 99.6], [1246, 37.2], [1262.5, 43.8], [1265.5, 50.5], [1264, 60], [1256, 65.5], [1250, 73], [1249.6, 80], [1252, 88], [1251.2, 99.6]] },
  { name: 'across', gap: 3.8, tall: [8.4, 5], dark: .1, ring: [[1205, 105.6], [1251, 105.6], [1252, 124], [1242, 141], [1230, 157], [1213, 172], [1198, 160], [1199, 128], [1202, 113]] },
  { name: 'island', gap: 3.7, tall: [7, 5], dark: .14, ring: [[1264.5, 77], [1272, 66], [1280, 59.5], [1291, 62], [1296, 66], [1282, 87], [1262, 118], [1258.5, 117], [1259.8, 95]] },
]
const box = [1190, 30, 1304, 180]
// The back wall and the end wall, as far as the wood goes along them.
const walls = [[[1220.5, 100], [1245.4, 36.3]], [[1208.6, 95.4], [1220.5, 100]], [[1245.4, 36.3], [1261.5, 42.6]]]

function inside(x, z, ring) {
  let odd = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j]
    if (b > z !== d > z && x < a + (c - a) * (z - b) / (d - b)) odd = !odd
  }
  return odd
}
const inBox = (x, z) => x > box[0] && x < box[2] && z > box[1] && z < box[3]
export const homeWoodAt = (x, z) => inBox(x, z) ? homeWoods.find(({ ring }) => inside(x, z, ring)) : undefined
export function fromWall(x, z) {
  let near = Infinity
  for (const [[a, b], [c, d]] of walls) {
    const k = max(0, min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)))
    near = min(near, hypot(x - a - k * (c - a), z - b - k * (d - b)))
  }
  return near
}
// The dark spruce that a winter photograph shows from the window with the cacti. Nothing grows in
// front of it.
export const windowSpruce = [1214.8, 113.2]
const inView = (x, z) => z < windowSpruce[1] && z > 95 && abs(x - 1215.6 + .07 * (z - 97)) < 2.5
// Most trees that the map has here are leafy ones. Their place decides, so that it stays the same.
export function homeLeaf(x, z) {
  if (!homeWoodAt(x, z) || hypot(x - windowSpruce[0], z - windowSpruce[1]) < 1) return false
  const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5
  return v - floor(v) < .74
}

// `survey` holds the map's own trees and `standing` those already planted. `clear` says whether
// a point lies off the roads and paths by a margin.
export function homeWood({ H, plants, survey, standing, clear }) {
  let seed = 41016
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const taken = standing.filter(([x, z, h]) => h > 2 && inBox(x, z)).map(([x, z]) => [x, z])
  for (let i = 0; i < survey.length; i += 3) {
    const x = survey[i] / 10 - 2800, z = survey[i + 1] / 10 - 2800
    if (inBox(x, z) && survey[i + 2] & 255) taken.push([x, z])
  }
  let count = 0
  for (const { ring, gap, tall, dark } of homeWoods) {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), west = min(...xs), north = min(...zs), wide = max(...xs) - west, deep = max(...zs) - north
    for (let i = 0; i < wide * deep / 1.6; i++) {
      const x = west + wide * rand(), z = north + deep * rand(), size = rand(), kind = rand(), room = gap * (.82 + .36 * rand()), look = [rand(), rand(), rand()]
      const wall = fromWall(x, z)
      if (!inside(x, z, ring) || wall < 3.2 || inView(x, z) || !clear(x, z, 1.5) || taken.some(p => abs(p[0] - x) < room && hypot(p[0] - x, p[1] - z) < room)) continue
      taken.push([x, z])
      const spruce = kind < dark && wall > 6
      // Birch, alder, rowan and aspen. Close to the wall they are younger.
      // Such a dense wood hides its own depth, so the trees may turn flat at a quarter of the distance.
      const h = (tall[0] + tall[1] * size) * (wall < 6 ? .84 : 1) * (spruce ? 1.12 : 1)
      plants.trees.push([x, z, h, spruce ? -1 - floor(3 * look[2]) : [0, 1, 2, 1, 3][floor(5 * (kind - dark) / (1 - dark) * .999)] ?? 1, 0, undefined, .24, ...look])
      count++
    }
    // Young shoots and bushes stand under them and fill the edge.
    for (let i = 0; i < wide * deep / 15; i++) {
      const x = west + wide * rand(), z = north + deep * rand(), h = .7 + 1.7 * rand() * rand(), look = [4 + floor(4 * rand()), rand(), rand(), rand()]
      if (inside(x, z, ring) && fromWall(x, z) > 1.1 + .6 * h && clear(x, z, .5 + .6 * h)) plants.shrubs.push(x, H(x, z) - .06 - .08 * h, z, h, ...look)
    }
  }
  return count
}
