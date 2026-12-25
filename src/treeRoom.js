import { inGarden } from './allotmentPlan.js'
import { onAlmazFloor, onAlmazPlots } from './almazPlan.js'
import { onBackyard } from './backyardPlan.js'
import { clearing } from './centralPlan.js'
import { onCentreBay } from './centrePlan.js'
import { courtLawn } from './courtGardens.js'
import { inCrossingYard } from './crossingYard.js'
import { cornerView } from './crossroads.js'
import { onEastLawn } from './eastGardens.js'
import { ridgeOpening } from './eastRidge.js'
import { fireStationPlot, onFireStation } from './fireStationPlan.js'
import { pondOpening } from './forestPondPlan.js'
import { inCourt } from './fountainPlan.js'
import { onTurnLawn } from './gagarinaPlan.js'
import { onGardenFloor, onGardenStreets } from './gardenStreetsPlan.js'
import { hikeClearing } from './hikePlan.js'
import { onHospital } from './hospitalPlan.js'
import { kniClearing } from './kniPlan.js'
import { onLadozhskaya } from './ladozhskayaPlan.js'
import { inLakeBend } from './lakeRoad.js'
import { woodClearing } from './lakeWoods.js'
import { onRailApproach } from './levelCrossing.js'
import { loversClearing } from './loversRockPlan.js'
import { farmClearing, onMilka } from './milkaPlan.js'
import { onStreet as onMolodyozhnaya } from './molodyozhnayaPlan.js'
import { onEastSite } from './novostroyekPlan.js'
import { townOpening } from './novostroyekRoadPlan.js'
import { byYard } from './novYards.js'
import { onPineRoad } from './pineRoadPlan.js'
import { hallMeadow, onPioneerPaving } from './pioneerGreen.js'
import { onPionerskaya } from './pionerskaya.js'
import { onStreet } from './pionerskayaPlan.js'
import { onPlaza } from './plazas.js'
import { gardenMargin } from './pondGardens.js'
import { bendClearing } from './railBendPlan.js'
import { onSandHeaps, reedOpening } from './railMarsh.js'
import { onRestHouse } from './restHousePlan.js'
import { inClearing } from './ridges.js'
import { onShkolnayaFloor, onShkolnayaPlots } from './shkolnayaPlan.js'
import { onShopBay } from './shopApproaches.js'
import { atShop } from './shopPlan.js'
import { beachClearing, shoreOpening } from './shoreAccess.js'
import { onRoadPlots, onSouthRoad } from './southRoadPlan.js'
import { schoolClearing } from './stadiumPlan.js'
import { stationClearing } from './stationGardens.js'
import { onForecourt } from './stationPlan.js'
import { stationRoadsOpening } from './stationRoadsPlan.js'
import { inStationYard } from './stationYard.js'
import { powerClearing } from './substationPlan.js'
import { treeHeight } from './treeKinds.js'
import { byMiddleStreet, onMiddleFloor } from './tsentralnayaHomesPlan.js'
import { cornerPlot, onCorner } from './tsentralnayaPlan.js'
import { inPlots } from './upperPlots.js'
import { byTower, knollOpen, lotMeadow } from './waterTowerPlan.js'
import { planted as onYubileynaya } from './yubileynayaPlan.js'
import { onLakePlots } from './zaozyornayaPlan.js'
import { inRailClearing } from './zelyonaya.js'
import { onLanePlots } from './zelyonayaPlan.js'

// Where nothing grows, so that the trees of the survey and the bushes find their room. Not a word of
// it needs the page, so the worker for the ground can go through the trees. The page asks the same.

// The box around the town, with its station, its ponds and the hill behind them.
export const inTown = (x, z) => x > -400 && x < 2110 && z > -740 && z < 1320

// Open rock, paths, water and some of the yards. Neither a tree nor a bush comes up there. `tracks` are
// the roads through the woods in the east and `byShore` knows the rock on the shore of Okunovka.
export function openGround(data, tracks, crags, byShore, streams) {
  return (x, z) => (
    crags.bare(x, z) || hikeClearing(x, z) || byShore(x, z, 0.5) ||
    streams.inside(x, z, 1.05) ||
    inTown(x, z) && (
      ridgeOpening(data, tracks, x, z) || byTower(x, z) || loversClearing(x, z) ||
      onHospital(x, z, 1.3) || onRestHouse(x, z, 0.4) ||
      onFireStation(x, z, 1.3) || fireStationPlot(x, z) ||
      onCorner(x, z, 1.3) || cornerPlot(x, z) || onPineRoad(x, z, 0.5) || onSouthRoad(x, z, 0.4) || farmClearing(x, z) || onMilka(x, z, 0.5)
    )
  )
}

