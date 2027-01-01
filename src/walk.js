import { schoolId, exerciseRails, field, sportLift, stadiumLid, stadiumObstacles } from './stadiumPlan.js'
import { yardGate } from './yardGate.js'
import { clearLine } from './clearLine.js'
import { mast, galleryRails } from './mastPlan.js'
import { schoolFrontObstacles } from './schoolFrontPlan.js'
import { lostSeat, partySize, roundPose, seatTaken, walkerId, walkers } from './partyPlayers.js'
import { onShouldersOf } from './carrying.js'
import { clearArrival } from './partyLanding.js'
import { sprintSpeed } from './resistance.js'
import { armRecovery, climbingEffort, gripFactor } from './remedy.js'
import { shopId as marketId, lid as marketLid, shopBlocked, shopCoords, doorPlanes, inShop } from './marketPlan.js'
import { hatch } from './pioneerGreen.js'
import { pionerskaya, streetObstacles } from './pionerskayaPlan.js'
import { eastBars, eastRails, frames } from './rungPlan.js'
import { crossRung, grabRung, nextRung } from './monkeyBars.js'
import { molodyozhnaya, pullBars, streetObstacles as youthObstacles } from './molodyozhnayaPlan.js'
import { yubileynaya, yubileynayaObstacles } from './yubileynayaPlan.js'
import { basin, potRings } from './fountainPlan.js'
import { novBuildings, yardFences } from './novYards.js'
import { churchBarriers, parishId } from './churchPlan.js'
import { marshCrossing } from './railMarsh.js'
import { waterField } from './swimming.js'
import { crouchDrop, eyeSink, shoulderHeight, under } from './dive.js'
import { clasp } from './gripPlan.js'
import { firm, slick } from './tread.js'
import { sinking } from './sinking.js'
import { kioskId } from './fairPlan.js'
import { easternObstacles } from './novostroyekPlan.js'
import { pondHuts, pondFences } from './forestPondPlan.js'
import { gardens, gardenEdges, panelHeight } from './allotmentPlan.js'
import { squareObstacles, firX, firZ, firSite } from './plazas.js'
import { laneObstacles } from './zelyonaya.js'
import { laneThings } from './zelyonayaPlan.js'
import { lakeThings } from './zaozyornayaPlan.js'
import { isShkolnayaHouse, schoolHouse, shkolnayaObstacles } from './shkolnayaPlan.js'
import { almazObstacles, isAlmazHouse, markHouse } from './almazPlan.js'
import { backyardObstacles } from './backyardPlan.js'
import { gardenStreetObstacles, isGardenStreetHouse } from './gardenStreetsPlan.js'
import { isMiddleHome, middleObstacles } from './tsentralnayaHomesPlan.js'
import { dormitoryId, isLadozhskayaHouse, ladozhskayaObstacles } from './ladozhskayaPlan.js'
import { isRedrawn, longHouses, southObstacles } from './southRoadPlan.js'
import { stationRoadsObstacles } from './stationRoadsPlan.js'
import { lakePlan, lanePlan, plotPlan, roadPlan, gardenFences } from './upperPlots.js'
import { lakeApproach } from './lakeRoad.js'
import { centralObstacles, gymPoint, gymAngle, bars as exerciseBars, iceLevel, onRink } from './centralPlan.js'
import { creekObstacles } from './creekPlan.js'
import { cornerHuts, dormId, dormPorch } from './crossroads.js'
import { elevations } from './frontage.js'
import { litterObstacles } from './litterPlan.js'
import { gardenObstacles } from './pondGardens.js'
import { hospitalId, hospitalObstacles } from './hospitalPlan.js'
import { restHouseId, restHouseObstacles } from './restHousePlan.js'
import { fireStationId, fireStationObstacles } from './fireStationPlan.js'
import { cornerObstacles, cornerShops, hotel, serviceHouse, vergeObstacles } from './tsentralnayaPlan.js'
import { hallId, pineRoadObstacles } from './pineRoadPlan.js'
import { shelterObstacles } from './entrancePlan.js'
import { urns } from './bins.js'
import { railStop, stopSign, returnSign, platformHeight, railSigns, bendPriority, plotScreens, porch as bendPorch } from './railBendPlan.js'
import { vergeRail, spanFeet } from './crossingYard.js'
import { centreRoofs, centreFences, centrePlatforms, centreLift, forestStop, waysideCross } from './centrePlan.js'
import { signalFoot, wirePosts } from './railFootpath.js'
import { forkPosts } from './pondFork.js'
import { culvertInlet } from './shoreline.js'
import {
  aboard, trainBlocked, trainSeat, trainExit, depotObstacles, stationFloor, datum, deck,
  express, railPoint, railLocal, bearing,
} from './stationPlan.js'
import { cornerId, yardObstacles } from './stationYard.js'
import { newPlots, formerToiletsId, stationRails } from './railPlots.js'
import { gardenRoofs, gardenFences as stationFences, poleBases, tipper } from './stationGardens.js'
import { shopObstacles, shopId } from './shopPlan.js'
import { sunBlocked, sunFloor, sunCeiling, sunUpper, inSunShop, sill as sunSill, rise as sunRise, lid as sunLid } from './sunPlan.js'
import { eastObstacles } from './eastLayout.js'
import { westObstacles } from './westLayout.js'
import { beachPlan } from './beach.js'
import { addLandings } from './landings.js'
import { powerBoundary, powerDoorBlocked, powerObstacles, underPowerLintel } from './substationPlan.js'
import { findBed, findSeat } from './seating.js'
import { advancePull, barRows, findBar, hangFeet, lostGrip, startPull } from './pullUpBar.js'
import { restingPlaces } from './flatSeats.js'
import { chairSeat } from './chairPlan.js'
import { throughWindow, useWindow } from './casements.js'
import { flatStep } from './flatPlan.js'
import { openShops, shopAt } from './openShops.js'
import { houseSeats, powerHouse } from './powerHousePlan.js'
import { towerId, towerObstacles } from './waterTowerPlan.js'
import { milkaId, milkaObstacles } from './milkaPlan.js'
import { grocerId, grocerLid, grocerBlocked, grocerCeiling, grocerFloor, inGrocer, onGrocerRoof } from './grocerPlan.js'
import { inTicketOffice, ticketBlocked, ticketCeiling, hallLevel, chairs } from './ticketPlan.js'
import { wingId } from './novostroyekPlan.js'
import { stairBay, inStairs, flatInterior, flatRoom, stairLocal, stairStep, stairBlocked, stairFloor, stairCeiling, stairFromHeight, rise as stairRise } from './stairPlan.js'
import { elbow, kerb } from './drawnTops.js'
import { findGrip, handReach, pullUp } from './roofWalk.js'
import { climber } from './climb.js'
import { dipAt, landing, sore } from './falling.js'
import { holeAt } from './icePlan.js'
import { clamp } from './scenery.js'
import { hikeBlocked } from './hikePlan.js'
import { story } from './gameMode.js'
import { strandFloor } from './strandSites.js'
import { surveyBlocks } from './surveyPlan.js'
import { quarryBlocks } from './quarryPath.js'
import { foldBlocked, foldCeiling, foldInside, foldRoof, foldRoom } from './foldRoomPlan.js'
import { openGround } from './outskirts.js'
import { loversBlocked } from './loversRockPlan.js'

// The box round everything that is open. Near its edges only some ways are, see outskirts.js.
export { bounds } from './outskirts.js'
function inside(points, x, z) {
  let odd = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, az] = points[i],
      [bx, bz] = points[j]
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) odd = !odd
  }
  return odd
}
function wallPoint(points, x, z, margin = body.wall) {
  let closest = null, limit = margin * margin
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, az] = points[i],
      dx = points[j][0] - ax,
      dz = points[j][1] - az
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1)
    const X = ax + dx * t, Z = az + dz * t
    const dist = (X - x) ** 2 + (Z - z) ** 2
    if (dist < limit) {
      closest = { x: X, z: Z }
      limit = dist
    }
  }
  return closest
}
function nearWall(points, x, z, margin) {
  return !!wallPoint(points, x, z, margin)
}

// The last value on the way from `good` to `bad` that still passes.
function halve(good, bad, passes, times) {
  for (let i = 0; i < times; i++) {
    const half = (good + bad) / 2
    if (passes(half)) good = half
    else bad = half
  }
  return good
}

// The room between the middle of a body and a wall. Something small in the air needs next to none,
// and it comes that much closer to a trunk. Once the drawn faces are measured, those tell where the
// walls end that have no height of their own, and until then nothing flies over such a wall.
const body = { wall: 0.42, bark: 0 }, small = { wall: 0.03, bark: 0.2 }, seen = { ...small, faces: true }
const shelfRay = { ...small, measured: true }

// The soles stay on the same surface as the view and collision height lower.
const standingHeight = 1.87
// From where to where a body reaches above its feet, or above its seat.
export const bodySpan = p => p.lying ? [0, 0.4] : p.seatYaw != null ? [-0.43, 1.12] : [0, standingHeight - (p.crouch || 0)]
export function inBody(p, x, y, z) {
  const [low, high] = bodySpan(p)
  return Math.hypot(x - p.x, z - p.z) < 0.28 && y > p.y + low && y < p.y + high
}
export function eyeHeight(state) {
  if (state.seat) return state.seat.eye ?? 0.81
  const drop = Math.max(state.crouch ?? 0, eyeSink * (state.immersion ?? 0))
  // Snow is above the collision floor. Sand and mud give way below it.
  const footing = state.snowDepth ? state.snowLift : -(state.sink ?? 0)
  const height = 1.77 - drop - 0.15 * flatInterior(state) * Math.max(0, 1 - drop / crouchDrop) + state.bob + footing
  // The lake bed is drawn right below the surface. Under water the view stays
  // just above it, behind the murk that covers the screen.
  const dive = under({ crouch: state.crouch, depth: state.immersion })
  return dive ? height + (0.1 + 0.4 * state.bob - height) * dive : height
}

// Boots hardly hold on ice. This is how fast they can change the speed there, in
// metres a second squared: a steady scrape, and more of it the wilder the slide.
const scrape = 2.4, scramble = 0.35
// Heel teeth dig in when the walker stops pushing. The second row catches
// across a turn or a reversal, without adding drive to a forward stride.
// At 12 m/s² even a full run settles within a second, with a little glide.
function iceHold(cleats, x, z, vx, vz) {
  if (cleats !== 1 && cleats !== 2) return scrape
  const across = vx * z - vz * x, along = vx * x + vz * z
  const turning = cleats === 2 && (Math.abs(across) > 1 || along < 0)
  return turning || (!x && !z) ? 12 : scrape
}
// What the weight of the body does on a slope, in the same units.
const weight = 9.8
// How long the soles find little hold after one of them has shot away, and how long the
// body takes to straighten up, in seconds.
const slipping = 0.4, recovery = 0.8
// The pace left in the middle of a thick bush: crouching, walking and running.
const pushing = { crouch: 0.6, walk: 0.9, run: 1.5 }
// The highest step that the runners of a sled still get over.
const sledStep = 0.3
// Rock that rises this much within a hand's breadth of the body is a wall, and from this slope on
// nothing stands on it.
const girth = 0.26, wallRise = 0.62, sheer = 2.4
// How close the middle of a body comes to a pile.
const wide = 0.2

