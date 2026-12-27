import { onRailApron } from './zelyonaya.js'
import { onPlotFloor } from './zelyonayaPlan.js'
import { onLakeFloor } from './zaozyornayaPlan.js'
import { onLadozhskayaFloor } from './ladozhskayaPlan.js'
import { onBendPaving } from './railBendPlan.js'
import { onPioneerPaving, hallMeadow } from './pioneerGreen.js'
import { inCourt } from './fountainPlan.js'
import { byYard } from './novYards.js'
import { yardGate } from './yardGate.js'
import { shoreOpening, beachClearing, sandTrack } from './shoreAccess.js'
import { pathDistance } from './ridgeClearings.js'
import { rootedApart, isRooted, trunkOf } from './elbowRoom.js'
import { plantTree, plantShrub, heldAt, raised } from './treePlacement.js'
import { onCentreBay } from './centrePlan.js'
import { onHospital } from './hospitalPlan.js'
import { onLawn, onRestHouse } from './restHousePlan.js'
import { onMilka } from './milkaPlan.js'
import { onFireStation, stationGrounds } from './fireStationPlan.js'
import { onCorner } from './tsentralnayaPlan.js'
import { onPineRoad } from './pineRoadPlan.js'
import { onSouthRoad, stoneView } from './southRoadPlan.js'
import { onShkolnayaFloor } from './shkolnayaPlan.js'
import { onAlmazFloor } from './almazPlan.js'
import { onBackyard } from './backyardPlan.js'
import { onGardenFloor } from './gardenStreetsPlan.js'
import { onMiddleFloor } from './tsentralnayaHomesPlan.js'
import { marshTreeHeight, onSandHeaps } from './railMarsh.js'
import { inHedge } from './molodyozhnayaPlan.js'
import { onStadium } from './stadiumPlan.js'
import { powerClearing, onPowerApron } from './substationPlan.js'
import { chosen, leafy, rare, surveyedTrees } from './surveyedTrees.js'
import { drawnKind, grownAmongOthers, treeKind } from './treeKinds.js'

// Shrub cards turn with the camera. Allow for their full width at a road edge,
// but keep high sprays attached to their branches.
function blockedShrub(x, z, h, kind, turn, roads, drowned) {
  const rooted = kind < 8 && turn >= 0
  if (onCentreBay(x, z, h * .7) || (turn >= 0 && onBendPaving(x, z, h * .7)) || onRailApron(x, z, h * .4)) return true
  if (rooted) {
    if (yardGate.passage(x, z, h * .9)) return true
    const margin = h * .25
    if (onPlotFloor(x, z, margin) || onLakeFloor(x, z, margin) || onLadozhskayaFloor(x, z, margin) ||
        onShkolnayaFloor(x, z, margin) || onAlmazFloor(x, z, margin) || onBackyard(x, z, h * .4) ||
        onGardenFloor(x, z, margin) || onMiddleFloor(x, z, margin)) return true
    if (onHospital(x, z, .1 + h * .3) || onFireStation(x, z, .1 + h * .3) || stationGrounds(x, z)) return true
    if (onRestHouse(x, z, h * .1) || onLawn(x, z) || onCorner(x, z, h * .15) || onPineRoad(x, z, h * .15) ||
        onSouthRoad(x, z, h * .15) || stoneView(x, z) || onMilka(x, z, h * .3)) return true
    if (!inHedge(x, z) && roads.blocked(x, z, null, .3 + .74 * h)) return true
  }
  return pathDistance(x, z) < 1.86 + h * .3 || (rooted && drowned(x, z)) ||
    onStadium(x, z, 1.5) || powerClearing(x, z, h * .55) || onPowerApron(x, z, h * .78) ||
    sandTrack(x, z) < 1.32 + h * .26 || (h > 1.3 && kind < 8 && shoreOpening(x, z)) ||
    onPioneerPaving(x, z, .55) || inCourt(x, z, .68) || byYard(x, z, .68) || beachClearing(x, z, 1.46)
}

