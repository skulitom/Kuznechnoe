import { mail } from './plazas.js'
import { postOffice } from './postOffice.js'
import { pioneerGreen, hallId } from './pioneerGreen.js'
import { fountainCourt } from './fountain.js'
import { yardTracks, yardLane, yardFences } from './novYards.js'
import { eastJunction, garageRow } from './eastJunction.js'
import { pyaterochka } from './pyaterochka.js'
import { townEntrance } from './townEntrance.js'
import { forestPond } from './forestPond.js'
import { pondRoad, pondPaths, northTrack, southTrack } from './forestPondPlan.js'
import { mastRoad } from './mastRoad.js'
import { stonemason } from './stonemason.js'
import { kniLoop } from './kniPlan.js'
import { localFloor, outsideMarket } from './novostroyekPlan.js'
import { churchApproach } from './churchApproach.js'
import { wingGround } from './novostroyekWing.js'
import { ascentGround } from './ascentGround.js'
import { replacedLink } from './novostroyekAscent.js'
import { plots } from './upperPlots.js'
import { forestShoulders, onNorthRoad } from './northRoad.js'
import { lakeLane, lakeWoods } from './lakeWoods.js'
import { allotments } from './allotments.js'
import { isGarage, garageLane } from './garages.js'
import { yardRoofs } from './yardRoofs.js'
import { timberHouse, railOffice, formerToiletsId } from './railPlots.js'
import { dutyPost } from './dutyPost.js'
import { serviceBooths, transformerHouses } from './transformerHouse.js'
import { yardHouses, yubileynayaYards } from './yubileynayaYards.js'
import { courtWinter } from './courtWinter.js'
import { forestTracks, isSpur } from './forestPlan.js'
import { quarryRoad } from './quarryWood.js'
import { noise as forestNoise } from './stoneSurface.js'
import { parish } from './church.js'
import { churchFloor } from './churchPlan.js'
import { footRoad, underHill } from './foothillRoad.js'
import { pineTracks } from './ridgeClearings.js'
import * as T from 'three'
import { groundNormals, indexedNormals } from './meshNormals.js'
import { Numbers } from './numbers.js'
import { edgeRuns } from './streetLine.js'
import { propCells, propMesh } from './spatialBatches.js'
import { laneWorks, onLane } from './lane.js'
import { hillFixtures } from './lookout.js'
import { climb, forkGarden, forkMargin, forkWear } from './gagarinaFork.js'
import { shopId, courtFloor, shopLocal } from './shopPlan.js'
import { bathId, onBathSteps } from './bathPlan.js'
import { sunShop, finishBrickwork } from './sunShop.js'
import { shopYard } from './shopYard.js'
import { flareDrive, flareEnd, flareTone, shopWalks, shopVerges } from './shopApproaches.js'
import { drawDoorYards } from './doorYardModel.js'
import { centralFloor } from './centralPlan.js'
import { creekFloor } from './creekPlan.js'
import { roofField } from './roofWalk.js'
import { creekWorks, grit, valleyTower } from './creek.js'
import { westStairs, westRoad } from './westRoad.js'
import { parkedCars } from './parkedCars.js'
import { forecourt } from './forecourt.js'
import { platformWays, depotBuildings, railLocal, yardFrames } from './stationPlan.js'
import { platform as buildPlatform } from './platform.js'
import { lakeBeach } from './beach.js'
import { garageId as powerGarage } from './substationPlan.js'
import { yardWall } from './powerHousePlan.js'
import { substation } from './substation.js'
import { oldHouses } from './pionerskaya.js'
import { stadium } from './stadium.js'
import { schoolId } from './stadiumPlan.js'
import { schoolDrive, schoolGate } from './schoolFront.js'
import { pondAxes, forkPaving, pondGravel } from './pondFork.js'
import { cornerId, stationYard } from './stationYard.js'
import { driveMask } from './driveMask.js'
import { gardenDrive } from './stationGardens.js'
import { zelyonaya } from './zelyonaya.js'
import { stationPlots, laneSurface } from './stationPlots.js'
import { bendHouseId } from './railBendPlan.js'
import { crossingBuildings, crossingYard } from './crossingYard.js'
import { bendFootway, railBend } from './railBend.js'
import { sidingDetails } from './railFootpath.js'
import { levelCrossing } from './levelCrossing.js'
import { avenue } from './avenue.js'
import { oldGroves, oldTrees } from './oldTrees.js'
import { packedStreet, plainShoulder, snowNoise, troddenLane } from './junctionSnow.js'
import { timber, timberMesh } from './undergrowth.js'
import { knollRocks } from './pondGardens.js'
import { fairDrive, magnitId, kioskId } from './fairPlan.js'
import { hospital } from './hospital.js'
import { hospitalId, hospitalYardId, hospitalFloor } from './hospitalPlan.js'
import { restHouse } from './restHouse.js'
import { milkaFarm } from './milka.js'
import { barn as milkaBarn, milkaId } from './milkaPlan.js'
import { restHouseId, restHouseFloor } from './restHousePlan.js'
import { fireStation } from './fireStation.js'
import { fireStationId, fireStationFloor } from './fireStationPlan.js'
import { tsentralnaya } from './tsentralnaya.js'
import { everestRoom } from './everest.js'
import { gastronomRoom } from './gastronom.js'
import { pineRoadside } from './pineRoad.js'
import { beside, hallId as gymId, lane as gymLane, layby, path as gymPath } from './pineRoadPlan.js'
import { cornerFloor, cornerShops, everestId, groceryId, hotel, serviceHouse, muddyTrack, outsideYard, porchTrack } from './tsentralnayaPlan.js'
import { streetMarket } from './streetMarket.js'
import { lakeApproach, lakeRoad } from './lakeRoad.js'

import { crossingDetails } from './okunovka.js'
import { asphaltWear, footWear, gravelWidth, roadProfiles, roadVarying, shoulderWear, townAsphalt, unpavedWear } from './roadSurface.js'
import { footpaths, pathLift } from './footpaths.js'
import { woodland } from './patches.js'
import { pathNetwork, junctionSurface, onMouths, trimJunctions } from './pathJunctions.js'
import { roadCorners, cornerSurface, onCorners, trimCorners } from './roadCorners.js'
import { wornEdges } from './wornEdges.js'
import { drape, roadSections, crossSection, pavementLevels } from './paving.js'
import { courtRoad, gagarinaCourt } from './gagarinaCourt.js'
import { gagarinaRoad, gagarinaStreet, turnLawn } from './gagarinaStreet.js'
import { waterTower } from './waterTower.js'
import { towerId } from './waterTowerPlan.js'
import { pionerskayaRoad, pionerskayaStreet } from './pionerskayaStreet.js'
import { zelyonayaRoad, zelyonayaStreet } from './zelyonayaStreet.js'
import { isLaneHouse } from './zelyonayaPlan.js'
import { zaozyornayaRoad, zaozyornayaStreet } from './zaozyornaya.js'
import { isLakeHouse, isLaneWire } from './zaozyornayaPlan.js'
import { ladozhskayaRoad, ladozhskayaStreet } from './ladozhskaya.js'
import { isLadozhskayaHouse } from './ladozhskayaPlan.js'
import { standingWater } from './hike.js'
import { shkolnayaRoad, shkolnayaStreet } from './shkolnaya.js'
import { isShkolnayaHouse, onShkolnayaFloor, onShkolnayaPlots, schoolHouse } from './shkolnayaPlan.js'
import { outskirtWoods } from './outskirtWoods.js'
import { almazRoad, almazStreet } from './almaz.js'
import { onBackyard } from './backyardPlan.js'
import { backyards } from './backyards.js'
import { isAlmazHouse, markHouse, onAlmazFloor, onAlmazPlots } from './almazPlan.js'
import { gardenRoad, gardenStreets } from './gardenStreets.js'
import { middlePaving, middleRoad, tsentralnayaHomes } from './tsentralnayaHomes.js'
import { isMiddleHome } from './tsentralnayaHomesPlan.js'
import { isGardenStreetHouse, lakeLevel, onGardenFloor, onGardenStreets } from './gardenStreetsPlan.js'
import { oldSouth } from './outskirts.js'
import { southRoadside } from './southRoad.js'
import { isRoadHouse, smoothTar, wornTar } from './southRoadPlan.js'
import { looseGround } from './grit.js'
import { novostroyekRoad, novostroyekVerges, paleSand } from './novostroyekRoad.js'
import { freshTar } from './novostroyekRoadPlan.js'
import { stationRoads, stationRoadsides } from './stationRoads.js'
import { garageId } from './stationRoadsPlan.js'
import { molodyozhnayaFences, molodyozhnayaRoad, molodyozhnayaStreet } from './molodyozhnayaStreet.js'
import { yubileynayaFence, yubileynayaRoad, yubileynayaStreet } from './yubileynayaStreet.js'
import { annexeId, schoolAnnexe } from './schoolAnnexe.js'
import { houseOfCulture, stationBuilding } from './landmarks.js'
import { streetDetails } from './streets.js'
import { roadSigns } from './roadSigns.js'
import { hangLamp, roadsidePosts } from './lampPosts.js'
import { stairwell } from './stairwell.js'
import { residences } from './residences.js'
import { rand } from './landscape.js'
import { letGo, paintLater } from './latePaint.js'
import { frontNumbers, houseFronts, sandNumbers, vergeSand } from './streetPaint.js'
import { roofSnow } from './roofSnow.js'
import { dist, mix } from './lineGeometry.js'

const { sin, cos, PI, hypot, atan2 } = Math
const V = (x, y, z) => new T.Vector3(x, y, z)
const pick = (a) => a[Math.floor(rand() * a.length)]
export { dist, mix }
let shop
// Lend the workers of a paint shop to the town. Without them, or once the shop
// is closed, the page paints everything itself.
export const paintWith = help => { shop = help }
export function surface(width, height, draw, { away, ...options } = {}) {
  const map = new T.Texture()
  function paint() {
    const cv = document.createElement('canvas')
    cv.width = width
    cv.height = height
    // Paint in memory. A canvas on the GPU puts the painting off until the
    // texture is needed, and then the page waits for all of it.
    const strokes = draw(cv.getContext('2d', { willReadFrequently: true, ...options }), width, height)
    map.image = cv
    map.needsUpdate = true
    if (strokes?.next) paintLater(map, strokes)
    // The graphics card has it from then on, and the page can paint it again. On a phone the
    // sheets of all the rooms would take 350 MB.
    if (away) map.onUpdate = () => letGo(map, paint)
  }
  if (!away || !shop?.order(map, away, paint)) paint()
  map.anisotropy = 8
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  return map
}

