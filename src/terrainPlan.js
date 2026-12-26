import { eastGrade } from './eastRidge.js'
import { gradeFireStation } from './fireStationPlan.js'
import { houseDistance, landCover } from './fieldPlan.js'
import { cutExcavation } from './forestPlan.js'
import { forestRelief } from './forestRelief.js'
import { gradeGardens } from './gardenStreetsPlan.js'
import { gradeHospital } from './hospitalPlan.js'
import { sampler } from './paving.js'
import { hillPaths } from './lookout.js'
import { gradeMilka } from './milkaPlan.js'
import { gradeServiceYard } from './novostroyekPlan.js'
import { yardGrade, yardTracks } from './novYards.js'
import { gradePineRoad } from './pineRoadPlan.js'
import { gradeSquare } from './plazas.js'
import { fitPonds } from './pondPlan.js'
import { gradePowerHouse } from './powerHousePlan.js'
import { fitRailLake } from './railMarsh.js'
import { roadIndex } from './roads.js'
import { shopWalks } from './shopApproaches.js'
import { gradeStadium } from './stadiumPlan.js'
import { channels } from './streams.js'
import { trailGround } from './trailGround.js'
import { gradeTsentralnaya } from './tsentralnayaPlan.js'
import { gradeVolcano } from './volcanoPlan.js'
import { bogPlan } from './volkovskoye.js'
import { gradeTower } from './waterTowerPlan.js'
import { gradeZaozyornaya } from './zaozyornayaPlan.js'

// Grade a fresh height grid in place. The town and the walking tools need the
// same cuts in the same order, even where one site overwrites part of another.
export function gradeTerrain(raw, data) {
  cutExcavation(raw)
  fitRailLake(raw, data.lakes)
  const bog = bogPlan(data)
  bog.fit(raw)
  eastGrade(raw, data)
  gradeSquare(raw)
  gradeStadium(raw)
  gradeServiceYard(raw)
  gradeHospital(raw)
  gradeFireStation(raw)
  gradeTsentralnaya(raw)
  gradePineRoad(raw)
  gradeMilka(raw)
  gradeZaozyornaya(raw)
  gradeGardens(raw, data.lakes)
  gradeVolcano(raw)
  gradeTower(raw)
  gradePowerHouse(raw)

  // Yards and pond banks depend on the roads. The sampler reads the live grid,
  // so it also sees the final heights after both of these passes.
  const H = sampler(raw)
  const paved = [...data.roads, ...hillPaths, ...yardTracks, ...shopWalks]
  const roads = roadIndex(paved)
  yardGrade(raw, H, roads)
  fitPonds(raw, data.lakes, roads)
  return { H, bog, paved, roads }
}

// Paths use finer triangles than the height survey. Decide where they
// belong after the waterways, before planting or building on that ground.
export function walkingTerrain(raw, data) {
  const { H, bog, paved, roads } = gradeTerrain(raw, data)
  const landKind = landCover(data.areas), nearHouse = houseDistance(data.buildings)
  forestRelief(raw, data, paved, landKind, nearHouse)
  const streams = channels(data, H, roads, cut => trailGround(data, paved, landKind, nearHouse, cut))
  return { H: streams.terrain, bog, paved, roads, streams, landKind, nearHouse }
}