// The world adds what only it knows: the height of the ice on a stream and how
// thick the bushes are, from 0 in the open to 1 in the middle of one. `tread` tells how the
// ground under the walker gives way, see tread.js. `rock` has the faces that can be climbed: where
// there are any, `near(x, z)`, the faces themselves in a box, how wet they are, and `tell(kind)`
// for what happens to the hands and boots on them. Hands only pull up on their edges, and climb
// trees, ropes and ladders, see climb.js.
export function walker(data, s, reduced, floor, terrain = floor, handrails = [], roof, { frozen = () => -Infinity, brush = () => 0, blocked: heavy = () => false, round, rests, beneath, soil = floor, tread, snowDepth, impact, rock, sitting = [], movable, chance = Math.random } = {}) {
  if (story()) {
    const town = roof
    roof = {
      height(x, z, solid, below = Infinity) {
        const plate = strandFloor(x, z, s)
        return Math.max(town?.height(x, z, solid, below) ?? -Infinity, foldRoof(x, z, below), plate <= below ? plate : -Infinity)
      },
      lid: (x, z, above) => town?.lid(x, z, above) ?? Infinity,
    }
  }
  const cell = (v) => Math.floor(v / 64)
  const grid = new Map(), hanging = new Map()
  // Plans can supply a bare wall footprint, a height above the local
  // terrain (e.g. a fence on a hill), or an absolute top on a raised deck.
  function index(entry) {
    const { ring: p = entry, winter, stairWall, shopWall, above, house = stairWall || shopWall || above != null, height, from, to, underside } = entry
    const top = height == null ? entry.top : (x, z) => (terrain?.(x, z) ?? 0) + height
    const xs = p.map((v) => v[0]),
      zs = p.map((v) => v[1])
    const west = Math.min(...xs) - 0.5,
      east = Math.max(...xs) + 0.5
    const north = Math.min(...zs) - 0.5,
      south = Math.max(...zs) + 0.5
    // An overhead fitting has air underneath. Keep it out of the floors
    // and solid walls, checking headroom and projectiles at their own heights.
    const cells = underside == null ? grid : hanging
    const shape = { west, east, north, south, p, winter, top, stairWall, shopWall, above, house, from, to, underside }
    for (let x = cell(west); x <= cell(east); x++)
      for (let z = cell(north); z <= cell(south); z++) {
        const key = x * 256 + z
        if (!cells.has(key)) cells.set(key, [])
        cells.get(key).push(shape)
      }
  }
  const hasStairs = data.buildings.some(([id]) => id === wingId)
  const hasSun = data.buildings.some(([id]) => id === shopId)
  const hasMarket = data.buildings.some(([id]) => id === marketId)
  const hasStation = data.buildings.some(([id]) => id === 138473108)
  const hasGrocer = data.buildings.some(([id]) => id === grocerId)
  const shops = openShops.filter(shop => data.buildings.some(([id]) => id === shop.id))
  const underRoof = (x, z, feet) => shops.some(shop => !shop.over(feet) && shop.inside(x, z))
  const shopCeiling = (x, z, feet) => shops.reduce((low, shop) => Math.min(low, shop.ceiling(x, z, feet)), foldCeiling(x, z, feet))
  for (const [id, p] of data.buildings) {
    if (id === 883918073) {
      for (const post of spanFeet) index(post.ring)
      index({ ring: vergeRail.ring, height: .66 })
    }
    if (id === dormId) {
      const end = elevations(p, data.architecture?.[id]?.entrances ?? []).find(s => s.length < 16 && s.doors.length)
      if (end) index(dormPorch(end).ring)
    }
    if (id === parishId) for (const part of churchBarriers(terrain)) index(part)
    else if (id === wingId) index({ ring: p, stairWall: true })
    // The rooms of these answer for the walls up to their ceiling. Above it they are houses like any other.
    else if (id === shopId) index({ ring: p, above: sunSill + sunLid })
    else if (id === marketId) index({ ring: p, above: marketLid })
    else if (id === grocerId) index({ ring: p, above: grocerLid })
    else if (shops.some(shop => shop.id === id)) index({ ring: shops.find(shop => shop.id === id).outline ?? p, shopWall: true })
    else if (id !== 138473108 && id !== 721857925 && !isShkolnayaHouse(id) && !isAlmazHouse(id) && !isGardenStreetHouse(id) && !isMiddleHome(id) && !isLadozhskayaHouse(id) && !isRedrawn(id) && id !== kioskId && id !== restHouseId && !cornerShops.has(id)) index({ ring: p, house: true })
  }
  if (hasStation) {
    for (const part of shelterObstacles(railStop, [stopSign, returnSign], terrain, platformHeight)) index(part)
    for (const { ring } of [...railSigns, bendPriority]) index(ring)
    for (const { ring } of urns) index({ ring, height: .6 })
    for (const { ring } of plotScreens) index({ ring, height: 1.86 })
    index(bendPorch.ring)
    for (const item of laneObstacles) index(item)
    for (const ring of laneThings) index(ring)
    for (const ring of lakeThings) index(ring)
    for (const lot of [...plotPlan(data.buildings), ...lanePlan(data.buildings), ...roadPlan(data.buildings), ...lakePlan(data.buildings)]) index(lot.returns)
    for (const item of [...pondHuts, ...gardens, ...novBuildings]) index(item.ring)
    for (const { ring, i } of [...gardenEdges, ...pondFences, ...yardFences(data)]) index({ ring, height: panelHeight(i) })
    for (const { ring, wire, height } of gardenFences) index({ ring, height: height ?? (wire ? 1.026 : 1.18) })
    for (const [hut] of cornerHuts) index(hut.ring)
    for (const { ring } of centreRoofs) index(ring)
    for (const { ring } of centreFences) index({ ring, height: 1.05 })
    for (const { stop, pole } of centrePlatforms) {
      for (const part of shelterObstacles(stop, [pole], terrain, centreLift, stop === forestStop ? centreLift : 0)) index(part)
    }
    index(waysideCross.ring)
    for (const p of [
      ...easternObstacles(terrain),
      ...centralObstacles(),
      basin,
      ...potRings,
      ...creekObstacles(),
      ...depotObstacles(),
      ...gardenObstacles(),
      ...(lakeApproach(data)?.obstacles || []),
    ])
      index(p)
    for (const [[x, z], r] of [[hatch, 0.586], [signalFoot, 0.287], ...[...wirePosts, forkPosts[0]].map((p) => [p, 0.14])]) {
      index([
        [x - r, z - r],
        [x + r, z - r],
        [x + r, z + r],
        [x - r, z + r],
      ])
    }
  }
  for (const p of westObstacles(data)) index(p)
  for (const p of eastObstacles(data)) index(p)
  if (hasSun) for (const p of shopObstacles()) index(p)
  if (data.roads?.some(([, , , name]) => name === pionerskaya)) for (const item of streetObstacles()) index(item)
  if (data.buildings.some(([id]) => id === towerId)) for (const item of towerObstacles()) index(item)
  const sportsGround = data.roads?.some(([, , , name]) => name === molodyozhnaya)
  if (sportsGround) for (const item of youthObstacles()) index(item)
  if (data.roads?.some(([, , , name]) => name === yubileynaya)) for (const item of yubileynayaObstacles()) index(item)
  const hasStadium = data.buildings.some(([id]) => id === schoolId)
  if (hasStadium) for (const barrier of [...stadiumObstacles(), ...schoolFrontObstacles(terrain)]) index(barrier)
  const seats = addLandings(data, terrain ?? (() => 0), (ring, top, winter) => index({ ring, top, winter }))
  if (shops.includes(powerHouse)) seats.push(...houseSeats)
  for (const item of litterObstacles(data, terrain)) index(item)
  for (const rail of handrails) index(rail)
  if (data.buildings.some(([id]) => id === formerToiletsId)) {
    for (const { ring } of stationRails) index({ ring, height: .96 })
  }
  if (data.buildings.some(([id]) => id === cornerId)) for (const p of yardObstacles()) index(p)
  if (data.buildings.some(([id]) => id === hospitalId)) for (const item of hospitalObstacles()) index(item)
  if (data.buildings.some(([id]) => id === schoolHouse)) for (const item of shkolnayaObstacles()) index(item)
  if (data.buildings.some(([id]) => id === markHouse)) for (const item of [...almazObstacles(), ...backyardObstacles()]) index(item)
  if (data.buildings.some(([id]) => isGardenStreetHouse(id))) for (const item of gardenStreetObstacles()) index(item)
  if (data.buildings.some(([id]) => isMiddleHome(id))) for (const item of middleObstacles()) index(item)
  if (data.buildings.some(([id]) => id === dormitoryId)) for (const item of ladozhskayaObstacles()) index(item)
  if (data.buildings.some(([id]) => id === restHouseId)) for (const item of restHouseObstacles()) index(item)
  if (data.buildings.some(([id]) => id === fireStationId)) for (const item of fireStationObstacles()) index(item)
  if (data.buildings.some(([id]) => id === milkaId)) for (const item of milkaObstacles()) index(item)
  for (const site of [hotel, serviceHouse])
    if (data.buildings.some(([id]) => id === site.id)) for (const ring of vergeObstacles(site.id)) index(ring)
  if (data.buildings.some(([id]) => cornerShops.has(id))) for (const item of cornerObstacles(!!movable?.loads)) index(item)
  if (data.buildings.some(([id]) => id === hallId)) for (const item of pineRoadObstacles(data, terrain)) index(item)
  if (data.buildings.some(([id]) => id === longHouses[0].id)) for (const item of southObstacles(data)) index(item)
  for (const item of stationRoadsObstacles(data)) index(item)
  if (data.buildings.some(([id]) => id === 223392936)) {
    for (const { ring } of newPlots) index(ring)
    for (const { ring } of gardenRoofs) index(ring)
    for (const { ring, boards } of stationFences) index({ ring, height: boards ? 1.28 : 1.25 })
    for (const { ring } of poleBases) index(ring)
    index(tipper.ring)
  }
  const beach = beachPlan(data.beach, culvertInlet(data), terrain ?? (() => hasStation ? datum : 0))
  function overhead(x, z, feet, radius = body.wall) {
    let low = beach.lid?.(x, z, feet, s.season === 3, radius) ?? Infinity
    if (hasStadium) low = Math.min(low, stadiumLid(x, z, feet, radius))
    const parts = hanging.get(cell(x) * 256 + cell(z))
    if (parts) for (const b of parts) {
      if (feet > b.to || x < b.west || x > b.east || z < b.north || z > b.south) continue
      const r = Math.min(.15, radius)
      if (!inside(b.p, x, z) && !nearWall(b.p, x, z, r)) continue
      low = Math.min(low, typeof b.underside === 'function' ? b.underside(x, z, feet, r) : b.underside)
    }
    return low
  }
  const barBase = terrain ?? (() => 0)
  const bars = data.beach ? barRows(barBase) : []
  if (sportsGround) bars.push(...barRows(barBase, pullBars))
  const monkeyBars = frames.filter(frame => data.buildings.some(([id]) => id === frame.id))
  if (monkeyBars.includes(eastBars))
    bars.push(...barRows(barBase, { at: [eastBars.x, eastBars.z], angle: eastBars.angle, rails: eastRails }))
  // Keep the low parallel bars clear for walking. The higher rails
  // have room for the full hang with bent knees, even on a snowy pad.
  if (hasStation) for (const [u, v, width, h] of exerciseBars) if (h >= 1.7) {
    const [x, z] = gymPoint(u + width / 2, v)
    bars.push({ x, z, width, y: barBase(...gymPoint(u, v)) + h, a: gymAngle })
  }
  if (hasStadium) for (const [u, from, to, h] of exerciseRails) if (h >= 1.7) {
    const [x, z] = field.point(u, (from + to) / 2)
    bars.push({ x, z, width: to - from, y: field.height + sportLift + h, a: field.angle + Math.PI / 2 })
  }
  for (const p of beach.obstacles) index(p)
  if (terrain) for (const rail of galleryRails(terrain(mast.x, mast.z))) index(rail)
  const powerFence = powerBoundary(data)
  if (powerFence) for (const ring of powerObstacles(data, powerFence)) index(ring)
  if (data.buildings.some(([id]) => id === 23155802)) for (const p of squareObstacles()) index(p)
  const waterAt = waterField(data.lakes)

  // The camera and the movement solver must agree about what is underfoot. `laid` is the paving or the
  // step that the feet have come to, at that very place.
  let roofY = -Infinity, grip = null
  const laid = { x: 0, z: 0, y: -Infinity }
  const pavingTolerance = .02
  let awaitingPaving = null
  function iceAt(x, z) {
    if (s.season !== 3) return -Infinity
    return waterAt(x, z)?.level ?? (hasStation && onRink(x, z) ? iceLevel : frozen(x, z))
  }
  function supportSurface(x, z, bare, margin) {
    return Math.max(baseSurface(x, z, bare, margin), waterAt(x, z)?.level ?? iceAt(x, z))
  }
  // Before the drawn faces are available a throw still has a narrower
  // contact patch than a boot. It can fall just beside a bin or a rail.
  const throwSurface = (x, z) => supportSurface(x, z, false, small.wall)
  // Snow follows the terrain and frozen water, excluding raised furniture and roofs.
  const snowGround = (x, z) => Math.max(floor?.(x, z) ?? 0, waterAt(x, z)?.level ?? iceAt(x, z))
  function snowTop(x, z) {
    const base = snowGround(x, z)
    return snowDepth?.(x, z) > 0 ? Math.max(base, snowDepth.surface(x, z)) : base
  }
  function surface(x, z) {
    if (s.seat && x === s.x && z === s.z) return s.seat.y
    const base = supportSurface(x, z)
    return x === s.x && z === s.z ? Math.max(base, roofY, x === laid.x && z === laid.z ? laid.y : -Infinity) : base
  }
  function paving(x, z, y) {
    if (!tops || hasStairs && inStairs(x, z) || inRoom(x, z, y)) return -Infinity
    return tops.under(x, z, y, .2) ?? -Infinity
  }
  // `bare` leaves out logs, stones and slabs. A wheel can climb a kerb
  // but anything higher than its step from the paving is a barrier.
  function baseSurface(x, z, bare, margin, maxRise = Infinity) {
    if (hasStairs) {
      const h = stairFloor(x, z, s.stairStep)
      if (h != null) return h
    }
    if (hasStation && inTicketOffice(x, z)) return hallLevel
    if (hasGrocer) {
      const level = grocerFloor(x, z)
      if (level != null) return level
    }
    for (const shop of shops) {
      const level = shop.floor(x, z)
      if (level != null) return level
    }
    if (hasSun) {
      const level = sunFloor(x, z, s.sunUpper)
      if (level != null) return level
    }
    const ground = floor ? (bare ? soil : floor)(x, z) : hasStation ? stationFloor(x, z, datum) : 0
    if (bare) return ground
    const top = landingHeight(x, z, margin)
    return top > ground + maxRise ? Infinity : Math.max(ground, top)
  }
  // Somebody in the air, on a wall or on top of something also meets what is only drawn there, see
  // drawnTops.js.
  const tops = rock?.tops
  let supposed = false, reaching = false
  const aloft = () => !!tops && (supposed || s.jump > 0 || vy > 0 || !!s.climb || !!grip || Number.isFinite(roofY))
  // The highest roof or top over a point that is not above `below`. Where the plans know a roof, what
  // is drawn a little higher is only its cover.
  function roofs(x, z, below = Infinity, base = supportSurface(x, z), solid = false) {
    const known = roof?.height(x, z, solid, below) ?? -Infinity
    const seen = tops ? tops.height(x, z, below) : -Infinity
    return seen > Math.max(known, base) + kerb ? seen : known
  }
  const covers = tops ? { height: (x, z, solid, below) => roofs(x, z, below, undefined, solid), lid: (x, z, y) => Math.min(roof?.lid(x, z, y) ?? Infinity, tops.lid(x, z, y)) } : roof
  // Whether the body of somebody up there fits between the walls that are drawn, and gets no closer
  // to one that it already touches.
  function elbowRoom(x, z, y) {
    const near = tops.gap(x, z, y)
    return near > elbow || near >= tops.gap(s.x, s.z, y)
  }
  // Things without a height in their plans, such as a stack of slabs or a lorry, stop everybody on the
  // ground. From above, or for hands that have reached the top, only what is drawn counts, and so it
  // does for whoever has come down between the parts of such a thing and wants to get out.
  function overIt(b, x, z, edge, y) {
    if (b.house || !Number.isFinite(y)) return false
    if (!inside(b.p, s.x, s.z)) {
      if (!aloft()) return false
      // The thing itself is often a little smaller than its outline.
      const X = edge?.x ?? x, Z = edge?.z ?? z, dx = edge ? X - x : x - s.x, dz = edge ? Z - z : z - s.z, l = Math.hypot(dx, dz) || 1
      if (![0, .15, .3, .45].some(d => Number.isFinite(tops.height(X + dx / l * d, Z + dz / l * d, y)))) return false
    }
    return elbowRoom(x, z, y)
  }
  // The room around something in the air. Its height picks the storey, so
  // friends on different floors agree on where it lands.
  function room(x, y, z) {
    const at = (name, floor, ceiling, more) => y > floor - 0.3 && y < ceiling + 0.4 ? { name, floor, ceiling, ...more } : undefined
    if (y < foldRoom.roof && foldInside(x, z)) return at('fold', foldRoom.y, foldCeiling(x, z, foldRoom.y))
    if (hasStairs && inStairs(x, z)) {
      const step = stairStep(x, z, (y - stairBay.sill) / stairRise - 7.5)
      return at('stairs', stairFloor(x, z, step), stairCeiling(x, z, step), { step })
    }
    if (hasSun && inSunShop(x, z)) {
      const upper = sunUpper(x, z, y > sunSill + sunRise - 0.13)
      return at('sun', sunFloor(x, z, upper), sunCeiling(x, z, upper, y), { upper })
    }
    if (hasStation && inTicketOffice(x, z)) return at('hall', hallLevel, ticketCeiling(x, z))
    if (hasGrocer && inGrocer(x, z) && !onGrocerRoof(y)) return at('grocer', grocerFloor(x, z), grocerCeiling(x, z))
    const shop = shops.find(shop => shop.inside(x, z))
    if (shop) {
      const floor = shop.floor(x, z), ceiling = shop.ceiling(x, z)
      if (y < ceiling + 0.15) return at(shop.name, floor, ceiling)
    }
    if (hasMarket && inShop(x, z, true)) {
      const floor = baseSurface(x, z)
      return at('market', floor, floor + 4.6)
    }
    if (hasStation && aboard(x, z)) {
      const floor = baseSurface(x, z)
      return at('train', floor, floor + 2.25)
    }
  }
  function landingHeight(x, z, margin = .13) {
    let height = -Infinity
    const shapes = grid.get(cell(x) * 256 + cell(z))
    if (shapes) for (const b of shapes) {
      if (!b.top || x < b.west || x > b.east || z < b.north || z > b.south) continue
      if (b.winter != null && b.winter !== (s.season === 3)) continue
      // A foot can still catch an edge just past the player's centre.
      if (inside(b.p, x, z) || nearWall(b.p, x, z, margin)) height = Math.max(height, b.top(x, z))
    }
    return height
  }

  // Trunks, posts and anthills are round. Whoever is inside one, after a jump from
  // another place, can still walk out of it, and what is above its top goes past.
  function against(x, z, moving, clearance, size) {
    const own = moving && size === body, wide = own ? -0.06 : -size.bark
    let hit = false
    round?.(x, z, (a, b, r, top) => {
      const d = Math.hypot(x - a, z - b)
      if (!(clearance > top) && d < r + wide && !(own && d >= Math.hypot(s.x - a, s.z - b))) hit = true
    })
    return hit
  }
  // Walk round them instead of stopping, even when heading straight for the middle. And round
  // friends, but only where there is room: nobody can block a door or push anybody off a plank.
  function swerve(t, friends, ground) {
    let pass = 0
    const past = (a, b, r, friend) => {
      const dx = s.x - a, dz = s.z - b, d = Math.hypot(dx, dz)
      if (d < 0.01 || Math.hypot(dx + vx * t, dz + vz * t) >= r) return
      const nx = dx / d, nz = dz / d, into = vx * nx + vz * nz
      if (into >= 0) return
      const along = vz * nx - vx * nz, least = pass ? 0 : -0.4 * into
      const slide = Math.abs(along) < least ? least * (along < 0 ? -1 : 1) : along
      const side = slide < 0 ? -0.2 : 0.2, x = s.x - nz * side, z = s.z + nx * side
      if (friend && (obstacle(x, z, true, ground + stepHeight) || surface(x, z) < ground - stepHeight)) return
      vx = -nz * slide
      vz = nx * slide
    }
    for (; pass < 2; pass++) {
      round?.(s.x + vx * t, s.z + vz * t, (a, b, r, top) => { if (!(ground + stepHeight > top)) past(a, b, r) })
      movable?.beside(s.x + vx * t, s.z + vz * t, ground + (s.jump || stepHeight), (a, b) => past(a, b, wide + .02))
      for (const p of friends) if (!p.onShoulders && Math.abs(p.y - ground) < 1) past(p.x, p.z, 0.5, true)
    }
  }

  // The drawn roof can end a little inside the outline of its house. Up there that strip is roof too,
  // so whoever walks on it gets to the edge and off it, and never down between roof and wall.
  function rim(ring, x, z) {
    let top = -Infinity
    for (let r = .4; r < 1.7; r += .4) for (let k = 0; k < 8; k++) {
      const X = x + r * Math.cos(k * Math.PI / 4), Z = z + r * Math.sin(k * Math.PI / 4)
      if (inside(ring, X, Z)) top = Math.max(top, roof.height(X, Z, true))
    }
    return top
  }
  function strip(x, z, y) {
    let top = -Infinity
    for (const b of grid.get(cell(x) * 256 + cell(z)) ?? []) {
      if (b.top || x < b.west || x > b.east || z < b.north || z > b.south || !inside(b.p, x, z) || !nearWall(b.p, x, z, .9)) continue
      const h = rim(b.p, x, z)
      if (h <= y) top = Math.max(top, h)
    }
    return top
  }
  function obstacle(x, z, moving = false, clearance = -Infinity, upper = s.sunUpper, step = s.stairStep, size = body, returning = false) {
    // Somebody who is in something already may walk out of it.
    const own = moving && size === body
    // Nobody jumps over a cow. A body gets over the car, a pile or a ball of snow from above.
    if (own && !reaching && movable?.stops(x, z, clearance, wide)) return 'wall'
    if (heavy(x, z, size.faces || own && !!movable) && !(own && heavy(s.x, s.z, !!movable)) && clearance < baseSurface(x, z) + (size === body ? 2 : 1.4)) return 'wall'
    if (s.event === 'new-year' && (x - firX) ** 2 + (z - firZ) ** 2 < firSite.radius ** 2 &&
        (!own || (s.x - firX) ** 2 + (s.z - firZ) ** 2 >= firSite.radius ** 2)) return 'tree'
    const aboveBay = moving && roof && clearance >= stairBay.sill + 15.3
    if (hasStairs && !aboveBay && stairBlocked(x, z, s, step)) return 'wall'
    // Inner walls end at the ceiling. Whoever walks on the roof above them is not in the room, and
    // small things fly over a train and a shop.
    const under = (ceiling, low) => !(moving && (size === body ? roof && clearance > ceiling : clearance >= low))
    if (hasStation && (under(datum + 4.7, datum + deck + 2.65) && trainBlocked(x, z) || under(datum + 4.7, hallLevel + 4.8) && ticketBlocked(x, z, s))) return 'wall'
    if (hasSun && under(sunSill + sunLid, sunSill + 7.2) && sunBlocked(x, z, s, upper, moving ? clearance : undefined, size === body ? undefined : size.wall, size.measured)) return 'wall'
    if (hasGrocer && !(moving && roof && onGrocerRoof(clearance)) && grocerBlocked(x, z, s, size === body ? -Infinity : clearance, size.measured)) return 'wall'
    const below = shop => !(moving && roof && shop.over(clearance))
    if (shops.some(shop => below(shop) && shop.blocked(x, z, s, clearance, size.measured))) return 'wall'
    if (hasMarket && shopBlocked(x, z, s, size.measured) && under(marketLid, baseSurface(x, z) + 5.5)) return 'wall'
    if (size === body && (surveyBlocks(x, z) || quarryBlocks(x, z))) return 'wall'
    if (foldBlocked(x, z, s, clearance, size.wall)) return 'wall'
    if (powerFence && powerDoorBlocked(x, z, s) && under(baseSurface(x, z) + 3, baseSurface(x, z) + 3)) return 'wall'
    if (!size.faces && marshCrossing(x, z) === 'rail') return 'wall'
    if (!openGround(x, z)) return 'edge'
    if (hasStation && yardGate.blocked(x, z, s, moving ? clearance : -Infinity, terrain, size.wall)) return 'wall'
    if (against(x, z, moving, clearance, size)) return 'tree'
    if (hikeBlocked(x, z) || loversBlocked(x, z)) return 'tree'
    if (!moving) {
      const lid = overhead(x, z, -Infinity)
      if (Number.isFinite(lid) && baseSurface(x, z) + standingHeight > lid) return 'wall'
    } else if (size !== body && clearance >= overhead(x, z, clearance, size.wall)) return 'wall'
    const test = grid.get(cell(x) * 256 + cell(z))
    // The stuck car is like any other, only that it moves.
    const car = own && movable?.car(x, z)
    if (!test && !car) return
    for (const b of car ? [car, ...test ?? []] : test) {
      if (x < b.west || x > b.east || z < b.north || z > b.south) continue
      // Feet use the rise to the top, and measured throws use the mesh.
      // Other projectiles still need the sides up to the actual rim.
      if ((moving || returning) && b.top && size !== small && size !== shelfRay) continue
      // Rails of a landing high up, with free ground below.
      if (b.from != null && !(clearance >= b.from && clearance <= (b.to ?? Infinity))) continue
      if (b.stairWall && !aboveBay) {
        const p = stairLocal(x, z)
        if (inStairs(x, z) || (p && p[1] >= 0 && Math.abs(p[0]) < 1.5)) continue
      }
      if (b.above != null && !(moving && size === body && clearance > b.above)) continue
      if (b.shopWall && shops.some(shop => below(shop) && shop.beside(x, z))) continue
      // If a hut or the net appears around us, allow an exit. Resume
      // normal blocking as soon as we leave its collision margin.
      if (b.winter != null && (b.winter !== (s.season === 3) ||
          (own && (inside(b.p, s.x, s.z) || nearWall(b.p, s.x, s.z))))) continue
      const within = inside(b.p, x, z)
      const edge = within ? null : wallPoint(b.p, x, z, size.wall)
      if (!within && !edge) continue
      if (moving && b.top) {
        if (clearance < b.top(x, z)) return 'wall'
        continue
      }
      // After a fall or a ride the player's centre can be inside the margin.
      // Let them get away from there without catching on the wall.
      if (own && edge && !inside(b.p, s.x, s.z) && nearWall(b.p, s.x, s.z) &&
        (x - s.x) * (x - edge.x) + (z - s.z) * (z - edge.z) >= 0) continue
      let cap = -Infinity
      if (moving && roof && b.from == null) {
        // Check the wall itself, even inside the player's collision margin.
        // An entrance canopy never grants access to the wall behind it.
        const X = edge?.x ?? x, Z = edge?.z ?? z
        cap = roof.height(X, Z, true)
        if (!size.faces && !Number.isFinite(cap) && clearance > baseSurface(X, Z) + 1.5 && (edge || nearWall(b.p, x, z, .9))) cap = rim(b.p, X, Z)
        if (Number.isFinite(cap)) {
          if (cap <= clearance) continue
          // On a balcony the outline of the house is no wall, as long as there is a floor under the feet.
          if (roof.height(x, z, true, clearance) > clearance - 1.9) continue
        }
      }
      if (roof && size.faces && !Number.isFinite(cap)) continue
      if (own && tops && b.from == null && !Number.isFinite(cap) && overIt(b, x, z, edge, clearance)) continue
      return 'wall'
    }
  }
  // A walker can stand on a low kerb or nearer a rail than a new marker.
  // Trust that footing only at the saved point, with the same walkable rise.
  function savedStep({ x, z, y, upper = false }, step) {
    return Number.isFinite(y) && !room(x, y, z) &&
      Math.abs(baseSurface(x, z, false, undefined, stepHeight) - y) < .001 &&
      !obstacle(x, z, false, -Infinity, upper, step, body, true) && !movable?.loadAt?.(x, z)
  }
  // Place a marker at the nearest usable point when a click lands on a roof.
  function start(x, z, max = 25, upper = false, allowWater = false, step = 0, open = () => true) {
    const blocked = (a, b) => obstacle(a, b, false, -Infinity, upper, step) ||
      (movable?.loadAt?.(a, b) ? 'wall' : !allowWater && waterAt(a, b) ? 'water' : open(a, b) ? undefined : 'wall')
    const hit = blocked(x, z)
    if (!hit) return { x, z }
    const around = (r, room) => {
      for (let i = 0; i < 32; i++) {
        const a = (i * Math.PI) / 16,
          X = x + r * Math.sin(a),
          Z = z - r * Math.cos(a)
        if ((!room || flatRoom(X, Z) === room) && !blocked(X, Z)) return { x: X, z: Z, offset: r }
      }
    }
    // A moved chair or an old save can put someone inside the furniture.
    // Look for a small step in this room before searching across walls.
    const room = hasStairs && step === flatStep && flatRoom(x, z)
    // Older links can round up to 6.2 cm past a lane or into a wall.
    // A full metre in the first clear direction can exit a shop.
    for (const r of [.03, .065]) {
      if (r > max) break
      const at = around(r, room)
      if (at) return at
    }
    if (hit === 'edge') return { error: 'Choose a spot inside the outlined area' }
    if (room) for (let i = 1; i <= 30 && i / 10 <= max; i++) {
      const at = around(i / 10, room)
      if (at) return at
    }
    for (let r = 1; r <= max; r += r < 12 ? 1 : 2) {
      const at = around(r)
      if (at) return at
    }
    return {
      error: hit === 'water' ? 'Choose a spot closer to shore' : 'Choose open ground near the building',
    }
  }

  // The invitation can reach three guests before any of them has seen
  // the other two. Reserve the earlier guests' places in the same order
  // on every screen. The host can have any jacket after a handover.
  function beside(p, others = [], slot = 1, lead = 0) {
    const busy = others.filter(o => o !== p)
    // In a small room the strip just in front of the cushion can be
    // the only way up. Meet in the hall if that is all the space left.
    if (hasStairs && p.seatYaw != null && !p.lying && !p.roof && flatRoom(p.x, p.z)) {
      busy.push({ x: p.x - .8 * Math.sin(p.seatYaw), z: p.z - .8 * Math.cos(p.seatYaw) })
    }
    let rank = 0
    for (let i = 0; i < partySize; i++) {
      if (i === lead) continue
      const spread = [0, -1, 1][rank++]
      if (i === slot) return meeting(p, busy, spread)
      if (!others.some(o => o.slot === i)) busy.push(meeting(p, busy, spread))
    }
    return meeting(p, others, 0)
  }

  // Meet facing one another, a few steps apart. Test the intervening
  // space as well so the nearest available spot isn't behind a wall.
  function meeting(p, others, spread) {
    const free = (x, z) => clearArrival(others, x, z)
    if (hasStation && p.seatYaw != null && aboard(p.x, p.z)) {
      // The place directly in line with this row is the sitter's exit.
      const [u] = railLocal(p.x, p.z)
      for (const offset of [1.2, -1.2, 2.4, -2.4, 3.6, -3.6]) {
        const [x, z] = railPoint(u + offset, express.w)
        if (free(x, z) && aboard(x, z) && !obstacle(x, z)) return { x, z, upper: false, roof: false }
      }
    }
    const insideOffice = hasStation && inTicketOffice(p.x, p.z)
    // Beds and couches are solid. Arrive on the floor of the same room.
    const room = hasStairs && p.seatYaw != null && flatRoom(p.x, p.z)
    if (room) {
      for (let r = 0.6; r < 3; r += 0.2)
        for (let i = 0; i < 24; i++) {
          const a = p.seatYaw + (spread * Math.PI) / 5 + ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI) / 12
          const x = p.x - r * Math.sin(a), z = p.z - r * Math.cos(a)
          if (flatRoom(x, z) === room && free(x, z) && !obstacle(x, z, false, -Infinity, false, flatStep))
            return { x, z, upper: false, roof: false, stairStep: flatStep }
        }
    }
    const upper = p.upper && inSunShop(p.x, p.z)
    // A sitter sends the height of the seat. Test the roof at their feet.
    const feet = p.y + bodySpan(p)[0]
    const onTop = p.roof && roof && Math.abs(roof.height(p.x, p.z, false, feet + 0.25) - feet) < 0.25
    const stair = hasStairs && !onTop && inStairs(p.x, p.z)
    const step = stair ? stairFromHeight(p.x, p.z, p.y) : 0
    const height = (x, z) => {
      if (onTop) return roof.height(x, z, false, feet + 1.18)
      if (stair) return stairFloor(x, z, step)
      return sunFloor(x, z, sunUpper(x, z, upper)) ?? supportSurface(x, z)
    }
    const level = height(p.x, p.z)
    const insideMarket = inShop(p.x, p.z, true),
      insideSun = inSunShop(p.x, p.z),
      insideGrocer = inGrocer(p.x, p.z),
      insideRoom = shopAt(p.x, p.z)
    // A bench or a log is solid. Whoever sits there is met from the front, and
    // the way to them starts at their knees.
    const sits = p.seatYaw != null
    // Deep water is no barrier under the ice, but nobody arrives on a small hole.
    const deep = (x, z) => s.season !== 3 && waterAt(x, z)?.depth >= .9
    // The guest's tread, unlike the host's, may be level with the
    // entrance door or the mailboxes. Check where the walk will begin.
    // The bench faces the drop. Leave room for the guest's feet on both
    // sides of the landing, even when all three arrive along the edge.
    const supported = (x, z) => Math.abs(height(x, z) - level) < .25
    const spot = (x, z) => free(x, z) && !(s.season === 3 && holeAt(x, z, .5)) &&
      (!onTop || !sits || (supported(x - .42, z) && supported(x + .42, z) &&
        supported(x, z - .42) && supported(x, z + .42))) &&
      (!stair || !stairBlocked(x, z, s, stairStep(x, z, step)))
    for (const radius of [2.65, 1.75, 1.12, 3.5]) {
      for (let i = 0; i < (sits ? 9 : 24); i++) {
        const angle = (sits ? p.seatYaw : p.yaw) + spread * Math.PI / 5 + ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI) / 12
        let clear = true,
          x,
          z
        const count = Math.ceil(radius / 0.32)
        for (let j = sits ? Math.ceil(0.8 / 0.32) : 1; j <= count; j++) {
          x = p.x - (radius * Math.sin(angle) * j) / count
          z = p.z - (radius * Math.cos(angle) * j) / count
          const y = height(x, z)
          if (
            !Number.isFinite(y) ||
            Math.abs(y - level) > 1.18 ||
            obstacle(x, z, !!onTop, onTop ? y + 0.08 : -Infinity, upper, step) ||
            (hasStairs && !onTop && inStairs(x, z) !== stair) ||
            inShop(x, z, true) !== insideMarket ||
            inSunShop(x, z) !== insideSun ||
            inGrocer(x, z) !== insideGrocer ||
            shopAt(x, z) !== insideRoom ||
            (hasStation && inTicketOffice(x, z) !== insideOffice) ||
            (!onTop && !p.depth && deep(x, z)) ||
            (!onTop && p.swimming && !(waterAt(x, z)?.depth >= 0.9))
          ) {
            clear = false
            break
          }
        }
        if (clear && spot(x, z)) return { x, z, upper, roof: !!onTop, ...(onTop && { y: height(x, z) }), ...(stair && { stairStep: stairStep(x, z, step) }) }
      }
    }
    if (stair) {
      // A stair rail, a door or the furniture can cut off every straight
      // approach. Try the nearby floor before sharing the host's tread.
      const insideFlat = !!flatRoom(p.x, p.z)
      const at = start(p.x, p.z, 4, false, false, step, (x, z) =>
        Math.hypot(x - p.x, z - p.z) > .94 && spot(x, z) && inStairs(x, z) && !!flatRoom(x, z) === insideFlat &&
        Math.abs(stairStep(x, z, step) - step) <= 6)
      if (!at.error) return { x: at.x, z: at.z, stairStep: stairStep(at.x, at.z, step) }
      return { x: p.x, z: p.z, stairStep: step }
    }
    // Tight corners and narrow ledges may have no unobstructed radial path.
    for (let r = 1; r < 12; r++)
      for (let i = 0; i < 16; i++) {
        const a = p.yaw + (i * Math.PI) / 8,
          x = p.x - r * Math.sin(a),
          z = p.z - r * Math.cos(a)
        if (spot(x, z) && !obstacle(x, z, false, -Infinity, upper)) return { x, z, upper }
      }
    return start(p.x, p.z, 110, upper, true, 0, (x, z) => spot(x, z) && Math.hypot(x - p.x, z - p.z) > .94)
  }
  // On the roof at this height, or else on the highest one.
  function standOnRoof(at) {
    const y = roofs(s.x, s.z, Number.isFinite(at) ? at + 0.1 : Infinity)
    if (Number.isFinite(y)) {
      roofY = y
      leaveSnow()
    }
  }

  // Metres and seconds. The free jump peaks at 1.48 m after 0.4 s.
  // Low props use a short assisted hop. Roof edges use the hands at the apex.
  const gravity = 18.5, impulse = 7.4, maxReach = 2.05, stepHeight = 0.37
  let vx = 0, vz = 0, vy = 0, stride = 0, stepOffset = 0, snowOffset = 0
  let grace = 0, queued = 0, reach = -Infinity
  let shortHop = false, pulling = false
  // Keep the rider's height in s.jump so headroom, roof edges, camera and
  // network poses all use the same feet. Only a jump can catch shoulders.
  let liftAge = -1, earlyJump = 0, takeoffYaw = 0, baseVisit
  const isBase = p => walkerId(p) === baseVisit
  // Standing on shoulders in a lake is not touching the water's surface.
  const footing = 0.015
  let mates = [], sunk = 0, plunge = 0, slidFrom = null, shifted
  let sampledX, sampledZ, sampledSeason
  // Start partway through a step so a short tap has a prompt first contact.
  const startPhase = 0.8
  let footPhase = startPhase
  // Whether the boots last pushed off from ice. In the air there is nothing better to push against.
  let icy = false, sliding = false
  // The way along the wall that was touched last. In a corner, the way that was tried in
  // vain, and for how long there is no point in trying it again.
  let wallX = 0, wallZ = 0, stuckX = 0, stuckZ = 0, stuck = 0
  // How far the legs can step up or down right now. After a high step they need a moment.
  let stretch = stepHeight
  // How the ground gives way, where and in what weather that was asked, and which way it falls.
  const soft = s.shoes != null ? sinking(s, reduced) : null
  // Explore also needs to remember whether snow collects underfoot,
  // even though the walker cannot get stuck there.
  const footingSample = soft?.ground ?? {}
  let give = firm, feltX, feltZ, feltSeason, feltWeather, feltShoes, feltCleats, feltSnow, feltRaised, fallX = 0, fallZ = 0
  // The share of the usual pace, how deep standing feet have settled, the extra depth of a
  // landing, and the time since a sole shot away with the side it went to.
  let share = 1, mire = 0, landed = 0, slipAge = -1, slipSide = 1, lastDrop = 0
  // Hands on rock: the way to a wall that a leap goes for, the time since the leap or since the
  // last look for a hold, how long the walker has been pushing against a wall, and how steep the
  // rock is that they walk up.
  // `flung` keeps the way of a leap or a push off the wall until the next landing.
  let brink = false
  let leapt = null, looked = 0, pressed = 0, clutch = 0, incline = 0, flung = false
  // Seconds in which a jump still counts as one against a wall or a fence.
  let bumped = 0
  // Whether the arms have given out and still need a rest. 2 once that has been said.
  let spent = 0
  // One wrap can take the strain of two climbing leaps. Count uses so a
  // newly made or upgraded pair works without restarting the walk.
  const leapCost = .12
  let gripsUsed = 0
  function gripsLeft() {
    const grade = s.wrapGrade
    return grade === 1 || grade === 2 ? Math.max(0, grade - gripsUsed) : 0
  }
  // After a hard landing: how deep the view dips and since when, how long the knees stay bent, and
  // whether the air already rushes past.
  let dip = 0, dipped = 1, buckled = 0, rushing = false
  function sameSnow() {
    if (s.season !== 3 || s.freshSnow === feltSnow || footingSample.collectsSnow === false) return true
    // A cleared patch can still be grass or gravel. Check its actual
    // depth before treating the new dusting as a change of support.
    if (!footingSample.collectsSnow || snowDepth?.(s.x, s.z) !== (give.snowDepth ?? 0)) return false
    feltSnow = s.freshSnow
    return true
  }
  const felt = () => s.x === feltX && s.z === feltZ && s.season === feltSeason && s.weather === feltWeather && s.shoes === feltShoes &&
    s.cleatsGrade === feltCleats && sameSnow()
  const raised = () => Number.isFinite(roofY) || laid.x === s.x && laid.z === s.z && Number.isFinite(laid.y)
  // The slope of the land itself. Benches and steps are no slope.
  const land = (x, z) => Math.max(floor?.(x, z) ?? 0, waterAt(x, z)?.level ?? -Infinity)
  function feel(ground) {
    feltX = s.x
    feltZ = s.z
    feltSeason = s.season
    feltWeather = s.weather
    feltShoes = s.shoes
    feltCleats = s.cleatsGrade
    feltSnow = s.freshSnow
    feltRaised = raised()
    const off = !tread || Number.isFinite(roofY) || s.onShoulders || s.swimming || icy
    if (soft) {
      soft.ground.kind = icy ? 'ice' : Number.isFinite(roofY) ? 'metal' : 'firm'
      soft.ground.sink = 0
    }
    if (off) footingSample.collectsSnow = false
    give = off ? firm : tread(footingSample, ground)
    // Just enough purchase to prevent a slip. Keep the drag of a brook,
    // the cushioning of snow and the better grip of studded boots.
    if (feltCleats === 2 && give.hold < slick) give = { ...give, hold: slick }
    fallX = fallZ = 0
    // Whoever is on a bridge does not feel the bank under it.
    if (off || ground > land(s.x, s.z) + 0.12) return
    const reach = 0.3
    fallX = (land(s.x - reach, s.z) - land(s.x + reach, s.z)) / (2 * reach)
    fallZ = (land(s.x, s.z - reach) - land(s.x, s.z + reach)) / (2 * reach)
  }
  // Loose stones, sand and wet grass only give way under a runner. The firmer the ground, the
  // better it holds a walker. On anything slippery both slide.
  const grips = pace => give.hold < slick || give.hold === Infinity ? give.hold : give.hold * (1 + (give.hold / slick - 1) * clamp((6 - pace) / 2, 0, 1))
  // Water carries part of the weight.
  const depthOf = () => s.jump ? 0 : give.sink * Math.max(0, 1 - 2 * s.immersion)
  const settled = () => !tread || (felt() && slipAge < 0 && !landed && mire === give.mire &&
    Math.abs(s.sink - Math.min(give.snowDepth ?? Infinity, depthOf() + mire + (soft?.depth() ?? 0))) < 0.001)

  function leaveSnow() {
    if (!s.snowDepth) return
    s.snowDepth = s.snowLift = s.sink = 0
    feltX = undefined
    give = firm
  }

  let reel, supported = false, crossingUp = false
  function stop() {
    if (story()) s.sprinting = false
    reel = null
    pulling = sliding = false
    vx = vz = stepOffset = snowOffset = s.swimPace = s.bob = 0
    slipAge = -1
    footPhase = startPhase
    queued = grace = 0
  }
  function reset() {
    supported = !!s.strandPower
    crossingUp = !!s.strandSpan
    soft?.reset()
    stop()
    s.nudge = s.seat = s.seatMotion = s.hang = s.climb = s.press = leapt = null
    s.arms = 1
    s.limp = 0
    brink = false
    pressed = bumped = clutch = incline = dip = buckled = 0
    flung = rushing = false
    spent = 0
    s.crouch = s.jump = vy = stride = 0
    s.snowDepth = s.snowLift = s.sink = mire = landed = 0
    share = 1
    give = firm
    feltX = undefined
    s.onShoulders = false
    s.flip = earlyJump = sunk = plunge = 0
    liftAge = -1
    s.swimming = s.wading = s.onIce = false
    s.waterLevel = null
    s.immersion = 0
    sampledX = sampledZ = sampledSeason = undefined
    s.sunUpper = false
    s.stairStep = 0
    roofY = -Infinity
    // A seat or a return to the walk can reuse the same coordinates
    // after the support under the last pair of footprints has moved.
    Object.assign(laid, { x: undefined, z: undefined, y: -Infinity })
    awaitingPaving = null
    stretch = stepHeight
    lastDrop = 0
    grip = null
    shortHop = false
    reach = -Infinity
  }
  // The lake plane supports movement. Lower the view relative to that plane
  // so a jump still has a solid landing.
  function updateWater(ground, dt = Infinity) {
    sampledX = s.x
    sampledZ = s.z
    sampledSeason = s.season
    const lake = waterAt(s.x, s.z)
    const contact = lake && !s.jump && ground <= lake.level + 0.04
    s.waterLevel = contact || (lake && s.onShoulders) ? lake.level : null
    s.onIce = !!contact && s.season === 3
    // Shoulders below the surface leave whoever stands on them shin-deep.
    const depth = s.onShoulders ? sunk : contact && !s.onIce ? lake.depth : 0
    s.swimming = !s.onShoulders && depth >= 0.9
    s.wading = !s.onShoulders && depth > 0 && !s.swimming
    if (s.swimming) queued = 0
    s.swimPace = depth * Math.min(1, Math.hypot(vx, vz) / 3)
    // Ease a landing from above, even if the jump cleared all the shallows.
    s.immersion = depth + (s.immersion - depth) * (reduced ? 0 : Math.exp(-12 * dt))
    if (Math.abs(s.immersion - depth) < 0.001) s.immersion = depth
  }
  const onIce = ground => !Number.isFinite(roofY) && ground <= iceAt(s.x, s.z) + 0.04
  function refreshWater() {
    if (sampledX === s.x && sampledZ === s.z && sampledSeason === s.season) return false
    updateWater(surface(s.x, s.z))
    return true
  }
  // A pose normally arrives every 80 ms. Allow the jump to arrive first
  // or follow the lift, with the strongest push right as the legs extend.
  const anticipation = 0.2
  function boost(delay) {
    const strength = 1 - ((delay - 0.04) / (delay < 0.04 ? 0.24 : 0.34)) ** 2
    earlyJump = 0
    if (strength < 0.001) return
    vy += 4.2 * strength
    const kick = 2.6 + 4.2 * strength
    vx = Math.sin(takeoffYaw) * kick
    vz = Math.cos(takeoffYaw) * kick
    s.flip = 0.001
  }
  function launch(feet) {
    if (soft && (s.stuck || s.hurtRest)) {
      queued = 0
      return
    }
    vy = impulse * give.spring
    if (!s.jump && s.snowDepth) {
      // Take off from the compressed surface without moving the solid floor.
      s.jump = s.snowLift
      feet += s.snowLift
      s.snowDepth = s.snowLift = s.sink = 0
    }
    shortHop = false
    reach = feet + maxReach
    grace = queued = earlyJump = 0
    if (s.onShoulders) {
      s.onShoulders = false
      takeoffYaw = s.yaw
      if (liftAge < 0) earlyJump = anticipation
      else boost(liftAge)
    }
  }
  const afloat = friend => friend.depth >= 0.03
  const carrying = (base, slot) => mates.some(p => (slot == null || p.slot < slot) && onShouldersOf(p, base))
  function rideShoulders(friend) {
    baseVisit = walkerId(friend)
    s.carrier = friend.slot
    s.onShoulders = true
  }
  function nearBase(friend, ground, radius) {
    // Once up there, a hop over an edge shakes nobody off. A real jump does.
    return friend && (!friend.jumping || s.onShoulders) && !friend.onShoulders && !friend.climbing && friend.seatYaw == null &&
      Math.abs(friend.y - ground) <= (s.onShoulders ? 0.8 : stepHeight) &&
      Math.hypot(s.x - friend.x, s.z - friend.z) <= radius
  }
  function freeShoulders(ground, swimming = false) {
    let nearest, radius = swimming ? 1.6 : .56
    for (const p of mates) {
      if (!(p.crouch >= .55) || swimming && !afloat(p) || !nearBase(p, ground, radius) || carrying(p)) continue
      nearest = p
      radius = Math.hypot(s.x - p.x, s.z - p.z)
    }
    return nearest
  }
  function shoulders(friend, feet, ground, t) {
    const riding = s.onShoulders, lake = friend && afloat(friend)
    if (!nearBase(friend, ground, lake ? (riding ? 1 : 0.8) : riding ? 0.68 : 0.56)) {
      s.onShoulders = false
      return
    }
    const low = friend.crouch >= 0.55
    const height = shoulderHeight(friend)
    const top = lake ? ground + Math.max(footing, height) : friend.y + height
    if (!riding) {
      if (!low || feet < top || ground + s.jump > top) return
      // Absorb the approach speed so releasing forward won't slide us off.
      vx = vz = 0
      rideShoulders(friend)
    }
    liftAge = low ? -1 : Math.max(0, liftAge + t)
    s.jump = feet + clamp(top - feet, -6 * t, 6 * t) - ground
    sunk = lake ? Math.max(0, -height) / eyeSink : 0
  }
  // Whoever stands on somebody's shoulders goes where they are carried, as long as nobody runs.
  function carriedBy(friend, t) {
    if (!friend) return
    const dx = friend.x - s.x, dz = friend.z - s.z, k = 1 / Math.max(t, Math.hypot(dx, dz) / 4.2)
    vx = dx * k
    vz = dz * k
  }
  // A swimmer has nothing to jump from, so in the water a jump beside a friend
  // who has ducked under climbs onto their shoulders.
  function lift() {
    if (s.jump || vy || !(s.swimming || s.wading)) return
    return freeShoulders(surface(s.x, s.z), true)
  }
  function climbOn(friend) {
    glide(0.35, () => {
      stop()
      vy = 0
      rideShoulders(friend)
      liftAge = -1
      sunk = Math.max(0, -shoulderHeight(friend)) / eyeSink
      s.jump = footing
      s.x = friend.x
      s.z = friend.z
    })
  }
  // Whatever is `sitting` there already keeps its seat. Whoever comes sits down beside it.
  function seatAction(party) {
    if (grip || s.hang || s.climb || vy || s.onShoulders) return
    const other = [...walkers(party), ...sitting]
    if (Number.isFinite(roofY)) return findSeat(seats.filter(row => row.roof), s, (x, z) => roof.height(x, z, false, roofY + .5), (x, z) => !Number.isFinite(roof.height(x, z, false, roofY + .5)), other)
    if (hasStation && aboard(s.x, s.z)) return trainSeat(s, other)
    let rows = seats, nearby = rests?.(s.x, s.z)
    if (hasStation && inTicketOffice(s.x, s.z)) {
      // At the corner the adjacent row can be closer than the chair in front.
      const sx = Math.sin(s.yaw), cz = Math.cos(s.yaw)
      rows = chairs.filter(c => {
        const dx = s.x - c.x, dz = s.z - c.z
        return dx * sx + dz * cz > 0.55 * Math.hypot(dx, dz) &&
          !seatTaken(other, c.x, c.z)
      })
      nearby = []
    }
    const blocked = (x, z) => obstacle(x, z) || (waterAt(x, z) && !s.onIce)
    const flat = hasStairs && restingPlaces(s)
    if (flat) return chairSeat(s, surface(s.x, s.z) + eyeHeight(s), other) ??
      findBed(flat.beds, s, blocked, other) ?? findSeat(flat.couches, s, surface, blocked, other)
    return findSeat(rows, s, surface, blocked, other, nearby)
  }
  // Move the walker at once and let the camera catch up.
  function glide(time, change) {
    const { x, z, yaw, pitch } = s
    const eye = surface(x, z) + s.jump + eyeHeight(s)
    change()
    leaveSnow()
    refreshWater()
    if (reduced) return
    const turn = yaw - s.yaw
    s.seatMotion = {
      remaining: 1, time, dx: x - s.x, dz: z - s.z,
      dy: eye - surface(s.x, s.z) - s.jump - eyeHeight(s),
      turn: Math.atan2(Math.sin(turn), Math.cos(turn)), tilt: pitch - s.pitch,
    }
  }
  // Take the last step to something and face it.
  function stepTo({ x, z, yaw = s.yaw }) {
    glide(.3, () => {
      stop()
      s.x = x
      s.z = z
      s.yaw = yaw
    })
  }
  // Up a ladder, to the edge of a roof and over it.
  function scale({ x, z, dx, dz, yaw }) {
    const top = roof?.height(x + dx, z + dz) ?? -Infinity
    if (grip || !Number.isFinite(top)) return
    stepTo({ x, z, yaw })
    const feet = surface(x, z)
    vy = 0
    reach = roofY = -Infinity
    grip = { x, z, feet, dx, dz, top, clearance: top + .1, time: 0, duration: 2.6 }
  }
  function openWindow(people = []) {
    if (!hasStairs) return false
    const positions = floorPositions(people, surface(s.x, s.z))
    const free = (x, z) => {
      if (gap(positions, x, z) < .6 || obstacle(x, z)) return false
      // Let someone already shoulder to shoulder step away. Check each
      // friend separately at the closest point along the step.
      const dx = x - s.x, dz = z - s.z, length = Math.hypot(dx, dz)
      for (const p of positions) {
        const u = p.x - s.x, v = p.z - s.z
        const t = (u * dx + v * dz) / (length * length)
        if (t > 0 && t < 1 && Math.hypot(u - t * dx, v - t * dz) < .48) return false
      }
      const steps = Math.ceil(length / .02)
      for (let i = 1; i < steps; i++) {
        if (stairBlocked(s.x + dx * i / steps, s.z + dz * i / steps, s)) return false
      }
      return true
    }
    return useWindow(s, free, spot => glide(0.42, () => {
      stop()
      s.x = spot.x
      s.z = spot.z
    }))
  }
  function floorPositions(people, base) {
    return people.flatMap(p => p.told ? [p, p.told] : [p])
      .filter(p => p.y == null || Math.abs(p.y - base) <= 1.2)
  }
  function gap(positions, x, z) {
    let space = Infinity
    for (const p of positions) {
      const distance = Math.hypot(p.x - x, p.z - z)
      if (distance < space) space = distance
    }
    return space
  }
  // Someone can walk into the exit long after the seat was chosen.
  // Look for one clear step from there, without crossing furniture,
  // changing floors or sending the walker off an edge.
  function clearSeatExit(people, seat) {
    const onTop = Number.isFinite(roofY)
    const base = onTop ? roofY : surface(s.x, s.z)
    const positions = floorPositions(people, base)
    const room = roomAt(s.x, s.z), yaw = seat.exit.yaw ?? s.yaw
    // The strip between the roof bench and the edge is narrow. Step along
    // the plank whichever way the sitter has turned their head.
    const directions = onTop ? 2 : 24, steps = onTop ? 9 : 6
    const find = (x0, z0) => {
      if (gap(positions, x0, z0) >= .6) return { x: x0, z: z0 }
      let best = .6, spot
      for (let i = 0; i < directions && best < 1; i++) {
        const angle = onTop ? seat.yaw + (i ? -1 : 1) * Math.PI / 2 :
          yaw + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI / 12
        for (let j = 1; j <= steps; j++) {
          const x = x0 - Math.sin(angle) * j * .26, z = z0 - Math.cos(angle) * j * .26
          if (onTop) {
            if (Math.abs(roof.height(x, z, false, base + .25) - base) > .25 || obstacle(x, z, true, base + .08)) break
          } else if (obstacle(x, z) || Math.abs(surface(x, z) - base) > .4 || roomAt(x, z) !== room ||
              (s.season === 3 ? holeAt(x, z, .5) : waterAt(x, z))) break
          const space = gap(positions, x, z)
          if (space > best) {
            best = space
            spot = { x, z }
            if (best >= 1) break
          }
        }
      }
      return spot ?? { x: x0, z: z0 }
    }
    if (!onTop) return Object.assign(s, find(s.x, s.z))
    // Neighbours can stand together. Work from one end of the bench,
    // using the same rounded seat positions that the others received.
    const mine = { x: roundPose(seat.x), z: roundPose(seat.z) }
    positions.push(mine)
    const along = p => (p.x - mine.x) * Math.cos(seat.yaw) - (p.z - mine.z) * Math.sin(seat.yaw)
    const ahead = people.map(p => p.told ?? p)
      .filter(p => p.roof && p.seatYaw != null && Math.hypot(p.x - mine.x, p.z - mine.z) < 2 && along(p) < -.1)
      .sort((a, b) => along(a) - along(b))
    const dx = s.x - seat.x, dz = s.z - seat.z
    for (const p of ahead) positions.push(find(p.x + dx, p.z + dz))
    Object.assign(s, find(mine.x + dx, mine.z + dz))
  }
  function toggleSeat(other, seat) {
    // Only a seat chosen here can be contested. Rides, falls and the
    // places assigned to sleepers have their own rules.
    if (seat === undefined && !s.seat) {
      seat = seatAction(other)
      if (!seat) return false
      seat.chosen = true
    }
    // Whoever has just fallen needs a moment.
    if (!seat && s.seat.wait > 0) return true
    const previous = s.seat
    const guests = !seat && previous.chosen ? walkers(other) : []
    const destination = seat || (hasStation && guests.length ? trainExit(previous, guests) : previous.exit)
    // A bench is good for a sore knee.
    const { stairStep } = s, level = seat?.play || previous?.play ? -Infinity : roofY, limp = seat ? 0 : s.limp
    glide((seat || previous).lying ? 0.85 : 0.42, () => {
      reset()
      s.limp = limp
      // The flat stays on its own storey while the walker rests in it.
      s.stairStep = stairStep
      s.x = destination.x
      s.z = destination.z
      roofY = level
      if (seat) {
        s.seat = seat
        s.yaw = seat.lookYaw ?? seat.yaw
        s.pitch = seat.pitch
      } else {
        // A friend may have moved a chair into the place we stood before sitting.
        if (hasStairs && stairStep === flatStep && stairBlocked(s.x, s.z, s)) giveWay(undefined, walkers(other))
        if (guests.length) clearSeatExit(guests, previous)
        if (destination.yaw != null) s.yaw = destination.yaw
        if (destination.pitch != null) s.pitch = destination.pitch
      }
    })
    if (seat?.snow && s.seatMotion) s.seatMotion.fall = true
    return true
  }
  // Flat on the back after a long fall, with a view of the sky.
  // A hand may be sore after this, see remedy.js.
  function scraped() {
    s.slips = (s.slips ?? 0) + 1
  }
  function sprawl(limp) {
    const { x, z, yaw } = s
    toggleSeat(undefined, { x, z, y: surface(x, z), yaw, eye: .34, pitch: -.95, lying: true, fallen: true, wait: 1.1, exit: { x, z, yaw, pitch: 0 } })
    s.limp = limp
    if (s.seatMotion) s.seatMotion.time = .32
  }
  function barAction(other) {
    if (grip || s.climb || vy || s.onShoulders || Number.isFinite(roofY)) return
    if (monkeyBars.length && s.mode === 'walk' && !s.target && !s.seat && !s.hang && !s.jump && !s.swimming && !s.wading && !s.onIce) {
      const rung = grabRung(s, surface, barBase, other, monkeyBars)
      if (rung) return rung
    }
    if (bars.length) return findBar(bars, s, surface, other)
  }
  function hangOn(hang) {
    s.jump = Math.max(0, hangFeet(hang) - surface(s.x, s.z))
    s.crouch = hang.crouch
  }
  // Take hold of the bar, or pull up when already hanging from it.
  function useBar(other) {
    if (s.hang) {
      if (s.hang.rung) {
        if (s.hang.rung.end) letGo()
        else return nextRung(s.hang, other)
      } else startPull(s.hang)
      return true
    }
    const hang = barAction(other)
    if (!hang) return false
    hang.from = { x: s.x, z: s.z }
    glide(0.4, () => {
      reset()
      s.x = hang.x
      s.z = hang.z
      s.yaw = hang.yaw
      s.pitch = hang.rung ? -.72 : 0
      s.hang = hang
      hangOn(hang)
    })
    return true
  }
  // Gravity takes over from wherever the feet are.
  function letGo() {
    s.hang = null
    vx = vz = vy = 0
    reach = -Infinity
  }
  // The highest place to stand over a point, not counting what is above y.
  function standAt(x, z, y) {
    const base = supportSurface(x, z)
    return Math.max(base <= y ? base : -Infinity, roofs(x, z, y, base))
  }
  // A pull-up onto rock puts the boots straight back on the ground.
  const onRock = (x, z, top) => supportSurface(x, z) > top - .06
  const hands = rock && climber({ ladders: rock.ladders, faces: rock.faces, ropes: rock.ropes, floorAt: standAt, wet: rock.wet, cold: () => s.season === 3 ? 1 : 0, chance, reduced })
  const tell = (kind, limb) => rock?.tell?.(kind, limb)
  // Up over an edge, to a place where both feet fit.
  function mount(x, z, feet, over) {
    if (obstacle(over.x, over.z, true, over.top + .1) || waterAt(over.x, over.z)) return false
    stop()
    vy = 0
    s.climb = leapt = null
    reach = roofY = -Infinity
    const dx = over.x - x, dz = over.z - z, long = Math.hypot(dx, dz), lip = { far: long, y: over.top }
    // The hands press where the top begins.
    for (let far = .1; far < long; far += .06) {
      const y = standAt(x + dx / long * far, z + dz / long * far, over.top + .3)
      if (y < over.top - .3) continue
      lip.far = far
      lip.y = y
      break
    }
    grip = { x, z, feet, dx, dz, top: over.top, clearance: over.top + .08, time: 0,
      duration: .38 + .3 * Math.max(0, over.top - feet), rock: true, ladder: over.ladder, lip }
    handsOver()
    tell('over', over)
    return true
  }
  // Rooms with a ceiling and walls of their own. In there hands take hold of nothing. On the roof
  // over them it is like anywhere outside.
  const inRoom = (x, z, feet) => feet < foldRoom.roof && foldInside(x, z) || hasSun && feet < sunSill + sunLid && inSunShop(x, z) || hasGrocer && !onGrocerRoof(feet) && inGrocer(x, z) || underRoof(x, z, feet) || hasStation && feet < hallLevel + 3.4 && inTicketOffice(x, z)
  // In a crack that is narrower than the shoulders no step leads anywhere: up, to the nearest place
  // where a body fits.
  const boxed = (x, z, y) => [[girth, 2], [.4, 1]].some(([r, turn]) => [0, 1, 2, 3, 4, 5, 6, 7].every(k => k % turn || supportSurface(x + r * Math.cos(k * Math.PI / 4), z + r * Math.sin(k * Math.PI / 4)) > y + wallRise))
  function wayOut(y) {
    if (!rock.near(s.x, s.z) || !boxed(s.x, s.z, y)) return
    let best, least = 6
    for (let r = .3; r < Math.min(4, least); r += .15) for (let i = 0; i < 16; i++) {
      const x = s.x + r * Math.cos(i * Math.PI / 8), z = s.z + r * Math.sin(i * Math.PI / 8), top = supportSurface(x, z), way = r + Math.abs(top - y) / 2
      if (way >= least || [[.16, 0], [-.16, 0], [0, .16], [0, -.16]].some(([a, b]) => Math.abs(supportSurface(x + a, z + b) - top) >= .24) || boxed(x, z, top) || obstacle(x, z, true, top + .1)) continue
      least = way
      best = { x, z, top }
    }
    return best
  }
  // Under an eave the head ends the jump. The hands find its edge further out, and the body swings
  // round it.
  function roundEave(feet) {
    const dx = -Math.sin(s.yaw), dz = -Math.cos(s.yaw)
    for (const back of [.3, .5, .7, .9]) {
      const x = s.x - dx * back, z = s.z - dz * back, y = supportSurface(x, z) + 1.4
      if (obstacle(x, z, true, feet)) return false
      if (tops.lid(x, z, feet + 1.2) < y + standingHeight) continue
      const over = hands.pullUp(x, y, z, dx, dz)?.over
      if (!over) continue
      glide(.3, () => {
        s.x = x
        s.z = z
      })
      return mount(x, z, feet, over)
    }
    return false
  }
  // Over something too thin to stand on, and down on its far side with a drop from the hands. Where
  // that is too far, they need something to climb down by.
  function cross({ x, z, lip, far, nx, nz }, c = s.climb) {
    // The outline of a fence can be a little wider than what is drawn.
    let more = 0
    while (obstacle(x - nx * more, z - nz * more, true, lip - .9)) if ((more += .08) > .4) return false
    x -= nx * more
    z -= nz * more
    if (waterAt(x, z)) return false
    const floor = standAt(x, z, lip + .3)
    let top = Math.max(floor, lip - 1.05), then
    if (top - floor > 2.3) {
      then = hands.begin(x, lip - 1.4, z, nx, nz, { from: .5, to: 1.3 })
      if (typeof then === 'object') {
        top = then.y
        x = then.x
        z = then.z
      } else {
        // At arm's length the boots are nearer to the ground.
        then = undefined
        top = lip - 1.9
        if (top - floor > 2.6) return false
      }
    }
    stop()
    vy = 0
    s.climb = leapt = null
    reach = roofY = -Infinity
    grip = { x: c.x, z: c.z, feet: c.y, dx: x - c.x, dz: z - c.z, top, clearance: lip + .06, time: 0, duration: .95 + .25 * Math.max(0, lip - c.y),
      rock: true, across: true, floor: floor > supportSurface(x, z) + .02 ? floor : -Infinity, then, lip: { far, y: lip } }
    handsOver()
    tell('over')
    return true
  }
  // A free place beside a friend at the top for somebody who comes up from below. Neither of them
  // is in a building, and nothing is over the head of the one below.
  function roomBeside(low, high) {
    const inside = ({ x, z, y }) => hasStairs && inStairs(x, z) || inRoom(x, z, y)
    if (inside(low) || inside(high) || standAt(low.x, low.z, high.y + .4) > low.y + .7) return
    // Both the hand and the pull towards a free spot beside it need a
    // clear route at the lip. The body rises before it moves across.
    function blocked(x, z, top) {
      const dx = x - low.x, dz = z - low.z, head = top + standingHeight
      const steps = 4 * Math.max(1, Math.ceil(Math.hypot(dx, dz) / .2))
      for (let i = 0; i <= steps; i++) {
        const a = low.x + dx * i / steps, b = low.z + dz * i / steps
        // Roof outlines can be thinner than a boot. Check them every 5 cm,
        // and fittings, drawn tops and walls at the usual body spacing.
        const above = top + (i === steps ? .05 : .4)
        if (roof?.lid(a, b, above) < head) return true
        if (i % 4) continue
        if (overhead(a, b, top) < head || tops?.lid(a, b, above) < head) return true
        if (i && i < steps && (supportSurface(a, b) > top + .4 || obstacle(a, b, true, top + .1))) return true
      }
      return false
    }
    if (blocked(high.x, high.z, high.y)) return
    const dx = high.x - low.x, dz = high.z - low.z, far = Math.hypot(dx, dz) || 1, ux = dx / far, uz = dz / far
    for (const [on, aside] of [[.1, .66], [.1, -.66], [.5, .5], [.5, -.5], [.72, 0], [-.1, .8], [-.1, -.8]]) {
      const x = high.x + ux * on - uz * aside, z = high.z + uz * on + ux * aside, top = standAt(x, z, high.y + .5)
      if (top < high.y - .6 || top - low.y < .3 || obstacle(x, z, true, top + .1) || waterAt(x, z)) continue
      if (hands && onRock(x, z, top) && fallLine(x, z)) continue
      if (blocked(x, z, top)) continue
      return { x, z, top }
    }
  }
  function takeHand(p) {
    const feet = s.climb ? s.climb.y : surface(s.x, s.z) + s.jump, place = roomBeside({ x: s.x, y: feet, z: s.z }, p)
    if (!place || !mount(s.x, s.z, feet, place)) return false
    s.press.friend = { x: p.x, y: p.y, z: p.z }
    s.press.held = clasp({ x: s.x, y: feet, z: s.z }, p)
    s.arms = Math.min(1, s.arms + .3)
    return true
  }
  // Where the hands are while the body goes over an edge. Uneven rock is higher under one of them,
  // and only a level top takes the whole palm.
  function handsOver() {
    const { x, z, dx, dz, lip: { far, y } } = grip, long = Math.hypot(dx, dz) || 1, nx = -dx / long, nz = -dz / long, X = x - nx * far, Z = z - nz * far
    const at = (side, deep) => standAt(X + nz * .25 * side - nx * deep, Z - nx * .25 * side - nz * deep, y + .3) - y, rise = [at(-1, .08), at(1, .08)]
    const level = rise.every((h, i) => Math.abs(h) < .12 && Math.abs(h - at(i * 2 - 1, .16)) < .012)
    s.press = { x: X, y, z: Z, nx, nz, rise: rise.map(h => h > -.3 ? h : 0), level, low: grip.feet, t: 0 }
  }
  // Take hold of the ladder, the tree or the rope in this direction, or pull up on the edge of a wall.
  function grab(dx, dz, cost = 0, below = false) {
    const feet = surface(s.x, s.z) + s.jump, c = hands.begin(s.x, feet, s.z, dx, dz)
    if (typeof c === 'string') {
      const edge = s.jump && vy > -4.5 && (pressed || bumped || clutch || leapt) && hands.pullUp(s.x, feet, s.z, dx, dz)
      if (edge?.over && mount(s.x, s.z, feet, edge.over)) return true
      if (edge?.across && cross(edge.across, { x: s.x, y: feet, z: s.z })) return true
      // A rope that hangs right here will do, whichever way the climber looks.
      const path = !spent && rock.ropeBy?.(s.x, feet, s.z)
      if (path && takeRope(path)) return true
      if (c === 'smooth') s.smooth = 1.5
      if (pressed && rock.barred?.(s.x + dx * .7, s.z + dz * .7) === 'live') tell('live')
      return false
    }
    // Arms that have just given out need a moment on the ground.
    if (spent) {
      if (spent === 1) tell('spent')
      spent = 2
      return false
    }
    stop()
    // The hands are there at once, and the eyes a moment later.
    glide(.18, () => {
      vy = s.sink = mire = landed = 0
      reach = roofY = -Infinity
      s.climb = c
      s.x = c.x
      s.z = c.z
      s.jump = lifted(c.x, c.y, c.z)
    })
    s.flip = earlyJump = clutch = pressed = 0
    s.onShoulders = flung = false
    leapt = null
    c.wait = below
    s.arms = Math.max(0, s.arms - cost * climbingEffort(s))
    tell('grab')
    return true
  }
  // How far the feet are above the ground. Below a jutting block they are under it, because the ground
  // there is the top of that block.
  function lifted(x, y, z) {
    const up = y - surface(x, z)
    return up < 0 && waterAt(x, z) ? 0 : up
  }
  // Away from the wall, and down.
  function release(push = .9) {
    const { nx, nz, vv, y } = s.climb
    s.climb = leapt = null
    if (s.jump < 0) {
      // First out from under the block, or the fall would end on top of it: the shortest way, and
      // rather straight away from the wall than along it.
      const { x, z } = s
      search: for (let r = .1; r < 2.5; r += .1) for (const turn of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8]) {
        const cos = Math.cos(turn * Math.PI / 8), sin = Math.sin(turn * Math.PI / 8), a = x + r * (nx * cos - nz * sin), b = z + r * (nz * cos + nx * sin)
        if (supportSurface(a, b) > y + .05 || obstacle(a, b, true, y + .1)) continue
        s.x = a
        s.z = b
        break search
      }
      s.jump = Math.max(0, y - supportSurface(s.x, s.z))
    }
    flung = true
    vx = nx * push
    vz = nz * push
    vy = Math.min(0, vv)
    reach = -Infinity
  }
  // From hold to hold, or off the wall towards wherever the walker looks.
  function leap() {
    const c = s.climb, facing = Math.cos(s.yaw - Math.atan2(c.nx, c.nz))
    if (facing < -.2) {
      release(0)
      vx = -Math.sin(s.yaw) * 4.4
      vz = -Math.cos(s.yaw) * 4.4
      vy = 4.6
      return tell('off')
    }
    if (!(c.lift > .3) && !(Math.abs(c.side) > .3)) return release()
    const cost = leapCost * climbingEffort(s)
    if (s.arms < cost) return tell('weak')
    const l = Math.hypot(c.side, Math.max(0, c.lift)), side = c.side / l, lift = Math.max(0, c.lift) / l
    release(0)
    vx = c.nz * side * 3.1 + c.nx * .35
    vz = -c.nx * side * 3.1 + c.nz * .35
    vy = 3.4 + 2.6 * lift
    s.arms -= cost
    leapt = { dx: -c.nx, dz: -c.nz, age: 0 }
    tell('leap')
  }
  // Along the wall, up and down.
  function clamber(dt, right, back, run, crouch) {
    const c = s.climb, { x, y, z, lean, turn, rest } = c
    const used = gripsUsed
    slidFrom = null
    // Whoever came here with bent knees still holds the key for a moment.
    if (!crouch) c.bent = false
    else if (!c.bent) {
      release()
      return true
    }
    // The push that led over the edge would lead straight back up. Only the next one counts.
    if (back >= -.5 * Math.hypot(right, back)) c.fresh = false
    else if (c.fresh) right = back = 0
    // Left and right as the climber sees them, also when looking back over a shoulder.
    const along = Math.cos(s.yaw - Math.atan2(c.nx, c.nz))
    if (Math.abs(along) > .2) c.mirror = along < 0 ? -1 : 1
    c.side = right * (c.mirror ?? 1)
    c.lift = -back
    // Whoever has just swung over the top still holds the key that would lead straight back again.
    if (c.across) {
      if (back < 0) c.lift = 0
      else c.across = false
    }
    // Tired out on a rope, the climber hangs in a loop of it until the arms can go on.
    if (c.rest && s.arms > .45) {
      c.rest = false
      spent = 0
    }
    if (c.rest) c.side = c.lift = 0
    // A rope from above lets nobody get far from its line, and on the way up it draws them back to it.
    const drawn = s.tied && !c.rest && rock.belay.draws(c.x, c.y, c.z)
    if (drawn) {
      const { firm } = drawn, way = drawn.x * c.nz - drawn.z * c.nx < 0 ? -1 : 1, against = c.side * way < 0
      if (against) c.side *= 1 - firm
      if (c.lift > 0) {
        c.side += (way - c.side) * firm
        c.lift *= 1 - .4 * firm
      }
      if (firm > .7 && (against || c.lift > 0)) tell('tight')
    }
    const going = !c.rest && Math.hypot(right, back) > .1
    const strength = gripFactor(s), recovery = armRecovery(s)
    const effort = climbingEffort(s)
    while (dt > 1e-9) {
      const t = Math.min(1 / 60, dt)
      dt -= t
      const { x, z } = c
      const event = hands.advance(c, t, c.side, c.lift, run, s.arms, strength)
      // The rocks go on past the edge of the open land, but nobody could walk there. Along it is fine.
      const outside = (x, z) => obstacle(x, z, true, c.y + .1) === 'edge'
      if (outside(c.x, c.z) && !outside(x, z)) {
        if (!outside(c.x, z)) c.z = z
        else if (!outside(x, c.z)) c.x = x
        else {
          c.x = x
          c.z = z
        }
      }
      s.x = c.x
      s.z = c.z
      // The view goes round a corner with the body, but only while the climber moves. What is left
      // waits for the next move, unless somebody has looked round for themselves by then.
      if (s.yaw !== c.seen) c.owed = 0
      const turns = going ? c.turning + c.owed * (1 - Math.exp(-5 * t)) : 0
      c.owed += c.turning - turns
      s.yaw += turns
      c.seen = s.yaw
      s.crouch *= Math.exp(-14 * t)
      if (s.crouch < .01) s.crouch = 0
      s.jump = lifted(c.x, c.y, c.z)
      const strain = hands.strain(c, going, run)
      s.arms = clamp(s.arms - strain * (strain < 0 ? recovery : effort) * t, 0, 1)
      if (c.caught) tell(c.caught.hand ? 'hold' : 'foot', c.caught)
      if (c.kick) tell('kick')
      if (event?.over && mount(c.x, c.z, c.y, event.over)) break
      if (event?.across && cross(event.across)) break
      if (event?.stand) {
        const top = roofs(c.x, c.z, c.y + .3)
        s.climb = null
        s.jump = 0
        if (top > supportSurface(c.x, c.z) + .02) roofY = top
        break
      }
      if (event?.off) {
        release()
        break
      }
      if (event?.slip) {
        s.arms = Math.max(0, s.arms - .07 * effort)
        tell('slip')
      }
      if (!s.arms && c.rope) {
        if (!c.rest) tell('hang')
        c.rest = true
        break
      }
      // Only catch an exhausted grip. Let a belay take the fall as usual.
      if (!s.arms && !s.tied && gripsLeft()) {
        gripsUsed++
        s.arms = 2 * leapCost
        tell('grip')
      }
      if (!s.arms) {
        release(1.2)
        spent = 1
        tell('fall')
        break
      }
    }
    updateWater(surface(s.x, s.z))
    // Nothing has to be drawn again while the climber rests. Tired arms tremble, and a tree sways.
    return s.climb !== c || going || gripsUsed !== used || s.crouch > 0 || c.rest !== rest || c.slipped > 1 || Math.abs(c.sway) > .001 || !reduced && s.arms < .3 ||
      c.limbs.some(limb => limb.t < 1 || limb.bark && !reduced) ||
      Math.abs(c.x - x) + Math.abs(c.y - y) + Math.abs(c.z - z) + Math.abs(c.lean - lean) + Math.abs(c.turn - turn) > 1e-5
  }
  // An edge ahead with something below it that hands can climb down: gives back the first moment of
  // that, face to the wall. The search is only repeated after a step or a turn.
  let edgeX, edgeZ, edgeYaw, below
  function edgeBelow() {
    if (!hands || grip || s.climb || s.seat || s.hang || s.jump || vy || s.onShoulders || s.swimming) return
    if (Math.hypot(s.x - edgeX, s.z - edgeZ) < .06 && Math.abs(s.yaw - edgeYaw) < .05) return below
    edgeX = s.x
    edgeZ = s.z
    edgeYaw = s.yaw
    below = hands.down(s.x, surface(s.x, s.z), s.z)
    if (below) {
      below.edge = .3
      return below
    }
    if (!rock.near(s.x, s.z) && !Number.isFinite(roofY)) return
    const dx = -Math.sin(s.yaw), dz = -Math.cos(s.yaw)
    for (let d = .15, y = surface(s.x, s.z); d < 1.5; d += .15) {
      const x = s.x + dx * d, z = s.z + dz * d
      if (obstacle(x, z, true, y + .2)) return
      const next = standAt(x + dx * .45, z + dz * .45, y + .4)
      if (next === -Infinity) return
      if (next > y - 1.5) {
        y = standAt(x, z, y + .4)
        continue
      }
      const known = hands.around(x + dx * .4, y - 1.8, z + dz * .4, .65)
      for (const down of [1.15, 1.45, 1.8]) {
        const c = hands.begin(x + dx * .4, y - down, z + dz * .4, -dx, -dz, { far: 1.9, front: 1.4, from: .3, to: down - .15, slab: 1.1, known })
        // Onto a ledge it is only a step.
        if (typeof c === 'string' || standAt(c.x, c.z, c.y + .9) >= c.y - .1 || supportSurface(c.x, c.z) > c.y + .4 || !openGround(c.x, c.z)) continue
        c.edge = d
        return below = c
      }
      return
    }
  }
  // Take hold of a rope, at its foot or over the edge from above. `path` is from ropePath.js. The rope
  // of whoever is tied in, from belay.js, has `caught` them after a short fall.
  function takeRope({ lip, dx, dz, knots }, caught = false) {
    if (!hands || grip || s.climb || s.seat || s.hang || s.onShoulders || s.swimming) return false
    const feet = surface(s.x, s.z) + s.jump, above = feet > lip.y - 1, tries = []
    for (const down of above ? [1.15, 1.45, 1.8, 2.2] : [0]) for (const out of caught ? [.2, .35, .6] : [.4, .7, .2]) {
      const y = above ? lip.y - down : feet, high = y + (above ? down : 1.4)
      const { x, z } = above ? lip : knots.reduce((a, b) => Math.abs(b.y - high) < Math.abs(a.y - high) ? b : a)
      tries.push([x + dx * out, y, z + dz * out, -dx, -dz, above && { far: 1.9, front: 1.4, from: .3, to: down - .15 }])
    }
    // Beside a corner the rock may face another way than the edge up there. Then the wall that the climber looks at will do.
    if (caught) for (const away of [0, .15, .35]) {
      const nx = Math.sin(s.yaw), nz = Math.cos(s.yaw)
      tries.push([s.x + nx * away, feet, s.z + nz * away, -nx, -nz])
    }
    for (const [x, y, z, ax, az, reach] of tries) {
      if (obstacle(x, z, true, y + .1)) continue
      const c = hands.begin(x, y, z, ax, az, { slab: 1.5, ...reach })
      if (typeof c !== 'object') continue
      hangFrom(c, false, above ? .8 : caught ? .3 : .45)
      c.tied = !!s.tied
      if (caught) {
        c.rest = true
        c.slipped = 1.4
        rock.belay.caught()
      }
      return true
    }
    return false
  }
  function climbDown(bent = false) {
    const c = edgeBelow()
    return !!c && hangFrom(c, bent)
  }
  function hangFrom(c, bent, time = .8) {
    // That climb is used up now, wherever somebody asks for the edge again.
    edgeX = NaN
    glide(time, () => {
      stop()
      roofY = reach = -Infinity
      s.x = c.x
      s.z = c.z
      s.yaw = Math.atan2(c.nx, c.nz)
      s.climb = c
      s.jump = lifted(c.x, c.y, c.z)
    })
    vy = 0
    flung = false
    leapt = null
    c.bent = bent
    c.fresh = bent
    tell('grab')
    return true
  }
  function jump() {
    if (s.seat) return toggleSeat()
    if (s.hang) return letGo()
    if (s.climb) return leap()
    if (soft && s.hurtRest) return
    if (soft && s.stuck) {
      if (s.poleGrade === 2) soft.release()
      return
    }
    // Both hands are on a friend's rope.
    if (s.offer === 'belay') return
    refreshWater()
    if (grip) return
    const friend = lift()
    if (friend) return climbOn(friend)
    if (s.swimming) return
    if (s.onShoulders || (!s.jump && !vy) || grace > 0) launch(surface(s.x, s.z) + s.jump)
    else if (vy <= 0) {
      queued = 0.15
      // In a fall the hands reach for whatever goes by.
      clutch = 0.35
    }
  }
  // Whether a jump towards wherever somebody pushes ends with both hands on an edge. Only asked for
  // a tip, so it leaves everything as it is.
  function canPull(right, back) {
    const norm = Math.hypot(right, back)
    if (!norm || grip || s.jump || vy || s.seat || s.hang || s.climb || s.swimming || s.onShoulders ||
      (hasStairs && !Number.isFinite(roofY) && inStairs(s.x, s.z)) || inRoom(s.x, s.z, surface(s.x, s.z))) return false
    const sin = Math.sin(s.yaw), cos = Math.cos(s.yaw), dx = (cos * right + sin * back) / norm, dz = (-sin * right + cos * back) / norm
    const ground = surface(s.x, s.z), peak = ground + (impulse * give.spring) ** 2 / (2 * gravity)
    // Whoever jumps here goes by what is drawn.
    supposed = true
    const held = roof && !rock?.barred?.(s.x, s.z) && findGrip(covers, s.x, s.z, dx, dz, peak, peak, (x, z, height) => !obstacle(x, z, true, height) && !waterAt(x, z) && baseSurface(x, z) <= height)
    supposed = false
    if (held) return true
    // The first thing in the way: too high to jump on, but within reach of the hands.
    for (let d = .1; d < .7; d += .1) {
      const x = s.x + dx * d, z = s.z + dz * d
      if (obstacle(x, z, true, peak + stepHeight)) return false
      const top = supportSurface(x, z)
      if (top > ground + stepHeight) return top > peak + .05 && (top <= ground + maxReach || (top <= peak + handReach && top === landingHeight(x, z)))
    }
    return false
  }
  function stopsRider(x, z, y, step, height) {
    const head = y + height
    if (head > overhead(x, z, y)) return true
    if (obstacle(x, z, true, y + step)) return true
    if (hasStation && (aboard(x, z) || head > ticketCeiling(x, z))) return true
    if (hasSun && head > sunCeiling(x, z, s.sunUpper, y)) return true
    if (hasGrocer && head > grocerCeiling(x, z, y)) return true
    if (hasStairs && !Number.isFinite(roofY) && head > stairCeiling(x, z, s.stairStep)) return true
    return head > shopCeiling(x, z, y) || (roof?.lid(x, z, y + step) ?? Infinity) < head
  }
  // What stops a sled whose runners are at the height `y`, with somebody on it.
  function stopsSled(x, z, y) {
    return stopsRider(x, z, y, sledStep, 1.35) || supportSurface(x, z) > y + sledStep
  }
  // Each wheel follows its own last tread. Check the water against the new
  // tread, and keep a rail or a fence from counting as a place to park.
  function stopsBike(x, z, previous, others) {
    const y = baseSurface(x, z, false, undefined, stepHeight)
    if (!Number.isFinite(y) || Math.abs(y - previous) > stepHeight || room(x, y, z)) return true
    const lake = waterAt(x, z)
    if (lake && lake.level >= y - .12) return true
    if (others?.length && gap(floorPositions(others, y), x, z) < .46) return true
    return stopsRider(x, z, y, stepHeight, standingHeight)
  }
  // Move along with it, and say how high the ground is there.
  function carrySled(x, z, y) {
    if (stopsSled(x, z, y)) return
    const cover = roof?.height(x, z, false, y + sledStep) ?? -Infinity, base = supportSurface(x, z), support = cover > base ? cover : -Infinity
    s.x = x
    s.z = z
    roofY = support
    if (hasStairs && !Number.isFinite(support)) s.stairStep = stairStep(x, z, s.stairStep)
    if (hasSun && (s.sunUpper || inSunShop(x, z))) s.sunUpper = sunUpper(x, z, s.sunUpper)
    return Math.max(base, support)
  }
  function canStand(ground) {
    const feet = ground + s.jump
    if (feet + standingHeight > overhead(s.x, s.z, feet)) return false
    if ((Number.isFinite(roofY) || s.climb ? covers : roof)?.lid(s.x, s.z, feet + .05) < feet + standingHeight) return false
    if (hasStairs && !Number.isFinite(roofY) && stairCeiling(s.x, s.z, s.stairStep) < feet + standingHeight) return false
    if (hasStation && ticketCeiling(s.x, s.z, feet) < feet + standingHeight) return false
    if (hasSun && sunCeiling(s.x, s.z, s.sunUpper, feet) < feet + 1.89) return false
    if (hasGrocer && grocerCeiling(s.x, s.z, feet) < feet + standingHeight) return false
    if (shopCeiling(s.x, s.z, feet) < feet + standingHeight) return false
    // A table, a beam or a lorry that is drawn over somebody who has crept under it.
    if (tops && !inRoom(s.x, s.z, feet) && tops.lid(s.x, s.z, feet + standingHeight - crouchDrop - .1) < feet + standingHeight - .1) return false
    if (hasMarket && s.jump > 0.25 && underLintel()) return false
    if (powerFence && s.jump > 0.32 && underPowerLintel(s.x, s.z)) return false
    return true
  }
  // Only from below. Somebody may also be on the canopy over the doors, or on the way down to it.
  function underLintel() {
    const p = s.jump < 2 && shopCoords(s.x, s.z)
    return p && p[0] > 0 && p[0] < 3.25 && doorPlanes.some((d) => Math.abs(p[1] - d) < 0.36)
  }
  // The hook follows a short arc to a fixed landing. Test every ten centimetres,
  // including when the frame rate falls or a friend moves something into the way.
  function reelTo({ x, z }, level) {
    if (grip || s.climb || s.seat || s.hang || s.flip || s.onShoulders || s.swimming || s.hold || s.offer) return false
    const y = standAt(x, z, level + .25), length = Math.hypot(x - s.x, z - s.z)
    if (!Number.isFinite(y) || Math.abs(y - level) > .26 || length > 29 || obstacle(x, z, true, y + .05)) return false
    const feet = surface(s.x, s.z) + s.jump
    stop()
    leaveSnow()
    soft?.reset()
    vy = 0
    reach = -Infinity
    reel = { x: s.x, z: s.z, feet, dx: x - s.x, dz: z - s.z, dy: y - feet, length, age: 0, duration: .4 + length / 17 }
    return true
  }
  function wind(dt, onFootfall) {
    const r = reel, end = Math.min(1, r.age + dt / r.duration)
    const ticks = Math.ceil((end - r.age) * (2 * r.length + 2 * Math.abs(r.dy) + 6) / .1)
    for (let i = 1; i <= ticks; i++) {
      const t = r.age + (end - r.age) * i / ticks, u = t * t * (3 - 2 * t)
      const x = r.x + u * r.dx, z = r.z + u * r.dz
      const y = r.feet + u * r.dy + 4 * t * (1 - t) * (1 + Math.abs(r.dy) * .45)
      const base = supportSurface(x, z), top = roofs(x, z, y + .12, base)
      const feet = Math.max(base, y, top), head = feet + standingHeight
      if (feet > y + .2 || obstacle(x, z, true, feet + .05) || head > shopCeiling(x, z, feet) ||
          head > roof.lid(x, z, feet + .13) || tops?.stop(x, z, s.x, s.z, feet + .25, head - .1)) {
        reel = null
        return
      }
      s.x = x
      s.z = z
      roofY = top > base ? top : -Infinity
      laid.y = -Infinity
      s.jump = Math.max(0, y - Math.max(base, top))
    }
    r.age = end
    if (end === 1) {
      reel = null
      if (!s.jump) onFootfall?.(0, true)
    }
  }
  function restArms(dt) {
    s.arms = Math.min(1, s.arms + .3 * armRecovery(s) * dt)
    if (s.arms > .5) spent = 0
  }
  function step(dt, right, back, run, onFootfall, crouch = false, others, slot = 0) {
    if (story()) {
      s.sprinting = false
      if (s.dazed > 0 && !s.swimming) run = false
    }
    const seasonChanged = sampledSeason !== s.season
    let changed = refreshWater()
    const lostDeck = supported && !s.strandPower
    const lostSupport = lostDeck || crossingUp && !s.strandSpan
    supported = !!s.strandPower
    crossingUp = !!s.strandSpan
    if (lostDeck && reel) reel = null
    if (seasonChanged || lostSupport) {
      if (s.seat?.winter != null && s.seat.winter !== (s.season === 3)) toggleSeat(others)
      tops?.turn(s.season)
      if (grip && !grip.rock && !Number.isFinite(covers.height(grip.x + grip.dx, grip.z + grip.dz))) grip = s.press = null
      if (Number.isFinite(roofY) && !Number.isFinite(covers.height(s.x, s.z))) {
        s.jump += Math.max(0, roofY - baseSurface(s.x, s.z))
        roofY = -Infinity
      }
    }
    if (reel) {
      // Walking into a pull rides it all the way. Steer away to drop from the line.
      const c = Math.cos(s.yaw), n = Math.sin(s.yaw), effort = Math.hypot(right, back)
      const along = (right * c + back * n) * reel.dx + (back * c - right * n) * reel.dz
      if (crouch || effort > .2 && along < .7 * reel.length * effort || s.seat || s.hang || s.climb) reel = null
      else {
        wind(dt, onFootfall)
        return true
      }
    }
    if (s.seatMotion) {
      s.seatMotion.remaining -= dt / s.seatMotion.time
      if (s.seatMotion.remaining <= 0) s.seatMotion = null
      changed = true
    }
    if (s.limp) {
      s.limp = Math.max(0, s.limp - dt)
      changed = true
    }
    if (s.seat) {
      if (slot && s.seat.chosen && lostSeat(s.seat, others, slot)) {
        toggleSeat(others)
        return true
      }
      if (s.seat.wait > 0) {
        s.seat.wait -= dt
        return true
      }
      // In the snow the arms and legs go from side to side, and a step gets up.
      if (s.seat.snow) s.aside = right
      if (s.seat.snow ? Math.abs(back) < 0.5 : Math.hypot(right, back) < 0.1) {
        if (s.arms < 1 && s.seat.comfortable && !s.seatMotion && story()) {
          restArms(dt)
          changed = true
        }
        return changed
      }
      toggleSeat(others)
    }
    if (s.hang) {
      if (slot && lostGrip(s.hang, others, slot)) {
        // Give back the contested spot. Once moving along the ladder,
        // drop here instead of jumping back to the point of entry.
        const { from } = s.hang
        if (!from) letGo()
        else glide(.25, () => {
          letGo()
          s.x = from.x
          s.z = from.z
          s.jump = s.crouch = 0
        })
        return true
      }
      if (s.hang.rung && !crouch && Math.abs(right) < Math.max(.48, Math.abs(back))) {
        if (Math.abs(back) > .28 && !s.seatMotion) nextRung(s.hang, others, back < 0 ? 1 : -1)
        if (crossRung(s.hang, dt, surface)) {
          s.hang.from = null
          s.x = s.hang.x
          s.z = s.hang.z
          hangOn(s.hang)
          changed = true
        }
        return changed
      }
      if (Math.hypot(right, back) < 0.1 && !crouch) {
        if (advancePull(s.hang, dt)) {
          hangOn(s.hang)
          changed = true
        }
        return changed
      }
      letGo()
    }
    if (s.smooth) s.smooth = Math.max(0, s.smooth - dt)
    if (s.climb) return clamber(dt, right, back, run, crouch) || changed
    if (soft && s.hurtRest && !s.swimming && !s.jump && !vy) right = back = 0
    // Whoever has just come up to a narrow place stands there until the key that led up is released.
    if (brink) {
      if (Math.hypot(right, back) < .1) brink = false
      else right = back = 0
    }
    if (s.arms < 1) {
      // The arms recover quickly on firm ground.
      if (!s.jump) restArms(dt)
      changed = true
    }
    // Resting against the trunk, in a rope loop or on somebody's shoulders
    // cannot renew the wraps. Stand and recover strength first.
    if (gripsUsed && s.arms === 1 && !s.jump && !vy && !grip && !pulling && !s.onShoulders && !s.swimming && !s.wading && !s.ride) {
      gripsUsed = 0
      changed = true
    }
    // Careful steps on to an edge, however gently the stick is pushed: turn round and climb down.
    if (hands && crouch && s.offer !== 'belay' && back < -.5 * Math.hypot(right, back) && !Number.isFinite(roofY) && edgeBelow()?.edge < .5 && climbDown(true)) return true
    const friends = mates = walkers(others)
    // Two jumps can land before either rider has heard of the other.
    // As with a contested seat, the lower slot keeps the place.
    if (s.onShoulders && slot && friends.some(p => isBase(p) && carrying(p, slot))) s.onShoulders = false
    // Nobody runs or climbs with a friend on their shoulders.
    const laden = friends.some(p => p.onMe)
    const sprint = run ? sprintSpeed(s) : 8
    const pole = s.poleGrade
    const walkSpeed = 3.8 + (pole ? 1 : 0)
    const duck = crouch || plunge > 0 || buckled > 0
    // Whoever has just been put down here has yet to stand on what is drawn here.
    const changes = movable?.changes, put = (tops || movable) && (laid.x !== s.x || laid.z !== s.z) || shifted !== changes
    if (!grip && !right && !back && !vx && !vz && !vy && !s.jump && !s.bob && !stepOffset && !snowOffset && (!put || awaitingPaving) && settled() && !soft?.working(crouch) &&
        (reduced || (!s.immersion && !s.swimming && !s.wading)) &&
        (s.crouch === (duck ? crouchDrop : 0) || (!duck && !canStand(surface(s.x, s.z))))) {
      if (!put) return changed
      // Measuring a new street can take several updates. Retry the
      // footing without reporting another step while nothing has moved.
      if (!changed && shifted === changes && awaitingPaving.x === s.x && awaitingPaving.z === s.z) {
        const feet = surface(s.x, s.z)
        if (feet === awaitingPaving.y) {
          const paved = tops.under(s.x, s.z, feet, stepHeight)
          if (paved === undefined) return false
          // As in go(), a flush surface leaves the boots where they are.
          // Remember the check without sending a step or drawing it again.
          if (paved <= feet + pavingTolerance) {
            Object.assign(laid, { x: s.x, z: s.z, y: -Infinity })
            awaitingPaving = null
            return false
          }
        }
      }
    }
    awaitingPaving = null
    let ground = surface(s.x, s.z)
    const startX = s.x, startZ = s.z
    const shoes = s.shoes, cleats = s.cleatsGrade
    const norm = Math.max(1, Math.hypot(right, back))
    const cx = Math.cos(s.yaw),
      sx = Math.sin(s.yaw)
    const axisX = (cx * right + sx * back) / norm,
      axisZ = (-sx * right + cx * back) / norm
    // Settle at the exact arrival point before taking a step. A visitor
    // can follow a link with a stick already tilted, even between ticks.
    const placing = (laid.x == null || dt === 0 && !right && !back && !duck) && put && tops &&
      !vx && !vz && !vy && !s.jump && !s.bob && !grip && !s.swimming && !s.wading && !s.crouch
    // Place resting boots at their final depth on the loading screen.
    // Even 18 mm of leaf litter would otherwise redraw the whole
    // street several times before the first step.
    const opening = placing && dt === 0 && feltX == null && !right && !back && !duck
    // Even ticks: a sliver left over at the end would cost as much as a whole one.
    const ticks = Math.ceil(dt * 120 - 0.1), duration = ticks ? dt / ticks : 0
    // A pause or the last fraction of a background update can have no ticks.
    // Leave a changed support for the next frame that actually checks it.
    if (placing || ticks) shifted = changes
    for (let i = placing ? -1 : 0; i < ticks; i++) {
      const t = i < 0 ? 0 : duration
      grace = Math.max(0, grace - t)
      queued = Math.max(0, queued - t)
      plunge = Math.max(0, plunge - t)
      clutch = Math.max(0, clutch - t)
      buckled = Math.max(0, buckled - t)
      stuck -= t
      stretch = Math.min(stepHeight, stretch + 4.5 * t)
      const target = i >= 0 && (crouch || plunge || buckled) ? crouchDrop : 0
      const low = target > 0 || s.crouch > 0
      const stairs = hasStairs && !Number.isFinite(roofY) && inStairs(s.x, s.z)
      if (earlyJump) {
        const friend = friends.find(isBase)
        if (vy <= 0 || shortHop || !nearBase(friend, ground, 0.85)) earlyJump = 0
        else if (friend.crouch < 0.55) boost(earlyJump - anticipation)
        else earlyJump = Math.max(0, earlyJump - t)
      }
      if (s.flip) {
        s.flip += t / 0.88
        if (s.flip >= 1) s.flip = 0
      }
      const inside = stairs ? flatInterior(s) : 0
      const landSpeed = low || s.onShoulders || laden ? 1.85 - 0.65 * inside :
        (stairs ? (run ? 3.8 : 2.35 - 0.75 * inside) : run ? sprint : walkSpeed) * (1 - (run ? .4 : .22) * sore(s.limp))
      const thick = Number.isFinite(roofY) || s.onShoulders ? 0 : brush(s.x, s.z, s.jump)
      // Uphill in sand or snow every step slides back a little, and on wet moss a lot.
      const slipBack = give.snowDepth ? .9 * Math.min(1, give.sink / .11) : give.sink < .05 ? 0 : .9
      const grade = clamp(-axisX * fallX - axisZ * fallZ, -0.2, 1)
      // The basket braces an uphill step. Pulling free needs a separate push.
      const braced = pole === 2 && grade > 0 && !give.mire
      const uphill = grade * (give.hold < slick ? Math.max(0.9, 0.6 * weight / give.hold) : braced ? 0 : slipBack)
      // Careful steps lose less.
      const left = low ? Math.sqrt(give.walk) : run ? give.run : give.walk
      share += (left * Math.max(give.hold < slick ? 0.3 : 0.5, 1 - uphill) * (1 - 3 * mire) - share) * (1 - Math.exp(-9 * t))
      if (Math.abs(share - 1) < 0.0001) share = 1
      // Steep rock is taken with hands on the knees.
      const usual = landSpeed * share / (1 + 1.25 * Math.max(0, incline - .75))
      const dryPace = usual + (Math.min(usual, low ? pushing.crouch : run ? pushing.run : pushing.walk) - usual) * thick
      // Legs lift the body only so fast, and brake on the way down.
      const rise = s.jump ? 0 : -vx * fallX - vz * fallZ
      const steepest = rise ? Math.hypot(vx, vz) * Math.abs((rise > 0 ? 2.4 : 4) / rise) : Infinity
      // Rubber boots ease the drag on the shins only while the feet touch bottom.
      const swim = run ? 2.95 : 1.85
      const drag = s.wading && shoes === 'rubber' && dryPace > swim ? .3 * s.immersion : s.immersion
      const fins = s.swimming ? s.finsGrade ?? 0 : 0
      const strideShare = soft && !s.swimming && !s.jump && !vy ? (s.hurtPace ?? 1) * (s.effectPace ?? 1) * soft.pace() : 1
      const speed = Math.min(steepest, dryPace + (swim - dryPace) * drag + fins) * strideShare
      const targetX = axisX * speed, targetZ = axisZ * speed
      // Release under a low canopy keeps the player down until there is room.
      if (s.crouch !== target && (target || canStand(ground))) {
        s.crouch = reduced ? target : s.crouch + (target - s.crouch) * (1 - Math.exp((s.swimming || s.wading ? -11 : -22) * t))
        if (Math.abs(s.crouch - target) < 0.001) s.crouch = target
      }
      const height = standingHeight - s.crouch
      const feet = ground + s.jump
      const peak = feet + Math.max(0, vy) ** 2 / (2 * gravity)
      const outside = !grip && !s.flip && !stairs && !inRoom(s.x, s.z, feet)
      const wish = Math.hypot(targetX, targetZ), dx = wish ? targetX / wish : -sx, dz = wish ? targetZ / wish : -cx
      if (roof && outside && Number.isFinite(reach) && !shortHop && vy <= 3 && vy >= -4.5 && !rock?.barred?.(s.x, s.z)) {
        grip = findGrip(covers, s.x, s.z, dx, dz, feet, peak, (x, z, height) =>
          !obstacle(x, z, true, height) && !waterAt(x, z) && baseSurface(x, z) <= height)
        if (grip) {
          stop()
          vy = 0
          s.flip = earlyJump = 0
          reach = roofY = -Infinity
          handsOver()
        }
      }
      // Tied in, every fall is a short one.
      if (s.tied && vy < -3.8 && s.jump > .9 && !grip) {
        const line = rock?.belay?.stop(s.x, ground + s.jump, s.z)
        if (line && takeRope(line, true)) return true
      }
      looked += t
      bumped = Math.max(0, bumped - t)
      if (hands && !grip && !laden && !s.flip && s.offer !== 'belay' && looked > 1 / 30 && (outside || hands.ladder(s.x, ground + s.jump, s.z))) {
        if (leapt) leapt.age += looked
        looked = 0
        // At the end of a leap, in a fall on demand, and in a jump or a long push against the rock.
        // A rung within reach is taken at once, by whoever jumps at it or falls past it.
        const drops = vy < 0 && s.jump > .25, rungs = s.jump && !crouch && (drops || wish) && (drops ? hands.ladder(s.x, ground + s.jump, s.z) : hands.ladder(s.x, ground + s.jump, s.z, dx, dz))
        const caught = rungs ? grab(-rungs.nx, -rungs.nz, 0, drops) : !outside ? false : leapt ? leapt.age > .2 && vy < 2.4 && grab(leapt.dx, leapt.dz) :
          clutch && s.jump > .3 ? vy > -13 && grab(dx, dz, .05 + .055 * Math.max(0, -vy - 2)) :
          wish && (Number.isFinite(reach) ? vy <= 3 && vy >= -4.5 && s.jump > .3 : pressed > (run ? .16 : .42)) && grab(dx, dz)
        if (s.climb) {
          clamber((ticks - 1 - i) * t, right, back, run, crouch)
          return true
        }
        if (caught) continue
        if (pressed > .42) {
          pressed = .2
          const out = s.jump < .05 && !Number.isFinite(roofY) && wayOut(ground)
          if (out && mount(s.x, s.z, ground, out)) continue
        }
      }
      if (grip) {
        const p = pullUp(grip, t)
        s.x = p.x
        s.z = p.z
        if (s.press) {
          // The knees come up to the hands, and then the body straightens.
          s.press.t = grip.time / grip.duration
          if (s.press.friend) s.press.held = clasp(p, s.press.friend)
          if (!reduced) s.crouch = p.done ? 0 : .8 * crouchDrop * Math.sin(Math.PI * clamp((s.press.t - .15) / .85, 0, 1))
          if (p.done) s.press = null
        }
        if (p.done && grip.across) {
          const { then } = grip
          roofY = grip.floor
          grip = null
          if (then) {
            then.across = true
            return hangFrom(then, false, .5)
          }
          ground = surface(p.x, p.z)
          s.jump = Math.max(0, p.y - ground)
          continue
        }
        if (p.done) {
          // The top of a rock is ground like any other.
          roofY = grip.rock && onRock(p.x, p.z, grip.top) ? -Infinity : grip.top
          const l = Math.hypot(grip.dx, grip.dz) || 1
          brink = !!grip.ladder && [.4, .7, 1].some(d => standAt(p.x + grip.dx / l * d, p.z + grip.dz / l * d, grip.top + .5) < grip.top - 1.2 || standAt(p.x - Math.sin(s.yaw) * d, p.z - Math.cos(s.yaw) * d, grip.top + .5) < grip.top - 1.2)
          grip = null
          footPhase = 0
          onFootfall?.(0, true)
        }
        ground = surface(p.x, p.z)
        s.jump = p.done ? 0 : grip.rock ? lifted(p.x, p.y, p.z) : Math.max(0, p.y - ground)
        continue
      }
      const airborne = s.jump > 0 || vy > 0
      if (!airborne) {
        const wasIce = icy
        icy = onIce(ground)
        // Every 15 cm of the way, and once more where the walker comes to rest.
        const rest = !right && !back && !vx && !vz
        if (shoes !== feltShoes || cleats !== feltCleats || wasIce !== icy || tread && !felt() &&
            (rest || s.season !== feltSeason || s.weather !== feltWeather || !(Math.hypot(s.x - feltX, s.z - feltZ) < 0.15))) feel(ground)
      }
      // Preserve the backward impulse, with enough air control to steer.
      const blend = 1 - Math.exp(-t * (s.flip || (flung && airborne) ? 1.3 : airborne ? 14 : s.swimming ? 6 : give.push))
      const steer = s.flip ? 0.4 : shortHop && (!run || low) ? 0.5 : 1
      // In the air only a jump from something slippery is hard to steer.
      const skidding = icy && feltShoes !== 'studs'
      let hold = Infinity
      if (skidding) hold = airborne ? scrape : iceHold(cleats, axisX, axisZ, vx, vz)
      else if (!icy && (!airborne || give.hold < slick)) {
        hold = grips(Math.hypot(vx, vz)) * (slipAge >= 0 && slipAge < slipping ? 0.4 : 1)
      }
      if (!airborne && !icy && give.hold < slick) {
        const steep = Math.hypot(fallX, fallZ), pull = weight * steep / Math.hypot(1, steep)
        // Soles that hold keep a standing walker in place. Whoever pushes can always
        // scramble up again, however slowly.
        const down = right || back ? Math.min(pull, 0.7 * hold) : pull > hold ? pull : 0
        if (down) {
          vx += fallX / steep * down * t
          vz += fallZ / steep * down * t
        }
      }
      const moreX = targetX * steer - vx, moreZ = targetZ * steer - vz, change = Math.hypot(moreX, moreZ)
      const bite = hold < Infinity && !s.flip ? Math.min(blend, (hold + scramble * change) * t / (change || 1)) : blend
      vx += moreX * bite
      vz += moreZ * bite
      if (s.onShoulders && !right && !back) carriedBy(friends.find(isBase), t)
      sliding = (icy ? skidding : give.hold < slick) && !airborne && !right && !back && Math.hypot(vx, vz) > 0.25
      if (Math.abs(vx) < 0.001) vx = 0
      if (Math.abs(vz) < 0.001) vz = 0

      const allowed = airborne ? 0.015 : stepHeight, fromX = s.x, fromZ = s.z, up = outside && aloft()
      let next = ground, pull = 0, nextRoof = roofY, top = 0, support = -Infinity, paved = -Infinity, lean = 0, slope = 0, wall = false
      // Whether the body fits there, and how high it would stand. Only the step that the
      // player asks for is `pushing`: it can shorten a jump or bring the hands up to a ledge.
      function fits(x, z, pushing) {
        if (obstacle(x, z, true, feet + allowed)) {
          if (pushing && airborne) bumped = .15
          return false
        }
        if (hasStation && (feet + height > ticketCeiling(x, z, feet) || s.jump > 0.2 + s.crouch && feet < datum + 4.7 && aboard(x, z) && !aboard(s.x, s.z))) return false
        if (hasSun && !s.sunUpper && feet + height > sunCeiling(x, z, false, feet) && feet + height <= sunCeiling(s.x, s.z, false, feet)) return false
        if (hasGrocer && feet + height > grocerCeiling(x, z, feet)) return false
        if (feet + height > shopCeiling(x, z, feet)) return false
        if (powerFence && s.jump > 0.32 + s.crouch && underPowerLintel(x, z)) return false
        if (hasStairs && !Number.isFinite(roofY) && feet + height > stairCeiling(x, z, s.stairStep)) return false
        let y = up ? roofs(x, z, feet + allowed) : roof?.height(x, z, false, feet + allowed) ?? -Infinity
        const lid = roof?.lid(x, z, feet + allowed) ?? Infinity
        // Whoever has something drawn at the height of the chest already may always get out from under it.
        if (up && Number.isFinite(roofY) && tops.lid(x, z, feet + allowed) < feet + height && tops.lid(s.x, s.z, feet + allowed) >= feet + height) return false
        // On takeoff, stay on the outside of a reachable eave. Otherwise
        // a running jump can slip underneath before the hands come up.
        if (vy > 0 && lid <= peak + handReach && roof.lid(s.x, s.z, feet + allowed) > peak + handReach) return false
        const base = supportSurface(x, z)
        if (roof && y < base && base < feet - stepHeight) y = Math.max(strip(x, z, feet + allowed), rims(x, z, feet + allowed))
        support = y > base ? y : -Infinity
        // Nobody steps off a roof into a gap without a way out, like the one between two rows of garages.
        if (Number.isFinite(roofY) && !Number.isFinite(support) && feet > base + 1.5 && start(x, z, 1, false, true).error) return false
        top = Math.max(base, support)
        // Feet stand on what is drawn there, and not in it. For a moment after a jump on the map
        // nobody knows what that is.
        paved = outside && tops ? tops.under(x, z, feet, allowed) : -Infinity
        if (paved > top + pavingTolerance) top = paved
        else if (paved !== undefined) paved = -Infinity
        // On top of whatever lies there, if there is room for the head.
        const pile = movable?.footing(x, z, feet + allowed) ?? -Infinity
        if (pile > top) {
          if (pile > top + .2 && room(x, top + .1, z)?.ceiling < pile + height) return false
          top = paved = pile
        }
        const level = airborne ? feet : top
        if (lid < level + height) return false
        // A change of season may put the net right through a walker.
        // Let them leave it, then require enough headroom to cross back.
        if (level + height > overhead(x, z, level) && feet + height <= overhead(s.x, s.z, feet)) return false
        // Whoever holds a friend's rope is tied to the tree as well, and takes no step over the edge
        // or on to rock that nobody can stand on.
        if (s.offer === 'belay' && (top < feet - .55 || hands && fallLine(x, z))) return false
        let rise = top - feet
        // The shoulders keep off a wall of rock, and off the bulge over the feet.
        const way = Math.hypot(x - s.x, z - s.z)
        lean = 0
        if (rock && way && !Number.isFinite(support) && rock.near(x, z)) {
          const k = girth / way
          const ahead = supportSurface(x + (x - s.x) * k, z + (z - s.z) * k)
          if (ahead > feet + wallRise) rise = Math.max(rise, ahead - feet)
          else lean = (ahead - top) / girth
          wall ||= pushing && rise > wallRise
        }
        if (rise > allowed) {
          // Jumping from right against a low seat would otherwise carry
          // the player well past it. Sprint retains the full jump arc.
          if (pushing && (!run || low) && vy > 6 && rise > stepHeight && rise < 1.15) {
            vy = Math.min(vy, Math.sqrt(2 * gravity * (rise + 0.1)))
            shortHop = true
          }
          const remainingRise = vy > 0 ? (vy * vy) / (2 * gravity) : 0
          if (pushing && !s.flip && Number.isFinite(reach) && rise > remainingRise && vy <= 3 && vy >= -4.5) {
            // A rail above a raised platform can be well above the normal
            // step assist from the downhill side. Only extend a real jump
            // to a known handhold, never to arbitrary steep terrain.
            // On rock the hands look for an edge with room to stand, see `grab`.
            const built = top === landingHeight(x, z), ledge = feet + rise <= reach && rise <= 0.8
            const rail = !ledge && !shortHop && rise <= handReach && built
            if (ledge && !built && hands && rock.near(x, z)) bumped = .15
            else if (ledge || rail) pull = Math.max(pull, rise)
          }
          return false
        }
        // Whatever else is drawn between the knees and the eyes. A fence or a bench with a top to get
        // up on stops the feet a little later, where the hands reach that.
        const met = tops?.stop(x, z, s.x, s.z, level + 0.5, level + height - 0.1)
        if (!met) return true
        const more = 1 + 0.12 / (met.far || 1)
        return supportSurface(x + (met.x - x) * more, z + (met.z - z) * more) > level + 0.4
      }
      // Goes there, or as much of the way as the legs can lift by now, and returns that part.
      function go(x, z, pushing) {
        if (!fits(x, z, pushing)) return 0
        const part = airborne || top - feet <= stretch ? 1 : stretch / (top - feet)
        if (part < 1 && (!fits(x = s.x + part * (x - s.x), z = s.z + part * (z - s.z)) || top - feet > stretch)) return part
        slope = Math.max(slope, lean)
        s.x = x
        s.z = z
        if (hasStairs && !Number.isFinite(support)) s.stairStep = stairStep(x, z, s.stairStep)
        if (hasSun && (s.sunUpper || inSunShop(x, z))) s.sunUpper = !Number.isFinite(support) && sunUpper(x, z, s.sunUpper)
        next = top
        nextRoof = support
        if (paved !== undefined) Object.assign(laid, { x, z, y: paved })
        return part
      }
      // Along the wall that was touched last, with the part of the pace that goes that way. Hands and
      // boots rub on it in the air, and so do shoulders on rough rock: whoever goes or jumps straight
      // at a thing stays in front of it that way, and gets hold of it. Where the hands have found
      // nothing to hold, they slide on along it, perhaps to something better.
      function along(time) {
        const straight = vx * wallX + vz * wallZ, rub = s.flip || s.smooth ? 0 : airborne ? 0.6 : wall ? 0.5 : 0
        if (!(straight > 0)) return false
        const pace = rub ? Math.max(0, straight - rub * Math.sqrt(Math.max(0, vx * vx + vz * vz - straight * straight))) : straight
        const part = pace && go(s.x + wallX * pace * time, s.z + wallZ * pace * time)
        if (pace && !part) return false
        vx = wallX * pace * part
        vz = wallZ * pace * part
        return true
      }
      // Shelves, trains and steps only tell whether the body fits. So feel for the way they
      // run: go right up to them, then find the first way that is open on either side. Straight
      // along a wall both turns make a half circle, less the gap that is left to it.
      function slide() {
        if (along(t)) return true
        const pace = Math.hypot(vx, vz)
        if (stuck > 0 && vx * stuckX + vz * stuckZ > 0.9998 * pace) return false
        const near = halve(0, 1, part => fits(s.x + vx * t * part, s.z + vz * t * part), 6)
        if (near) go(s.x + vx * t * near, s.z + vz * t * near)
        const open = side => halve(Math.PI, 0, turn => {
          const c = Math.cos(turn) * 0.01 / pace, sn = Math.sin(turn) * side * 0.01 / pace
          return fits(s.x + c * vx - sn * vz, s.z + sn * vx + c * vz)
        }, 8)
        const left = open(1), right = open(-1), gap = Math.PI - left - right
        const turn = Math.min(left, right) + (gap > 0 && gap < 0.7 ? gap / 2 : 0) + 0.006
        const c = Math.cos(turn), sn = left < right ? Math.sin(turn) : -Math.sin(turn)
        wallX = (c * vx - sn * vz) / pace
        wallZ = (sn * vx + c * vz) / pace
        stuckX = vx / pace
        stuckZ = vz / pace
        stuck = along(t * (1 - near)) ? 0 : 0.2
        return !stuck
      }
      if (hasStation && aboard(s.x, s.z)) {
        // A nearly straight walk follows the narrow centre aisle rather than
        // snagging on each row of seats.
        const c = Math.cos(bearing), sn = Math.sin(bearing)
        const length = c * vx + sn * vz, offset = railLocal(s.x, s.z)[1] - express.w
        if (Math.abs(offset) < 0.65 && Math.abs(c * vz - sn * vx) < Math.abs(length) * 0.26) {
          const across = -offset * Math.abs(length) * 1.5
          vx = c * length - sn * across
          vz = sn * length + c * across
        }
      } else if (vx || vz) swerve(t, airborne ? [] : friends, ground)
      if (vx || vz) {
        const part = go(s.x + vx * t, s.z + vz * t, vx * targetX + vz * targetZ > 0)
        // The next wall may run another way. Somebody who slides on along this one keeps it in mind.
        if (part && vx * wallX + vz * wallZ < 0.98 * Math.hypot(vx, vz)) wallX = wallZ = 0
        // Keep pressing against a ledge during the rise of a flip, until the boots clear its edge.
        if (part || !slide() && !(s.flip && vy > 0)) {
          vx *= part
          vz *= part
        }
      } else if (put) {
        if (!go(s.x, s.z)) Object.assign(laid, { x: s.x, z: s.z, y: -Infinity })
        else if (placing && paved === undefined) awaitingPaving = { x: s.x, z: s.z, y: next }
      }

      if (hands) {
        incline += (slope - incline) * (1 - Math.exp(-10 * t))
        if (incline < .01) incline = 0
        // Only head-on. Along a wall the walker goes on.
        pressed = wall && Math.hypot(vx, vz) < .4 * wish ? pressed + t : Math.max(0, pressed - 3 * t)
      }
      const drop = ground - next
      // Over the edge of a rock the boots lose it at once, at any pace. Steps beside it are steps.
      const off = drop > .06 && laid.y < next && rock?.near(s.x, s.z) && drop > .03 + 1.7 * Math.hypot(s.x - fromX, s.z - fromZ)
      if (!airborne && !off && drop <= stretch) {
        if (i >= 0) {
          stretch -= Math.abs(drop)
          // Any sudden edge is eased, however low. An even slope is no edge.
          if (Math.abs(drop) > Math.abs(lastDrop) + 0.012) stepOffset = clamp(stepOffset + drop - lastDrop, -0.36, 0.36)
          lastDrop = drop
        }
      } else {
        if (!airborne) grace = 0.12
        // Keep absolute foot height across an edge. A pull-up replaces
        // the last part of the arc and stops as soon as input is released.
        const dy = (vy - gravity * t * 0.5) * t
        if (pull && pull > dy) {
          pulling = true
          s.jump = Math.max(0, feet + Math.min(pull, 3.4 * t) - next)
          vy = 0
        } else {
          s.jump = Math.max(0, feet + dy - next)
          vy -= gravity * t
          if (vy < -13 && !rushing) {
            rushing = true
            tell('rush')
          }
        }
      }
      ground = next
      roofY = nextRoof
      if (s.onShoulders || (friends.length && vy < 0 && Number.isFinite(reach))) {
        // Stay with the same base even if a second player walks underneath.
        const friend = s.onShoulders ? friends.find(isBase) : freeShoulders(ground)
        shoulders(friend, feet, ground, t)
      }
      const beforeCeiling = s.jump
      // A canopy is walkable above and still leaves a passage underneath.
      if (roof && s.jump && (vy > 0 || pull || s.onShoulders)) {
        // Of what is only drawn, a beam or a tabletop beside the knees stops nobody.
        const drawn = up ? tops.lid(s.x, s.z, feet + height - .1) : Infinity
        const ceiling = Math.min(roof.lid(s.x, s.z, Math.max(feet, ground + s.jump) + .05), drawn)
        if (ceiling < ground + s.jump + height) {
          if (hands && ceiling === drawn && back < 0 && Number.isFinite(reach) && !s.flip && drawn < feet + 2.4 && roundEave(feet)) continue
          s.jump = Math.max(0, ceiling - ground - height)
          vy = 0
          reach = -Infinity
        }
      }
      if (s.jump && hasStation && feet < datum + 4.7 && aboard(s.x, s.z) && s.jump > 0.2 + s.crouch) {
        s.jump = 0.2 + s.crouch
        vy = Math.min(vy, 0)
      }
      if (s.jump && (hasSun || hasStation || hasStairs || hasGrocer || shops.length || beach.lid || hasStadium || hanging.size)) {
        const cap = Math.min(
          overhead(s.x, s.z, feet),
          hasSun ? sunCeiling(s.x, s.z, s.sunUpper, feet) : Infinity,
          hasStation ? ticketCeiling(s.x, s.z, Math.max(ground, roofY) + s.jump) : Infinity,
          hasGrocer ? grocerCeiling(s.x, s.z, feet) : Infinity,
          shopCeiling(s.x, s.z, feet),
          hasStairs && !Number.isFinite(roofY) ? stairCeiling(s.x, s.z, s.stairStep) : Infinity,
        ) - ground - 1.89 + s.crouch
        if (s.jump > cap) {
          s.jump = Math.max(0, cap)
          vy = Math.min(vy, 0)
          reach = -Infinity
        }
      }
      if (powerFence && s.jump > 0.32 + s.crouch && underPowerLintel(s.x, s.z)) {
        s.jump = 0.32 + s.crouch
        vy = Math.min(vy, 0)
      }
      if (hasMarket && s.jump > 0.25 + s.crouch && underLintel()) {
        s.jump = 0.25 + s.crouch
        vy = Math.min(vy, 0)
      }
      if (s.jump < beforeCeiling) {
        pulling = false
        s.onShoulders = false
        s.flip = earlyJump = 0
      }
      // Catch a descending foot where the snow can support it. Waiting
      // for the soil would drop a walker in felt slippers through a drift
      // before lifting them up to its surface again.
      if (airborne && vy < 0 && s.jump > 0 && !s.onShoulders && !Number.isFinite(roofY) &&
          s.season === 3 && snowDepth?.(s.x, s.z) >= s.jump) {
        icy = onIce(ground)
        feel(ground)
        if (give.snowDepth && s.jump <= give.snowDepth - give.sink) {
          s.jump = 0
          s.snowDepth = give.snowDepth
          s.sink = give.sink
          s.snowLift = s.snowDepth - s.sink
        }
      }
      // Nobody stands on rock as steep as this. The body slides on, and every knock takes some speed.
      if (hands && !s.jump && !s.onShoulders && !Number.isFinite(roofY)) {
        const down = fallLine(s.x, s.z)
        slidFrom = down ? Math.max(slidFrom ?? -Infinity, ground) : null
        // Where nothing gives way below, the boots hold after a moment.
        jammed = down && Math.hypot(s.x - fromX, s.z - fromZ) < .002 ? jammed + t : 0
        if (down && jammed < .25) {
          // A rope from above ends this as well.
          if (s.tied && slidFrom - ground > .9) {
            const line = rock?.belay?.stop(s.x, ground, s.z)
            if (line && takeRope(line, true)) return true
          }
          if (vy < -3) {
            tell('scrape')
            scraped()
          }
          s.jump = .012
          vy = Math.min(.62 * vy, -1.4)
          vx = down.x * 1.2
          vz = down.z * 1.2
          reach = -Infinity
        }
      } else if (s.jump > .3) jammed = 0
      // The last fractional substep can stop just short of a diagonal
      // rail. Keep the climbing pose through that one physics tick.
      if (!s.jump || s.onShoulders || (!right && !back) || vy < -gravity / 120) pulling = false
      updateWater(ground, t)
      // A prop can rise under stationary feet between ground samples.
      if (tread && s.season === 3 && !airborne && !s.jump && (raised() !== feltRaised || s.onIce && !icy)) {
        icy = onIce(ground)
        feel(ground)
      }
      if (s.onShoulders) {
        vy = grace = 0
        reach = -Infinity
        shortHop = false
        if (queued) launch(ground + s.jump)
      } else if (!s.jump) {
        s.flip = earlyJump = 0
        flung = false
        leapt = null
        // After a fall between two walls: out to the nearest open place.
        if (vy < -6 && !Number.isFinite(roofY) && [0, 1, 2, 3, 4, 5, 6, 7].every(k => obstacle(s.x + .1 * Math.cos(k * Math.PI / 4), s.z + .1 * Math.sin(k * Math.PI / 4), true, ground + stepHeight))) {
          const p = start(s.x, s.z, 2, false, true, 0, sameRoom)
          if (!p.error) {
            s.x = p.x
            s.z = p.z
          }
        }
        // Blocked velocity components have already been zeroed by move().
        // Count only distance travelled on the ground, even with head bob off.
        const pace = Math.hypot(vx, vz)
        if (s.swimming || s.wading) {
          footPhase = startPhase
          // Falling into deep water goes under for a moment.
          if (s.swimming && !reduced && vy < -5) plunge = Math.min(0.6, -0.045 * vy)
        } else if (airborne) {
          footPhase = 0
          if (!Number.isFinite(roofY)) {
            const clearance = ground + stepHeight
            const load = movable?.loadAt?.(s.x, s.z, clearance, ground + standingHeight, wide)
            if (giveWay(clearance, friends, load ? movable.loadAt : undefined)) ground = surface(s.x, s.z)
          }
          if (vy < -2) {
            icy = onIce(ground)
            feel(ground)
            landed = Math.min(0.6, -0.07 * vy) * give.sink
            onFootfall?.(pace, true, thick)
            slip(pace, 2, low)
            const sink = s.padded ? Math.max(.12, soft.ground.sink) : soft?.ground.sink ?? give.sink
            if (soft) {
              soft.land(-vy)
              impact?.(-vy, soft.ground.kind, sink)
            }
            const { dip: deep, bent, limp, flat } = landing(-vy, sink, s.padGrade)
            rushing = false
            dip = reduced ? 0 : deep
            dipped = 0
            if (bent) {
              tell(flat ? 'flat' : 'thud')
              vy = 0
              if (flat && rock) {
                sprawl(Math.max(s.limp, limp))
                return true
              }
              buckled = bent
              s.limp = Math.max(s.limp, limp)
            }
          }
        } else if (pace < 0.1 || sliding) {
          footPhase = startPhase
        } else {
          footPhase += (pace * t) / (1.1 + 0.2 * pace)
          if (footPhase >= 1) {
            footPhase -= 1
            onFootfall?.(pace, false, thick)
            if (!pole) slip(pace, 1, low)
          }
        }
        vy = grace = 0
        reach = -Infinity
        shortHop = false
        if (queued) launch(ground)
      }
      stepOffset *= Math.exp(-t * 17)
      if (Math.abs(stepOffset) < 0.001) stepOffset = 0
      snowOffset = Math.max(snowOffset - 3 * t, snowOffset * Math.exp(-12 * t))
      if (snowOffset < .001) snowOffset = 0
      s.bob = stepOffset + snowOffset
      if (!reduced && !s.jump) {
        const pace = Math.hypot(vx, vz)
        stride += t * (s.swimming ? 2.1 + pace * 0.9 : sliding ? 0 : pace * 3.4)
        s.bob += Math.sin(stride) * (s.swimming ? 0.018 + s.swimPace * 0.016 : Math.min(0.032, pace * 0.007) * (1 + give.rough))
        // One leg is spared.
        if (s.limp) s.bob -= .045 * sore(s.limp) * Math.min(1, pace / 2) * Math.max(0, Math.sin(stride / 2))
      }
      if (dip) {
        dipped += t
        s.bob -= dip * dipAt(dipped)
        if (dipped > .7) dip = 0
      }
      soft?.step(t, right || back, run, crouch)
      if (tread) press(t, right || back, opening)
    }
    // Count actual running, never a held key against a wall, a ride or a jump.
    if (story() && run && (right || back) && !duck && !s.jump && !s.swimming && !s.ride && !s.seat)
      s.sprinting = Math.hypot(s.x - startX, s.z - startZ) > 4.25 * dt
    return true
  }
  // The way down from a place in the middle of a steep face. An edge or a ledge has level rock on
  // one side, and boots hold there.
  let faceX, faceZ, face = null, jammed = 0
  function fallLine(x, z) {
    if (x === faceX && z === faceZ) return face
    faceX = x
    faceZ = z
    face = null
    if (!rock.near(x, z)) return null
    const d = .1, dx = supportSurface(x - d, z) - supportSurface(x + d, z), dz = supportSurface(x, z - d) - supportSurface(x, z + d), l = Math.hypot(dx, dz)
    if (l < 2 * d * sheer) return null
    const here = supportSurface(x, z), nx = dx / l, nz = dz / l
    if (here - supportSurface(x + nx * d, z + nz * d) > d * sheer && supportSurface(x - nx * d, z - nz * d) - here > d * sheer) face = { x: nx, z: nz }
    return face
  }
  // On something slippery a sole can shoot away as the weight comes on it: often in a run or
  // a landing, seldom at a walk and never in careful low steps.
  function slip(pace, risk, low) {
    if (icy || low || give.hold >= slick || pace < 1.2 || (slipAge >= 0 && slipAge < 1.2)) return
    if (chance() >= risk * 0.6 * Math.min(1, pace / 8) ** 1.5 * (1 - give.hold / (1.3 * slick))) return
    slipAge = 0
    scraped()
    slipSide = chance() < 0.5 ? -1 : 1
    const turn = slipSide * (0.3 + 0.5 * chance()), more = (0.6 + 0.12 * pace) / pace, c = Math.cos(turn), sn = Math.sin(turn)
    ;[vx, vz] = [vx + more * (c * vx - sn * vz), vz + more * (sn * vx + c * vz)]
  }
  // Let the boots go down into what they stand on, and lift them out again.
  function press(t, moving, opening) {
    if (slipAge >= 0 && (slipAge += t) > 1.2) slipAge = -1
    landed = landed * Math.exp(-5 * t)
    if (landed < 0.001) landed = 0
    const deepest = moving || s.jump ? 0 : give.mire
    mire += clamp(deepest - mire, -0.22 * t, 0.035 * t)
    let depth = depthOf()
    // Lift the boot as the weight comes off it, never half a drift at once.
    if (moving && !reduced) {
      if (give.snowDepth) depth -= Math.min(depth, .09) * (.25 + .25 * Math.sin(stride))
      else depth *= .75 - .25 * Math.sin(stride)
    }
    if (soft) depth += soft.depth()
    const snow = s.jump || s.onShoulders || s.onIce ? 0 : give.snowDepth ?? 0
    if (give.snowDepth || s.snowDepth) {
      // Ease the supported height, not the depth below a changing surface.
      // Even a hard landing can only bury the feet down to the soil.
      const target = Math.max(0, snow - depth - landed)
      let lift = target + (s.snowLift - target) * Math.exp(-12 * t)
      if (opening || !moving && Math.abs(lift - target) < .001) lift = target
      // At a cut edge the soles meet the path at once. Ease the view
      // down separately so that even a whole drift can thaw away.
      if (lift > snow) {
        const above = Math.max(lift, s.snowLift - 3 * t) - snow
        snowOffset += above
        s.bob += above
        lift = snow
      }
      s.snowDepth = snow
      s.snowLift = lift
      s.sink = snow - lift
    } else {
      s.sink += (depth + mire + landed - s.sink) * (1 - Math.exp(-(s.jump ? 9 : 14) * t))
      if (opening || !moving && Math.abs(depth + mire + landed - s.sink) < 0.001) s.sink = depth + mire + landed
    }
    if (slipAge >= 0 && slipAge < recovery && !reduced) s.bob -= 0.07 * stumble()
  }
  // From 0 up to 1 at once and slowly back.
  const stumble = () => {
    const u = slipAge / recovery
    return u < 0 || u >= 1 ? 0 : u < 0.18 ? Math.sin(Math.PI / 2 * u / 0.18) : 0.5 + 0.5 * Math.cos(Math.PI * (u - 0.18) / 0.82)
  }
  // Whether the way to a free place nearby leads through no wall of a room.
  const roomAt = (x, z) => room(x, surface(x, z) + .1, z)?.name, sameRoom = (x, z) => roomAt(x, z) === roomAt(s.x, s.z)
  // Step out of the way of a door that a friend swings into you, or of a wall you fell against.
  function giveWay(clearance, people = [], loadAt) {
    if (s.seat || s.hang) return false
    const base = surface(s.x, s.z)
    if (loadAt) {
      if (grip || s.climb || s.onShoulders || s.ride) return false
      clearance = base + Math.max(stepHeight, s.jump || 0)
      if (!loadAt(s.x, s.z, clearance, base + standingHeight, wide)) return false
    } else if (!obstacle(s.x, s.z, true, clearance)) return false
    let positions = floorPositions(people, base)
    // The sofa can push us across its own footprint, but never through
    // the chair by the desk. Check the way as it was before it opened.
    const folded = hasStairs && s.stairStep === flatStep && s.sleepers && flatRoom(s.x, s.z) === 'computer'
      ? { ...s, sleepers: 0 } : null
    const displaced = p => p.seatYaw == null && stairBlocked(p.x, p.z, s) && !stairBlocked(p.x, p.z, folded)
    const pullout = folded && displaced(s)
    const reachable = (from, x, z, r) => {
      // A load can arrive at the far side of a thin gate or railing.
      // The sidestep has to stay on this side of it.
      if (loadAt) {
        if (obstacle(x, z, false, clearance)) return false
        for (let t = .04; t < r; t += .04) {
          const a = from.x + (x - from.x) * t / r, b = from.z + (z - from.z) * t / r
          if (obstacle(a, b, true, clearance, s.sunUpper, s.stairStep, small) ||
              waterAt(a, b) || Math.abs(surface(a, b) - base) > .4) return false
        }
      }
      if (!pullout) return true
      if (flatRoom(x, z) !== 'computer') return false
      for (let a = .02; a < r; a += .02) {
        if (stairBlocked(from.x + (x - from.x) * a / r, from.z + (z - from.z) * a / r, folded)) return false
      }
      return true
    }
    // Prefer the nearest clear place. If the room is packed, get out of
    // the furniture where there is the most space between people.
    const directions = pullout ? 60 : 20
    const find = from => {
      let best = -1, spot
      for (let r = .04; r < 1.4; r += .05) {
        for (let i = 0; i < directions; i++) {
          const angle = i * 2 * Math.PI / directions
          const x = from.x + r * Math.sin(angle), z = from.z - r * Math.cos(angle)
          const space = gap(positions, x, z)
          if (space <= best || loadAt?.(x, z, clearance, base + standingHeight) ||
              obstacle(x, z, true, clearance) || waterAt(x, z) ||
              Math.abs(surface(x, z) - base) > .4 || !sameRoom(x, z) || !reachable(from, x, z, r)) continue
          best = space
          spot = { x, z }
          if (best >= .6) return spot
        }
      }
      return spot
    }
    // Two people may need to move before either new position arrives.
    // Reserve the same places in the same order from their reported poses.
    let from = s
    if (pullout && positions.some(displaced)) {
      from = { x: roundPose(s.x), z: roundPose(s.z) }
      const moving = people.map(p => p.told ?? p).filter(p => positions.includes(p) && displaced(p))
      positions = positions.filter(p => !displaced(p))
      moving.push(from)
      moving.sort((a, b) => a.x - b.x || a.z - b.z)
      for (const p of moving) {
        if (p === from) break
        const next = find(p)
        if (next) positions.push(next)
      }
    }
    const spot = find(from)
    if (spot) Object.assign(s, spot)
    return !!spot
  }
  // Where there is no room for a body between two roofs, their rims carry it.
  function rims(x, z, feet) {
    let level = -Infinity
    for (let i = 0; i < 16; i++) {
      const u = Math.sin(i * Math.PI / 8), w = Math.cos(i * Math.PI / 8)
      if (!obstacle(x + 0.45 * u, z + 0.45 * w)) return -Infinity
      level = Math.max(level, roof.height(x + 0.42 * u, z + 0.42 * w, false, feet))
    }
    return level
  }
  reset()
  return {
    reelTo, get reeling() { return !!reel },
    start, savedStep, beside, standOnRoof, reset, jump, lift, step, stop, surface, refreshWater, seatAction, toggleSeat, barAction, useBar, openWindow, stepTo, scale,
    edgeBelow, climbDown, canPull, takeRope, roomBeside, takeHand,
    // The highest place to stand over a point that is not above y.
    floor: standAt,
    // What a foot finds there, for somebody whose soles are at the height y.
    footing: (x, z, y) => Math.max(surface(x, z), paving(x, z, y)),
    rest: seat => toggleSeat(undefined, seat),
    bike: { level: (x, z) => baseSurface(x, z), stops: stopsBike, step: stepHeight },
    // A sled under the player goes by the same walls, steps and roofs.
    sled: { stops: stopsSled, carry: carrySled, level: (x, z) => Math.max(supportSurface(x, z), Number.isFinite(roofY) ? roof?.height(x, z, false, roofY + .5) ?? -Infinity : -Infinity), thick: (x, z) => Number.isFinite(roofY) ? 0 : brush(x, z, 0),
      ice(x, z) { const ice = iceAt(x, z); return Number.isFinite(ice) && baseSurface(x, z) <= ice + .01 } },
    // People stand a little beside a stone, too. A thing falls past it.
    soil: (x, z) => supportSurface(x, z, true),
    throwSurface,
    snowGround, snowTop, snowDepth,
    room,
    // Turned a little to one side, it finds a free spot next to another one. `far` is how far ahead.
    dropPoint(turn = 0, far = s.seat ? 1.6 : 1.2) {
      const base = s.seat ? surface(s.seat.exit.x, s.seat.exit.z) : surface(s.x, s.z)
      let point
      // An arm reaches over whatever lies there.
      reaching = true
      // Walk the short segment so a drop cannot pass through a wall or counter.
      const steps = Math.max(1, Math.round(far / .2))
      for (let i = 1; i <= steps; i++) {
        const x = s.x - Math.sin(s.yaw + turn) * i * far / steps, z = s.z - Math.cos(s.yaw + turn) * i * far / steps
        const y = Number.isFinite(roofY) ? roofs(x, z, roofY + .5, undefined, true) : throwSurface(x, z)
        if (!Number.isFinite(y) || Math.abs(y - base) > .45 ||
            obstacle(x, z, true, y + .1) || (waterAt(x, z) && !s.onIce)) {
          // From a bench, reach past its own edge first.
          if (s.seat && !point) continue
          break
        }
        point = { x, y, z }
      }
      reaching = false
      // The road can be several centimetres above the ground used by
      // the throw. Check the final spot once, after clearing the walls.
      if (point && !Number.isFinite(roofY)) {
        const top = paving(point.x, point.z, point.y)
        if (top > base + .45) return
        point.y = Math.max(point.y, top)
      }
      return point
    },
    // Thin boards and overhead sheets are in these two grids. Their bounds
    // include half a metre of padding, enough to refine a nearby flight step.
    nearPanel(x, z) {
      const key = cell(x) * 256 + cell(z)
      const close = b => x >= b.west && x <= b.east && z >= b.north && z <= b.south
      return grid.get(key)?.some(close) || hanging.get(key)?.some(close)
    },
    // The way of anything thrown: walls, and roofs from above or ceilings from below. `faces`
    // says that it also meets whatever is drawn.
    snowBlocked(x, y, z, faces) {
      if (hasStairs && throughWindow(x, y, z, s)) return false
      if (movable?.inside(x, y, z)) return true
      const inside = room(x, y, z)
      if (inside) return y > inside.ceiling || !!obstacle(x, z, true, y, inside.upper, inside.step, small)
      // Only the roof itself is solid. Below eaves and porches there is air. Once the
      // faces are known, they tell about roofs and about the tops of fences.
      const top = roof?.height(x, z, true, y + .25) ?? -Infinity
      return !!obstacle(x, z, true, y, undefined, undefined, faces ? seen : small) || !faces && (y <= top && y > top - 0.25 || throwSurface(x, z) > y + 0.16)
    },
    // The same walls for things that can also land on a roof.
    wallAt(x, y, z, faces) {
      if (hasStairs && throughWindow(x, y, z, s)) return false
      const inside = room(x, y, z)
      return !!obstacle(x, z, true, y, inside?.upper, inside?.step, faces && !inside ? seen : small)
    },
    // The line of sight already cleared the actual shelves. Still check the
    // room, doors, partitions and walls, including those made of glass.
    shelfReach(point, eye, y) {
      const a = room(s.x, eye, s.z), b = room(point.x, y, point.z)
      if (!a || !b || a.name !== b.name) return false
      if (a.name !== 'market' && a.name !== 'sun' && a.name !== 'grocer' && !shops.some(shop => shop.name === a.name)) return false
      // The supermarket entrance rises gently to the sales floor.
      return (a.floor === b.floor || a.name === 'market') &&
        clearLine((x, h, z) => obstacle(x, z, true, h, a.upper, a.step, shelfRay), s, point, eye, y)
    },
    roofTop: (x, z) => roof?.height(x, z, true) ?? -Infinity,
    velocity: () => ({ x: vx, z: vz, up: vy }),
    get stride() { return stride },
    // How far the floor stands above the bare ground, and whether that is a
    // separate step or block. Footsteps use it to tell paving from grass.
    stand(x = s.x, z = s.z) {
      const level = baseSurface(x, z)
      return { level, raised: level - (terrain?.(x, z) ?? level), block: landingHeight(x, z) >= level - 0.001,
        ice: s.season === 3 && !Number.isFinite(roofY) && level <= iceAt(x, z) + .04,
        on: Number.isFinite(roofY) && x === s.x && z === s.z ? 'metal' : beneath?.(x, z) }
    },
    giveWay,
    waterAt,
    get gripsLeft() { return gripsLeft() },
    get climbing() { return !!grip || pulling || !!s.hang || !!s.climb },
    blockedAt: (x, z, y) => y < landingHeight(x, z) ? 'wall' : obstacle(x, z, true, y),
    // Carried along by the ice, or down a wet stone, with both feet still.
    get sliding() { return sliding },
    get iceSpeed() {
      return sliding && icy && s.season === 3 && !s.jump && !s.seat && !s.ride && !s.hang && !s.climb ? Math.hypot(vx, vz) : 0
    },
    // How the view tips while a sole shoots away.
    kick() {
      if (s.climb && !reduced) {
        const { sway, slipped } = s.climb, jerk = Math.max(0, slipped - 1) / .4
        // Tired arms begin to shake.
        const shake = Math.max(0, .3 - s.arms) * .02
        return { pitch: -.03 * jerk + shake * Math.sin(s.climb.age * 47), roll: -.014 * sway + .03 * jerk + shake * Math.sin(s.climb.age * 39) }
      }
      const tip = reduced ? 0 : stumble()
      return tip ? { pitch: -0.035 * tip, roll: 0.06 * slipSide * tip } : null
    },
    get tread() { return give },
    // On a roof, and not just on top of something low.
    get onRoof() { return Number.isFinite(roofY) && !s.jump && roofY > baseSurface(s.x, s.z) + 1.5 },
  }
}