// Thousands of faces share a few colours, and reading one takes three powers.
const tones = new Map()
function tone(colour) {
  if (typeof colour === 'object') return colour
  let found = tones.get(colour)
  if (!found) tones.set(colour, found = new T.Color(colour))
  return found
}
const square = [0, 1, 2, 0, 2, 3]

class Batch {
  static ground
  constructor(Kind) {
    this.Kind = Kind
    this.clear()
  }
  clear() {
    this.draped = [] // the runs of vertices that follow the ground
    this.vertices = new Numbers(this.Kind)
    this.uv = new Numbers(this.Kind)
    this.colours = new Numbers(this.Kind)
    this.index = new Numbers(Uint32Array)
  }
  face(pts, colour, uv, indices = square) {
    this.roof?.face(pts, indices)
    const { vertices, colours, index } = this, start = vertices.length / 3
    const { r, g, b } = tone(colour)
    let k = vertices.room(3 * pts.length), c = colours.room(3 * pts.length)
    const places = vertices.array, tints = colours.array
    for (const p of pts) {
      if (p.isVector3) {
        places[k++] = p.x
        places[k++] = p.y
        places[k++] = p.z
      } else {
        places[k++] = p[0]
        places[k++] = p[1]
        places[k++] = p[2]
      }
      tints[c++] = r
      tints[c++] = g
      tints[c++] = b
    }
    if (uv) {
      k = this.uv.room(uv.length)
      const { array } = this.uv
      for (let i = 0; i < uv.length; i++) array[k++] = uv[i]
    }
    k = index.room(indices.length)
    const { array } = index
    for (let i = 0; i < indices.length; i++) array[k++] = start + indices[i]
  }
  finish(scene, map = null, options = {}, cast = false, sharedMaterial = null) {
    const geo = new T.BufferGeometry()
    for (const [k, v, s] of [
      ['position', this.vertices, 3],
      ['color', this.colours, 3],
      ['uv', this.uv, 2],
    ]) {
      if (v.length) geo.setAttribute(k, new (this.Kind ? T.Float32BufferAttribute : T.BufferAttribute)(v.used, s))
    }
    const Index = this.vertices.length > 3 * 65535 ? T.Uint32BufferAttribute : T.Uint16BufferAttribute
    geo.setIndex(new Index(this.index.used, 1))
    indexedNormals(geo)
    for (const part of this.draped) groundNormals(geo, part)
    this.clear()
    const material = sharedMaterial ?? new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide, ...options })
    const mesh = new T.Mesh(geo, material)
    mesh.castShadow = cast
    mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }
}

