import { postOffice } from './postOffice.js'
import { pioneerGreen } from './pioneerGreen.js'
import { fountainCourt } from './fountain.js'
import { yardTracks, yardFences } from './novYards.js'
import { eastJunction } from './eastJunction.js'
import { pyaterochka } from './pyaterochka.js'
import { townEntrance } from './townEntrance.js'
import { forestPond } from './forestPond.js'
import { pondPaths } from './forestPondPlan.js'
import { mastRoad } from './mastRoad.js'
import { stonemason } from './stonemason.js'
import { localFloor } from './novostroyekPlan.js'
import { churchApproach } from './churchApproach.js'
import { wingGround } from './novostroyekWing.js'
import { ascentGround } from './ascentGround.js'
import { forestShoulders, onNorthRoad } from './northRoad.js'
import { lakeWoods } from './lakeWoods.js'
import { allotments } from './allotments.js'
import { garageLane } from './garages.js'
import { yardRoofs } from './yardRoofs.js'
import { dutyPost } from './dutyPost.js'
import { transformerHouses } from './transformerHouse.js'
import { yubileynayaYards } from './yubileynayaYards.js'
import { forestTracks } from './forestPlan.js'
import { parish } from './church.js'
import { churchFloor } from './churchPlan.js'
import * as T from 'three'
import { genericBuildings } from './genericBuildings.js'
import { townPaving, finishJunctions } from './townPaving.js'
import { drawRoads, drawVerges, drawPlaza, pavingOffset } from './pavementMaterials.js'
import { mappedRoads } from './mappedRoads.js'
import { batchesFor } from './townBatch.js'
import { hillFixtures } from './lookout.js'
import { forkGarden } from './gagarinaFork.js'
import { courtFloor } from './shopPlan.js'
import { sunShop, finishBrickwork } from './sunShop.js'
import { shopYard } from './shopYard.js'
import { shopWalks, shopVerges } from './shopApproaches.js'
import { drawDoorYards } from './doorYardModel.js'
import { centralFloor } from './centralPlan.js'
import { creekFloor } from './creekPlan.js'
import { roofField } from './roofWalk.js'
import { creekWorks, valleyTower } from './creek.js'
import { westStairs, westRoad } from './westRoad.js'
import { parkedCars } from './parkedCars.js'
import { forecourt } from './forecourt.js'
import { platformWays, railLocal, yardFrames } from './stationPlan.js'
import { platform as buildPlatform } from './platform.js'
import { lakeBeach } from './beach.js'
import { substation } from './substation.js'
import { stadium } from './stadium.js'
import { schoolId } from './stadiumPlan.js'
import { schoolGate } from './schoolFront.js'
import { pondAxes, forkPaving } from './pondFork.js'
import { stationYard } from './stationYard.js'
import { zelyonaya } from './zelyonaya.js'
import { stationPlots } from './stationPlots.js'
import { bendHouseId } from './railBendPlan.js'
import { crossingYard } from './crossingYard.js'
import { railBend } from './railBend.js'
import { sidingDetails } from './railFootpath.js'
import { levelCrossing } from './levelCrossing.js'
import { bufferStops } from './bufferStops.js'
import { avenue } from './avenue.js'
import { oldGroves, oldTrees } from './oldTrees.js'
import { timber, timberMesh } from './undergrowth.js'
import { knollRocks } from './pondGardens.js'
import { hospital } from './hospital.js'
import { hospitalFloor } from './hospitalPlan.js'
import { restHouse } from './restHouse.js'
import { milkaFarm } from './milka.js'
import { restHouseFloor } from './restHousePlan.js'
import { fireStation } from './fireStation.js'
import { fireStationFloor } from './fireStationPlan.js'
import { tsentralnaya } from './tsentralnaya.js'
import { everestRoom } from './everest.js'
import { gastronomRoom } from './gastronom.js'
import { pineRoadside } from './pineRoad.js'
import { beside, lane as gymLane, layby, path as gymPath } from './pineRoadPlan.js'
import { cornerFloor, cornerShops, everestId, groceryId, muddyTrack, porchTrack } from './tsentralnayaPlan.js'
import { streetMarket } from './streetMarket.js'
import { lakeApproach, lakeRoad } from './lakeRoad.js'

