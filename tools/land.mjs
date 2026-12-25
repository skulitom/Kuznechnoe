// The land of the game in Node, for tools and tests that walk and climb on it: the terrain graded as on the
// page, the cliffs, the bedrock on top of it, roads, houses, trees and what lies in the forest.
import { readFileSync } from 'node:fs'
import { climbable } from '../src/climbable.js'
import { cragBlocks } from '../src/cragBlocks.js'
import { cragField } from '../src/cragField.js'
import { cragPlan } from '../src/cragPlan.js'
import { eastGrade, eastMap } from '../src/eastRidge.js'
import { houseDistance, landCover } from '../src/fieldPlan.js'
import { gradeFireStation } from '../src/fireStationPlan.js'
import { cutExcavation } from '../src/forestPlan.js'
import { gradeGardens } from '../src/gardenStreetsPlan.js'
import { greenness } from '../src/greenness.js'
import { gradeHospital } from '../src/hospitalPlan.js'
import { sampler } from '../src/landscape.js'
import { hillPaths, hillRock } from '../src/lookout.js'
import { gradeMilka } from '../src/milkaPlan.js'
import { surveyWoods } from '../src/mushroomPlan.js'
import { gradeServiceYard } from '../src/novostroyekPlan.js'
import { yardGrade, yardTracks } from '../src/novYards.js'
import { outcropSurface } from '../src/outcrop.js'
import { outcropFaces, outcropLevel, outcropShape } from '../src/outcropShape.js'
import { gradePineRoad } from '../src/pineRoadPlan.js'
import { gradeSquare } from '../src/plazas.js'
import { fitPonds } from '../src/pondPlan.js'
import { gradePowerHouse } from '../src/powerHousePlan.js'
import { fitRailLake } from '../src/railMarsh.js'
import { roadIndex } from '../src/roads.js'
import { ropePath } from '../src/ropePath.js'
import { cragFaces, highSites } from '../src/rockWork.js'
import { schoolSite } from '../src/schoolLedges.js'
import { shopWalks } from '../src/shopApproaches.js'
import { gradeStadium } from '../src/stadiumPlan.js'
import { waterField } from '../src/swimming.js'
import { gradeTsentralnaya } from '../src/tsentralnayaPlan.js'
import { gradeVolcano } from '../src/volcanoPlan.js'
import { bogPlan } from '../src/volkovskoye.js'
import { walker } from '../src/walk.js'
import { gradeTower } from '../src/waterTowerPlan.js'
import { gradeZaozyornaya } from '../src/zaozyornayaPlan.js'

const bytes = name => {
  const file = readFileSync(new URL('../public/geo/' + name, import.meta.url))
  return file.buffer.slice(file.byteOffset, file.byteOffset + file.length)
}
export const town = eastMap(JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url), 'utf8')))
const raw = new Int16Array(bytes('height.bin'))
cutExcavation(raw)
fitRailLake(raw, town.lakes)
bogPlan(town).fit(raw)
eastGrade(raw, town)
for (const grade of [gradeSquare, gradeStadium, gradeServiceYard, gradeHospital, gradeFireStation, gradeTsentralnaya, gradePineRoad, gradeMilka, gradeZaozyornaya]) grade(raw)
gradeGardens(raw, town.lakes)
for (const grade of [gradeVolcano, gradeTower, gradePowerHouse]) grade(raw)