// `breathe` gives the page a turn between two parts of the town.
export async function town(scene, data, H, season, assets, roadLookup, works, plants, overcast, shoreHeight = H, breathe = () => {}, groves = () => oldGroves(H)) {
  Batch.ground = H
  const boxes = [],
    lamps = [],
    rods = [],
    rocks = [],
    cables = new Numbers(),
    cableColors = new Numbers()
  const solid = new Batch(),
    walls = new Batch(),
    tops = new Batch()
  const roof = roofField(H)
  tops.roof = roof
  const rotation = new T.Quaternion(),
    up = V(0, 1, 0)
  // Poles, masts, signs and the legs of pylons stop a person like trunks: whatever is as thick as a
  // wrist, stands on the ground and is taller than he is. A piece that goes on where the one before
  // it ends, at `top` over X, Z, belongs to the same pole.
  let pole = {}
  function stand(x, low, z, top, r, X = x, Z = z) {
    if (r < .035 || r > .3 || top - low < .5) return
    if (low > pole.low + .3 && low < pole.top + .1 && top > pole.top && Math.hypot(x - pole.X, z - pole.Z) < .2) Object.assign(pole, { top, X, Z, r: Math.max(pole.r, r) })
    else pole = { x, z, low, top, r, X, Z }
    if (pole.at) plants.posts[pole.at] = top
    else if (top - pole.low > 2) {
      const ground = H(pole.x, pole.z)
      if (pole.low < ground + .45 && top > ground + 2.5) pole.at = plants.posts.push(pole.x, top, pole.z, pole.r) - 3
    }
  }
  function block(x, y, z, w, h, d, color, yaw = 0) {
    stand(x, y - h / 2, z, y + h / 2, Math.max(w, d) / 2)
    rotation.setFromAxisAngle(up, -yaw)
    boxes.push([new T.Matrix4().compose(V(x, y, z), rotation, V(w, h, d)), color])
  }
  function rod(a, b, r, c) {
    const d = b.clone().sub(a), [foot, head] = d.y < 0 ? [b, a] : [a, b]
    if (Math.abs(d.y) > 2 * Math.hypot(d.x, d.z)) stand(foot.x, foot.y, foot.z, head.y, r, head.x, head.z)
    rotation.setFromUnitVectors(up, d.clone().normalize())
    rods.push([new T.Matrix4().compose(a.clone().lerp(b, 0.5), rotation, V(r, d.length(), r)), c])
  }
  function cable(a, b, c = 0x605a51) {
    const col = new T.Color(c)
    // The ends are vectors or plain triples.
    for (const end of [a, b]) {
      if (end.isVector3) cables.push(end.x, end.y, end.z)
      else cables.push(...end)
    }
    cableColors.push(col.r, col.g, col.b, col.r, col.g, col.b)
  }
  function frame(x, y, z, a) {
    const c = cos(a), s = sin(a), local = (u, v, w) => V(x + c * u - s * w, y + v, z + s * u + c * w)
    const box = (u, v, w, width, height, depth, colour, turn = 0) =>
      block(x + c * u - s * w, y + v, z + s * u + c * w, width, height, depth, colour, a + turn)
    const lamp = (from, to, size) => hangLamp(lamps, rod, local(...from), local(...to), size)
    const flood = (u, v, w, side, size = 1) => {
      lamps.push({ bulb: local(u, v, w), angle: a + side * Math.PI / 2, size, flood: true })
    }
    // These keep their height above the ground beneath them, for things that lie along a slope.
    // A box leans with its ground, and its sides stay upright.
    const on = (u, v, w) => { const p = local(u, 0, w); return p.setY(H(p.x, p.z) + v) }
    const laid = (u, v, w, width, height, depth, colour) => {
      const [l, r, b, f] = [[-width, 0], [width, 0], [0, -depth], [0, depth]].map(([m, n]) => on(u + m / 2, v, w + n / 2).y)
      box(u, (l + r + b + f) / 4 - y, w, width, height, depth, colour)
      const { elements } = boxes.at(-1)[0]
      elements[1] = r - l
      elements[9] = f - b
    }
    return { local, box, on, laid, lamp, flood }
  }
  function instances(geo, collection, cast = true, parent = scene) {
    const material = new T.MeshLambertMaterial()
    material.userData.streetObjects = true
    for (const list of propCells(collection)) {
      const mesh = propMesh(geo, material, list)
      mesh.castShadow = cast
      mesh.receiveShadow = true
      parent.add(mesh)
    }
  }

  function building([id, ring, kind, levels, cladding]) {
    if (
      kind === 'church' ||
      kind === 'train_station' ||
      id === 23155802 ||
      id === cornerId ||
      oldHouses.has(id)
    )
      return
    if (
      kind === 'kindergarten' ||
      plots.has(id) || isLaneHouse(id) || isLakeHouse(id) || isLadozhskayaHouse(id) || isShkolnayaHouse(id) || isAlmazHouse(id) || isGardenStreetHouse(id) || isMiddleHome(id) || isRoadHouse(id) ||
      isGarage(id) ||
      id === shopId ||
      id === bathId ||
      id === timberHouse || id === railOffice || id === formerToiletsId ||
      serviceBooths.has(id) || yardHouses.has(id) || id === towerId ||
      depotBuildings.has(id) ||
      data.architecture[id] ||
      garageRow(id) ||
      id === 197684472 ||
      id === hallId || id === mail.id ||
      id === 1302596858 || id === annexeId ||
      id === magnitId || id === kioskId ||
      id === 171778300 || id === 799400803 || id === bendHouseId || crossingBuildings.has(id) ||
      id === hospitalId || id === hospitalYardId || id === restHouseId || id === fireStationId ||
      cornerShops.has(id) || id === hotel.id || id === serviceHouse.id || id === gymId ||
      id === milkaId || id === milkaBarn || id === garageId
    ) {
      // Keep the original seed sequence for unrelated scenery and trees.
      rand()
      rand()
      for (let i = 0; i < ring.length; i++) {
        const length = dist(ring[i], ring[(i + 1) % ring.length])
        if (length > 16 && levels >= 3)
          for (let t = 6; t < length - 2; t += 13) for (let j = 1; j < levels; j++) rand()
      }
      return
    }
    let floor = Math.min(...ring.map((p) => H(...p)))
    let length = 0,
      front
    for (let i = 0; i < ring.length; i++) {
      let a = ring[i],
        b = ring[(i + 1) % ring.length]
      if (dist(a, b) > length) {
        length = dist(a, b)
        front = [a, b]
      }
    }
    if (!length) return
    const [a, b] = front
    const angle = atan2(b[1] - a[1], b[0] - a[0])
    const levelsKnown = levels || (kind === 'apartments' ? 3 : 1)
    const h = levelsKnown * 3.1 + (levelsKnown === 1 ? 1.35 : 1.1)
    const y = Math.max(...ring.map((p) => H(...p))) + h
    const tall = levelsKnown > 1
    const shed =
      (kind === 'garages' || (length > 30 && !tall)) &&
      kind !== 'retail' &&
      kind !== 'office'
    let color = tall
      ? pick([0xf9eee0, 0xffecd1, 0xe2e0d0, 0xf6ebdd, 0xe9d7b3, 0xe7e5d8])
      : pick([0xf3e2b5, 0xb79068, 0xc19c71, 0xd9dee0, 0xefefde, 0xa2bbb3])
    if (id === powerGarage) color = 0xb3ac96
    if (kind === 'school' || cladding === 'brick') color = 0xfffaf1
    if (id === 223392936) color = 0xedba72
    let roof = tall
      ? pick([0x817971, 0x918d82, 0x666766, 0x7e827f, 0x9b715b])
      : pick([0x913f32, 0x7e5846, 0x696b67, 0x384f55, 0xb6593a, 0x697776, 0x427973])
    if (id === powerGarage) roof = 0xc4cccd
    if (id === -106) roof = 0x953b35
    for (let i = 0; i < ring.length; i++) {
      let p = ring[i],
        q = ring[(i + 1) % ring.length],
        len = dist(p, q)
      let pt = ([x, z], l) => [x, l, z]
      let face = (l, r) => [pt(p, l), pt(q, l), pt(q, r), pt(p, r)]
      if (id === powerGarage) {
        // The yard lies much lower than the lane. The control house has its door and windows on that side.
        const foot = Math.min(y - h + 0.59, Math.max(H(...p), H(...q)) + 0.55)
        for (const [l, r, low, high, base] of yardWall(p, q, floor - 1, foot, y)) {
          const [a, b] = [mix(p, q, l / len), mix(p, q, r / len)]
          solid.face([pt(a, low), pt(b, low), pt(b, high), pt(a, high)], base ? 0x8a8177 : color)
        }
        solid.face(face(y, y + 0.24), roof)
        continue
      }
      solid.face(face(floor - 1, y - h + 0.59), 0x8a8177)
      const u = Math.max(1, Math.round(len / 3.3)) / 6,
        v = levelsKnown / 6
      if (len > 2.9 && !shed) walls.face(face(y - h + 0.59, y), color, [0, 0, u, 0, u, v, 0, v])
      else solid.face(face(y - h + 0.59, y), color)
      // End the facade exactly at the fascia. A coplanar overlap here
      // made the brick and roof colours alternate with camera movement.
      solid.face(face(y, y + 0.24), roof)
      if (tall && len > 16) {
        const angle = atan2(q[1] - p[1], q[0] - p[0])
        const mid = mix(p, q, 0.43)
        let { box, local } = frame(mid[0], y - h, mid[1], angle)
        box(0, 1.6, 0, 1.8, 2.6, 0.35, 0x484746)
        box(0, 3, 0, 3, 0.23, 3, 0x83766a)
        tops.roof.awning(local, 0, 3.115, 0, 3, 3)
        if (levelsKnown >= 3)
          for (let t = 6; t < len - 2; t += 13) {
            const [x, z] = mix(p, q, t / len)
            for (let j = 1; j < levelsKnown; j++) {
              const { box } = frame(x, y - h + j * 3.1, z, angle)
              box(0, 0.5, 0, 3, 0.25, 2.2, 0xdad5c8)
              box(0, 1.03, 0, 3, 1, 2.1, pick([0xc8c6b9, 0xabc2c0, 0xe5e5de, 0xbdb3a5]))
              box(0, 1.57, 0, 3.1, 0.085, 2.2, 0x56595a)
            }
          }
      }
    }
    const flat = ring.map((p) => new T.Vector2(...p))
    tops.face(
      ring.map(([x, z]) => [x, y + 0.23, z]),
      roof,
      null,
      T.ShapeUtils.triangulateShape(flat, []).flat(),
    )
    if (!tall && ring.length === 4 && length < 31) {
      const i = ring.indexOf(a),
        c = ring[(i + 2) % 4],
        d = ring[(i + 3) % 4]
      const slope = Math.min(3, dist(b, c) * 0.27)
      const pt = ([x, z], dy) => [x, y + 0.24 + dy, z],
        r = pt(mix(a, d, 0.5), slope),
        s = pt(mix(b, c, 0.5), slope)
      tops.face([pt(a, 0), pt(b, 0), s, r], roof)
      tops.face([pt(c, 0), pt(d, 0), r, s], roof)
      for (const [l, m, n] of [
        [a, d, r],
        [b, c, s],
      ])
        solid.face([pt(l, 0), pt(m, 0), n], color, null, [0, 1, 2])
    } else if (tall) {
      let center = ring.reduce((p, q) => [p[0] + q[0] / ring.length, p[1] + q[1] / ring.length], [0, 0])
      for (let i = 4; i < length; i += 12) {
        let p = mix(mix(a, b, i / length), center, 0.21)
        block(p[0], y + 0.85, p[1], 1.3, 1.6, 0.9, 0xcac0a9, angle)
        block(p[0], y + 1.7, p[1], 1.55, 0.2, 1.15, 0x575a55, angle)
      }
    }
  }
  data.buildings.forEach(building)

  const pavementLevel = pavementLevels()
  const wooded = woodland(data.areas)
  const paths = pathNetwork(wooded)
  const walks = footpaths(wooded)
  const edges = wornEdges(data.buildings)
  for (const { width, line } of pineTracks) walks.add(line, width)
  // Each strip follows the sampled terrain and shares its UV distance across bends.
  function strip(batch, points, width, dy, color, repeat = 8, offset = 0) {
    const laid = width >= 1 && dy >= 0.034 && dy <= 0.09 && offset === 0
    const profile = laid && profiles.get(batch)
    const first = batch.vertices.length / 3
    const nominal = width
    if (laid && batch === gravel) width = gravelWidth(width)
    const sections = roadSections(points, Math.abs(offset) + width / 2)
    // Leave the specially shaded strips under the rail footbridge and
    // the wide school yard on their own materials.
    const foot = batch === footway && nominal <= 3.25 &&
      !points.some(([x, z]) => Math.abs(x - 274) < 15 && Math.abs(z + 104) < 14)
    if (!offset && (foot || (laid && batch === gravel && nominal < 2))) {
      walks.add(sections, nominal, batch === gravel)
      paths.add(sections, nominal, pathLift, 'foot')
      return
    }
    if (laid) {
      const surface = pathTypes.get(batch)
      // A paved walk is narrow enough for the gravel to spread over its end.
      const kind = surface === 'asphalt' ? (nominal < 2.4 ? undefined : 'hard') : surface && 'soft'
      dy = pavementLevel(points, width, dy, kind)
      // The third and fourth kinds of asphalt are rolled coats, smooth and cracked.
      // Their joints are drawn in the colour that the strip comes out in.
      const coat = batch === northRoad ? color === freshTar ? [0x82868a, 2] : color === smoothTar || color === wornTar ? [0x91908d, 2] : [0x8c8a87, 3] :
        [color, batch === asphalt ? 0 : batch === turnoff ? .85 : 1]
      if (surface && nominal <= 9) paths.add(sections, nominal, dy, surface, ...coat)
      // The smooth asphalt has its loose margin in a strip of its own, on the other roads it is part of the picture.
      if (surface) edges.strip(sections, width, dy, surface, batch === asphalt ? 0 : .6)
    }
    if (batch === roads && width > .4 && dy < .1) {
      const middle = offset ? sections.map(p => crossSection(p, offset)).map(([x, z]) => ({ x, z })) : sections
      edges.strip(middle, width, dy, 'margin', width)
    }
    let prev,
      s = 0
    const col = new T.Color(color)
    for (let i = 0; i < sections.length - 1; i++) {
      const a = sections[i],
        b = sections[i + 1],
        dx = b.x - a.x,
        dz = b.z - a.z,
        len = hypot(dx, dz)
      const count = Math.ceil(len / 24)
      const parts = b.arc ? 3 : 1
      for (let j = i ? 1 : 0; j < count + parts; j++) {
        const t = Math.min(1, j / count)
        const normal =
          j === 0 ? a : j >= count ? b : { x: a.x + t * dx, z: a.z + t * dz, nx: -dz / len, nz: dx / len }
        // Keep the blue beach fence outside the inside shoulder of the bend.
        // Crop the U coordinate by the same amount so the wheel paths stay put.
        const inset =
          batch === northRoad && normal.x < -725 && normal.z < -1480 && normal.z > -1575
            ? 1.49 * Math.min(1, (-normal.z - 1480) / 42, (1575 + normal.z) / 20)
            : 0
        const end = (k) => {
          const [X, Z] = crossSection(normal, k, j === 0 ? 2 : Math.max(0, j - count))
          return [X, H(X, Z) + dy, Z]
        }
        const flare = batch === gardenLane ? Math.max(0, (s + t * len - 38) * 0.31) : 0
        const left = end(offset - width / 2 + inset - flare),
          right = end(offset + width / 2 + flare)
        const v = (s + t * len) / repeat
        if (j > count && normal.turn * offset >= width / 2) continue
        if (prev) {
          const edge = [
            [prev[0][0], prev[0][2], prev[3], prev[2]],
            [prev[1][0], prev[1][2], 1, prev[2]],
            [right[0], right[2], 1, v],
            [left[0], left[2], inset / width, v],
          ]
          if (j > count && Math.abs(offset) <= width / 2) edge.splice(normal.turn > 0 ? 2 : 3, 1)
          drape(batch, edge, dy, col, H)
        }
        prev = [left, right, v, inset / width]
      }
      s += len
    }
    if (profile) profile.record(first, batch.vertices.length / 3, width, s / repeat * (flareEnd(points) ? -1 : 1))
    // The low sand under a shortcut has a frayed edge too, but no wheel
    // profile or flared end. Keep it below the walk and out of the road index.
    else if (batch === roads && width >= 1 && dy > 0 && dy < .034 && !offset)
      profiles.get(roads).record(first, batch.vertices.length / 3, width, 0)
  }
  const roseRoad = new Batch(),
    forestLane = new Batch(),
    downhill = new Batch(),
    turnoff = new Batch(),
    footway = new Batch(),
    sandyPath = new Batch(),
    stationRoad = new Batch(),
    gardenLane = new Batch(),
    northRoad = new Batch(),
    asphalt = new Batch(),
    gravel = new Batch(),
    roads = new Batch(),
    paint = new Batch()
  const apron = new Batch(Float64Array)
  const profiles = new Map([asphalt, gravel, roads].map(batch => [batch, roadProfiles()]))
  edges.collect(asphalt, H, 'asphalt')
  edges.collect(gravel, H, 'gravel')
  edges.collect(apron, H, 'slab')
  edges.collect(roads, H, 'margin')
  const pathTypes = new Map([
    [asphalt, 'asphalt'], [stationRoad, 'asphalt'], [gardenLane, 'asphalt'], [northRoad, 'asphalt'],
    [gravel, 'gravel'], [roseRoad, 'red'], [downhill, 'trail'], [turnoff, 'trail'],
    [forestLane, 'trail'], [footway, 'trail'], [sandyPath, 'trail'],
  ])
  const streetPools = []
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
  const roadLines = shore?.roads || data.roads
  const busLoop = kniLoop(roadLines)
  if (busLoop) strip(stationRoad, busLoop.line, 4.82, 0.079, 0x918e87, 5.65)
  for (let [line, w, dirt, name, bridge, stairs] of roadLines) {
    line = outsideMarket(line)
    if (!line) continue
    line = outsideYard(line)
    if (w === 1.55 && bendFootway(line, strip, asphalt)) continue
    if (dirt && w === 1.35 && line[0][0] === climb[0][0] && line[0][1] === climb[0][1]) {
      strip(footway, [...climb, ...line.slice(2)], 1.41, .049, 0xc4b399, 2.8)
      continue
    }
    if (gardenDrive(line)) {
      strip(gardenLane, line, w + 0.49, 0.076, 0x878183, 5.2)
      continue
    }
    if (line[0][0] === 1309.7 && line[0][1] === -330.1) {
      // The access to No. 13 blends into pale aggregate at the grass verge.
      strip(stationRoad, line, 4.12, 0.071, 0x897d72, 4.61)
      continue
    }
    if (fairDrive(line)) continue // inside the continuous paved forecourt
    if (line[0][0] === 1249.8 && line[0][1] === -147.8) {
      // Between the side street and Pionerskaya, Sadovaya is packed red earth.
      const turn = line.findIndex(([x, z]) => x === 1278 && z === -227.9)
      strip(roads, line.slice(0, turn + 1), gravelWidth(w), 0.052, 0xc6bba3)
      strip(asphalt, line.slice(0, turn + 1), w, 0.07, 0x808080)
      strip(downhill, line.slice(turn), w + 1.3, 0.075, 0xb5a095, 4.6)
      continue
    }
    if (line[0][0] === 1077.4 && line[0][1] === 318) {
      strip(roseRoad, line, 4.42, 0.064, 0xc7a693, 4.25)
      continue
    }
    if (line === pondRoad || (line[0][0] === 1807.5 && line[1][0] === 1778.5)) {
      strip(downhill, line, 8.25, 0.075, 0xc4b5a0, 6.9)
      continue
    }
    if (line === southTrack || line === northTrack) {
      strip(forestLane, line, w + 0.66, 0.054, 0xb7a48c, 5.16)
      continue
    }
    if (underHill(line)) {
      const main = footRoad(line)
      strip(forestLane, line, w + 0.7, main ? 0.067 : 0.058, main ? 0xcbb49d : 0xbaa28d, 5.16)
      continue
    }
    if (line === busLoop?.entry || line === busLoop?.exit) continue
    yubileynayaRoad(name, { strip, asphalt, roads, H, pools: streetPools })
    if (line[0][0]===1081.3 && line[0][1]===-173.4) {
      // The pavement past the hall is broad enough for the paired planters.
      strip(asphalt,line,2.88,0.079,0x938b85)
      continue
    }
    // The two walks beside the 8B memorial are paved together with
    // the island so that their joints follow the same grade.
    if ((line[0][0] === 1103 && line[0][1] === -165.4) ||
        (line[0][0] === 1105.8 && line[0][1] === -137.5)) continue
    // The OSM stair lines at 8B are two samples of one broad flight.
    if (
      stairs &&
      ((line[0][0] === 1088.7 && line[0][1] === -139.8) || (line[0][0] === 1112 && line[0][1] === -130.9))
    )
      continue
    if (dirt && [687.9, 845.5, 758.6].includes(line[0][0]) && [-54.8, -41.6, -129.6].includes(line[0][1])) {
      if (w < 2) strip(footway, line, 1.96, 0.048, 0xb9a88f, 2.94)
      else if (line[0][0] === 845.5) {
        // The main tyre tracks sweep west through the fork. Start the
        // southern branch inside that curve, beneath the continuous strip.
        strip(downhill, [[808.13, -2.87], ...line.slice(3)], w + 0.61, 0.067, 0xc0b4a4, 4.88)
      } else strip(downhill, line, w + 0.86, 0.071, 0xc0b4a4, 4.9)
      continue
    }
    if (replacedLink(line[0])) continue
    if (stairs && line[0][0] === 873.3 && line[0][1] === 1154.7) {
      strip(gravel, line.slice(0, 2), w, .041, 0x968371, 2.68)
      continue // the flight after the turn belongs to the station outbuilding
    }
    if (stairs && line[0][0] === 1284.5 && line[0][1] === -0.8) continue // two flights at No 4
    if (stationRoads(line, name, { strip, northRoad, roads, gravel, H })) continue
    const inTown = novostroyekRoad(line, name, w, { strip, northRoad, roads, H })
    if (inTown && line[0][0] === 1534.8) {
      // Fan the two minor roads into the curved pavement.
      strip(
        asphalt,
        [
          [1459.39, -81.4],
          [1454.1, -85.43],
          [1451.27, -88.22],
        ],
        7.4,
        0.081,
        0x818080,
        6.21,
      )
      strip(northRoad, [[1468.7, -61.26], [1469.1, -55.63], [1469.3, -53.5]], 7.66, 0.079, freshTar, 5.62)
    }
    if (inTown) continue
    if (line[0][0] === 1500.6 && line[0][1] === -70.2) {
      strip(footway, line, 1.46, 0.044, 0xb29984, 2.34)
      strip(
        apron,
        [
          [1460.61, -89.53],
          [1463.04, -90.45],
          [1467.21, -90.79],
        ],
        2.43,
        0.058,
        0xa9a095,
        2.4,
      )
      strip(
        apron,
        [
          [1488, -94.7],
          [1490.46, -95.93],
          [1494.63, -102.4],
        ],
        3.46,
        0.065,
        0xb2a9a4,
        3.48,
      )
      continue
    }
    if (flareDrive(line, w)) {
      // Already paved, but the lane beside it still has to meet its edge.
      paths.add(roadSections(line, w / 2), w, .066, 'asphalt', flareTone)
      continue
    }
    if (gagarinaRoad(line, name, w, { strip, asphalt, roads })) continue
    if (pionerskayaRoad(line, name, w, { strip, asphalt, roads, footway, H })) continue
    if (molodyozhnayaRoad(line, name, w, { strip, asphalt, gravel, roads, footway, H, pools: streetPools })) continue
    if (zelyonayaRoad(line, name, w, { strip, gravel, footway, boulder })) continue
    if (zaozyornayaRoad(line, name, w, { strip, gravel, footway, asphalt, boulder })) continue
    if (ladozhskayaRoad(line, name, w, { strip, asphalt, gravel })) continue
    if (shkolnayaRoad(line, w, { strip, asphalt, gravel, roads }) || almazRoad(line, { strip, gravel }) || gardenRoad(line, { strip, gravel }) || middleRoad(line, { strip, northRoad, gravel })) continue
    if (schoolDrive(line, w, { strip, asphalt, roads, H })) continue
    if (courtRoad(line, w, { strip, asphalt, stationRoad, footway, gravel, roads, apron, H })) continue
    // The service drive turns into the gravel apron behind Solnishko.
    // Avoid a second road, shoulder and footway crossing the same pad.
    if (line[0][0] === 1238.7 && line[0][1] === 9.1) {
      strip(gravel, line.slice(0, -1), w, 0.071, 0x9c948e, 4.28)
      continue
    }
    if (
      w < 2 &&
      ((line[0][0] === 1196.1 && line[0][1] === 84.8 && line[1][0] === 1199.8) ||
        (line[0][0] === 1191.3 && line[0][1] === 72.1 && line[1][0] === 1196.1))
    )
      continue
    // From the top tread to the junction the walking line is on the
    // raised gravel parking area. Only the continuation needs a path.
    if (w < 2 && line[0][0] === 1195.2 && line[0][1] === 87.2) {
      strip(footway, line.slice(1), w + 0.53, 0.048, 0xb4a696, 2.9)
      continue
    }
    if (w === 4 && line[0][0] === 933.5 && line[0][1] === -35.6) continue // paved by gagarinaCourt
    // The two unmarked sections meet midway between the bus turnouts.
    if (name === 'Приозерское шоссе' && line[0][0] === -36.02 && line[0][1] === -117.1) continue
    if (
      w === 4 &&
      ((line[0][0] === -179 && line[0][1] === -207.6) || (line[0][0] === -154.3 && line[0][1] === -242.2))
    ) {
      strip(stationRoad, line, w + 0.82, 0.079, 0x918e87, 5.65)
      continue
    }
    if (
      (line[0][0] === -319.4 && w === 5.8) ||
      (line[0][0] === -270.5 && w === 4) ||
      (line.at(-1)[0] === -27.86 && w === 4)
    ) {
      strip(northRoad, line, w + 0.87, 0.078, 0x96938c, 6.15)
      continue
    }
    if (line.at(-1)[0] === -244.7 && w === 4) {
      // The street to the south ends at the same corner and is paved throughout.
      const plant = Math.max(0, line.findIndex(([x]) => x === -610.8))
      if (plant) strip(gravel, line.slice(0, plant + 1), w + 1.3, .072, 0xdee4f8, 5.2)
      strip(northRoad, line.slice(plant), w + 0.87, 0.078, 0x96938c, 6.15)
      continue
    }
    if (quarryRoad(line, w, name)) {
      strip(gravel, line, w + .5, .068, 0xdee4f8, 5.2)
      continue
    }
    if (w < 2 && onBathSteps(line[0])) continue
    if (dirt && line[0][0] === -27.86 && line[1]?.[0] === 9.8) {
      // The narrow drive at No. 12 starts as two wheel tracks. They
      // meet at the wider patch beside the footpath to the rink.
      const start = line.slice(0, 3)
      strip(gravel, [line[0], [-21.65, -111.63]], 3.32, 0.065, 0xb0aaa2, 4)
      for (const side of [-0.77, 0.77]) strip(footway, start, 1.1, 0.061, 0xb0a392, 3.1, side)
      strip(gravel, line.slice(2), 3.14, 0.07, 0xb0aaa2, 4)
      continue
    }
    if (line[0][0] === -37.7 && line.at(-1)[0] === -66.8) {
      // Two ruts in the grass lead past the shop to the gardens.
      for (const side of [-0.72, 0.72]) strip(footway, line, 0.66, 0.05, 0xa3967e, 3.1, side)
      continue
    }
    if (!dirt && w > 6 && onNorthRoad(line[0])) continue
    if (isSpur(line)) continue
    if (yardLane(line)) {
      strip(downhill, line, w + 0.36, 0.071, 0xbfae9b, 4.35)
      continue
    }
    if (name === 'Центральная улица' && line[0][0] === 69.2) {
      const lane = data.roads.find(([p, w]) => w === 4 && p[0][0] === -192.8 && p[0][1] === -489.6)
      const join = mix(line[10], line[11], 0.68)
      // Narrow at the last garden. Hand over to gravel on a straight
      // segment past the turn, so both strips meet at the same angle.
      const end = mix(lane[0][0], lane[0][1], 0.55)
      middlePaving([...line.slice(0, 11), join, ...line.slice(11), end], { strip, northRoad, gravel })
      strip(downhill, [end, ...lane[0].slice(1)], 4.71, 0.074, 0xbcae9b, 4.55)
      continue
    }
    if (w === 4 && line[0][0] === -192.8 && line[0][1] === -489.6) continue
    if (name === 'Зелёная улица' && w === 3.45) {
      strip(roseRoad, line, w + 0.75, 0.081, 0xffffff, 4.8)
      continue
    }
    if (bridge && line[0][0] === 347.8 && line[0][1] === 8.2) continue
    if (line[0][0] === 338.7 && line[0][1] === 11.32) {
      strip(footway, line, 2.16, 0.044, 0xbfb7aa, 3.12)
      continue
    }
    if (line.at(-1)[0] === 347.8 && line.at(-1)[1] === 8.2) {
      const ramp = line.findIndex(([x, z]) => x === 400.9 && z === 23.9)
      strip(footway, line.slice(0, ramp + 1), 2.17, 0.047, 0xb5a592, 3.6)
      strip(turnoff, line.slice(ramp, ramp + 4).reverse(), 3.78, 0.065, 0x927565, 4.2)
      strip(turnoff, line.slice(ramp + 3, ramp + 5), 3.77, 0.065, 0x987861, 4.8)
      strip(downhill, line.slice(ramp + 4, ramp + 8), 5.2, 0.068, 0xc3b5ab, 3.9)
      strip(
        roseRoad,
        [
          [368.3, 9.41],
          [364.3, 7.56],
          [358.6, 6.12],
        ],
        3.06,
        0.073,
        0x666666,
        4.86,
      )
      strip(footway, line.slice(ramp + 7), 2.66, 0.06, 0xbeb4aa, 3.42)
      continue
    }
    if (name === 'Приозерское шоссе' && line[0][0] === 577 && line[0][1] === 832.4) {
      const b = line.findIndex(([x, z]) => x === 184.7 && z === 146.8)
      // Unmarked chipseal beside the level crossing. Join the painted
      // stretch on a straight section so both end profiles agree.
      const join = line.findIndex(([x, z]) => x === 458.1 && z === 724.2)
      const seam = mix(line[join], line[join + 1], .2)
      const approach = [...line.slice(0, join + 1), seam]
      strip(roads, approach, w + 1.38, .052, 0xbda893)
      strip(stationRoad, approach, w, .087, 0x969592, 7.6)
      const lane = line.findIndex(([x, z]) => x === -10.36 && z === -83.6)
      // In 2019 the asphalt was pale and worn smooth, with no lines left on it.
      // It ran between wide shoulders of reddish dirt.
      const south = [seam, ...line.slice(join + 1, b + 1)]
      strip(roads, south, w + 1.9, 0.052, 0xc3ad9c)
      strip(northRoad, lane > 0 ? [seam, ...line.slice(join + 1, lane + 1)] : south, w + 0.1, 0.088, smoothTar, 7.2)
      if (lane > 0) {
        strip(roads, line.slice(b), w + 2.2, 0.052, 0xb7a08c)
        strip(stationRoad, [...line.slice(lane), [-46.02, -127.605]], w + 0.93, 0.084, 0x898786, 7.78)
      }
      continue
    }
    if (
      dirt &&
      w === 4 &&
      [line[0], line.at(-1)].some(
        ([x, z]) =>
          (x === 271.48 && z === 317.49) || (x === 252.26 && z === 240.82) || (x === 273.57 && z === 373.66),
      )
    ) {
      strip(downhill, line, w + 0.92, 0.075, 0xbda997, 4.3)
      continue
    }
    // The chipped edge of the highway continues south to the garden drives.
    if (w === 6.05 && line.at(-1)[1] === -571.9) {
      const split = line.findIndex(([x, z]) => x === -250.2 && z === -401.6)
      if (split > 0) {
        // Meet on the straight, so the two end caps have the same tangent.
        const transition = mix(line[split - 1], line[split], 0.76)
        strip(
          stationRoad,
          [[-46.02, -127.605], ...line.slice(0, split), transition],
          w + 0.74,
          0.086,
          0x938f8d,
          7.84,
        )
        strip(northRoad, [transition, ...line.slice(split)], w + 0.86, 0.088, 0x999594, 7.2)
        continue
      }
    }
    if (
      w === 4 &&
      ((line[0][0] === -151.4 && line[0][1] === -437.1) ||
        (line[0][0] === -175.7 && line[0][1] === -467.4) ||
        (line[0][0] === -56.2 && line[0][1] === -378.3))
    ) {
      strip(downhill, [...line].reverse(), w + 0.82, 0.076, 0xbcae9b, 4.55)
      continue
    }
    if (onLane(line)) {
      laneWorks({ strip, line, frame, H, rod, cable, stationRoad, gravel, footway, roads, plants })
      continue
    }
    if (line.some(([x, z]) => Math.hypot(x - 1101, z + 166.2) < 0.45)) {
      dirt = false
      w = 2.18
    }
    // Separate the two woodland spurs at the west end of the parking area.
    if (line[0][0] === -828 && line[0][1] === -1582.3) {
      strip(forestLane, line.slice(0, 3), 3.32, 0.059, 0xbaa28d, 5.16)
      strip(downhill, line.slice(2), w + 0.54, 0.059, 0xa69784, 4.55)
      continue
    }
    if (line[0][0] === -826.3 && line[0][1] === -1586.2) {
      strip(footway, line, 1.57, 0.04, 0x9e907d, 2.67)
      continue
    }
    // The shoreline trail follows soft sand. Keep its navigable
    // centreline in the map without laying a hard road over the beach.
    if (Math.hypot(line[0][0] + 823.6, line[0][1] + 1571.2) < 0.25) {
      // The short footway ends on open ground just inside the second gate.
      strip(sandyPath, line, 2.26, 0.05, 0xbba58c, 1.94)
      continue
    }
    if (Math.hypot(line[0][0] + 809.9, line[0][1] + 1566.3) < 0.25) {
      // The ground material broadens through the gate and fades into
      // the strand. Resume a distinct footpath only beyond open sand.
      strip(footway, line.slice(3), 1.85, 0.059, 0x9e8c74, 3)
      continue
    }
    if (Math.hypot(line[0][0] + 814.8, line[0][1] + 1589.6) < 0.2) {
      // This entire loop is an open gravel apron. The shader draws
      // wheel marks directly on the sloping ground.
      continue
    }
    if (!stairs && line[0][0] === 1183.5 && line[0][1] === 406.8) {
      strip(roseRoad, line, 2.74, 0.059, 0xc7a693, 3.8)
      continue
    }
    if (bridge && Math.hypot(line[0][0] - 278.8, line[0][1] + 105.2) < 1) continue
    if (dirt && line.some(([x, z]) => Math.hypot(x - 644.4, z + 86.3) < 0.5)) {
      const fork = data.roads.find(([r]) => r[0][0] === 845.5 && r[0][1] === -41.6)[0]
      const through = [
        ...line.slice(0, -1),
        [801.2, -4.02],
        [805.55, -3.05],
        [807.24, -3.21],
        [810.27, -4.24],
        ...fork.slice(0, 3).reverse(),
      ]
      strip(downhill, through.slice(0, axes.left + 1), w + 0.84, 0.073, 0xc4baac, 5.1)
      strip(downhill, through.slice(axes.right), w + 0.84, 0.073, 0xc4baac, 5.1)
      continue
    }
    if (dirt && w === 3 && line[0][0] === -294.5 && line[0][1] === -356.2) {
      // The first metres lie under the forecourt of No. 5.
      strip(turnoff, [mix(line[0], line[1], .7), ...line.slice(1)], 3.58, 0.06, 0xaaa6a3, 4.9)
      continue
    }
    if (dirt && w === 3 && Math.hypot(line[0][0] - 580.1, line[0][1] + 118.6) < 0.4) {
      strip(turnoff, line.slice(axes.end), w + 0.47, 0.066, 0xbdb8b2, 4.3)
      continue
    }
    if (dirt && w < 2 && !stairs && line.some(([x, z]) => x > 220 && x < 370 && z > -150 && z < -80)) {
      // Turn through the last metre so the gravel meets the stair
      // squarely, rather than ending on a diagonal under one stringer.
      if (Math.hypot(line.at(-1)[0] - 278.8, line.at(-1)[1] + 105.2) < 0.1) {
        // The worn trail over both sidings is already in the ballast
        // material. Stop the separate footway below the first sleeper.
        const mouth = [[282.4, -110.29], [280.22, -106.09], [279.51, -105.37], [278.68, -105.175]]
        strip(footway, mouth, 2.12, 0.043, 0x98958c, 2.68)
      } else if (line[0][0] === 268.8 && line[0][1] === -103.1) {
        const exit = [[268.98, -103.14], [267.7, -102.87], [264.85, -101.26], ...line.slice(1)]
        strip(footway, exit, 1.66, 0.049, 0xb1a59b, 2.47)
      } else strip(footway, line, w + 0.73, 0.034, 0xc2bdb6, 3.65)
      continue
    }
    if (line[0][0] === 203 && line[0][1] === 2.2 && w === 3.15) {
      // The bend beside No. 6 has a narrow raised kerb. Stop it where
      // the path enters and where the drive opens onto the highway,
      // which it leaves at a sharp angle on one side.
      strip(stationRoad, line, w + 0.21, 0.071, 0xb3ada9, 5.2)
      for (const side of [-1, 1])
        for (const part of [[mix(line[0], line[1], side > 0 ? .15 : .5), ...line.slice(1, 4)], line.slice(3, 8)]) {
          strip(roads, part, 0.19, 0.086, 0x7a756d, 3.75, side * (w / 2 + 0.064))
          strip(roads, part, 0.135, 0.119, 0xc7c1b7, 3.75, side * (w / 2 + 0.073))
        }
      continue
    }
    if (line[0][0] === 150.2 && line[0][1] === 106.1 && w === 1.61) {
      strip(footway, line, w + 0.09, 0.061, 0xcac2b6, 3.07)
      continue
    }
    if (name === 'Приозерское шоссе' && w === 6.05) {
      strip(stationRoad, line, w + 0.74, 0.086, 0x938f8d, 7.84)
      continue
    }
    if (stairs) {
      if (hillside.add(line, w, stairs)) continue
      if (
        line.some(
          ([x, z]) => Math.hypot(x - 777.1, z - 1066.1) < 0.17 || Math.hypot(x - 810.1, z - 1113.1) < 0.28 ||
            Math.hypot(x - 869.6, z - 1197.2) < 0.3,
        )
      )
        continue
      const [x, z] = line[0],
        end = line.at(-1),
        ang = atan2(end[1] - z, end[0] - x)
      const len = dist(line[0], end),
        count = stairs[0] || Math.max(2, Math.round(len / 0.55))
      for (let j = 0; j < count; j++) {
        const [a, b] = mix(line[0], end, (j + 0.5) / count)
        const { box } = frame(a, H(a, b), b, ang)
        box(0, -0.055, 0, len / count + 0.01, 0.48, w, 0xb8b2a5)
        if (stairs[2] && j % 3 === 0) box(0, 0.64, w * 0.5, 0.055, 1.12, 0.055, 0x5f6968)
      }
      if (stairs[2])
        for (let j = 0; j < count; j++) {
          const pts = [j, j + 1].map((i) => {
            const [a, b] = mix(line[0], end, i / count)
            return frame(a, H(a, b), b, ang).local(0, 1.17, w * 0.5)
          })
          rod(...pts, 0.055, 0x5f6968)
        }
    }
    if (name === 'Привокзальная улица' && line.some(([x, z]) => z > 1030)) {
      strip(stationRoad, line, w + 0.71, 0.087, 0x808080, 7.92)
      continue
    }
    if (!dirt) {
      strip(
        roads,
        line,
        gravelWidth(w),
        w < 2 ? 0.036 : 0.052,
        name === 'Привокзальная улица' ? 0x837968 : 0xc6bba3,
      )
    }
    strip(dirt ? gravel : asphalt, line, w, w < 2 ? 0.055 : w < 5 ? 0.07 : 0.087,
      dirt ? 0xb0aaa2 : w < 2 ? 0xbeb8ad : 0x808080)
    if (w >= 7 && !dirt) {
      const at = name === 'улица Новостроек' ? line.findIndex(([x, z]) => x === 757.4 && z === 754) : -1
      if (at > 0 && at < line.length - 1) {
        // The dashed centre line stops short of the crossing. Round the bend the line is solid, in bendRoad.js.
        const bend = line.findIndex(([x, z]) => x === 868 && z === 724.1)
        strip(paint, [...line.slice(0, bend), [868.6, 723.3]], .102, .118, 0xe1ddce)
        strip(paint, [[754, 754.04], ...line.slice(at + 1)], .102, .118, 0xe1ddce)
        continue
      }
      strip(paint, line, 0.15, 0.118, 0xffffff)
      for (const side of [-1, 1])
        for (const run of edgeRuns(line, w, side, data.roads)) strip(roads, run, 0.12, 0.122, 0xeee5cd, 8, side * (w / 2 - 0.27))
    }
  }
  await breathe()
  creekWorks({ frame, rod, apron, H, scene, assets, Batch, season })
  // Keep removable beach fittings out of year-round street batches.
  function fixtureGroup(build) {
    const group = new T.Group()
    const fromBox = boxes.length, fromRod = rods.length
    build(group)
    if (boxes.length > fromBox) instances(new T.BoxGeometry(), boxes.splice(fromBox), true, group)
    if (rods.length > fromRod) instances(new T.CylinderGeometry(1, 1, 1, 6), rods.splice(fromRod), true, group)
    scene.add(group)
    return group
  }
  const updateBeach = lakeBeach({ scene, data, H: shoreHeight, frame, rod, rocks, solid, tops, assets, Batch, plants, roadLookup, season, fixtureGroup })
  // Cull the fine steelwork as a group when the yard is out of sight.
  const boxStart = boxes.length, rodStart = rods.length
  const { pins: yardPins, updatePower, updatePowerHouse } = substation({ data, scene, H, frame, rod, cable, Batch, assets, season, gravel, surface, plants }) ?? {}
  if (yardPins) {
    instances(new T.BoxGeometry(), boxes.splice(boxStart))
    instances(new T.CylinderGeometry(1, 1, 1, 6), rods.splice(rodStart))
  }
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
  const garageBatches = {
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
  const yard = new Batch()
  stationYard({ garageBatches, frame, H, rod, cable, solid, tops, yard, plants, roadLookup })
  await breathe()
  const gardenBoxes = boxes.length, gardenRods = rods.length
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
  stationPlots({ frame, H, brick: redWalls, rod, cable, solid, tops, plants, garageBatches, roadLookup, strip, gravel })
  dutyPost({ H, frame, rod, solid, tops, plants, petals, garageBatches, Batch, surface, scene, roadLookup })
  await breathe()
  if (data.buildings.some(([id]) => id === bendHouseId))
    railBend({ frame, H, rod, cable, solid, tops, plants, garageBatches, roadLookup, asphalt, Batch, scene, surface, assets, season, overcast })
  await breathe()
  stationRoadsides({ data, H, V, frame, rod, cable, solid, tops, plants, garageBatches, scene, season, overcast })
  await breathe()
  instances(new T.BoxGeometry(), boxes.splice(gardenBoxes))
  instances(new T.CylinderGeometry(1, 1, 1, 6), rods.splice(gardenRods))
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
  // Paving already follows the terrain with a physical height offset.
  // A slope bias drags it in front of contact shadows at grazing angles.
  const flat = { polygonOffset: true, polygonOffsetUnits: -1 }
  for (let [batch, texture, brightness] of [
    [asphalt, assets.asphalt_02, 1.45],
    [stationRoad, assets.asphalt_02, 1.36],
    [gardenLane, assets.asphalt_02, 1.36],
    [northRoad, assets.asphalt_02, 1.31],
    [gravel, assets.gravel_road, 1.34],
    [roseRoad, assets.gravel_road, 1],
    [yard, assets.gravel_road, 1.03],
    [forestLane, assets.gravel_road, 1.29],
    [downhill, assets.gravel_road, 1.37],
    [turnoff, assets.gravel_road, 1.16],
    [footway, assets.gravel_road, 1.24],
    [sandyPath, assets.gravel_road, 1.12],
  ]) {
    const mesh = batch.finish(scene, texture, flat)
    const profile = profiles.get(batch)
    if (profile) profile.attach(mesh)
    mesh.material.userData.pavement = true
    mesh.material.userData.unpaved = texture === assets.gravel_road && batch !== yard
    mesh.material.defines = {
      CITY_ASPHALT: batch === asphalt || batch === stationRoad || batch === gardenLane ? 1 : 0,
      STATION_ROAD: batch === stationRoad || batch === gardenLane ? 1 : 0,
      GARDEN_LANE: batch === gardenLane ? 1 : 0,
      WOODROAD: batch === northRoad ? 1 : 0,
      RED_GRAVEL: batch === roseRoad ? 1 : 0,
      GRAVEL: batch === gravel ? 1 : 0,
      YARD: batch === yard ? 1 : 0,
      TRAIL:
        batch === forestLane
          ? 5
          : batch === downhill
            ? 1
            : batch === turnoff
              ? 2
              : batch === footway
                ? 3
                : batch === sandyPath
                  ? 4
                  : 0,
    }
    const coverage = batch === yard ? driveMask(surface) : null
    mesh.material.onBeforeCompile = (s) => {
      courtWinter(s, season, assets)
      if (profile) roadVarying(s)
      if (coverage) s.uniforms.drive = { value: coverage }
      s.uniforms.season = season
      s.uniforms.factor = { value: brightness }
      s.uniforms.aggregate = { value: assets.rocky_gravel }
      s.fragmentShader =
        (batch === forestLane ? forestNoise + '\n' : '') +
        'uniform vec3 season; uniform float factor; uniform sampler2D aggregate; uniform sampler2D drive;\n' + snowNoise +
        s.fragmentShader.replace('#include <map_fragment>', '').replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        #if CITY_ASPHALT
          ${townAsphalt}
        #else
          vec3 surf=texture2D(map,vMapUv).rgb;
        #endif
        float worn=dot(surf,vec3(.8,1.3,.4));
        diffuseColor.rgb*=worn*worn*factor;
        #if YARD
          vec2 m=(vMapUv*5.2+vec2(24.,5.))/vec2(56.,32.);
          vec2 cover=texture2D(drive,m).rg;
          float chip=texture2D(aggregate,vMapUv*4.).g;
          float speck=texture2D(map,vMapUv*6.3).g;
          float edge=cover.r+.55*(surf.r-.42)+.86*(chip-.36)+.47*(speck-.46);
          if(edge<.51) discard;
          float fade=smoothstep(.51,.93,edge);
          diffuseColor.rgb*=mix(vec3(.35,.35,.2),vec3(.94,.93,.9),fade)
            *(.77+.43*cover.g)*(.7+.53*speck)*(.74+.5*chip);
          stony=.32*fade;
        #endif
        #if WOODROAD
          vec2 uv=vMapUv;
          float grit=texture2D(aggregate,uv*vec2(3.1,4.27)).g;
          float stone=texture2D(aggregate,uv.yx*vec2(.82,1.05)).r;
          float dust=texture2D(map,uv.yx*vec2(2.7,2.1)).g;
          float coarse=texture2D(aggregate,uv*vec2(.77,.119)).r;
          float wear=sin(uv.y*.604)+sin(uv.y*1.84+uv.x*.44);
          float lateral=abs(uv.x-.5+.009*wear+.004*sin(uv.y*11.83));
          float rim=lateral+.117*(grit-.26)+.07*(stone-.41)+.11*(dust-.35)+.013;
          if(rim>.492)discard;
          float berm=smoothstep(.314,.461,rim);
          float groove=abs(abs(lateral-.206+.006*wear)-.108);
          float tyre=1.-smoothstep(.014,.081,groove+.041*(grit-.23));
          vec2 t=vec2(uv.x+.037*wear,uv.y*.793+uv.x*.142);
          float patches=smoothstep(.344,.55,stone+.11*(grit-.3)+.036*wear);
          float repair=texture2D(map,t).g;
          float coat=mix(surf.g,repair,.24+patches*.63);
          float wornMix=clamp(coat*coat*6.3,.066,1.3);
          vec3 tar=vec3(.314,.303,.291)*wornMix*(.79+.58*dust)*(.94+.127*tyre);
          tar*=.72+coarse*.62+.18*grit+.072*wear;
          vec3 shoulder=vec3(.269,.215,.152)*(.57+.74*stone)*(.75+.9*grit);
          // A pale strip colour stands for the smooth old coat south of the town.
          float rolled=step(.6,vColor.r);
          // One with more blue than red is the newer coat on the road through the town. It is
          // darker and reaches further out before the sand begins.
          float fresh=step(vColor.r+.04,vColor.b);
          berm=mix(berm,smoothstep(.425,.486,rim),fresh);
          tar=mix(tar,vec3(.318,.311,.3)*(.8+.3*coarse+.22*dust)*(1.+.07*tyre),rolled*.8);
          tar=mix(tar,vec3(.232,.249,.272)*(.8+.3*coarse+.22*dust)*(1.-.06*tyre),rolled*fresh*.88);
          shoulder=mix(shoulder,vec3(.40,.315,.255)*(.69+.5*stone+.2*grit),rolled*.75);
          shoulder=mix(shoulder,vec3(.41,.36,.32)*(.73+.5*stone+.2*grit),rolled*fresh*.9);
          stony=.5*berm;
          diffuseColor.rgb=mix(tar,shoulder,berm)*(.93+.22*patches*(1.-rolled));
          worn=mix(.84,1.06,dust);
          vec2 place=vec2(1184.7,60.9)+mat2(.93356,.35843,-.35843,.93356)*courtXY;
          ${lakeLane}
        #endif
        #if STATION_ROAD
          vec2 uv=vMapUv;
          float edge=abs(uv.x-.5+.008*sin(uv.y*4.)+.012*sin(uv.y*1.8));
          float chips=texture2D(aggregate,uv*vec2(3.74,4.5)).g;
          float dust=texture2D(aggregate,uv.yx*.942).r;
          float grit=texture2D(map,uv.yx*vec2(2.7,5.)).r;
          float rim=edge+.14*(chips-.26)+.173*(dust-.41)+.155*(grit-.35)+.012;
          if(rim>.499)discard;
          float shoulder=smoothstep(.318,.471,rim);
          float patches=smoothstep(.34,.55,dust+.08*chips);
          vec3 asphalt=mix(diffuseColor.rgb,vec3(.268,.247,.223)*pow(max(.35,grit*2.81),1.15),.29+.29*patches);
          diffuseColor.rgb=mix(asphalt,vec3(.298,.253,.207)*(.6+1.2*chips),shoulder);
          stony=.5*shoulder;
          diffuseColor.rgb*=(.89+.56*dust)*(.83+.59*grit);
          float wet=smoothstep(.682,.75,dust+.19*grit+.034*sin(uv.y*33.));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.168,.149,.127),wet*.58);
          #if GARDEN_LANE
            ${laneSurface}
          #endif
        #endif
        #if RED_GRAVEL
          ${grit}
          if(courtXY.x> -95. && courtXY.y>221.){
            diffuseColor.rgb=mix(vec3(.32,.236,.209),vec3(.459,.352,.324),clamp(.13+.35*wheel+.33*chip,0.,1.))*clamp(.483+.52*textureGain+.12*chip,.48,1.41);
          }
        #endif
        #if CITY_ASPHALT && !STATION_ROAD
          ${asphaltWear}
        #endif
        #if CITY_ASPHALT
          ${forkWear}
        #endif
        #if GRAVEL
          ${unpavedWear}
        #endif
        #if TRAIL
          // Vary the worn width with sand, stones and vegetation. On the
          // turnoff the two wheel tracks separate past the first few metres.
          vec2 uv=vMapUv;
          float grain=texture2D(map,uv*vec2(5.2,6.4)).g;
          float pieces=dot(texture2D(aggregate,uv*vec2(2.1,2.56)).rgb,vec3(.57,1.25,.65));
          float sand=dot(texture2D(map,uv*.77).rgb,vec3(.52,1.48,.56));
          float x=abs(uv.x-.5+.018*sin(uv.y*2.1)+.022*sin(uv.y*4.28)+.073*(surf.r-.4));
          float rim=x+.122*(grain-.42)+.064*(pieces-1.)+.043*(sand-1.);
          float marks=1.-smoothstep(.024,.14,abs(x-.193));
          #if TRAIL==2
            float split=smoothstep(.0,.74,uv.y);
            float roots=abs(x-.214)+.128*(grain-.43)+.067*(pieces-1.)+.065*(sand-.96);
            rim=mix(rim,.32+roots,split);
          #endif
          #if TRAIL==3
            {
              ${footWear}
            }
            float stones=texture2D(aggregate,uv*vec2(1.75,1.91)).g;
            float grit=texture2D(aggregate,uv*vec2(4.72,5.77)).r;
            // Blend the coarser railway ballast out along the trail.
            float railway=1.-smoothstep(8.,20.,distance(courtXY,vec2(${shopLocal(273.8, -104.15).join(',')})));
            rim+=railway*(.158*(stones-.28)+.11*(grit-.32));
            diffuseColor.rgb*=mix(1.,clamp(.79+stones*.5+grit*.2,.41,1.54),railway);
            stony=max(stony,.7*railway);
            vec2 delta=vec2(1184.7,60.9)+mat2(.93356,.35843,-.35843,.93356)*courtXY-vec2(278.8,-105.2);
            vec2 bridge=mat2(-.97865,-.20552,.20552,-.97865)*delta;
            float occlusion=(1.-smoothstep(.51,1.24,abs(bridge.y)))*smoothstep(-.41,.16,bridge.x)*(1.-smoothstep(10.03,10.62,bridge.x));
            diffuseColor.rgb*=1.-.78*occlusion;
          #endif
          #if TRAIL==4
            rim+=.66*smoothstep(4.5,7.3,uv.y)+.081*pieces-.04;
          #endif
          #if TRAIL==1 || TRAIL==2
            // The pale compacted wheel lanes merge into loose gravel.
            float grit=texture2D(aggregate,uv.yx*vec2(1.21,1.05)).g;
            float flecks=texture2D(aggregate,uv*vec2(5.6,7.8)).b;
            float dust=texture2D(map,uv.yx*vec2(.49,.51)).r;
            rim+=.24*(grit-.29)+.25*(flecks-.27)+.19*(dust-.35)+.032;
            float lane=1.-smoothstep(.026,.124,abs(x-.183+.016*sin(uv.y*2.76))+.072*(grit-.26));
            float pebbles=pow(clamp(1.12*grit+1.79*flecks+.23,.34,1.57),1.59);
            float wash=texture2D(aggregate,uv*vec2(.83,.49)).r;
            lane*=smoothstep(.15,.43,wash+.06*sin(uv.y*.734));
            diffuseColor.rgb*=mix(vec3(1.01,.975,.931),vec3(1.055,1.06,1.065),lane)
              *mix(pebbles,1.,.68+.25*lane)*(.645+dust*1.11);
            float crystals=texture2D(aggregate,courtXY*1.23).g;
            diffuseColor.rgb*=mix(vec3(.932,.949,.995),vec3(1.08,1.02,.975),lane)
              *clamp(.9+.33*crystals,.59,1.54);
            marks*=.46+.29*lane;
            stony=mix(.44,.15,lane);
          #endif
          #if TRAIL==5
            vec2 soilUV=courtXY;
            float stone=texture2D(aggregate,soilUV*.34).g;
            float grit=texture2D(aggregate,soilUV*1.37).g;
            float moss=fbm(soilUV*1.19);
            float n=fbm(soilUV*6.);
            float rut=abs(x-.201+.016*sin(uv.y*3.4))+.112*(grit-.26)+.183*(n-.45)+.12*(moss-.46);
            float gritPatch=smoothstep(.46,.69,fbm(soilUV*.347)+.64*(grit-.28));
            float grass=smoothstep(.102,.181,rut+.049*sin(uv.y*1.654)+.029*sin(uv.y*4.1));
            vec3 soil=mix(vec3(.096,.067,.042),vec3(.326,.231,.152),smoothstep(.32,.72,moss+.36*(stone-.27)));
            soil*=clamp(.45+1.1*stone+.65*grit+1.37*(n-.52),.32,1.91);
            float debris=smoothstep(.53,.71,stone+.27*moss+.48*(grit-.32));
            soil=mix(soil,vec3(.503,.439,.391),max(.4*debris,.53*gritPatch));
            soil*=1.13+.27*gritPatch;
            vec3 herbs=mix(vec3(.032,.049,.012),vec3(.116,.144,.029),smoothstep(.34,.69,n+.31*(moss-.49)));
            herbs*=clamp(.16+1.83*n+1.14*(grit-.28),.29,1.56);
            herbs*=.58+.98*noise(soilUV*31.2);
            grass*=1.-.47*gritPatch;
            diffuseColor.rgb=mix(soil*vec3(1.67,1.78,1.81),herbs*1.24,grass);
            stony=mix(.24,.5,gritPatch)*(1.-grass);
            rim+=.131*(n-.46)+.078*stone-.024;
          #endif
          if (rim>.422)discard;
          float margin=smoothstep(.267,.456,rim);
          float chips=mix(1.,clamp(pieces*pieces,.44,1.86),.08+margin*.15);
          #if TRAIL==4
            stony=.2;
            sandy=.5;
          #endif
          #if TRAIL==5
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.059,.075,.024)*(.49+1.71*n),margin);
          #else
          diffuseColor.rgb*=mix(vec3(1.04,.936,.845),vec3(.54,.51,.381),margin);
          diffuseColor.rgb*=(.87+.14*marks)*(.81+grain*.5)*chips*(.68+.36*sand);
          #endif
          #if TRAIL==1
            // Feather the lane into the compressed aggregate at Solnishko.
            float joinYard = (1.-smoothstep(2.3,3.,abs(courtXY.x-23.7))) *
              smoothstep(-16.,-5.,courtXY.y)*(1.-smoothstep(-1.,1.,courtXY.y));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.207,.185,.162)*(.41+grain*1.54)*chips,joinYard*.78);
          #endif
        #endif
        #if CITY_ASPHALT || TRAIL==3
          ${forkMargin}
        #endif
        if(season.z>.5){
          float prints=texture2D(aggregate,vMapUv*vec2(4.71,6.21)).r;
          float sand=texture2D(aggregate,vMapUv*.922).b;
          #if (CITY_ASPHALT && !STATION_ROAD) || GRAVEL
            float track=roadWear;
          #elif TRAIL==3
            float track=marks;
          #else
            float track=1.-smoothstep(.03,.115,abs(abs(vMapUv.x-.5)-.217+.18*(prints-.35)));
          #endif
          float snow=smoothstep(.251,.482,prints*.578+surf.g*.328+sand*.273-track*.068);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.895,.926,.975)*(.56+.465*worn),.26+.701*snow);
          #if TRAIL==3
            vec2 foot=vec2(1184.7,60.9)+mat2(.93356,.35843,-.35843,.93356)*courtXY;
            if(distance(foot,vec2(273.8,-104.15))<26.){
              float bank=smoothstep(.19,.49,abs(vMapUv.x-.5)+.15*(prints-.43));
              vec3 tread=vec3(.79,.83,.88)*(.57+prints*.38+sand*.29);
              diffuseColor.rgb=mix(diffuseColor.rgb,tread,.43+.47*bank);
            }
          #endif
          #if WOODROAD || STATION_ROAD
            // Packed snow is nearly continuous between the lake and the junction.
            float lines=abs(abs(vMapUv.x-.5)-.186+.012*sin(vMapUv.y*1.7));
            float polished=1.-smoothstep(.011,.08,lines+.021*(prints-.39));
            vec3 packedSnow=vec3(.685,.734,.798)*(.89+.24*worn+.13*prints-.126*polished);
            float packedWeight=.61;
            #if WOODROAD
              // Overlapping tyres polish broad bands in the packed snow.
              // Fine ruts wind independently inside the older passes.
              float wander=.007*sin(1.7*uv.y)+.008*sin(.53*uv.y);
              float wheels=abs(uv.x-.5+wander+.008*(prints-.38));
              float lane=min(abs(wheels-.124),abs(wheels-.341));
              float ruts=min(lane,min(abs(wheels-.206-.015*sin(uv.y)),abs(wheels-.39)));
              float cut=1.-smoothstep(.001,.014,ruts);
              float polish=1.-smoothstep(.023,.109,lane);
              float gritLine=texture2D(aggregate,uv*vec2(10.,1.18)).r;
              float streak=texture2D(map,uv*vec2(8.,.27)).g;
              float roughBank=smoothstep(.379,.453,wheels+.16*(prints-.35));
              vec3 slush=vec3(.71,.72,.74)*(.59+gritLine*.94);
              float gritRim=smoothstep(.464,.528,gritLine*.58+prints*.52+.034*wear+.034*roughBank);
              float scratches=texture2D(aggregate,uv*vec2(5.8,.32)).r;
              float pitted=smoothstep(.421,.541,gritLine*.56+prints*.56+.013*wear);
              float sideRut=1.-smoothstep(.001,.036,abs(wheels-.343)+.007*wear);
              packedSnow*=vec3(.99,.95,.893)*(.84+.39*scratches-.24*pitted-.13*sideRut);
              slush*=1.-.78*gritRim;
              packedSnow*=.94+.25*streak-.235*polish-.154*cut*(.41+prints*1.26);
              packedSnow=mix(packedSnow,slush,.83*roughBank);
              packedWeight=.78;
              // At Okunovka the plough leaves a ridge of churned snow
              // outside the wheel tracks, with thin streaks of road grit.
              vec2 bend=vec2(1184.7,60.9)+mat2(.93356,.35843,-.35843,.93356)*courtXY-vec2(-650.,-1413.9);
              float descent=1.-smoothstep(36.,98.,length(bend));
              float ploughed=smoothstep(.328,.457,wheels+.021*wear+.043*(gritLine-.35));
              float fines=smoothstep(.23,.53,scratches+.14*wear+.39*(prints-.41));
              vec3 ploughSnow=vec3(.815,.842,.89)*(.67+.57*prints+.32*gritLine-.44*fines);
              packedSnow=mix(packedSnow,ploughSnow,.87*descent*ploughed);
              packedWeight+=descent*.16*ploughed;
            #endif
            #if STATION_ROAD
              // courtXY is a rotation about the centre of the market courtyard.
              vec2 town=vec2(1184.7,60.9)+mat2(.93356,.35843,-.35843,.93356)*courtXY;
              packedWeight*=1.-smoothstep(57.,86.,length(town-vec2(-202.,-319.)));
              // Parallel tyre grooves in the compacted strip. Offset the
              // passes just enough that the edges break up along the road.
              float tyre=abs(uv.x-.50+.009*sin(2.1*uv.y)+.014*(dust-.36));
              float groove=1.-smoothstep(.003,.018,min(abs(tyre-.159),abs(tyre-.201)));
              float tread=.67+.33*sin(uv.y*149.+3.*sin(tyre*133.));
              packedSnow*=1.-.054*polished-.127*groove*tread-.082*shoulder*(.4+chips);
              packedWeight*=1.21;
            #endif
            diffuseColor.rgb=mix(diffuseColor.rgb,packedSnow,packedWeight);
          #endif
          {
            vec2 town=vec2(1184.7,60.9)+mat2(.93356,.35843,-.35843,.93356)*courtXY;
            #if CITY_ASPHALT
              ${packedStreet}
            #endif
            ${plainShoulder}
            ${troddenLane}
          }
          // Snow fills the gaps between the stones. Boots leave it as uneven as sand.
          #if WOODROAD
            sandy=.5*berm;
          #elif STATION_ROAD
            sandy=.5*shoulder;
          #elif !CITY_ASPHALT
            sandy=.5;
          #endif
          #if !CITY_ASPHALT || STATION_ROAD
            stony*=.15;
          #endif
        }
      `,
        )
      if (batch === downhill || batch === turnoff)
        pondGravel(s, assets, batch === downhill ? 'through' : 'branch')
      if (batch !== asphalt) looseGround(s, assets)
    }
  }
  await breathe()
  const verges = roads.finish(
    scene,
    vergeSand(surface, sandNumbers(rand)),
    flat,
  )
  profiles.get(roads).attach(verges)
  verges.material.userData.pavement = true
  verges.material.userData.unpaved = true
  verges.material.onBeforeCompile = (s) => {
    roadVarying(s)
    s.uniforms.aggregate = { value: assets.rocky_gravel }
    courtWinter(s, season, assets)
    s.uniforms.season = season
    s.fragmentShader =
      'uniform vec3 season;uniform sampler2D aggregate;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      ${shoulderWear}
      ${paleSand}
      ${forkMargin}
      // Open sand has no line of travel to follow.
      vec2 fallen=vColor.g>vColor.r*1.04?courtXY*.62:vMapUv*2.3;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.844,.897,.96)*texture2D(map,fallen).r,season.z*.844);
      stony*=1.-.85*season.z;
      sandy=mix(sandy,.5,season.z);
    `,
      )
    looseGround(s, assets)
  }
  // Keep the scenery seed after retiring the painted track texture.
  for (let i = 0; i < 24000 * 5; i++) rand()
  const dashes = paint.finish(
    scene,
    surface(8, 64, (c) => {
      c.fillStyle = '#fffde4'
      c.fillRect(0, 0, 8, 28)
    }),
    { ...flat, alphaTest: 0.45 },
  )
  dashes.material.userData.pavement = true
  dashes.material.onBeforeCompile = s => {
    courtWinter(s, season, assets)
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float abrasion = texture2D(courtGrit, courtXY * 1.65).g;
      float faded = texture2D(courtGrit, courtXY * .32).r;
      float margin = abs(vMapUv.x - .5);
      float coverage = abrasion + .56 * faded - .14 * smoothstep(.26,.5,margin);
      if (coverage < .285 + .29 * courtWeather.z) discard;
      diffuseColor.rgb *= clamp(.28 + coverage, .47, 1.);
    `)
  }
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
  const trail = route.finish(scene, null, { ...flat, emissive: 0xd6650b })
  strip(narrow, guide, 0.34, 0.26, 0xffc662)
  liftRoute(narrow)
  const thread = narrow.finish(scene, null, {
    ...flat,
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
  // The last forecourts are laid by now, and hide the edges that they cover.
  const joins = paths.junctions(edges.paved, edges.yard)
  trimJunctions(joins, plants)
  const corners = roadCorners(paths.nodes.values(), edges.paved, paths.beside)
  trimCorners(corners, plants)
  edges.ends(paths.nodes.values())
  edges.draw({ scene, H, Batch, assets, season, plants })
  cornerSurface(corners, { scene, H, Batch, assets, season })
  junctionSurface(joins, { scene, H, Batch, assets, season })
  // How high loose ground lies on the soil where plants of the road edge can stand, and nothing on the roads and yards themselves.
  const rounded = onCorners(corners), worn = onMouths(joins)
  const footing = (x, z) => rounded(x, z, -.1) || worn(x, z) > .1 ? undefined : edges.footing(x, z)
  await breathe()
  finishBrickwork(redWalls, scene, surface, assets)
  const concrete = assets.concrete_wall_004
  const updateStairs = stairwell(scene, surface, !!shop)
  const updateOffice = stationBuilding({ roof, frame, scene, H, assets, rod, cable, apron: new Batch(), season, plants, petals, surface })
  await breathe()
  const plaza = apron.finish(scene, concrete, flat)
  plaza.material.userData.pavement = true
  plaza.material.onBeforeCompile = (s) => {
    courtWinter(s, season, assets)
    s.uniforms.season = season
    s.fragmentShader =
      'uniform vec3 season;\n' +
      s.fragmentShader.replace('#include <map_fragment>', '').replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 stone=texture2D(map,vMapUv).rgb;
      vec2 joint=abs(fract(vMapUv*2.0)-.5);
      float grooves=smoothstep(.494,.5,max(joint.x,joint.y));
      float grain=dot(stone,vec3(.35,.55,.1));
      float dust=dot(texture2D(map,vMapUv*4.).rgb,vec3(.35,.55,.1));
      float pitting=texture2D(courtGrit,courtXY*1.82).g;
      float age=texture2D(courtGrit,courtXY*.19).r;
      diffuseColor.rgb*=vec3(.98,.99,1.04)*(.17+grain*.89+dust*.31)*mix(1.,.65,grooves)
        *clamp(.95+.67*(pitting-.26)+.42*(age-.4),.58,1.34);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,.943,.982)*(.64+.67*dust),season.z*.82);
    `,
      )
  }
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
  markings.finish(scene, null, flat).material.userData.pavement = true
  parish({ scene, frame, rod, cable, tops, H, assets, season, Batch, overcast, plants, roadLookup })
  await breathe()
  solid.finish(scene, null, {}, true).material.userData.streetObjects = true
  walls.finish(scene, houseFronts(surface, assets, frontNumbers(rand)), {}, true)
  const roofs = tops.finish(scene, null, {}, true)
  roofSnow(roofs.material, season)
  await breathe()
  instances(new T.BoxGeometry(), boxes)
  instances(new T.CylinderGeometry(1, 1, 1, 6), rods)
  // They are drawn from copies. The functions returned below would keep the lists for good.
  boxes.length = rods.length = 0
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(cables.used, 3))
  g.setAttribute('color', new T.BufferAttribute(cableColors.used, 3))
  scene.add(
    new T.LineSegments(g, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.58 })),
  )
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
          courtFloor(
            x,
            z,
            hillside.height(x, z, residentialHeight(x, z, shore ? shore.height(x, z, ground) : ground)),
          ),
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
    onPad: edges.paved,
    yards: edges.laid,
    stairHeight: (x, z, h) =>
      churchFloor(x, z, localFloor(x, z, stairHeight(x, z, hospitalFloor(x, z, restHouseFloor(x, z, fireStationFloor(x, z, cornerFloor(x, z, h))))))),
  }
}
