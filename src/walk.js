import { schoolId, stadiumObstacles } from './stadiumPlan.js'
import { schoolFrontObstacles } from './schoolFrontPlan.js'
import { seatTaken, walkers } from './partyPlayers.js'
import { shopId as marketId, shopBlocked, shopCoords, doorPlanes, inShop } from './marketPlan.js'
import { hatch, spans } from './pioneerGreen.js'
import { pionerskaya, streetObstacles } from './pionerskayaPlan.js'
import { molodyozhnaya, streetObstacles as youthObstacles } from './molodyozhnayaPlan.js'
import { yubileynaya, yubileynayaObstacles } from './yubileynayaPlan.js'
import { basin, potRings } from './fountainPlan.js'
import { novBuildings, yardFences } from './novYards.js'
import { churchBarriers, parishId } from './churchPlan.js'
import { eastPines } from './eastRidge.js'
import { bogTrunks, nearBog } from './volkovskoye.js'
import { bankClumps } from './marshAlders.js'
import { marshCrossing } from './railMarsh.js'
import { waterField } from './swimming.js'
import { crouchDrop, eyeSink, shoulderHeight, under } from './dive.js'
import { firm, slick } from './tread.js'
import { kioskId } from './fairPlan.js'
import { easternObstacles } from './novostroyekPlan.js'
import { pondObstacles, pondFences } from './forestPondPlan.js'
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
import { roadsideShop, townObstacles } from './novostroyekRoadPlan.js'
import { stationRoadsObstacles } from './stationRoadsPlan.js'
import { lakePlan, lanePlan, plotPlan, roadPlan, gardenFences, plotTrees, plotPosts } from './upperPlots.js'
import { lakeApproach } from './lakeRoad.js'
import { centralObstacles, iceLevel, onRink } from './centralPlan.js'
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
import { railStop, stopSign, returnSign, litterBin, railSigns, bendPriority, bendTrees, plotScreens, porch as bendPorch } from './railBendPlan.js'
import { vergeRail, spanFeet } from './crossingYard.js'
import { centreRoofs, centreFences, centrePlatforms, crossingPosts, waysideCross, gardenPoles } from './centrePlan.js'
import { signalFoot, wirePosts } from './railFootpath.js'
import { forkPosts } from './pondFork.js'
import { culvertInlet } from './shoreline.js'
import { northStand } from './northRoad.js'
import { lakeWood } from './lakeWoods.js'
import { hillTrees, gardenLamp } from './lookout.js'
import { trunks } from './forestPlan.js'
import {
  aboard, trainBlocked, trainSeat, depotObstacles, stationFloor, datum, deck,
  express, railPoint, railLocal, bearing,
} from './stationPlan.js'
import { cornerId, yardObstacles } from './stationYard.js'
import { newPlots, formerToiletsId, stationRails } from './railPlots.js'
import { gardenRoofs, gardenFences as stationFences, playYard, poleBases, tipper } from './stationGardens.js'
import { shopObstacles, shopId } from './shopPlan.js'
import { sunBlocked, sunFloor, sunCeiling, sunUpper, inSunShop, sill as sunSill, rise as sunRise } from './sunPlan.js'
import { eastObstacles } from './eastLayout.js'
import { westObstacles } from './westLayout.js'
import { beachPlan } from './beach.js'
import { addLandings } from './landings.js'
import { powerBoundary, powerDoorBlocked, powerObstacles, underPowerLintel } from './substationPlan.js'
import { findBed, findSeat } from './seating.js'
import { advancePull, barRows, findBar, hangFeet, startPull } from './pullUpBar.js'
import { restingPlaces } from './flatSeats.js'
import { throughWindow, useWindow } from './casements.js'
import { flatStep } from './flatPlan.js'
import { openShops, shopAt } from './openShops.js'
import { houseSeats, powerHouse } from './powerHousePlan.js'
import { towerId, towerObstacles } from './waterTowerPlan.js'
import { milkaId, milkaObstacles } from './milkaPlan.js'
import { grocerId, grocerBlocked, grocerCeiling, grocerFloor, inGrocer, onGrocerRoof } from './grocerPlan.js'
import { inTicketOffice, ticketBlocked, ticketCeiling, hallLevel, chairs } from './ticketPlan.js'
import { wingId } from './novostroyekPlan.js'
import { stairBay, inStairs, flatInterior, flatRoom, stairLocal, stairStep, stairBlocked, stairFloor, stairCeiling, stairFromHeight, rise as stairRise } from './stairPlan.js'
import { raining } from './conditions.js'
import { findGrip, handReach, pullUp } from './roofWalk.js'
import { holeAt } from './icePlan.js'
import { climbOn as climbRock, rockHold, rockSlide } from './rockClimb.js'
import { clamp } from './landscape.js'
import { hikeBlocked } from './hikePlan.js'
import { openGround } from './outskirts.js'
import { loversBlocked } from './loversRockPlan.js'
import { shoreBlocked } from './shoreRockPlan.js'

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

// The room between the middle of a body and a wall or the bark of a tree. Something small in the
// air needs next to none. Once the drawn faces are measured, those tell where the walls end that
// have no height of their own, and until then nothing flies over such a wall.
const body = { wall: 0.42, bark: 0.29 }, small = { wall: 0.03, bark: 0.09 }, seen = { ...small, faces: true }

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
  const height = 1.77 - drop - 0.15 * flatInterior(state) * Math.max(0, 1 - drop / crouchDrop) + state.bob - (state.sink ?? 0)
  // The lake bed is drawn right below the surface. Under water the view stays
  // just above it, behind the murk that covers the screen.
  const dive = under({ crouch: state.crouch, depth: state.immersion })
  return dive ? height + (0.1 + 0.4 * state.bob - height) * dive : height
}

// Boots hardly hold on ice. This is how fast they can change the speed there, in
// metres a second squared: a steady scrape, and more of it the wilder the slide.
const scrape = 2.4, scramble = 0.35
// What the weight of the body does on a slope, in the same units.
const weight = 9.8
// How long the soles find little hold after one of them has shot away, and how long the
// body takes to straighten up, in seconds.
const slipping = 0.4, recovery = 0.8
// The pace left in the middle of a thick bush: crouching, walking and running.
const pushing = { crouch: 0.6, walk: 0.9, run: 1.5 }
// The highest step that the runners of a sled still get over.
const sledStep = 0.3

