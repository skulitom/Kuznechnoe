import { yardLane } from './novYards.js'
import { pondRoad, northTrack, southTrack } from './forestPondPlan.js'
import { kniLoop } from './kniPlan.js'
import { monumentLoop, outsideMarket, stairAprons, stairways } from './novostroyekPlan.js'
import { replacedLink } from './novostroyekAscent.js'
import { onNorthRoad } from './northRoad.js'
import { isSpur } from './forestPlan.js'
import { quarryRoad } from './quarryWood.js'
import { footRoad, underHill } from './foothillRoad.js'
import { edgeRuns } from './streetLine.js'
import { laneWorks, onLane } from './lane.js'
import { climb } from './gagarinaFork.js'
import { onBathSteps } from './bathPlan.js'
import { flareDrive, flareTone } from './shopApproaches.js'
import { schoolDrive } from './schoolFront.js'
import { gardenDrive } from './stationGardens.js'
import { bendFootway } from './railBend.js'
import { fairDrive } from './fairPlan.js'
import { outsideYard } from './tsentralnayaPlan.js'
import { gravelWidth } from './roadSurface.js'
import { roadSections } from './paving.js'
import { courtRoad } from './gagarinaCourt.js'
import { gagarinaRoad } from './gagarinaStreet.js'
import { pionerskayaRoad } from './pionerskayaStreet.js'
import { zelyonayaRoad } from './zelyonayaStreet.js'
import { zaozyornayaRoad } from './zaozyornaya.js'
import { ladozhskayaRoad } from './ladozhskaya.js'
import { shkolnayaRoad } from './shkolnaya.js'
import { almazRoad } from './almaz.js'
import { gardenRoad } from './gardenStreets.js'
import { middlePaving, middleRoad } from './tsentralnayaHomes.js'
import { smoothTar } from './southRoadPlan.js'
import { novostroyekRoad } from './novostroyekRoad.js'
import { freshTar } from './novostroyekRoadPlan.js'
import { stationRoads } from './stationRoads.js'
import { molodyozhnayaRoad } from './molodyozhnayaStreet.js'
import { yubileynayaRoad } from './yubileynayaStreet.js'
import { dist, mix } from './lineGeometry.js'

const { atan2 } = Math

// Work in map order. A local builder can replace a mapped link or hand part
// of it back to the common road and marking rules below.
export function mappedRoads(roadLines, paving, { data, H, axes, hillside, frame, rod, cable, plants, boulder }) {
  const {
    strip, paths, apron, paint, roads, asphalt, gravel,
    roseRoad, forestLane, downhill, turnoff, footway, sandyPath, stationRoad, gardenLane, northRoad,
  } = paving
  const streetPools = []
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
    if (monumentLoop(line)) {
      strip(footway, line, 1.46, 0.044, 0xb29984, 2.34)
      strip(apron, stairAprons[0], stairways[0].width, .058, 0xa9a095, 2.4)
      strip(apron, stairAprons[1], stairways[1].width, .065, 0xb2a9a4, 3.48)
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
      // Ease the worn edge around the end pole of the power line.
      const path = line.slice(1)
      path.splice(2, 0, [1199.96, 106.52], [1202.14, 108.59], [1204.67, 110.23])
      strip(footway, path, w + 0.53, 0.048, 0xb4a696, 2.9)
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
  return streetPools
}
