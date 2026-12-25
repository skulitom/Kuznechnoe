import { cornerGrove } from './crossroads.js'
import { ridgeHeight } from './eastRidge.js'
import { hash } from './fallenSticks.js'
import { plantGlade } from './glades.js'
import { homeLeaf } from './homeWood.js'
import { loversBirch, loversTreeHeight } from './loversRockPlan.js'
import { marshTreeHeight } from './railMarsh.js'
import { restGrove } from './restHousePlan.js'
import { schoolRegrowth } from './stadiumPlan.js'
import { railLocal } from './stationPlan.js'
import { isLeafy, treeHeight, treeKind } from './treeKinds.js'
import { plantTree } from './treePlacement.js'
import { isBroadleaf } from './zelyonayaPlan.js'

// Trees from this height on stand in the same places for everybody, on a phone too.
export const everywhere = 12
// What `kinds` says about an entry of the survey: whether a tree stands there, whether it is a leafy one, whether
// phones leave it out and whether it is one of the few that are drawn without a graphics card.
export const stands = 1, leafy = 2, rare = 4, chosen = 8

// Where the trees of the survey stand and how high they are, by the photographs and by the ground, and what grows in the
// openings between them. Not a word of it needs the page, so the worker for the ground can go through them all.
// `rows` has x, y, z and height of each tree. A bush and a tuft of grass know the number of their opening.
export function* surveyedTrees(trees, { crowded, H, roads, ground, drowned, foothold, clear }) {
  const count = trees.length / 3, rows = new Float64Array(4 * count), kinds = new Uint8Array(count), plants = { shrubs: [], meadow: [] }, openings = { shrubs: [], meadow: [] }, row = []
  for (let n = 0, i = 0; n < count; n++, i += 3) {
    if (n % 256 === 0) yield
    const x = trees[i] / 10 - 2800, z = trees[i + 1] / 10 - 2800
    let h = treeHeight(trees[i + 2]), broad = isLeafy(treeKind(trees[i + 2])) > 0
    if (crowded(x, z, h)) continue
    if (!h) {
      plantGlade(plants, x, z, ground, clear)
      while (8 * openings.shrubs.length < plants.shrubs.length) openings.shrubs.push(n)
      while (4 * openings.meadow.length < plants.meadow.length) openings.meadow.push(n)
      continue
    }
    if (drowned(x, z)) continue
    // Winter views down the sidings show a low deciduous fringe on the bank
    // and a clear strip between the outermost tracks.
    if (x > 700 && x < 1060 && z > 1070 && z < 1480) {
      const [u, w] = railLocal(x, z)
      if (u > 40 && u < 430 && w > -29 && w < 100) {
        const fringe = u < 360 && (w < -2 || w > 46)
        if ((w >= -2 && w <= 46) || (w > 46 && w < 68 && roads.blocked(x, z, null, 1.5)) ||
            (fringe && (trees[i] * 7 + trees[i + 1]) % 5 < 2)) continue
        if (fringe) {
          broad = true
          h = Math.min(h * 0.7, 9.6)
        }
      }
    }
    const grove = restGrove(x, z)
    if (grove) {
      if ((trees[i] * 7 + trees[i + 1] * 3) % 20 >= grove * 20) continue
      broad = true
      h = Math.min(h * 0.68, 10.5)
    }
    // The stands of the ridge differ in height. Keep its skyline caps.
    if (x > 1290 && x < 1910 && z > 15 && z < 546) {
      const stand = Math.sin(x * 0.067 + z * 0.021) + Math.cos(z * 0.093 - x * 0.047) + Math.sin(z * 0.17 + x * 0.1)
      h *= 0.85 - stand * 0.083 + 0.104 * Math.sin(x * 1.9 - z)
    }
    h = loversTreeHeight(x, z, schoolRegrowth(x, z, h), H(x, z))
    if (!broad && isBroadleaf(x, z)) { broad = true; h *= .74 }
    if (!broad && homeLeaf(x, z)) { broad = true; h *= .82 }
    broad ||= loversBirch(x, z)
    // Bare limes and birches close the views from the crossroads, not firs.
    if (!broad && cornerGrove(x, z)) { broad = true; h = Math.min(h * 0.72, 11.5) }
    const [u, v] = foothold(x, z)
    row.length = 0
    plantTree(row, u, ground(u, v), v, marshTreeHeight(x, z, ridgeHeight(x, z, h, H), H), broad)
    rows.set(row, 4 * n)
    // A phone draws fewer of the low trees. Everything else about the forest is the same on every
    // device, because friends climb its trees together and tie their ropes to them.
    const share = hash(x, z, 5)
    kinds[n] = stands | (broad && leafy) | (h < everywhere && share < .45 && rare) | (share >= .88 && chosen)
  }
  return { rows, kinds, glades: { shrubs: Float64Array.from(plants.shrubs), meadow: Float64Array.from(plants.meadow), openings: { shrubs: Uint32Array.from(openings.shrubs), meadow: Uint32Array.from(openings.meadow) } } }
}