// The world adds what only it knows: the height of the ice on a stream and how
// thick the bushes are, from 0 in the open to 1 in the middle of one. `tread` tells how the
// ground under the walker gives way, see tread.js.
export function walker(data, s, reduced, floor, terrain = floor, handrails = [], roof, { frozen = () => -Infinity, brush = () => 0, blocked: heavy = () => false, round, rests, beneath, face, soil = floor, tread, chance = Math.random } = {}) {
  const cell = (v) => Math.floor(v / 64)
  const grid = new Map()
  // Plans can supply a bare wall footprint, a height above the local
  // terrain (e.g. a fence on a hill), or an absolute top on a raised deck.
  function index(entry) {
    const { ring: p = entry, winter, stairWall, shopWall, height } = entry
    const top = height == null ? entry.top : (x, z) => (terrain?.(x, z) ?? 0) + height
    const xs = p.map((v) => v[0]),
      zs = p.map((v) => v[1])
    const west = Math.min(...xs) - 0.5,
      east = Math.max(...xs) + 0.5
    const north = Math.min(...zs) - 0.5,
      south = Math.max(...zs) + 0.5
    const shape = { west, east, north, south, p, winter, top, stairWall, shopWall }
    for (let x = cell(west); x <= cell(east); x++)
      for (let z = cell(north); z <= cell(south); z++) {
        const key = x * 256 + z
        if (!grid.has(key)) grid.set(key, [])
        grid.get(key).push(shape)
      }
  }
  const hasStairs = data.buildings.some(([id]) => id === wingId)
  const hasSun = data.buildings.some(([id]) => id === shopId)
  const hasMarket = data.buildings.some(([id]) => id === marketId)
  const hasStation = data.buildings.some(([id]) => id === 138473108)
  const hasGrocer = data.buildings.some(([id]) => id === grocerId)
  const shops = openShops.filter(shop => data.buildings.some(([id]) => id === shop.id))
  const underRoof = (x, z) => shops.some(shop => shop.inside(x, z))
  const shopCeiling = (x, z, feet) => shops.reduce((low, shop) => Math.min(low, shop.ceiling(x, z, feet)), Infinity)
  for (const [id, p] of data.buildings) {
    if (id === 883918073) {
      for (const post of spanFeet) index(post.ring)
      index({ ring: vergeRail.ring, height: .66 })
    }
    if (id === dormId) {
      const end = elevations(p, data.architecture?.[id]?.entrances ?? []).find(s => s.length < 16 && s.doors.length)
      if (end) index(dormPorch(end).ring)
    }
    if (id === parishId) for (const polygon of churchBarriers()) index(polygon)
    else if (id === wingId) index({ ring: p, stairWall: true })
    else if (shops.some(shop => shop.id === id)) index({ ring: shops.find(shop => shop.id === id).outline ?? p, shopWall: true })
    else if (id !== 138473108 && id !== 721857925 && !isShkolnayaHouse(id) && !isAlmazHouse(id) && !isGardenStreetHouse(id) && !isMiddleHome(id) && !isLadozhskayaHouse(id) && !isRedrawn(id) && id !== marketId && id !== shopId && id !== grocerId && id !== kioskId && id !== restHouseId && !cornerShops.has(id)) index(p)
  }
  if (hasStation) {
    for (const ring of shelterObstacles(railStop, stopSign)) index(ring)
    for (const { ring } of [...railSigns, returnSign, bendPriority]) index(ring)
    index({ ring: litterBin.ring, height: .73 })
    for (const { ring } of urns) index({ ring, height: .6 })
    for (const { ring } of plotScreens) index({ ring, height: 1.86 })
    index(bendPorch.ring)
    for (const item of laneObstacles) index(item)
    for (const ring of laneThings) index(ring)
    for (const ring of lakeThings) index(ring)
    for (const lot of [...plotPlan(data.buildings), ...lanePlan(data.buildings), ...roadPlan(data.buildings), ...lakePlan(data.buildings)]) index(lot.returns)
    for (const item of [...pondObstacles, ...gardens, ...novBuildings]) index(item.ring)
    for (const { ring, i } of [...gardenEdges, ...pondFences, ...yardFences(data)]) index({ ring, height: panelHeight(i) })
    for (const { ring, wire, height } of gardenFences) index({ ring, height: height ?? (wire ? 1.026 : 1.18) })
    for (const [hut] of cornerHuts) index(hut.ring)
    for (const { ring } of centreRoofs) index(ring)
    for (const { ring } of centreFences) index({ ring, height: 1.05 })
    for (const { stop, pole, bin } of centrePlatforms) {
      for (const ring of shelterObstacles(stop, pole)) index(ring)
      index({ ring: bin.ring, height: 0.76 })
    }
    for (const post of crossingPosts) index(post.ring)
    index(waysideCross.ring)
    for (const p of [
      ...easternObstacles(),
      ...centralObstacles(),
      basin,
      ...potRings,
      ...creekObstacles(),
      ...depotObstacles(),
      ...gardenObstacles(),
      ...(lakeApproach(data)?.obstacles || []),
    ])
      index(p)
    for (const [x, z] of [hatch, ...spans, signalFoot, ...wirePosts, ...forkPosts, ...bankClumps, ...plotTrees, ...plotPosts, ...gardenPoles]) {
      const r = x === hatch[0] ? 0.586 : x === signalFoot[0] ? 0.287 : 0.14
      index([
        [x - r, z - r],
        [x + r, z - r],
        [x + r, z + r],
        [x - r, z + r],
      ])
    }
  }
  if (data.roads)
    for (const [x, z, , r] of [...northStand(data.roads).trunks, ...bendTrees, ...lakeWood(data).stems.map((t) => [t.x, t.z, t.h, t.r])])
      index([
        [x - r, z - r],
        [x + r, z - r],
        [x + r, z + r],
        [x - r, z + r],
      ])
  for (const p of westObstacles(data)) index(p)
  for (const p of eastObstacles(data)) index(p)
  if (hasSun) for (const p of shopObstacles()) index(p)
  if (data.roads?.some(([, , , name]) => name === pionerskaya)) for (const item of streetObstacles()) index(item)
  if (data.buildings.some(([id]) => id === towerId)) for (const item of towerObstacles()) index(item)
  if (data.roads?.some(([, , , name]) => name === molodyozhnaya)) for (const item of youthObstacles()) index(item)
  if (data.roads?.some(([, , , name]) => name === yubileynaya)) for (const item of yubileynayaObstacles()) index(item)
  if (data.buildings.some(([id]) => id === schoolId))
    for (const barrier of [...stadiumObstacles(), ...schoolFrontObstacles()]) index(barrier)
  const seats = addLandings(data, terrain ?? (() => 0), (ring, top, winter) => index({ ring, top, winter }))
  if (shops.includes(powerHouse)) seats.push(...houseSeats)
  for (const item of litterObstacles(data)) index(item)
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
  if (data.buildings.some(([id]) => cornerShops.has(id))) for (const item of cornerObstacles()) index(item)
  if (data.buildings.some(([id]) => id === hallId)) for (const item of pineRoadObstacles(data)) index(item)
  if (data.buildings.some(([id]) => id === longHouses[0].id)) for (const item of southObstacles(data)) index(item)
  if (data.buildings.some(([id]) => id === roadsideShop)) for (const item of townObstacles(data)) index(item)
  for (const item of stationRoadsObstacles(data)) index(item)
  if (data.buildings.some(([id]) => id === 223392936)) {
    for (const { ring } of newPlots) index(ring)
    for (const { ring } of gardenRoofs) index(ring)
    for (const { ring, boards } of stationFences) index({ ring, height: boards ? 1.28 : 1.25 })
    for (const { ring } of playYard) index(ring)
    for (const { ring } of poleBases) index(ring)
    index(tipper.ring)
  }
  const beach = beachPlan(data.beach, culvertInlet(data))
  const bars = data.beach ? barRows(terrain ?? (() => 0)) : []
  for (const p of beach.obstacles) index(p)
  for (const ring of beach.nets) index({ ring, winter: false })
  const powerFence = powerBoundary(data)
  if (powerFence) for (const ring of powerObstacles(data, powerFence)) index(ring)
  if (data.buildings.some(([id]) => id === 23155802)) for (const p of squareObstacles()) index(p)
  const waterAt = waterField(data.lakes)

  // The camera and the movement solver must agree about what is underfoot.
  let roofY = -Infinity, grip = null, crag = null, climbed = 0, kicked = false
  function iceAt(x, z) {
    if (s.season !== 3) return -Infinity
    return waterAt(x, z)?.level ?? (hasStation && onRink(x, z) ? iceLevel : frozen(x, z))
  }
  function supportSurface(x, z, bare) {
    return Math.max(baseSurface(x, z, bare), waterAt(x, z)?.level ?? iceAt(x, z))
  }
  function surface(x, z) {
    if (s.seat && x === s.x && z === s.z) return s.seat.y
    const base = supportSurface(x, z)
    return x === s.x && z === s.z ? Math.max(base, roofY) : base
  }
  // `bare` leaves out the logs, stones and slabs that lie on the ground.
  function baseSurface(x, z, bare) {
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
    return bare ? ground : Math.max(ground, landingHeight(x, z))
  }
  // The room around something in the air. Its height picks the storey, so
  // friends on different floors agree on where it lands.
  function room(x, y, z) {
    const at = (name, floor, ceiling, more) => y > floor - 0.3 && y < ceiling + 0.4 ? { name, floor, ceiling, ...more } : undefined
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
  function landingHeight(x, z) {
    let height = -Infinity
    const shapes = grid.get(cell(x) * 256 + cell(z))
    if (shapes) for (const b of shapes) {
      if (!b.top || x < b.west || x > b.east || z < b.north || z > b.south) continue
      if (b.winter != null && b.winter !== (s.season === 3)) continue
      // A foot can still catch an edge just past the player's centre.
      if (inside(b.p, x, z) || nearWall(b.p, x, z, 0.13)) height = Math.max(height, b.top(x, z))
    }
    return height
  }

  // Trunks, posts and anthills are round. Whoever is inside one, after a jump from
  // another place, can still walk out of it, and what is above its top goes past.
  function against(x, z, moving, clearance, size) {
    const own = moving && size === body, wide = size.bark - body.bark - (own ? 0.06 : 0)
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
      for (const p of friends) if (!p.onShoulders && Math.abs(p.y - ground) < 1) past(p.x, p.z, 0.5, true)
    }
  }

  function obstacle(x, z, moving = false, clearance = -Infinity, upper = s.sunUpper, step = s.stairStep, size = body) {
    // Somebody who is in something already may walk out of it.
    const own = moving && size === body
    // Nobody jumps over a cow or the stuck car.
    if (heavy(x, z, size.faces) && !(own && heavy(s.x, s.z)) && clearance < baseSurface(x, z) + (size === body ? 2 : 1.4)) return 'wall'
    if (s.event === 'new-year' && (x - firX) ** 2 + (z - firZ) ** 2 < firSite.radius ** 2 &&
        (!own || (s.x - firX) ** 2 + (s.z - firZ) ** 2 >= firSite.radius ** 2)) return 'tree'
    const aboveBay = moving && roof && clearance >= stairBay.sill + 15.3
    if (hasStairs && !aboveBay && stairBlocked(x, z, s, step)) return 'wall'
    // Small things fly over a train and a shop.
    const y = size === body ? -Infinity : clearance
    if (hasStation && (y < datum + deck + 2.65 && trainBlocked(x, z) || y < hallLevel + 4.8 && ticketBlocked(x, z, s))) return 'wall'
    if (hasSun && y < sunSill + 7.2 && sunBlocked(x, z, s, upper)) return 'wall'
    if (hasGrocer && !(moving && roof && onGrocerRoof(clearance)) && grocerBlocked(x, z, s, y)) return 'wall'
    const below = shop => !(moving && roof && shop.over(clearance))
    if (shops.some(shop => below(shop) && shop.blocked(x, z, s))) return 'wall'
    if (hasMarket && shopBlocked(x, z, s) && y < baseSurface(x, z) + 5.5) return 'wall'
    if (powerFence && powerDoorBlocked(x, z, s) && y < baseSurface(x, z) + 3) return 'wall'
    if (!size.faces && marshCrossing(x, z) === 'rail') return 'wall'
    if (x > 1570 && x < 1596 && z > 442 && z < 474)
      for (const [a, b, , r] of eastPines) if ((x - a) ** 2 + (z - b) ** 2 < (r + size.bark) ** 2) return 'tree'
    if (nearBog(x, z))
      for (const [a, b, , r] of bogTrunks) if ((x - a) ** 2 + (z - b) ** 2 < (r + size.bark) ** 2) return 'tree'
    if (!openGround(x, z)) return 'edge'
    if (against(x, z, moving, clearance, size)) return 'tree'
    if (hikeBlocked(x, z) || loversBlocked(x, z) || shoreBlocked(x, z)) return 'tree'
    if (x > 1105 && x < 1145 && z > 141 && z < 167)
      for (const [a, b, r] of trunks) if ((x - a) ** 2 + (z - b) ** 2 < (r + size.bark) ** 2) return 'tree'
    if (
      (x - gardenLamp[0]) ** 2 + (z - gardenLamp[1]) ** 2 < 0.4 ** 2 ||
      (x - 1228.36) ** 2 + (z - 9.03) ** 2 < 0.36 ** 2
    )
      return 'wall'
    if (x > 1061 && x < 1119 && z > -55 && z < -5)
      for (const [a, b, , r] of hillTrees) if ((x - a) ** 2 + (z - b) ** 2 < (r + size.bark) ** 2) return 'tree'
    const test = grid.get(cell(x) * 256 + cell(z))
    if (!test) return
    for (const b of test) {
      if (x < b.west || x > b.east || z < b.north || z > b.south) continue
      if (moving && b.top) continue
      if (b.stairWall && !aboveBay) {
        const p = stairLocal(x, z)
        if (inStairs(x, z) || (p && p[1] >= 0 && Math.abs(p[0]) < 1.5)) continue
      }
      if (b.shopWall && shops.some(shop => below(shop) && shop.beside(x, z))) continue
      // If a hut or the net appears around us, allow an exit. Resume
      // normal blocking as soon as we leave its collision margin.
      if (b.winter != null && (b.winter !== (s.season === 3) ||
          (own && (inside(b.p, s.x, s.z) || nearWall(b.p, s.x, s.z))))) continue
      const within = inside(b.p, x, z)
      const edge = within ? null : wallPoint(b.p, x, z, size.wall)
      if (!within && !edge) continue
      // After a fall or a ride the player's centre can be inside the margin.
      // Let them get away from there without catching on the wall.
      if (own && edge && !inside(b.p, s.x, s.z) && nearWall(b.p, s.x, s.z) &&
        (x - s.x) * (x - edge.x) + (z - s.z) * (z - edge.z) >= 0) continue
      if (moving && roof) {
        // Check the wall itself, even inside the player's collision margin.
        // An entrance canopy never grants access to the wall behind it.
        const cap = roof.height(edge?.x ?? x, edge?.z ?? z, true)
        if (Number.isFinite(cap) ? cap <= clearance : size.faces) continue
      }
      return 'wall'
    }
  }
  // Place a marker at the nearest usable point when a click lands on a roof.
  function start(x, z, max = 25, upper = false, allowWater = false, step = 0) {
    const blocked = (a, b) => obstacle(a, b, false, -Infinity, upper, step) ||
      (!allowWater && waterAt(a, b) ? 'water' : undefined)
    const hit = blocked(x, z)
    if (!hit) return { x, z }
    if (hit === 'edge') return { error: 'Choose a spot inside the outlined area' }
    for (let r = 1; r <= max; r += r < 12 ? 1 : 2) {
      for (let i = 0; i < 32; i++) {
        const a = (i * Math.PI) / 16,
          X = x + r * Math.sin(a),
          Z = z - r * Math.cos(a)
        if (!blocked(X, Z)) return { x: X, z: Z, offset: r }
      }
    }
    return {
      error: hit === 'water' ? 'Choose a spot closer to shore' : 'Choose open ground near the building',
    }
  }

  // Meet facing one another, a few steps apart. Test the intervening
  // space as well so the nearest available spot isn't behind a wall.
  function beside(p, others = [], slot = 1) {
    const free = (x, z) => others.every(o => o === p || Math.hypot(o.x - x, o.z - z) > 0.94)
    const spread = slot === 2 ? -1 : slot === 3 ? 1 : 0
    if (hasStation && p.seatYaw != null && aboard(p.x, p.z)) {
      const [u] = railLocal(p.x, p.z)
      for (const offset of [spread * 1.2, 0, 1.2, -1.2, 2.4, -2.4]) {
        const [x, z] = railPoint(u + offset, express.w)
        if (free(x, z) && aboard(x, z) && !obstacle(x, z)) return { x, z, upper: false, roof: false }
      }
    }
    const insideOffice = hasStation && inTicketOffice(p.x, p.z)
    if (insideOffice && p.seatYaw != null) {
      const x = p.x - Math.sin(p.seatYaw), z = p.z - Math.cos(p.seatYaw)
      if (free(x, z) && !obstacle(x, z) && inTicketOffice(x, z)) return { x, z, upper: false, roof: false }
    }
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
    const onTop = p.roof && roof && Math.abs(roof.height(p.x, p.z, false, p.y + 0.25) - p.y) < 0.25
    const stair = hasStairs && !onTop && inStairs(p.x, p.z)
    const step = stair ? stairFromHeight(p.x, p.z, p.y) : 0
    const height = (x, z) => {
      if (onTop) return roof.height(x, z, false, p.y + 1.18)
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
    const sits = p.seatYaw != null && !onTop
    // Deep water is no barrier under the ice, but nobody arrives on a small hole.
    const deep = (x, z) => s.season !== 3 && waterAt(x, z)?.depth >= .9, spot = (x, z) => free(x, z) && !(s.season === 3 && holeAt(x, z, .5))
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
    if (stair) return { x: p.x, z: p.z, stairStep: step }
    // Tight corners and narrow ledges may have no unobstructed radial path.
    for (let r = 1; r < 12; r++)
      for (let i = 0; i < 16; i++) {
        const a = p.yaw + (i * Math.PI) / 8,
          x = p.x - r * Math.sin(a),
          z = p.z - r * Math.cos(a)
        if (spot(x, z) && !obstacle(x, z, false, -Infinity, upper)) return { x, z, upper }
      }
    return start(p.x, p.z, 110, upper, true)
  }
  // On the roof at this height, or else on the highest one.
  function standOnRoof(at) {
    const y = roof?.height(s.x, s.z, false, Number.isFinite(at) ? at + 0.1 : Infinity)
    if (Number.isFinite(y)) roofY = y
  }

  // Metres and seconds. The free jump peaks at 1.48 m after 0.4 s.
  // Low props use a short assisted hop. Roof edges use the hands at the apex.
  const gravity = 18.5, impulse = 7.4, maxReach = 2.05, stepHeight = 0.37
  let vx = 0, vz = 0, vy = 0, stride = 0, stepOffset = 0
  let grace = 0, queued = 0, reach = -Infinity
  let shortHop = false, pulling = false
  // Keep the rider's height in s.jump so headroom, roof edges, camera and
  // network poses all use the same feet. Only a jump can catch shoulders.
  let liftAge = -1, earlyJump = 0, takeoffYaw = 0, baseSlot
  // Standing on shoulders in a lake is not touching the water's surface.
  const footing = 0.015
  let mates = [], sunk = 0, plunge = 0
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
  let give = firm, feltX, feltZ, feltSeason, feltWeather, fallX = 0, fallZ = 0
  // The share of the usual pace, how deep standing feet have settled, the extra depth of a
  // landing, and the time since a sole shot away with the side it went to.
  let share = 1, mire = 0, landed = 0, slipAge = -1, slipSide = 1
  const felt = () => s.x === feltX && s.z === feltZ && s.season === feltSeason && s.weather === feltWeather
  // The slope of the land itself. Benches and steps are no slope.
  const land = (x, z) => Math.max(floor?.(x, z) ?? 0, waterAt(x, z)?.level ?? -Infinity)
  function feel(ground) {
    feltX = s.x
    feltZ = s.z
    feltSeason = s.season
    feltWeather = s.weather
    const off = !tread || Number.isFinite(roofY) || s.onShoulders || s.swimming || icy
    give = off ? firm : tread()
    fallX = fallZ = 0
    // Whoever is on a bridge does not feel the bank under it.
    if (off || ground > land(s.x, s.z) + 0.1) return
    const reach = 0.3
    fallX = (land(s.x - reach, s.z) - land(s.x + reach, s.z)) / (2 * reach)
    fallZ = (land(s.x, s.z - reach) - land(s.x, s.z + reach)) / (2 * reach)
  }
  // Loose stones, sand and wet grass only give way under a runner. The firmer the ground, the
  // better it holds a walker. On anything slippery both slide.
  const grips = pace => give.hold < slick || give.hold === Infinity ? give.hold : give.hold * (1 + (give.hold / slick - 1) * clamp((6 - pace) / 2, 0, 1))
  // Water carries part of the weight.
  const depthOf = () => s.jump ? 0 : give.sink * Math.max(0, 1 - 2 * s.immersion)
  const settled = () => !tread || (felt() && slipAge < 0 && !landed && mire === give.mire && Math.abs(s.sink - depthOf() - mire) < 0.001)

  function stop() {
    pulling = sliding = false
    vx = vz = stepOffset = s.swimPace = s.bob = 0
    slipAge = -1
    footPhase = startPhase
    queued = grace = 0
  }
  function reset() {
    stop()
    s.seat = s.seatMotion = s.hang = null
    s.crouch = s.jump = vy = stride = 0
    s.sink = mire = landed = 0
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
    grip = crag = null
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
    vy = impulse * give.spring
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
  function nearBase(friend, ground, radius) {
    return friend && !friend.jumping && !friend.onShoulders && !friend.climbing && friend.seatYaw == null &&
      Math.abs(friend.y - ground) <= stepHeight &&
      Math.hypot(s.x - friend.x, s.z - friend.z) <= radius
  }
  function shoulders(friend, feet, ground, t, idle) {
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
      baseSlot = friend.slot
      s.onShoulders = true
    }
    liftAge = low ? -1 : Math.max(0, liftAge + t)
    s.jump = feet + clamp(top - feet, -6 * t, 6 * t) - ground
    sunk = lake ? Math.max(0, -height) / eyeSink : 0
    // Nobody can see the shoulders in a lake, or keep still on them. Drift
    // along with the friend unless walking off.
    const dx = friend.x - s.x, dz = friend.z - s.z, away = Math.hypot(dx, dz)
    if (lake && idle && away) {
      const k = Math.min(1, 3.4 * t / away)
      s.x += dx * k
      s.z += dz * k
    }
  }
  // A swimmer has nothing to jump from, so in the water a jump beside a friend
  // who has ducked under climbs onto their shoulders.
  function lift() {
    if (s.jump || vy || !(s.swimming || s.wading)) return
    const ground = surface(s.x, s.z)
    return mates.find(p => afloat(p) && p.crouch >= 0.55 && nearBase(p, ground, 1.6) &&
      !mates.some(q => q.onShoulders && Math.hypot(q.x - p.x, q.z - p.z) < 0.5))
  }
  function climbOn(friend) {
    glide(0.35, () => {
      stop()
      vy = 0
      baseSlot = friend.slot
      liftAge = -1
      sunk = Math.max(0, -shoulderHeight(friend)) / eyeSink
      s.onShoulders = true
      s.jump = footing
      s.x = friend.x
      s.z = friend.z
    })
  }
  function seatAction(other) {
    if (grip || s.hang || vy || s.onShoulders) return
    if (Number.isFinite(roofY)) return findSeat(seats.filter(row => row.roof), s, (x, z) => roof.height(x, z), (x, z) => !Number.isFinite(roof.height(x, z)), other)
    if (hasStation && aboard(s.x, s.z)) return trainSeat(s, other)
    let rows = rests ? seats.concat(rests(s.x, s.z)) : seats
    if (hasStation && inTicketOffice(s.x, s.z)) {
      // At the corner the adjacent row can be closer than the chair in front.
      const sx = Math.sin(s.yaw), cz = Math.cos(s.yaw)
      rows = chairs.filter(c => {
        const dx = s.x - c.x, dz = s.z - c.z
        return dx * sx + dz * cz > 0.55 * Math.hypot(dx, dz) &&
          !seatTaken(other, c.x, c.z)
      })
    }
    const blocked = (x, z) => obstacle(x, z) || (waterAt(x, z) && !s.onIce)
    const flat = hasStairs && restingPlaces(s)
    if (flat) return findBed(flat.beds, s, blocked, other) ?? findSeat(flat.couches, s, surface, blocked, other)
    return findSeat(rows, s, surface, blocked, other)
  }
  // Move the walker at once and let the camera catch up.
  function glide(time, change) {
    const { x, z, yaw, pitch } = s
    const eye = surface(x, z) + s.jump + eyeHeight(s)
    change()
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
  function openWindow() {
    if (!hasStairs) return false
    return useWindow(s, (x, z) => !obstacle(x, z), spot => glide(0.42, () => {
      stop()
      s.x = spot.x
      s.z = spot.z
    }))
  }
  function toggleSeat(other, seat = s.seat ? null : seatAction(other)) {
    if (seat === undefined) return false
    const destination = seat || s.seat.exit
    const { stairStep } = s, level = roofY
    glide((seat || s.seat).lying ? 0.85 : 0.42, () => {
      reset()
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
        if (destination.yaw != null) s.yaw = destination.yaw
        if (destination.pitch != null) s.pitch = destination.pitch
      }
    })
    if (seat?.snow && s.seatMotion) s.seatMotion.fall = true
    return true
  }
  function barAction(other) {
    if (!bars.length || grip || vy || s.onShoulders || Number.isFinite(roofY)) return
    return findBar(bars, s, surface, other)
  }
  function hangOn(hang) {
    s.jump = Math.max(0, hangFeet(hang) - surface(s.x, s.z))
    s.crouch = hang.crouch
  }
  // Take hold of the bar, or pull up when already hanging from it.
  function useBar(other) {
    if (s.hang) {
      startPull(s.hang)
      return true
    }
    const hang = barAction(other)
    if (!hang) return false
    glide(0.4, () => {
      reset()
      s.x = hang.x
      s.z = hang.z
      s.yaw = hang.yaw
      s.pitch = 0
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
  function jump() {
    if (s.seat) return toggleSeat()
    if (s.hang) return letGo()
    refreshWater()
    // Going up, it is a quick reach for a higher hold. Otherwise it is a push off from the rock.
    if (crag) return crag.into > 0.2 ? void (crag.lunge = 0.4) : leaveRock(true)
    if (grip) return
    const friend = lift()
    if (friend) return climbOn(friend)
    if (s.swimming) return
    if (s.onShoulders || (!s.jump && !vy) || grace > 0) launch(surface(s.x, s.z) + s.jump)
    else if (vy <= 0) queued = 0.15
  }
  // Bare rock that is too high to jump on is climbed with the hands.
  const rock = {
    level: face ? (x, z) => Math.max(supportSurface(x, z), face(x, z)) : supportSurface,
    floor: supportSurface,
    stone: (x, z) => beneath?.(x, z) === 'stone' || !!face && face(x, z) > supportSurface(x, z) + 0.2,
    open: (x, z, y) => !obstacle(x, z, true, y + stepHeight) && !(roof?.height(x, z) > y + stepHeight),
  }
  // Push off from the face, or simply let go of it.
  function leaveRock(push) {
    kicked = push
    if (push) {
      vx = -2.6 * crag.dx
      vz = -2.6 * crag.dz
      vy = 2.4
    } else vx = vz = vy = 0
    crag = null
    reach = roofY = -Infinity
    grace = queued = footPhase = 0
    shortHop = false
  }
  function onRock(dt, right, back, run, crouch, onFootfall) {
    if (crouch) return leaveRock(false)
    const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), size = Math.max(1, Math.hypot(right, back))
    const slick = raining(s.weather) || s.season === 3
    while (dt > 1e-9 && crag) {
      const t = Math.min(1 / 120, dt)
      // Looking at the rock, forward is up and sideways is along it, however the face turns.
      const looks = -sy * crag.dx - cy * crag.dz > 0.35
      const axisX = (cy * right + sy * back) / size, axisZ = (-sy * right + cy * back) / size
      const into = crag.into = looks ? -back / size : axisX * crag.dx + axisZ * crag.dz, along = looks ? right / size : -axisX * crag.dz + axisZ * crag.dx
      dt -= t
      const at = climbRock(crag, rock, s.x, s.z, t, Math.abs(into) < 0.2 ? 0 : into, Math.abs(along) < 0.2 ? 0 : along, { slick, quick: run, chance })
      s.x = at.x
      s.z = at.z
      const ground = surface(at.x, at.z)
      s.jump = at.end === 'stand' ? 0 : Math.max(0, at.y - ground)
      crag.sound += at.moved
      if (crag.slipped || crag.sound > 0.55) {
        onFootfall?.(crag.slipped ? 4 : 1.6, !!crag.slipped)
        crag.sound = 0
        crag.slipped = false
      }
      if (!reduced) s.bob = 0.018 * Math.sin(crag.y * 5.5) - 0.05 * Math.min(1, crag.slide * 4 + crag.fall * 0.3)
      if (at.end) {
        // The next ledge or block comes to hand without another jump.
        climbed = into > 0 ? 2.5 : 0
        leaveRock(false)
        stepOffset = 0
      }
    }
    updateWater(surface(s.x, s.z))
  }
  // What stops a sled whose runners are at the height `y`, with somebody on it.
  function stopsSled(x, z, y) {
    const head = y + 1.35
    if (obstacle(x, z, true, y + sledStep)) return true
    if (hasStation && (aboard(x, z) || head > ticketCeiling(x, z))) return true
    if (hasSun && head > sunCeiling(x, z, s.sunUpper, y)) return true
    if (hasGrocer && head > grocerCeiling(x, z, y)) return true
    if (hasStairs && !Number.isFinite(roofY) && head > stairCeiling(x, z, s.stairStep)) return true
    const cover = roof?.height(x, z) ?? -Infinity
    return head > shopCeiling(x, z, y) || cover > y + sledStep && cover < head || supportSurface(x, z) > y + sledStep
  }
  // Move along with it, and say how high the ground is there.
  function carrySled(x, z, y) {
    if (stopsSled(x, z, y)) return
    const cover = roof?.height(x, z) ?? -Infinity, base = supportSurface(x, z), support = cover <= y + sledStep && cover > base ? cover : -Infinity
    s.x = x
    s.z = z
    roofY = support
    if (hasStairs && !Number.isFinite(support)) s.stairStep = stairStep(x, z, s.stairStep)
    if (hasSun && (s.sunUpper || inSunShop(x, z))) s.sunUpper = sunUpper(x, z, s.sunUpper)
    return Math.max(base, support)
  }
  function canStand(ground) {
    const feet = ground + s.jump
    if (roof?.lid(s.x, s.z, feet + 0.01) < feet + standingHeight) return false
    if (hasStairs && !Number.isFinite(roofY) && stairCeiling(s.x, s.z, s.stairStep) < feet + standingHeight) return false
    if (hasStation && ticketCeiling(s.x, s.z) < feet + standingHeight) return false
    if (hasSun && sunCeiling(s.x, s.z, s.sunUpper, feet) < feet + 1.89) return false
    if (hasGrocer && grocerCeiling(s.x, s.z, feet) < feet + standingHeight) return false
    if (shopCeiling(s.x, s.z, feet) < feet + standingHeight) return false
    if (hasMarket && s.jump > 0.25 && underLintel()) return false
    if (powerFence && s.jump > 0.32 && underPowerLintel(s.x, s.z)) return false
    return true
  }
  function underLintel() {
    const p = shopCoords(s.x, s.z)
    return p && p[0] > 0 && p[0] < 3.25 && doorPlanes.some((d) => Math.abs(p[1] - d) < 0.36)
  }
  function step(dt, right, back, run, onFootfall, crouch = false, others) {
    const seasonChanged = sampledSeason !== s.season
    let changed = refreshWater()
    if (seasonChanged) {
      if (s.seat?.winter != null && s.seat.winter !== (s.season === 3)) toggleSeat()
      if (grip && !Number.isFinite(roof.height(grip.x + grip.dx, grip.z + grip.dz))) grip = null
      if (Number.isFinite(roofY) && !Number.isFinite(roof.height(s.x, s.z))) {
        s.jump += Math.max(0, roofY - baseSurface(s.x, s.z))
        roofY = -Infinity
      }
    }
    if (s.seatMotion) {
      s.seatMotion.remaining -= dt / s.seatMotion.time
      if (s.seatMotion.remaining <= 0) s.seatMotion = null
      changed = true
    }
    if (s.seat) {
      // In the snow the arms and legs go from side to side, and a step gets up.
      if (s.seat.snow) s.aside = right
      if (s.seat.snow ? Math.abs(back) < 0.5 : Math.hypot(right, back) < 0.1) return changed
      toggleSeat()
    }
    if (s.hang) {
      if (Math.hypot(right, back) < 0.1 && !crouch) {
        if (advancePull(s.hang, dt)) {
          hangOn(s.hang)
          changed = true
        }
        return changed
      }
      letGo()
    }
    if (crag) {
      // The hands finish their reach after the body has stopped.
      if (!right && !back && !crouch && !crag.slide && !crag.fall && (crag.still += dt) > 0.35) return changed
      if (right || back) crag.still = 0
      else crag.into = 0
      onRock(dt, right, back, run, crouch, onFootfall)
      return true
    }
    const friends = mates = walkers(others)
    const duck = crouch || plunge > 0
    if (!grip && !right && !back && !vx && !vz && !vy && !s.jump && !s.bob && !stepOffset && settled() &&
        (reduced || (!s.immersion && !s.swimming && !s.wading)) &&
        (s.crouch === (duck ? crouchDrop : 0) || (!duck && !canStand(surface(s.x, s.z))))) return changed
    let ground = surface(s.x, s.z)
    const norm = Math.max(1, Math.hypot(right, back))
    const cx = Math.cos(s.yaw),
      sx = Math.sin(s.yaw)
    const axisX = (cx * right + sx * back) / norm,
      axisZ = (-sx * right + cx * back) / norm
    // Even ticks: a sliver left over at the end would cost as much as a whole one.
    const ticks = Math.ceil(dt * 120 - 0.1), t = dt / ticks
    for (let i = 0; i < ticks; i++) {
      grace = Math.max(0, grace - t)
      queued = Math.max(0, queued - t)
      plunge = Math.max(0, plunge - t)
      stuck -= t
      stretch = Math.min(stepHeight, stretch + 4.5 * t)
      const target = crouch || plunge ? crouchDrop : 0
      const low = target > 0 || s.crouch > 0
      const stairs = hasStairs && !Number.isFinite(roofY) && inStairs(s.x, s.z)
      if (earlyJump) {
        const friend = friends.find(p => p.slot === baseSlot)
        if (vy <= 0 || shortHop || !nearBase(friend, ground, 0.85)) earlyJump = 0
        else if (friend.crouch < 0.55) boost(earlyJump - anticipation)
        else earlyJump = Math.max(0, earlyJump - t)
      }
      if (s.flip) {
        s.flip += t / 0.88
        if (s.flip >= 1) s.flip = 0
      }
      const inside = stairs ? flatInterior(s) : 0
      const landSpeed = low || s.onShoulders ? 1.85 - 0.65 * inside :
        stairs ? (run ? 3.8 : 2.35 - 0.75 * inside) : run ? 8 : 3.8
      const thick = Number.isFinite(roofY) || s.onShoulders ? 0 : brush(s.x, s.z, s.jump)
      // Uphill in sand or snow every step slides back a little, and on wet moss a lot.
      const uphill = clamp(-axisX * fallX - axisZ * fallZ, -0.2, 1) * (give.hold < slick ? Math.max(0.9, 0.6 * weight / give.hold) : give.sink < 0.05 ? 0 : 0.9)
      // Careful steps lose less.
      const left = low ? Math.sqrt(give.walk) : run ? give.run : give.walk
      share += (left * Math.max(give.hold < slick ? 0.3 : 0.5, 1 - uphill) * (1 - 3 * mire) - share) * (1 - Math.exp(-9 * t))
      if (Math.abs(share - 1) < 0.0001) share = 1
      const usual = landSpeed * share
      const dryPace = usual + (Math.min(usual, low ? pushing.crouch : run ? pushing.run : pushing.walk) - usual) * thick
      // Legs lift the body only so fast, and brake on the way down.
      const rise = s.jump ? 0 : -vx * fallX - vz * fallZ
      const steepest = rise ? Math.hypot(vx, vz) * Math.abs((rise > 0 ? 2.4 : 4) / rise) : Infinity
      const speed = Math.min(steepest, dryPace + ((run ? 2.95 : 1.85) - dryPace) * s.immersion)
      const targetX = axisX * speed, targetZ = axisZ * speed
      // Release under a low canopy keeps the player down until there is room.
      if (s.crouch !== target && (target || canStand(ground))) {
        s.crouch = reduced ? target : s.crouch + (target - s.crouch) * (1 - Math.exp((s.swimming || s.wading ? -11 : -22) * t))
        if (Math.abs(s.crouch - target) < 0.001) s.crouch = target
      }
      const height = standingHeight - s.crouch
      const feet = ground + s.jump
      const peak = feet + Math.max(0, vy) ** 2 / (2 * gravity)
      if (roof && !grip && !s.flip && !stairs && !(hasSun && inSunShop(s.x, s.z)) && !(hasGrocer && inGrocer(s.x, s.z)) && !underRoof(s.x, s.z) && Number.isFinite(reach) && !shortHop && vy <= 3 && vy >= -4.5) {
        const speed = Math.hypot(targetX, targetZ)
        const dx = speed ? targetX / speed : -sx, dz = speed ? targetZ / speed : -cx
        grip = findGrip(roof, s.x, s.z, dx, dz, feet, peak, (x, z, height) =>
          !obstacle(x, z, true, height) && !waterAt(x, z) && baseSurface(x, z) <= height)
        if (grip) {
          stop()
          vy = 0
          s.flip = earlyJump = 0
          reach = roofY = -Infinity
        }
      }
      climbed = Math.max(0, climbed - t)
      if (!grip && (s.jump > 0.25 || climbed && !s.jump) && !s.flip && !s.swimming && !s.onShoulders && !stairs && !Number.isFinite(roofY) && (right || back) && vy <= 3 && !inside) {
        const pushed = Math.hypot(axisX, axisZ)
        crag = rockHold(rock, s.x, s.z, axisX / pushed, axisZ / pushed, feet, reach) ?? null
        if (crag) {
          stop()
          vy = 0
          s.flip = earlyJump = 0
          reach = -Infinity
          shortHop = false
          onFootfall?.(1.6, true)
          return true
        }
      }
      if (grip) {
        const p = pullUp(grip, t)
        s.x = p.x
        s.z = p.z
        if (p.done) {
          roofY = grip.top
          grip = null
          footPhase = 0
          onFootfall?.(0, true)
        }
        ground = surface(p.x, p.z)
        s.jump = p.done ? 0 : Math.max(0, p.y - ground)
        continue
      }
      const airborne = s.jump > 0 || vy > 0
      kicked &&= airborne
      if (!airborne) {
        icy = onIce(ground)
        // Every 15 cm of the way, and once more where the walker comes to rest.
        const rest = !right && !back && !vx && !vz
        if (tread && !felt() && (rest || s.season !== feltSeason || s.weather !== feltWeather || !(Math.hypot(s.x - feltX, s.z - feltZ) < 0.15))) feel(ground)
      }
      // Preserve the backward impulse, with enough air control to steer.
      const blend = 1 - Math.exp(-t * (s.flip || kicked ? 1.3 : airborne ? 14 : s.swimming ? 6 : give.push))
      const steer = s.flip ? 0.4 : shortHop && (!run || low) ? 0.5 : 1
      // In the air only a jump from something slippery is hard to steer.
      const hold = icy ? scrape : airborne && give.hold >= slick ? Infinity : grips(Math.hypot(vx, vz)) * (slipAge >= 0 && slipAge < slipping ? 0.4 : 1)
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
      sliding = (icy || give.hold < slick) && !airborne && !right && !back && Math.hypot(vx, vz) > 0.25
      if (Math.abs(vx) < 0.001) vx = 0
      if (Math.abs(vz) < 0.001) vz = 0

      const allowed = airborne ? 0.015 : stepHeight
      let next = ground, pull = 0, nextRoof = roofY, top = 0, support = -Infinity
      // Whether the body fits there, and how high it would stand. Only the step that the
      // player asks for is `pushing`: it can shorten a jump or bring the hands up to a ledge.
      function fits(x, z, pushing) {
        if (obstacle(x, z, true, feet + allowed)) return false
        if (hasStation && (feet + height > ticketCeiling(x, z) || s.jump > 0.2 + s.crouch && aboard(x, z) && !aboard(s.x, s.z))) return false
        if (hasSun && !s.sunUpper && feet + height > sunCeiling(x, z, false, feet) && feet + height <= sunCeiling(s.x, s.z, false, feet)) return false
        if (hasGrocer && feet + height > grocerCeiling(x, z, feet)) return false
        if (feet + height > shopCeiling(x, z, feet)) return false
        if (powerFence && s.jump > 0.32 + s.crouch && underPowerLintel(x, z)) return false
        if (hasStairs && !Number.isFinite(roofY) && feet + height > stairCeiling(x, z, s.stairStep)) return false
        const lid = roof?.lid(x, z, feet + allowed) ?? Infinity
        // On takeoff, stay on the outside of a reachable eave. Otherwise
        // a running jump can slip underneath before the hands come up.
        if (vy > 0 && lid <= peak + handReach && roof.lid(s.x, s.z, feet + allowed) > peak + handReach) return false
        const base = supportSurface(x, z)
        let cover = roof?.height(x, z, false, feet + allowed) ?? -Infinity
        if (roof && cover < base && base < feet - stepHeight) cover = rims(x, z, feet + allowed)
        support = cover > base ? cover : -Infinity
        top = Math.max(base, support)
        if (lid < (airborne ? feet : top) + height) return false
        const rise = top - feet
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
            const ledge = top <= reach && rise <= 0.8
            const rail = !ledge && !shortHop && rise <= handReach && top === landingHeight(x, z)
            if (ledge || rail) pull = Math.max(pull, rise)
          }
          return false
        }
        // The blocks of a cliff stick out over the foot of it. Whoever is behind them may come out.
        return !(face && face(x, z) > Math.max(top, feet) + 0.6 && face(s.x, s.z) <= Math.max(ground, feet) + 0.6)
      }
      // Goes there, or as much of the way as the legs can lift by now, and returns that part.
      function go(x, z, pushing) {
        if (!fits(x, z, pushing)) return 0
        const part = airborne || top - feet <= stretch ? 1 : stretch / (top - feet)
        if (part < 1 && (!fits(x = s.x + part * (x - s.x), z = s.z + part * (z - s.z)) || top - feet > stretch)) return part
        s.x = x
        s.z = z
        if (hasStairs && !Number.isFinite(support)) s.stairStep = stairStep(x, z, s.stairStep)
        if (hasSun && (s.sunUpper || inSunShop(x, z))) s.sunUpper = sunUpper(x, z, s.sunUpper)
        next = top
        nextRoof = support
        return part
      }
      // Along the wall that was touched last, with the part of the pace that goes that way.
      function along(time) {
        const pace = vx * wallX + vz * wallZ, part = pace > 0 && go(s.x + wallX * pace * time, s.z + wallZ * pace * time)
        if (!part) return false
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
      }

      const drop = ground - next
      if (!airborne && drop <= stretch) {
        stretch -= Math.abs(drop)
        if (Math.abs(drop) > 0.065) stepOffset = clamp(stepOffset + drop, -0.36, 0.36)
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
        }
      }
      ground = next
      roofY = nextRoof
      if (s.onShoulders || (friends.length && vy < 0 && Number.isFinite(reach))) {
        // Stay with the same base even if a second player walks underneath.
        const friend = s.onShoulders ? friends.find(p => p.slot === baseSlot)
          : friends.find(p => p.crouch >= 0.55 && nearBase(p, ground, 0.56))
        shoulders(friend, feet, ground, t, !right && !back)
      }
      if (face && vy < -1 && s.jump && !grip && !Number.isFinite(roofY) && !s.onShoulders && face(s.x, s.z) > ground + Math.max(0.6, s.jump + 0.3)) {
        crag = rockSlide(rock, s.x, s.z, ground + s.jump, -vy) ?? null
        if (crag) {
          vx = vz = vy = 0
          return true
        }
      }
      const beforeCeiling = s.jump
      // A canopy is walkable above and still leaves a passage underneath.
      if (roof && s.jump && (vy > 0 || pull || s.onShoulders)) {
        const ceiling = roof.lid(s.x, s.z, feet + allowed)
        if (ceiling < ground + s.jump + height) {
          s.jump = Math.max(0, ceiling - ground - height)
          vy = 0
          reach = -Infinity
        }
      }
      if (s.jump && hasStation && aboard(s.x, s.z) && s.jump > 0.2 + s.crouch) {
        s.jump = 0.2 + s.crouch
        vy = Math.min(vy, 0)
      }
      if (s.jump && (hasSun || hasStation || hasStairs || hasGrocer || shops.length)) {
        const cap = Math.min(
          hasSun ? sunCeiling(s.x, s.z, s.sunUpper, feet) : Infinity,
          hasStation ? ticketCeiling(s.x, s.z) : Infinity,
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
      // The last fractional substep can stop just short of a diagonal
      // rail. Keep the climbing pose through that one physics tick.
      if (!s.jump || s.onShoulders || (!right && !back) || vy < -gravity / 120) pulling = false
      updateWater(ground, t)
      if (s.onShoulders) {
        vy = grace = 0
        reach = -Infinity
        shortHop = false
        if (queued) launch(ground + s.jump)
      } else if (!s.jump) {
        s.flip = earlyJump = 0
        // Blocked velocity components have already been zeroed by move().
        // Count only distance travelled on the ground, even with head bob off.
        const pace = Math.hypot(vx, vz)
        if (s.swimming || s.wading) {
          footPhase = startPhase
          // Falling into deep water goes under for a moment.
          if (s.swimming && !reduced && vy < -5) plunge = Math.min(0.6, -0.045 * vy)
        } else if (airborne) {
          footPhase = 0
          if (!Number.isFinite(roofY) && giveWay(ground + stepHeight)) ground = surface(s.x, s.z)
          if (vy < -2) {
            icy = onIce(ground)
            feel(ground)
            landed = Math.min(0.6, -0.07 * vy) * give.sink
            onFootfall?.(pace, true)
            slip(pace, 2, low)
          }
        } else if (pace < 0.1 || sliding) {
          footPhase = startPhase
        } else {
          footPhase += (pace * t) / (1.1 + 0.2 * pace)
          if (footPhase >= 1) {
            footPhase -= 1
            onFootfall?.(pace, false)
            slip(pace, 1, low)
          }
        }
        vy = grace = 0
        reach = -Infinity
        shortHop = false
        if (queued) launch(ground)
      }
      stepOffset *= Math.exp(-t * 17)
      if (Math.abs(stepOffset) < 0.001) stepOffset = 0
      s.bob = stepOffset
      if (!reduced && !s.jump) {
        const pace = Math.hypot(vx, vz)
        stride += t * (s.swimming ? 2.1 + pace * 0.9 : sliding ? 0 : pace * 3.4)
        s.bob += Math.sin(stride) * (s.swimming ? 0.018 + s.swimPace * 0.016 : Math.min(0.032, pace * 0.007) * (1 + give.rough))
      }
      if (tread) press(t, right || back)
    }
    return true
  }
  // On something slippery a sole can shoot away as the weight comes on it: often in a run or
  // a landing, seldom at a walk and never in careful low steps.
  function slip(pace, risk, low) {
    if (icy || low || give.hold >= slick || pace < 1.2 || (slipAge >= 0 && slipAge < 1.2)) return
    if (chance() >= risk * 0.6 * Math.min(1, pace / 8) ** 1.5 * (1 - give.hold / (1.3 * slick))) return
    slipAge = 0
    s.slips = (s.slips ?? 0) + 1
    slipSide = chance() < 0.5 ? -1 : 1
    const turn = slipSide * (0.3 + 0.5 * chance()), more = (0.6 + 0.12 * pace) / pace, c = Math.cos(turn), sn = Math.sin(turn)
    ;[vx, vz] = [vx + more * (c * vx - sn * vz), vz + more * (sn * vx + c * vz)]
  }
  // Let the boots go down into what they stand on, and lift them out again.
  function press(t, moving) {
    if (slipAge >= 0 && (slipAge += t) > 1.2) slipAge = -1
    landed = landed * Math.exp(-5 * t)
    if (landed < 0.001) landed = 0
    const deepest = moving || s.jump ? 0 : give.mire
    mire += clamp(deepest - mire, -0.22 * t, 0.035 * t)
    let depth = depthOf()
    // A boot goes in as the weight comes on it and out with the next step.
    if (moving && !reduced) depth *= 0.75 - 0.25 * Math.sin(stride)
    s.sink += (depth + mire + landed - s.sink) * (1 - Math.exp(-(s.jump ? 9 : 14) * t))
    if (!moving && Math.abs(depth + mire + landed - s.sink) < 0.001) s.sink = depth + mire + landed
    if (slipAge >= 0 && slipAge < recovery && !reduced) s.bob -= 0.07 * stumble()
  }
  // From 0 up to 1 at once and slowly back.
  const stumble = () => {
    const u = slipAge / recovery
    return u < 0 || u >= 1 ? 0 : u < 0.18 ? Math.sin(Math.PI / 2 * u / 0.18) : 0.5 + 0.5 * Math.cos(Math.PI * (u - 0.18) / 0.82)
  }
  // Step out of the way of a door that a friend swings into you, or of a wall you fell against.
  function giveWay(clearance) {
    if (s.seat || s.hang || !obstacle(s.x, s.z, true, clearance)) return false
    const base = surface(s.x, s.z)
    for (let r = .04; r < 1.4; r += .05) {
      for (let i = 0; i < 20; i++) {
        const x = s.x + r * Math.sin(i * Math.PI / 10), z = s.z - r * Math.cos(i * Math.PI / 10)
        if (obstacle(x, z, true, clearance) || waterAt(x, z) || Math.abs(surface(x, z) - base) > .4) continue
        s.x = x
        s.z = z
        return true
      }
    }
    return false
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
    start, beside, standOnRoof, reset, jump, lift, step, stop, surface, refreshWater, seatAction, toggleSeat, barAction, useBar, openWindow, stepTo, scale,
    rest: seat => toggleSeat(undefined, seat),
    // A sled under the player goes by the same walls, steps and roofs.
    sled: { stops: stopsSled, carry: carrySled, level: (x, z) => Math.max(supportSurface(x, z), Number.isFinite(roofY) ? roof?.height(x, z) ?? -Infinity : -Infinity), thick: (x, z) => Number.isFinite(roofY) ? 0 : brush(x, z, 0),
      ice(x, z) { const ice = iceAt(x, z); return Number.isFinite(ice) && baseSurface(x, z) <= ice + .01 } },
    // People stand a little beside a stone, too. A thing falls past it.
    soil: (x, z) => supportSurface(x, z, true),
    // Snow follows the terrain and frozen water, excluding raised furniture and roofs.
    snowGround: (x, z) => Math.max(floor?.(x, z) ?? 0, waterAt(x, z)?.level ?? iceAt(x, z)),
    room,
    // Turned a little to one side, it finds a free spot next to another one.
    dropPoint(turn = 0) {
      const base = s.seat ? surface(s.seat.exit.x, s.seat.exit.z) : surface(s.x, s.z)
      let point
      // Walk the short segment so a drop cannot pass through a wall or counter.
      for (let i = 1; i <= (s.seat ? 8 : 6); i++) {
        const x = s.x - Math.sin(s.yaw + turn) * i * .2, z = s.z - Math.cos(s.yaw + turn) * i * .2
        const y = Number.isFinite(roofY) ? roof?.height(x, z, true) : surface(x, z)
        if (!Number.isFinite(y) || Math.abs(y - base) > .45 ||
            obstacle(x, z, true, y + .1) || (waterAt(x, z) && !s.onIce)) {
          // From a bench, reach past its own edge first.
          if (s.seat && !point) continue
          break
        }
        point = { x, y, z }
      }
      return point
    },
    // The way of anything thrown: walls, and roofs from above or ceilings from below. `faces`
    // says that it also meets whatever is drawn.
    snowBlocked(x, y, z, faces) {
      if (hasStairs && throughWindow(x, y, z, s)) return false
      const inside = room(x, y, z)
      if (inside) return y > inside.ceiling || !!obstacle(x, z, true, y, inside.upper, inside.step, small)
      // Only the roof itself is solid. Below eaves and porches there is air. Once the
      // faces are known, they tell about roofs and about the tops of fences.
      const top = roof?.height(x, z, true) ?? -Infinity
      return !!obstacle(x, z, true, y, undefined, undefined, faces ? seen : small) || !faces && (y <= top && y > top - 0.25 || surface(x, z) > y + 0.16)
    },
    // The same walls for things that can also land on a roof.
    wallAt(x, y, z, faces) {
      if (hasStairs && throughWindow(x, y, z, s)) return false
      const inside = room(x, y, z)
      return !!obstacle(x, z, true, y, inside?.upper, inside?.step, faces && !inside ? seen : small)
    },
    roofTop: (x, z) => roof?.height(x, z, true) ?? -Infinity,
    velocity: () => ({ x: vx, z: vz, up: vy }),
    // How far the floor stands above the bare ground, and whether that is a
    // separate step or block. Footsteps use it to tell paving from grass.
    stand(x = s.x, z = s.z) {
      const level = baseSurface(x, z)
      return { level, raised: level - (terrain?.(x, z) ?? level), block: landingHeight(x, z) >= level - 0.001, on: beneath?.(x, z) }
    },
    giveWay,
    waterAt,
    get climbing() { return !!grip || !!crag || pulling || !!s.hang },
    blockedAt: (x, z, y) => obstacle(x, z, true, y),
    // The face of rock that the hands are on.
    get rock() { return crag },
    // Carried along by the ice, or down a wet stone, with both feet still.
    get sliding() { return sliding },
    // How the view tips while a sole shoots away.
    kick() {
      const tip = reduced ? 0 : stumble()
      return tip ? { pitch: -0.035 * tip, roll: 0.06 * slipSide * tip } : null
    },
    get tread() { return give },
    get onRoof() { return Number.isFinite(roofY) && !s.jump },
  }
}