// A tree also keeps off the roads, plots and lawns. `h` is its height.
export function noRoom(roads, H, open) {
  return (x, z, h) => (
    onShkolnayaPlots(x, z) || onShkolnayaFloor(x, z, 1.2) || onAlmazPlots(x, z) || onAlmazFloor(x, z, 1.2) || onBackyard(x, z, .8) || onGardenStreets(x, z) || onGardenFloor(x, z, 1.2) || onLakePlots(x, z) ||
    beachClearing(x, z, 1.6) ||
    shoreOpening(x, z) || woodClearing(x, z) ||
    (x < -300 && x > -853 && z < -576 && z > -1596 && roads.blocked(x, z, null, Math.min(4, h * 0.32))) ||
    (x > -858 && x < -775 && z > -1545 && z < -1513) ||
    onSandHeaps(x, z, H) ||
    open(x, z) ||
    roads.blocked(x, z, null, 0.14) ||
    // Places in the town. Nearly three trees of four stand outside of it and need not be asked about them.
    inTown(x, z) && (
    inRailClearing(x, z) || bendClearing(x, z) || inCrossingYard(x, z) || onLanePlots(x, z) || byMiddleStreet(x, z) || onMiddleFloor(x, z, 1.2) || onLadozhskaya(x, z) ||
    hallMeadow(x, z) ||
    onPioneerPaving(x, z, 2.3) ||
    inCourt(x, z, 2.49) ||
    (x > 1274 && x < 1298 && z < -199 && z > -245) ||
    byYard(x, z, 2.49) ||
    (x > 145 && x < 223 && z > 0 && z < 145 && roads.blocked(x, z, null, 1.5)) ||
    (x > 1064 && x < 1235 && z > -80 && z < -10 && roads.blocked(x, z, null, 1.3)) ||
    onCentreBay(x, z, 2) ||
    townOpening(x, z, h) || stationRoadsOpening(x, z, h) ||
    (inLakeBend(x, z) &&
      (roads.blocked(x, z, null, Math.max(4, h * 0.44)) || (x > 942 && z > 420 && z < 467 && x < 1010))) ||
    onEastSite(x, z) || onShopBay(x, z, 1.65) ||
    (x > 1293 && x < 1537 && z > -124 && z < 75 && roads.blocked(x, z, null, h * 0.36)) ||
    inGarden(x, z, 2.32) ||
    pondOpening(x, z) ||
    (x > 655 && x < 870 && z > -116 && z < 54 && roads.blocked(x, z, null, h * 0.36)) ||
    gardenMargin(x, z) ||
    reedOpening(x, z) ||
    (x > 278 && x < 322 && z > -148 && z < -83 && h > 7 && x > 290 + 0.1 * (z + 121)) ||
    (x > 328 && x < 435 && z > -54 && z < 115 && x > 329 + 0.34 * z && x < 412 + 0.31 * z) ||
    (x > 190 && x < 306 && z > 171 && z < 396 && roads.blocked(x, z, null, 3.12)) ||
    clearing(x, z) ||
    kniClearing(x, z) ||
    cornerPlot(x, z) || cornerView(x, z) || onPineRoad(x, z, 1.2) || onSouthRoad(x, z, 1.4) || onRoadPlots(x, z) ||
    (x > -290 && x < 30 && z < -41 && z > -306 && roads.blocked(x, z, null, Math.min(4, h * 0.34))) ||
    (x > -204 && x < 19 && z < -231 && z > -506 && roads.blocked(x, z, null, 2.82)) ||
    (z > -288 && z < -236 && Math.abs(x - 0.724 * z - 184.3) < 8) ||
    inPlots(x, z) ||
    atShop(x, z) ||
    onEastLawn(x, z) ||
    courtLawn(x, z) ||
    onForecourt(x, z) ||
    onPlaza(x, z) ||
    onTurnLawn(x, z) ||
    (x > -128 && x < -59 && z > -263 && z < -173) ||
    (x > -198 && x < -145 && z > -246 && z < -179) ||
    (x > -256 && x < -201 && z > -377 && z < -327) ||
    (x > -372 && x < -341 && z > -437 && z < -402) ||
    onRailApproach(x, z) ||
    inStationYard(x, z) ||
    stationClearing(x, z) ||
    powerClearing(x, z, Math.min(3.7, h * 0.31)) ||
    onPionerskaya(x, z) || onStreet(x, z) || onMolodyozhnaya(x, z) || onYubileynaya(x, z) || lotMeadow(x, z) || knollOpen(x, z) ||
    schoolClearing(x, z) ||
    (x > 570 && x < 589 && z < -119 && z > -142) ||
    (x > 579 && x < 597 && z < -97 && z > -115) ||
    inClearing(x, z) ||
    (x > 980 && x < 1410 && Math.abs(z + 159 - (x - 1143) * 0.369) < 19 && roads.blocked(x, z, null, 1.35))
    )
  )
}

// The same for the whole survey at once: a byte for each tree, 1 where it has no room.
export function crowdedTrees(trees, crowded) {
  const list = new Uint8Array(trees.length / 3)
  for (let n = 0, i = 0; n < list.length; n++, i += 3) list[n] = crowded(trees[i] / 10 - 2800, trees[i + 1] / 10 - 2800, treeHeight(trees[i + 2]))
  return list
}