// Survey trees come first in the buffers, followed by town trees, crowns and bushes.
// Keep the survey in its original order even on devices that draw fewer trees.
// The town also receives the trunks and the low growth in the glades via plants.
export function* placeForest({
  trees, crowded, H, small, software, roads, plants, exposed, treeGround, inChannel,
  drowned, foothold, surveyed, rand,
}) {
  const pos = [],
    colour = []
  // Trees that this device leaves out, with the same four numbers as in `pos`.
  const spared = []
  // Which of them grow on phones too.
  const common = []
  // The worker for the ground may have found their places already. Only `crowded` it could not ask then.
  const { rows, kinds, glades } = surveyed ?? (yield* surveyedTrees(trees, {
    crowded, H, roads, ground: treeGround, drowned, foothold,
    clear: (u, v, r) => !roads.blocked(u, v, null, r) && !exposed(u, v) && !inChannel(u, v, 0.1),
  }))
  const full = surveyed ? crowded : () => false, lost = n => full(trees[3 * n] / 10 - 2800, trees[3 * n + 1] / 10 - 2800)
  // The trees that the town plants itself come first and take the room of those of the survey.
  const { posts } = plants, { spots, room } = yield* rootedApart(plants.trees, posts, {
    foothold,
    refused: (x, z, h, rooted, lift, crowns) =>
      yardGate.passage(x, z, .34) || onCentreBay(x, z, 2) || onBendPaving(x, z, 1) ||
      (rooted && pathDistance(x, z) < 1.85 + Math.min(1.7, h * 0.24)) ||
      (rooted && (roads.blocked(x, z, null, 0.14) || inChannel(x, z, 0.05) || drowned(x, z))) ||
      // Low firs and foliage on existing branches fit beneath the lake view.
      (!lift && shoreOpening(x, z, !!crowns || h < 2.6)) ||
      (rooted && onSandHeaps(x, z, H)) ||
      powerClearing(x, z, Math.min(3.7, h * 0.31)) ||
      onStadium(x, z, 1.7) ||
      hallMeadow(x, z) ||
      onPioneerPaving(x, z, 1.2) ||
      inCourt(x, z, 1.39) ||
      byYard(x, z, 1.39),
  })
  for (let n = 0; n < kinds.length; n++) {
    if (n % 1024 === 0) yield
    // Whatever becomes of a tree, it uses up its numbers, so that no other plant moves.
    const dice = Math.floor(rand() * 4), hue = rand(), shade = rand(), turn = rand(), kind = kinds[n]
    // Phones leave some of them out, but everybody has to find the same ones to climb.
    if (!kind || lost(n) || yardGate.passage(rows[4 * n], rows[4 * n + 2], .34) ||
        !room.take(rows[4 * n], rows[4 * n + 2], trunkOf(rows[4 * n + 3]))) continue
    if (software ? !(kind & chosen) : small && kind & rare) {
      // Its neighbours still grew up beside it.
      spared.push(rows[4 * n], rows[4 * n + 1], rows[4 * n + 2], rows[4 * n + 3])
      continue
    }
    common.push(!(kind & rare))
    pos.push(rows[4 * n], rows[4 * n + 1], rows[4 * n + 2], rows[4 * n + 3])
    colour.push(drawnKind(treeKind(trees[3 * n + 2]), (kind & leafy) > 0, dice), hue, shade, turn)
  }
  for (const [name, stride] of [['shrubs', 8], ['meadow', 4]]) {
    const all = glades[name], openings = glades.openings[name], list = plants[name]
    for (let k = 0; k < openings.length; k++) {
      if (lost(openings[k]) || full(all[stride * k], all[stride * k + 2])) continue
      for (let j = 0; j < stride; j++) list.push(all[stride * k + j])
    }
  }
  // The remaining entries include loose sprays on independently modelled
  // town trees. Never give those a second stem or a root-level fern.
  const forestCount = pos.length / 4
  const planted = [], near = []
  // A tree that brings all three of its numbers draws none, so nothing planted later moves.
  for (const [n, [x, z, h, k, lift = 0, crowns, share, own, light, turn]] of plants.trees.entries()) {
    if (n % 256 === 0) yield
    if (!spots[n]) {
      if (turn === undefined) for (let i = 0; i < (crowns ? 2 : 3); i++) rand()
      continue
    }
    if (crowns) {
      // A negative fourth component marks leaf clusters on modelled branches.
      const hue = rand(),
        value = rand()
      for (const [j, [u, y, w, size, hold = 0.35]] of crowns.entries()) {
        pos.push(u, y, w, size)
        colour.push(8 + ((k + j) % 4), hue, (value + j * 0.23) % 1, heldAt(hold))
      }
    } else {
      const draw = turn === undefined ? rand : () => 0
      const drawn = draw(), hue = own ?? drawn, value = draw(), shade = light ?? value, variation = turn ?? draw()
      if (k >= 4) {
        // Foliage attached to a particular twig, in the model's own frame.
        pos.push(x, H(x, z) + lift, z, h)
        colour.push(4 + k, hue, shade, k < 8 ? heldAt(share ?? 0.35) : variation)
      } else {
        planted.push(pos.length / 4)
        near.push(share)
        const [u, v] = spots[n], rooted = isRooted(k, lift)
        const foot = rooted ? treeGround(u, v) + Math.min(0, lift) : H(x, z) + lift
        if (h > 2) posts.push(u, foot + h, v, trunkOf(h))
        plantTree(pos, u, foot, v, rooted ? marshTreeHeight(x, z, h, H) : h, k >= 0)
        colour.push(4 + k, hue, shade, rooted ? variation : raised(variation))
      }
    }
  }
  // The bushes that are left stand in the walker's way.
  const bushes = []
  const { shrubs } = plants
  for (let i = 0; i < shrubs.length; i += 8) {
    if (i % 2048 === 0) yield
    const x = shrubs[i], y = shrubs[i + 1], z = shrubs[i + 2], h = shrubs[i + 3], k = shrubs[i + 4], d = shrubs[i + 7]
    if (blockedShrub(x, z, h, k, d, roads, drowned)) continue
    if (d < 0 || k >= 8) pos.push(x, y - h * 0.17, z, h * 1.24)
    else {
      plantShrub(pos, x, y, z, h, Math.floor(k), treeGround)
      bushes.push(x, z, h)
    }
    colour.push(4 + k, shrubs[i + 5], shrubs[i + 6], d)
  }
  grownAmongOthers(pos, colour, spared)
  return {
    base: new Float32Array(pos),
    species: new Float32Array(colour),
    forestCount,
    share: forestCount / (forestCount + spared.length / 4),
    common, planted, near, bushes,
  }
}