import { crossingDetails } from './okunovka.js'
import { gagarinaCourt } from './gagarinaCourt.js'
import { gagarinaStreet, turnLawn } from './gagarinaStreet.js'
import { waterTower } from './waterTower.js'
import { towerId } from './waterTowerPlan.js'
import { pionerskayaStreet } from './pionerskayaStreet.js'
import { zelyonayaStreet } from './zelyonayaStreet.js'
import { zaozyornayaStreet } from './zaozyornaya.js'
import { isLaneWire } from './zaozyornayaPlan.js'
import { ladozhskayaStreet } from './ladozhskaya.js'
import { standingWater } from './hike.js'
import { shkolnayaStreet } from './shkolnaya.js'
import { onShkolnayaFloor, onShkolnayaPlots, schoolHouse } from './shkolnayaPlan.js'
import { outskirtWoods } from './outskirtWoods.js'
import { almazStreet } from './almaz.js'
import { onBackyard } from './backyardPlan.js'
import { backyards } from './backyards.js'
import { markHouse, onAlmazFloor, onAlmazPlots } from './almazPlan.js'
import { gardenStreets } from './gardenStreets.js'
import { tsentralnayaHomes } from './tsentralnayaHomes.js'
import { lakeLevel, onGardenFloor, onGardenStreets } from './gardenStreetsPlan.js'
import { oldSouth } from './outskirts.js'
import { southRoadside } from './southRoad.js'
import { novostroyekVerges } from './novostroyekRoad.js'
import { stationRoadsides } from './stationRoads.js'
import { molodyozhnayaFences, molodyozhnayaStreet } from './molodyozhnayaStreet.js'
import { yubileynayaFence, yubileynayaStreet } from './yubileynayaStreet.js'
import { annexeId, schoolAnnexe } from './schoolAnnexe.js'
import { houseOfCulture, stationBuilding } from './landmarks.js'
import { streetDetails } from './streets.js'
import { roadSigns } from './roadSigns.js'
import { roadsidePosts } from './lampPosts.js'
import { streetProps } from './streetProps.js'
import { stairwell } from './stairwell.js'
import { residences } from './residences.js'
import { rand } from './scenery.js'
import { surface, hasPainters } from './townSurface.js'
import { frontNumbers, houseFronts } from './streetPaint.js'
import { roofSnow } from './roofSnow.js'
import { dist, mix } from './lineGeometry.js'

const { sin, cos, atan2 } = Math
const V = (x, y, z) => new T.Vector3(x, y, z)
const pick = (a) => a[Math.floor(rand() * a.length)]
export { dist, mix }
export { paintWith, surface } from './townSurface.js'

