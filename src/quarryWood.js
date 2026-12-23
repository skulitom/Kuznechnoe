// Forest along the old quarry track, on the way to the Ho Chi Minh trail. The satellite view
// shows closed spruce and birch wood up to the south side of the track, young scrub on the
// strip between the track and the first bench, and one pale spoil basin beside the track.
// The outlines follow that view. Single trees are estimates.
import { quarryTrack } from './hikePlan.js'
import { outlineDistance } from './outline.js'
import { streetLine } from './streetLine.js'

// Unnamed service roads of the quarry and the crushing plant. The satellite view shows pale
// crushed stone on them, all the way from the trail to the plant.
export const quarryRoad = (line, w, name) => w === 4 && !name && line.every(([x, z]) => x < -600 && z > -1450 && z < 640)

const { sin, cos, floor, min, abs } = Math
const track = streetLine(quarryTrack)

// South of the track, down to the marsh and the small lakes.
export const quarryWood = [
  [-1903, -447], [-1948, -453], [-1993, -468], [-2034, -487], [-2074, -506], [-2115, -527], [-2153, -554], [-2189, -581],
  [-2225, -612], [-2248, -651], [-2270, -681], [-2311, -700], [-2352, -720], [-2393, -739], [-2434, -749], [-2478, -758],
  [-2523, -767], [-2566, -779], [-2610, -795], [-2633, -807], [-2650, -780], [-2640, -740], [-2600, -700], [-2592, -640],
  [-2560, -590], [-2500, -560], [-2440, -565], [-2400, -480], [-2330, -430], [-2250, -430], [-2140, -424], [-1903, -424],
]
// Bare crushed stone inside a raised ring.
export const spoilBasin = [
  [-2521, -737], [-2557, -733], [-2583, -724], [-2585, -695], [-2573, -653], [-2554, -616], [-2531, -587], [-2498, -576],
  [-2459, -586], [-2436, -604], [-2430, -627], [-2411, -656], [-2421, -679], [-2438, -698], [-2428, -737], [-2443, -749],
  [-2456, -731], [-2479, -716], [-2505, -729],
]

// Kinds as in the other woods: 0/1 birch, 2/3 broadleaf, -1 to -3 spruce, -4 pine.
// `marsh` and `scrub` say where the map has them, `H` gives the ground.
// Returns the berry plants of the forest floor, as rows for the low heath.
export function plantQuarryWood({ H, marsh, scrub, blocked, plants }) {
  let seed = 61331
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const steep = (x, z) => Math.max(abs(H(x + 3, z) - H(x - 3, z)), abs(H(x, z + 3) - H(x, z - 3))) > 5.5
  function tree(s, off, step) {
    const [x, z] = track.spot(s + step * rand(), off - step * rand())
    const pick = rand(), size = rand(), kind = rand(), d = -track.along(x, z)[1]
    if (pick < .1 || d < 9 || z > -426 || x < -2656 || outlineDistance(spoilBasin, x, z) > -2.5) return
    if (blocked(x, z, 1.4) || steep(x, z)) return
    // Lower and leafier in the light beside the track.
    const edge = min(1, .52 + (d - 9) / 26)
    if (marsh(x, z)) { if (pick < .45) plants.trees.push([x, z, 2.6 + 4.4 * size, kind < .6 ? floor(rand() * 2) : -4]) }
    else if (scrub(x, z)) plants.trees.push([x, z, 4 + 5.5 * size, floor(rand() * 4)])
    else if (kind < (d < 17 ? .52 : .27)) plants.trees.push([x, z, (7.5 + 8 * size) * edge, floor(rand() * 3)])
    else plants.trees.push([x, z, (size < .2 ? 3 + 20 * size : 11 + 8 * size) * edge, kind > .95 ? -4 : -1 - floor(rand() * 3)])
  }
  // Closed at the track. Further in only the crowns show.
  for (let s = -16; s < track.length - 6; s += 4.7) for (let off = -9; off > -56; off -= 4.7) tree(s, off, 4.7)
  for (let s = -16; s < track.length; s += 7.6) for (let off = -56; off > -146; off -= 7.6) tree(s, off, 7.6)
  // Alder, birch and willow on the rim, in clumps, clear of the drop.
  for (let s = 0; s < track.length - 40; s += 3.6) for (let off = 7.5; off < 27; off += 3.6) {
    const [x, z] = track.spot(s + 3.6 * rand(), off + 3.6 * rand()), size = rand(), kind = floor(rand() * 4)
    if (sin(x * .061 + z * .043) + cos(x * .027 - z * .083) < .1 || rand() < .3 || blocked(x, z, 1.2) || steep(x, z)) continue
    if (size < .45) plants.shrubs.push(x, H(x, z) - .04, z, .7 + 3 * size, 5 + floor(rand() * 3), rand() * .6, rand(), rand())
    else plants.trees.push([x, z, 1.6 + 5.4 * size, kind])
  }
  // Bushes and tall grass where the track lets the light in.
  for (let i = 0; i < 760; i++) {
    const [x, z] = track.spot(rand() * track.length, -6.4 - 16 * rand() ** 2), size = rand()
    if (z > -426 || blocked(x, z, .5) || outlineDistance(spoilBasin, x, z) > -1) continue
    if (i % 3) plants.meadow.push(x, H(x, z) + .006, z, .16 + .34 * size)
    else plants.shrubs.push(x, H(x, z) - .04, z, .5 + 1.7 * size, 5 + floor(rand() * 3), rand() * .6, rand(), rand())
  }
  const low = []
  for (let i = 0; i < 7000; i++) {
    const [x, z] = track.spot(rand() * track.length, -10 - 19 * rand()), size = rand()
    if (sin(x * .31 + z * .22) + cos(x * .19 - z * .37) < .1 || z > -426 || marsh(x, z) || outlineDistance(spoilBasin, x, z) > -3) continue
    low.push(x, H(x, z) - .02, z, .13 + .1 * size, 0)
  }
  return low
}