export const terrain = sampler(raw)
export const roads = roadIndex([...town.roads, ...hillPaths, ...yardTracks, ...shopWalks]), land = landCover(town.areas), house = houseDistance(town.buildings)
export const seen = greenness(new Uint8Array(bytes('greens.bin')))
// Every step of the page counts. The blocks of all the cliffs come out of one long row of chances, so a pond
// beside one of them gives all that follow other ledges.
yardGrade(raw, terrain, roads)
fitPonds(raw, town.lakes, roads)
export const trees = surveyWoods(new Uint16Array(bytes('trees.bin'))), water = waterField(town.lakes)
export const crags = cragPlan(cragFaces(town.crags, terrain), terrain, roads.blocked)
const cliffs = cragField(crags, cragBlocks(crags)), cliffTop = (x, z) => crags.level(x, z, terrain(x, z))
const high = highSites(terrain).map(site => ({ ...outcropSurface(site, cliffTop), box: site.box }))
const banks = [hillRock, schoolSite].map(site => {
  const shape = outcropShape(site, terrain)
  return { level: outcropLevel(site, shape), faces: outcropFaces(site, shape), box: site.box }
})
const bedrock = [...banks, ...high]
export const floor = (x, z) => high.reduce((y, { level }) => level(x, z, y), cliffs.level(x, z, banks.reduce((y, { level }) => level(x, z, y), terrain(x, z))))
export const rock = climbable([cliffs, {
  near: (x, z) => bedrock.some(({ box: [west, north, east, south] }) => x > west && x < east && z > north && z < south),
  faces(...box) { for (const { faces } of bedrock) faces?.(...box) },
}])

// The same chances every time.
export const numbers = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647
// Somebody standing there who looks along `yaw`, with whatever the walker says about climbing in `news`.
// There can be a `rope` from `ropeOver`.
export function visitor(x, z, yaw = 0, { wet = 0, round, sitting, rope, tell = () => {}, ...look } = {}) {
  const s = { mode: 'walk', x, z, yaw, pitch: 0, season: 1, weather: 'clear', timeOfDay: 'daytime', sunUpper: false, stairStep: 0, ...look }, news = []
  const player = walker(town, s, false, floor, terrain, [], undefined, {
    round, sitting, beneath: (a, b) => floor(a, b) > terrain(a, b) + .05 ? 'stone' : undefined,
    rock: { ...rock, wet: () => wet,
      ropes(x, y, z, add) { for (const k of rope?.knots ?? []) if (k.y > y - 1 && k.y < y + 3.2 && Math.hypot(k.x - x, k.z - z) < 1.8) add(k.x, k.y, k.z) },
      ropeBy: (x, y, z) => rope?.knots.some(k => k.y > y + .9 && k.y < y + 2 && Math.hypot(k.x - x, k.z - z) < .9) ? rope : undefined,
      tell(kind, limb) { news.push(kind); tell(kind, limb) } }, chance: numbers(11),
  })
  return { s, player, news, feet: () => player.surface(s.x, s.z) + s.jump }
}
// The piece of cliff that is nearest to a place.
export const wallNear = (x, z) => crags.columns.reduce((a, b) => Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b)
// A rope of thirty metres that hangs over the edge of a wall, from a tree `back` metres behind it.
export function ropeOver(c, back = 4) {
  const x = c.x - c.nx * back, z = c.z - c.nz * back, floorAt = (a, b, y) => { const h = floor(a, b); return h <= y ? h : -Infinity }
  return ropePath({ x, y: floor(x, z) + .75, z, yaw: Math.atan2(-c.nx, -c.nz), length: 30 }, { floorAt, faces: rock.faces })
}
// Somebody who goes up such a rope from the foot of the wall as far as `until` says, or over the edge.
// What `watch` gives back is told what the walker tells, and is stepped along.
export function climbRope(c, { seconds = 90, watch = () => ({}), until = () => false, ...look } = {}) {
  const rope = ropeOver(c), d = c.reach + 1.4
  let eye
  const who = visitor(c.x + c.nx * d, c.z + c.nz * d, Math.atan2(c.nx, c.nz), { ...look, rope, tell: (kind, limb) => eye?.tell?.(kind, limb) }), { s, player, feet } = who
  eye = watch(who)
  const base = feet(), step = (side, lift, bent) => {
    player.step(1 / 60, side, lift, false, undefined, bent)
    eye.step?.(1 / 60)
  }
  let t = 0
  for (; t < seconds * 60; t++) {
    // From the ground or a block, wherever the rope is in reach.
    if (!s.climb && !player.climbing && t % 40 === 20) player.takeRope(rope)
    step(0, -1)
    if (until(feet() - base, s) || !s.climb && !player.climbing && !s.jump && feet() > c.top - 1.2) break
  }
  for (let i = 0; i < 30 && !s.climb; i++) step(0, 0)
  return { ...who, eye, step, base, rope, seconds: t / 60 }
}