// `breathe` gives the page a turn between two parts of the town.
export async function town(scene, data, H, season, assets, roadLookup, works, plants, overcast, shoreHeight = H, breathe = () => {}, groves = () => oldGroves(H)) {
  const Batch = batchesFor(H)
  const props = streetProps(scene, H, plants.posts)
  const { block, rod, cable, frame, lamps, fixtureGroup } = props
  const rocks = []
  const solid = new Batch(),
    walls = new Batch(),
    tops = new Batch()
  const roof = roofField(H)
  tops.roof = roof
  roof.vents = []
  roof.ledges = []
  tops.flues = []
  const rotation = new T.Quaternion(),
    up = V(0, 1, 0)

  genericBuildings(data, { H, frame, block, solid, walls, tops, rand })

  const paving = townPaving(data, H, Batch)
  const {
    strip, walks, edges, profiles, apron, yard, paint, roads,
    asphalt, gravel, roseRoad, downhill, turnoff, footway, stationRoad, northRoad,
  } = paving
  const axes = pondAxes(data)
  forkPaving({ axes, H, Batch, scene, assets, season })
  const hillside = westStairs(H, frame, rod, apron)
  const boulder = (x, z, w, h, a, tint, lift = 0) =>
    rocks.push([
      new T.Matrix4().compose(V(x, H(x, z) + lift, z), rotation.setFromAxisAngle(up, a), V(w, h, w * 0.77)),
      tint,
    ])
  hillFixtures({
    H,
    plants,
    V,
    frame,
    rod,
    cable,
    strip,
    footway,
    boulder,
  })
  gagarinaStreet({ lines: data.roads, H, V, frame, rod, cable, solid, apron, boulder, strip, roads, plants, roadLookup })
  for (const [line, w] of forestTracks) {
    const road = w > 2
    strip(
      road ? turnoff : footway,
      line,
      w * 1.19,
      road ? (w > 3 ? 0.078 : 0.064) : 0.038,
      road ? 0xb8aa98 : 0xaca293,
      road ? 4.45 : 2.15,
    )
  }
  // One strip through the fork so the surface, shoulders and texture
  // coordinates stay continuous where the named portion ends.
  const forestLegs = data.roads
    .filter(([p, w, dirt]) => !dirt && w > 6 && onNorthRoad(p[0]))
    .sort((a, b) => b[0][0][1] - a[0][0][1])
  const highway = forestLegs.flatMap(([line], i) => (i ? line.slice(1) : line))
  if (highway.length) strip(northRoad, highway, forestLegs[0][1] + 0.86, 0.088, 0x999594, 7.2)
  const shore = lakeApproach(data)
  if (shore)
    lakeRoad(shore, {
      strip,
      asphalt,
      roseRoad,
      stationRoad,
      northRoad,
      gravel,
      roads,
      solid,
      tops,
      H,
      frame,
      rod,
      cable,
      plants,
      roadLookup,
      scene,
      Batch,
      season,
      assets,
      rocks(x, z, r) {
        const q = new T.Quaternion().setFromAxisAngle(up, x + z)
        rocks.push([
          new T.Matrix4().compose(V(x, H(x, z) - r * 0.26, z), q, V(r, r * 0.78, r * 1.28)),
          0x72695e,
        ])
      },
    })
  await breathe()
  const streetPools = mappedRoads(shore?.roads || data.roads, paving, { data, H, axes, hillside, frame, rod, cable, plants, boulder })
  await breathe()
  creekWorks({ frame, rod, apron, H, scene, assets, Batch, season })
  const updateBeach = lakeBeach({ scene, data, H: shoreHeight, frame, rod, rocks, solid, tops, assets, Batch, plants, roadLookup, season, fixtureGroup })
  // Cull the fine steelwork as a group when the yard is out of sight.
  const finishYard = props.beginBatch()
  const { pins: yardPins, updatePower, updatePowerHouse } = substation({ data, scene, H, frame, rod, cable, Batch, assets, season, gravel, surface, plants }) ?? {}
  if (yardPins) finishYard()
  await breathe()
  const railway = sidingDetails({
    rails: data.rails,
    beds: works.beds,
    scene,
    assets,
    frame,
    rod,
    cable,
    plants,
    level: works.level,
    shoreHeight,
    solid,
    Batch,
    H,
    season,
    rocks,
  })
  bufferStops({ rails: data.rails, H, frame, rod, solid, plants })
  for (let [line, platform, main, ref] of data.rails) {
    if (platformWays.has(ref)) continue
    if (platform) {
      strip(roads, line, 3.8, 0.36, 0xc5beb1)
      continue
    }

    if (main) {
      let carry = 0
      for (let i = 1; i < line.length; i++) {
        let a = line[i - 1],
          b = line[i],
          len = dist(a, b),
          ang = atan2(b[1] - a[1], b[0] - a[0])
        while (carry < len) {
          const [x, z] = mix(a, b, carry / len)
          if (
            (ref === 883068618 && railLocal(x, z)[0] < yardFrames.at(-1)[0]) ||
            (ref === 883944422 && z > 743 && z < 778) ||
            Math.hypot(x - 594, z - 823) < 57 ||
            roadLookup.blocked(x - sin(ang) * 3.9, z + cos(ang) * 3.9, null, 0.49)
          ) {
            carry += 46
            continue
          }
          const { box } = frame(x, H(x, z), z, ang)
          box(0, 3.95, 3.9, 0.32, 9, 0.32, 0x7c756b)
          box(0, 6.9, 1.7, 0.14, 0.18, 5, 0x554b43)
          carry += 46
        }
        carry -= len
        cable(V(a[0], H(...a) + 6.8, a[1]), V(b[0], H(...b) + 6.8, b[1]))
      }
    }
  }
  await breathe()
  const petals = new Batch()
  const school = data.buildings.some(([id]) => id === schoolId)
  stadium({
    scene, H, frame, rod, solid, assets, season, strip, footway, apron, gravel, plants, Batch, surface,
    fences: school && (net => {
      schoolGate({ H, V, frame, rod, solid, apron, plants, petals, roadLookup, net })
      molodyozhnayaFences({ H, V, rod, net })
      yubileynayaFence({ H, V, rod, net })
    }),
  })
  await breathe()
  const updateGrocer = forecourt({
    frame, scene, H, rod, cable, solid, tops, assets, apron, footway, gravel, plants,
    Batch, surface, roadLookup, gravelProfile: profiles.get(gravel),
  })
  forkGarden({ plants, petals, H, roadLookup })
  turnLawn({ plants, petals, H, roadLookup })
  await breathe()
  const berries = new Batch(), needles = new Batch(), orchard = { ...timber(), apples: [] }
  pionerskayaStreet({ H, V, frame, rod, cable, solid, apron, boulder, plants, petals, orchard, roadLookup })
  molodyozhnayaStreet({ H, V, frame, rod, cable, solid, apron, boulder, plants, petals, berries, roadLookup })
  yubileynayaStreet({ H, V, frame, rod, cable, solid, apron, plants, petals, orchard, needles, roadLookup })
  scene.add(timberMesh(orchard.buffers(), assets))
  await breathe()
  houseOfCulture({
    frame, scene, H, roof, assets, season, rod, apron, solid, plants, asphalt, surface, Batch,
    gravel, strip, footway, roadLookup, petals,
  })
  postOffice({ data, frame, H, scene, rod, solid, tops, walls, plants, asphalt, surface, Batch })
  const shopGlass = new Batch()
  await breathe()
  streetMarket({ frame, scene, H, rod, tops, asphalt, surface, Batch, glass: shopGlass, plants, petals })
  gagarinaCourt({ data, H, frame, strip, asphalt, apron, gravel, footway, rod, cable, solid, plants, roadLookup })
  const redWalls = new Batch()
  // Granite is varied in the order it is added, so these stones come after all the others.
  const lateRocks = []
  if (data.buildings.some(([id]) => id === towerId)) waterTower({
    V, solid, plants, petals, roadLookup, H, scene, surface, assets, season, overcast, Batch, rod, frame, strip, footway, tops,
    late: (x, z, w, h, a, tint) => lateRocks.push([new T.Matrix4().compose(V(x, H(x, z) - h * .5, z), new T.Quaternion().setFromAxisAngle(up, a), V(w, h, w * .77)), tint]),
  })
  const annexe = data.buildings.find(([id]) => id === annexeId)
  if (annexe) schoolAnnexe(annexe[1], { H, frame, brick: redWalls, solid, tops, rod, Color: T.Color })
  await breathe()
  const updateSunShop = sunShop({ brick: redWalls, glass: shopGlass, frame, rod, H, tops, scene, solid, surface, assets, Batch, season, apron })
  shopYard({ frame, rod, H, scene, surface, assets, Batch, season, plants, cable })
  // The central and northern courts share the same two material batches.
  const sheets = yardRoofs()
  // A separate field keeps the short inclined sills at ground level.
  // The ordinary roof index ignores faces this close to the terrain.
  const garageSills = roofField()
  const garageBatches = {
    sills: garageSills,
    stone: new Batch(),
    metal: new Batch(),
    numbers: new Batch(),
    boards: new Batch(),
    cover(a, b, c, tint) {
      roof.sheet(a, b, c)
      sheets.cover(a, b, c, tint)
    },
  }
  await breathe()
  transformerHouses(data.buildings, { garageBatches, H, frame, rod, solid, scene, Batch, surface, apron })
  yubileynayaYards({ buildings: data.buildings, H, frame, rod, solid, tops, garageBatches, scene, surface, season, Batch, plants })
  await breathe()
  hospital({ data, frame, H, scene, rod, cable, solid, tops, plants, asphalt, surface, season, Batch })
  restHouse({ data, frame, H, scene, rod, solid, tops, plants, petals, asphalt, surface, season, Batch })
  await breathe()
  const updateMilka = milkaFarm({ data, frame, H, scene, rod, cable, solid, tops, plants, cover: garageBatches.cover, boulder, surface, season, Batch })
  fireStation({ data, frame, H, scene, rod, cable, solid, tops, plants, petals, asphalt, paint, surface, season, Batch })
  await breathe()
  tsentralnaya({ data, frame, H, roadLookup, scene, rod, cable, solid, tops, plants, petals, asphalt, surface, season, Batch })
  const yardRooms = [[everestId, everestRoom], [groceryId, gastronomRoom]].filter(([shop]) => data.buildings.some(([id]) => id === shop)).map(([, open]) => open({ scene, frame, surface, Batch }))
  pineRoadside({ data, frame, H, scene, rod, solid, tops, plants, petals, surface, season, Batch })
  if (data.buildings.some(([id]) => cornerShops.has(id))) {
    strip(roads, [layby.from, 18, 32, layby.to].map(s => beside(s, layby.offset)), layby.width, 0.045, 0xb7a08c)
    strip(asphalt, gymLane, 4, 0.06, 0x9b9893)
    strip(gravel, gymPath, 1.4, 0.05, 0xb9a694, 4)
    strip(downhill, muddyTrack, 3.2, 0.066, 0xa3917f, 4.4)
    strip(downhill, porchTrack, 3.1, 0.066, 0xa89a88, 4.4)
  }
  // The one stuck in a rut on Zelyonaya Street moves, so it is drawn by itself.
  // heavyView.js adds most of the height of the road it rolls onto.
  const stuckCar = new T.Group()
  parkedCars({ scene: stuckCar, season, H: () => 0, shade() {}, assets, surface, cars: [[0, 0, 0, 0x8c9a6b, 'car', 0.02]] })
  await breathe()
  westRoad({
    garageBatches,
    tops,
    footway,
    rocks(x, z, r) {
      const q = new T.Quaternion().setFromAxisAngle(up, x + z)
      rocks.push([
        new T.Matrix4().compose(V(x, H(x, z) - r * 0.21, z), q, V(r, r * 0.83, r * 1.43)),
        0x827d73,
      ])
    },
    surface,
    solid,
    H,
    season,
    frame,
    rod,
    cable,
    strip,
    turnoff,
    plants,
    asphalt,
    gravel,
    roadLookup,
    scene,
    assets,
    data,
    Batch,
  })
  await breathe()
  const updateTrain = buildPlatform({ frame, H, roof, scene, assets, apron, rod, cable, solid, plants, Batch, surface, season })
  levelCrossing({ data, frame, H, rod, cable, solid, tops, apron, asphalt, roads, gravel, plants })
  for (const [path, width] of yardTracks)
    strip(width > 2 ? downhill : footway, path, width, 0.059, 0xb29c82, 3.48)
  pioneerGreen({
    petals,
    gravel,
    data,
    scene,
    assets,
    H,
    frame,
    solid,
    tops,
    rod,
    cable,
    plants,
    strip,
    footway,
    asphalt,
    roadLookup,
  })
  await breathe()
  fountainCourt({ scene, frame, assets, solid, cable, asphalt, H, Batch, surface, season, plants })
  const { floor: garageFloor, finish: finishGarages } = garageLane({
    data,
    H,
    scene,
    garageBatches,
    frame,
    rod,
    apron,
    strip,
    gravel,
    plants,
    roadLookup,
    surface,
    assets,
  })
  for (const path of pondPaths) strip(footway, path, 1.69, 0.039, 0xad987e, 2.34)
  await breathe()
  const boardMap = allotments({
    asphalt,
    garageBatches,
    fences: yardFences(data),
    turnoff,
    strip,
    footway,
    apron,
    frame,
    rod,
    solid,
    tops,
    plants,
    H,
    gravel,
    scene,
    assets,
    Batch,
    surface,
    roadLookup,
    season,
  })

  for (const [line, width] of shopWalks) strip(footway, line, width, 0.044, 0xb29983, 3.1)
  drawDoorYards({ scene, data, H, season, asphalt, apron, solid })
  await breathe()
  const updateMarket = pyaterochka({
    scene,
    assets,
    Batch,
    surface,
    frame,
    rod,
    gravel,
    apron,
    H,
    asphalt,
    tops,
    strip,
    solid,
    cable,
    plants,
  })
  await breathe()
  churchApproach({ H, strip, roseRoad, rocks, scene, season, Batch })
  shopVerges({ H, plants, roadLookup })
  wingGround({ H, strip, gravel, apron, plants, rod, frame, roadLookup, cable })
  ascentGround({H,strip,gravel,downhill,apron,footway,plants,rod,frame,cable,roadLookup})
  eastJunction({
    garageBatches,
    frame,
    rod,
    H,
    strip,
    apron,
    gravel,
    asphalt,
    data,
    plants,
    cable,
    roadLookup,
  })
  await breathe()
  townEntrance({ frame, H, rod, solid, tops, scene, Batch, surface, plants, asphalt, apron, strip })
  const pondRocks = []
  forestPond({ H, plants, frame, rod, cable, rocks: pondRocks, roadLookup })
  pondRocks.push(...lateRocks)
  mastRoad({ frame, H, rod, tops, plants, asphalt, strip, gravel, garageBatches, brick: redWalls, cable })
  stationYard({ garageBatches, frame, H, rod, cable, solid, tops, yard, plants, roadLookup })
  await breathe()
  const finishGardens = props.beginBatch()
  crossingYard({ frame, H, rod, solid, plants, garageBatches, roadLookup }, data.buildings)
  zelyonaya({ frame, H, rod, cable, solid, tops, plants, garageBatches, strip, gravel })
  zelyonayaStreet({ H, V, frame, rod, cable, solid, tops, apron, strip, gravel, plants, garageBatches, roadLookup })
  await breathe()
  zaozyornayaStreet({ H, V, frame, rod, cable, solid, tops, strip, gravel, plants, petals, garageBatches, roadLookup, Batch, scene, season })
  await breathe()
  ladozhskayaStreet({
    data, H, V, frame, rod, cable, solid, tops, apron, asphalt, gravel, roads, strip, boulder, plants, petals, garageBatches, roadLookup, Batch, surface, scene, season, overcast,
  })
  await breathe()
  const hasOutskirts = data.buildings.some(([id]) => id === schoolHouse)
  // Keep the far village lanes outside the bounds of the market puddles.
  const drawPools = (pools, name) => {
    if (!pools.length) return
    const water = standingWater(H, { overcast, season }, pools, { open: .83 })
    water.name = name
    scene.add(water)
  }
  drawPools(streetPools, 'market gutter and Molodyozhnaya ruts')
  if (hasOutskirts) {
    const pools = []
    shkolnayaStreet({ H, V, frame, rod, cable, solid, tops, strip, gravel, asphalt, roads, plants, petals, garageBatches, roadLookup, Batch, surface, scene, boulder, pools })
    drawPools(pools, 'puddles on Shkolnaya')
  }
  await breathe()
  if (data.buildings.some(([id]) => id === markHouse)) almazStreet({ H, V, frame, rod, cable, solid, tops, strip, gravel, plants, petals, garageBatches, roadLookup, Batch, surface, scene })
  if (data.buildings.some(([id]) => id === markHouse)) gardenStreets({ H, V, frame, rod, cable, solid, tops, strip, gravel, plants, petals, garageBatches, roadLookup, Batch, surface, scene })
  await breathe()
  if (data.buildings.some(([id]) => id === markHouse)) backyards({ H, V, frame, rod, cable, solid, strip, footway, garageBatches })
  if (hasOutskirts) tsentralnayaHomes({ H, V, frame, rod, cable, solid, tops, strip, gravel, plants, petals, garageBatches, roadLookup, Batch, surface, scene })
  await breathe()
  if (hasOutskirts) novostroyekVerges({ data, H, V, frame, rod, cable, solid, plants })
  southRoadside({ data, frame, H, V, scene, rod, cable, solid, tops, plants, petals, surface, season, Batch, garageBatches, strip, gravel, roads, boulder })
  await breathe()
  stationPlots({ frame, H, brick: redWalls, rod, cable, solid, tops, plants, garageBatches, roadLookup, strip, gravel, Batch, scene, surface })
  dutyPost({ H, frame, rod, solid, tops, plants, petals, garageBatches, Batch, surface, scene, roadLookup })
  await breathe()
  if (data.buildings.some(([id]) => id === bendHouseId))
    railBend({ frame, H, rod, cable, solid, tops, plants, garageBatches, roadLookup, asphalt, Batch, scene, surface, assets, season, overcast })
  await breathe()
  stationRoadsides({ data, H, V, frame, rod, cable, solid, tops, plants, garageBatches, scene, season, overcast })
  await breathe()
  finishGardens()
  await breathe()
  finishGarages()
  garageBatches.boards.finish(scene, boardMap, {}, true)
  sheets.finish(scene, assets, season)
  forestShoulders({ scene, H: shoreHeight, plants, roads: data.roads, Batch, assets, frame, rod, cable })
  await breathe()
  lakeWoods({ H, data, plants, rod, frame })
  await breathe()
  if (hasOutskirts) outskirtWoods({ H, plants, clear: (x, z, margin) => !roadLookup.blocked(x, z, null, margin) && !onShkolnayaPlots(x, z) && !onShkolnayaFloor(x, z, margin) && !onBackyard(x, z, margin) && !onAlmazPlots(x, z) && !onAlmazFloor(x, z, margin) && !onGardenStreets(x, z) && !onGardenFloor(x, z, margin) && (z < oldSouth || x < 1740 || H(x, z) > lakeLevel + .14) })
  await breathe()
  walks.draw({ scene, H, Batch, assets, season })
  await breathe()
  drawRoads(scene, paving, assets, season)
  await breathe()
  drawVerges(scene, paving, assets, season)
  const route = new Batch(Float64Array),
    narrow = new Batch(Float64Array)
  // The path crosses two narrow embankments and the stepped deck
  // between the 4 m terrain samples. Trace both overlays at this finer
  // spacing so they remain above the walking surface on either slope.
  const guide = [data.route[0]]
  for (const b of data.route.slice(1)) {
    const a = guide.at(-1)
    if (a[0] > 243 && a[0] < 305 && a[1] > -145 && a[1] < -85) {
      const n = Math.ceil(dist(a, b) / 0.34)
      for (let j = 1; j < n; j++) guide.push(mix(a, b, j / n))
    }
    guide.push(b)
  }
  strip(route, guide, 2.15, 0.37, 0xffb429)
  function liftRoute(batch) {
    const { used } = batch.vertices
    for (let i = 0; i < used.length; i += 3) {
      const x = used[i],
        z = used[i + 2]
      if (x > 243 && x < 305 && z > -145 && z < -85) used[i + 1] += works.level(x, z) - H(x, z)
    }
  }
  liftRoute(route)
  const trail = route.finish(scene, null, { ...pavingOffset, emissive: 0xd6650b })
  strip(narrow, guide, 0.34, 0.26, 0xffc662)
  liftRoute(narrow)
  const thread = narrow.finish(scene, null, {
    ...pavingOffset,
    emissive: 0x733c00,
    transparent: true,
    opacity: 0.73,
    depthWrite: false,
  })
  trail.visible = thread.visible = false

  await breathe()
  // Transmission corridors, lattice pylons and the Kuznechnaya yard.
  const steel = 0x747875
  function tower(x, z, y, ang, rise) {
    const { box, local } = frame(x, y, z, ang)
    const radius = Math.hypot(x - 175.6, z + 183.7) < 0.3 ? 1.76 : 2.6
    const taper = (radius - 0.6) / (23 + rise)
    for (let s of [-1, 1])
      for (let k of [-1, 1]) {
        const corner = (i, j) => local(i * (radius - j * taper), j, s * (radius - j * taper))
        // On a slope each leg goes down to its own ground.
        const foot = corner(k, 0)
        rod(corner(k, Math.min(rise ? -0.58 : 0, H(foot.x, foot.z) - y - 0.2)), corner(k, 23 + rise), 0.145, steel)
        for (let a = 0; a < 20 + rise; a += 4) {
          rod(corner(k, a), corner(-k, a + 4), 0.066, steel)
          rod(
            corner(k, a),
            local(k * (radius - (a + 4) * taper), a + 4, -s * (radius - (a + 4) * taper)),
            0.066,
            steel,
          )
        }
        rod(local(0, 23 + rise, 0), local(0, 19 + rise, 5 * s), 0.105, steel)
        rod(local(0, 18 + rise, 0), local(0, 14 + rise, 5 * s), 0.105, steel)
      }
    for (let y of [14 + rise, 19 + rise]) {
      box(0, y, 0, 0.36, 0.35, 10.6, steel)
      for (let s of [-1, 1]) box(0, y - 0.65, s * 4.9, 0.38, 1.28, 0.38, 0x41483c)
    }
  }
  for (const [line, high] of data.lines) {
    if (isLaneWire(line)) continue
    let prev
    for (let i = 0; i < line.length; i++) {
      const [x, z] = line[i],
        a = line[i - 1] || line[i],
        b = line[i + 1] || line[i]
      const angle = atan2(b[1] - a[1], b[0] - a[0]),
        y = H(x, z)
      const localPins = high && (yardPins?.get(line[i]) || valleyTower({ x, z, angle, H, frame, rod, posts: plants.posts }))
      // The long span across the lake clears the sand ridge from the
      // footbridge. Estimate three extra lattice bays on its two supports.
      const rise = (x === 58 && z === -610) || (x === 284 && z === -288.8) ? 12 : 0
      if (high && !localPins) tower(x, z, y, angle, rise)
      if (!high) {
        block(x, y + 4, z, 0.24, 8.8, 0.24, 0x7a6755)
        block(x, y + 8, z, 0.18, 0.18, 2.7, 0x494d44, angle)
      }
      const { local } = frame(x, y, z, angle)
      const pins =
        localPins ||
        (high
          ? [local(0, 17.8 + rise, -4.9), local(0, 17.8 + rise, 4.9), local(0, 12.9 + rise, -4.9), local(0, 12.9 + rise, 4.9)]
          : [local(0, 8, -1), local(0, 8, 1)])
      if (prev)
        pins.forEach((p, j) => {
          let start = prev[j],
            v = start
          for (let a = 1; a <= 10; a++) {
            let t = a / 10,
              q = start.clone().lerp(p, t)
            q.y -= 4 * t * (1 - t) * Math.min(6, start.distanceTo(p) * 0.024)
            cable(v, q, rise && start.z < -520 ? 0xb7bab6 : undefined)
            v = q
          }
        })
      prev = pins
    }
  }
  await breathe()
  roadsidePosts(scene, data.roads, H, frame, rod, surface, plants.posts)
  // Retain the town's seeded details after replacing the polygon-edge rocks.
  for (const [k, path] of data.areas)
    if (k === 4) for (let i = 0; i < Math.ceil(path.length / 4) * 5; i++) rand()
  for (const [h, shore] of data.lakes) {
    if (
      !shore.some(
        ([x, z]) =>
          (x > 1100 && x < 1350 && z > 440 && z < 650) || (x < -700 && x > -950 && z < -1500 && z > -1560),
      )
    )
      continue
    for (let i = 0; i < shore.length; i++) {
      const a = shore[i],
        b = shore[(i + 1) % shore.length]
      for (let j = 0; j < dist(a, b); j += 1.8 + rand() * 3) {
        const [x, z] = mix(a, b, j / dist(a, b))
        if (z < -1500 || rand() < 0.44) continue
        // Keep the small open outlet clear without changing the seed downstream.
        const r = 0.56 + rand() * 1.7
        const turn = rand() * 6, tint = pick([0x938e80, 0x827f77, 0xa0958c])
        if (Math.hypot(x + 691, z + 1442.4) < 2.6) continue
        rocks.push([
          new T.Matrix4().compose(
            V(x, h - 0.12, z),
            rotation.setFromAxisAngle(up, turn),
            V(r, r * 0.48, r * 0.78),
          ),
          tint,
        ])
      }
    }
  }
  // Preserve the procedural seed after retiring the old ring of fourteen rocks.
  for (let k = 0; k < 14; k++) rand()
  await breathe()
  // On a slow line the statue may still be on its way.
  const wind = stonemason({ scene, frame, H, rod, assets, statue: await assets.stonemason, season, plants, solid, Batch, apron, surface })
  avenue({ roads: data.roads, lookup: roadLookup, H, plants, rod, frame })
  oldTrees({ scene, assets, plants, season, overcast }, await groves())
  for (const [x, z, w, h, turn, tint, lift] of knollRocks) boulder(x, z, w, h, turn, tint, lift)
  crossingDetails({ solid, plants, paths: works.paths, handrails: works.handrails, frame, rod, cable, H, tops, season, assets, scene, Batch })
  await breathe()
  const { height: residentialHeight, updateShops: updateFronts, rooms: fronts } = residences({
    redWalls,
    season,
    data,
    scene,
    H,
    frame,
    rod,
    solid,
    tops,
    apron,
    Batch,
    surface,
    assets,
  })
  await breathe()
  const footing = finishJunctions(paving, { scene, H, Batch, assets, season, plants })
  await breathe()
  finishBrickwork(redWalls, scene, surface, assets)
  const concrete = assets.concrete_wall_004
  const updateStairs = stairwell(scene, surface, hasPainters())
  const updateOffice = stationBuilding({ roof, frame, scene, H, assets, rod, cable, apron: new Batch(), season, plants, petals, surface })
  await breathe()
  drawPlaza(scene, apron, concrete, assets, season)
  const markings = new Batch()
  roadSigns({ scene, H, frame, rod, surface, solid, Batch })
  streetDetails({
    scene,
    Batch,
    season,
    assets,
    H,
    frame,
    rod,
    cable,
    surface,
    roads: data.roads,
    roadLookup,
    solid: markings,
    tops,
  })
  markings.finish(scene, null, pavingOffset).material.userData.pavement = true
  parish({ scene, frame, rod, cable, tops, H, assets, season, Batch, overcast, plants, roadLookup })
  await breathe()
  solid.finish(scene, null, {}, true).material.userData.streetObjects = true
  walls.finish(scene, houseFronts(surface, assets, frontNumbers(rand)), {}, true)
  const roofs = tops.finish(scene, null, {}, true)
  roofSnow(roofs.material, season)
  await breathe()
  props.finish()
  const stairHeight = (x, z, ground) =>
    centralFloor(
      x,
      z,
      creekFloor(
        x,
        z,
        garageFloor(
          x,
          z,
          Math.max(garageSills.height(x, z), courtFloor(
            x,
            z,
            hillside.height(x, z, residentialHeight(x, z, shore ? shore.height(x, z, ground) : ground)),
          )),
        ),
      ),
    )
  return {
    railway,
    walks,
    footing,
    lamps,
    trail,
    thread,
    wind,
    updateBeach,
    dandelions: petals.finish(scene),
    berries: berries.finish(scene),
    needles: needles.finish(scene),
    apples: orchard.apples,
    updateTrain,
    updateMarket,
    updateSunShop,
    updateOffice,
    updateGrocer,
    updateShops(eye, state) {
      updateFronts(eye, state)
      updateMilka?.(eye, state)
      for (const update of yardRooms) update(eye, state)
    },
    updatePower,
    updatePowerHouse,
    updateStairs,
    // Rooms that can be furnished in advance. Each step returns what it added.
    rooms: [...[updateStairs, updateMarket, updateSunShop, updateGrocer].map(update => update.furnish), ...fronts, ...[updateMilka, updatePowerHouse, ...yardRooms].filter(Boolean).map(update => update.furnish)],
    rocks,
    pondRocks,
    stuckCar,
    roof,
    flues: tops.flues,
    onPad: edges.paved,
    yards: edges.laid,
    stairHeight: (x, z, h) =>
      churchFloor(x, z, localFloor(x, z, stairHeight(x, z, hospitalFloor(x, z, restHouseFloor(x, z, fireStationFloor(x, z, cornerFloor(x, z, h))))))),
  }
}
