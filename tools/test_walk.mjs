import assert from 'node:assert/strict'
import { lamps as pionerskayaLamps } from '../src/pionerskayaPlan.js'
import { gate as driveGate, lamps as molodyozhnayaLamps } from '../src/molodyozhnayaPlan.js'
import { lampPoles as zelyonayaLamps } from '../src/zelyonayaPlan.js'
import { lampPoles as zaozyornayaLamps } from '../src/zaozyornayaPlan.js'
import { lampRow, lampRowNorth } from '../src/southRoadPlan.js'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { captureMouse, mouseLook, walkLens } from '../src/mouseLook.js'
import {
  centre,
  benches,
  flags,
  localFloor,
  market,
  marketApron,
  marketLift,
  marketLawns,
  outsideMarket,
  windowSteps,
  onServiceApron,
  stairways,
  supermarketCars,
  wingId,
  wing,
  upperOutline,
  wingDeck,
  wingStairs,
  bankStairs,
  footStairs,
  gradeServiceYard,
  docks,
  dockStairs,
  storeShed,
  binFence,
  yardBins,
  palletStacks,
  shopFloor as deliveryLevel,
  wingRails,
  landing,
  whiteBlueWhite,
  level as stoneFloor,
} from '../src/novostroyekPlan.js'
import { gardens, gardenEdges, pathBounds } from '../src/allotmentPlan.js'
import { plotPlan, gardenFences, plotCars, plotDrives } from '../src/upperPlots.js'
import {
  rinkPoint,
  boards,
  gates,
  centralFloor,
  iceLevel,
  clearing,
  sheds,
  gymPoint,
  bars,
} from '../src/centralPlan.js'
import { audit } from './check_grades.mjs'
import { works } from '../src/stationRoadsPlan.js'
import {
  railPoint,
  yardCars as stationYardCars,
  yardPanels,
  railLocal,
  bearing,
  flights,
  accessRamp,
  express,
  coaches,
  blueW,
  aboard,
  trainBlocked,
  stepRise as coachStep,
  islandTrain,
  stationFloor,
  stationSurface,
  deck,
  lower,
  island,
  board,
  datum,
  platformWays,
  serviceWagons,
  shunter,
  yardTowers,
} from '../src/stationPlan.js'
import {
  cutExcavation,
  courses,
  excavation,
  forestTracks,
  wallDistance,
  ruinsFloor,
  ruinsPoint,
  ruinsLocal,
  wallTop,
  trunks,
  trail,
  trackMargin,
} from '../src/forestPlan.js'
import {
  lanePoint,
  laneCars,
  laneLamps,
  laneHatch,
  onLane,
  onPorchPath,
} from '../src/lane.js'
import { bankPath, climb, gablePath, bankTrees, gradeBank, forkGarden, forkBalconies, forkRim } from '../src/gagarinaFork.js'
import { hill, hillPaths, hillPoint, hillRock, shelf, bankRock } from '../src/lookout.js'
import { outcropSurface } from '../src/outcrop.js'
import { jointed, rockBack } from '../src/outcropPlan.js'
import { findPlaces, placeWork, sharePlaces, withPlaces } from '../src/groundPlaces.js'
import { depot, mail, planCoordinates } from '../src/plazas.js'
import { finlandLine, ladogaLine, carPoster, hallPoster, nearDiagram } from '../src/railDiagram.js'
import {
  axis,
  doorAction,
  doorPlanes,
  useDoor,
  slideDoor,
  shopCoords,
  inShop,
  fixtures,
  gate,
  gateOpening,
  tillRows,
  scanPhase,
  shelfX,
} from '../src/marketPlan.js'
import { checkoutStaff } from '../src/marketStaff.js'
import { coolerLoop, registerSounds, storeLevel, tillMix } from '../src/marketAudio.js'
import { groceryShelves } from '../src/marketShelves.js'
import { groceryPrint } from '../src/marketPrint.js'
import { displays, range } from '../src/marketRange.js'
import { bounds, eyeHeight, walker } from '../src/walk.js'
import { oldWest } from '../src/hikePlan.js'
import { openGround } from '../src/outskirts.js'
import { climbWood } from '../src/climbPlan.js'
import { roofField } from '../src/roofWalk.js'
import { places } from '../src/places.js'
import { waterField } from '../src/swimming.js'
import { journey } from '../src/world.js'
import { sampler } from '../src/landscape.js'
import { addCrown, heldAt, plantShrub, plantTree } from '../src/treePlacement.js'
import { treeShade } from '../src/treeShade.js'
import { driftingLeaves } from '../src/forestFloor.js'
import { lilyBeds, waterLilies } from '../src/waterLilies.js'
import { partPlants, plantPatches, wildPlants } from '../src/wildPlants.js'
import { everyPatch } from './everyPatch.mjs'
import { nearbyTrees, treeLimits, treeShape } from '../src/treeDetail.js'
import { footpaths, pathLift } from '../src/footpaths.js'
import { roadProfiles, gravelWidth } from '../src/roadSurface.js'
import { streetCovers } from '../src/streets.js'
import { pathNetwork, trimJunctions, junctionSurface } from '../src/pathJunctions.js'
import { paving, roadSections, crossSection, pavementLevels } from '../src/paving.js'

import {
  eastMap,
  eastGrade,
  basinDistance,
  pineDistance,
  pineTrail,
  trailX,
  ridgeOpening,
  ridgeHeight,
  glade,
  ledge,
  woodlandRoad,
  bendRoad,
} from '../src/eastRidge.js'
import { outlineDistance, pathDistance, pinePaths, sedgeDistance, stripDistance } from '../src/ridgeClearings.js'
import { courtWinter } from '../src/courtWinter.js'
import { eastSurface, groundNoise, noise } from '../src/stoneSurface.js'
import { onKnoll, plantThicket, thicketDistance } from '../src/churchThicket.js'
import { footRoad, paces, plantFoothill, roadWidth, underHill } from '../src/foothillRoad.js'

const sourceTown = JSON.parse(readFileSync('public/geo/town.json', 'utf8'))
const town = eastMap(sourceTown)
const raw = readFileSync('public/geo/height.bin')
const H = sampler(new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2))
// The ground as the game shapes it, with the level beds of the yards and the quarry road.
const shaped = () => {
  const grid = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
  eastGrade(grid, town)
  return sampler(grid)
}

import { catPurr, layers as natureLayers, natureMap, thunderSound } from '../src/ambience.js'
import { thunderstorm } from '../src/thunderstorm.js'
import { forks } from '../src/lightning.js'
import { snowPlay, printLife, sparkLife, markLife, maxMarks } from '../src/snowPlay.js'
import { cats, visitors, albumCats, neighbourhoodCats } from '../src/cats.js'
import { hiders } from '../src/hiders.js'
import { catPaths } from '../src/catPaths.js'
import { catModel, strideLength } from '../src/catModel.js'
import { album, heldItem, pocket, slotKey, slotKeys } from '../src/pocket.js'
import { carried } from '../src/items.js'
import { secrets } from '../src/secrets.js'
import { roadIndex as mapRoads, searchIndex, labelSpace, mapScale } from '../src/mapLayout.js'
import { greenRails, stumpPosition } from '../src/westLayout.js'
import { houseNumber } from '../src/mapText.js'

test('map search finds the same destination in either language and excludes remote road fragments', () => {
  const { streets } = mapRoads(town.roads)
  const find = searchIndex(places, streets)
  assert.equal(find('вокзал')[0].id, 'station')
  assert.equal(find('station')[0].id, 'station')
  assert.equal(find('ОКУНЕВКА')[0].id, 'beach')
  assert.equal(find('Okunevka')[0].id, 'beach')
  assert.equal(find('Yubile')[0], find('Юбилейная')[0])
  assert.ok(find('Юбилейная')[0].lines.length)
  assert.equal(find('Пятерочка')[0].id, 'pyaterochka')
  assert.deepEqual(find('xyzwoooo'), [])
  for (const { pose: [x, z], angle } of streets) {
    assert.ok(openGround(x, z), `${x} ${z}`)
    assert.ok(Math.abs(angle) <= Math.PI / 2)
  }
  const cross = [[[-3000, 0], [-3000, 0], [3000, 0]], 6, false, 'Cross']
  const outside = [[[3000, 0], [4000, 0]], 6, false, 'Outside']
  const roads = mapRoads([cross, outside])
  assert.equal(roads.streets.length, 1)
  assert.ok(Math.abs(roads.streets[0].pose[0] - (oldWest + climbWood.east) / 2) < 15)
})

test('a newcomer can look up activities and supplies without knowing the place names', () => {
  const find = searchIndex(places, [])
  for (const [id, ...queries] of [
    ['church', 'church', 'церковь'],
    ['church-ridge', 'church overlook'],
    ['milka', 'cafe', 'кафе Милка', 'museum', 'музей'],
    ['pyaterochka', 'супермаркет', 'grocery'],
    ['sunshop', 'toys', 'fireworks', 'бенгальские огни', 'ice cream'],
    ['vulkan', 'веревка', 'rope', 'snow slider'],
    ['tsentralnaya', 'Эверест', 'Everest'],
    ['rink', 'ice rink', 'каток'],
    ['hike', 'hiking', 'поход'],
  ]) {
    for (const query of queries) assert.equal(find(query)[0]?.id, id, query)
  }
  for (const query of ['fishing rod', 'удочка'])
    assert.deepEqual(find(query).map(p => p.id).sort(), ['tsentralnaya', 'vulkan'])
})

test('number labels fall on the footprint even when a courtyard occupies its centre', () => {
  const l = [[0, 0], [60, 0], [60, 9], [10, 9], [10, 37], [0, 37]]
  const label = houseNumber(l, '3Б')
  assert.equal(label.number, '3Б')
  assert.ok(label.x < 10 || label.z < 9)
  for (const [, ring, , , , number] of town.buildings) {
    if (!number) continue
    const { x, z } = houseNumber(ring, number)
    assert.ok(Number.isFinite(x) && Number.isFinite(z))
  }
})

test('map scale fits the available pixels at every zoom and labels avoid controls and each other', () => {
  for (const s of [.09, .18, .62, 1.85, 3.2, 6]) {
    for (const w of [69, 122]) {
      const { metres, pixels } = mapScale(s, w)
      assert.equal(metres * s, pixels)
      assert.ok(pixels <= w && pixels >= w * .39)
    }
  }
  const layout = labelSpace(420, 780, [{ left: 0, top: 0, right: 420, bottom: 100 }])
  assert.equal(layout.pin(205, 60, 114, 34), undefined)
  assert.equal(layout.pin(170, 140, 144, 34).below, true)
  assert.equal(layout.reserve(170, 150, 38, 38), false)
  assert.ok(layout.pin(25, 227, 138, 34).shift > 0)
  assert.equal(layout.pin(24, 225, 145, 34), undefined)
})
import { rockShip } from '../src/rockShip.js'
import { ridgeCaps, ridgePoint } from '../src/forestPlan.js'
import { atSpillway, culvertInlet } from '../src/shoreline.js'
import { beachReeds, eastBeachWalk, sandTrack } from '../src/shoreAccess.js'

test('all three stonemason benches face the carving and let the walker get up on the paving', () => {
  const s = { mode: 'walk', season: 1, pitch: 0.47 }
  const p = walker(town, s, false, (x, z) => localFloor(x, z, H(x, z)), H)
  for (const b of benches) {
    const dx = centre[0] - b.x, dz = centre[1] - b.z
    assert.ok((dx * Math.sin(b.a) - dz * Math.cos(b.a)) / Math.hypot(dx, dz) > 0.99)
    for (const exit of ['interact', 'move', 'jump']) {
      p.reset()
      const [x, z] = b.point(0, -1.46)
      Object.assign(s, { x, z, yaw: Math.PI - b.a, pitch: 0.47 })
      assert.deepEqual(p.start(x, z, 0), { x, z })
      assert.ok(p.toggleSeat())
      p.step(0.6, 0, 0, false)
      assert.ok(s.seat && !s.seatMotion)
      assert.ok(Math.abs(p.surface(s.x, s.z) + eyeHeight(s) - stoneFloor - 1.285) < 0.001)
      assert.ok(-dx * Math.sin(s.yaw) - dz * Math.cos(s.yaw) > 3.7)
      const seat = s.seat
      s.yaw += 0.37
      p.step(0.5, 0, 0, false)
      assert.equal(s.x, seat.x)
      assert.equal(s.z, seat.z)
      if (exit === 'interact') p.toggleSeat()
      if (exit === 'jump') p.jump()
      if (exit === 'move') p.step(0.05, 0, -1, false)
      assert.ok(!s.seat && !s.jump)
      assert.ok(!p.start(s.x, s.z, 0).error)
    }
  }
})

test('a second visitor can sit beside a friend and airborne walkers cannot sit', () => {
  const b = benches[1]
  const [x, z] = b.point(0, -1.46)
  const s = { x, z, mode: 'walk', season: 1, yaw: Math.PI - b.a, pitch: 0.21 }
  const p = walker(town, s, true, () => stoneFloor, H)
  s.jump = 0.2
  assert.equal(p.toggleSeat(), false)
  s.jump = 0
  s.yaw += Math.PI
  assert.equal(p.toggleSeat(), false)
  s.yaw -= Math.PI
  const first = p.seatAction()
  assert.ok(p.toggleSeat({ x: first.x, z: first.z, seatYaw: first.yaw }))
  assert.ok(Math.hypot(s.x - first.x, s.z - first.z) > 0.5)
  assert.ok(!s.seatMotion)
  // Whoever follows the link to somebody on a bench arrives in front of them, a
  // few steps away, wherever the sitter happens to look.
  for (const slot of [1, 2, 3]) for (const yaw of [first.yaw, first.yaw + 1.4, first.yaw - 1.4]) {
    const at = p.beside({ x: first.x, z: first.z, y: stoneFloor, yaw, seatYaw: first.yaw }, [], slot)
    const dx = at.x - first.x, dz = at.z - first.z, far = Math.hypot(dx, dz)
    assert.ok(far > 1.7 && far < 3.6, `${far} m away`)
    assert.ok((-dx * Math.sin(first.yaw) - dz * Math.cos(first.yaw)) / far > .6, 'in front')
  }
  p.reset()
  assert.ok(!s.seat && !s.seatMotion)
})

import { blastAt, blastCooldown, quarryEvents, tremor } from '../src/quarry.js'
import { groundRoll, quarryReport } from '../src/quarryAudio.js'

test('a quarry shot trembles underfoot, then arrives at the speed of sound, without lasting camera offsets', () => {
  const yard = blastAt(town.buildings, { x: 1193, z: 66.9 })
  const pit = blastAt(town.buildings, { x: 953, z: -1519 })
  const far = blastAt(town.buildings, { x: 123, z: 1600 })
  const inside = blastAt(town.buildings, { x: 1192, z: 60 }, true)
  assert.ok(pit.strength > yard.strength && yard.strength > far.strength)
  for (const e of [pit, yard, far]) {
    assert.ok(Math.abs(e.air * 343 - e.distance) < 1e-6)
    assert.ok(e.ground < e.air / 5)
  }
  assert.ok(yard.rattle > 0.15 && inside.rattle > yard.rattle)
  assert.equal(pit.rattle, 0)
  assert.equal(blastAt([], { x: 1193, z: 66.9 }).rattle, 0)
  // Facing the pit, turned left of it, then turned right of it.
  const toPit = Math.atan2(1193 - 555, 66.9 + 1745)
  for (const [turn, side] of [[0, 0], [0.5, 1], [-0.5, -1]])
    assert.equal(Math.sign(+blastAt([], { x: 1193, z: 66.9, yaw: toPit + turn }).bearing.toFixed(6)), side)
  const strongest = (e, jolt) => {
    let most = 0, last
    for (let t = 0; t < e.air + 6; t += 0.004) {
      const v = tremor({ ...e, elapsed: t })
      if (t <= e.ground) assert.equal(v, null)
      if (!v) continue
      for (const k in v) assert.ok(Number.isFinite(v[k]), k)
      assert.ok(Math.hypot(v.x, v.y, v.z) < 0.16 && Math.abs(v.roll) < 0.04)
      if (last) assert.ok(Math.abs(v.pitch - last.pitch) < jolt, `jolt at ${t}`)
      last = v
      most = Math.max(most, Math.hypot(v.pitch, v.yaw))
    }
    const rest = tremor({ ...e, elapsed: e.air + 3 })
    assert.ok(!rest || Math.hypot(rest.pitch, rest.yaw) < 0.0004, 'it dies away')
    return most
  }
  // In town it swells and fades, and no single frame may jolt the view.
  const near = strongest(pit, 0.008), town_ = strongest(yard, 0.0024), edge = strongest(far, 0.0024)
  assert.ok(town_ > 0.008 && town_ < 0.016, `town shake ${town_}`)
  assert.ok(near > 2 * town_ && near < 0.06 && town_ > 1.3 * edge, `${near} ${town_} ${edge}`)
  // Every step towards the pit is felt, right up to the drill holes.
  const steps = [3000, 2000, 1300, 800, 450, 250, 120].map(d => strongest(blastAt([], { x: 555, z: -1745 + d }), 0.04))
  for (let i = 1; i < steps.length; i++) assert.ok(steps[i] > 1.12 * steps[i - 1], steps.join(' '))
  assert.ok(steps.at(-1) < 0.12)
})

test('the pressure wave pushes a walker near the pit away from it, whichever way they look', () => {
  for (const yaw of [0, 1, 2.5, 4, 5.5]) {
    const e = blastAt([], { x: 555 + 90, z: -1745 + 120, yaw })
    const push = { ...tremor({ ...e, elapsed: e.air + 0.05 }) }, still = { ...tremor({ ...e, elapsed: e.air + 0.05, bearing: 0, ahead: 0 }) }
    const right = push.x - still.x, back = push.z
    // From the camera's own axes to the map's.
    const x = right * Math.cos(yaw) + back * Math.sin(yaw), z = -right * Math.sin(yaw) + back * Math.cos(yaw)
    assert.ok(Math.hypot(x, z) > 0.02 && (x * 90 + z * 120) / Math.hypot(x, z) / 150 > 0.99, `${yaw}: ${x} ${z}`)
  }
})

test('quarry scheduling counts eligible walks only and a manual or shared blast restarts the interval', () => {
  const s = { mode: 'map', timeOfDay: 'daytime', x: 1193, z: 67 }
  const felt = [], heard = [], sent = []
  const q = quarryEvents({ state: s, buildings: town.buildings, inside: () => s.indoors,
    feel: event => felt.push(event), hear: event => heard.push({ ...event }),
    send: () => sent.push(1), random: () => 0 })
  q.step(800, true)
  assert.equal(q.trigger(), false)
  s.mode = 'walk'
  q.step(800, false)
  s.timeOfDay = 'night'
  q.step(800, true)
  s.timeOfDay = 'morning'
  q.step(419, true)
  assert.equal(felt.length, 0)
  q.step(1, true)
  assert.equal(felt.length, 1)
  assert.equal(q.trigger(), false)
  // Nothing to draw or hear while the sound is still on its way.
  assert.equal(q.step(1, true), true)
  assert.equal(q.step(4, true), true)
  assert.equal(q.step(0.1, true), false)
  assert.equal(heard.length, 0)
  s.indoors = true
  q.step(1, true)
  assert.equal(heard.length, 1)
  assert.equal(heard[0].inside, true)
  q.step(3, true)
  assert.equal(q.event, null)
  assert.equal(q.trigger(true), false)
  q.step(blastCooldown - 9, true)
  assert.equal(q.trigger(true), true)
  assert.equal(felt.length, 2)
  assert.equal(sent.length, 1)
  s.mode = 'map'
  q.step(blastCooldown, true)
  assert.equal(q.event, null)
  assert.equal(heard.length, 1)
  s.mode = 'walk'
  s.timeOfDay = 'night'
  assert.ok(q.trigger())
  assert.equal(sent.length, 2)
  s.timeOfDay = 'daytime'
  q.step(10, true)
  q.step(418, true)
  assert.equal(felt.length, 3)
  // From the far corner a second shot waits until the first has been heard.
  Object.assign(s, { x: -1900, z: 1900 })
  assert.ok(q.trigger())
  assert.ok(q.cooldown > q.event.air)
})

test('the quarry sound is a rolling boom that loses its edge with distance, with a few dull taps at the windows', () => {
  let seed = 73
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
  const context = { createBuffer: (count, length, sampleRate) => {
    const channels = Array.from({ length: count }, () => new Float32Array(length))
    return { getChannelData: i => channels[i], sampleRate, numberOfChannels: count, length }
  } }
  const energy = (samples, from = 0, to = samples.length) => {
    let sum = 0
    for (let i = Math.floor(from); i < to; i++) sum += samples[i] ** 2
    return sum
  }
  const report = (x, z, inside) => {
    const event = blastAt(town.buildings, { x, z }, inside)
    const { boom, panes: windows } = quarryReport(context, event, random), panes = windows(event)
    const wave = boom.getChannelData(0), rate = boom.sampleRate
    let peak = 0, low = 0, bright = 0
    for (const v of wave) {
      assert.ok(Number.isFinite(v))
      peak = Math.max(peak, Math.abs(v))
      low += 0.23 * (v - low) // about 500 Hz
      bright += (v - low) ** 2
    }
    for (const ear of [wave, boom.getChannelData(1)]) assert.equal(Math.abs(ear.at(-1)), 0)
    // Quiet start, a swell, then echoes that outlast the shot.
    assert.ok(energy(wave, 0, rate * 0.03) < 0.02 * energy(wave))
    assert.ok(energy(wave, rate * 2) > 0.01 * energy(wave))
    return { event, panes, peak, bright: bright / energy(wave) }
  }
  const pit = report(953, -1519), yard = report(1193, 66.9), far = report(123, 1600)
  const shop = report(1192, 60, true)
  assert.ok(pit.peak < 0.5 && pit.peak > yard.peak && yard.peak > far.peak && far.peak > 0.2)
  assert.ok(pit.bright > 2 * yard.bright && yard.bright > 2 * far.bright)
  assert.ok(yard.bright < 0.08, `too much hiss in town: ${yard.bright}`)
  assert.equal(pit.panes, null)
  const loudness = panes => energy(panes.getChannelData(0)) + energy(panes.getChannelData(1))
  assert.ok(loudness(shop.panes) > loudness(yard.panes) && loudness(yard.panes) > 0)
  for (const { panes, peak } of [yard, shop])
    for (const v of panes.getChannelData(0)) assert.ok(Math.abs(v) < 0.6 * peak)
  // Loose windows knock a few times far from the shot and clatter close to it.
  const knocks = rattle => {
    let count = 0, total = 0
    for (let i = 0; i < 6; i++) {
      const buffer = quarryReport(context, { ...yard.event, rattle }, random).panes({ ...yard.event, rattle })
      const [a, b] = [0, 1].map(i => buffer.getChannelData(i))
      for (const ear of [a, b]) assert.ok(ear.at(-1) === 0 && ear.every(v => Math.abs(v) < 0.35))
      total += loudness(buffer)
      for (let j = 0; j + 480 < a.length; j += 480) if (a.subarray(j, j + 480).some(v => Math.abs(v) > 0.003)) count++
    }
    return { count, total }
  }
  const [few, some, many] = [0.12, 0.3, 0.7].map(knocks)
  assert.ok(few.count > 0 && some.count > 1.5 * few.count && many.count > some.count, `${few.count} ${some.count} ${many.count}`)
  assert.ok(some.total > 3 * few.total && many.total > 3 * some.total)
  assert.equal(quarryReport(context, yard.event, random).panes({ ...yard.event, rattle: 0 }), null)
  const murmur = groundRoll(context, yard.event, random).roll.getChannelData(0)
  assert.ok(Math.abs(murmur[0]) < 1e-6 && Math.abs(murmur.at(-1)) < 1e-6)
  assert.ok(energy(murmur) > 0 && murmur.every(v => Math.abs(v) < 0.5 * yard.peak))
})

test('number keys cover all ten slots while leaving browser shortcuts and form input alone', () => {
  for (const key of slotKeys) {
    assert.equal(slotKey({ code: 'Digit' + key, key: '!', shiftKey: true }), key)
    assert.equal(slotKey({ code: 'Numpad' + key, key }), key)
  }
  for (const extra of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }, { isComposing: true },
    { target: { tagName: 'INPUT' } }, { target: { tagName: 'SELECT' } }, { target: { isContentEditable: true } }])
    assert.equal(slotKey({ code: 'Digit2', key: '2', ...extra }), undefined)
  assert.equal(slotKey({ code: 'Numpad1', key: 'End' }), undefined)
})

test('inventory slots are stable across stock changes, exchange numbers and survive a reload', () => {
  let data = JSON.stringify({ rockets: 4 })
  const storage = () => ({ getItem: () => data, setItem: (_, value) => { data = value } })
  const bag = pocket(undefined, storage)
  const s = { planted: [] }
  carried(s, bag)
  assert.deepEqual(Array.from('123', bag.itemAt), ['lens', 'rockets', undefined])
  bag.assignSlot('rockets', '0')
  bag.assignSlot('lens', '3')
  bag.takeSparklers(1)
  carried(s, bag)
  assert.equal(bag.slotFor('sparklers'), '1')
  bag.assignSlot('sparklers', '3')
  for (const bad of [['nothing', '9'], ['lens', '10'], ['lens', 1], ['__proto__', '3']]) bag.assignSlot(...bad)
  const after = pocket(undefined, storage)
  carried(s, after)
  assert.deepEqual(Array.from('0123', after.itemAt), ['rockets', 'lens', undefined, 'sparklers'])
  assert.equal(after.rockets, 4)
  // Two things on one number in a damaged save. A save from before the numbers filled up in
  // order names things that are not carried.
  data = JSON.stringify({ rockets: 4, slots: { lens: '1', rockets: '1', sparklers: '2', snowball: '4', petards: 8 } })
  const mended = pocket(undefined, storage)
  carried(s, mended)
  assert.deepEqual(Array.from('1234', mended.itemAt), ['lens', 'rockets', undefined, undefined])
})

test('phone logs each petted cat once, independent of steps and discoveries', () => {
  let data
  const awards = []
  const store = () => ({ getItem: () => data, setItem: (_, text) => { data = text } })
  const bag = pocket(id => awards.push(id), store)
  bag.petCat('unknown')
  assert.equal(bag.seen.size, 0)
  for (const cat of cats) {
    assert.ok(album[cat.name])
    assert.ok(!bag.earned.has('cats'))
    bag.petCat(cat.name)
    bag.petCat(cat.name)
  }
  for (let i = 0; i < 103; i++) bag.step()
  bag.theme('signal')
  assert.equal(bag.wallpaper, null)
  for (const secret of secrets) {
    bag.discover(secret.id)
    bag.discover(secret.id)
  }
  assert.deepEqual(awards, ['pet', 'cats', 'steps', 'secret'])
  bag.theme('signal')
  bag.step()
  const saved = pocket(id => awards.push(id), store)
  assert.equal(saved.steps, 104)
  assert.equal(saved.seen.size, cats.length)
  assert.deepEqual([...saved.petted], cats.map(c => c.name))
  assert.deepEqual(saved.state().seen, saved.state().petted)
  assert.equal(saved.wallpaper, 'signal')
  assert.equal(saved.found.size, secrets.length)
  saved.theme('default')
  assert.equal(saved.wallpaper, null)
  saved.discover('granite')
  saved.unlock('pet')
  assert.equal(awards.length, 4)
})

test('old collectibles leave the phone without resetting other progress or claiming the new secret', () => {
  const data = JSON.stringify({ found: ['lagoon', 'ember', 'lilac'], stored: ['lilac', 'lens'],
    wallpaper: 'ember', steps: 512, earned: ['find', 'eggs', 'steps'], petted: ['Ryzhik'] })
  const bag = pocket(undefined, () => ({ getItem: () => data, setItem() {} }))
  assert.deepEqual(bag.state(), { found: [], wallpaper: 'ember', steps: 512,
    earned: ['steps'], petted: ['Ryzhik'], seen: ['Ryzhik'] })
  assert.ok(!bag.availableThemes().includes('signal'))
  bag.discover('lilac')
  assert.equal(bag.found.size, 0)
})

test('missing or corrupted browser storage leaves phone progress usable in memory', () => {
  const denied = pocket(undefined, () => { throw new Error('blocked') })
  denied.petCat('Ryzhik')
  assert.equal(denied.saved, false)
  assert.ok(denied.earned.has('pet') && denied.seen.has('Ryzhik'))
  for (const raw of ['{', 'null', '{"seen":[123],"stored":["none"],"steps":-7,"wallpaper":"unknown"}']) {
    const bag = pocket(undefined, () => ({ getItem: () => raw }))
    assert.equal(bag.steps, 0)
    assert.equal(bag.seen.size, 0)
    assert.equal(bag.wallpaper, null)
  }
})

test('standalone phone can recover a tab save if local storage disappears on reload', () => {
  let copy
  const tab = { getItem: () => copy, setItem: (_, text) => { copy = text } }
  const empty = () => ({ getItem: () => null, setItem() {} })
  const before = pocket(undefined, empty, tab)
  before.petCat('Busya')
  before.discover('granite')
  before.step()
  const after = pocket(undefined, empty, tab)
  assert.deepEqual(after.state(), before.state())
  assert.equal(after.saved, false)
})

test('the granite mark requires a close, deliberate look and only lights up when pressed', () => {
  const ship = rockShip(H, () => 0.78, false)
  const [x, z] = ridgePoint(-9.4, 3.75)
  const s = { mode: 'walk', x, z, yaw: 0.32, pitch: 0.54 }
  const eye = () => H(x, z) + 1.77
  assert.deepEqual(walker(town, {}, true, H).start(x, z, 0), { x, z })
  for (const change of [{ mode: 'aerial' }, { jump: 1 }, { seat: {} }, { binoculars: {} },
    { yaw: 3.46 }, { pitch: 0 }, { pitch: -1.1 }, { x: x + 4 }]) {
    assert.equal(ship.activate({ ...s, ...change }, eye), false)
  }
  assert.equal(ship.action(s, eye), true)
  assert.equal(ship.status(), null)
  assert.equal(ship.activate(s, eye), true)
  assert.equal(ship.activate(s, eye), false)
  ship.step(s, 0.5)
  const wave = ship.status()
  assert.equal(wave.phase, 'glow')
  assert.ok(wave.intensity > 0 && wave.radius > 0 && wave.radius < 10)
  ship.step(s, 2.5)
  const { radius, intensity } = ship.status()
  assert.equal(intensity, 1)
  // The outermost edge of every lobe must be within the illuminated area.
  for (const [u, v, a, b] of ridgeCaps) {
    assert.ok(Math.hypot(u + 9.4, v - 2.16) + Math.max(a, b) < radius)
  }
  // Standing on the stone must not prolong the effect or displace the walker.
  const [px, pz] = ridgePoint(-9.4, 0.2)
  const onRock = Object.freeze({ ...s, x: px, z: pz })
  ship.step(onRock, 15)
  assert.ok(ship.status().intensity > 0 && ship.status().intensity < 1)
  ship.step(onRock, 1.1)
  assert.equal(ship.status(), null)
  assert.equal(ship.action(s, eye), true)
  assert.equal(ship.step(s, 1), false)
})

test('reduced motion illuminates the entire ridge together and leaving the walk clears the light', () => {
  const ship = rockShip(H, () => 0.78, true)
  const [x, z] = ridgePoint(-9.4, 3.75)
  const s = { mode: 'walk', x, z, yaw: 0.32, pitch: 0.54 }
  for (const change of [{ mode: 'map' }, { x: x + 100 }]) {
    assert.ok(ship.activate(s, () => H(x, z) + 1.77))
    ship.step(s, 0.1)
    const { radius } = ship.status()
    assert.ok(radius > 26)
    ship.step(s, 2)
    assert.equal(ship.status().radius, radius)
    ship.step({ ...s, ...change }, 0.01)
    assert.equal(ship.status(), null)
  }
})

test('visitor locations and pet prompts follow all season, weather and time combinations', () => {
  const pets = neighbourhoodCats(new THREE.Scene(), H)
  const regulars = cats.map(c => c.name)
  assert.equal(new Set(albumCats.map(c => c.name)).size, 27)
  for (const season of [0, 1, 2, 3]) for (const weather of skies) for (const timeOfDay of periods) {
    const s = { mode: 'walk', x: 0, z: 0, season, weather, timeOfDay }
    const expected = [...regulars]
    if (timeOfDay === 'night') expected.push('Luna', 'Iskra', 'Nochka')
    if (season === 3) expected.push('Snezhok', 'Plyushka')
    if (weather === 'rain' || weather === 'thunderstorm') expected.push('Kaplya')
    if (weather === 'mist') expected.push('Tuman')
    if (timeOfDay === 'morning') expected.push('Luchik')
    if (timeOfDay === 'night' && weather === 'snow') expected.push('Metel')
    pets.step(s, 0)
    assert.deepEqual(pets.locations().map(c => c.name), expected)
    for (const c of visitors) {
      const here = { ...s, x: c.x, z: c.z + 1, yaw: 0, pitch: .45 }
      assert.equal(pets.action(here, H)?.name === c.name, expected.includes(c.name))
    }
  }
})

test('a visiting cat leaves cleanly mid-stroke and can roam and be petted on its next visit', () => {
  const scene = new THREE.Scene()
  const pets = neighbourhoodCats(scene, H, roadIndex(town.roads), () => .31)
  const c = visitors.find(cat => cat.name === 'Metel')
  const s = { mode: 'walk', x: c.x, z: c.z + 1.2, yaw: 0, pitch: .6, timeOfDay: 'night', season: 3, weather: 'clear' }
  const draw = () => pets.draw(s, 1, new THREE.Vector3(s.x, H(s.x, s.z) + 1.77, s.z), new THREE.Vector3(), 68, false, 1.6)
  assert.equal(draw(), 68)
  assert.equal(scene.children.length, 0)
  s.weather = 'snow'
  pets.step(s, .01)
  assert.ok(pets.pet(s, H))
  pets.step(s, 1)
  assert.ok(draw() < 68)
  const model = scene.children.find(o => o.position.x === c.x && o.position.z === c.z)
  assert.ok(model.visible)
  s.timeOfDay = 'morning'
  pets.step(s, .01)
  assert.equal(draw(), 68)
  assert.ok(!model.visible && !pets.petting && !pets.pet(s, H))
  assert.notEqual(pets.status(s, H)?.name, c.name)
  s.timeOfDay = 'night'
  pets.step(s, .01)
  draw()
  assert.ok(model.visible && pets.pet(s, H))
  const far = { ...s, x: 0, z: 0 }
  for (let i = 0; i < 160; i++) pets.step(far, .1)
  const at = () => pets.locations().find(o => o.name === c.name)
  const pos = at()
  assert.ok(Math.hypot(pos.x - c.x, pos.z - c.z) > 4)
  pets.step({ ...far, season: 1 }, 0)
  assert.deepEqual(at(), pos)
  pets.step({ ...far, weather: 'mist' }, .1)
  assert.equal(at(), undefined)
  pets.step(s, .01)
  assert.deepEqual(at(), { name: c.name, x: c.x, z: c.z })
})

test('legacy sightings without strokes do not reveal portraits or complete either collection', () => {
  let data = JSON.stringify({ seen: albumCats.map(c => c.name), petted: ['Ryzhik', 'Nyusha', 'Luna'],
    earned: ['pet', 'cats', 'visitors', 'bench'], steps: 312 })
  const storage = () => ({ getItem: () => data, setItem: (_, text) => { data = text } })
  const bag = pocket(undefined, storage)
  assert.deepEqual([...bag.seen], ['Ryzhik', 'Nyusha', 'Luna'])
  assert.deepEqual([...bag.earned], ['pet', 'bench'])
  bag.petCat('Busya')
  const saved = pocket(undefined, storage)
  assert.deepEqual([...saved.seen], ['Ryzhik', 'Busya', 'Nyusha', 'Luna'])
  assert.equal(saved.steps, 312)
  assert.deepEqual(JSON.parse(data).seen, JSON.parse(data).petted)
})

test('visitor hearts and their achievement survive a reload alongside the original cat collection', () => {
  const locals = cats.map(c => c.name)
  let data = JSON.stringify({ seen: locals, petted: locals, earned: ['cats', 'pet'] })
  const awards = []
  const store = () => ({ getItem: () => data, setItem: (_, text) => { data = text } })
  const bag = pocket(id => awards.push(id), store)
  for (const cat of visitors) {
    assert.ok(album[cat.name])
    assert.deepEqual(awards, [])
    bag.petCat(cat.name)
  }
  const saved = pocket(id => awards.push(id), store)
  saved.petCat(visitors[0].name)
  assert.deepEqual(awards, ['visitors'])
  assert.deepEqual([...saved.petted], [...locals, ...visitors.map(c => c.name)])
  assert.ok(saved.earned.has('cats') && saved.earned.has('visitors'))
  assert.equal(saved.seen.size, 17)
})

test('the cats are reachable from the street and petting never moves the walker', () => {
  const player = walker(town, {}, true, H)
  assert.equal(new Set(cats.map(c => c.name)).size, cats.length)
  for (const c of cats) {
    const scene = new THREE.Scene()
    const neighbourhood = neighbourhoodCats(scene, H)
    assert.deepEqual(player.start(c.x, c.z, 0), { x: c.x, z: c.z })
    const s = { mode: 'walk', x: c.x + 1.39 * Math.sin(c.yaw), z: c.z + 1.39 * Math.cos(c.yaw),
      yaw: c.yaw, pitch: 0.6, jump: 0 }
    assert.equal(neighbourhood.action(s, H)?.name, c.name)
    for (const off of [{ yaw: c.yaw + Math.PI }, { swimming: true }, { jump: 1 },
      { mode: 'map' }, { z: c.z + 2.1 }]) {
      assert.equal(neighbourhood.pet({ ...s, ...off }, H), false)
    }
    assert.equal(neighbourhood.pet(s, (x, z) => H(x, z) + 3), false)
    const before = { ...s }
    assert.ok(neighbourhood.pet(s, H))
    assert.equal(neighbourhood.pet(s, H), false)
    neighbourhood.step(s, 1.1)
    assert.ok(neighbourhood.status(s, H).petting)
    const draw = aspect => neighbourhood.draw(s, 1.1, new THREE.Vector3(s.x, H(s.x, s.z) + 1.77, s.z),
      new THREE.Vector3(), 68, false, aspect)
    assert.ok(draw(0.46) > draw(1.6))
    const neighbours = [...cats, ...hiders.filter(cat => cat.room === undefined)].filter(cat => Math.hypot(cat.x - s.x, cat.z - s.z) < 42)
    assert.equal(scene.children.filter(o => o.visible).length, neighbours.length)
    neighbourhood.step(s, 2)
    assert.ok(neighbourhood.status(s, H).canPet)
    assert.deepEqual(s, before)
    for (const off of [{ x: s.x + 0.4 }, { pitch: 0 }, { mode: 'map' }, { jump: 0.1 }]) {
      assert.ok(neighbourhood.pet(s, H))
      neighbourhood.step({ ...s, ...off }, 0.1)
      assert.equal(neighbourhood.petting, false)
    }
  }
})

test('outdoor cats start in distinct areas with room to approach and routes to roam', () => {
  const player = walker(town, {}, true, H)
  const exits = catPaths(cats)
  const outside = [...cats, ...visitors]
  for (const [i, c] of outside.entries()) {
    const x = c.x + 1.39 * Math.sin(c.yaw), z = c.z + 1.39 * Math.cos(c.yaw)
    assert.deepEqual(player.start(x, z, 0), { x, z }, c.name)
    assert.ok(exits.has(c.site || c.name), c.name)
    for (const other of outside.slice(i + 1)) {
      const separation = Math.hypot(c.x - other.x, c.z - other.z)
      assert.ok(separation > (c.when || other.when ? 75 : 200), c.name + ' and ' + other.name)
    }
  }
})

test('all cat routes stay on walkable ground, including the corners', () => {
  const player = walker(town, {}, true, H)
  const exits = catPaths(cats)
  for (const { path, length, from, to } of new Set([...exits.values()].flat())) {
    const samples = Math.ceil(length * 5)
    for (let i = 0; i <= samples; i++) {
      const { x, z } = path.getPointAt(i / samples)
      assert.ok(!player.start(x, z, 0).error, `${from} to ${to} at ${x}, ${z}`)
    }
  }
})

test('all eight cats explore offscreen, rest and can be found again away from home', () => {
  const scene = new THREE.Scene()
  const pets = neighbourhoodCats(scene, H, roadIndex(town.roads), () => 0.41)
  const far = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0 }
  const records = cats.map(() => ({ travel: 0, reach: 0, rest: false }))
  let last = pets.locations()
  for (let tick = 0; tick < 3600; tick++) {
    assert.equal(pets.step(far, 0.1), false)
    const current = pets.locations()
    current.forEach(({ x, z, name }, i) => {
      const delta = Math.hypot(x - last[i].x, z - last[i].z)
      const away = Math.hypot(x - cats[i].x, z - cats[i].z)
      assert.ok(delta < 0.13, `${name} jumped ${delta}`)
      const record = records[i]
      record.travel += delta
      record.reach = Math.max(record.reach, away)
      if (!delta && away > 8) record.rest = true
    })
    last = current
  }
  assert.equal(scene.children.length, 0)
  pets.step({ ...far, mode: 'map' }, 1)
  assert.deepEqual(pets.locations(), last)
  for (const [i, { travel, reach, rest }] of records.entries()) {
    const { x, z, name } = last[i]
    assert.ok(reach > 20 && travel > 100 && rest, name)
    const visitor = { ...far, x, z }
    const cat = pets.status(visitor, H)
    assert.equal(cat.name, name)
    assert.ok(cat.y >= H(x, z) && cat.y <= H(x, z) + 0.115)
    assert.ok(pets.pet(visitor, H), name)
    pets.step({ ...visitor, mode: 'map' }, 0.1)
  }
})

test('a roaming cat can choose different streets at the same junction', () => {
  function walk(choice) {
    const pets = neighbourhoodCats(new THREE.Scene(), H, undefined, () => choice)
    const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0 }
    for (let i = 0; i < 2000; i++) pets.step(s, 0.1)
    return pets.locations()[0]
  }
  const left = walk(0), right = walk(0.99)
  assert.ok(Math.hypot(left.x - right.x, left.z - right.z) > 30)
})

test('each cat paw plants once per stride, holds its ground and clears the other paws', () => {
  const body = new THREE.Group()
  const pose = catModel(body, 'ginger', new THREE.MeshLambertMaterial())
  const paws = ['hindRight', 'foreRight', 'hindLeft', 'foreLeft'].map(name => body.getObjectByName(name))
  const landings = []
  let previous = []
  for (let i = 0; i <= 100; i++) {
    const cycle = i / 100
    body.position.z = strideLength * cycle
    pose(cycle / 2, 0, 0, 0, 0, 1, 1, cycle)
    const feet = paws.map(p => p.getWorldPosition(new THREE.Vector3()))
    assert.ok(feet.filter(p => p.y < 1e-8).length >= 2)
    for (const [j, foot] of feet.entries()) {
      assert.ok(foot.y >= 0 && foot.y <= 0.045)
      if (i && foot.y < 1e-8) {
        if (previous[j].y >= 1e-8) landings.push(paws[j].name)
        else assert.ok(foot.distanceTo(previous[j]) < 1e-6)
      }
      if (j % 2) assert.ok(foot.distanceTo(feet[j - 1]) > 0.095)
    }
    previous = feet
  }
  assert.deepEqual(landings, ['foreRight', 'hindLeft', 'foreLeft', 'hindRight'])
})

test('a nearby cat eases into its first bend at a similar pace across frame rates', () => {
  const walk = fps => {
    const pets = neighbourhoodCats(new THREE.Scene(), H, undefined, () => 0.41)
    const s = { mode: 'walk', x: 1203.37, z: 88.55, yaw: 0, pitch: 0.45 }
    let last = cats[0], previousSpeed = 0
    for (let frame = 0; frame < 5 * fps; frame++) {
      pets.step(s, 1 / fps)
      const cat = pets.status(s, H)
      const speed = fps * Math.hypot(cat.x - last.x, cat.z - last.z)
      assert.ok(speed < 0.95 && Math.abs(speed - previousSpeed) < 0.2)
      if (speed > 0.4) assert.ok(pets.closeMotion)
      previousSpeed = speed
      last = cat
    }
    assert.ok(last.x < cats[0].x - 1.4)
    pets.step({ ...s, yaw: Math.PI }, 1 / fps)
    assert.equal(pets.closeMotion, false)
    return last
  }
  const low = walk(30), high = walk(120)
  assert.ok(Math.hypot(high.x - low.x, high.z - low.z) < 0.075)
})

test('preloaded cats skip hidden poses and refresh on the first frame back', () => {
  const scene = new THREE.Scene()
  scene.matrixAutoUpdate = false
  const pets = neighbourhoodCats(scene, H)
  const [cat] = pets.furnish(), body = cat.children[0]
  const home = cats[0]
  const s = { mode: 'walk', x: home.x + 1, z: home.z + 1, yaw: home.yaw, pitch: 0.7 }
  function draw() {
    pets.draw(s, 0, new THREE.Vector3(s.x, 2, s.z), new THREE.Vector3(), 60, false, 1)
    scene.updateMatrixWorld()
  }
  draw()
  assert.ok(cat.visible)
  const before = body.matrixWorld.clone()
  s.x += 1000
  draw()
  assert.ok(!cat.visible)
  cat.position.x += 2
  draw()
  assert.ok(body.matrixWorld.equals(before))
  scene.updateMatrixWorld(true)
  assert.ok(!body.matrixWorld.equals(before))
  s.x -= 1000
  draw()
  assert.ok(cat.visible)
  assert.ok(body.matrixWorld.equals(before))
})

test('a moving cat can be petted on the spot, then continues its walk', () => {
  const scene = new THREE.Scene()
  const pets = neighbourhoodCats(scene, H)
  const home = cats[0]
  const s = { mode: 'walk', x: home.x + 0.86, z: home.z + 1.09, yaw: home.yaw, pitch: 0.7 }
  function advance(frames) {
    for (let i = 0; i < frames; i++) pets.step(s, 1 / 60)
    return pets.status(s, H)
  }
  const cat = advance(206)
  assert.ok(cat.walking && cat.canPet && cat.x < home.x - 0.1)
  pets.draw(s, 3.43, new THREE.Vector3(s.x, cat.y + 1.7, s.z), new THREE.Vector3(), 60, false, 1)
  assert.deepEqual(scene.children[0].position.toArray(), [cat.x, cat.y, cat.z])
  assert.ok(pets.pet(s, H))
  const held = advance(92)
  assert.ok(held.petting && !held.walking && !held.canPet)
  assert.deepEqual([held.x, held.z], [cat.x, cat.z])
  assert.ok(advance(112).canPet)
  const next = advance(280)
  assert.ok(next.walking && next.x < cat.x - 0.2)
  s.mode = 'map'
  assert.equal(advance(360), null)
  s.mode = 'walk'
  assert.deepEqual(pets.status(s, H), next)
})

test('a cat turns back if a walker is standing in its way', () => {
  const pets = neighbourhoodCats(new THREE.Scene(), H)
  const s = { mode: 'walk', x: cats[0].x - 1.37, z: cats[0].z + 0.57, yaw: 0, pitch: 0.5 }
  let approached = false, retreated = false
  for (let i = 0; i < 600; i++) {
    pets.step(s, 1 / 60)
    const cat = pets.status(s, H)
    assert.ok(cat.distance > 0.62)
    if (cat.distance < 0.7 && !cat.walking) approached = true
    if (approached && cat.distance > 1.2 && cat.walking) retreated = true
  }
  assert.ok(retreated)
})

test('cats and the glove share outdoor light and pick up the ground under the current paws', () => {
  const visit = (cat, season = 1, weather = 'clear') => {
    const scene = new THREE.Scene()
    const light = atmosphere()
    const pets = neighbourhoodCats(scene, H)
    // The world grades its materials before any cat or glove has been drawn.
    const [fur, heart] = pets.materials.slice(cats.indexOf(cat) * 2)
    const materials = outdoorMaterials(light)
    materials.prepare(fur)
    const prepared = fur.onBeforeCompile
    materials.finish(scene, null, [], pets.materials)
    assert.equal(fur.onBeforeCompile, prepared)
    const icon = { ...THREE.ShaderLib.basic, uniforms: {} }
    heart.onBeforeCompile(icon)
    assert.equal(icon.uniforms.daylight, light.daylight)
    const shader = { ...THREE.ShaderLib.lambert, uniforms: {} }
    fur.onBeforeCompile(shader)
    const { daylight, air, catGround, catLevel } = shader.uniforms
    assert.equal(daylight, light.daylight)
    assert.equal(air, light.air)
    assert.match(shader.fragmentShader, /gl_FragColor\.rgb \*= daylight/)
    assert.match(shader.fragmentShader, /reflectedLight\.indirectDiffuse \*= mix/)
    const s = { x: cat.x, z: cat.z + 1.3, mode: 'walk', yaw: 0, pitch: 0.6, season, weather }
    assert.ok(pets.pet(s, H))
    pets.step(s, 1.1)
    pets.draw(s, 1.1, new THREE.Vector3(s.x, H(s.x, s.z) + 1.7, s.z), new THREE.Vector3(), 60, false, 1)
    let lit = 0
    scene.traverseVisible(o => {
      if (!o.material?.isMeshLambertMaterial) return
      assert.ok(pets.materials.includes(o.material))
      if (o.material !== fur) return
      assert.equal(o.receiveShadow, true)
      lit++
    })
    assert.ok(lit >= 5) // body, tail, head, eyelids and glove
    assert.equal(catLevel.value, H(cat.x, cat.z) + cat.lift)
    pets.step(s, 3)
    return catGround.value.clone()
  }
  const meadow = cats.find(c => c.surface === 'grass')
  const grass = visit(meadow)
  const asphalt = visit(cats.find(c => c.surface === 'asphalt'))
  const snow = visit(meadow, 3)
  assert.ok(grass.g > grass.r && grass.g > asphalt.g)
  assert.ok(snow.b > snow.r && snow.b > grass.b)
  assert.ok(visit(meadow, 2).r > grass.r)
  assert.ok(visit(meadow, 1, 'rain').g < grass.g)
  assert.deepEqual(visit(meadow), grass)
})

test('the purr has audible pulses and fades to silence at both ends', () => {
  const buffer = catPurr({
    createBuffer(channels, length, rate) {
      assert.equal(channels, 1)
      assert.equal(rate, 24000)
      const samples = new Float32Array(length)
      return { getChannelData: () => samples }
    },
  })
  const sound = buffer.getChannelData(0)
  const peak = sound.reduce((v, x) => Math.max(v, Math.abs(x)), 0)
  assert.ok(peak > 0.025 && peak < 1)
  assert.ok(Math.abs(sound[0]) < 0.0001 && Math.abs(sound.at(-1)) < 0.0001)
})

test('Walk nature sounds follow the shore, open streams and forest through the seasons', () => {
  const mix = natureMap(town)
  const at = (x, z, season = 1, yaw = 0) => mix({ x, z, yaw, season, overcast: false })
  const beach = at(-823, -1520)
  assert.ok(beach.shore > 0.34 && beach.shore > at(-823, -1540).shore)
  const marsh = at(274, -102)
  assert.ok(marsh.shore > 0.1 && marsh.shore < beach.shore * 0.5)
  assert.ok(marsh.reeds > 0.23 && at(266, -128).reeds > 0.21)
  assert.equal(beach.reeds, 0)
  for (const [p] of beachReeds) {
    assert.ok(at(...p).reeds > 0.16 && at(...p).shore > 0.36)
    assert.equal(at(...p, 3).reeds, 0)
  }
  const pipe = culvertInlet(town)
  const nearPipe = at(pipe.x, pipe.z)
  assert.ok(nearPipe.brook > 0.4 && nearPipe.shore > 0.35)
  // Listen from the buried end. The sound should come from the mouth.
  assert.ok(at(-687.7, -1444.8).brookPan < -0.3)
  assert.equal(at(pipe.x, pipe.z, 3).brook, 0)
  assert.ok(at(274, -102, 2).reeds > marsh.reeds)
  assert.equal(at(274, -102, 3).reeds, 0)
  const [, ring] = town.lakes.find(bogLake)
  assert.ok(at(...ring[0]).reeds > 0.2)
  const right = at(290, -105, 1, Math.PI).reedsPan
  assert.ok(right > 0 && Math.abs(at(290, -105).reedsPan + right) < 1e-6)
  assert.ok(at(344, 1).brook > 0.33)
  assert.equal(at(1094, 211).brook, 0)
  assert.ok(at(1094, 211).birds > at(1157, -154).birds)
  assert.ok(at(1094, 211, 0).birds > at(1094, 211, 2).birds)
  const ice = at(-823, -1520, 3)
  assert.equal(ice.birds + ice.shore + ice.brook, 0)
  assert.ok(ice.wind > 0)
  assert.equal(ice.snow, 1)
  for (const season of [0, 1, 2]) assert.equal(at(-823, -1520, season).snow, 0)
  for (const distance of [-3, 0, 1.5, 2.6]) assert.equal(at(...market.point(axis, distance), 3).snow, 0)
  assert.equal(at(...market.point(axis, 3.2), 3).snow, 1)
  const shop = at(...market.point(axis, -2))
  assert.equal(shop.wind + shop.birds + shop.shore + shop.brook, 0)
})

test('crouching changes the stationary view and walking speed without moving the feet', () => {
  for (const reduced of [true, false]) {
    const s = { x: 0, z: 0, yaw: 0 }
    const w = walker({ buildings: [], lakes: [] }, s, reduced)
    const hits = []
    const step = (seconds, back, crouch) => w.step(seconds, 0, back, true, (...hit) => hits.push(hit), crouch)
    assert.equal(eyeHeight(s), 1.77)
    assert.equal(step(0.04, 0, true), true)
    assert.ok(eyeHeight(s) < 1.77 && (reduced || eyeHeight(s) > 1.1))
    step(0.36, 0, true)
    assert.equal(eyeHeight(s), 1.1)
    assert.equal(step(0.1, 0, true), false)
    assert.equal(hits.length, 0)
    assert.deepEqual([s.x, s.z, s.jump], [0, 0, 0])
    step(1, -1, true)
    assert.ok(s.z < -1.7 && s.z > -1.86)
    assert.ok(hits.length > 0 && hits.every(([pace, landed]) => !landed && pace <= 1.85))
    w.jump()
    step(0.35, 0, true)
    assert.ok(s.jump > 1.4)
    step(0.6, 0, false)
    assert.equal(s.jump, 0)
    assert.equal(s.crouch, 0)
    assert.equal(eyeHeight(s), 1.77)
    step(0.4, 0, true)
    w.reset()
    assert.equal(eyeHeight(s), 1.77)
  }
})

test('footfalls track grounded distance with or without head bob, including strafing and running', () => {
  const travel = (right, back, run, reduced, fps) => {
    const s = { x: 0, z: 0, yaw: 0 }
    const p = walker({ buildings: [], lakes: [] }, s, reduced)
    const hits = []
    const contact = (pace, landing) => hits.push({ pace, landing })
    for (let i = 0; i < fps * 4; i++) p.step(1 / fps, right, back, run, contact)
    assert.ok(hits.every(({ pace, landing }) => pace > 0 && !landing))
    return hits.length
  }
  const walk = travel(0, -1, false, true, 60)
  assert.ok(walk >= 8 && walk <= 9)
  assert.equal(travel(1, 0, false, false, 30), walk)
  assert.equal(travel(-1, 1, false, true, 120), walk)
  assert.ok(travel(0, -0.35, false, true, 30) < walk)
  const run = travel(0, -1, true, false, 60)
  assert.ok(run >= 11 && run <= 13)
})

test('a wall, idling, relocation and flight produce no steps, landing produces one impact', () => {
  const s = { x: 0, z: 0, yaw: 0 }
  const p = walker({ buildings: [], lakes: [] }, s, true, (x) => x > 0 ? 4 : 0)
  const hits = []
  const contact = (pace, landing) => hits.push(landing)
  p.step(1, 1, 0, true, contact)
  p.step(1, 0, 0, false, contact)
  s.x = -25
  p.reset()
  p.step(1, 0, 0, false, contact)
  p.jump()
  p.step(0.75, 0, -1, true, contact)
  assert.ok(s.jump > 0)
  assert.deepEqual(hits, [])
  p.step(0.15, 0, 0, false, contact)
  p.step(1, 0, 0, false, contact)
  assert.deepEqual(hits, [true])
})

test('the reed bed and water stay continuous across the railway footbridge', () => {
  const mix = natureMap(town)
  const along = (t, yaw) => mix({ x: 278.8 - 10 * t, z: -105.2 + 2.1 * t, yaw, season: 1 })
  for (const yaw of [0, Math.PI / 2, Math.PI * 1.5]) {
    let last = along(0, yaw)
    for (let i = 1; i <= 100; i++) {
      const now = along(i / 100, yaw),
        reverse = along(i / 100, yaw + Math.PI)
      assert.ok(now.reeds > 0.22 && now.shore > 0.1)
      for (const field of ['shorePan', 'reedsPan']) {
        assert.ok(Math.abs(now[field] - last[field]) < 0.018)
        assert.ok(Math.abs(now[field] + reverse[field]) < 1e-6)
      }
      last = now
    }
  }
  assert.ok(along(0, 0).shorePan < -0.1 && along(1, 0).shorePan > 0.1)
})

test('water from both banks of the pond road stays balanced on the walk to the substation', () => {
  const mix = natureMap(town)
  const at = (x, yaw = -Math.PI / 2, season = 1) =>
    mix({ x, z: -119.9 + (x - 544) * 0.022, yaw, season })
  let last = at(540)
  for (let x = 540; x <= 584; x += 0.5) {
    const current = at(x)
    assert.ok(current.shore > 0.08 && current.shore <= 0.15 && current.reeds > 0.02)
    assert.ok(Math.abs(current.shorePan) < 0.11)
    assert.ok(Math.abs(current.shorePan - last.shorePan) < 0.04)
    assert.ok(Math.abs(current.shorePan + at(x, Math.PI / 2).shorePan) < 1e-6)
    last = current
  }
  assert.equal(at(562, 0, 3).shore + at(562, 0, 3).reeds, 0)
})

test('sound direction rotates with the listener and ignores culverts and imaginary closing segments', () => {
  const mix = natureMap({
    areas: [],
    lakes: [],
    streams: [
      [
        [0, 0],
        [0, 60],
        [60, 60],
      ],
      [
        [2, 0],
        [2, 50],
      ],
    ],
    waterways: [
      ['stream', false],
      ['stream', true],
    ],
  })
  const at = (x, yaw) => mix({ x, z: 30, yaw, season: 1 })
  assert.equal(at(30, 0).brook, 0)
  assert.ok(at(2, 0).brookPan < 0)
  assert.ok(at(2, Math.PI).brookPan > 0)
  assert.ok(at(2, 0).brook > at(12, 0).brook)
  assert.equal(at(18, 0).brook, 0)
  for (const name of ['shore', 'brook', 'birds', 'wind']) {
    const file = readFileSync('public/audio/' + name + '.mp3')
    assert.ok(file.length > 10000 && file.length < 1000000)
  }
})

test('each walking start and the route centreline are on usable ground', () => {
  const player = walker(town, {}, true)
  const path = journey(town.route)
  assert.ok(path.length > 3000 && path.length < 3200)
  for (const [x, z] of [
    ...places.map((p) => p.walk),
    ...Array.from({ length: Math.ceil(path.length * 2) }, (_, i) => path.at(i / 2)),
  ]) {
    assert.deepEqual(player.start(x, z, 0), { x, z })
    assert.ok(Number.isFinite(H(x, z)))
  }
})

test('mouse capture retries without raw movement only if unsupported', async () => {
  const calls = []
  await captureMouse({
    requestPointerLock: async (option) => {
      calls.push(option)
      if (option) throw new DOMException('unsupported', 'NotSupportedError')
    },
  })
  assert.deepEqual(calls, [{ unadjustedMovement: true }, undefined])
  let count = 0
  await assert.rejects(
    captureMouse({
      requestPointerLock() {
        count++
        throw new DOMException('cancelled', 'NotAllowedError')
      },
    }),
  )
  assert.equal(count, 1)
})

test('walk look rejects isolated warps in both axes and cancels stale input on relock', () => {
  const view = { yaw: 0, pitch: 0 }
  const look = mouseLook(view)
  const move = (movementX, movementY, timeStamp) => look.move({ movementX, movementY, timeStamp })
  assert.equal(move(-447, 301, 0), false)
  assert.equal(move(4, 2, 5), true)
  for (const [dx, dy] of [
    [-694, 361],
    [1, -802],
    [-773, 1],
    [0, 97],
    [108, 0],
    [NaN, 0],
  ])
    assert.equal(move(dx, dy, 7), false)
  assert.equal(move(91, 7, 13), false)
  look.reset()
  assert.equal(move(94, 7, 14), false)
  assert.equal(move(101, 7, 123), false)
  assert.equal(move(-2, -4, 126), true)
  assert.ok(Math.abs(view.yaw + 0.0046) < 1e-9 && Math.abs(view.pitch + 0.0046) < 1e-9)
})

test('fast swipes preserve distance including coalesced samples and zoom sensitivity', () => {
  const view = { yaw: 0, pitch: 0, fov: 36.5 }
  const look = mouseLook(view)
  const samples = Array.from({ length: 16 }, (_, i) => ({ movementX: 85, movementY: -1, timeStamp: i * 6 }))
  samples.splice(5, 0, { movementX: -600, movementY: 378, timeStamp: 29 })
  look.move({ movementX: 760, movementY: 362, getCoalescedEvents: () => samples })
  assert.ok(Math.abs(view.yaw + (1360 * 0.0023) / 2) < 1e-9)
  assert.ok(Math.abs(view.pitch + (16 * 0.0023) / 2) < 1e-9)
  assert.equal(look.move({ pointerType: 'touch', movementX: 3, movementY: 2 }), false)
})

test('Okunovka Beach leads through shallows to a surface swim and back to dry land', () => {
  for (const reduced of [false, true]) {
    const s = { x: -821, z: -1518, yaw: Math.PI, season: 1 }
    const w = walker(town, s, reduced, H)
    w.step(1.65, 0, -1, false)
    assert.ok(s.wading && !s.swimming && eyeHeight(s) < 1.7 && eyeHeight(s) > 0.4)
    w.step(4, 0, -1, false)
    assert.ok(s.swimming && !s.wading)
    assert.equal(w.surface(s.x, s.z), 43.49)
    assert.ok(Math.abs(w.velocity().z - 1.85) < 0.01)
    const dryFootstep = () => assert.fail('no footsteps or landings in the lake')
    w.jump()
    w.step(1.5, 1, -1, true, dryFootstep, true)
    assert.equal(s.jump, 0)
    // Holding crouch swims under water, with the view just above the lake bed.
    assert.ok(s.swimming && s.crouch === 0.67 && Math.abs(eyeHeight(s) - 0.1) < 0.02)
    assert.ok(Math.abs(Math.hypot(w.velocity().x, w.velocity().z) - 2.95) < 0.01)
    w.step(2, 0, 0, false, dryFootstep)
    assert.ok(Math.abs(eyeHeight(s) - 0.34) <= (reduced ? 1e-6 : 0.02))
    assert.equal(w.velocity().z, 0)
    w.step(6.5, 0, 1, true)
    w.step(1, 0, 0, false)
    assert.ok(s.z < -1517 && !s.swimming && !s.wading)
    assert.equal(eyeHeight(s), 1.77)
    assert.equal(s.waterLevel, null)
  }
})

test('water starts, island shores, walls and a stationary change to ice', () => {
  const square = (r) => [[-r, -r], [r, -r], [r, r], [-r, r]]
  const lake = [5, square(30), [square(4)]]
  const s = { x: 12, z: 0, yaw: 0, season: 2 }
  const wall = square(1).map(([x, z]) => [x + 16, z])
  const w = walker({ buildings: [[1, wall]], lakes: [lake] }, s, false, () => 5)
  assert.deepEqual(w.start(12, 0, 0, false, true), { x: 12, z: 0 })
  assert.ok(w.start(16, 0, 0, false, true).error)
  w.step(0, 0, 0, false)
  assert.ok(s.swimming)
  s.season = 3
  w.step(0.1, 0, 0, false)
  assert.ok(!s.swimming && s.onIce && eyeHeight(s) === 1.77)
  w.step(2, 1, 0, false)
  assert.ok(s.x > 14 && s.x < 15)
  s.season = 0
  w.step(1, 1, 0, false)
  assert.ok(s.swimming && !s.onIce && s.x < 15)
  w.step(6, -1, 0, false)
  w.step(1, 0, 0, false)
  assert.ok(Math.abs(s.x) < 4 && s.waterLevel === null && eyeHeight(s) === 1.77)
  w.step(4, -1, 0, false)
  assert.ok(s.swimming && s.x < -8)
  w.reset()
  assert.ok(!s.swimming && !s.onIce && !s.wading && eyeHeight(s) === 1.77)
})

test('a jump into deep water settles without a second jump or a dry landing sound', () => {
  const s = { x: -0.3, z: 0, yaw: 0, season: 1 }
  const lake = [0, [[0, -10], [24, -10], [24, 10], [0, 10]], []]
  const w = walker({ buildings: [], lakes: [lake] }, s, false)
  w.jump()
  w.step(0.72, 1, 0, true)
  assert.ok(s.jump > 0 && !s.swimming)
  w.jump()
  w.step(0.9, 1, 0, true, () => assert.fail('dry landing sound'))
  assert.ok(s.swimming && !s.jump && Math.abs(eyeHeight(s) - 0.34) < 0.04)
})

test('collisions, sprint, diagonal speed and jump landing', () => {
  const s = { x: 0, z: 0, yaw: 0 }
  const square = [
    [2, -8],
    [8, -8],
    [8, 8],
    [2, 8],
  ]
  const player = walker(
    { buildings: [[1, square]], lakes: [[0, square.map(([x, z]) => [-x, z]), []]] },
    s,
    false,
  )
  player.step(0.9, 1, 0, true)
  assert.ok(s.x < 1.6 && s.x > 1.4)
  player.step(0.9, -1, 0, true)
  assert.ok(s.x < -2 && s.x > -8 && s.wading)
  for (const [dir, run, speed] of [
    [[0, 1], false, 3.8],
    [[0, 1], true, 8],
    [[1, 1], true, 8],
  ]) {
    player.reset()
    s.x = 0
    s.z = 100
    player.step(0.5, ...dir, run)
    const { x, z } = player.velocity()
    assert.ok(Math.abs(Math.hypot(x, z) - speed) < 0.01)
  }
  player.reset()
  player.jump()
  player.step(0.4, 0, 0, false)
  assert.ok(s.jump > 1)
  player.jump()
  player.step(0.41, 0, 0, false)
  assert.equal(s.jump, 0)
})

test('low steps, assisted climbing and solid obstacles use the same rules across town', () => {
  const wall = [
    [5, -4],
    [7, -4],
    [7, 4],
    [5, 4],
  ]
  const s = { x: -0.8, z: 0, yaw: 0 }
  const data = { buildings: [[12, wall]], lakes: [[0, wall.map(([x, z]) => [-x, z]), []]] }
  for (const height of [0.34, 0.82, 1.42, 1.92, 2.04, 2.4]) {
    s.x = -0.8
    const floor = (x) => (x < 0 ? 0 : height)
    const player = walker(data, s, true, floor)
    player.step(0.45, 1, 0, false)
    assert.equal(s.x >= 0, height < 0.37)
    if (height < 0.37) {
      assert.equal(s.jump, 0)
      continue
    }
    let last = 0,
      peak = 0
    player.jump()
    for (let i = 0; i < 126; i++) {
      player.step(1 / 120, 1, 0, false)
      const feet = floor(s.x) + s.jump
      assert.ok(Math.abs(feet - last) < 0.075, 'continuous feet at ' + height)
      peak = Math.max(peak, feet)
      last = feet
    }
    assert.equal(s.x > 0.3, height < 2.05)
    assert.equal(s.jump, 0)
    assert.ok(peak <= 2.05)
    player.jump()
    player.step(1, 1, 0, true)
    assert.ok(s.x < 4.6, 'a jump cannot bypass a building')
    s.x = -2
    player.reset()
    player.jump()
    player.step(1, -1, 0, true)
    assert.ok(s.x < -7 && !s.jump, 'a running jump can clear a narrow inlet')
  }
})

test('walk up to a sloping fence, jump from either side and land beyond it', () => {
  // Nursery mesh and the lower return rail beside Solnishko.
  for (const [x, z, a, h] of [
    [172, -91.85, Math.atan2(-34.3, 39.4), 1.57],
    [...shopPoint(16, 4.375), shopAngle, 0.83],
  ]) {
    const s = {}
    const w = walker(town, s, true, H)
    assert.ok(w.start(x, z, 0).error)
    assert.ok(Math.abs(w.surface(x, z) - H(x, z) - h) < 0.01)
    for (const side of [-1, 1]) {
      s.yaw = -a + (side === 1 ? 0 : Math.PI)
      const dx = -Math.sin(s.yaw), dz = -Math.cos(s.yaw)
      const along = () => (s.x - x) * dx + (s.z - z) * dz
      s.x = x - 1.4 * dx
      s.z = z - 1.4 * dz
      w.reset()
      w.step(0.6, 0, -1, false)
      assert.ok(along() < 0 && along() > -0.5)
      w.jump()
      w.step(0.8, 0, -1, side < 0)
      w.step(0.75, 0, 0, false)
      assert.ok(along() > 0.6)
      assert.equal(s.jump, 0)
      assert.equal(w.surface(s.x, s.z), H(s.x, s.z))
    }
  }
})

test('the platform rail can be climbed from below and jumped from above without snapping', () => {
  const floor = (x, z) => stationFloor(x, z, datum)
  for (const side of [-1, 1]) {
    const [x, z] = railPoint(24, -2.5 + side * 1.7)
    const s = { x, z, yaw: -bearing + (side < 0 ? Math.PI : 0), season: 3 }
    const w = walker(town, s, true, floor, () => datum)
    const distance = () => (railLocal(s.x, s.z)[1] + 2.5) * side
    w.step(0.65, 0, -1, false)
    assert.ok(distance() > 0)
    let last = w.surface(s.x, s.z), peak = last, pulled = false
    w.jump()
    for (let i = 0; i < 200; i++) {
      w.step(1 / 120, 0, i < 113 ? -1 : 0, false)
      pulled ||= w.climbing
      const feet = w.surface(s.x, s.z) + s.jump
      assert.ok(Math.abs(feet - last) < 0.09)
      peak = Math.max(peak, feet)
      last = feet
    }
    assert.ok(peak >= datum + deck + 1)
    assert.equal(pulled, side < 0)
    assert.equal(w.climbing, false)
    assert.ok(distance() < -0.55)
    assert.equal(s.jump, 0)
    assert.equal(last, side < 0 ? datum + deck : datum)
  }
})

test('releasing forward lets go of a tall rail before the pull-up completes', () => {
  const [x, z] = railPoint(24, -3.1)
  const s = { x, z, yaw: Math.PI - bearing }
  const w = walker(town, s, true, (x, z) => stationFloor(x, z, datum))
  w.jump()
  w.step(0.42, 0, -1, false)
  assert.ok(w.climbing)
  w.step(1, 0, 0, false)
  assert.ok(!w.climbing && railLocal(s.x, s.z)[1] < -2.5)
  assert.equal(s.jump, 0)
})

test('a handhold needs enough headroom and must be within reach of the jump', () => {
  const ring = [[-2, 0], [2, 0], [2, -0.15], [-2, -0.15]]
  for (const [height, ceiling] of [[4.2, null], [2.6, 4]]) {
    const roof = roofField(() => 0)
    if (ceiling) roof.face([[-3, ceiling, 2], [3, ceiling, 2], [3, ceiling, -2], [-3, ceiling, -2]], undefined, false)
    const s = { x: 0, z: 0.55, yaw: 0 }
    const w = walker({ buildings: [], lakes: [] }, s, true, () => 0, undefined, [{ ring, top: () => height }], roof)
    w.jump()
    w.step(1.8, 0, -1, false)
    assert.ok(s.z > 0)
    assert.equal(s.jump, 0)
  }
})

test('a short landing fits on a shallow canopy without crossing the wall behind it', () => {
  const wall = [[-2, -0.82], [2, -0.82], [2, -3], [-2, -3]]
  const s = { x: 0, z: 0.55, yaw: 0 }
  const roof = roofField(() => 0)
  roof.face([[-2, 2.7, 0], [2, 2.7, 0], [2, 2.7, -0.82], [-2, 2.7, -0.82]], undefined, false)
  const w = walker({ buildings: [[11, wall]], lakes: [] }, s, true, () => 0, undefined, [], roof)
  w.jump()
  w.step(1.2, 0, 0, false)
  assert.ok(w.onRoof && s.z < -0.25 && s.z > -0.4)
  w.step(0.5, 0, -1, false)
  assert.ok(s.z >= -0.4)
})

test('jump timing forgives late takeoffs and early landings without a midair double jump', () => {
  const s = { x: -0.02, z: 0, yaw: 0 }
  const p = walker({ buildings: [], lakes: [] }, s, true, (x) => (x < 0 ? 2 : 0))
  p.step(0.1, 1, 0, false)
  assert.ok(s.jump > 1.85 && p.velocity().up < 0)
  p.jump()
  p.step(0.2, 0, 0, false)
  assert.ok(s.jump > 2.98)
  const up = p.velocity().up
  p.jump()
  assert.equal(p.velocity().up, up)
  p.step(1, 0, 0, false)
  assert.equal(s.jump, 0)
  p.jump()
  p.step(0.4, 0, 0, false)
  assert.ok(Math.abs(s.jump - 1.48) < 0.001)
  p.step(0.3, 0, 0, false)
  p.jump()
  assert.ok(p.velocity().up < 0)
  p.step(0.18, 0, 0, false)
  assert.ok(s.jump > 0.4 && p.velocity().up > 0)
  p.step(0.62, 0, 0, false)
  p.jump()
  p.stop()
  p.step(0.25, 0, 0, false)
  assert.equal(s.jump, 0, 'no queued jump after focus loss')
  s.x = -0.02
  p.reset()
  p.step(0.23, 1, 0, false)
  p.jump()
  p.step(0.45, 0, 0, false)
  assert.equal(s.jump, 0, 'grace and buffer both expire')
})

test('releasing movement cancels a pull-up and sprinting clears a low obstacle in one jump', () => {
  const s = { x: -0.04, z: 0, yaw: 0 }
  const p = walker({ buildings: [], lakes: [] }, s, true, (x) => (x < 0 ? 0 : 2))
  p.jump()
  p.step(0.38, 1, 0, false)
  assert.ok(s.x < 0 && s.jump > 1.5)
  p.step(0.6, 0, 0, false)
  assert.ok(s.x < 0 && !s.jump)
  const q = walker({ buildings: [], lakes: [] }, s, true, (x) => (x >= 0 && x < 0.7 ? 0.6 : 0))
  q.jump()
  q.step(0.4, 1, 0, true)
  assert.ok(s.jump > 1.46 && s.x > 1)
})

test('sampled street faces match the relief inside each triangle', () => {
  const poly = [
    [970.5, 71.6, 0, 0],
    [975.1, 77.4, 1, 0],
    [999.2, 58.3, 1, 1],
    [994.6, 52.5, 0, 1],
  ]
  const batch = { vertices: [], uv: [], index: [], colours: [] }
  paving(batch, poly, 0.087, { r: 1, g: 1, b: 1 }, H)
  assert.ok(batch.index.length > 6)
  for (let k = 0; k < batch.index.length; k += 3) {
    const [x, y, z] = [0, 1, 2].map((axis) =>
      batch.index.slice(k, k + 3).reduce((sum, i) => sum + batch.vertices[3 * i + axis] / 3, 0),
    )
    assert.ok(Math.abs(y - H(x, z) - 0.087) < 0.0001)
  }
})

import { photoPlane } from '../src/projection.js'
import { approaches } from '../src/okunovka.js'
import { pondGardens, gardenPoint, gardenObstacles } from '../src/pondGardens.js'
import {
  club, clubPoint, walkingLevel, stairPlanters, pots, cornerSign, speedSign, gradeSquare,
  firSite, firX, firZ, treeVisit, playHouse, climbingFrame, onPlaza,
  bustCentre, bollards, shelter, shelterFloor, opening, island as gardenIsland, islandEdge,
} from '../src/plazas.js'
import { bustGeometry } from '../src/graniteBust.js'
import { roadSigns, zebras } from '../src/roadSigns.js'

test('crossings face both approaches, with printed faces clear of the posts and no mirrored speed limit', () => {
  const panels = [], posts = []
  const up = new THREE.Vector3(0, 1, 0)
  const frame = (x, y, z, angle) => ({
    local: (u, v, w) => new THREE.Vector3(u, v, w).applyAxisAngle(up, -angle).add(new THREE.Vector3(x, y, z)),
  })
  class Prints {
    face(points, colour, uv, indices) {
      assert.equal(uv.length, points.length * 2)
      assert.ok(uv.every((n) => n > 0 && n < 1))
      const centre = points[0]
      const axis = centre.clone().sub(posts.at(-1)).setY(0)
      assert.ok(axis.length() > 0.075, 'pole clips through the print')
      for (let i = 0; i < indices.length; i += 3) {
        const [a, b, c] = indices.slice(i, i + 3).map((j) => points[j])
        const normal = THREE.Triangle.getNormal(a, b, c, new THREE.Vector3())
        assert.ok(normal.dot(axis) > 0.075, 'every triangle faces out from the post')
      }
      panels.push(centre)
    }
    finish(scene, map, options) { assert.equal(options.side, THREE.FrontSide) }
  }
  roadSigns({
    H, frame, Batch: Prints, surface() {}, solid: { face() {} },
    rod(a, b) {
      if (b.y - a.y < 1) return
      assert.ok(a.y < H(a.x, a.z))
      posts.push(a)
    },
  })
  const near = ([x, z], r) => panels.filter((p) => Math.hypot(p.x - x, p.z - z) < r)
  for (const point of zebras) assert.equal(near(point, 5).length, 4)
  // Two crossing plates and the give-way triangle above them.
  assert.equal(near(clubPoint(...cornerSign), 0.2).length, 3)
  assert.equal(near(clubPoint(...speedSign), 0.2).length, 1)
  assert.equal(near(mail.sign, 0.2).length, 1)
})

test('the nursery gate, shelter and both ends of the play equipment stay accessible from the lane', () => {
  const player = walker(town, {}, true, H)
  const walk = route => checkStationLane(route.map(p => clubPoint(...p)), player, 0.31)
  assert.ok(onPlaza(1113.6, -196.1), 'pine at the end of the fence obscures the approach')
  walk([[10.5, 77], [16.5, 77], [22.4, 76.7], [22.4, 66], [21.3, 66]])
  walk([[22.4, 70], [30.3, 70], [30.3, 58.4]])
  for (const { u, w, halfWidth, halfDepth } of [playHouse, climbingFrame]) {
    assert.ok(onPlaza(...clubPoint(u, w)))
    walk([[u, w - 2.2], [u, w + 2.2]])
    for (const side of [-1, 1])
      assert.ok(player.start(...clubPoint(u + side * halfWidth, w + halfDepth), 0).error)
  }
})

test('the post office approach, crossing paths and grocery frontage stay walkable', () => {
  const player = walker(town, {}, true)
  const [x, z, angle] = mail.front
  const c = Math.cos(angle), s = Math.sin(angle)
  const point = (u, w) => [x + u * c - w * s, z + u * s + w * c]
  const clear = ([x, z]) => assert.deepEqual(player.start(x, z, 0), { x, z })
  for (let w = 1.4; w < 29; w += 0.3) clear(point(0, w))
  for (let u = -11; u < 13; u += 0.3) clear(point(u, 1.34))
  for (let u = 0; u < 13; u += 0.3) clear(point(u, 9.58))
  assert.ok(player.start(...point(...mail.stairs), 0).error)
  for (let u = -42; u < -18; u += 0.3) clear(railPoint(u, -59.18))
  assert.ok(player.start(...railPoint(-35.99, -50.81), 0).error)
})

test('the station service drive clears both red gate leaves while vehicles and fences block entry', () => {
  const player = walker(town, {}, true, H)
  for (const u of [-44.82, -44.4, -44.02])
    for (let w = -56; w <= -32; w += 0.15)
      assert.ok(!player.start(...railPoint(u, w), 0).error, `drive at ${u}, ${w}`)
  for (const [u, w, v, z] of yardPanels)
    assert.ok(player.start(...railPoint((u + v) / 2, (w + z) / 2), 0).error)
  for (const [u, w] of [...stationYardCars, [-53.08, -33.95], [81.78, -21.46]])
    assert.ok(player.start(...railPoint(u, w), 0).error, `obstacle at ${u}, ${w}`)
})

test('photographic wall coordinates return to their calibrated corners', () => {
  const corners = [
    [124, 289],
    [581, 227],
    [583, 475],
    [124, 451],
  ]
  const project = photoPlane(...corners)
  for (const [i, p] of [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ].entries()) {
    const [x, y] = project(...p)
    assert.ok(Math.hypot(x - corners[i][0], y - corners[i][1]) < 0.000001)
  }
  assert.throws(() => photoPlane([0, 0], [0, 0], [0, 0], [0, 0]))
})

test('the walked height follows both stepped paths, with no large jumps', () => {
  const { paths, level } = approaches(town, H)
  const bridge = paths.find((p) => p.bridge)
  assert.ok(bridge && paths.length > 1)
  assert.ok(bridge.length > 10 && bridge.length < 11)
  for (const path of paths) {
    let prev = null
    for (const { x, y, z } of path.treads) {
      assert.ok(Math.abs(level(x, z) - y) < 0.01)
      if (prev != null) assert.ok(Math.abs(y - prev) < 0.24)
      prev = y
    }
  }
  const route = journey(town.route)
  const mid = (route.distances[47] + route.distances[48]) * 0.5
  const at = route.pose(mid, level, true)
  assert.ok(Math.abs(at.target.from[1] - bridge.treads[14].y - 1.77) < 0.001)
  assert.ok(bridge.treads[14].y > H(at.x, at.z) + 0.5)
  const end = structuredClone(town.route.at(-1))
  route.pose(route.length - 5, level, true)
  route.pose(route.length, level, true)
  assert.deepEqual(town.route.at(-1), end)
})
test('the garden landing narrows on the left and joins the flight without a drop', () => {
  const { paths, handrails, level } = approaches(town, H)
  const [platform, stairs] = paths
  assert.ok(platform.landing && platform.width > stairs.width + 0.6)
  const at = places.find((p) => p.id === 'garden-steps')
  const [x, z] = at.walk
  const s = { x, z, yaw: 0 }
  const player = walker(town, s, true, level, H, handrails)
  assert.deepEqual(player.start(x, z), { x, z })
  const returns = handrails.filter((p) => p.cross)
  assert.equal(returns.length, 1)
  assert.deepEqual(
    [returns[0].b.x, returns[0].b.z].map((v) => +v.toFixed(3)),
    gardenPoint(-4.86, 3.552).map((v) => +v.toFixed(3)),
  )
  // A corridor for the walker through the inside corner in both directions.
  for (const offset of [-0.23, 0, 0.23]) {
    let h
    for (let u = 0.8; u > -7; u -= 0.017) {
      const p = gardenPoint(u, 2.94 + offset)
      const y = player.surface(...p)
      if (h != null) assert.ok(Math.abs(y - h) < 0.2, 'step at ' + u)
      h = y
    }
  }
  const first = handrails[0]
  assert.ok(Math.abs(player.surface(first.a.x, first.a.z) - first.a.top - 0.032) < 0.001)
  const run = (jump) => {
    Object.assign(s, { x, z })
    player.reset()
    if (jump) player.jump()
    player.step(0.66, Math.sin(platform.angle), -Math.cos(platform.angle), false)
    player.step(0.8, 0, 0, false)
    return Math.hypot(s.x - x, s.z - z)
  }
  assert.ok(run(false) < 1)
  assert.ok(run(true) > 2)
})

test('the garden terrace supports the gable and shrubs stay upright on both banks', () => {
  const plants = { trees: [], shrubs: [], meadow: [] }
  const batch = { face() {} }
  const frame = (x, y, z, a) => {
    const local = (u, v, w) => new THREE.Vector3(x + u * Math.cos(a) - w * Math.sin(a), y + v, z + u * Math.sin(a) + w * Math.cos(a))
    return { box() {}, laid() {}, local, on: (u, v, w) => { const p = local(u, 0, w); return p.setY(H(p.x, p.z) + v) } }
  }
  const { cover } = yardRoofs()
  pondGardens({ H, frame, plants, cover, strip() {}, rod() {}, wood: batch, solid: batch, glass: batch, mesh: batch, tops: batch })
  for (let i = 3; i < plants.shrubs.length; i += 8) assert.ok(plants.shrubs[i] > 0 && plants.shrubs[i] < 5)
  const player = walker(town, {}, true, H)
  for (const { ring } of gardenObstacles()) {
    const centre = [0, 1].map((i) => ring.reduce((sum, p) => sum + p[i], 0) / ring.length)
    assert.ok(player.start(...centre, 0).error)
  }
  const gable = gardenPoint(-5.21, 22)
  assert.ok(H(...gable) > 28.4 && H(...gable) < 28.85)
  for (const [x, z] of town.route) {
    if (x > 595 && x < 670) assert.deepEqual(player.start(x, z), { x, z })
  }
})

test('approach to the House of Culture rises to the threshold', () => {
  const elevations = [5, 4, 3, 2, 1].map((w) => {
    const x = club.x + 12 * Math.cos(club.angle) - w * Math.sin(club.angle)
    const z = club.z + 12 * Math.sin(club.angle) + w * Math.cos(club.angle)
    return walkingLevel(x, z, H(x, z))
  })
  assert.ok(elevations.every((y, i) => !i || y > elevations[i - 1]))
  assert.equal(elevations.at(-1), club.floor)
})

test('the granite bust and plinth have continuous finite surfaces at pedestrian scale', () => {
  const bust = bustGeometry()
  bust.computeBoundingBox()
  const { min, max } = bust.boundingBox
  assert.ok(Math.abs(max.x - min.x - 1.94) < .001)
  assert.ok(Math.abs(max.z - min.z - 1.82) < .001)
  assert.ok(Math.abs(max.y - 3.708) < .001 && min.y < -.12)
  for (const attr of Object.values(bust.attributes)) assert.ok(attr.array.every(Number.isFinite))
  const n = bust.attributes.normal
  for (let i = 0; i < n.count; i++)
    assert.ok(Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) < .001)
  bust.dispose()
})

test('the 8B garden meets the stairs and avenue, with two clear paths around the bust', () => {
  const grid = new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2).slice()
  gradeSquare(grid)
  const ground = sampler(grid)
  const { level } = approaches(town, ground)
  const player = walker(town, {}, true, level)
  const at = (...p) => ground(...clubPoint(...p))
  const clear = (u, w) => {
    const [x, z] = clubPoint(u, w)
    assert.deepEqual(player.start(x, z), { x, z }, 'passage at ' + [u, w])
    return level(x, z) - ground(x, z)
  }
  const centre = at(...bustCentre)
  assert.ok(centre > 19.1 && centre < 19.3)
  for (const w of [12.6, 49.5]) assert.equal(at(8.43, w), H(...clubPoint(8.43, w)))
  for (const sign of [-1, 1]) {
    const point = clubPoint(bustCentre[0], bustCentre[1] + sign * .88)
    assert.ok(Math.abs(level(...point) - centre - .284) < .001)
  }
  for (let w = 24.5; w < 40.7; w += .15) {
    for (const u of [islandEdge(gardenIsland.left, w) - 1.18, islandEdge(gardenIsland.right, w) + 1.18])
      assert.ok(Math.abs(clear(u, w) - .103) < .001)
  }
  for (const [a, b] of bollards) {
    assert.ok(a > opening[0] && a < opening[1])
    assert.ok(Math.abs(clear(a, b) - .333) < .001)
  }
  for (const [u, w] of [bustCentre, [shelter.lane, 62]]) {
    const [x, z] = clubPoint(u, w)
    assert.notDeepEqual(player.start(x, z), { x, z })
  }
  for (let w = 53; w < 75; w += .5) clear(10.7, w)
  assert.equal(level(...clubPoint(18, 63)), shelterFloor(ground))
})

test('the New Year tree leaves space for four visitors, the stairs and anyone already on its site', () => {
  const s = { mode: 'walk', x: firX, z: firZ, yaw: -club.angle, season: 3, event: 'none' }
  const player = walker(town, s, true, H)
  player.reset()
  assert.deepEqual(player.start(firX, firZ, 0), { x: firX, z: firZ })
  s.event = 'new-year'
  assert.ok(player.start(firX, firZ, 0).error)
  for (let i = 0; i < 4; i++) {
    const { x, z } = treeVisit(i)
    assert.deepEqual(player.start(x, z, 0), { x, z })
    if (i) assert.ok(Math.hypot(x - treeVisit(i - 1).x, z - treeVisit(i - 1).z) > 1)
  }
  for (let w = 1; w <= 20; w++) assert.ok(!player.start(...clubPoint(9, w), 0).error)
  const distance = () => Math.hypot(s.x - firX, s.z - firZ)
  player.step(1.25, 0, 1, false)
  assert.ok(distance() > firSite.radius)
  player.step(1.25, 0, -1, false)
  assert.ok(distance() >= firSite.radius)
  s.event = 'none'
  assert.deepEqual(player.start(firX, firZ, 0), { x: firX, z: firZ })
})

test('both 8B flights meet the upper drive and lower lane across their full width', () => {
  const { level } = approaches(town, H)
  const player = walker(town, {}, true, level)
  for (const [first, last, depths, rise] of [
    [-5.6, 19.5, [12.601, 12.25, 11.55, 10.85, 10.15, 9.799], 0.134],
    [4.5, 14.45, [2.701, 2.475, 2.025, 1.575, 1.349], 0.15],
  ]) {
    for (let u = first; u <= last; u += 0.1) {
      const heights = depths.map((w) => {
        const [x, z] = clubPoint(u, w)
        assert.deepEqual(player.start(x, z), { x, z })
        assert.ok(level(x, z) > H(x, z) + 0.05, 'exposed tread')
        return level(x, z)
      })
      for (let i = 1; i < heights.length; i++) assert.ok(Math.abs(heights[i] - heights[i - 1] - rise) < 0.002)
    }
  }
  for (const [u, w] of [...stairPlanters, ...pots, [8.43, 30.58], [11.54, 0.25]]) {
    const [x, z] = clubPoint(u, w)
    assert.notDeepEqual(player.start(x, z), { x, z })
  }
  for (const [id, , , , edge, , grade, , ripple] of audit(town, H).issues) {
    if (id === 192 || id === 700) assert.ok(edge <= 0.2 && grade <= 0.085 && ripple <= 0.06)
  }
})

test('the service apron meets the hall door', () => {
  const { level } = approaches(town, H)
  for (let d = 27.73; d <= 29.76; d += 0.1) {
    const outside = level(...clubPoint(club.width + 1.422, -d))
    const landing = level(...clubPoint(club.width + 1.395, -d))
    assert.ok(landing - outside > 0 && landing - outside <= 0.23)
  }
  for (let d = 11; d <= 34; d += 0.5) {
    const ground = H(...clubPoint(club.width, -d))
    assert.ok(ground < club.floor + 0.043 && ground > club.floor - 0.37)
  }
})

test('the slab path to 5A clears the play equipment and the wooded path retains its dip', () => {
  const player = walker(town, {}, true)
  for (const index of [248, 778, 246]) {
    const [line] = town.roads[index]
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1],
        dx = line[j][0] - x,
        dz = line[j][1] - z
      const n = Math.ceil(Math.hypot(dx, dz) * 4)
      let prev = H(x, z)
      for (let k = 1; k <= n; k++) {
        const a = x + (dx * k) / n,
          b = z + (dz * k) / n
        assert.deepEqual(player.start(a, b), { x: a, z: b })
        const y = H(a, b)
        if (index === 248) assert.ok(y > 23.45 && Math.abs(y - prev) < 0.036)
        prev = y
      }
    }
  }
  assert.ok(H(913.5, -55.5) - H(929, -65.31) > 3.55)
  for (const [x, z] of [
    [988.46, -59.01],
    [983.34, -53.32],
    [992.56, -59.1],
    [981.72, -48.47],
  ])
    assert.notDeepEqual(player.start(x, z), { x, z })
  // Under the monkey bars, between the ladder and the posts, there is only air.
  assert.deepEqual(player.start(984.67, -52.82), { x: 984.67, z: -52.82 })
})

test('footpath clears the mapped transmission tower and matches the tour', () => {
  const path = journey(town.route)
  let clearance = Infinity
  for (let d = 1090; d < 1150; d += 0.05) {
    const [x, z] = path.at(d)
    clearance = Math.min(clearance, Math.hypot(x - 175.6, z + 183.7))
  }
  assert.ok(clearance > 3.35)
  assert.ok(
    town.roads.some(([line]) => line.some(([x, z]) => x === town.route[53][0] && z === town.route[53][1])),
  )
})

import { elevations, landings, windowBays } from '../src/frontage.js'
import { nurseryWall } from '../src/central.js'

test('both nurseries have clear approaches and walkable treads all the way up to each door', () => {
  const grid = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
  eastGrade(grid, town)
  gradeSquare(grid)
  gradeStadium(grid)
  const ground = sampler(grid)
  const player = walker(town, {}, true, ground)
  const noop = () => {}
  const steps = landings()
  const counts = []
  for (const [, ring, kind, levels] of town.buildings) {
    if (kind !== 'kindergarten') continue
    const heights = ring.map(p => ground(...p))
    const base = Math.max(...heights)
    let entrances = 0
    for (const [index, { x, z, length, angle }] of elevations(ring, []).entries()) {
      const local = (u, y, w) => new THREE.Vector3(
        x + u * Math.cos(angle) - w * Math.sin(angle), base + y,
        z + u * Math.sin(angle) + w * Math.cos(angle),
      )
      const at = (u, w) => {
        const p = local(u, 0, w)
        return ground(p.x, p.z) - base
      }
      const doors = [], windows = []
      nurseryWall({
        index, L: length, angle, base, levels, eaves: levels === 1 ? 4.45 : 7.3,
        bottom: Math.min(...heights) - base - 1.2, local, at, steps,
        image(tile, u, sill, width, height) {
          if (tile === 30) doors.push({ u, sill })
          if (tile < 20) windows.push({ u, sill, width, height })
        },
        bricks: { face: noop }, concrete: { face: noop }, tops: { roof: { awning: noop } },
        box: noop, face: noop, rod: noop, shadow: noop, terrace: noop, windowFrame: noop, porchLight: noop,
      })
      assert.ok(windows.length)
      for (const { u, sill } of doors) {
        entrances++
        for (const pane of windows)
          assert.ok(Math.abs(pane.u - u) > pane.width / 2 + 1 || pane.sill > sill + 2.65)
        const point = w => {
          const p = local(u, 0, w)
          return [p.x, p.z]
        }
        checkStationLane([point(.65), point(3.65)], player, .41)
        let previous = ground(...point(3.65))
        for (let w = 3.65; w >= .6; w -= .061) {
          const [a, b] = point(w)
          const level = steps.height(a, b, ground(a, b) + .052)
          assert.ok(Math.abs(level - previous) < .21, `high step at ${a},${b}`)
          previous = level
        }
        assert.ok(Math.abs(previous - base - sill) < .02)
      }
    }
    counts.push(entrances)
  }
  assert.deepEqual(counts.sort(), [3, 4])
})

test('straight façade runs keep every mapped doorway at its surveyed node', () => {
  let count = 0
  for (const [id, ring] of town.buildings) {
    const info = town.architecture[id]
    if (!info) continue
    const sides = elevations(ring, info.entrances)
    const seen = new Set()
    for (const { x, z, length, angle, doors } of sides)
      for (const { u, node } of doors) {
        const [a, b] = ring[node]
        assert.ok(Math.hypot(x + u * Math.cos(angle) - a, z + u * Math.sin(angle) - b) < 0.12)
        assert.ok(u > 1 && u < length - 1)
        assert.ok(!seen.has(node))
        seen.add(node)
        count++
      }
    assert.equal(seen.size, info.entrances.length)
  }
  assert.ok(count >= 160)
})
test('Yubileynaya and Gagarina retain their different end walls and entrances', () => {
  const sides = (id) =>
    elevations(town.buildings.find((b) => b[0] === id)[1], town.architecture[id].entrances)
  const brick = sides(23155801)
  const front = brick.find((s) => s.doors.some((d) => d.type === 'staircase'))
  assert.equal(brick.length, 4)
  assert.equal(windowBays(front, { id: 23155801 }).filter((w) => w.stair).length, 3)
  assert.ok(Math.cos(front.angle) < -0.9)
  const end = brick.find((s) => s.length < 14 && s.x > 1050)
  assert.equal(windowBays(end, { id: 23155801 }).filter((w) => w.balcony).length, 2)
  const panel = sides(175525466).find((s) => s.z < -140 && s.length > 11 && s.length < 14)
  assert.equal(windowBays(panel, { panel: true, id: 175525466 }).length, 0)
  for (const id of [23155801, 23984021, 175525466, 39472081]) {
    const r = town.buildings.find((b) => b[0] === id)[1]
    const y = town.architecture[id].entrances.map(([i]) => H(...r[i]))
    assert.ok(Math.max(...y) - Math.min(...y) < 0.65)
  }
})
import { pharmacySteps } from '../src/terraceHomes.js'

test('the pharmacy landing at No. 7 sits under separate balconies with a clear side approach', () => {
  const id = 23984021
  const ring = town.buildings.find(b => b[0] === id)[1]
  const side = elevations(ring, town.architecture[id].entrances).find(s => s.doors.length)
  const bays = windowBays(side, { id })
  const balconies = bays.filter(b => b.balcony)
  for (const [i, b] of balconies.entries()) {
    assert.ok(b.span > 2.4)
    if (i) {
      const prev = balconies[i - 1]
      assert.ok(b.u - prev.u > (b.span + prev.span) / 2 + .14)
    }
  }
  const { u } = bays.find(b => b.pharmacy)
  assert.ok(u > 37 && u < 39)
  const { x, z, angle } = side
  const local = (a, y, w) => new THREE.Vector3(
    x + a * Math.cos(angle) - w * Math.sin(angle), y,
    z + a * Math.sin(angle) + w * Math.cos(angle),
  )
  const at = (a, w) => {
    const p = local(a, 0, w)
    return H(p.x, p.z)
  }
  const steps = landings(), noop = () => {}
  pharmacySteps({ u, at, base: 0, local, angle, steps,
    box: noop, rod: noop, terrace: noop, image: noop, porchLight: noop })
  const player = walker(town, {}, true, H)
  const start = at(u - 2.2, .85) + .052
  for (const [i, dx] of [-2.2, -1.88, -1.56, -1.23, 0].entries()) {
    const p = local(u + dx, 0, .85)
    assert.ok(onPlaza(p.x, p.z))
    assert.ok(!player.start(p.x, p.z, 0).error)
    assert.ok(Math.abs(steps.height(p.x, p.z, start) - start - .16 * i) < .001)
  }
})

test('the entrance landing and steps work at oblique angles across grid cells', () => {
  const t = landings()
  const angle = -2.77
  const at = (w) => ({ x: 12 - Math.sin(angle) * w, z: -12 + Math.cos(angle) * w })
  for (let i = 0; i < 3; i++) t.add(at((1 + i * 0.3) / 2), angle, 2.2, 1 + i * 0.3, 20.45 - i * 0.15)
  const sample = (w) => t.height(at(w).x, at(w).z, 20)
  for (const [w, h] of [
    [0.5, 20.45],
    [1.15, 20.3],
    [1.45, 20.15],
    [1.8, 20],
  ])
    assert.ok(Math.abs(sample(w) - h) < 1e-5)
  assert.equal(t.height(15, -14, 20), 20)
})

import { crossing, crossingFloor, crossingTracks } from '../src/levelCrossing.js'

test('all four road/rail nodes have a continuous deck above the sleepers', () => {
  const nodes = crossingTracks(town)
  assert.equal(nodes.length, 4)
  const { x, z, angle } = crossing
  const floor = (u) => crossingFloor(x + Math.cos(angle) * u, z + Math.sin(angle) * u, 0)
  for (const [u, w] of nodes) {
    assert.ok(Math.abs(w) < 0.08)
    assert.ok(floor(u) > 0.28 && floor(u) < 0.31)
    assert.ok(floor(u - 0.76) > 0.28 && floor(u + 0.76) > 0.28)
  }
  for (let i = -150; i < 150; i++) assert.ok(Math.abs(floor(i / 10) - floor((i + 1) / 10)) < 0.01)
  assert.equal(floor(23), 0)
})

test('the skew siding beyond the junction also carries the road over the rails', () => {
  assert.ok(crossingFloor(555.7, 843.8, 0) > 0.28)
  for (const [x, z] of [
    [558.3, 845.4],
    [552.5, 842.3],
  ])
    assert.ok(crossingFloor(x, z, 0) > 0.27)
  assert.equal(crossingFloor(545, 849, 0), 0)
})

import { newPlots, byTracks, workshops as railWorkshops, formerToilets, formerToiletsId, stationRails, stationSteps } from '../src/railPlots.js'
import { gardenDrive, gardenPoint as stationPlot, gardenRoofs, gardenFences as stationFences, playYard, poleBases, tipper } from '../src/stationGardens.js'

test('Privokzalnaya path passes the station steps and turns between both handrails', () => {
  const footprint = town.buildings.find(([id]) => id === formerToiletsId)[1]
  for (const [x, z] of footprint)
    assert.ok(formerToilets.ring.some(([u, v]) => Math.hypot(u - x, v - z) < .09))
  const floor = (x, z) => stationFloor(x, z, H(x, z))
  const player = walker(town, {}, true, floor, H)
  assert.ok(player.start(formerToilets.x, formerToilets.z, 0).error)
  for (const { x, z } of stationRails) assert.ok(player.start(x, z, 0).error)
  const [line] = town.roads.find(([line]) => line[0][0] === 873.3 && line[0][1] === 1154.7)
  checkStationLane([...town.roads[335][0], line[1], [854.2, 1120.8]], player, .38)
  assert.ok(stationSteps[0].contains(...line.at(-1)))
  checkStationLane(line.slice(1), player, .2)
  for (const step of stationSteps) assert.equal(floor(step.x, step.z), datum + step.rise)
  assert.ok(Math.abs(floor(...line[1]) - datum) < .02)
})

test('walk from the station up the paved garden lane and through to Novostroyek', () => {
  const [drive, width, dirt] = town.roads.find(([line]) => gardenDrive(line))
  assert.equal(dirt, false)
  assert.ok(width > 3 && width < 4)
  const [street] = town.roads.find(([line]) => line[0][0] === 873.4 && line[0][1] === 1095.7)
  const [back] = town.roads.find(([line]) => line.some(([x, z]) => x === 795.6 && z === 858))
  const [path] = town.roads.find(([line]) => line[0][0] === 801.1 && line[0][1] === 764.7)
  const turn = street.findIndex(([x, z]) => x === drive.at(-1)[0] && z === drive.at(-1)[1])
  assert.ok(turn > 1)
  const [x, z] = street[1]
  const s = { mode: 'walk', season: 1, x, z, yaw: 0, pitch: 0 }
  const player = walker(town, s, true, H)
  const start = places.find((p) => p.id === 'railhomes').otherWalk.walk
  assert.ok(!player.start(...start, 0).error)
  const route = [...street.slice(2, turn), ...drive.toReversed(), ...back.slice(0, 4).reverse(), ...path.toReversed()]
  for (const [u, v] of route) {
    const remaining = () => Math.hypot(s.x - u, s.z - v)
    for (let i = 0; i < 240 && remaining() > 0.45; i++) {
      s.yaw = Math.atan2(s.x - u, s.z - v)
      player.step(0.05, 0, -1, true)
    }
    assert.ok(remaining() <= 0.45, `Stopped at ${s.x},${s.z} before ${u},${v}`)
  }
})

test('station garden gates are open and sheds, tunnels and wire fences are solid', () => {
  const player = walker(town, {}, true, H)
  const streets = roadIndex(town.roads)
  for (const { xz, ring } of [...gardenRoofs, ...stationFences, ...playYard, ...poleBases, tipper]) {
    assert.ok(player.start(...xz, 0).error)
    for (const [x, z] of ring) assert.ok(!streets.blocked(x, z, null, 0.25))
  }
  for (const [u, w] of [[-30, -21], [-51, -74], [-18, -73], [-2, -65], [14, -76],
    [-8, -111], [12, -108], [101, -89], [120, -89], [166, -90]]) {
    for (let j = -2; j <= 2; j += 0.25) assert.ok(!player.start(...stationPlot(u, w + j), 0).error)
  }
})

function checkStationLane(route, player, side = 0.92) {
  for (const [i, [x, z]] of route.entries()) {
    if (!i) continue
    const [a, b] = route[i - 1]
    const length = Math.hypot(x - a, z - b)
    // Check the centre and both walking lines, including inside bends.
    for (const offset of [0, -side, side]) {
      for (let j = 0; j < length; j += 0.28) {
        const u = a + ((x - a) * j - (z - b) * offset) / length
        const v = b + ((z - b) * j + (x - a) * offset) / length
        assert.ok(!player.start(u, v, 0).error, `Lane blocked at ${u},${v}`)
      }
    }
  }
}

test('the timber house and both workshops have level thresholds above the approach road', () => {
  const grid = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
  eastGrade(grid, town)
  const surface = sampler(grid)
  // The duty office stands on a slope over a plinth. test_station.mjs checks its ground.
  for (const plot of [byTracks[0], ...railWorkshops]) {
    const levels = plot.ring.map(p => surface(...p))
    assert.ok(Math.max(...levels) - Math.min(...levels) < 0.18)
  }
  assert.ok(Math.abs(surface(1096, 1117) - surface(1076.4, 1124.9)) < 0.45)
  // The tracks beside the bank keep their level.
  assert.equal(surface(868, 1210), H(868, 1210))
})

test('the railway service lane joins both footpaths and the garden road beyond No. 9', () => {
  const player = walker(town, {}, true, H)
  const streets = roadIndex(town.roads)
  for (const { x, z, ring } of [...newPlots, ...byTracks]) {
    assert.ok(player.start(x, z, 0).error, `Missing building at ${x},${z}`)
    for (const [u, v] of ring) assert.ok(!streets.blocked(u, v, null, 0.25), `Road overlap at ${x},${z}`)
  }
  const [lane] = town.roads[340]
  assert.deepEqual(lane.at(-1), town.roads[335][0][0])
  assert.deepEqual(lane[4], town.roads[336][0][0])
  for (const i of [335, 336, 339]) checkStationLane(town.roads[i][0], player, 0.23)
  for (const i of [340, 212, 213, 215, 337]) checkStationLane(town.roads[i][0], player)
  checkStationLane(town.roads[208][0].slice(-6), player)
})

test('pass the tipper and walk both sides of the yard between Privokzalnaya 7, 8 and 9', () => {
  const [lane] = town.roads[341]
  const [drive] = town.roads[208]
  const join = ([x, z]) => drive.findIndex(([u, v]) => x === u && z === v)
  const start = join(lane[0]), end = join(lane.at(-1))
  assert.ok(start > 0 && end > start)
  const route = [...lane, ...drive.slice(start, end).reverse()]
  const player = walker(town, {}, true, H)
  checkStationLane(route, player)
  // The footpath from the stairs cuts through the wire fence here.
  for (let i = 0; i <= 24; i++)
    assert.ok(!player.start(961.56 + 2.79 * i / 24, 1069.05 + 8.48 * i / 24, 0).error)
  for (const p of [[978.36, 1097.43], [937.11, 1097.45], [951.17, 1094.09]])
    assert.ok(player.start(...p, 0).error)
  for (const p of [[975, 1086.6], [988.2, 1123], [993.6, 1125.47], [959.78, 1078.37], [948.18, 1117.42]])
    assert.ok(!player.start(...p, 0).error)
})

test('the shortcut from Zavodskaya to No. 5 stays open past the play yard and garden gates', () => {
  const player = walker(town, {}, true, H)
  const bend = audit(town, shaped()).issues.find(([id]) => id === 29)
  // Six centimetres of fall per metre at most. The road is 7.6 m wide.
  assert.ok(bend[4] <= 0.24, bend)
  assert.deepEqual(town.roads[332][0].at(-1), town.roads[330][0][0])
  assert.deepEqual(town.roads[333][0][0], town.roads[330][0].at(-1))
  for (const idx of [332, 330, 333]) {
    const [line] = town.roads[idx]
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1], [a, b] = line[j]
      const n = Math.ceil(Math.hypot(x - a, z - b) * 4)
      for (let k = 0; k <= n; k++) {
        const u = x + (a - x) * k / n, v = z + (b - z) * k / n
        assert.ok(!player.start(u, v, 0).error, [idx, u, v])
      }
    }
  }
  const { lots, floor } = garagePlan(town, H)
  const yards = lots.filter((lot) => lot.yard)
  assert.equal(yards.length, 2)
  for (const { at, doors, id } of yards) {
    assert.equal(doors.length, id === 1302596904 ? 4 : 5)
    for (const { u, y, length } of doors) {
      assert.ok(player.start(...at(u, -0.5), 0).error)
      assert.ok(!player.start(...at(u, 0.6), 0).error)
      const start = at(u, 0), end = at(u, length)
      assert.ok(Math.abs(floor(...start, H(...start)) - y) < 0.001)
      assert.ok(Math.abs(floor(...end, H(...end)) - H(...end)) < 0.001)
    }
  }
})

import { pondAxes, collar, forkPosts, forkPaving, pondWillows } from '../src/pondFork.js'

test('the climbing track turns between the pole and the concrete collar at the pond fork', () => {
  const { spur, branch, through, end } = pondAxes(town)
  const { level } = approaches(town, H)
  const player = walker(town, {}, true, level)
  const place = places.find((p) => p.id === 'pond-fork')
  assert.deepEqual(place.walk, [582.95, -118.46])
  assert.equal(place.heading, 277.3)
  assert.ok(!player.start(...place.walk, 0)?.error)
  assert.deepEqual(spur[end], [578.9, -167.8])
  assert.ok(Math.abs(H(582.93, -125.3) - 18.92) < 0.05)
  assert.ok(Math.abs(H(583.3, -128.3) - 19.14) < 0.05)
  assert.ok(through(...forkPosts[0]) < -3)
  assert.ok(branch(...forkPosts[2]) < -2 && branch(...collar) > 1.34)
  assert.ok(player.start(...forkPosts[0], 0).error)
  assert.ok(Math.abs(level(...collar) - H(...collar) - 0.232) < 1e-5)
  let previous = level(...spur[0])
  for (let i = 1; i <= end; i++) {
    const [x, z] = spur[i - 1]
    const [dx, dz] = [spur[i][0] - x, spur[i][1] - z]
    const n = Math.ceil(Math.hypot(dx, dz) * 5)
    for (let j = 1; j <= n; j++) {
      const a = x + (j * dx) / n,
        b = z + (j * dz) / n
      assert.ok(Math.abs(branch(a, b)) < 1e-6)
      const height = level(a, b)
      assert.ok(Math.abs(height - previous) < 0.05)
      previous = height
      for (const side of [-0.64, 0.64]) assert.ok(!player.start(a + side, b, 0)?.error)
    }
  }
})

test('the summer willow crowns screen the pond but leave both roads clear at the fork', () => {
  const roads = roadIndex(town.roads)
  const plants = { shrubs: [] }
  function rod(a, b) {
    for (const p of [a, b]) assert.ok(!roads.blocked(p.x, p.z, null, 0.32))
  }
  pondWillows({ H, plants, rod })
  const [x, z] = places.find(p => p.id === 'pond-fork').walk
  const eye = approaches(town, H).level(x, z) + 1.77
  // Along the waterline to the right of the road, each ray should meet
  // leafy growth above eye level. Negative variation drops it in winter.
  for (let angle = 282; angle <= 305; angle += 2) {
    const a = angle * Math.PI / 180
    let screen = false
    for (let i = 0; i < plants.shrubs.length; i += 8) {
      const [u, y, w, h, , , , variation] = plants.shrubs.slice(i, i + 8)
      const across = (u - x) * Math.cos(a) + (w - z) * Math.sin(a)
      const ahead = (u - x) * Math.sin(a) - (w - z) * Math.cos(a)
      if (ahead > 0 && ahead < 24 && Math.abs(across) < h * 0.45 && y + h > eye + 0.45 && variation < 0)
        screen = true
    }
    assert.ok(screen, 'missing willow cover at ' + angle)
  }
})

test('the fork and the gravel road share one road surface without doubled triangles', () => {
  class Batch {
    vertices = []
    uv = []
    colours = []
    index = []
    finish() {
      this.material = { userData: {} }
      return this
    }
  }
  const axes = pondAxes(town)
  const { vertices, uv, index } = forkPaving({ axes, H, Batch, assets: {} })
  assert.ok(index.length > 300 && uv.every(Number.isFinite))
  const faces = new Set()
  for (let i = 0; i < index.length; i += 3) {
    const face = index
      .slice(i, i + 3)
      .map((v) => {
        const [x, y, z] = vertices.slice(v * 3, v * 3 + 3)
        assert.ok(Math.abs(y - H(x, z) - 0.084) < 1e-6)
        return x + ',' + z
      })
      .sort()
      .join('|')
    assert.ok(!faces.has(face), face)
    faces.add(face)
  }
})

test('the causeway follows open-lane samples above both ponds and below the fork', () => {
  const route = journey(town.route)
  const h = (d) => H(...route.at(d))
  assert.ok(h(591) - h(692) > 11.35)
  assert.ok(h(620) - h(632) > 2.52)
  assert.ok(h(664) - h(692) > 0.45)
  assert.ok(h(720) - h(692) > 1.43)
  assert.ok(h(692) > 17.3 && h(692) < 17.8)
  const ponds = town.lakes.filter(([, pts]) =>
    pts.some(([x, z]) => x > 539 && x < 579 && z > -140 && z < -104),
  )
  assert.equal(ponds.length, 2)
  for (const [water] of ponds) {
    for (let d = 669; d <= 710; d += 0.5) assert.ok(h(d) > water + 0.68)
  }
  const descent = town.roads.find(([line]) => line.some(([x, z]) => x === 644.4 && z === -86.3))
  assert.equal(descent[1], 3.4)
})

test('the foot crossing has two distinct spur beds and a continuous walk onto the bridge', () => {
  const route = journey(town.route)
  const { beds, level } = approaches(town, H)
  assert.equal(beds.length, 3)
  for (const bed of beds) {
    assert.deepEqual(bed.outer[0].at(-1), [bed.segments[0].a.x, bed.segments[0].a.z])
    assert.deepEqual(bed.outer[1][0], [bed.segments.at(-1).b.x, bed.segments.at(-1).b.z])
    for (const { a, b } of bed.segments) {
      assert.ok(Math.abs(a.y - b.y) < 0.095)
      assert.ok(level(a.x, a.z) >= a.y - 0.005)
    }
  }
  const east = level(...town.route[45]),
    west = level(...town.route[46])
  // The upper rail is close to eye level when standing on the lower bench.
  assert.ok(east - west > 1.63 && east - west < 1.81)
  const bank = beds.find((b) => b.ref === 149430572)
  const sightline = level(286.94, -111.6) + 1.77
  const upper = bank.segments.find(({ a, b }) => a.z <= -111.6 && b.z >= -111.6).a
  assert.ok(Math.abs(upper.y + 0.21 - sightline) < 0.34)
  let last
  for (let d = route.distances[44]; d < route.distances[50]; d += 0.05) {
    const y = level(...route.at(d))
    if (last !== undefined) assert.ok(Math.abs(y - last) < 0.245)
    last = y
  }
})

import { halfBed, trackNetwork, trackRuns } from '../src/railTrack.js'
import { Numbers } from '../src/numbers.js'

test('both steel heads and the stone shoulders meet the six ends of the marsh crossing', () => {
  const { beds } = approaches(town, H)
  const runs = trackRuns(town.rails, beds, H)
  const ends = runs.flatMap(({ points }) => [points[0], points.at(-1)])
  for (const bed of beds) {
    for (const p of [bed.segments[0].a, bed.segments.at(-1).b]) {
      const matches = ends.filter(q => Math.hypot(p.x - q.x, p.z - q.z) < 1e-5)
      assert.equal(matches.length, 1)
      const [q] = matches
      assert.deepEqual([q.y, q.nx, q.nz], [p.y, p.nx, p.nz])
      for (const sign of [-1, 1]) {
        const [x, y, z] = p.section.at(sign < 0 ? 0 : -1)
        assert.ok(Math.hypot(x - q.x - sign * halfBed * q.nx, z - q.z - sign * halfBed * q.nz) < 1e-6)
        assert.ok(Math.abs(y - H(x, z) - .033) < 1e-6)
      }
    }
  }
  const length = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
  let mapped = 0, rendered = 0
  for (const [line, platform] of town.rails) {
    if (!platform) for (let i = 1; i < line.length; i++) mapped += length(line[i-1], line[i])
  }
  for (const { segments } of beds) for (const { dx, dz } of segments) rendered += Math.hypot(dx, dz)
  for (const { points } of runs) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i-1], b = points[i]
      const span = Math.hypot(b.x - a.x, b.z - a.z)
      const spacing = span / (b.s - a.s)
      assert.ok(spacing > .55 && spacing < .7)
      assert.ok(Number.isFinite(b.y) && Math.abs(Math.hypot(b.nx, b.nz) - 1) < 1e-5)
      rendered += span
    }
  }
  assert.ok(Math.abs(rendered - mapped) < .001)
})

test('track fittings follow the viewer while walking height stays continuous across cells', () => {
  class Batch {
    vertices = new Numbers()
    colours = new Numbers()
    index = new Numbers(Uint32Array)
    face(pts) {
      const i = this.vertices.length / 3
      this.vertices.push(...pts.flat())
      this.colours.push(...Array(12).fill(1))
      this.index.push(i, i+1, i+2, i, i+2, i+3)
    }
  }
  const scene = new THREE.Scene()
  const rails = [[[[0, 0], [600, 0]], false, true, 1]]
  const track = trackNetwork({ scene, Batch, assets: {}, rails, beds: [], H: () => 5, stone: new Batch() })
  const [near] = scene.children, tiles = [...near.children]
  let sleepers = 0
  for (const mesh of tiles) {
    sleepers += mesh.geometry.instanceCount
    assert.equal(mesh.geometry.index, tiles[0].geometry.index)
    assert.equal(mesh.geometry.attributes.across.count, mesh.geometry.instanceCount)
  }
  assert.equal(sleepers, 960)
  for (const x of [0, 95.9, 96, 193, 420, 600]) {
    track.update(new THREE.Vector3(x, 7, 0))
    const visible = near.children.filter(m => m.visible)
    assert.ok(visible.length > 0 && visible.length < tiles.length)
    // Cells out of range leave the scene, apart from one kept for its shader.
    assert.ok(near.children.length <= visible.length + 1)
    assert.ok(visible.some(m => m.geometry.boundingSphere.containsPoint(new THREE.Vector3(x, 5, 0))))
  }
  track.update(new THREE.Vector3(200, 300, 0))
  assert.deepEqual(near.children.map(m => m.visible), [false])
  // Looking along the same stretch in both directions restores the original
  // sleeper attributes, including joint ends and the alternating tie tones.
  const camera = new THREE.PerspectiveCamera(60, 1)
  camera.position.set(200, 7, 0)
  function shown(yaw) {
    camera.rotation.y = yaw
    track.update(camera.position, camera)
    return near.children.filter(m => m.visible).flatMap(m => {
      const { instanceCount, attributes } = m.geometry
      const { array, stride } = attributes.jointA.data
      return Array.from({ length: instanceCount }, (_, i) => array.slice(i * stride, (i + 1) * stride))
    })
  }
  const east = shown(-Math.PI / 2)
  assert.ok(east.length < 180 && east.length >= 163)
  // Three metres normal to either side of the 60° cone extends six
  // metres behind the eye along the track centreline.
  assert.ok(east.every(([x]) => x >= 194 && x <= 305))
  const west = shown(Math.PI / 2)
  assert.ok(west.length < 180 && west.length >= 163)
  assert.ok(west.every(([x]) => x >= 95 && x <= 206))
  assert.deepEqual(shown(-Math.PI / 2), east)
  const revisions = () => tiles.map(m => m.geometry.attributes.jointA.data.version)
  const before = revisions()
  assert.deepEqual(shown(-Math.PI / 2), east)
  assert.deepEqual(revisions(), before)
  camera.rotation.x = -Math.PI / 2
  assert.ok(shown(0).length > 320)
  for (let x = 0; x <= 600; x += .125) {
    assert.ok(Math.abs(track.floor(x, 0, 5) - 5.176) < .001)
    assert.ok(Math.abs(track.floor(x, -.76, 5) - 5.276) < .001)
    assert.equal(track.floor(x, 0, 5.31), 5.31)
    assert.equal(track.floor(x, 2.3, 5), 5)
  }
})

import { wirePosts as crossingMasts } from '../src/railFootpath.js'

test('the mast on the gravel spur lines up from both the track and the bridge', () => {
  const { level } = approaches(town, H)
  const [x, z] = crossingMasts[2]
  for (const [px, pz, bearing] of [[286.45, -111.46, 156], [274.51, -104.218, 86]]) {
    const angle = Math.atan2(x - px, pz - z) * 180 / Math.PI
    assert.ok(Math.abs(angle - bearing) < 2)
  }
  // The mast foot sits just below the upper bench on a gravel spur.
  const shoulder = level(...town.route[45]) - level(x, z)
  assert.ok(shoulder > .1 && shoulder < .23)
  const player = walker(town, {}, true, level)
  assert.ok(player.start(x, z, 0).error)
  assert.deepEqual(player.start(289.96, -102.4, 0), { x: 289.96, z: -102.4 })
})

test('the birch ridge follows the walkable surface and fades before the footpath', () => {
  const terrain = channels(town, H, roadIndex(town.roads))
  const { level } = approaches(town, H)
  for (const [x, z] of [[278.52, -113.26], [278.68, -108.62]]) {
    const ground = terrain.treeGround(x, z)
    assert.ok(ground - H(x, z) > (z < -111 ? 0.48 : 0.12))
    assert.equal(terrain.floor(x, z, level(x, z)), ground)
    assert.equal(terrain.shoreHeight(x, z), ground)
  }
  for (const [x, z] of [[280.22, -106.09], [280.9, -112]]) {
    assert.equal(terrain.treeGround(x, z), H(x, z))
    assert.equal(terrain.floor(x, z, H(x, z)), H(x, z))
    assert.equal(terrain.floor(x, z, level(x, z)), level(x, z))
  }
  assert.equal(level(280.22, -106.09), H(280.22, -106.09))
  assert.ok(level(280.9, -112) > H(280.9, -112) + .15)
  // Cross the join from spoil to gravel, including the thin edge of
  // the shoulder where the two rendered surfaces nearly coincide.
  for (const z of [-109, -111, -112, -116, -119]) {
    let previous
    for (let i = 0; i <= 90; i++) {
      const x = 279.1 + .02 * i
      const y = terrain.floor(x, z, level(x, z))
      assert.equal(y, Math.max(terrain.treeGround(x, z), level(x, z)))
      if (i) assert.ok(Math.abs(y - previous) < .04, 'step at ' + [x, z])
      previous = y
    }
  }
})

test('the main rail meets the two deck sightlines and its shoulders support the walker', () => {
  const { beds, level } = approaches(town, H)
  const { segments } = beds.find(b => b.ref === 257711253)
  const rad = Math.PI / 180
  // Fraction down the photograph at the near rail. The summer
  // approach is oblique, the winter view looks along the deck.
  for (const [x, z, heading, pitch, fov, crossingZ, top, bottom] of [
    [279.98, -106.93, 239.7, 23.5, 63.2, -98.34, 0.15, 0.21],
    [274.51, -104.218, 258, 13, 58, -100.81, 0.38, 0.42],
  ]) {
    const { a } = segments.find(({a, b}) => a.z <= crossingZ && b.z > crossingZ)
    const dx = a.x + 0.76 * a.nx - x, dz = a.z + 0.76 * a.nz - z
    const depth = dx * Math.sin(heading * rad) - dz * Math.cos(heading * rad)
    const drop = level(x,z) + 1.77 - a.y - 0.21
    const row = 0.5 + 0.5 * Math.tan(Math.atan2(drop,depth) - pitch*rad) / Math.tan(fov*rad/2)
    assert.ok(row > top && row < bottom, 'rail projects at ' + row)
  }
  for (const {a,b} of segments) {
    if (a.z < -110 || a.z > -94) continue
    for (const i of [3,8]) {
      const [x,y,z] = a.section[i].map((v,k) => (v+b.section[i+1][k])/2)
      assert.ok(Math.abs(level(x,z)-y) < 0.018, 'walker and ballast disagree at ' + [x,z])
    }
  }
})

test('the bank follows both rendered triangles across the slope between the sidings', () => {
  const { beds, level } = approaches(town, H)
  const bank = beds.find((b) => b.ref === 149430572)
  let samples = 0
  for (const { a, b } of bank.segments) {
    if (a.z >= -96 || a.z <= -129) continue
    for (let j = 1; bank.widths[j] <= -1.42; j++) {
      for (const corner of [b.section[j - 1], a.section[j]]) {
        const [x, y, z] = corner.map((v, k) => (v + a.section[j - 1][k] + b.section[j][k]) / 3)
        assert.ok(Math.abs(level(x, z) - y) < 0.001)
        samples++
      }
    }
  }
  assert.ok(samples > 500)
})
// Intersect the view centreline with the actual rail heads, including
// the curve at the approach to the bridge. Angles are positive down.
function railDepression(bed, offset, bearing, x, z, eye) {
  const a = (bearing * Math.PI) / 180
  const forwardX = Math.sin(a),
    forwardZ = -Math.cos(a)
  for (const { a: p, b: q } of bed.segments) {
    const X = p.x + offset * p.nx - x,
      Z = p.z + offset * p.nz - z
    const dx = q.x - p.x + offset * (q.nx - p.nx),
      dz = q.z - p.z + offset * (q.nz - p.nz)
    const d = (X * dz - Z * dx) / (forwardX * dz - forwardZ * dx)
    const t = (forwardZ * d - Z) / dz
    if (d > 0 && t >= 0 && t <= 1)
      return (Math.atan2(eye - p.y - (q.y - p.y) * t - 0.21, d) * 180) / Math.PI
  }
  assert.fail('missing rail in view')
}

test('the crossing climbs off the marsh and keeps the two siding grades smooth', () => {
  const { beds, level } = approaches(town, H)
  const [x, z] = [274.51, -104.218]
  const eye = level(x, z) + 1.77
  // The winter sightline at 65 degrees shows one dark stripe per
  // track. From the old sunken approach both lower rails were distinct.
  const dips = []
  for (const id of [129707329, 149430572]) {
    const { segments } = beds.find(b => b.ref === id)
    for (const { a, b } of segments) {
      assert.ok(Math.abs(b.y - a.y) < .04 * (b.z - a.z))
      for (const w of [-.85, .85])
        assert.ok(H(a.x + w * a.nx, a.z + w * a.nz) < a.y)
    }
    dips.push(railDepression({ segments }, -.76, 65, x, z, eye))
  }
  assert.ok(dips[0] > 0 && dips[0] < 2)
  assert.ok(dips[1] < -3 && dips[0] - dips[1] < 6)
  assert.ok(level(...town.route[46]) - level(...town.route[47]) > 1.8)
})

test('the foot crossing start frames the far rail, exposed timber and raised shoulder', () => {
  const { beds, level } = approaches(town, H)
  const { walk, heading, tilt, walkFov } = places.find((p) => p.id === 'rail')
  const [x, z] = walk
  const eye = level(x, z) + 1.77
  const player = walker(town, {}, true, level)
  assert.deepEqual(player.start(x, z, 0), { x, z })
  const bank = beds.find((b) => b.ref === 149430572)
  const depression = (bed, offset, bearing) => railDepression(bed, offset, bearing, x, z, eye)
  const west = beds.find((b) => b.ref === 129707329)
  const far = depression(west, -0.76, heading)
  assert.ok(far > 23 && far < 29)
  assert.ok(depression(west, 0.76, heading) > (tilt * 180) / Math.PI + walkFov / 2)
  const high = depression(bank, -0.76, heading - 180)
  assert.ok(high > -4 && high < 0.5)
  const { a } = bank.segments.find(({ a, b }) => a.z <= z && b.z > z)
  const reveal = a.y + 0.0325 - bank.at(a, -1.34)[1]
  assert.ok(reveal > 0.1 && reveal < 0.16)
  assert.ok(a.y - bank.at(a, 3.2)[1] < 0.24)
  assert.ok(Math.abs(level(a.x + 3.2 * a.nx, a.z + 3.2 * a.nz) - bank.at(a, 3.2)[1]) < 0.001)
})

test('the vehicle gate still blocks the driveway even with the pedestrian door open', () => {
  const state = { x: 377.5, z: -119.7, yaw: Math.PI, season: 1, mode: 'walk', powerOpen: true, powerSwing: 1 }
  const player = walker(town, state, true, H)
  assert.deepEqual(player.start(377.5, -119.7, 0), { x: 377.5, z: -119.7 })
  assert.ok(player.start(377.5, -114.5, 0).error)
  player.reset()
  player.step(1.8, 0, -1, true)
  assert.ok(state.z < -114.8 && state.z > -115.4)
  assert.deepEqual(player.start(440, -78, 0), { x: 440, z: -78 })
})

test('beach path drops to the water with clear access through all four fence openings', () => {
  const b = town.beach
  const player = walker(town, {}, true)
  assert.equal(b.bench.length, 7)
  assert.equal(b.dressing_room.length, 2)
  assert.equal(b.entrance.length, 4)
  for (const [x, z] of b.entrance) assert.deepEqual(player.start(x, z, 0), { x, z })
  for (const [x, z] of [...b.dressing_room, ...b.bench, ...b.beachvolleyball])
    assert.ok(player.start(x, z, 0).error)
  const levels = [-1555, -1548, -1540, -1532, -1524, -1517].map((z) => H(-821, z))
  assert.ok(levels.every((y, i) => i === 0 || levels[i - 1] > y))
  assert.ok(levels[0] - levels.at(-1) > 1.1)
  const h = town.lakes.find(([, ring]) => ring.some(([x, z]) => x === -818.7 && z === -1515.3))[0]
  assert.ok(Math.abs(H(-818.7, -1515.3) - h) < 0.08)
  assert.ok(H(-818.7, -1511) < h)
  assert.ok(H(-818.7, -1521) > h)
})

import { yardObstacles, cornerId, lot } from '../src/stationYard.js'
import { oldHouses, historicBays, panelHouse } from '../src/pionerskaya.js'

test('the four historical houses and the garden buildings have walk boundaries', () => {
  const player = walker(town, {}, true)
  const restored = town.buildings.filter((b) => b[6] === 'historical')
  assert.deepEqual(new Set(restored.map((b) => b[0])), new Set([cornerId, ...oldHouses]))
  for (const ring of [...restored.map((b) => b[1]), ...yardObstacles()]) {
    const mean = (i) => ring.reduce((v, p) => v + p[i], 0) / ring.length
    assert.ok(player.start(mean(0), mean(1), 0).error)
    const spot = player.start(mean(0), mean(1))
    assert.ok(spot.offset > 0 && spot.offset <= 25)
  }
  const c = Math.cos(lot.angle),
    s = Math.sin(lot.angle)
  for (const side of [-1, 1]) {
    for (let w = lot.depth + 0.6; w < 17; w += 0.25) {
      const x = lot.x + c * side * 4.85 - s * w,
        z = lot.z + s * side * 4.85 + c * w
      assert.deepEqual(player.start(x, z, 0), { x, z })
      assert.ok(H(x, z) > 9.85 && H(x, z) < 10.33)
    }
  }
})

test('the bank above Pionerskaya stays below the first windows and the school approach remains walkable', () => {
  const player = walker(town, {}, true)
  const a = Math.atan2(40.3, 106.7),
    c = Math.cos(a),
    s = Math.sin(a)
  const pos = (u, v) => [1047.4 + c * u - s * v, -395.3 + s * u + c * v]
  for (let u = 6; u < 120; u += 0.5) {
    const [x, z] = pos(u, 0)
    assert.deepEqual(player.start(x, z, 0), { x, z })
    const road = H(x, z)
    for (const v of [-2, 2]) assert.ok(Math.abs(H(...pos(u, v)) - road) < 0.25)
    if (u < 40 || u > 100) continue
    const rise = H(...pos(u, -11)) - road
    assert.ok(rise > 0.55 && rise < 2.35)
    assert.ok(H(...pos(u, 19)) < road - 0.85)
  }
  const ring = town.buildings.find(([id]) => id === panelHouse)[1]
  const rear = town.architecture[panelHouse].entrances.map(([i]) => H(...ring[i]))
  assert.equal(rear.length, 4)
  assert.ok(Math.max(...rear) - Math.min(...rear) < 0.4)
  assert.ok(Math.max(...rear) < 25)
})

import {
  field,
  court,
  gradeStadium,
  goalLine,
  yardLinks,
  courtPost,
  post,
  school,
  sideNet,
  trackWidth,
  trackEnd,
  bend,
} from '../src/stadiumPlan.js'
import { outcropSurface as rockSurface } from '../src/outcrop.js'
import { schoolSite } from '../src/schoolLedges.js'
const schoolRockSurface = (ground) => rockSurface(schoolSite, ground)

function schoolSurface() {
  const grid = new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2).slice()
  gradeStadium(grid)
  return sampler(grid)
}

test('the rock above the school has the same walking heights as the rendered granite', () => {
  const ground = schoolSurface()
  const { geo, level } = schoolRockSurface(ground)
  const pos = geo.attributes.position
  let highest = 0
  // Sample both halves of the grid cells, including the buried skirts.
  for (let i = 0; i < geo.index.count; i += 3 * 17) {
    let x = 0, y = 0, z = 0
    for (let j = 0; j < 3; j++) {
      const k = geo.index.getX(i + j)
      x += pos.getX(k) / 3
      y += pos.getY(k) / 3
      z += pos.getZ(k) / 3
    }
    const base = ground(x, z)
    assert.ok(Math.abs(level(x, z, base) - Math.max(base, y)) < .001)
    highest = Math.max(highest, y - base)
  }
  assert.ok(highest > 1.2)
  const [x, z] = school.point(6, -76)
  assert.equal(level(x, z, ground(x, z)), ground(x, z))
})

test('the school rock and pine clearing are reachable on foot past the trees', () => {
  const ground = schoolSurface()
  const { level } = schoolRockSurface(ground)
  const [x, z] = school.point(6, -76)
  const s = { x, z, yaw: -school.angle, season: 3 }
  const player = walker(town, s, true, (x, z) => level(x, z, ground(x, z)), ground)
  const place = places.find(p => p.id === 'school-rock')
  for (const { walk: [x, z] } of [place, place.otherWalk]) {
    assert.deepEqual(player.start(x, z, 0), { x, z })
  }
  player.reset()
  for (let i = 0; i < 500; i++) player.step(1 / 60, 0, -1, true)
  assert.ok(school.axes(s.x, s.z)[1] < -136)
})

test('the stadium and basketball court sit flat, with a continuous lap and open paths from the school', () => {
  const level = schoolSurface()
  const player = walker(town, {}, true, level)
  function open([x, z]) {
    assert.deepEqual(player.start(x, z, 0), { x, z })
  }
  const extent = trackWidth - bend
  for (const [a, b] of sideNet.runs)
    assert.ok(player.start(...field.point(sideNet.u, (a + b) / 2), 0).error)
  open(field.point(sideNet.u, 0))
  for (const side of [-1, 1]) {
    for (let v = bend - trackEnd; v <= trackEnd - bend; v += 0.5) {
      for (const u of [0, 12, 28, trackWidth - 2, trackWidth]) {
        const p = field.point(side * u, v)
        assert.ok(Math.abs(level(...p) - field.height) < 0.001)
        if (u > 28) open(p)
      }
    }
    for (const end of [-1, 1]) {
      for (let j = 0; j <= 90; j++) {
        const a = (j * Math.PI) / 180
        open(field.point(side * (extent + 18 * Math.cos(a)), end * (trackEnd - bend + 18 * Math.sin(a))))
      }
      for (let u = 0; u < extent; u += 0.5) open(field.point(side * u, end * (trackEnd - 2)))
      assert.ok(Math.abs(level(...court.point(side * 13, end * 7.2)) - court.height) < 0.001)
    }
  }
  for (const link of [...yardLinks, [school.point(55, 26), school.point(-18, 26)]]) {
    const route = journey(link)
    for (let t = 0; t < route.length; t += 0.34) open(route.at(t))
  }
  assert.equal(level(1046, -394), H(1046, -394))
})

test('players can run through the goal mouth but cannot pass through its net or the ball stop', () => {
  const ground = schoolSurface()
  for (const end of [-1, 1]) {
    const [x, z] = field.point(0, end * (goalLine - 3))
    const s = { x, z, yaw: -field.angle, season: 1 }
    const player = walker(town, s, true, ground)
    player.reset()
    for (let j = 0; j < 90; j++) player.step(1 / 60, 0, end, true)
    const [u, v] = field.axes(s.x, s.z)
    assert.ok(Math.abs(u) < 0.1 && v * end > goalLine + 1.3 && v * end < goalLine + 1.7, [u, v].join(','))
    for (const p of [
      field.point(post, end * goalLine),
      field.point(0, end * 48.5),
      court.point(end * courtPost, 0),
    ])
      assert.ok(player.start(...p, 0).error)
    assert.ok(!player.start(...field.point(12, end * 48.5), 0).error)
  }
})

test('four former Pionerskaya entry points meet the recessed court and both smaller houses', () => {
  let entries = 0
  for (const id of oldHouses) {
    const ring = town.buildings.find((b) => b[0] === id)[1]
    const sides = elevations(ring, town.architecture[id].entrances)
    const road = sides.find((s) => s.length > 16 && Math.cos(s.angle) < -0.91)
    const bays = historicBays(road, id)
    assert.equal(bays.length, sides.length === 4 ? 4 : 8)
    const front = sides.find((s) => s.doors.length)
    assert.ok(Math.cos(front.angle) > 0.9)
    assert.equal(historicBays(front, id).filter((b) => b.stair).length, front.doors.length)
    entries += front.doors.length
    const level = ring.map((p) => H(...p))
    assert.ok(Math.max(...level) - Math.min(...level) < 0.17)
  }
  assert.equal(entries, 4)
})

test('both sides of the timber station have four walkable treads and a level forecourt', () => {
  const c = Math.cos(depot.angle),
    s = Math.sin(depot.angle)
  function stepHeight(u, w) {
    const x = depot.x + c * u - s * w,
      z = depot.z + s * u + c * w
    return +(walkingLevel(x, z, H(x, z)) - H(x, z)).toFixed(3)
  }
  for (const side of [-1, 1]) {
    assert.deepEqual(
      [6.41, 6.12, 5.82, 5.49, 5.12].map((w) => stepHeight(-2.97 * side, w * side)),
      [0.114, 0.269, 0.406, 0.543, 0.68],
    )
    assert.deepEqual(
      [7.64, 7.31, 6.99, 6.67, 6.36].map((u) => stepHeight(u * side, 0.13 * side)),
      [0.114, 0.269, 0.406, 0.543, 0.68],
    )
    assert.equal(stepHeight(2.97 * side, 5.12 * side), 0.114)
  }
  const p = places.find(({ id }) => id === 'station')
  assert.equal(stepHeight(...planCoordinates(depot, ...p.walk)), 0.114)
})

test('freight axles stay over the mapped rails and the lakeside path stays open', () => {
  const player = walker(town, {}, true, H)
  const track = new Map(town.rails.map(([line, , , id]) => [id, line]))
  for (const [u, w, turn] of [...serviceWagons, shunter]) {
    assert.ok(player.start(...railPoint(u, w), 0).error)
    const line = track.get(w < 0 ? 701315599 : w < 20 ? 701315585 : w < 30 ? 883068618 : 701315580)
    const truck = u === shunter[0] ? 4.95 : 4.37
    for (const end of [-truck, truck]) {
      for (const d of [end - 1.18, end + 1.18]) {
        const [x, z] = railPoint(u + d * Math.cos(turn), w + d * Math.sin(turn))
        const axle = new THREE.Vector3(x, 0, z)
        const hit = new THREE.Vector3()
        assert.ok(line.some(([a, b], i) => {
          if (!i) return false
          const [c, e] = line[i - 1]
          const rail = new THREE.Line3(new THREE.Vector3(c, 0, e), new THREE.Vector3(a, 0, b))
          return rail.closestPointToPoint(axle, true, hit).distanceTo(axle) < 0.1
        }), `Axle off centre at ${u},${w}`)
        assert.ok(Math.abs(H(x, z) - datum) < 0.03, `Track bed at ${u},${w}`)
      }
    }
  }
  for (const [u, w] of yardTowers) assert.ok(player.start(...railPoint(u, w), 0).error)
  for (const i of [299, 685]) checkStationLane(town.roads[i][0], player, 0.23)
})

test('Bogatyrsky Bay reaches the station inlet, supports swimming and freezes in winter', () => {
  const bay = town.lakes.find(([, ring]) => ring.some(([x, z]) => x === 618.8 && z === 1240.8))
  const wet = waterField([bay])
  // South of the walking boundary the lake continues into the backdrop.
  assert.equal(wet(1600, 2490).level, 8)
  assert.ok(H(1600, 2490) < 8)
  const inlet = town.streams.find(line => line.at(-1)[0] === 643.5 && line.at(-1)[1] === 1237.2)
  assert.equal(wet(...inlet.at(-1)).level, 8)
  assert.ok(Math.abs(H(...inlet.at(-1)) - 8) < 0.25)
  assert.ok(!town.streams.some(line => line.every(p => wet(...p))))
  const state = { yaw: 0, season: 1 }
  const player = walker(town, state, false, H, H)
  for (const [x, z] of [[705, 1290], [851, 1420], [990, 1600], [1230, 1900]]) {
    assert.ok(H(x, z) < 8 && wet(x, z).level === 8)
    Object.assign(state, { x, z, season: 1 })
    assert.deepEqual(player.start(x, z, 0, false, true), { x, z })
    player.step(0.1, 0, 0, false)
    assert.ok(state.swimming && !state.onIce)
    state.season = 3
    player.step(0.1, 0, 0, false)
    assert.ok(!state.swimming && state.onIce)
  }
  const trees = readFileSync('public/geo/trees.bin')
  for (let i = 0; i < trees.length; i += 6) {
    const x = trees.readUInt16LE(i) / 10 - 2800, z = trees.readUInt16LE(i + 2) / 10 - 2800
    if (z > 1200) assert.ok(!wet(x, z), `Tree over the bay at ${x},${z}`)
  }
})

test('station steps, boarding areas and crossing match the mapped platform centre lines', () => {
  const platforms = town.rails.filter(([, p]) => p)
  assert.deepEqual(new Set(platforms.map((r) => r[3])), platformWays)
  for (const [line, , , id] of platforms) {
    const [u, w] = railLocal(...line[0])
    const [x, z] = railPoint(u, w)
    assert.ok(Math.hypot(x - line[0][0], z - line[0][1]) < 1e-7)
    if (id === 1010803495) assert.ok(Math.abs(w - 6.56) < 0.26)
    else assert.ok(Math.abs(w) < 0.26)
  }
  for (const a of flights) {
    let last = a.lo
    for (let j = 0; j < a.n; j++) {
      const t = ((j + 0.5) * a.length) / a.n
      const pt = railPoint(a.u + t * Math.cos(a.dir), a.w + t * Math.sin(a.dir))
      const level = stationFloor(...pt, H(...pt)) - datum
      assert.ok(level > last && level - last < 0.176)
      last = level
    }
    assert.ok(Math.abs(last - a.hi) < 0.001)
  }
  assert.equal(stationSurface(30, 0.9), deck)
  assert.equal(stationSurface(105, 0), lower)
  assert.equal(stationSurface(-1.82, 3.77), board)
  assert.equal(stationSurface(-1.81, 6.56), island)
})
test('the south ramp joins both decks alongside the stairs and keeps the crossing clear', () => {
  const player = walker(town, {}, true)
  const { base, left, right, landing } = accessRamp
  for (const w of [left + 0.48, (left + right) / 2, right - 0.48]) {
    for (let i = -1; i <= 21; i++) {
      const u = base.u - base.length * i / 20
      const [x,z] = railPoint(u,w)
      assert.deepEqual(player.start(x,z,0), {x,z})
      const expected = lower + (deck-lower) * Math.min(1, Math.max(0, i/20))
      assert.ok(Math.abs(stationFloor(x,z,H(x,z)) - datum - expected) < .001)
    }
  }
  assert.equal(stationSurface(base.u+landing/2, left+.15), lower)
  for (const {u,w} of [{u:express.end-.5,w:express.w},...islandTrain]) {
    const [x,z] = railPoint(u,w)
    assert.notDeepEqual(player.start(x,z,0), {x,z})
  }
  for (let w=0; w<=6.6; w+=.22) {
    const [x,z] = railPoint(-1.81,w)
    assert.deepEqual(player.start(x,z,0), {x,z})
  }
})
import {
  entry as ticketEntry, ticketAction, useTicketDoor, swingTicketDoor,
  inTicketOffice, chairs as waitingChairs, hallLevel,
} from '../src/ticketPlan.js'

import {
  stairBay, stairDoor, stairEntry, stairLocal, stairPoint, inStairs, rise as stairRise,
  apartmentDoor, flatRoom, halfWidth, stairCeiling, yardOpening, gableOpening,
} from '../src/stairPlan.js'
import { flatStep, flatDepth, flatBlocked, furniture, rooms, yardWindows, cactusWindow, casements, screen, wallScreen } from '../src/flatPlan.js'
import { foodPlay } from '../src/foodPlay.js'
import { cells } from '../src/flatFabrics.js'
import { textileCells } from '../src/flatTextiles.js'
import { tileCells } from '../src/flatTiles.js'
import { batch } from '../src/shopBatch.js'
import { blockedByVisitor, facing, loopOffset, nearTV, picture, sets, tvProjection } from '../src/television.js'
import { apartment } from '../src/apartment.js'
import { stairwell } from '../src/stairwell.js'
import {
  advanceWindows, airing, sashAngle, sashBlocked, windowAction,
} from '../src/casements.js'

function stairVisit() {
  const [x, z] = stairPoint(stairEntry.x, 3)
  const s = { x, z, yaw: -stairBay.angle, mode: 'walk', season: 1 }
  const p = walker(town, s, true, H, H)
  function move(right, back, dt, run = false) {
    p.step(dt, right, back, run)
    p.stop()
    return stairLocal(s.x, s.z)
  }
  return { s, p, move }
}

test('Novostroyek 4 has one moving leaf, a safe threshold and solid adjacent panels', () => {
  const { p, s, move } = stairVisit()
  assert.equal(stairDoor.action(s), 'open')
  assert.ok(move(0, -1, 1, true)[1] > 0.36)
  assert.ok(stairDoor.use(s))
  stairDoor.advance(s, 0.05, false)
  assert.ok(move(0, -1, 0.25)[1] > 0)
  stairDoor.advance(s, 1, false)
  assert.ok(move(0, -1, 0.75)[1] < -1.45)
  s.yaw += Math.PI
  assert.equal(stairDoor.action(s), 'close')
  stairDoor.use(s)
  stairDoor.advance(s, 1, true)
  assert.ok(move(0, -1, 1)[1] < 0)
  assert.ok(stairDoor.use(s))
  assert.ok(s.stairOut)
  stairDoor.advance(s, 1, true)
  assert.ok(move(0, -1, 1.2)[1] > 3)
  for (const u of [-2.3, -0.95, -0.12, 1.39, 3.56]) assert.ok(p.start(...stairPoint(u, -0.15), 0).error)
  for (const w of [-3, -5, -7, -9]) assert.ok(p.start(...stairPoint(1.9, w), 0).error)
})

test('nine flights reach floor five and return over the same treads without jumping or crossing rails', () => {
  const { p, s, move } = stairVisit()
  stairDoor.use(s)
  stairDoor.advance(s, 1, true)
  const walkTo = (axis, goal) => {
    for (let n = 0; n < 280; n++) {
      const delta = goal - stairLocal(s.x, s.z)[axis]
      if (Math.abs(delta) < 0.04) return p.stop()
      const sign = Math.sign(delta)
      p.step(0.016, axis ? 0 : sign, axis ? sign : 0, false)
      assert.ok(!s.jump)
    }
    assert.fail(JSON.stringify({ axis, goal, step: s.stairStep, at: stairLocal(s.x, s.z) }))
  }
  for (const dir of [1, -1]) {
    for (let j = 0; j < 9; j++) {
      const i = dir === 1 ? j : 8 - j
      walkTo(0, i % 2 ? -0.72 : 0.72)
      walkTo(1, -3.3)
      const side = Math.sign(stairLocal(s.x, s.z)[0])
      assert.ok(side * move(-side, 0, 0.56, true)[0] >= 0.34)
      walkTo(0, side * 0.72)
      const level = dir === 1 ? i + 1 : i
      walkTo(1, level % 2 ? -5.54 : -1.1)
      assert.equal(s.stairStep, level * 8)
      assert.ok(Math.abs(p.surface(s.x, s.z) - stairBay.sill - s.stairStep * stairRise) < 0.001)
      if (level > 0) assert.equal(stairDoor.action(s), undefined)
      const friend = p.beside({ ...s, y: p.surface(s.x, s.z) })
      assert.ok(inStairs(friend.x, friend.z))
      assert.ok(Math.abs(friend.stairStep - s.stairStep) <= 6)
      if (level === 9) {
        walkTo(0, -0.71)
        assert.ok(move(0, 1, 1)[1] < -4.8)
        walkTo(1, -5.54)
      }
    }
  }
  assert.ok(move(0, 1, 1.6)[1] > 2)
  assert.equal(s.stairStep, 0)
})

test('only the right door on landing two opens, and its threshold is safe from either side', () => {
  const { p, s, move } = stairVisit()
  const [x, z] = stairPoint(0, -flatDepth)
  Object.assign(s, { x, z, yaw: -stairBay.angle - Math.PI / 2 })
  for (const n of [8, 40, 56, 72]) {
    s.stairStep = n
    assert.equal(apartmentDoor.action(s), undefined)
    assert.ok(p.start(...stairPoint(halfWidth + 1.3, -flatDepth), 0, false, false, n).error)
  }
  s.stairStep = flatStep
  assert.ok(move(0, -1, 0.85)[0] < halfWidth - 0.29)
  const heading = s.yaw
  assert.ok(apartmentDoor.use(s))
  assert.equal(s.yaw, heading)
  apartmentDoor.advance(s, 1, true)
  assert.ok(move(0, -1, 0.31)[0] > halfWidth)
  s.yaw += Math.PI
  assert.equal(apartmentDoor.action(s), undefined)
  assert.ok(move(0, 1, 0.8)[0] > halfWidth + 1.4)
  assert.ok(apartmentDoor.use(s))
  apartmentDoor.advance(s, 1, false)
  assert.ok(move(0, -1, 1.05)[0] > halfWidth + 0.29)
  assert.ok(apartmentDoor.use(s))
  assert.ok(s.apartmentOut)
  apartmentDoor.advance(s, 1, false)
  assert.ok(move(0, -1, 0.54)[0] < halfWidth - 0.35)
})

test('leaving the apartment door open from inside keeps the stairs clear in both directions', () => {
  const { s, move } = stairVisit()
  function place(u, w, step) {
    const [x, z] = stairPoint(u, w)
    Object.assign(s, { x, z, stairStep: step })
  }
  place(halfWidth + 1.46, -flatDepth, flatStep)
  s.yaw = -stairBay.angle + Math.PI / 2
  assert.ok(apartmentDoor.use(s))
  apartmentDoor.advance(s, 1, false)
  assert.ok(s.apartmentOut)
  assert.ok(move(0, -1, 1.25)[0] < 1)
  s.yaw = -stairBay.angle
  for (const u of [0.38, 0.76, 0.93]) {
    place(u, -2.87, 19)
    assert.ok(move(0, -1, 1.34)[1] < -5.6)
    assert.equal(s.stairStep, flatStep)
    assert.ok(move(0, 1, 1.34)[1] > -3.6)
    assert.ok(s.stairStep < flatStep)
  }
  // Returning to the stairs mid-close must not sweep the player into a rail.
  place(0, -flatDepth, flatStep)
  s.yaw -= Math.PI / 2
  assert.ok(apartmentDoor.use(s))
  apartmentDoor.advance(s, 0.08, false)
  place(0.8, -4.1, flatStep - 1)
  apartmentDoor.advance(s, 0.1, false)
  assert.ok(s.apartmentOpen)
})

test('the two courtyard panes line up with the stair bay and recessed end panel on landing 2', () => {
  const ring = town.buildings.find(([id]) => id === wingId)[1]
  const upper = upperOutline(ring, town.architecture[wingId].entrances)
  const base = stairBay.sill
  const sides = elevations(upper.ring, upper.entrances).filter(side => yardOpening(side, base))
  assert.equal(sides.length, 2)
  const group = new THREE.Group()
  apartment(group, () => new THREE.Texture())
  group.updateMatrixWorld()
  for (const side of sides) {
    const win = side.doors.length ? yardWindows.kitchen : yardWindows.computer
    const { left, right, sill, head } = yardOpening(side, base)
    const u = (left + right) / 2
    const [x, z] = stairPoint(halfWidth + win.x, -flatDepth - win.outside)
    assert.ok(left > 0 && right < side.length)
    assert.ok(Math.hypot(x - side.x - u * Math.cos(side.angle), z - side.z - u * Math.sin(side.angle)) < 0.002)
    const eye = flatStep * stairRise + 1.62
    assert.ok(sill < eye && eye < head)
    // Only glass may stand between the player and the courtyard at eye height.
    const ray = new THREE.Raycaster(new THREE.Vector3(win.x, 1.62, -win.outside - 1.25),
      new THREE.Vector3(0, 0, 1), 0, 1.3)
    const hits = ray.intersectObject(group)
    assert.ok(hits.length && hits.every(hit => hit.object.material.transparent))
    assert.ok(flatBlocked(win.x, win.outside + 0.2))
    ray.ray.origin.y = 0.4
    assert.ok(ray.intersectObject(group).some(hit => !hit.object.material.transparent))
  }
})

test('the cactus bedroom looks through all three panes and the end wall above the bed', () => {
  const ring = town.buildings.find(([id]) => id === wingId)[1]
  const upper = upperOutline(ring, town.architecture[wingId].entrances)
  const base = stairBay.sill - 0.23
  const sides = elevations(upper.ring, upper.entrances).filter(s => gableOpening(s, base))
  assert.equal(sides.length, 1)
  const [side] = sides
  const flatWindow = gableOpening(side, base)
  const { left, right, sill, head } = flatWindow
  const { d, width, outside } = cactusWindow
  for (const [u, sign] of [[left, -1], [right, 1]]) {
    const [x, z] = stairLocal(side.x + u * Math.cos(side.angle), side.z + u * Math.sin(side.angle))
    assert.ok(Math.abs(x - halfWidth - outside) < 0.015)
    assert.ok(Math.abs(-z - flatDepth - d - sign * width / 2) < 0.001)
  }
  const group = new THREE.Group()
  apartment(group, () => new THREE.Texture())
  group.updateMatrixWorld()
  for (const depth of [d - 0.68, 2.261, d + 0.68]) {
    const eye = stairBay.sill + flatStep * stairRise + 1.62 - base
    assert.ok(sill < eye && eye < head)
    const ray = new THREE.Raycaster(new THREE.Vector3(4.75, 1.62, -depth), new THREE.Vector3(1, 0, 0), 0, 2)
    const hits = ray.intersectObject(group)
    assert.ok(hits.length && hits.every(hit => hit.object.material.transparent))
    ray.ray.origin.y = 0.78
    assert.ok(ray.intersectObject(group).some(hit => !hit.object.material.transparent))
    assert.ok(flatBlocked(rooms.cactus[2], depth))
  }
})

test('the stairwell plaster hides the edges of the flat floor, ceiling and partitions', () => {
  const root = new THREE.Group()
  const update = stairwell(root, () => new THREE.Texture())
  const level = stairBay.sill + flatStep * stairRise
  update(new THREE.Vector3(stairBay.x, level, stairBay.z), { season: 1, timeOfDay: 'daytime' })
  root.updateMatrixWorld()
  const direction = new THREE.Vector3(Math.cos(stairBay.angle), 0, Math.sin(stairBay.angle))
  for (const [d, height] of [
    [-4.03, -0.06], [-4.1, 2.72],
    [rooms.hall[1], 1.68], [rooms.toilet[1], 1.27], [rooms.bath[1], 1.39],
    [rooms.kitchen[1] + 0.04, 1.21], // Just past the landing window frame.
  ]) {
    const [x, z] = stairPoint(halfWidth - 0.2, -flatDepth - d)
    const ray = new THREE.Raycaster(new THREE.Vector3(x, level + height, z), direction, 0, 0.4)
    const [paint, behind] = ray.intersectObject(root)
    assert.ok(paint?.object.material.map && Math.abs(paint.distance - 0.2) < 0.0001, [d, height].join(','))
    assert.ok(behind && behind.distance - paint.distance > 0.003, [d, height].join(','))
  }
})

test('flat joinery, fabrics and furniture have distinct front surfaces', () => {
  const group = new THREE.Group()
  apartment(group, () => new THREE.Texture())
  group.updateMatrixWorld()
  // Sight lines through the spots where overlapping fronts used to alternate.
  for (const [name, from, direction] of [
    ['bath trim', [1.12, 0.524, 2.65], [0, 0, -1]],
    ['chair rail', [2.476, 0.746, 3.83], [0, 0, 1]],
    ['coats', [5.46, 1.076, -0.376], [1, 0, 0]],
    ['kitchen door casing', [2.085, 2.104, 2.88], [0, 0, 1]],
    ['lounge armrest', [0.6, 0.378, -2.512], [-1, 0, 0]],
    ['balcony drape', [3.3685, 1.5, -6.13], [0, 0, -1]],
    ['bathroom tiles', [0.7, 2.3, 2.2], [-1, 0, 0]],
    ['brown tiles by the bath', [0.9, 1, 2.2], [0, 0, -1]],
    ['toilet cupboard', [0.9, 1.2, 1.2], [-1, 0, 0]],
    ['passage cupboards', [2.6, 1.4, 1.4], [1, 0, 0]],
    ['cupboard over the passage', [2.4, 2.4, 1.7], [0, 0, 1]],
  ]) {
    const ray = new THREE.Raycaster(new THREE.Vector3(...from), new THREE.Vector3(...direction))
    const [front, behind] = ray.intersectObject(group)
    assert.ok(front && front.distance < 0.8, name)
    assert.ok(!behind || behind.distance - front.distance > 0.001, name)
  }
})

// Stand in the flat at metres from the entrance, looking away from it at
// heading 0 and across the hall at a quarter turn.
function flatVisit() {
  const s = { x: 0, z: 0, yaw: 0, pitch: 0, mode: 'walk', season: 1 }
  const p = walker(town, s, true, H, H)
  const stand = (u, d, heading = 0) => {
    const [x, z] = stairPoint(halfWidth + u, -flatDepth - d)
    Object.assign(s, { x, z, yaw: -stairBay.angle - heading, pitch: 0, stairStep: flatStep })
    assert.ok(!p.start(x, z, 0, false, false, flatStep).error, [u, d].join())
  }
  const at = () => {
    const [u, w] = stairLocal(s.x, s.z)
    return [u - halfWidth, -w - flatDepth]
  }
  const floor = stairBay.sill + flatStep * stairRise
  return { s, p, stand, at, floor }
}

test('the couches seat a walker and all three beds let one lie down, within the room only', () => {
  const { s, p, stand, at, floor } = flatVisit()
  for (const [name, u, d, heading, lying] of [
    ['armchair', 0.7, 2.8, -Math.PI / 2],
    ['sofa', 1.4, 6.1, -Math.PI / 2],
    ['sofa', 0.8, 5.3, -Math.PI / 2],
    ['returnSeat', 1.4, 6.9, -1.3],
    // Made up for the night, it is a bed for whoever looks at the pillow, and a sofa otherwise.
    ['sofaBed', 4.6, -1.8, -Math.PI / 2],
    ['sofaBed', 4.6, -2.7, -Math.PI / 2, true],
    ['sofaBed', 4.6, -1.9, -2.37, true],
    ['studyChair', 5.1, -1.9, Math.PI / 2],
    ['wc', 1.42, -1.1, -Math.PI / 2],
    // Four places around one table, picked by looking at them.
    ['kitchenStool', 2.55, -3.6, Math.PI],
    ['bench', 2.6, -3.58, 2.7],
    ['trestle', 1.86, -4.5, Math.PI / 2],
    ['windowBench', 1.86, -4.5, 2.2],
    ['catBed', 4.8, 5, Math.PI / 2, true],
    ['cactusBed', 5.2, 2.6, 0, true],
  ]) {
    stand(u, d, heading)
    const room = flatRoom(s.x, s.z)
    assert.ok(p.toggleSeat(), name)
    assert.equal(!!s.seat.lying, !!lying, name)
    assert.equal(s.stairStep, flatStep)
    const [x, y] = at(), [a, b, c, e] = furniture[name]
    assert.ok(x > a && x < c && y > b && y < e, name)
    const eye = p.surface(s.x, s.z) + eyeHeight(s) - floor
    assert.ok(lying ? eye > 0.7 && eye < 1 : eye > 1.2 && eye < 1.4, name + eye)
    // Nothing can be opened or used from under the blanket.
    assert.equal(windowAction(s), undefined)
    // A bite can be had anywhere.
    const bag = pocket(() => {}, () => null), meal = foodPlay({ s, player: p, bag, inside: () => false, hold: id => { s.food = id; meal.held() } })
    bag.buyFood('buratino')
    s.food = 'buratino'
    meal.held()
    const full = s.foodLeft
    assert.ok(meal.press(), name)
    meal.release()
    for (let i = 0; i < 160; i++) {
      p.step(.02, 0, 0, false)
      meal.step(.02)
    }
    assert.ok(s.seat && s.food === 'buratino' && s.foodLeft === full - 1, name)
    s.food = null
    assert.ok(p.toggleSeat())
    assert.equal(s.seat, null)
    assert.equal(s.stairStep, flatStep)
    assert.equal(flatRoom(s.x, s.z), room, name)
    assert.ok(!p.start(s.x, s.z, 0, false, false, flatStep).error, name)
  }
  // The study sofa is right behind the passage wall.
  stand(2.8, -1.8, Math.PI / 2)
  assert.equal(p.seatAction(), undefined)
  stand(4.8, 5, -Math.PI / 2)
  assert.equal(p.seatAction(), undefined)
  // The same spot one floor up is another flat.
  stand(4.8, 5, Math.PI / 2)
  assert.ok(p.seatAction().lying)
  s.stairStep = flatStep + 16
  assert.equal(p.seatAction(), undefined)
})

test('holding forward leads past the cooker into the kitchen and back out of it', () => {
  const { p, stand, at } = flatVisit()
  const go = (u, d, degrees, there) => {
    stand(u, d, (degrees * Math.PI) / 180)
    for (let i = 0; i < 420; i++) {
      p.step(.012, 0, -1, false)
      if (there(...at())) return true
    }
    p.stop()
    return false
  }
  // From the doorway towards the window, aiming a little to the right.
  const into = [], out = []
  for (let turn = 190; turn <= 250; turn += 5) if (go(2.62, -3.2, turn, (u, d) => d < -4.3)) into.push(turn)
  for (let turn = 5; turn <= 65; turn += 5) if (go(1.8, -4.5, turn, (u, d) => d > -3.2)) out.push(turn)
  assert.ok(into.length >= 6, `in: ${into}`)
  assert.ok(out.length >= 6, `out: ${out}`)
})

test('only one walker fits on a bed and a friend arrives on the floor beside it', () => {
  const { s, p, stand, floor } = flatVisit()
  for (const [u, d, heading] of [[4.8, 5, Math.PI / 2], [5.2, 2.6, 0], [1.4, 6.1, -Math.PI / 2]]) {
    stand(u, d, heading)
    const room = flatRoom(s.x, s.z)
    p.toggleSeat()
    const friend = { x: s.x, z: s.z, y: floor, yaw: s.yaw, seatYaw: s.seat.yaw, ...(s.seat.lying && { lying: true }) }
    const spot = p.beside(friend)
    assert.equal(flatRoom(spot.x, spot.z), room)
    assert.equal(spot.stairStep, flatStep)
    const { lying } = s.seat
    p.toggleSeat()
    assert.ok(!p.start(spot.x, spot.z, 0, false, false, flatStep).error)
    stand(u, d, heading)
    if (lying) assert.equal(p.seatAction(friend), undefined)
    else assert.ok(Math.hypot(p.seatAction(friend).x - friend.x, p.seatAction(friend).z - friend.z) > 0.5)
  }
})

test('every window in the flat opens and closes from inside, moving the walker out of its way', () => {
  const { s, p, stand, at } = flatVisit()
  const run = () => { for (let i = 0; i < 80; i++) advanceWindows(s, 0.02, false) }
  let moved = 0
  for (const [name, u, d, heading] of [
    ['kitchen', 1.42, -4.9, Math.PI],
    ['kitchen', 1.7, -4.6, Math.PI],
    ['computer', 5.3, -3.2, Math.PI + 0.4],
    ['cactus', 5.4, 2.5, Math.PI / 2],
    ['living', 1.5, 7.4, -0.3],
    ['balcony', 4.7, 7.6, 0],
    ['balcony', 4.4, 7.3, 0.3],
  ]) {
    delete s.windows
    stand(u, d, heading)
    assert.equal(windowAction(s), 'openWindow', name)
    assert.ok(p.openWindow())
    run()
    assert.deepEqual(s.windows, { [name]: { open: true, swing: 1 } })
    assert.ok(Math.abs(sashAngle(s, name) - casements[name].angle) < 1e-9)
    assert.equal(flatRoom(s.x, s.z), name)
    if (Math.hypot(at()[0] - u, at()[1] - d) > 0.01) moved++
    assert.ok(!p.start(s.x, s.z, 0, false, false, flatStep).error, name)
    // The sash is solid where it now stands.
    const { hinge, along, into, width, angle } = casements[name]
    const tip = i => hinge[i] + (along[i] * Math.cos(angle) + into[i] * Math.sin(angle)) * width
    assert.ok(sashBlocked(tip(0), tip(1), s), name)
    assert.ok(airing(s) > 0.5)
    assert.equal(windowAction(s), 'closeWindow', name)
    assert.ok(p.openWindow())
    run()
    assert.equal(sashAngle(s, name), 0)
    assert.ok(!sashBlocked(tip(0), tip(1), s))
    assert.equal(airing(s), 0)
  }
  assert.ok(moved > 0)
  // Look away, stand too far back or be on another floor and it stays shut.
  for (const [u, d, heading] of [[1.7, -4.6, 0], [2.3, -3.6, Math.PI]]) {
    stand(u, d, heading)
    assert.equal(windowAction(s), undefined)
  }
  stand(1.7, -4.6, Math.PI)
  s.stairStep = flatStep + 16
  assert.equal(windowAction(s), undefined)
})

test('a swinging sash waits for a walker in its way and jumps to the end with reduced motion', () => {
  const { s, p, stand } = flatVisit()
  stand(4.4, 7.3, 0.3)
  p.openWindow()
  advanceWindows(s, 0.4, false)
  const { swing } = s.windows.balcony
  assert.ok(swing > 0.3 && swing < 0.5)
  const [x, z] = stairPoint(halfWidth + 4.75, -flatDepth - 7.78)
  Object.assign(s, { x, z })
  for (let i = 0; i < 80; i++) advanceWindows(s, 0.02, false)
  const held = s.windows.balcony.swing
  assert.ok(held < 1)
  assert.ok(!sashBlocked(4.75, 7.78, s))
  stand(4.2, 7.1, 0)
  advanceWindows(s, 0.02, true)
  assert.equal(s.windows.balcony.swing, 1)
})

test('opening windows clear the frames, curtains, plants and furniture around them', () => {
  for (const season of [0, 3]) {
    const group = new THREE.Group()
    const update = apartment(group, () => new THREE.Texture())
    const s = { season, windows: {} }
    const pose = swing => {
      for (const name in casements) s.windows[name] = { open: true, swing }
      update(s)
      group.updateMatrixWorld()
    }
    pose(0) // The first update also furnishes the corner for this season.
    // Whatever a window moves, apart from the net curtains, belongs to a sash.
    const meshes = []
    group.traverse(o => { if (o.isMesh) meshes.push(o) })
    const before = new Map(meshes.map(o => [o, o.matrixWorld.clone()]))
    pose(1)
    const cloth = o => o.matrixWorld.determinant() < 0.9
    const others = meshes.filter(o => before.get(o).equals(o.matrixWorld) || cloth(o))
    assert.equal(others.filter(cloth).length, 2)
    assert.ok(meshes.length - others.length >= 5 * 3)
    // The flat batches faces from many rooms in one mesh. Split the batches
    // so a short segment at one window can skip distant furniture.
    const alignInstances = []
    const batchSize = 64 * 3 // vertices in 64 triangles
    const obstacles = others.flatMap(mesh => {
      const { geometry, material } = mesh
      material.side = THREE.DoubleSide
      if (mesh.isInstancedMesh) {
        const pieces = Array.from({ length: mesh.count }, () => new THREE.Mesh(geometry, material))
        alignInstances.push(() => pieces.forEach((piece, i) => {
          mesh.getMatrixAt(i, piece.matrixWorld)
          piece.matrixWorld.premultiply(mesh.matrixWorld)
        }))
        return pieces
      }
      if (!geometry.index || geometry.index.count <= batchSize) return mesh
      const { position } = geometry.toNonIndexed().attributes
      const pieces = []
      for (let i = 0; i < position.count; i += batchSize) {
        const part = new THREE.BufferGeometry()
        part.setAttribute('position', new THREE.BufferAttribute(position.array.subarray(i * 3, (i + batchSize) * 3), 3))
        const piece = new THREE.Mesh(part, material)
        piece.matrixWorld = mesh.matrixWorld
        pieces.push(piece)
      }
      return pieces
    })
    const boxes = obstacles.map(({ geometry }) => {
      if (!geometry.boundingBox) geometry.computeBoundingBox()
      return new THREE.Box3()
    })
    const ray = new THREE.Raycaster()
    const from = new THREE.Vector3(), to = new THREE.Vector3()
    const clear = (a, b, label) => {
      ray.set(a, to.copy(b).sub(a).normalize())
      ray.far = a.distanceTo(b)
      const path = new THREE.Box3().setFromPoints([a, b]).expandByScalar(1e-6)
      const near = obstacles.filter((_, i) => boxes[i].intersectsBox(path))
      assert.deepEqual(ray.intersectObjects(near, false).map(h => h.point.toArray().map(v => +v.toFixed(3))), [], label)
    }
    for (let i = 1; i <= 14; i++) {
      const swing = 0.3 + i / 20
      pose(swing)
      for (const align of alignInstances) align()
      obstacles.forEach((mesh, j) => boxes[j].copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld))
      for (const name in casements) {
        const { hinge, along, into, width, low, high } = casements[name]
        const angle = sashAngle(s, name), c = Math.cos(angle), n = Math.sin(angle)
        const point = (v, u, y, off) => v.set(hinge[0] + (along[0] * c + into[0] * n) * u + (into[0] * c - along[0] * n) * off, y,
          -hinge[1] - (along[1] * c + into[1] * n) * u - (into[1] * c - along[1] * n) * off)
        const label = [season, name, swing.toFixed(2)].join(' ')
        for (let j = 0; j <= 6; j++) {
          const y = low + 0.01 + ((high - low - 0.02) * j) / 6
          for (const off of [-0.044, 0.002]) clear(point(from, 0.06, y, off).clone(), point(to, width - 0.004, y, off).clone(), label)
        }
        // The lever stands proud of the frame.
        const y = (low + high) / 2
        clear(point(from, width - 0.026, y, 0.002).clone(), point(to, width - 0.026, y, 0.046).clone(), label + ' lever')
      }
    }
  }
})

test('an open window lets rain and birds into the flat but keeps snowy footsteps outside', () => {
  const mix = natureMap(town)
  const [x, z] = stairPoint(halfWidth + 1.6, -flatDepth - 7.2)
  const hear = (air, more) => mix({ x, z, yaw: 0, season: 1, overcast: false, weather: 'clear', timeOfDay: 'daytime', air, ...more })
  const shut = hear(0), open = hear(0.6)
  assert.ok(shut.sheltered && !open.sheltered)
  assert.equal(shut.birds, 0)
  assert.ok(open.birds > 0.02)
  const wet = { weather: 'rain', overcast: true }
  assert.ok(hear(0.6, wet).rain > hear(0, wet).rain * 1.4)
  for (const air of [0, 0.6]) assert.equal(hear(air, { season: 3 }).snow, 0)
  const s = { x, z, stairStep: flatStep, windows: { living: { open: true, swing: 1 } } }
  const near = airing(s)
  const [X, Z] = stairPoint(halfWidth + 1.6, -flatDepth + 4.3)
  assert.ok(near > airing({ ...s, x: X, z: Z }) && airing({ ...s, x: X, z: Z }) > 0)
  assert.equal(airing({ ...s, stairStep: flatStep + 16 }), 0)
})

test('the computer room TV is reachable past the open door and only from the front', () => {
  const look = (u, d, heading = 0) => {
    const [x, z] = stairPoint(halfWidth + u, -flatDepth - d)
    return { x, z, stairStep: flatStep, mode: 'walk', yaw: -stairBay.angle - heading }
  }
  const here = look(5.2, -2)
  assert.ok(nearTV(here))
  assert.ok(flatBlocked(screen.x, screen.d))
  assert.ok(!flatBlocked(5.2, -2))
  assert.ok(!nearTV({ ...here, mode: 'map' }))
  assert.ok(!nearTV({ ...here, stairStep: flatStep + 16 }))
  assert.ok(!nearTV(look(5.2, -2, Math.PI)))
  assert.ok(!nearTV(look(screen.x, 0.1, Math.PI)))
  assert.ok(!nearTV(look(4.54, -1.05, 0.97)))
  assert.ok(nearTV(look(4.54, -1.92, 0.97)))
  assert.ok(!nearTV(look(4.11, -3.34, 0.61)))
})

test('the living room TV answers from the sofa, the armchair and the desk, when looked at', () => {
  const look = (u, d, heading, more) => {
    const [x, z] = stairPoint(halfWidth + u, -flatDepth - d)
    return { x, z, stairStep: flatStep, mode: 'walk', pitch: 0, yaw: -stairBay.angle - heading, ...more }
  }
  // The heading from a place in the room to the middle of the glass.
  const at = (u, d) => Math.atan2(wallScreen.x - u, wallScreen.d - d)
  for (const [u, d] of [[1.6, 6.6], [0.45, 4.4], [1.9, 5.1]]) assert.equal(nearTV(look(u, d, at(u, d))), 'lounge')
  assert.equal(nearTV(look(-0.25, 6.25, at(-0.25, 6.25), { seat: {} })), 'lounge')
  assert.equal(nearTV(look(5.2, -2, 0)), 'study')
  for (const s of [
    look(1.6, 6.6, at(1.6, 6.6) + Math.PI), look(1.6, 6.6, at(1.6, 6.6) - 0.6), look(1.6, 6.6, at(1.6, 6.6), { pitch: 0.7 }),
    look(1.3, 1.8, at(1.3, 1.8)), look(4.2, 6.4, -Math.PI / 2), look(1.6, 6.6, at(1.6, 6.6), { stairStep: flatStep + 16 }),
    look(1.6, 6.6, at(1.6, 6.6), { mode: 'map' }),
  ]) assert.ok(!nearTV(s))
})

test('the in-world TV follows the actual walking lens from either side of the cabinet', () => {
  // Check the rendered glass as well as the projection. A bookcase or a
  // cabinet upright in front of it would otherwise show through the player.
  const flat = new THREE.Group()
  apartment(flat, () => new THREE.Texture())
  flat.updateMatrixWorld()
  for (const sign of [-1, 0, 1]) {
    const start = new THREE.Vector3(screen.x, screen.y, -screen.d + 0.45)
    const target = new THREE.Vector3(screen.x + sign * screen.width * 0.48, screen.y, -screen.d)
    const ray = new THREE.Raycaster(start, target.clone().sub(start).normalize())
    const [hit] = ray.intersectObject(flat)
    assert.ok(hit && hit.point.distanceTo(target) < 0.001)
  }
  // Nothing hangs or stands before the wide glass, seen from the sofa.
  for (const u of [-0.48, 0, 0.48]) for (const v of [-0.48, 0.48]) {
    const start = new THREE.Vector3(0.3, 1.31, -6.25)
    const target = new THREE.Vector3(wallScreen.x, wallScreen.y + v * wallScreen.height, -wallScreen.d + u * wallScreen.width)
    const [hit] = new THREE.Raycaster(start, target.clone().sub(start).normalize()).intersectObject(flat)
    assert.ok(hit && hit.point.distanceTo(target) < 0.006)
  }
  for (const [w, h, fov, offset] of [[1440, 900, 73, -0.85], [375, 820, 64, 0.3], [640, 320, 28, 0]]) {
    const camera = new THREE.PerspectiveCamera(fov, w / h, 0.12, 1000)
    const point = (u, v, d) => {
      const [x, z] = stairPoint(halfWidth + screen.x + u, -flatDepth - screen.d + d)
      return new THREE.Vector3(x, stairBay.sill + flatStep * stairRise + screen.y + v, z)
    }
    camera.position.copy(point(offset, 0.64, 1.45))
    camera.lookAt(point(0.12, 0.05, 0))
    camera.updateMatrixWorld()
    const projection = tvProjection(camera, w, h)
    for (const u of [0, 0.5, 1]) for (const v of [0, 0.5, 1]) {
      const pixel = new THREE.Vector3(640 * u, 480 * v, 0).applyMatrix4(projection)
      const corner = point((u - 0.5) * screen.width, (0.5 - v) * screen.height, 0).project(camera)
      assert.ok(Math.abs(pixel.x - (corner.x + 1) * w / 2) < 0.01)
      assert.ok(Math.abs(pixel.y - (1 - corner.y) * h / 2) < 0.01)
    }
    assert.ok(facing(projection, w, h))
    camera.rotateY(Math.PI)
    camera.updateMatrixWorld()
    assert.equal(tvProjection(camera, w, h), undefined)
  }
  // The set in the living room is turned to the sofa. Its left edge, for
  // somebody sitting there, is the one by the window.
  const [w, h] = [1280, 720], camera = new THREE.PerspectiveCamera(60, w / h, 0.12, 1000)
  const point = (x, y, d) => {
    const [X, z] = stairPoint(halfWidth + x, -flatDepth - d)
    return new THREE.Vector3(X, stairBay.sill + flatStep * stairRise + y, z)
  }
  camera.position.copy(point(0.2, 1.31, 6.1))
  camera.lookAt(point(wallScreen.x, 1.4, 6.5))
  camera.updateMatrixWorld()
  const projection = tvProjection(camera, w, h, sets.lounge)
  for (const u of [0, 1]) for (const v of [0, 1]) {
    const pixel = new THREE.Vector3(960 * u, 540 * v, 0).applyMatrix4(projection)
    const corner = point(wallScreen.x, wallScreen.y + (0.5 - v) * wallScreen.height, wallScreen.d + (0.5 - u) * wallScreen.width).project(camera)
    assert.ok(Math.abs(pixel.x - (corner.x + 1) * w / 2) < 0.01 && Math.abs(pixel.y - (1 - corner.y) * h / 2) < 0.01)
  }
  assert.ok(facing(projection, w, h, sets.lounge))
})

test('the programme starts when the middle of the glass comes into view', () => {
  const shift = x => new THREE.Matrix4().makeTranslation(x, 0, 0)
  assert.ok(!facing(undefined, 1000, 800))
  assert.ok(facing(shift(300), 1000, 800) && facing(shift(-310), 1000, 800))
  assert.ok(!facing(shift(-330), 1000, 800) && !facing(shift(690), 1000, 800))
})

test('a friend crossing the view hides the embedded player until the line of sight clears', () => {
  const [x, z] = stairPoint(halfWidth + screen.x, -flatDepth - screen.d)
  const centre = new THREE.Vector3(x, stairBay.sill + flatStep * stairRise + screen.y, z)
  const camera = new THREE.PerspectiveCamera()
  camera.position.copy(centre).add(new THREE.Vector3(-2, 0.8, 0))
  const visitor = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.5, 0.3))
  visitor.position.lerpVectors(camera.position, centre, 0.5)
  visitor.updateMatrixWorld()
  assert.ok(blockedByVisitor(camera, [visitor]))
  visitor.visible = false
  assert.ok(!blockedByVisitor(camera, [visitor]))
  visitor.visible = true
  visitor.position.z += 0.6
  visitor.updateMatrixWorld()
  assert.ok(!blockedByVisitor(camera, [visitor]))
  visitor.position.lerpVectors(camera.position, centre, 1.4)
  visitor.updateMatrixWorld()
  assert.ok(!blockedByVisitor(camera, [visitor]))
  // Somebody by the edge of the wide set hides its picture as well.
  const { glass, spots } = sets.lounge
  camera.position.set(0, -0.2, 2.6).applyMatrix4(glass)
  visitor.position.lerpVectors(camera.position, spots[1], 0.5)
  visitor.rotation.setFromRotationMatrix(glass)
  visitor.updateMatrixWorld()
  assert.ok(blockedByVisitor(camera, [visitor], sets.lounge))
  visitor.position.set(1.2, -0.4, 1.2).applyMatrix4(glass)
  visitor.updateMatrixWorld()
  assert.ok(!blockedByVisitor(camera, [visitor], sets.lounge))
})

test('a local tape fits the TV glass at its original aspect with normal depth testing', () => {
  for (const [videoWidth, videoHeight] of [[1050, 720], [640, 480], [480, 720]]) {
    const mesh = picture({ videoWidth, videoHeight })
    mesh.geometry.computeBoundingBox()
    const size = mesh.geometry.boundingBox.getSize(new THREE.Vector3())
    assert.ok(Math.abs(size.x / size.y - videoWidth / videoHeight) < 1e-6)
    assert.ok(size.x <= screen.width + 1e-6 && size.y <= screen.height + 1e-6)
    assert.ok(mesh.material.map.isVideoTexture && mesh.material.depthTest)
    const [x, z] = stairPoint(halfWidth + screen.x, -flatDepth - screen.d)
    assert.ok(Math.abs(Math.hypot(mesh.position.x - x, mesh.position.z - z) - 0.002) < 1e-6)
    assert.ok(Math.abs(mesh.position.y - (stairBay.sill + flatStep * stairRise + screen.y)) < 1e-6)
  }
})

test('TV clock corrects drift and late joins without seeking across a normal loop seam', () => {
  assert.equal(loopOffset(17000, 0, 0), undefined)
  assert.equal(loopOffset(17000, NaN, 0), undefined)
  assert.equal(loopOffset(17000, 42.5, 16.8), undefined)
  assert.equal(loopOffset(85100, 42.5, 42.4), undefined)
  assert.equal(loopOffset(95500, 42.5, 0), 10.5)
  assert.equal(loopOffset(4000, 42.5, 5.8), 4)
})

test('bathroom layout leaves a clear approach to the sink with a full tub on the right', () => {
  const [left, , right] = rooms.bath
  const [l, a, r, b] = furniture.bath
  const [x, d, end, far] = furniture.basin
  assert.ok(r - l >= 1.7 && b - a >= 0.65 && l > left && r < right)
  assert.ok(far < a && end < 0.7)
  const centre = (d + far) / 2
  for (let u = right + 0.4; u > end + 0.23; u -= 0.025) assert.ok(!flatBlocked(u, centre))
  assert.ok(flatBlocked((x + end) / 2, centre))
  assert.ok(flatBlocked((l + r) / 2, (a + b) / 2))
})

test('the kitchen door folds back along the passage, under a cupboard at the height of the doors', () => {
  const level = stairBay.sill + flatStep * stairRise
  const ceiling = d => stairCeiling(...stairPoint(halfWidth + 2.62, -flatDepth - d), flatStep) - level
  assert.ok(Math.abs(ceiling(-1.4) - 2.68) < 1e-6)
  for (const d of [-2.2, -2.6, -3]) assert.ok(Math.abs(ceiling(d) - 2.1) < 1e-6)
  assert.ok(Math.abs(ceiling(-4) - 2.68) < 1e-6)
  // The leaf stands against the cupboards and leaves the kitchen wall free.
  for (let d = 0; d > -3.65; d -= 0.025) assert.ok(!flatBlocked(2.62, d), String(d))
  assert.ok(flatBlocked(3, -2.6) && !flatBlocked(2.66, -3.6))
})

test('the living room wraps behind the stairwell without changing floors or the indoor viewpoint', () => {
  const { s, p, move } = stairVisit()
  const level = stairBay.sill + flatStep * stairRise
  const [x, z] = stairPoint(halfWidth + 1.25, -flatDepth - 2.083)
  Object.assign(s, { x, z, stairStep: flatStep, bob: 0 })
  const eye = eyeHeight(s)
  assert.ok(eye > 1.6 && eye < 1.65)
  assert.ok(move(-1, 0, 0.5)[0] > halfWidth + 0.38)
  assert.ok(move(-1, 0, 0.5)[0] < halfWidth)
  assert.equal(flatRoom(s.x, s.z), 'living')
  assert.equal(s.stairStep, flatStep)
  assert.equal(eyeHeight(s), eye)
  assert.equal(p.surface(s.x, s.z), level)
  assert.equal(stairCeiling(s.x, s.z, flatStep), level + 2.68)
  assert.ok(move(0, 1, 1)[1] < -flatDepth - rooms.living[1])
})

test('every cloth, rug and picture in the flat has its own space on the pattern sheet', () => {
  for (const [sheet, height] of [[cells, 1536], [textileCells, 2048], [tileCells, 1152]]) {
    const patterns = Object.entries(sheet)
    for (const [i, [key, [x, y, w, h]]] of patterns.entries()) {
      assert.ok(x >= 0 && y >= 0 && x + w <= 2048 && y + h <= height, key)
      for (const [other, [a, b, c, e]] of patterns.slice(i + 1))
        assert.ok(x + w <= a || a + c <= x || y + h <= b || b + e <= y, key + ' over ' + other)
    }
  }
})

test('printed cloth keeps its scale around bends and repeats without a seam', () => {
  const group = new THREE.Group(), cloth = new THREE.MeshBasicMaterial()
  const { sheet, finish } = batch(group)
  // Two metres of cloth hang over an edge, with uneven spacing between rows.
  const rows = [[0, 1], [0.1, 1], [0.8, 1], [1, 1], [1, 0.7], [1, 0]].map(([d, y]) => [[0, y, d], [0.4, y, d]])
  sheet(cloth, rows, { size: 0.8 })
  finish()
  const uv = group.children[0].geometry.getAttribute('uv')
  const down = [0, 0.1, 0.8, 1, 1.3, 2]
  for (const [i, length] of down.entries()) {
    const turns = (length / 0.8) % 2
    assert.ok(Math.abs(1 - uv.getY(i * 2) - (turns > 1 ? 2 - turns : turns)) < 1e-6)
    assert.ok(Math.abs(uv.getX(i * 2 + 1) - 0.5) < 1e-6)
  }
})

test('flat furniture leaves a path past the coat rack, lounge and bedroom chairs', () => {
  for (const key of ['coatRack', 'stool', 'writing', 'sofa', 'coffee', 'console', 'chest', 'bedroomTV', 'bagChair',
    'corner', 'heater', 'catTree', 'worktable', 'studyChair', 'bench', 'table']) {
    const [l, a, r, b] = furniture[key]
    assert.ok(flatBlocked((l + r) / 2, (a + b) / 2), key)
  }
  function aisle(x, d, toX, toD) {
    const steps = Math.ceil(Math.hypot(toX - x, toD - d) / 0.025)
    for (let i = 0; i <= steps; i++) {
      const u = x + (toX - x) * i / steps, v = d + (toD - d) * i / steps
      assert.ok(!flatBlocked(u, v), `passage at ${u}, ${v}`)
    }
  }
  aisle(0, 0, 5.69, 0)
  aisle(1.34, 0, 1.34, 4.65)
  aisle(1.34, 4.65, 1.84, 4.65)
  aisle(1.84, 4.65, 1.84, 7.08)
  aisle(1.84, 5.35, 4.37, 5.35)
  aisle(4.37, 5.35, 4.37, 7.4)
  aisle(4.27, 0, 4.27, 2.76)
  aisle(4.57, 0, 4.57, -2.31)
})

test('walk the furnished second-floor flat, visit Nyusha and return to the stairs in both seasons', () => {
  for (const season of [1, 3]) {
    const { p, s } = stairVisit()
    const [x, z] = stairPoint(0, -flatDepth)
    Object.assign(s, { x, z, season, stairStep: flatStep, yaw: -stairBay.angle - Math.PI / 2 })
    assert.equal(apartmentDoor.action(s), 'open')
    apartmentDoor.use(s)
    apartmentDoor.advance(s, 1, false)
    s.yaw = -stairBay.angle
    const height = stairBay.sill + flatStep * stairRise
    function walkTo(u, d, room) {
      for (let i = 0; i < 320; i++) {
        const [a, b] = stairLocal(s.x, s.z)
        const du = u + halfWidth - a, dw = -flatDepth - d - b
        if (Math.abs(du) < 0.035 && Math.abs(dw) < 0.035) {
          p.stop()
          assert.equal(flatRoom(s.x, s.z), room)
          assert.equal(s.stairStep, flatStep)
          assert.ok(Math.abs(p.surface(s.x, s.z) - height) < 0.001)
          return
        }
        const horizontal = Math.abs(du) >= 0.035
        p.step(0.012, horizontal ? Math.sign(du) : 0, horizontal ? 0 : Math.sign(dw), false)
      }
      assert.fail(JSON.stringify({ goal: [u, d, room], at: stairLocal(s.x, s.z) }))
    }
    walkTo(1.34, 0, 'hall')
    walkTo(1.34, rooms.living[1] + 0.1, 'living')
    assert.ok(Math.abs(stairCeiling(s.x, s.z, s.stairStep) - height - 2.1) < 0.001)
    walkTo(1.34, 4.65, 'living')
    walkTo(1.84, 7.06, 'living')
    walkTo(1.84, 5.35, 'living')
    walkTo(4.37, 5.35, 'nyusha')
    const pets = neighbourhoodCats(new THREE.Scene(), H)
    s.yaw -= Math.PI / 2
    assert.equal(pets.action(s, p.surface)?.name, 'Nyusha')
    assert.ok(pets.pet(s, p.surface))
    s.yaw = -stairBay.angle
    walkTo(4.37, 7.41, 'balcony')
    assert.ok(p.start(...stairPoint(halfWidth + 4.37, -flatDepth - 8.05), 0, false, false, flatStep).error)
    walkTo(4.37, 5.35, 'nyusha')
    walkTo(1.84, 4.65, 'living')
    walkTo(1.34, 0, 'hall')
    walkTo(4.27, 2.76, 'cactus')
    walkTo(4.27, 0, 'hall')
    walkTo(4.54, -2.31, 'computer')
    const friend = p.beside({ ...s, y: height })
    assert.equal(friend.stairStep, flatStep)
    walkTo(5.2, -3.25, 'computer')
    walkTo(5.2, -2.31, 'computer')
    walkTo(4.54, 0, 'hall')
    walkTo(2.665, -1.105, 'passage')
    walkTo(1.23, -1.105, 'toilet')
    walkTo(2.665, -2.71, 'passage')
    walkTo(0.98, -2.71, 'bath')
    // Past the stool and the cooker, along the table to the window and back.
    walkTo(2.6, -3.57, 'kitchen')
    walkTo(2.17, -3.57, 'kitchen')
    walkTo(2.17, -3.98, 'kitchen')
    walkTo(2.02, -4.06, 'kitchen')
    walkTo(1.87, -4.3, 'kitchen')
    walkTo(1.6, -4.85, 'kitchen')
    walkTo(1.6, -4.3, 'kitchen')
    walkTo(1, -4.3, 'kitchen')
    walkTo(1.08, -3.75, 'kitchen')
    walkTo(1.08, -4.06, 'kitchen')
    walkTo(2.02, -4.06, 'kitchen')
    walkTo(2.17, -3.98, 'kitchen')
    walkTo(2.17, -3.57, 'kitchen')
    walkTo(2.6, -3.57, 'kitchen')
    walkTo(2.665, -2.71, 'passage')
    walkTo(2.665, 0, 'hall')
    walkTo(-1.26, 0, undefined)
  }
})

function stationPoint(u, w) {
  const c = Math.cos(depot.angle), s = Math.sin(depot.angle)
  return { x: depot.x + c * u - s * w, z: depot.z + s * u + c * w }
}

function officeWalker() {
  const s = { ...stationPoint(ticketEntry.x, 7), mode: 'walk', yaw: -depot.angle, pitch: 0, season: 1 }
  const p = walker(town, s, true, (x, z) => stationFloor(x, z, walkingLevel(x, z, H(x, z))), H)
  p.reset()
  const walk = (seconds) => {
    p.step(seconds, 0, -1, false)
    p.stop()
    return planCoordinates(depot, s.x, s.z)[1]
  }
  return { p, s, walk }
}

test('walk up the four steps, open the platform door, close it inside and leave again', () => {
  const { p, s, walk } = officeWalker()
  assert.equal(ticketAction(s), 'open')
  assert.ok(walk(1.25) > ticketEntry.w)
  assert.ok(!inTicketOffice(s.x, s.z))
  assert.ok(useTicketDoor(s))
  assert.ok(swingTicketDoor(s, 0.1, false))
  assert.ok(s.ticketSwing > 0 && s.ticketSwing < 1)
  assert.ok(walk(0.05) > ticketEntry.w)
  swingTicketDoor(s, 0.5, false)
  assert.equal(s.ticketSwing, 1)
  assert.ok(walk(0.7) < 2.2)
  assert.ok(inTicketOffice(s.x, s.z))
  assert.equal(p.surface(s.x, s.z), hallLevel)
  s.yaw += Math.PI
  assert.equal(ticketAction(s), 'close')
  assert.ok(useTicketDoor(s))
  swingTicketDoor(s, 0.016, true)
  assert.equal(s.ticketSwing, 0)
  assert.ok(walk(1.1) < ticketEntry.w)
  assert.ok(useTicketDoor(s))
  assert.ok(s.ticketOut)
  swingTicketDoor(s, 0.016, true)
  assert.ok(walk(1.2) > 7)
  assert.ok(!inTicketOffice(s.x, s.z))
  assert.equal(ticketAction(s), undefined)
})

test('the office leaf cannot close on a visitor and the booths, service doors and walls stay solid', () => {
  const { s, p } = officeWalker()
  useTicketDoor(s)
  swingTicketDoor(s, 1, false)
  assert.ok(useTicketDoor(s))
  swingTicketDoor(s, 0.1, false)
  Object.assign(s, stationPoint(ticketEntry.x, 4.05))
  swingTicketDoor(s, 0.5, false)
  assert.equal(s.ticketSwing, 1)
  assert.equal(ticketAction(s), undefined)
  assert.ok(!useTicketDoor(s))
  p.jump()
  for (let i = 0; i < 14; i++) {
    p.step(0.03, 0, 0, false)
    assert.ok(s.jump <= ticketEntry.height - 1.87)
  }
  for (const [u, w] of [[-2.58, 4], [-1.39, 4], [0, -4], [-5.4, 0], [5.4, 0], [1.51, -1.45], [4.05, -2]]) {
    const { x, z } = stationPoint(u, w)
    assert.ok(p.start(x, z, 0).error)
  }
  for (const u of [1.51, 4.05]) {
    const { x, z } = stationPoint(u, -0.72)
    assert.deepEqual(p.start(x, z, 0), { x, z })
  }
})

test('each waiting chair supports sitting, an indoor companion spawn and standing back in the aisle', () => {
  assert.equal(waitingChairs.length, 15)
  const { s, p } = officeWalker()
  for (const chair of waitingChairs) {
    s.yaw = Math.PI - chair.a
    s.x = chair.x + Math.sin(chair.a)
    s.z = chair.z - Math.cos(chair.a)
    assert.ok(p.toggleSeat())
    assert.ok(Math.hypot(chair.x - s.x, chair.z - s.z) < 0.13, 'Wrong chair at ' + waitingChairs.indexOf(chair) + ', sat at ' + planCoordinates(depot, s.x, s.z))
    assert.ok(Math.abs(p.surface(s.x, s.z) - hallLevel - 0.462) < 1e-5)
    const guest = p.beside({ x: s.x, z: s.z, yaw: s.yaw, seatYaw: s.seat.yaw })
    assert.ok(inTicketOffice(guest.x, guest.z))
    assert.ok(p.toggleSeat())
    assert.ok(!s.seat && inTicketOffice(s.x, s.z))
    assert.deepEqual(p.start(s.x, s.z, 0), { x: s.x, z: s.z })
  }
  Object.assign(s, stationPoint(2.55, 4.47), { yaw: -depot.angle })
  assert.equal(p.seatAction(), undefined)
})

function trainWalker(u, w) {
  const [x, z] = railPoint(u, w)
  const s = { x, z, yaw: 0, pitch: 0, mode: 'walk', season: 1 }
  const p = walker(town, s, true, (x, z) => stationFloor(x, z, H(x, z)), H)
  p.reset()
  function go(u, w) {
    const [tx, tz] = railPoint(u, w)
    s.yaw = Math.atan2(s.x - tx, s.z - tz)
    for (let i = 0; i < 550 && Math.hypot(tx - s.x, tz - s.z) > 0.18; i++)
      p.step(0.04, 0, -1, true)
    p.stop()
    assert.ok(Math.hypot(tx - s.x, tz - s.z) < 0.19, 'stuck at ' + railLocal(s.x, s.z) + ' going to ' + [u, w])
    assert.equal(s.jump, 0)
  }
  return { s, p, go }
}

test('the photographed Finland Station line and Ladoga branch keep distinct stops in order', () => {
  assert.equal(finlandLine.length, 36)
  assert.equal(ladogaLine.length, 15)
  assert.deepEqual(finlandLine.filter(([name]) => name.endsWith(' км')).map(([name]) => parseInt(name)),
    [152, 79, 69, 67, 54, 47, 39])
  assert.equal(finlandLine[0][0], 'Кузнечное')
  assert.deepEqual(finlandLine.slice(-3).map(([name]) => name), ['Пискаревка', 'Кушелевка', 'Финляндский вокзал'])
  assert.equal(ladogaLine[0][0], 'Ржевка')
  assert.equal(ladogaLine.at(-1)[0], 'Ладожское Озеро')
  for (const lang of [0, 1]) {
    const labels = [...finlandLine, ...ladogaLine].map(stop => stop[lang])
    assert.ok(labels.every(Boolean))
    assert.equal(new Set(labels).size, labels.length)
  }
})

test('all twelve carriage maps face the aisle and the hall map faces the waiting room', () => {
  for (const car of coaches) for (const dir of [-1, 1]) {
    const poster = carPoster(car, dir)
    const [px, pz] = railPoint(poster.x, express.w + poster.w)
    const { s } = trainWalker(poster.x - dir * 1.6, express.w)
    s.yaw = Math.atan2(s.x - px, s.z - pz)
    assert.ok(nearDiagram(s))
    assert.ok(!nearDiagram({ ...s, yaw: s.yaw + Math.PI }))
    assert.ok(!nearDiagram({ ...s, seat: {} }))
    // Aim at the same point from behind the wall in the vestibule.
    const [x, z] = railPoint(poster.x + dir, express.w)
    assert.ok(!nearDiagram({ ...s, x, z, yaw: Math.atan2(x - px, z - pz) }))
  }
  const { s } = officeWalker()
  Object.assign(s, stationPoint(hallPoster.x + 1.9, hallPoster.w), { yaw: Math.PI / 2 - depot.angle })
  assert.ok(nearDiagram(s))
  assert.ok(!nearDiagram({ ...s, mode: 'aerial' }))
  assert.ok(!nearDiagram({ ...s, pitch: 1 }))
  assert.ok(!nearDiagram({ ...s, ...stationPoint(0, hallPoster.w) }))
})

test('board and leave each open door on both heights of the station platform', () => {
  const doors = coaches.flatMap(c => c.doors)
  assert.equal(doors.filter(d => d.open).length, 11)
  for (const { u, low, open } of doors) {
    assert.equal(trainBlocked(...railPoint(u, 2.27)), !open)
    assert.ok(trainBlocked(...railPoint(u, 5.29)))
    if (!open) continue
    let last = low ? lower : deck
    for (let w = 0; w < express.w; w += 0.04) {
      const next = stationSurface(u, w)
      assert.ok(next >= last && next - last <= coachStep + 1e-6)
      last = next
    }
    assert.equal(last, deck)
    const { s, go } = trainWalker(u, 0)
    go(u, express.w)
    assert.ok(aboard(s.x, s.z))
    go(u, 0)
    assert.ok(!aboard(s.x, s.z))
  }
})

test('the full six-car aisle is continuous in both directions with solid sides and cabs', () => {
  assert.equal(coaches.length, 6)
  const start = coaches[0].doors[0].u, end = coaches.at(-1).doors[1].u
  const { go, p, s } = trainWalker(start, express.w)
  go(end, express.w)
  go(start, express.w)
  // A small steering error should not strand a visitor at the next bulkhead.
  s.yaw = -Math.PI / 2 - bearing + 0.13
  p.step(18, 0, -1, true)
  assert.equal(aboard(s.x, s.z)?.number, 6)
  for (const car of coaches) {
    const u = (car.a + car.b) / 2
    for (const offset of [-1.6, -0.7, 0.7, 1.6]) assert.ok(trainBlocked(...railPoint(u, express.w + offset)))
  }
  for (const u of [express.start + 1, express.end - 1]) assert.ok(trainBlocked(...railPoint(u, express.w)))
})

test('train seats face along the car, allow a friend and return to the aisle', () => {
  for (const car of coaches) for (const side of [-1, 1]) {
    const row = car.rows[side > 0 ? 3 : car.rows.length - 3]
    const { p, s } = trainWalker(row.u, express.w)
    s.yaw = side > 0 ? Math.PI - bearing : -bearing
    const seat = p.seatAction()
    const friend = { ...seat, seatYaw: seat.yaw }
    const meet = p.beside(friend)
    assert.ok(Math.abs(railLocal(meet.x, meet.z)[1] - express.w) < 0.01)
    assert.ok(p.toggleSeat(friend))
    assert.ok(Math.abs(Math.hypot(s.x - seat.x, s.z - seat.z) - 0.5) < 0.01)
    assert.equal(aboard(s.x, s.z), car)
    assert.equal(Math.sign(-Math.sin(s.seat.yaw)), row.dir)
    assert.ok(Math.abs(s.yaw - s.seat.yaw) > 0.4)
    assert.ok(p.toggleSeat())
    assert.ok(!s.seat && !trainBlocked(s.x, s.z))
    assert.equal(s.yaw, seat.yaw)
    assert.ok(Math.abs(railLocal(s.x, s.z)[1] - express.w) < 0.01)
  }
})

test('the island, boarding shelter and platform approaches are open and the other trains are solid', () => {
  const player = walker(town, {}, true)
  for (const [u, w] of [
    [9.6, -55],
    [10, -32],
    [9.66, -13.5],
    [16.7, -10.3],
    [16.7, -2.51],
    [31.4, -1.05],
    [-1.81, 3.76],
    [-1.81, 6.57],
    [0.3, 0.04],
    [60, 0.06],
    [149, 3.8],
  ]) {
    const [x, z] = railPoint(u, w)
    assert.deepEqual(player.start(x, z, 0), { x, z })
  }
  for (const [u, w] of [
    [8.5, 3.77],
    [149, blueW(149)],
    [-25.8, -9.65],
    [29.5, 10],
    [-3.8, -3.29],
    [36.32, -2.04],
    [12.2, -76],
  ]) {
    const p = railPoint(u, w)
    assert.ok(player.start(...p, 0).error)
    assert.ok(player.start(...p).offset)
  }
  assert.ok(H(...railPoint(26, -101)) - H(...railPoint(26, -1)) > 5.5)
})

import { westStairs } from '../src/westRoad.js'

test('Priozerskoye courtyards preserve local gradients at the six wall viewpoints', () => {
  // Relative heights constrain the fit to the photographs. They are not
  // absolute surveying benchmarks.
  for (const [id, x, z, lo, hi] of [
    [38615526, -173.55, -233.55, 0.12, 0.61],
    [60770957, -90.88, -184.36, -0.66, -0.18],
    [34071611, -111.17, -217.87, -0.41, 0.21],
    [60770951, -115.32, -224.18, -0.45, 0.2],
    [24877938, -208.53, -344, 0.78, 1.41],
    [58881418, -355.03, -406.95, -0.18, 0.48],
  ]) {
    const [, ring] = town.buildings.find((b) => b[0] === id)
    const entranceLevels = town.architecture[id].entrances.map(([i]) => H(...ring[i])).sort((a, b) => a - b)
    const delta = entranceLevels[Math.floor(entranceLevels.length / 2)] - H(x, z)
    assert.ok(delta > lo && delta < hi, [id, delta])
  }
  const road = town.roads.find(([line]) => line[0][0] === -56.02 && line.at(-1)[0] === -299.2)
  assert.equal(road[1], 6.05)
  assert.ok(H(...road[0].at(-1)) - H(...road[0][0]) > 9.1)
  // The walk joins at the second vertex, coming in on the cross street.
  const join = town.route.findIndex(([x, z]) => x === -65.37 && z === -148.45)
  assert.ok(join > 0)
  assert.deepEqual(road[0].slice(1), town.route.slice(join, join + road[0].length - 1))
})
test('the hillside stairs follow their treads without a drop, including the station bend', () => {
  const caps = []
  function frame(x, y, z, angle) {
    function local(u, v, w) {
      return {
        x: x + u * Math.cos(angle) - w * Math.sin(angle),
        y: y + v,
        z: z + u * Math.sin(angle) + w * Math.cos(angle),
      }
    }
    function box(u, v, w, width, height) {
      if (height < 0.1) caps.push(local(u, v + height / 2, w))
    }
    return { local, box }
  }
  const steps = westStairs(H, frame, () => {})
  const flights = []
  for (const [line, w, , , , info] of town.roads) {
    if (!info || !steps.add(line, w, info)) continue
    const [x, z] = line[0],
      [a, b] = line.at(-1)
    let prev = H(x, z)
    for (let j = 1; j <= 160; j++) {
      const u = x + ((a - x) * j) / 160,
        v = z + ((b - z) * j) / 160
      const height = steps.height(u, v, H(u, v))
      assert.ok(Math.abs(height - prev) < 0.291, [x, z, j, height - prev])
      prev = height
    }
    if (x === 972 && z === 1031.6) {
      const flight = caps.slice(-20)
      for (const [i, tread] of flight.entries()) {
        if (i) {
          const riser = flight[i - 1].y - tread.y
          assert.ok(riser > 0.12 && riser < 0.15, riser)
        }
        for (const across of [-0.69, 0, 0.69]) {
          for (const d of [-0.11, 0.11]) {
            const u = tread.x + (across - d) / Math.SQRT2
            const v = tread.z + (across + d) / Math.SQRT2
            assert.ok(H(u, v) < tread.y, [i, across, d])
            assert.equal(steps.height(u, v, H(u, v)), tread.y)
          }
        }
      }
    }
    flights.push(info[0])
  }
  assert.deepEqual(
    flights.sort((a, b) => a - b),
    [0, 0, 3, 4, 8, 8, 11, 20],
  )
  assert.equal(caps.length, 60)
  for (const { x, y, z } of caps)
    assert.ok(Math.abs(steps.height(x, z, H(x, z)) - y) < 0.016, [x, z, y, H(x, z)])
})

test('the shop extension and cabinet bank are solid while the door and stairs remain clear', () => {
  const player = walker(town, {}, true)
  for (const [x, z] of [
    [-182.96, -196.8],
    [-170.61, -216.31],
    [-99.96, -215.57],
    [-112.54, -234.02],
  ]) {
    assert.ok(player.start(x, z, 0).error, [x, z])
  }
  for (const [x, z] of [
    [-163.1, -218.31],
    [-141.3, -217.82],
    [-147.8, -216.55],
    [-154.31, -215.45],
    [-111.3, -233.28],
  ]) {
    assert.deepEqual(player.start(x, z, 0), { x, z })
  }
})

test('the upper highway climbs without following the wooded banks across the road', () => {
  const path = journey(town.route)
  const rise = H(...path.at(2160)) - H(...path.at(1960))
  assert.ok(rise > 20 && rise < 23, rise)
  for (let i = 1940; i < 2163; i += 0.25) {
    const [x, z] = path.at(i),
      [a, b] = path.at(i - 2),
      [c, d] = path.at(i + 2)
    const length = Math.hypot(c - a, d - b)
    const level = H(x, z)
    for (const w of [-3.75, 3.75]) {
      const edge = H(x + (w * (d - b)) / length, z - (w * (c - a)) / length)
      assert.ok(Math.abs(edge - level) < 0.048, [i, edge, level])
    }
    assert.ok(Math.abs(H(a, b) + H(c, d) - 2 * level) < 0.095, i)
  }
})

test('street cross-sections follow the carriageway without copying the heights of the verges', () => {
  const { length, edgeCount, abrupt, steep } = audit(town, shaped())
  // Paved streets only. The forest road test measures the unpaved lanes under the hill, and the
  // quarry roads are crushed stone.
  assert.ok(length > 24300, length)
  assert.ok(edgeCount / length < 0.002, edgeCount)
  assert.ok(abrupt / length < 0.003, abrupt)
  assert.ok(steep / length < 0.034, steep)
})
test('shore blending does not fill the adjoining western excavation to lake height', () => {
  for (const [x, z, y] of [
    [-1964, -744, -45.7],
    [-2144, -744, -9.6],
  ])
    assert.ok(Math.abs(H(x, z) - y) < 2, [x, z, H(x, z)])
})
test('the low bank at number 4 and the two views of 6 stay close to their photographed plinths', () => {
  const bank = H(160.33, 111.31) - H(202.4, 104.2)
  assert.ok(bank > 0.4 && bank < 1.95, bank)
  const six = H(185, 27.9)
  for (const height of [H(176.35, 81.23), H(135.93, 53.71)])
    assert.ok(Math.abs(height - six) < 0.43, height - six)
})
test('the garden trees, cellar hatch and angled porch supports block walking, leaving room at the doors', () => {
  const player = walker(town, {}, true)
  const porch = (u, w) => [52.9 + 0.613 * u - 0.79 * w, -184.1 + 0.79 * u + 0.613 * w]
  for (const [x, z] of [
    [-322.18, -402.46],
    porch(4.71 + 0.96, 0.81),
    porch(14 - 0.96, 0.81),
  ])
    assert.ok(player.start(x, z, 0).error, [x, z])
  for (const [x, z] of [
    porch(4.71, 0.8),
    porch(14, 0.8),
    porch(23.4, 0.8),
    [160.33, 111.31],
    [176.35, 81.23],
    [135.93, 53.71],
    [-293.22, -368.21],
    [-348.57, -400.31],
    [-334.67, -415.64],
    [42.38, -188.8],
    [1245.91, -260.5],
  ])
    assert.deepEqual(player.start(x, z, 0), { x, z })
})

test('the drive at 6 meets the lawn path and the narrower strip past 4 at shared nodes', () => {
  const roads = town.roads
  const drive = roads.find(([p]) => p[0][0] === 203 && p[0][1] === 2.2)
  const link = roads.find(([p, w]) => w < 2 && p[0][0] === 150.2 && p[0][1] === 106.1)
  const lawn = roads.find(([p]) => p.at(-1)[0] === 133.1 && p.at(-1)[1] === 57.4)
  assert.deepEqual(drive[0].at(-1), link[0][0])
  assert.ok(drive[0].some(([x, z]) => x === lawn[0][0][0] && z === lawn[0][0][1]))
  const player = walker(town, {}, true)
  for (const [line] of [drive, link, lawn]) {
    const path = journey(line)
    for (let t = 0; t < path.length; t += 0.5) {
      const [x, z] = path.at(t)
      assert.deepEqual(player.start(x, z, 0), { x, z })
    }
  }
})

import { easternHeights } from '../src/eastHomes.js'
import {
  shopPoint,
  shopLocal,
  shopAngle,
  yardCars,
  binSpots,
  landingSteps,
  posts,
  curb,
  courtFloor,
  channel,
  channelTop,
  channelBack,
  terraceLevel,
  ledgeRuns,
} from '../src/shopPlan.js'

test('all eastern residential doorways and the matched cameras have open approaches', () => {
  const player = walker(town, {}, true)
  let n = 0
  for (const [id, ring] of town.buildings) {
    if (!easternHeights.has(id)) continue
    for (const { x, z, angle, doors } of elevations(ring, town.architecture[id].entrances)) {
      for (const { u } of doors) {
        n++
        for (let d = 0.6; d <= 3.1; d += 0.3) {
          const a = x + Math.cos(angle) * u - Math.sin(angle) * d,
            b = z + Math.sin(angle) * u + Math.cos(angle) * d
          assert.deepEqual(player.start(a, b, 0), { x: a, z: b }, [id, x, z, u, d].join(', '))
        }
      }
    }
  }
  assert.equal(n, 88) // Includes the four stairwells at Pionerskaya 3. The dormitory's door is in test_ladozhskaya.mjs.
  for (const [x, z] of [
    [959.78, 1078.37],
    [948.18, 1117.42],
    [927.02, 1127.32],
    [916.64, 1048.13],
    [687.66, 838],
    [784.12, 820.2],
    [1180.83, 102.72],
    [1188.92, 108.57],
    [887.96, -6.28],
    [860.56, -22.67],
    [977.52, 3.07],
    [969.43, -8.92],
    [1044.14, -93.72],
    [1050.75, -77.64],
    [989.26, -109.41],
    [1162.95, -48.49],
    [1235.75, 19.4],
    [1195.61, -139.44],
    [1340.79, -184.55],
    [1292.53, -174.08],
    [1195.53, -135.51],
    [1118.59, -129.03],
    [1298, -188.18],
    [1190.68, 109.12],
    [1191.3, 104.42],
    [1188.92, 108.57],
    [1199.916, 81.48],
    [1195.08, 73.02],
  ])
    assert.deepEqual(player.start(x, z, 0), { x, z })
})
test('Gagarina preserves the main climb and limits the false pit under number 3', () => {
  assert.ok(Math.abs(H(949, 20) - 26.425) < 0.12)
  assert.ok(Math.abs(H(965.8, 80.8) - H(1028.5, 30.6) - 7.46) < 0.25)
  assert.ok(Math.abs(H(1188.92, 108.57) - H(1171.8, 72.6) + 0.49) < 0.18)
  assert.ok(Math.abs(H(1044.14, -93.72) - H(1008.3, -89.3) + 0.4) < 0.15)
})
test('the red brick shop and forest bins leave a clear walk through both stairways', () => {
  const player = walker(town, {}, true)
  const blocked = (u, w) => Boolean(player.start(...shopPoint(u, w), 0).error)
  for (const u of posts) assert.ok(blocked(u, curb))
  for (const u of binSpots) assert.ok(blocked(u, 49.533))
  for (const [l, r, w] of ledgeRuns) assert.ok(blocked((l + r) * 0.5, w))
  for (const [u, w] of [
    [9.27, curb],
    [9.92, 0.87],
    [19.28, 18.3],
    [19.28, 20.3],
    [19.28, 22.8],
    [20.6, 47.56],
  ]) {
    const [a, b] = shopLocal(...shopPoint(u, w))
    assert.ok(Math.hypot(a - u, b - w) < 1e-6)
    assert.ok(!blocked(u, w), [u, w].join(', '))
  }
  for (const [end, top] of landingSteps) {
    const p = shopPoint(9.92, end - 0.14)
    assert.equal(courtFloor(...p, H(...p)), top)
  }
})

import { beachPlan, benchAngle, winterBeach } from '../src/beach.js'
import { shoreBlock } from '../src/beachStone.js'

test('Solnishko, Okunovka, a parked car and the station support real landings', () => {
  const floor = (x, z) => stationFloor(x, z, courtFloor(x, z, H(x, z)))
  const s = {}
  const player = walker(town, s, true, floor, H)
  function climb([x, z], yaw, delay, minRise) {
    Object.assign(s, { x, z, yaw })
    player.reset()
    assert.deepEqual(player.start(x, z, 0), { x, z })
    player.step(0.55, 0, -1, false)
    const base = player.surface(s.x, s.z)
    player.jump()
    player.step(delay, 0, -1, false)
    player.step(0.9, 0, 0, false)
    const landed = player.surface(s.x, s.z)
    assert.equal(s.jump, 0)
    assert.ok(landed > base + minRise, [x, z, base, landed].join(' '))
    return landed
  }
  const onCap = climb(shopPoint(28, 18.1), Math.PI - shopAngle, 0.55, 0.6)
  const [u, w] = shopLocal(s.x, s.z)
  assert.ok(w >= channel.front && w <= channelBack)
  assert.ok(Math.abs(onCap - channelTop(u)) < 0.001)
  const [x, z, a] = yardCars[0]
  climb([x - 2.65 * Math.sin(a), z + 2.65 * Math.cos(a)], -a, 0.65, 1.3)
  player.step(0.55, 0, -1, false)
  assert.ok(s.jump > 0.1, 'step off the roof and fall')
  player.step(0.85, 0, 0, false)
  assert.equal(s.jump, 0)
  for (const [point, angle, delay, height] of [
    [town.beach.bench[0], benchAngle(...town.beach.bench[0]), 0.35, 0.487],
    [town.beach.picnic_site[0], 0.19, 0.575, 0.839],
  ]) {
    const [x, z] = point
    const start = [x - 1.94 * Math.sin(angle), z + 1.94 * Math.cos(angle)]
    const top = climb(start, -angle, delay, height - 0.15)
    assert.ok(Math.abs(top - H(x, z) - height) < 0.001)
    assert.ok(player.start(x, z, 0).error, 'map starts stay off furniture')
  }
  assert.equal(climb(railPoint(6, 3.37), -bearing, 0.61, 1.12), datum + deck)
})

test('Solnishko cover runs between both flats under the stairs, embedded in the bank', () => {
  const player = walker(town, {}, true)
  const blocked = (u, w) => Boolean(player.start(...shopPoint(u, w), 0).error)
  const { start, end, front, width, height } = channel
  assert.ok(start <= 0.26 && end >= 34.72)
  assert.deepEqual([width, height], [2.19, 1.38])
  const floor = (u, w) => {
    const p = shopPoint(u, w)
    return courtFloor(...p, H(...p))
  }
  for (let u = 20.6; u < 33.4; u += 0.125) {
    assert.ok(blocked(u, front), 'no cuts through the retaining face')
    assert.ok(!blocked(u, 21.22) && !blocked(u, channelBack + 0.54), 'upper parking and cap')
    const exposed = channelTop(u) - H(...shopPoint(u, front))
    assert.ok(exposed > 0.16 && exposed < 0.85, 'partly buried at ' + u)
    assert.ok(Math.abs(floor(u, channelBack + 0.001) - floor(u, channelBack - 0.001)) < 0.12)
    assert.ok(terraceLevel(u, channelBack) > channelTop(u) - 0.13)
  }
  for (let u = 1; u <= 12; u++) assert.ok(channelTop(u) < H(...shopPoint(u, front)))
  assert.ok(blocked(32.98, front), 'no gap at the flats')
  for (let w = 18.25; w <= 23.5; w += 0.125) assert.ok(!blocked(19.28, w), 'wooden steps')
  for (let u = 14; u <= 33; u += 0.1) assert.ok(!blocked(u, 21.35), 'continuous upper walkway')
  // The discarded unit crossed the yard diagonally here. Its far
  // corner overlapped the building, which still blocks the player.
  for (let d = 0; d <= 11; d += 0.25)
    for (const w of [0.04, 1.1, 2.15]) {
      assert.ok(!blocked(23.72 + 0.83205 * d + 0.5547 * w, 28.48 - 0.5547 * d + 0.83205 * w))
    }
})

test('the enlarged foundation walls support a full player width above the gravel', () => {
  const heights = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
  cutExcavation(heights)
  const base = sampler(heights)
  const xs = courses.flatMap(([u, , a]) => [u, a])
  const zs = courses.flatMap(([, v, , b]) => [v, b])
  assert.ok(Math.max(...xs) - Math.min(...xs) > 37 && Math.max(...zs) - Math.min(...zs) > 27)
  for (const [u, v, a, b, width] of courses) {
    assert.ok(width >= 1 && a - u + b - v >= 1)
    for (const t of [0.1, 0.5, 0.9]) {
      const x = u + (a - u) * t, z = v + (b - v) * t
      const ground = excavation(x, z, base(...ruinsPoint(x, z)))
      assert.ok(wallTop - ground > 1.4 && wallTop - ground < 1.8, `exposed height at ${x},${z}`)
      for (const side of [-0.42, 0.42]) {
        const p = ruinsPoint(x + (a === u ? side : 0), z + (b === v ? side : 0))
        assert.ok(Math.abs(ruinsFloor(...p, base(...p)) - wallTop) < 0.04)
      }
    }
  }
  for (const [x, z] of [[0, -4.54], [0, 4.46], [5.37, -4.78], [-5.56, 4.85], [10.74, -13.6]])
    assert.ok(wallDistance(x, z) > 0.65, 'wide passage between square block ends')
  for (const [line] of forestTracks) {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1], [a, b] = line[i]
      for (let j = 0; j <= 20; j++) {
        const p = [x + (a - x) * j / 20, z + (b - z) * j / 20]
        assert.equal(ruinsFloor(...p, base(...p)), base(...p), 'bank leaves the approach track clear')
      }
    }
  }
})

test('forest trail, excavation, doorway, jumping and landing', () => {
  const heights = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
  cutExcavation(heights)
  const base = sampler(heights)
  const floor = (x, z) => ruinsFloor(x, z, base(x, z))
  const [x, z] = ruinsPoint(-1.12, -1.6)
  const s = { x, z, yaw: (61 * Math.PI) / 180 }
  const player = walker(town, s, true, floor)
  for (const [x, z] of trail) {
    assert.ok(trackMargin(x, z) < -0.65)
    assert.deepEqual(player.start(x, z, 0), { x, z })
  }
  for (const [x, z, r] of trunks) {
    assert.ok(trackMargin(x, z) > r + 0.29, 'the full path must clear each pine, including at bends')
  }
  for (const [a, b] of [
    [0, -1],
    [5.37, -1],
    [0, 6],
    [-2, 0],
  ]) {
    assert.ok(Math.abs(floor(...ruinsPoint(a, b)) - wallTop) < 0.04)
  }
  const local = () => ruinsLocal(s.x, s.z)
  player.step(0.61, 1, 0, false)
  assert.ok(local()[0] < -0.24 && local()[0] > -0.72, 'a wall must stop a grounded walker')
  assert.ok(floor(s.x, s.z) < 26.6)
  player.jump()
  let last = floor(s.x, s.z),
    onWall = false
  // Climb onto the wider cap, cross it and finish the longer drop.
  for (let frame = 0; frame < 144; frame++) {
    player.step(1 / 120, 1, 0, false)
    const ground = floor(s.x, s.z),
      feet = ground + s.jump
    assert.ok(Math.abs(feet - last) < 0.08, 'jump height should be continuous across walls')
    if (Math.abs(ground - wallTop) < 0.04 && !s.jump) onWall = true
    last = feet
  }
  assert.ok(onWall && local()[0] > 1.6 && s.jump === 0, 'clear and land')
  ;[s.x, s.z] = ruinsPoint(0, 1.3)
  player.reset()
  player.step(0.25, 1, 0, false)
  assert.ok(s.jump > 1.35 && floor(s.x, s.z) < 26.6, 'fall from the top rather than snapping')
  player.step(0.53, 0, 0, false)
  assert.equal(s.jump, 0)
  ;[s.x, s.z] = ruinsPoint(-1.4, -4.54)
  player.reset()
  player.step(0.71, 1, 0, false)
  assert.ok(local()[0] > 0.9 && s.jump === 0, 'opening allows level walking')
  ;[s.x, s.z] = ruinsPoint(0, -3.34)
  s.yaw = 61 * Math.PI / 180 + Math.PI / 2
  player.reset()
  player.jump()
  player.step(0.88, 1, 0, false)
  assert.ok(local()[1] < -5.62 && s.jump === 0 && floor(s.x, s.z) > wallTop - 0.04, 'jump across the opening')
})

test('the granite above Gagarina, tree collisions and the rear strip below Yubileynaya 4', () => {
  const floor = (x, z) => Math.max(H(x, z), shelf(...planCoordinates(hill, x, z)))
  const s = { x: hill.x, z: hill.z, yaw: -Math.PI / 2 }
  const player = walker(town, s, true, floor)
  const summit = floor(s.x, s.z)
  assert.ok(summit > 28.25 && summit < 28.74 && Math.abs(summit - H(1054, -37) - 5.57) < 0.22)
  for (const [path] of hillPaths) for (const [x, z] of path) assert.deepEqual(player.start(x, z, 0), { x, z })
  const [, shell] = town.buildings.find(([id]) => id === 75039773)
  const heights = shell.map(([x, z]) => H(x, z))
  assert.ok(Math.max(...heights) - Math.min(...heights) < 1, 'a continuous foundation, clear of the bank')
  const slot = floor(...hillPoint(2, 2.27))
  assert.ok(slot + 0.42 < floor(...hillPoint(2, 1.57)))
  player.jump()
  for (let j = 0; j < 114; j++) {
    player.step(1 / 120, 0, -1, false)
    if (j === 43) assert.ok(floor(s.x, s.z) + s.jump > summit + 1.02)
  }
  assert.equal(s.jump, 0)
  assert.ok(s.x > hill.x + 3)
})

test('every tile of ground keeps the shader details of the places on it', () => {
  const glsl = `
    float d=0.; // if(rockP.x>1. && rockP.x<2.){ only a comment }
    if(rockP.x>10. && rockP.x<30. && rockP.z> -20. && rockP.z<20.){ if(d>.5){ d=1.; } }
    if(season.z<.5 && town.x>-90.5 && town.x< -60. && town.y>0. && town.y<8.){ d=2.; }
    if(rockP.x>5. || d>1.){ d=3.; }
    if(rockP.x>70. && abs(d-5.)<2.){ d=4.; } else { d=5.; }
    if(rockP.x>40. && rockP.y<3.){ d=6.; }
    if(d<7.){ d=7.; }`
  const places = findPlaces(glsl)
  assert.deepEqual(places.map((p) => p.box), [[10, 30, -20, 20], [-90.5, -60, -8, 0], [40, Infinity, -Infinity, Infinity]])
  // The texture coordinates behind `town` start at the south-west corner of the ground.
  const [ground, shapes] = ['landscape', 'groundTiles'].map(name => readFileSync(new URL(`../src/${name}.js`, import.meta.url), 'utf8'))
  assert.ok(shapes.includes('uv[k * 2 + 1] = 1 - z / (dim - 1)') && ground.includes('vec2 town=m-vec2(2800.);'))
  const none = withPlaces(glsl, new Set())
  for (const kept of ['only a comment', 'd=3.', 'd=4.', 'd=5.', 'd=7.']) assert.ok(none.includes(kept), kept)
  for (const cut of ['d=1.', 'd=2.', 'd=6.']) assert.ok(!none.includes(cut), cut)
  assert.equal(withPlaces(glsl, new Set([0, 1, 2])), glsl)
  const tiles = []
  for (let x = -100; x < 100; x += 25) for (let z = -100; z < 100; z += 25) tiles.push([x, x + 25, z, z + 25])
  for (const most of [1, 2, 4]) {
    const { programs, uses } = sharePlaces(places, tiles, most)
    assert.ok(programs.length <= most)
    tiles.forEach(([west, east, north, south], i) => places.forEach(({ box }, k) => {
      if (box[0] < east && box[1] > west && box[2] < south && box[3] > north) assert.ok(programs[uses[i]].has(k))
    }))
  }
})

test('a place counts the functions it calls, and the longest program of the ground stays short', () => {
  const glsl = `
    float twice(float a){ return a+a; } // twice(twice(
    vec3 deep(vec2 p){ return vec3(twice(p.x),twice(p.y),0.); }
    void main(){ float d=0.;
      if(rockP.x>0. && rockP.x<9.){ d=1.; }
      if(rockP.x>20. && rockP.x<29.){ d=twice(1.); }
      if(rockP.x>40. && rockP.x<49.){ d=deep(rockP.xz).x; }
      if(rockP.x>60. && rockP.x<69.){ d=2.; /* the same */ } }`
  const places = findPlaces(glsl), [plain, once, deep] = placeWork(glsl, places), body = '{returna+a;}'.length
  assert.equal(once - plain, 'if(rockP.x>20.&&rockP.x<29.){d=twice(1.);}'.length - 'if(rockP.x>0.&&rockP.x<9.){d=1.;}'.length + body)
  assert.ok(deep > once + body, 'and those that are called by them')
  // One long place and three short ones: the long one gets a program for itself.
  const tiles = [0, 20, 40, 60].map(x => [x, x + 9, 0, 9]), { programs, uses } = sharePlaces(places, tiles, 2, [1, 2, 9, 1])
  assert.deepEqual([...programs[uses[2]]], [2])
  assert.deepEqual([...programs[uses[0]]].sort(), [0, 1, 3])
})

test('the ground has a noise of its own and shares the rest with everything else', () => {
  const own = /float noise[^]*?\n  }/, [there, here] = [noise, groundNoise].map(text => text.match(own)[0])
  assert.notEqual(there, here)
  assert.equal(groundNoise.replace(own, ''), noise.replace(own, ''))
  assert.equal((groundNoise.match(/float noise\(/g) ?? []).length, 1)
})

test('the thaw in the court lies within the limits the ground knows it by', () => {
  const limits = ground => ground.match(/courtWinter\(s, season, assets, undefined, '([^']*)'\)/)[1]
  const within = limits(readFileSync(new URL('../src/landscape.js', import.meta.url), 'utf8'))
  const shader = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>\n#include <project_vertex>', fragmentShader: '#include <common>\n#include <alphamap_fragment>' }
  courtWinter(shader, {}, {}, undefined, within)
  const [{ box }] = findPlaces(shader.fragmentShader)
  // The same turn as in the vertex shader.
  const [x0, z0, ...turn] = shader.vertexShader.match(/vec2 rel=[^]*?courtXY=[^;]*;/)[0].match(/-?\d*\.\d+/g).map(Number)
  assert.equal(turn.length, 4, 'the court is still turned in town metres')
  let inside = 0
  for (let x = 1100; x < 1270; x++) for (let z = 0; z < 170; z++) {
    const [a, b] = [0, 2].map(i => (x - x0) * turn[i] + (z - z0) * turn[i + 1])
    if (Math.abs(a - 7) < 32 && Math.abs(b - 21) < 30 && ++inside) assert.ok(x > box[0] && x < box[1] && z > box[2] && z < box[3], `${x}, ${z}`)
  }
  assert.ok(inside > 3500, `${inside}`)
})

test('the shader looks for the filled pond, the pine basin and the thicket wherever they are', () => {
  const [sand, green] = findPlaces(eastSurface).map((p) => p.box)
  // The masks sit on the corners of the ground, four metres apart, and fade out before the next corner.
  const holds = (box, x, z) => x - 4 > box[0] && x + 4 < box[1] && z - 4 > box[2] && z + 4 < box[3]
  let filled = 0, grown = 0
  for (let x = 1200; x <= 2000; x += 4) for (let z = -400; z <= 800; z += 4) {
    if (Math.max(basinDistance(town.infill, x, z), pineDistance(x, z)) > -4 && ++filled) assert.ok(holds(sand, x, z), `sand at ${x}, ${z}`)
    if (Math.max(stripDistance(x, z), sedgeDistance(x, z), thicketDistance(x, z)) > -5 && ++grown) assert.ok(holds(green, x, z), `plants at ${x}, ${z}`)
  }
  assert.ok(filled > 1000 && grown > 1000, `${filled} ${grown}`)
})

test('the rock above Gagarina runs down the bank in jointed sheets and can be walked from toe to crest', () => {
  const grid = new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2).slice()
  gradeBank(grid)
  const ground = sampler(grid)
  const { geo, level, sparse } = outcropSurface(hillRock, ground)
  const floor = (x, z) => level(x, z, ground(x, z))
  // The toe, its west edge and the slope in the 2019 and 2025 street views from the fork.
  for (const [x, z] of [[1076.4, -54.6], [1078.2, -51.5], [1081.2, -45], [1085.6, -38], [1089, -31]])
    assert.ok(floor(x, z) > ground(x, z) + 0.12 && floor(x, z) < ground(x, z) + 1.1, `${x}, ${z}`)
  for (const [x, z] of [[1073, -55], [1074.6, -49], [1078, -40], [1076, -59.2]]) assert.equal(floor(x, z), ground(x, z))
  // Clear of the worn path along its foot and of the blocks beside it.
  for (const [x, z] of bankPath) assert.equal(floor(x, z), ground(x, z))
  // Walking height and triangles agree, and the distant faces use the same corners.
  const { position, lay } = geo.attributes
  for (let i = 0; i < position.count; i += 97)
    if (lay.getX(i) > 0.1) assert.ok(Math.abs(floor(position.getX(i), position.getZ(i)) - position.getY(i)) < 0.02)
  assert.ok(geo.index.count < 190000 && sparse.count < geo.index.count / 9)
  assert.ok(Math.max(...sparse.array) < position.count)
  // Steps and cracks, not a smooth lump: some neighbouring corners differ by a ledge.
  let steps = 0
  for (let u = -3; u < 9; u += 0.1) for (let v = -4; v < 4; v += 0.5) if (Math.abs(shelf(u + 0.1, v) - shelf(u, v)) > 0.09) steps++
  assert.ok(steps > 60, String(steps))
  const s = { x: 1076.2, z: -57.6, yaw: 0 }
  const player = walker(town, s, true, floor)
  let top = 0
  for (const [x, z] of [[1078.4, -51.2], [1081.3, -45], [1085.6, -37.8], [1088.6, -31]]) {
    for (let i = 0; i < 260 && Math.hypot(s.x - x, s.z - z) > 0.7; i++) {
      s.yaw = Math.atan2(s.x - x, s.z - z)
      if (i % 60 === 59) player.jump()
      player.step(1 / 30, 0, -1, false)
    }
    assert.ok(Math.hypot(s.x - x, s.z - z) < 0.8, `reach ${x}, ${z} from ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`)
    top = Math.max(top, floor(s.x, s.z))
  }
  assert.ok(top > ground(1076.2, -57.6) + 5)
  // The general shapes: a back sinks below the turf at its rim, and blocks lie in sheets.
  const back = rockBack([[0, 0, 3, 1], [0, 12, 2, 0.5]])
  assert.ok(back(0, 3) > 0.7 && back(0, 11) > 0.3 && back(4.5, 5) < 0 && back(0, -2.4) < 0)
  const dome = (x) => 0.1 * x
  const smooth = jointed(dome), at = (x) => smooth(x, 1, 1)
  assert.ok(Math.abs(smooth(3, 1, 0) - 0.3) < 1e-9 && Math.abs(at(8) - 0.8) < 0.45)
})

test('Gagarina fork retains street levels and a continuous shortcut below the granite', () => {
  const grid = new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2).slice()
  gradeBank(grid)
  const floor = sampler(grid)
  const player = walker(town, {}, true, floor)
  const roads = roadIndex(town.roads)
  assert.ok(floor(1082, -45) > H(1082, -45) + 1)
  for (const [x, z] of [...bankTrees, ...laneLamps.slice(0, 3)]) {
    assert.ok(!roads.blocked(x, z, null, .35), 'road clearance at ' + [x, z])
  }
  // Relative bearings in the wide 218° view. The path meets the asphalt
  // near the centre and passes to the left of the wired post.
  const heading = ([x, z]) => 180 - Math.atan2(x - 1069.447, z + 76.775) * 180 / Math.PI
  assert.ok(Math.abs(heading(gablePath[0]) - 219) < 4)
  assert.ok(Math.abs(heading(laneLamps[0]) - 259) < 3)
  assert.ok(!roadIndex([[gablePath, 1.14]]).blocked(...laneLamps[0].slice(0, 2), null, .5))
  assert.ok(hillPaths.some(([path]) => path === bankPath))
  assert.ok(hillPaths.some(([path]) => path === gablePath))
  for (const path of [bankPath, gablePath, [[1069.447, -76.775], ...climb]]) {
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1], [u, v] = path[i]
      const steps = Math.ceil(Math.hypot(u - a, v - b) / .2)
      for (let j = 0; j <= steps; j++) {
        const x = a + (u - a) * j / steps, z = b + (v - b) * j / steps
        assert.equal(floor(x, z), H(x, z))
        assert.deepEqual(player.start(x, z, 0), { x, z })
      }
    }
  }
  const plants = { meadow: [], shrubs: [] }
  forkGarden({ plants, petals: { face() {} }, H: floor, roadLookup: roads })
  const clear = roadIndex([...town.roads, [bankPath, 1.14], [gablePath, 1.14], [forkRim, .64], [climb, 1.35]])
  assert.ok(plants.shrubs.length > 0)
  for (let i = 0; i < plants.shrubs.length; i += 8) {
    const [x, y, z, h] = plants.shrubs.slice(i, i + 4)
    assert.ok(Math.abs(y - floor(x, z)) < .04)
    assert.ok(!clear.blocked(x, z, null, h + .21))
  }
  assert.ok(plants.meadow.length > 0)
  for (let i = 0; i < plants.meadow.length; i += 4) {
    assert.ok(!clear.blocked(plants.meadow[i], plants.meadow[i + 2], null, .25))
  }
})

test('Gagarina 5 has a blank return and only its wide loggias reach the grass', () => {
  const id = 77045657
  const sides = elevations(town.buildings.find(b => b[0] === id)[1], town.architecture[id].entrances)
  const player = walker(town, {}, true)
  const point = ({ x, z, angle }, u) =>
    [x + u * Math.cos(angle) - .53 * Math.sin(angle), z + u * Math.sin(angle) + .53 * Math.cos(angle)]
  const [wall, front] = sides.filter(s => forkBalconies(id, s.x, s.z))
  assert.deepEqual(forkBalconies(id, wall.x, wall.z), [])
  const bays = forkBalconies(id, front.x, front.z)
  assert.equal(bays.length, 4)
  for (const [x, z] of [point(wall, wall.length * .78), point(front, 4.68), point(front, 28.65)])
    assert.deepEqual(player.start(x, z, 0), { x, z })
  for (const u of [13.77, 19.76]) assert.ok(player.start(...point(front, u), 0).error)
})

test('the Yubileynaya drive joins the surrounding lanes and all six entrances stay open', () => {
  const found = town.roads.filter(([line]) => onLane(line))
  assert.equal(found.length, 1)
  const [[lane, width]] = found
  assert.equal(width, 5.3)
  const neighbours = town.roads.filter(
    ([line]) => line !== lane && line.some(([x, z]) => lane.some(([u, v]) => x === u && z === v)),
  )
  assert.equal(neighbours.length, 8)
  const player = walker(town, {}, true)
  for (const [x, z] of [laneHatch, ...laneCars]) {
    assert.ok(player.start(x, z, 0).error, 'blocked at ' + [x, z])
  }
  for (let i = 0; i < 6; i++) {
    for (let d = 0.65; d < 9; d += 0.2) {
      const [x, z] = lanePoint(12 + 16 * i, d)
      if (d < 7.6) assert.ok(onPorchPath(x, z, 1))
      assert.deepEqual(player.start(x, z, 0), { x, z })
    }
  }
  for (let i = 12; i <= 92; i += 0.25) {
    const [x, z] = lanePoint(i, 1.12)
    assert.deepEqual(player.start(x, z, 0), { x, z })
  }
})

test('route bearings and inclines agree with the ground camera at every stop', () => {
  const trip = journey(town.route)
  for (const d of [...trip.distances, trip.length - 11]) {
    const {
      yaw,
      pitch,
      target: { from, to },
    } = trip.pose(d, H, true)
    const dx = to[0] - from[0],
      dy = to[1] - from[1],
      dz = to[2] - from[2]
    const length = Math.hypot(dx, dy, dz)
    assert.ok(length > 1)
    assert.ok(Math.abs(dx / length + Math.sin(yaw) * Math.cos(pitch)) < 1e-7)
    assert.ok(Math.abs(dz / length + Math.cos(yaw) * Math.cos(pitch)) < 1e-7)
    assert.ok(Math.abs(dy / length + Math.sin(pitch)) < 1e-7)
  }
})
test('the shoulder rises from the lane with clearance to the shop, bin pad and vehicle parking', () => {
  const player = walker(town, {}, true)
  for (const [x, z] of yardCars) assert.ok(player.start(x, z, 0).error)
  // Preserve the clearance on both sides of the small tree at the bend.
  for (let i = 0; i <= 50; i++) {
    const t = i / 50
    for (const [a, b] of [
      [26 - 1.12 * t, 15.8 - 3.7 * t],
      [27.58, 9 + 6.5 * t],
    ]) {
      const [x, z] = shopPoint(a, b)
      assert.deepEqual(player.start(x, z, 0), { x, z })
    }
  }
  const suv = yardCars.find((car) => car[4] === 'offroad')
  const rise = H(...suv) - H(1191.3, 104.42)
  assert.ok(rise > 0.29 && rise < 0.68, 'shoulder height ' + rise)
  for (let i = 0; i < 120; i++) {
    const w = 17.96 + i * 0.247
    const [x, z] = shopPoint(19.28 + 1.32 * Math.min(1, Math.max(0, (w - 21.3) / 2.7)), w)
    assert.deepEqual(player.start(x, z, 0), { x, z })
  }
})

import { garagePlan } from '../src/garages.js'
test('all garage doors face accessible ramps that end before the highway', () => {
  const player = walker(town, {}, true)
  const { lots, floor } = garagePlan(town, H)
  assert.equal(lots.filter((lot) => !lot.yard).length, 9)
  const path = town.route,
    width = 6.05
  const edge = (x, z) =>
    Math.min(
      ...path.slice(1).map(([a, b], i) => {
        const [u, v] = path[i],
          dx = a - u,
          dz = b - v
        const t = Math.min(1, Math.max(0, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz)))
        return Math.hypot(x - u - t * dx, z - v - t * dz) - width / 2
      }),
    )
  for (const { at, doors, id, reach } of lots.filter((lot) => !lot.yard))
    for (const { u, y, length } of doors) {
      assert.ok(reach > 1 && reach < 7, 'Unexpected apron at ' + id)
      assert.ok(Math.abs(edge(...at(u, reach))) < 0.43, 'Apron disconnected from the route at ' + id)
      assert.ok(player.start(...at(u, -0.3), 0).error)
      for (const off of [-0.98, 0, 0.98]) {
        const target = at(u + off, 0)
        assert.ok(Math.abs(floor(...target, H(...target)) - y) < 0.001)
        const end = at(u + off, length)
        assert.ok(edge(...end) > 0, 'Ramp intrudes on highway at ' + id)
        assert.ok(Math.abs(floor(...end, H(...end)) - H(...end)) < 0.001)
        let previous
        for (let w = 0.45; w <= length + 1; w += 0.1) {
          const [x, z] = at(u + off, w),
            level = floor(x, z, H(x, z))
          assert.deepEqual(player.start(x, z, 0), { x, z })
          if (previous != null) assert.ok(Math.abs(previous - level) < 0.055, 'Step at ' + id)
          previous = level
        }
      }
    }
})

import { northStand, onNorthRoad, forestShoulders } from '../src/northRoad.js'
import { lakeWood } from '../src/lakeWoods.js'
import { shoreNodes, vergeRise, vergePoint, vergeCoord } from '../src/okunovkaVerge.js'
import { marshAlders } from '../src/marshAlders.js'

test('the small crest at the two paths is visible from the Okunovka descent', () => {
  // At the winter viewpoint the road bends left above the low section
  // and hides the turn into the car park. Compare in the 860 × 490 view.
  const camera = new THREE.PerspectiveCamera(56, 860 / 490, 0.12, 3000)
  const x = -651.97, z = -1412.18
  const yaw = THREE.MathUtils.degToRad(317.1)
  const eye = H(x, z) + 1.77
  camera.position.set(x, eye, z)
  camera.lookAt(x + Math.sin(yaw), eye - Math.tan(THREE.MathUtils.degToRad(8.1)), z - Math.cos(yaw))
  camera.updateMatrixWorld()
  function row(a, b) {
    const point = new THREE.Vector3(a, H(a, b), b).project(camera)
    return 245 * (1 - point.y)
  }
  const crest = row(-741.3, -1509.8)
  assert.ok(crest >= 191 && crest <= 197, 'bend projects at ' + crest)
  assert.ok(crest + 3 < row(-777.7, -1543.5))
  assert.ok(H(-741.3, -1509.8) - H(-700.9, -1471.8) > 1.1)
  assert.ok(Math.abs(H(-777.7, -1543.5) - 48.91) < 0.1)
})

test('the whole Ratnoye shore meets the lake except where the open streams cut the bank', () => {
  const ground = channels(town, H, roadIndex(town.roads))
  const [level, ring] = town.lakes.find(([, path]) => path.some(p => atSpillway(...p)))
  const offset = (x, z) => ground.floor(x, z, H(x, z)) - level
  // Metres from the mapped line, below zero over the lake.
  const bank = (x, z) => {
    let near = Infinity, inside = false
    for (const [i, [a, b]] of ring.entries()) {
      const [u, v] = ring[(i + 1) % ring.length], dx = u - a, dz = v - b, len2 = dx * dx + dz * dz
      if (!len2) continue
      const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / len2))
      near = Math.min(near, Math.hypot(x - a - t * dx, z - b - t * dz))
      if (b > z !== v > z && x < a + (z - b) * dx / dz) inside = !inside
    }
    return inside ? -near : near
  }
  let length = 0
  for (const [i, [x, z]] of ring.entries()) {
    const [u, v] = ring[(i + 1) % ring.length]
    const d = Math.hypot(u - x, v - z)
    length += d
    for (let j = 0; j < d; j += 0.25) {
      const a = x + (u - x) * j / d, b = z + (v - z) * j / d
      const dy = offset(a, b)
      // Low spits and stones break the straight lines of the map, always towards the water.
      assert.ok(dy < 0.21 && (dy > -0.05 || ground.inside(a, b, 1.5)), [a, b, dy])
      // Beyond the longest spit, even the tight turns are wet.
      for (const [far, deep, rise] of [[0.5, 0.4, 0.13], [1.3, 1.1, 0.02]]) {
        const e = a + (v - z) * far / d, f = b - (u - x) * far / d
        if (bank(e, f) < -deep) assert.ok(offset(e, f) < rise, [e, f, offset(e, f)])
      }
    }
  }
  assert.ok(length > 1200)
  const pipe = culvertInlet(town)
  const { pts } = ground.lines.find(({pts}) => atSpillway(pts[0].x, pts[0].z))
  assert.ok(Math.abs(pts[0].y - level) < 0.02)
  const end = pts.at(-1)
  assert.ok(Math.hypot(end.x - pipe.x, end.z - pipe.z) < 0.01)
  assert.ok(end.y < pts[0].y && end.y > level - 0.08)
  assert.ok(walker(town, {}, true).start(pipe.x, pipe.z, 0).error)
})

test('Okunovka ditch falls below the shoulder, preserves the road and meets the walking surface', () => {
  const ground = channels(town, H, roadIndex(town.roads))
  const level = (x, z) => ground.floor(x, z, H(x, z))
  for (const node of shoreNodes) {
    assert.ok(town.route.some(([x, z]) => node[0] === x && node[1] === z))
    assert.ok(Math.abs(vergeCoord(...node)[1]) < 1e-6)
  }
  for (let u = -34; u < 89; u += 0.5) {
    for (const w of [-3.46, -2, 0, 2, 3.46]) {
      const p = vergePoint(u, w)
      assert.equal(vergeRise(...p), 0)
      assert.equal(level(...p), H(...p))
    }
    if (u < -24 || u > 68) continue
    const dip = vergePoint(u, 4.97),
      rim = vergePoint(u, 7.02)
    assert.ok(level(...dip) < H(...dip) - 0.25)
    assert.ok(level(...rim) > H(...rim) + 0.24)
    assert.ok(!ground.inside(...dip))
  }
  // Recreate the tile containing the panorama viewpoint. Compare Walk
  // heights with ray hits on both banks of the rendered drainage channel.
  const mesh = new THREE.PlaneGeometry(400, 400, 100, 100)
  mesh.rotateX(-Math.PI / 2)
  mesh.translate(-600, 0, -1400)
  const verts = mesh.attributes.position
  for (let i = 0; i < verts.count; i++) verts.setY(i, H(verts.getX(i), verts.getZ(i)))
  mesh.setIndex(ground.carve(3, 5, mesh, mesh.index))
  const groundMesh = new THREE.Mesh(mesh, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))
  const ray = new THREE.Raycaster()
  for (const [x, z] of [
    [-692.33, -1444.29], [-690.19, -1442.77], [-688.54, -1443.9], [-688.27, -1444.57],
    [-754.21, -1501.77], [-760.87, -1506.93], [-778.4, -1515.87], [-784.23, -1516.76],
  ]) {
    ray.set(new THREE.Vector3(x, 100, z), new THREE.Vector3(0, -1, 0))
    const [hit] = ray.intersectObject(groundMesh)
    assert.ok(hit && Math.abs(hit.point.y - level(x, z)) < 0.002, 'bank height at ' + [x,z])
    assert.ok(Math.abs(hit.point.y - ground.treeGround(x, z)) < 0.0001, 'roots at shore ' + [x,z])
    assert.ok(Math.abs(level(x, z) - ground.shoreHeight(x, z) - vergeRise(x, z)) < 0.002)
  }
  for (const u of [-14, 0, 13, 28, 53]) {
    for (const w of [-4.45, 3.91, 4.97, 5.53, 7.02, 8.2]) {
      const [x, z] = vergePoint(u, w)
      ray.set(new THREE.Vector3(x, 100, z), new THREE.Vector3(0, -1, 0))
      const [hit] = ray.intersectObject(groundMesh)
      assert.ok(hit && Math.abs(hit.point.y - level(x, z)) < 0.002, 'ditch surface mismatch at ' + [u, w])
      assert.ok(Math.abs(hit.point.y - ground.treeGround(x, z)) < 0.0001, 'roots at ditch ' + [u,w])
    }
  }
})

test('the first opaque trunk pixels penetrate the bank without shortening the treetop', () => {
  for (const [x, z, height] of [
    [-1008.422, -1407.8, 15.9], [-88.9, -772.3, 19.5], [682.2, 574.6, 18.8], [1653, -641.9, 11.8],
    [-688.27, -1444.57, 0.42],
  ]) {
    const ground = H(x, z)
    for (const broad of [true, false]) {
      const p = []
      plantTree(p, x, ground, z, height, broad)
      const [u, base, v, size] = p
      assert.equal(u, x)
      assert.equal(v, z)
      assert.ok(base + size * (broad ? 0.016 : 0.005) < ground)
      assert.ok(Math.abs(base + size - (ground + height)) < 1e-6)
    }
  }
})

test('wild plants reuse clear ground and leave treads, roads, the trail and water open', () => {
  const walks = footpaths()
  walks.add([{ x: -40, z: 7 }, { x: 40, z: 7 }], 2)
  const roads = roadIndex([[[[-40, -4], [40, -4]], 4]])
  const wet = (x, z) => x > 18 && z < 15
  const grass = [], meadow = []
  for (let i = 0; i < 6400; i++) {
    const x = (i % 80) - 40, z = Math.floor(i / 80) * .35 - 14
    grass.push(x, 10, z, i % 3 ? .63 : .18)
    meadow.push(1164 + x * .21, 20, 132 + z * .22, .58)
  }
  const patches = everyPatch(plantPatches({ grass, meadow }, roads, walks, wet))
  assert.deepEqual(patches, everyPatch(plantPatches({ grass, meadow }, roads, walks, wet)))
  const kinds = new Set()
  for (const rows of patches.values()) {
    for (let i = 0; i < rows.length; i += 5) {
      const [x, y, z, h, type] = rows.subarray(i, i + 5)
      assert.ok(!wet(x, z) && !roads.blocked(x, z, null, .1))
      assert.ok(Math.abs(z - 7) > .82)
      assert.ok(trackMargin(x, z) > .1)
      assert.ok(Math.abs(y - (x < 100 ? 10.042 : 20.006)) < .00001)
      assert.ok(h > 0)
      kinds.add(type)
    }
  }
  assert.equal(kinds.size, 7)
  assert.equal(everyPatch(plantPatches({ grass: [0, 0, 0, -.5], meadow: [] }, roads, walks, wet)).size, 0)
})

test('low plants come up the same whichever patch is asked for first, and stay small where that was wanted before', () => {
  const grass = [], heath = []
  for (let i = 0; i < 24000; i++) grass.push(i % 200 - 100 + .4 * Math.sin(i), 1, Math.floor(i / 200) - 60 + .4 * Math.cos(3 * i), .1 + i % 97 / 99)
  for (let i = 0; i < 400; i++) heath.push(90 * Math.sin(i), 1, 55 * Math.cos(2.4 * i), .4, i % 3 === 0)
  const plan = () => plantPatches({ grass, meadow: [], heath }, roadIndex([]), footpaths(), () => false)
  const whole = everyPatch(plan()), keys = [...whole.keys()], late = plan(), spots = [[59.6, 3, 2.1], [-60, -60, 1.9], [16, 16, 1.5], [16.4, 15.8, 1.7]]
  let count = 0
  for (const rows of whole.values()) count += rows.length / 5
  assert.ok(count > 8000 && keys.length > 80, count + ' plants in ' + keys.length)
  // From the far end, and one spot before anything grows there, the next one after it.
  for (const spot of spots) partPlants(whole, ...spot)
  partPlants(late, ...spots[0])
  for (const key of keys.reverse()) assert.ok(late.get(key) === late.get(key))
  for (const spot of spots.slice(1)) partPlants(late, ...spot)
  let small = 0
  for (const [key, rows] of whole) {
    assert.deepEqual(late.get(key), rows, 'patch ' + key)
    for (let i = 0; i < rows.length; i += 5) small += spots.some(([x, z, r]) => Math.hypot(rows[i] - x, rows[i + 2] - z) < r) && rows[i + 3] < .14
  }
  assert.ok(small > 12, small + ' small ones')
})

test('flying high over the town sets out no low plants, and coming down does', () => {
  let asked = 0
  const patches = { get() { asked++; return new Float32Array([3, 12, 3, .5, 1]) } }
  const stream = wildPlants(new THREE.Scene(), patches, { value: new THREE.Vector3() }, { value: 0 }, { value: 0 }, false, null, () => 12)
  const camera = new THREE.PerspectiveCamera()
  for (const x of [0, 40, 80]) {
    camera.position.set(x, 90, 0)
    stream(camera)
  }
  assert.equal(asked, 0)
  camera.position.set(3, 40, 3)
  stream(camera)
  assert.equal(asked, 49)
})

test('walking past a cell edge keeps plant roots fixed and snow leaves only wood and dry stalks', () => {
  const plants = { grass: [], meadow: [] }
  for (let i = 0; i < 3600; i++)
    plants.grass.push(i % 60 - 15, 1, Math.floor(i / 60) - 30, i % 5 ? .66 : .16)
  const scene = new THREE.Scene(), shade = treeShade()
  const patches = plantPatches(plants, roadIndex([]), footpaths(), () => false)
  const season = { value: new THREE.Vector3() }
  const camera = new THREE.PerspectiveCamera()
  const stream = wildPlants(scene, patches, season, { value: 0 }, { value: 0 }, true, null)
  function visit(x, y = 1) {
    camera.position.set(x, y, 0)
    shade.update(camera.position, stream(camera))
    const nearby = []
    for (const { name, geometry: geo, visible } of scene.children) {
      if (!visible) continue
      assert.ok(geo.attributes.position.array.every(Number.isFinite))
      assert.ok(geo.index.array.every(n => n < geo.attributes.position.count))
      const { root } = geo.attributes
      for (let i = 0; i < geo.instanceCount; i++) {
        const p = new THREE.Vector4().fromBufferAttribute(root, i)
        if (Math.hypot(p.x - 16, p.z) < 12) nearby.push([name, ...p.toArray()])
      }
    }
    return nearby
  }
  const summer = visit(15.99)
  assert.equal(new Set(summer.map(row => row[0])).size, 7)
  assert.equal(stream(camera), undefined, 'stationary camera should reuse all buffers')
  assert.deepEqual(visit(16.01), summer)
  const green = shade.map.image.data.slice()
  season.value.z = 1
  const winter = visit(16.01), mugwort = rows => rows.filter(([kind]) => kind === 'mugwort')
  assert.deepEqual(winter.filter(([kind]) => kind !== 'mugwort'), summer.filter(([kind]) => ['pine', 'brush'].includes(kind)))
  // About a third of the mugwort still stands, each stalk over its summer root and with its foot under the snow.
  const stalks = mugwort(winter), grown = mugwort(summer)
  assert.ok(stalks.length > .15 * grown.length && stalks.length < .55 * grown.length, `${stalks.length} of ${grown.length}`)
  for (const [, x, y, z, size] of stalks)
    assert.ok(grown.some(([, a, b, c, d]) => a === x && c === z && d === size && b - y > .25 && b - y < .35))
  assert.ok(shade.map.image.data.some((v, i) => v < green[i]))
  assert.deepEqual(visit(16, 200), [])
  season.value.z = 0
  assert.deepEqual(visit(16), summer)
})

test('woodland detail is rooted and repeatable across tile, height and road boundaries', () => {
  const geometry = new THREE.InstancedBufferGeometry()
  // Wild birch, ornamental spruce, high crown on an existing trunk and a shrub.
  const data = []
  plantTree(data, -15, 5, 7, 13, true)
  plantTree(data, 16, 7, 8, 9, false)
  data.push(8, 11, 4, 6, 8, 7, 4, 2)
  geometry.setAttribute('base', new THREE.InstancedBufferAttribute(new Float32Array(data), 4))
  const tags = [4, 1, 2, 9].flatMap(kind => [kind, 0.4, 0.7, 0.1])
  geometry.setAttribute('species', new THREE.InstancedBufferAttribute(new Float32Array(tags), 4))
  const limits = treeLimits(geometry.attributes, 1, [1], 112)
  geometry.setAttribute('treeLimit', new THREE.InstancedBufferAttribute(limits, 1))
  const shade = treeShade(), scene = new THREE.Scene()
  shade.index(geometry.attributes.base, geometry.attributes.species)
  const ground = (x, z) => 5 + (x + 15) * 0.2 - (z - 7) * 0.4
  const camera = new THREE.PerspectiveCamera()
  camera.rotation.x = -Math.PI / 2
  const season = { value: new THREE.Vector3() }
  const uniforms = { treeEye: { value: new THREE.Vector3() }, detailRadius: { value: 31 }, season }
  const refresh = nearbyTrees(scene, geometry, shade, uniforms, null, '', ground, x => x < -14, {
    forestCount: 1, range: 112,
  })
  function draw(x, y) {
    camera.position.set(x, y, 7)
    shade.update(camera.position)
    refresh(camera)
    const instances = []
    for (const { visible, geometry } of scene.children) {
      if (!visible) continue
      const { base, species, position } = geometry.attributes
      assert.ok(position.array.every(Number.isFinite))
      for (let i = 0; i < geometry.instanceCount; i++) {
        const p = new THREE.Vector4().fromBufferAttribute(base, i)
        if (species.getX(i) === 9) {
          // The bush keeps its place. Only its shape is another one.
          assert.deepEqual(p.toArray(), [8, 7, 4, 2])
          geometry.computeBoundingBox()
          assert.ok(geometry.boundingBox.min.y < 0.2 && geometry.boundingBox.max.y > 0.8)
        } else if (species.getX(i) >= 8) {
          assert.ok(p.x < -14)
          assert.ok(Math.abs(p.y - ground(p.x, p.z)) < 1e-5)
        } else {
          geometry.computeBoundingBox()
          assert.ok(geometry.boundingBox.min.y < 0 && geometry.boundingBox.max.y >= 1)
        }
        instances.push([species.getX(i), ...p.toArray()])
      }
    }
    return instances
  }
  const initial = draw(0.1, 7)
  assert.deepEqual(initial.filter(row => row[0] !== 8).map(row => row[0]).sort(), [1, 4, 9])
  assert.ok(initial.length > 2)
  const berryPatch = scene.children.find(({ geometry }) => geometry.attributes.surface.getZ(0) === 5)
  assert.ok(berryPatch.visible && berryPatch.geometry.instanceCount > 0)
  assert.deepEqual(draw(-0.1, 7), initial)
  season.value.z = 1
  assert.deepEqual(draw(-0.1, 7), initial.filter(row => row[0] !== 8))
  season.value.z = 0
  assert.deepEqual(draw(-0.1, 7), initial)
  assert.deepEqual(draw(-0.1, 180), [])
  assert.deepEqual(draw(-0.1, 7), initial)
  assert.deepEqual(draw(200, 7), [])
  assert.deepEqual(draw(0.1, 7), initial)
})

test('a turn filters the bracken without regenerating the patch or changing ground shade', () => {
  const geometry = new THREE.InstancedBufferGeometry()
  const base = new THREE.InstancedBufferAttribute(new Float32Array([0, 0, -12, 8, 0, 0, 12, 8]), 4)
  const species = new THREE.InstancedBufferAttribute(new Float32Array([4, .6, .8, .3, 4, .4, .7, .4]), 4)
  geometry.setAttribute('base', base)
  geometry.setAttribute('species', species)
  geometry.setAttribute('treeLimit', new THREE.InstancedBufferAttribute(new Uint8Array([112, 112]), 1))
  const scene = new THREE.Scene(), shade = treeShade(), camera = new THREE.PerspectiveCamera(72)
  shade.index(base, species)
  const uniforms = { treeEye: { value: new THREE.Vector3() }, detailRadius: { value: 31 } }
  let samples = 0
  const refresh = nearbyTrees(scene, geometry, shade, uniforms, null, '', () => { samples++; return 0 }, () => true,
    { forestCount: 2, range: 112 })
  function view(angle) {
    camera.rotation.y = angle
    shade.update(camera.position)
    refresh(camera)
    const roots = []
    for (const mesh of scene.children) {
      if (!mesh.visible) continue
      const { base, species } = mesh.geometry.attributes
      if (species.getX(0) !== 8) continue
      for (let i = 0; i < mesh.geometry.instanceCount; i++) roots.push(base.getZ(i))
    }
    assert.ok(roots.length > 0)
    return roots
  }
  const north = view(0), count = samples, shadeBefore = shade.map.image.data.slice()
  assert.ok(north.every(z => z < 0))
  assert.ok(view(Math.PI).every(z => z > 0))
  assert.deepEqual(view(0), north)
  assert.equal(samples, count)
  assert.deepEqual(shade.map.image.data, shadeBefore)
})

test('trees stay in view through tile crossings, turns and changes of lens', () => {
  const geometry = new THREE.InstancedBufferGeometry()
  // Centre, just beyond the edge, behind, outside the narrow lens, distant and loose leaves.
  const data = [0, 0, -60, 18, 38, 0, -60, 18, 0, 0, 60, 18, 48, 0, -42, 18, 0, 0, -111, 18, 1, 0, -5, 6]
  const tags = [1, 0.8, 0.3, 0.7, 1, 0.5].flatMap(seed => [0, 0.3, 0.5, seed])
  geometry.setAttribute('base', new THREE.InstancedBufferAttribute(new Float32Array(data), 4))
  geometry.setAttribute('species', new THREE.InstancedBufferAttribute(new Float32Array(tags), 4))
  const camera = new THREE.PerspectiveCamera(60, 1, 0.12, 6300)
  for (const range of [76, 112]) {
    const limits = treeLimits(geometry.attributes, 5, [], range)
    assert.equal(limits[0], range)
    assert.ok(limits[1] < limits[0] && limits[1] > 60)
    assert.equal(limits[5], 0)
    geometry.setAttribute('treeLimit', new THREE.InstancedBufferAttribute(limits, 1))
    const shade = treeShade(), scene = new THREE.Scene()
    shade.index(geometry.attributes.base, geometry.attributes.species)
    const uniforms = { treeEye: { value: new THREE.Vector3() }, detailRadius: { value: 19 } }
    const refresh = nearbyTrees(scene, geometry, shade, uniforms, null, '', () => 0, () => false, {
      forestCount: 5, range,
    })
    const pine = scene.children[0]
    function view(z, yaw = 0, aspect = 1) {
      camera.position.set(0, 1.7, z)
      camera.rotation.set(0, yaw, 0)
      camera.aspect = aspect
      camera.updateProjectionMatrix()
      shade.update(camera.position)
      refresh(camera)
      const { base, treeLimit } = pine.geometry.attributes
      return Array.from({ length: pine.visible ? pine.geometry.instanceCount : 0 }, (_, i) =>
        [base.getX(i), base.getZ(i), treeLimit.getX(i)])
    }
    const initial = view(0)
    assert.ok(initial.some(([x, z, limit]) => x === 0 && z === -60 && limit === range))
    assert.ok(initial.some(([x]) => x === 38), 'visible branches extend past the screen edge')
    assert.equal(initial.some(([, z]) => z === -111), range === 112)
    assert.ok(initial.every(([x, z]) => x < 48 && z < 0))
    assert.equal(shade.nearby.includes(0), false, 'the ground texture stays small')
    const buffer = pine.geometry.attributes.base.data, version = buffer.version
    assert.deepEqual(view(0.01), initial)
    assert.equal(buffer.version, version, 'unchanged set reuses its buffer')
    assert.deepEqual(view(0, Math.PI), [[0, 60, limits[2]]])
    assert.ok(view(0, 0, 2).some(([x]) => x === 48))
    assert.deepEqual(view(0), initial)
    for (const z of [-0.01, -15.99, -16.01, -29, -31, -32.01, -41, -48.01, -59])
      assert.ok(view(z).some(([x, v, limit]) => x === 0 && v === -60 && limit === range))
  }
})

test('rapid turns keep full tree records nearest first and upload only the visible rows', () => {
  const geometry = new THREE.InstancedBufferGeometry()
  // Start facing one pine, then turn to enough trees to outgrow the initial buffer.
  // Pairs stand equally far away, with distinct heights, colours and fade distances.
  const rows = [[0, 0, 24, 9, 0, .5, .25, .75, 93]]
  for (let i = 0; i < 144; i++) rows.push([1, i / 64, -90 + (i >> 1), 8 + i / 32, 0, i / 256, .5, 1 - i / 256, 100 + i % 12])
  const attribute = (start, size) => new THREE.InstancedBufferAttribute(
    Float32Array.from(rows.flatMap(row => row.slice(start, start + size))), size)
  geometry.setAttribute('base', attribute(0, 4))
  geometry.setAttribute('species', attribute(4, 4))
  geometry.setAttribute('treeLimit', attribute(8, 1))
  const camera = new THREE.PerspectiveCamera(60), shade = treeShade(), scene = new THREE.Scene()
  shade.index(geometry.attributes.base, geometry.attributes.species)
  const uniforms = { treeEye: { value: new THREE.Vector3() }, detailRadius: { value: 19 } }
  const refresh = nearbyTrees(scene, geometry, shade, uniforms, null, '', () => 0, () => false, { forestCount: 0, range: 112 })
  const pine = scene.children[0]
  function view(yaw, expected) {
    camera.rotation.y = yaw
    shade.update(camera.position)
    refresh(camera)
    assert.equal(pine.visible, expected.length > 0)
    if (!pine.visible) return
    const buffer = pine.geometry.attributes.base.data
    assert.equal(pine.geometry.instanceCount, expected.length)
    assert.deepEqual(buffer.updateRanges, [{ start: 0, count: 9 * expected.length }])
    assert.deepEqual(Array.from(buffer.array.subarray(0, 9 * expected.length)), expected.flat())
    return buffer
  }
  const south = [rows[0]], north = rows.slice(1).sort((a, b) => b[2] - a[2])
  view(Math.PI, south)
  const buffer = view(0, north)
  view(Math.PI / 2, [])
  assert.equal(view(Math.PI, south), buffer)
  assert.equal(view(0, north), buffer)
})

test('shoots grow from the very end of a branch, and no bush or crown turns with the viewer', () => {
  // The shape of a crown starts at its origin, which the shader puts at the end of the branch.
  for (const type of [7, 8, 10]) {
    const { position, surface } = treeShape(type).attributes
    let nearest = Infinity, low = Infinity, high = -Infinity, wide = 0
    for (let i = 0; i < position.count; i++) {
      const p = new THREE.Vector3().fromBufferAttribute(position, i)
      if (surface.getZ(i) < 0) nearest = Math.min(nearest, p.length())
      low = Math.min(low, p.y); high = Math.max(high, p.y); wide = Math.max(wide, Math.hypot(p.x, p.z))
    }
    assert.ok(nearest < 0.01, `${nearest}`)
    // As large as the flat picture that stands for it far away.
    assert.ok(low > -0.45 && high > 0.4 && high < 0.75 && wide > 0.4 && wide < 0.8, `${low} ${high} ${wide}`)
  }
  // Without leaves a bush keeps few of its sprays, or its twigs close up into a wall.
  const sprays = type => {
    const { surface } = treeShape(type).attributes, count = [0, 0, 0]
    for (let i = 0; i < surface.count; i++) if (surface.getZ(i) >= 0) count[surface.getZ(i)] += 1 / 6
    return count.map(Math.round)
  }
  const [, leafy, bare] = sprays(9)
  assert.ok(bare >= 11 && bare < 0.4 * leafy, `${bare} of ${bare + leafy}`)
  assert.deepEqual([sprays(7)[1], sprays(8)[1]], [0, 0])
  // The number that a caller gives leads back to the end of its branch.
  const plants = { shrubs: [] }, tip = 12.5, h = 4.2
  addCrown(plants, 3, tip - 0.4 * h, -2, h, 5, 0.3, 0.4, 0.5, 0.4)
  const [, y, , size, , , , held] = plants.shrubs
  assert.ok(Math.abs(y - 0.17 * size + (-1 - held) * 1.24 * size - tip) < 1e-9)
  for (const share of [-1, 0, 0.5, 3]) assert.ok(heldAt(share) <= -1 && heldAt(share) > -2)
  // Near ones are solid whatever their kind, and the larger ones for longer.
  const attr = numbers => new THREE.InstancedBufferAttribute(new Float32Array(numbers), 4)
  const limits = treeLimits({
    base: attr([0, 0, 0, 9, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 3]),
    species: attr([9, 0, 0, heldAt(0.3), 9, 0, 0, heldAt(0.3), 10, 0, 0, 0.5, 13, 0, 0, 0.5]),
  }, 0, [], 112)
  assert.ok(limits[0] > limits[1] && limits[1] > limits[2] && limits[2] > 20 && limits[3] > 40, `${limits}`)
})

test('contact shade stays at the root across tile boundaries and ignores loose leaves', () => {
  const shade = treeShade()
  const base = new THREE.InstancedBufferAttribute(new Float32Array([16, 5, -4, 15, 19, 10, -4, 6]), 4)
  const kinds = new THREE.InstancedBufferAttribute(new Float32Array([4, 0, 0, 0, 10, 0, 0, -1]), 4)
  shade.index(base, kinds)
  function sample(x, z) {
    const { width, data } = shade.map.image
    const u = Math.floor(((x - shade.centre.x) / 80 + 0.5) * width)
    const v = Math.floor(((z - shade.centre.y) / 80 + 0.5) * width)
    return data[v * width + u]
  }
  for (const x of [15.9, 16.1, 0, 33]) {
    shade.update({ x, z: -5 })
    assert.ok(sample(16, -4) > 225)
    assert.equal(sample(19, -4), 0)
  }
  shade.update({ x: 270, z: -5 })
  assert.ok(shade.map.image.data.every(value => !value))
})

test('shrubs follow the downhill edge, while attached leaves retain their branch height', () => {
  const bank = (x, z) => 16 + 1.2 * z
  for (const k of [4, 5, 6, 7]) {
    const p = []
    plantShrub(p, 0, 17, 0, 2, k, bank)
    const [, base, , height] = p
    const r = k === 6 ? 0.52 : 0.34
    assert.ok(base + height * (k === 6 ? 0.12 : 0.17) < bank(0, -r))
  }
  const plants = { shrubs: [] }
  addCrown(plants, 1, 23, 2, 4, 5, 0.6, 0.4, 0)
  assert.equal(plants.shrubs[1], 23)
  assert.ok(plants.shrubs[7] < 0, 'the winter shader must omit leaves on a 3D branch')
})

test('branches and twigs stay attached to their own patch of woodland', () => {
  const frame = (x, y, z) => ({ local: (u, v, w) => new THREE.Vector3(x + u, y + v, z + w) })
  const plants = { trees: [], grass: [], shrubs: [], flowers: [], meadow: [], posts: [] }
  const short = (a, b) => assert.ok(a.distanceTo(b) < 5, 'branch extends past its parent tree')
  class Batch {
    face() {}
    finish() {
      return { material: {} }
    }
  }
  forestShoulders({ H, plants, frame, rod: short, cable: short, roads: town.roads, Batch, assets: {} })
  marshAlders({ H, level: H, plants, frame, rod: short, cable: short })
})
import { roadIndex } from '../src/roads.js'
test('road clearance keeps the open edge, end caps and ignored route', () => {
  const lane = [[0, 0], [10, 0]]
  const crossing = [[8, -6], [8, 6]]
  const roads = roadIndex([[lane, 4], [crossing, 2]])
  assert.equal(roads.blocked(1, 2, null, 0), false)
  assert.equal(roads.blocked(1, 2, null, .01), true)
  assert.equal(roads.blocked(-1.5, 1.5, null, 0), false)
  assert.equal(roads.blocked(-1.5, 1.5, null, .2), true)
  assert.equal(roads.blocked(1, 0, null, -3), false)
  assert.equal(roads.blocked(1, 0, lane), false)
  assert.equal(roads.blocked(8, 0, lane), true)
})

test('the corrected forest bends join their side tracks and leave room for the walk', () => {
  const stems = [...northStand(town.roads).trunks, ...lakeWood(town).stems.map(t => [t.x, t.z])],
    lookup = roadIndex(town.roads)
  const p = walker(town, {}, true)
  assert.ok(stems.length > 600)
  for (const [x, z] of stems) {
    assert.ok(!lookup.blocked(x, z, null, 1.74))
  }
  const legs = town.roads.filter(([line, w]) => onNorthRoad(line[0]) && w > 6)
  assert.equal(legs.length, 2)
  for (const [path, width] of legs) {
    assert.equal(width, 6.05)
    const start = town.route.findIndex(([x, z]) => x === path[0][0] && z === path[0][1])
    const end = path.findIndex(([x, z]) => x === -800.6 && z === -1568.3)
    const segment = end < 0 ? path : path.slice(0, end + 1)
    assert.ok(start > 0)
    assert.deepEqual(town.route.slice(start, start + segment.length), segment)
  }
  for (const [a, b] of [
    [-328.7, -677.3],
    [-384.8, -815.9],
    [-429.5, -887.4],
    [-461.3, -935],
    [-536.4, -1117.7],
    [-597.4, -1303.4],
  ]) {
    const roads = town.roads.filter(([line]) => line.some(([x, z]) => x === a && z === b))
    assert.ok(roads.length >= 2)
    assert.ok(town.route.some(([x, z]) => x === a && z === b))
  }
})

import { lakeApproach } from '../src/lakeRoad.js'
test('the lakeside street keeps both years of camera positions in the townbound lane', () => {
  const plan = lakeApproach(town)
  for (const [lat, lon] of [
    [61.1181329, 29.8766353],
    [61.1181189, 29.876632],
    [61.1183066, 29.8765727],
    [61.1185663, 29.8764727],
    [61.119047, 29.8769193],
    [61.1190895, 29.877066],
    [61.1191813, 29.8778206],
  ]) {
    const x = (lon - 29.86) * 53890,
      z = (61.123 - lat) * 111430
    const lane = plan.way
      .map((s) => {
        const dx = x - s.x,
          dz = z - s.z,
          u = dx * s.dx + dz * s.dz,
          w = dz * s.dx - dx * s.dz
        return { w, d: Math.hypot(w, Math.max(-u, 0, u - s.length)) }
      })
      .sort((a, b) => a.d - b.d)[0]
    assert.ok(lane.w < -0.7 && lane.d < 3.23)
  }
})
test('pavement and junctions follow the lake bend with a clear walk past the barriers', () => {
  const { way, side, obstacles, height } = lakeApproach(town)
  const player = walker(town, {}, true)
  for (const seg of side) {
    for (let d = 0; d < seg.length; d += 0.35) {
      const x = seg.x + seg.dx * d,
        z = seg.z + seg.dz * d
      const gap = Math.min(
        ...way.map((s) => {
          const dx = x - s.x,
            dz = z - s.z,
            u = dx * s.dx + dz * s.dz
          return Math.hypot(dz * s.dx - dx * s.dz, Math.max(-u, 0, u - s.length))
        }),
      )
      assert.ok(gap > 4.3 && gap < 5.22)
      assert.deepEqual(player.start(x, z, 0), { x, z })
      const y = height(x, z, H(x, z))
      const a = x + 0.1 * seg.dx,
        b = z + 0.1 * seg.dz
      assert.ok(Math.abs(y - height(a, b, H(a, b))) < 0.225)
    }
  }
  for (const p of obstacles) {
    const [x, z] = p.reduce(([x, z], [u, v]) => [x + u / p.length, z + v / p.length], [0, 0])
    assert.notDeepEqual(player.start(x, z, 0), { x, z })
  }
  for (const [x, z] of [
    [923.2, 426.7],
    [924.9, 431],
    [887.8, 606.4],
    [881.4, 480.4],
    [887.7, 640.4],
    [881.7, 692.8],
  ]) {
    assert.ok(town.roads.filter(([p]) => p.some(([u, v]) => u === x && v === z)).length >= 2)
  }
})

test('the uphill lane, three junctions and the beach route share the corrected highway', () => {
  const main = town.roads.find(([p, w]) => w === 6.05 && p.at(-1)[1] === -571.9)[0]
  const player = walker(town, {}, true)
  for (const [x, z] of [
    [-255, -418.8],
    [-256.4, -425],
    [-266.2, -470.1],
  ]) {
    const contains = ([a, b]) => a === x && b === z
    assert.ok(main.some(contains) && town.route.some(contains))
    const lane = town.roads.find(([p, w]) => w === 4 && contains(p.at(-1)))[0]
    assert.ok(lane.length > 1)
    for (let i = 1; i < lane.length; i++) {
      const [a, b] = lane[i - 1],
        [u, v] = lane[i],
        n = Math.ceil(4 * Math.hypot(u - a, v - b))
      for (let j = 0; j <= n; j++) {
        const x = a + ((u - a) * j) / n,
          z = b + ((v - b) * j) / n
        assert.deepEqual(player.start(x, z, 0), { x, z })
      }
    }
  }
  const start = main.findIndex(([x, z]) => x === -250.2 && z === -401.6)
  assert.ok(start > 0)
  const road = main.slice(start)
  assert.ok(H(...road.at(-1)) - H(...road[0]) > 6.7)
  for (let i = 1; i < road.length; i++) {
    const [x, z] = road[i - 1],
      [u, v] = road[i]
    assert.ok(Math.abs(H(x, z) - H(u, v)) < 0.09 * Math.hypot(x - u, z - v))
  }
})
test('all garden entrances are clear and fences, porches, parked cars and trunks are solid', () => {
  const player = walker(town, {}, true)
  const lots = plotPlan(town.buildings)
  assert.equal(lots.length, 18)
  for (const { walls, depth, entry, ring, u } of lots) {
    const heights = ring.map((p) => H(...p))
    assert.ok(Math.max(...heights) - Math.min(...heights) < 1.6)
    const { point } = walls[entry]
    assert.ok(player.start(...point(u, depth - 0.12), 0).error)
    for (let t = 0.5; t < 3; t += 0.11) {
      const [x, z] = point(u, depth + t)
      assert.deepEqual(player.start(x, z, 0), { x, z })
    }
  }
  for (const fence of gardenFences) assert.ok(player.start(...fence.point(fence.length / 2, 0), 0).error)
  for (const [x, z] of plotCars) assert.ok(player.start(x, z, 0).error)
  for (const drive of plotDrives) {
    for (let i = 1; i < drive.length; i++) {
      const [a, b] = drive[i - 1],
        [u, v] = drive[i]
      const n = Math.ceil(Math.hypot(a - u, b - v) * 8)
      for (let j = 0; j <= n; j++) {
        if (i === 1 && (Math.hypot(a - u, b - v) * j) / n < 0.68) continue
        const x = a + ((u - a) * j) / n,
          z = b + ((v - b) * j) / n
        assert.deepEqual(player.start(x, z, 0), { x, z })
      }
    }
  }
})

test('route stops stay fixed when new waypoints split a road segment', () => {
  const extra = town.route.flatMap(([x, z], i, all) =>
    i === 0
      ? [[x, z]]
      : [
          [(x + all[i - 1][0]) / 2, (z + all[i - 1][1]) / 2],
          [x, z],
        ],
  )
  for (const points of [town.route, extra]) {
    const trip = journey(points)
    assert.deepEqual(
      trip.stops.map(({ d }) => trip.at(d)),
      [points[0], [464.3, -120.7], [284.1, -112.7], [-375.9, -791], [-650, -1413.9], points.at(-1)],
    )
    assert.deepEqual(
      places
        .filter((p) => p.stop)
        .map((p) => p.stop)
        .sort(),
      ['Beach', 'Lake road', 'Rail crossing', 'Substation'],
    )
    assert.ok(places.filter((p) => p.stop).every((p) => trip.stops.some((stop) => stop.label === p.stop)))
  }
})

import { creekFloor, span, deckHeight, reach, brace, portal, crossings } from '../src/creekPlan.js'
import { laneObstacles, laneSheds } from '../src/zelyonaya.js'
test('Zelyonaya keeps the lane and garden turn open beside the sheds and fence', () => {
  const player = walker(town, {}, true)
  const clear = (x, z) => assert.deepEqual(player.start(x, z, 0), { x, z })
  const a = -Math.atan2(25.9, 91.8)
  const point = (u, v) => [517.36 + Math.cos(a)*u - Math.sin(a)*v, 555.1 + Math.sin(a)*u + Math.cos(a)*v]
  for (let v = -14; v < 79; v += 0.5) {
    for (const u of [-2.4, 0, 2.4]) clear(...point(u, v))
  }
  for (let u = 0; u < 24; u += 0.25) clear(...point(u, 11.92 - 0.08*u))
  for (const { x, z } of laneSheds) assert.ok(player.start(x, z, 0).error)
  assert.ok(player.start(...point(6.3, 19), 0).error)
  assert.ok(laneObstacles.every(item => item.ring.length === 4))
})

test('the Zelyonaya span and both crossings support a continuous walking line', () => {
  const player = walker(town, {}, true)
  const floor = (x, z) => creekFloor(x, z, H(x, z))
  const [a, b, t] = span
  const deckPoint = (s, d) => [a + s * Math.cos(t) - d * Math.sin(t), b + s * Math.sin(t) + d * Math.cos(t)]
  for (let j = 0; j < 97; j++) {
    const u = (reach * j) / 96
    for (const d of [-0.34, 0, 0.34]) {
      const [x, z] = deckPoint(u, d)
      assert.deepEqual(player.start(x, z, 0), { x, z })
      assert.ok(Math.abs(floor(x, z) - deckHeight(u)) < 0.018)
    }
  }
  const mid = deckPoint(reach / 2, 0)
  assert.ok(floor(...mid) - H(...mid) > 0.6)
  const rail = deckPoint(reach / 2, 0.84)
  assert.ok(player.start(...rail, 0).error)
  for (const [x, z] of [
    brace,
    [382.16, 25.39],
    [portal[0] - Math.sin(portal[2]) * 2.53, portal[1] + Math.cos(portal[2]) * 2.53],
  ]) {
    assert.ok(player.start(x, z, 0).error)
  }
  for (const [x, z] of crossings) assert.ok(Math.abs(floor(x, z) - H(x, z) - 0.298) < 0.001)
  const path = town.roads.find(([line]) => line[0][0] === 338.7 && line[0][1] === 11.32)[0]
  const line = [[359.2, 6.02], [352.7, 6.1], [347.8, 8.2], ...path.slice(0, 4)]
  let last = floor(...line[0])
  for (const [[x, z], [u, v]] of line.slice(1).map((p, i) => [line[i], p])) {
    for (let i = 1; i <= 180; i++) {
      const a = x + ((u - x) * i) / 180,
        b = z + ((v - z) * i) / 180
      const y = floor(a, b)
      assert.ok(Math.abs(y - last) < 0.224, 'step at ' + [a, b, y - last])
      assert.deepEqual(player.start(a, b, 0), { x: a, z: b })
      last = y
    }
  }
})

test('gravel street, power yard climb and highway turnoffs share mapped nodes', () => {
  const lookup = roadIndex(town.roads)
  const lane = town.roads.find(([p, w, , name]) => name === 'Зелёная улица' && w === 3.45)[0]
  const highway = town.roads.find(([p]) => p[0][0] === 577 && p[0][1] === 832.4)[0]
  const joins = (p) => town.roads.filter(([l]) => l.some(([x, z]) => x === p[0] && z === p[1])).length
  for (const p of [
    [368.97, 9.36],
    [366.12, -1.82],
    [383.1, 40.7],
  ]) {
    assert.equal(lookup.street(...p), 'Зелёная улица')
    assert.ok(Math.abs(H(...p) - 11) < 0.28)
  }
  assert.equal(joins(lane[0]), 3, 'both halves of the lane and the side road')
  assert.equal(joins([371, 15.1]), 2)
  assert.ok(H(400.9, 23.9) - H(371, 15.1) > 2.9)
  for (const i of [19, 23, 28, 30]) assert.ok(joins(highway[i]) >= 2)
  assert.ok(H(...highway[31]) - H(...highway[28]) > 4.6)
  for (const [l] of town.roads.filter(([l]) => l.some(([x, z]) => x > 329 && x < 419 && z > -43 && z < 96))) {
    for (let i = 1; i < l.length; i++) assert.notDeepEqual(l[i], l[i - 1])
  }
})

import { mast, glasshouse, hatchCovers } from '../src/creekPlan.js'
import { parked } from '../src/eastLayout.js'
test('landmarks retain their approximate bearings in the three views of the gravel fork', () => {
  // Read from the August 2013 views. These angles constrain placement
  // and guard against later drift. They do not independently measure depth.
  const fork = [368.974, 9.36],
    north = [366.129, -1.816],
    south = [383.077, 40.739]
  const car = parked.find((p) => p[4] === 'wagon')
  const check = ([x, z], [a, b], expected) => {
    const azimuth = (Math.atan2(a - x, z - b) * 180) / Math.PI
    const difference = ((azimuth - expected + 540) % 360) - 180
    assert.ok(Math.abs(difference) < 2, 'bearing change in degrees ' + difference)
  }
  check(fork, span, 273.4)
  check(fork, [338.7, 11.32], 266.9)
  check(fork, hatchCovers[0], 297.1)
  check(fork, hatchCovers[1], 302.5)
  check(fork, portal, 117.6)
  check(north, portal, 127.5)
  check(north, brace, 21.9)
  check(south, brace, 350)
  check(south, mast, 6.8)
  check(south, glasshouse, 132.2)
  check(fork, car, 140.7)
  check(north, car, 149.8)
  check(south, car, 0)
})

test('Tsentralnaya retains its dip and has a continuous upper grade and connected turn', () => {
  const street = town.roads.find(([, , , name]) => name === 'Центральная улица')
  const line = street[0]
  const player = walker(town, {}, true)
  const path = journey(line)
  assert.ok(path.length > 434 && path.length < 438)
  // The workshop's eaves at No. 1 place the crossing 1.7 m below its wall foot.
  assert.ok(Math.abs(H(15.7, -215.1) - 22.5) < 0.35)
  assert.ok(H(-19.6, -261.4) - H(15.7, -215.1) > 0.8)
  assert.ok(H(-151.4, -437.1) > 31.7 && H(-151.4, -437.1) < 32.6)
  assert.ok(H(-175.7, -467.4) > 33 && H(-175.7, -467.4) < 33.8)
  const branches = town.roads.filter(([[p]]) => p[0] === line.at(-1)[0] && p[1] === line.at(-1)[1])
  assert.equal(branches.length, 2)
  for (let m = 321; m < path.length - 1; m++) {
    const a = path.at(m - 1),
      b = path.at(m + 1),
      [x, z] = path.at(m)
    assert.ok(Math.abs(H(...b) - H(...a)) < 0.081 * Math.hypot(b[0] - a[0], b[1] - a[1]))
    assert.ok(Math.abs(H(...b) + H(...a) - 2 * H(x, z)) < 0.065)
  }
  for (const n of [78, 80, 81, 87, 88, 89, 90, 91, 307, 316]) {
    const p = journey(town.roads[n][0])
    for (let m = 0; m < p.length; m += 0.29) {
      const [x, z] = p.at(m)
      assert.deepEqual(player.start(x, z, 0), { x, z })
    }
  }
  for (const [x, z] of sheds) assert.ok(player.start(x, z, 0).error)
})

test('rounded boards fit mapped rink corners, with two open gates and solid goal frames', () => {
  const player = walker(town, {}, true)
  // Unrounded vertices of OSM way 37404126, in model coordinates
  // rounded to centimetres. These constrain the fit to the outline only.
  for (const [x, z] of [
    [81.73, -83.76],
    [84.21, -87.9],
    [97.7, -97.81],
    [102.21, -98.56],
    [106.22, -96.6],
    [126.81, -68.67],
    [127.49, -64.24],
    [125.52, -60.09],
    [112.03, -50.18],
    [107.38, -49.29],
    [103.44, -51.49],
    [82.85, -79.42],
  ]) {
    assert.ok(
      boards.some(({ a }) => {
        const [u, v] = rinkPoint(...a)
        return Math.hypot(x - u, z - v) < 0.32
      }),
    )
  }
  assert.equal(boards.filter((b) => b.opening).length, 2)
  for (const [i, { a, b, opening }] of boards.entries()) {
    const next = boards[(i + 1) % boards.length].a
    assert.ok(Math.hypot(b[0] - next[0], b[1] - next[1]) < 1e-6)
    const [x, z] = rinkPoint((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    assert.equal(Boolean(player.start(x, z, 0).error), !opening)
  }
  for (const u of gates)
    for (let v = 2; v <= 21; v += 0.13) {
      const [x, z] = rinkPoint(u, v)
      assert.deepEqual(player.start(x, z, 0), { x, z })
    }
  for (const sign of [-1, 1]) assert.ok(player.start(...rinkPoint(sign * 20.5, 0), 0).error)
})

test('rink stays above the triangular ground and the exercise pad stays clear of trees', () => {
  for (let u = -23.3; u <= 23.3; u += 0.25)
    for (let v = -14.3; v <= 14.3; v += 0.25) {
      if (Math.hypot(Math.max(0, Math.abs(u) - 17.35), Math.max(0, Math.abs(v) - 8.35)) > 6) continue
      const [x, z] = rinkPoint(u, v)
      const base = H(x, z)
      assert.ok(iceLevel - base > 0.025 && iceLevel - base < 0.175)
      assert.equal(centralFloor(x, z, base), iceLevel)
      assert.ok(clearing(x, z))
    }
  const player = walker(town, {}, true)
  for (let a = -10; a <= 10; a += 0.5)
    for (let b = -5.8; b <= 5.8; b += 0.5) {
      const [x, z] = gymPoint(a, b)
      assert.ok(clearing(x, z) && Math.abs(H(x, z) - 22.97) < 0.068)
    }
  for (const [u, v] of bars) assert.ok(player.start(...gymPoint(u, v), 0).error)
})

test('the bank drops between the field and the houses and clears their foundations', () => {
  for (const id of [136895476, 171779346, 171779350, 171779353, 139743556]) {
    const [, ring] = town.buildings.find(([ref]) => ref === id)
    const heights = ring.map((p) => H(...p))
    assert.ok(Math.max(...heights) - Math.min(...heights) < 1.6)
  }
  assert.ok(H(40, -52.7) - H(...gymPoint(0, 0)) > 2.8)
})

import {
  terraceCars,
  yardSeats,
  terraces,
  panelRun,
  recessed,
  smallBooth,
} from '../src/terracePlan.js'

import { gradeFireStation } from '../src/fireStationPlan.js'

test('Yubileynaya upper entrances and parking court retain separate levels and gentle drives', () => {
  // The first street runs past the fire station, whose grading levels it.
  const grid = new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2).slice()
  gradeFireStation(grid)
  const result = audit(town, sampler(grid)).issues
  for (const id of [137, 139, 140, 198, 752, 764]) {
    const row = result.find(([i]) => i === id)
    assert.ok(row[4] <= 0.18 && row[6] < 0.09 && row[8] <= 0.05, JSON.stringify(row))
  }
  const upper = H(1354.4, -198.6),
    parking = H(1302.2, -180)
  assert.ok(upper - parking > 3.1 && upper - parking < 3.9)
  assert.ok(H(1370.97, -210) - upper < 1.75 && H(1370.97, -210) > upper)
  assert.ok(H(1310, -202.2) - H(1292.3, -152) < 0.85)
  const avenue = town.roads.find(([, , , name]) => name === 'Юбилейная улица')[0]
  for (const side of [13, 139, 141, 198, 751, 764]) {
    const [line] = town.roads[side]
    assert.ok(
      avenue.some(([x, z]) => line.some(([a, b]) => a === x && b === z)),
      side,
    )
  }
})

test('projected balconies and cars block walking while the mapped courtyard paths stay open', () => {
  const player = walker(town, {}, true)
  for (const [x, z] of [...terraceCars, ...yardSeats, smallBooth]) {
    assert.ok(player.start(x, z, 0).error, [x, z])
  }
  for (const [id, ring] of town.buildings) {
    if (!terraces.has(id)) continue
    let count = 0
    for (const { x, z, length, angle } of elevations(ring, town.architecture[id].entrances)) {
      const run = panelRun(id, angle, length, x, z)
      if (run?.face !== 'flats') continue
      for (let j = 0; j < run.count; j++) {
        const u = ((j + 0.5) * length) / run.count
        if (!recessed(j + run.first)) continue
        const a = x + Math.cos(angle) * u - Math.sin(angle),
          b = z + Math.sin(angle) * u + Math.cos(angle)
        assert.ok(player.start(a, b, 0).error, [a, b])
        count++
      }
    }
    assert.equal(count, 12)
  }
  for (const idx of [136, 137, 140, 651, 713, 715, 716, 717]) {
    const path = journey(town.roads[idx][0])
    for (let t = 0; t < path.length; t += 0.42) {
      const [x, z] = path.at(t)
      assert.deepEqual(player.start(x, z, 0), { x, z }, [idx, x, z].join(', '))
    }
  }
})

import { schoolCars, tyreBed, shed, serviceSills } from '../src/schoolLane.js'

test('the Gagarina service row follows the slope beneath both leaves of each door', () => {
  const [x, z, angle] = shed
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const doors = serviceSills(H)
  assert.equal(doors.length, 7)
  assert.ok(doors[0].y - doors.at(-1).y > 0.4)
  for (const { u, y } of doors) {
    for (const offset of [-0.94, -0.47, 0, 0.47, 0.94]) {
      const t = u + offset
      const apron = H(x + c * t - s * 3.1, z + s * t + c * 3.1) + 0.046
      assert.ok(y >= apron && y - apron < 0.15)
    }
  }
})
import { schoolRow } from '../src/schoolHomes.js'
import { dormitoryId as dormitory } from '../src/ladozhskayaPlan.js'

test('the school houses and dormitory retain open sight lines and distinct foundations', () => {
  const player = walker(town, {}, true)
  assert.equal(schoolRow.size, 6)
  // Height of the eye relative to the plinth estimated by fitting three
  // building corners from the photographs. Keep tolerances for lens shift.
  for (const [x, z, target, eye] of [
    [1041.66, -291.8, 3, 1.6],
    [1029.39, -255.23, 5, 1.39],
    [975.96, -225.63, 7, 1.86],
    [973.82, -225.13, 6, 1.5],
    [958.29, -176.02, 8, 1.37],
    [951.66, -163.71, 9, 2.31],
    [1173.12, -387.38, 'dormitory', 1.72],
  ]) {
    const id = target === 'dormitory' ? dormitory : [...schoolRow].find(([, n]) => n === target)[0]
    const poly = town.buildings.find(([i]) => i === id)[1]
    const doors = town.architecture[id].entrances
    assert.equal(doors.length, id === dormitory ? 1 : 2)
    const plinth = Math.max(...doors.map(([i]) => H(...poly[i])))
    assert.ok(Math.abs(H(x, z) + 1.77 - plinth - eye) < 0.47, [target, plinth, H(x, z)])
    assert.deepEqual(player.start(x, z, 0), { x, z })
  }
  for (const [x, z] of [...schoolCars, tyreBed, shed])
    assert.ok(player.start(x, z, 0).error, [x, z])
  assert.ok(H(1014.3, -307.2) - H(1034.6, -299.6) > 1.2)
})

import { courtRoad } from '../src/gagarinaCourt.js'
import { transformerHouses, transformerId } from '../src/transformerHouse.js'

const pavingBatch = () => ({ vertices: [], uv: [], colours: [], index: [] })

test('the Gagarina drive and spur share a full width asphalt junction without paving the garden track', () => {
  const asphalt = pavingBatch(), roads = {}
  const strips = []
  function apply(i) {
    const [line, w] = town.roads[i]
    return courtRoad(line, w, { H, asphalt, roads, strip: (...args) => strips.push(args) })
  }
  assert.ok(apply(202))
  assert.ok(apply(784))
  assert.equal(apply(203), false)
  const surfaces = strips.filter(([batch]) => batch === asphalt)
  assert.equal(surfaces.length, 2)
  const [[, main, width, height], [, spur, sideWidth, sideHeight]] = surfaces
  assert.deepEqual(main, town.roads[202][0].slice(1))
  assert.deepEqual(spur, town.roads[784][0])
  assert.deepEqual(main[2], spur.at(-1))
  assert.equal(width, 4)
  assert.equal(sideWidth, 4)
  assert.ok(height > sideHeight && sideHeight > 0.062)
  assert.ok(asphalt.index.length >= 36)
  for (let i = 0; i < asphalt.vertices.length; i += 3) {
    const [x, y, z] = asphalt.vertices.slice(i, i + 3)
    assert.ok(Math.hypot(x - 1103.5, z - 32.9) < 5)
    assert.ok(Math.abs(y - H(x, z) - 0.062) < 1e-6)
  }
})

test('the brick substation stays solid with its metal doors facing out towards the two drives', () => {
  const [, ring, kind, floors, material] = town.buildings.find(([id]) => id === transformerId)
  assert.deepEqual([kind, floors, material], ['service', 1, 'brick'])
  const player = walker(town, {}, true)
  assert.ok(player.start(1117.35, 25.78, 0).error)
  const metal = [], roof = []
  class Batch {
    face() {}
    finish() {}
  }
  const frame = (x, y, z, a) => ({
    local: (u, v, d) => new THREE.Vector3(u, v, d).applyAxisAngle(new THREE.Vector3(0, 1, 0), -a).add(new THREE.Vector3(x, y, z)),
    box() {},
  })
  const garageBatches = { stone: new Batch(), metal: { face: (pts) => metal.push(pts) }, cover: (...pts) => roof.push(pts) }
  transformerHouses(town.buildings.filter(([id]) => id === transformerId), { garageBatches, H, frame, rod() {}, solid: new Batch(), Batch, surface() {}, apron: pavingBatch() })
  assert.equal(roof.length, 2)
  assert.equal(metal.length, 5)
  for (const leaf of metal) {
    const mid = leaf[0].clone().lerp(leaf[1], 0.5)
    const face = mid.x < 1116 ? 2 : 3
    const [x, z] = ring[face], [X, Z] = ring[(face + 1) % 4]
    const outside = ((mid.z - z) * (X - x) - (mid.x - x) * (Z - z)) / Math.hypot(X - x, Z - z)
    assert.ok(outside > 0.07 && outside < 0.09)
  }
})

test('the drive to the red shop climbs above the parking lane without a sharp ridge', () => {
  const player = walker(town, {}, true)
  const grades = audit(town, H).issues
  for (const i of [202, 322]) {
    const record = grades.find(([j]) => j === i)
    assert.ok(record[4] <= 0.22 && record[6] < 0.155 && record[8] <= 0.06, record)
  }
  assert.ok(H(1059.5, 29.6) - H(1056, 38.3) > 1.1)
  assert.ok(H(1070.9, 0) - H(1033.2, 19.5) > 5.1)
  for (const i of [102, 202, 322, 352, 353, 731, 732]) {
    const path = journey(town.roads[i][0])
    for (let t = 0; t < path.length; t += 0.34) {
      const [x, z] = path.at(t)
      assert.deepEqual(player.start(x, z, 0), { x, z }, [i, x, z].join(', '))
    }
  }
})

import { bathAxis, bathSlabs, bathCars, onBath } from '../src/bathPlan.js'

test('fractional end stations do not introduce a bump on a constant grade', () => {
  const sample = {
    roads: [
      [
        [
          [0, 0],
          [21.05, 0],
        ],
        4,
        false,
        'Test',
      ],
    ],
  }
  const linear = audit(sample, (x) => x * 0.13)
  assert.equal(linear.abrupt, 0)
  assert.equal(linear.issues[0][6], 0.13)
  assert.equal(linear.issues[0][8], 0)
  assert.ok(audit(sample, (x) => x * 0.13 + 0.21 * Math.max(0, x - 19.9)).abrupt > 0)
})

test('the end of Yubileynaya climbs to the bathhouse without burying treads or blocking the landings', () => {
  const player = walker(town, {}, true),
    t = landings()
  for (const [x, z] of [...bathCars, onBath(7.3, 4)])
    assert.ok(player.start(x, z, 0).error, [x, z])
  // Soil between the two lower flights is no wall.
  assert.ok(!player.start(...onBath(2, 0), 0).error)
  let n = 0
  bathSlabs((u, v, w, d, h) => {
    const [x, z] = onBath(u, v)
    t.add({ x, z }, bathAxis[2], w, d, h)
    if (w < 1) {
      n++
      assert.deepEqual(player.start(x, z, 0), { x, z })
    }
    for (let i = -0.5; i < 0.51; i += 0.1)
      for (let j = -0.5; j < 0.51; j += 0.05) {
        const g = H(...onBath(u + i * w, v + j * d))
        assert.ok(g < h + 0.002 && g > h - 1.29, [u, v, g, h])
      }
  })
  assert.equal(n, 26)
  for (const [a, b, v] of [
    [-1.4, 5.5, -4.89],
    [-1.4, 5.5, 4.89],
    [5.57, 26, 0],
  ]) {
    let prev
    for (let i = a; i < b; i += 0.08) {
      const [x, z] = onBath(i, v),
        h = t.height(x, z, H(x, z))
      if (prev != null) assert.ok(h >= prev - 0.001 && h - prev < 0.18, [x, z, h, prev])
      prev = h
    }
  }
  const rows = audit(town, H).issues
  for (const i of [9, 14]) {
    const row = rows.find(([j]) => i === j)
    assert.ok(row[6] <= 0.13 && row[8] <= 0.06, row)
  }
  assert.ok(H(943, -235.4) - H(981.3, -219.4) > 1.65)
})

test('the Priozerskoye 9 climb joins the forecourt at grade and keeps the steep section', () => {
  const roads = audit(town, H).issues
  for (const [id, maxCross, maxBump] of [
    [239, 0.115, 0.07],
    [107, 0.096, 0.06],
    [109, 0.135, 0.12],
  ]) {
    const row = roads.find(([i]) => i === id)
    assert.ok(row[4] <= maxCross && row[8] <= maxBump, JSON.stringify(row))
  }
  const road = journey([...town.roads[239][0]].reverse())
  const y = (d) => H(...road.at(d))
  assert.ok(y(36) - y(0) > 5.8 && y(36) - y(0) < 6.45)
  assert.ok(y(26) - y(10) > 3.1 && y(26) - y(10) < 4.0)
  assert.ok(y(4) - y(0) < 0.18 && y(42) - y(36) < 0.42)
  assert.deepEqual(town.roads[107][0].at(-1), [-289.2, -439.2])
  assert.ok(town.roads[239][0].some(([x, z]) => x === -289.2 && z === -439.2))
})
test('paths between 17, 9 and the playground remain open around cars, trees and benches', () => {
  const player = walker(town, {}, true, H)
  for (const id of [107, 109, 239, 244, 813, 814]) {
    const r = journey(town.roads[id][0])
    for (let d = 0; d < r.length; d += 0.28) {
      const [x, z] = r.at(d)
      assert.deepEqual(player.start(x, z, 0), { x, z }, 'Blocked on way ' + id + ' at ' + d)
    }
  }
  for (const [x, z] of [
    [-325, -417.3],
    [-346.66, -419.17],
    [-279.23, -404.21],
    [-269.86, -395.14],
  ]) {
    assert.notDeepEqual(player.start(x, z, 0), { x, z })
  }
  for (const [x, z] of [
    [-334.67, -415.64],
    [-348.57, -400.31],
    [-355.03, -406.95],
  ]) {
    assert.deepEqual(player.start(x, z, 0), { x, z })
    assert.ok(H(x, z) > 38.88 && H(x, z) < 39.85)
  }
})

test('allotment buildings and boundaries block the walker and leave the mapped lanes continuous', () => {
  const player = walker(town, {}, true)
  assert.equal(gardens.length, 25)
  assert.ok(gardens.some((g) => g.tunnel))
  for (const { x, z } of [...gardens, ...gardenEdges]) assert.notDeepEqual(player.start(x, z, 0), { x, z })
  for (const edge of gardenEdges) {
    for (let t = -edge.w / 2; t < edge.w / 2; t += 0.19) {
      const [x, z] = edge.point(t, 0)
      assert.ok(!gardens.some((g) => g.contains(x, z, 0.34)), [x, z].join(','))
    }
  }
  for (const i of [127, 128, 129, 130, 780]) {
    const [line] = town.roads[i]
    const path = journey(line)
    for (let t = 0; t <= path.length; t += 0.2) {
      const [x, z] = path.at(t)
      assert.deepEqual(player.start(x, z, 0), { x, z })
    }
  }
})

test('garden access paths remain open between the inferred plot fences', () => {
  const player = walker(town, {}, true)
  for (const path of pathBounds)
    for (let u = -path.w / 2; u <= path.w / 2; u += 0.15) {
      const [x, z] = path.point(u, 0)
      assert.deepEqual(player.start(x, z, 0), { x, z })
    }
})

test('the monument has three white–blue–white flags and the sculpt has an outward winding', () => {
  assert.deepEqual(whiteBlueWhite, [0xffffff, 0x0083d6, 0xffffff])
  const model = readFileSync('public/geo/stonemason.bin')
  const n = model.readUInt32LE(0)
  const p = new Int16Array(model.buffer, model.byteOffset + 4, n * 3)
  const f = new Uint16Array(model.buffer, model.byteOffset + 4 + n * 6, (model.length - 4 - 7 * n) / 2)
  let vol = 0
  assert.ok(n > 20000 && n <= 65535 && f.length % 3 === 0)
  for (let j = 0; j < f.length; j += 3) {
    const a = f[j] * 3,
      b = f[j + 1] * 3,
      c = f[j + 2] * 3
    vol +=
      p[a] * (p[b + 1] * p[c + 2] - p[c + 1] * p[b + 2]) +
      p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) +
      p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c])
  }
  assert.ok(vol / 6e12 > 1 && vol / 6e12 < 3)
})
test('both stair approaches, the market entrance, cars and island use their real collision shapes', () => {
  const player = walker(town, {}, true)
  for (const [x, z] of [centre, flags.point(0, 0), market.point(axis, -doorPlanes[0]), ...supermarketCars]) {
    assert.ok(player.start(x, z, 0).error, [x, z])
  }
  for (const f of stairways) {
    const points = [f.top, ...f.treads]
    for (const [j, d] of points.entries()) {
      const [x, z] = f.point(d - 0.08, 0)
      assert.deepEqual(player.start(x, z, 0), { x, z })
      assert.ok(Math.abs(localFloor(x, z, H(x, z)) - (stoneFloor - j * f.rise)) < 0.002)
    }
  }
  for (let v = 3.25; v < 12; v += 0.1) {
    const [x, z] = market.point(1.71, v)
    assert.deepEqual(player.start(x, z, 0), { x, z })
  }
})
test('the southern camera lies in the Yubileynaya turn and the shop road retains its drop', () => {
  const bend = journey(town.roads[9][0])
  const offset = Math.min(
    ...Array.from({ length: 320 }, (_, i) => {
      const [x, z] = bend.at(i * 0.1)
      return Math.hypot(x - 1468.8474, z + 68.3623)
    }),
  )
  assert.ok(offset < 2, offset)
  const shop = town.roads[297][0]
  assert.ok(shop.some(([x, z]) => x === 1469.3 && z === -53.5))
  assert.ok(H(1321.7, 31) - H(1452.7, -48.5) > 5.75)
  for (const i of [9, 297]) {
    const record = audit(town, H).issues.find(([id]) => id === i)
    assert.ok(record[4] < 0.14 && record[8] < 0.065, JSON.stringify(record))
  }
})

test('road profiles apply only to laid strips and keep their width across clipped terrain facets', () => {
  const profile = roadProfiles()
  const batch = pavingBatch()
  const pad = (x, z, w, length) => {
    const v = length / 8
    const start = batch.vertices.length / 3
    paving(batch, [[x,z,0,0], [x,z+w,1,0], [x+length,z+w,1,v], [x+length,z,0,v]],
      0.07, new THREE.Color(0xaaaaaa), H)
    return [start, batch.vertices.length / 3, w, v]
  }
  const walk = pad(362, -124, gravelWidth(1.35), 33)
  profile.record(...walk)
  const apron = pad(1184, 61, 12, 7)
  const road = pad(412, 103, gravelWidth(4), 61)
  profile.record(...road)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(batch.vertices, 3))
  profile.attach({ geometry })
  const size = geometry.attributes.roadSize
  assert.equal(size.count, geometry.attributes.position.count)
  assert.ok(walk[1] > 4 && road[1] - road[0] > 4)
  for (let i = 0; i < size.count; i++) {
    const strip = i < apron[0] ? walk : i < road[0] ? null : road
    assert.ok(Math.abs(size.getX(i) - (strip?.[2] ?? 0)) < 1e-6)
    assert.ok(Math.abs(size.getY(i) - (strip?.[3] ?? 0)) < 1e-6)
  }
  assert.ok(Math.abs(walk[2] - 1.61) < 1e-6)
  assert.ok(Math.abs(road[2] - 4.85) < 1e-6)
})

test('street covers sit on asphalt, with grates along kerbs and clear of the zebras', () => {
  const lookup = roadIndex(town.roads)
  const covers = streetCovers(town.roads, lookup)
  assert.ok(covers.some(c => c.drain) && covers.some(c => !c.drain))
  for (const { x, z, angle, drain } of covers) {
    assert.ok(zebras.every(([a, b]) => Math.hypot(a - x, b - z) > 3.5))
    assert.ok(lookup.street(x, z))
    const r = drain ? .22 : .47
    for (const side of [-1, 1]) {
      assert.ok(lookup.blocked(x - side * r * Math.sin(angle), z + side * r * Math.cos(angle), null, 0))
    }
    if (drain) {
      const clear = [-1,1].some(s => !lookup.blocked(x - .5 * s * Math.sin(angle), z + .5 * s * Math.cos(angle), null, 0))
      assert.ok(clear)
    }
  }
})

test('five paths share one graded gravel junction at the north end of Zelyonaya', () => {
  const paths = pathNetwork()
  const here = ([x, z]) => x === 366 && z === -124.4
  const surfaces = new Map([
    [1.35, [2.08, 0.0345, 'trail']],
    [3.4, [4.24, 0.0715, 'trail']],
    [3.45, [4.2, 0.0815, 'red']],
  ])
  for (const [line, width] of town.roads) {
    if (!line.some(here)) continue
    const [w, dy, kind] = surfaces.get(width) ?? [width, 0.0705, 'gravel']
    paths.add(roadSections(line, w / 2), w, dy, kind)
  }
  const joins = paths.junctions().filter(j => here([j.x, j.z]))
  assert.equal(joins.length, 1)
  const [node] = joins
  assert.deepEqual([node.x, node.z, node.height, node.arms.length], [366, -124.4, 0.0815, 5])
  assert.ok(node.radius > 7 && node.radius < 8, 'cover the acute fork and feather onto both gravel lanes')
  const [a, b] = node.through
  assert.ok(a.dx * b.dx + a.dz * b.dz < -0.99)
  assert.deepEqual([a.surface, b.surface].sort(), ['gravel', 'red'])
  const plants = {
    shrubs: [366, 0, -124, 1, 6, 0, 0, 0, 366, 4, -124, 1, 6, 0, 0, -1],
    grass: [366, 0, -124, 0.5, 366, 0, -118, 0.5],
  }
  trimJunctions(joins, plants)
  assert.deepEqual(plants.shrubs, [366, 4, -124, 1, 6, 0, 0, -1])
  assert.deepEqual(plants.grass, [366, 0, -118, 0.5])
})

test('off-node footpath crossings share one surface and both trails continue over terrain seams', () => {
  const walks = footpaths()
  const paths = pathNetwork()
  for (const line of [[[1, -9], [1, 14]], [[-7, 1], [11, 1]], [[1, 14], [7, 14]]]) {
    const points = roadSections(line, .6)
    walks.add(points, 1.2, line[0][0] < 0)
    paths.add(points, 1.2, pathLift, 'foot')
  }
  assert.deepEqual(paths.junctions(), [], 'no extra junction patch at a footpath bend')
  const batches = []
  class Batch {
    constructor() { Object.assign(this, pavingBatch()) }
    finish(scene, map, options) {
      assert.equal(options.depthWrite, false)
      batches.push(this)
      this.material = { userData: {} }
      return this
    }
  }
  walks.draw({ H, Batch, assets: {} })
  assert.equal(batches.length, 1)
  const [{ vertices, index, colours, material }] = batches
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' }
  material.onBeforeCompile(shader)
  const { data, width } = shader.uniforms.links.value.image
  const cells = new Map()
  for (let i = 0; i < vertices.length; i += 12) {
    const x = vertices[i], z = vertices[i + 2]
    const origin = [x, z].join()
    assert.ok(!cells.has(origin))
    const [col, row, count] = colours.slice(i, i + 3)
    const start = (row * width / 2 + col) * 8
    cells.set(origin, data.slice(start, start + count * 8))
    for (let j = i; j < i + 12; j += 3)
      assert.ok(Math.abs(vertices[j + 1] - H(vertices[j], vertices[j + 2]) - pathLift) < 1e-6)
  }
  assert.equal(index.length, 6 * cells.size)
  const crossing = cells.get('0,0')
  assert.equal(crossing.length, 16)
  assert.deepEqual([crossing[6], crossing[14]], [0, 1])
  for (const z of [-12, -8, -4, 0, 4, 8, 12]) assert.ok(cells.has('0,' + z))
  for (const x of [-8, -4, 0, 4, 8]) assert.ok(cells.has(x + ',0'))
})

test('the Forty Steps shortcuts clear grass and low scrub while preserving verges and tree crowns', () => {
  const walks = footpaths()
  const grass = [1300, 0, 0, .38]
  for (const [line, width] of bankWalks) {
    walks.add(roadSections(line, width / 2), width, false)
    for (const [i, [x,z]] of line.slice(1).entries())
      grass.push((x+line[i][0])/2, 0, (z+line[i][1])/2, .41)
  }
  walks.trim(grass)
  assert.deepEqual(grass, [1300, 0, 0, .38])
  const [x,z] = bankWalks[1][0][3]
  const crown = [x, 5, z, 2, 8, 0, 0, -1]
  const shrubs = [x, 0, z, 1, 6, 0, 0, 0, ...crown]
  walks.trim(shrubs, 8)
  assert.deepEqual(shrubs, crown)
})

test('path blending keeps simple bends, loops, asphalt and separate paths intact', () => {
  const paths = pathNetwork()
  const add = (line, w = 2, kind = 'trail') => paths.add(roadSections(line, w / 2), w, 0.065, kind)
  add([[0, 0], [10, 0], [10, 0], [10, 10]])
  add([[10, 10], [10, 15]])
  add([[11, 12], [13, 12], [13, 14], [11, 12]])
  add([[30, 0], [30, 10], [30, 20]], 6, 'asphalt')
  add([[30, 10], [36, 10]], 1.5, 'asphalt')
  assert.deepEqual(paths.junctions(), [])
  add([[10, 0], [15, 0]])
  add([[30, 10], [22, 10]], 3, 'gravel')
  const joins = paths.junctions()
  assert.deepEqual(joins.map(j => j.arms.length), [3, 4])
  assert.ok(joins.every(j => !j.through), 'no through tyre marks across footpaths or asphalt')

  // All the joins share a single pass and conform to the terrain under
  // the road. Interpolated UVs should reconstruct the same town coordinates.
  const batches = []
  class Batch {
    constructor() { Object.assign(this, pavingBatch()) }
    finish(scene, map, options) {
      assert.equal(options.depthWrite, false)
      batches.push(this)
      return { material: { userData: {} } }
    }
  }
  junctionSurface(joins, { H, Batch, assets: {} })
  assert.equal(batches.length, 1)
  const [{ vertices, uv, colours }] = batches
  const seen = new Set()
  for (let i = 0; i < vertices.length / 3; i++) {
    const [x, y, z] = vertices.slice(i * 3, i * 3 + 3)
    const [a, b, row] = colours.slice(i * 3, i * 3 + 3)
    seen.add(row)
    assert.ok(Math.hypot(a + uv[i * 2] - x, b + uv[i * 2 + 1] - z) < 1e-6)
    assert.ok(Math.abs(y - H(x, z) - joins[row].height - 0.004) < 1e-6)
  }
  assert.equal(seen.size, 2)
})

test('the rendered cross sections preserve mapped widths on both sides of bends', () => {
  let checks = 0
  for (const [line, w] of town.roads) {
    const sections = roadSections(line, w / 2)
    for (let i = 0; i < sections.length; i++) {
      const p = sections[i]
      for (const side of [-1, 1]) {
        const q = sections[i + side]
        if (!q) continue
        const dx = q.x - p.x,
          dz = q.z - p.z
        const edge = (k) => {
          const [x, z] = crossSection(p, k, side > 0 ? 2 : 0)
          return (((z - p.z) * dx - (x - p.x) * dz) * side) / Math.hypot(dx, dz)
        }
        for (const k of [-w / 2, w / 2]) {
          assert.ok(Math.abs(edge(k) - k) < 0.005, JSON.stringify([p, q, k, edge(k)]))
        }
        if (i > 0 && i < sections.length - 1) checks++
      }
    }
  }
  assert.ok(checks > 9000)
})

test('a closed pavement rejoins itself and sharp elbows have a rounded outside corner', () => {
  const loop = roadSections(
    [
      [0, 0],
      [0, 0],
      [10, 0],
      [10, 20],
      [0, 20],
      [0, 0],
    ],
    2,
  )
  assert.equal(loop.length, 5)
  assert.deepEqual(loop[0], loop.at(-1))
  const [, elbow] = roadSections(
    [
      [0, 0],
      [28, 0],
      [19, 12],
    ],
    2,
  )
  for (const part of [0, 1, 2]) {
    const [x, z] = crossSection(elbow, -2, part)
    assert.ok(Math.abs(Math.hypot(x - 28, z) - 2) < 1e-6)
    assert.deepEqual(crossSection(elbow, 2, part), crossSection(elbow, 2, 0))
  }
  assert.deepEqual(crossSection(elbow, -2, 0), [28, -2])
  const repeated = roadSections(
    [
      [2, 0],
      [0, 0],
      [2, 0],
    ],
    2,
  )
  for (const p of repeated) assert.ok(crossSection(p, 2).every(Number.isFinite))
})

test('Novostroyek 4 keeps the six residential entrances behind the low wing', () => {
  const ring = town.buildings.find(([id]) => id === wingId)[1]
  const upper = upperOutline(ring, town.architecture[wingId].entrances)
  assert.equal(upper.entrances.length, 6)
  assert.deepEqual(
    upper.entrances.map(([index]) => upper.ring[index]),
    [9, 14, 19, 24, 29, 34].map((i) => ring[i]),
  )
  for (const [x, z] of upper.ring) {
    const v = (z - wing.z) * Math.cos(wing.a) - (x - wing.x) * Math.sin(wing.a)
    assert.ok(v < -16.9)
  }
  const player = walker(town, {}, true)
  for (const [u, v] of wingRails) assert.ok(player.start(...wing.point(u, v), 0).error)
})

function deliveryTerrain() {
  const grid = new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2).slice()
  gradeServiceYard(grid)
  return sampler(grid)
}

import { ascents, treads as laneTreads, railings as laneRails, bankWalks } from '../src/novostroyekAscent.js'
import { approachCars, approachTrees, onShopBay, shopWalks } from '../src/shopApproaches.js'

test('both shop approaches keep the stairs, paths and cross streets connected', () => {
  const H = deliveryTerrain()
  const player = walker(town, {}, true, (x, z) => localFloor(x, z, H(x, z)), H)
  const road = i => town.roads[i][0]
  for (const i of [95, 96, 203, 235, 326, 410, 794]) {
    assert.deepEqual(road(i)[0], sourceTown.roads[i][0][0])
    checkStationLane(road(i), player, 0.65)
  }
  // From the top of the 40 steps around the grocery, then both ways
  // past the supermarket to the through road, including the side loop.
  for (const [from, index, to] of [
    [203, 1, 785], [203, 0, 326], [235, 0, 297], [235, 2, 794],
    [794, -1, 96], [96, 0, 95], [95, -1, 410], [410, 0, 297],
  ]) assert.ok(road(to).some(([x, z]) => x === road(from).at(index)[0] && z === road(from).at(index)[1]))
  assert.equal(town.roads[410][2], false)
  for (const [line] of shopWalks) checkStationLane(line, player, 0.23)
})

test('the parked rows at Solnishko and Pyaterochka fit the bays and leave the drives open', () => {
  const roads = roadIndex([...town.roads, ...shopWalks, ...bankWalks])
  const H = deliveryTerrain()
  const player = walker(town, {}, true, H, H)
  for (const [x, z] of approachTrees) assert.ok(!roads.blocked(x, z, null, .8) && !onShopBay(x, z, .5))
  const body = ([x, z, a, , type]) => site(x, z, type === 'hatch' ? 3.9 : 4.55, 1.88, a)
  for (const car of approachCars) {
    const bay = body(car)
    assert.ok(player.start(bay.x, bay.z, 0).error)
    assert.ok(!parked.some(other => other !== car && bay.overlaps(body(other), .22)))
    for (const [x, z] of bay.ring) {
      assert.ok(onShopBay(x, z), `Vehicle off the parking surface at ${x},${z}`)
      assert.ok(!roads.blocked(x, z, null, .06), `Parked across a lane at ${x},${z}`)
    }
  }
})

test('the paths beside Pyaterochka share a paved fork with clearance around both kerbs', () => {
  const H = deliveryTerrain()
  const player = walker(town, {}, true, (x, z) => localFloor(x, z, H(x, z)), H)
  for (const route of [
    [[-16, -.9], [-7, -.9], [-1, -.9], [-1, 4.8], [1.72, 4.8]],
    [[-8.35, -.9], [-8.21, -6], [-8, -15.4], [-7.34, -17.76]],
    [[-6.86, -.9], [-6.02, -3.35], [-2.91, -10.72], [-1.06, -13.67]],
    [[-1, -.9], [-1, -17.76]],
  ]) {
    checkStationLane(route.map(([u, v]) => market.point(u, v)), player, .46)
    for (let i = 1; i < route.length; i++) {
      const [a, b] = route[i - 1], [c, d] = route[i]
      for (let j = 0; j <= 100; j++) {
        const u = a + (c - a) * j / 100, v = b + (d - b) * j / 100
        assert.ok(outlineDistance(marketApron, u, v) > 0)
        for (const ring of marketLawns)
          assert.ok(outlineDistance(ring, u, v) < -.68, `Kerb too close to walk at ${u},${v}`)
      }
    }
  }
  for (const id of [649, 791, 792]) assert.equal(outsideMarket(town.roads[id][0]), null)
  const cross = town.roads[790][0]
  assert.deepEqual(outsideMarket(cross), cross.slice(2))
  assert.equal(outsideMarket(town.roads[96][0]), town.roads[96][0])
})

test('the window steps descend to a clear loading yard and leave the outer ramp at grade', () => {
  const H = deliveryTerrain()
  const floor = (u, d) => {
    const [x, z] = market.point(u, -d)
    return localFloor(x, z, H(x, z))
  }
  const f = windowSteps
  for (let i = 0; i < f.count; i++) {
    const depth = f.top + (i - .5) * f.run
    assert.equal(floor(-1, depth), f.level - i * f.rise)
    assert.equal(floor(-8, depth), H(...market.point(-8, -depth)) + marketLift)
  }
  assert.ok(Math.abs(floor(-1, f.top + f.count * f.run + .01) - (f.level - f.count * f.rise)) < .14)
  for (const [u, v] of [[-5.09, -19.72], [-4.36, -18.54]])
    assert.ok(onServiceApron(...market.point(u, v)))
})

test('both public stairs by Nadezhda have clear concrete treads and solid rails', () => {
  const H = deliveryTerrain()
  const floor = (x, z) => localFloor(x, z, H(x, z))
  const player = walker(town, {}, true, floor, H)
  assert.equal(laneTreads.length, 56)
  assert.deepEqual(ascents.map(f => f.count), [40, 16])
  const mapped = town.roads.find(([[start]]) => start[0] === 1220.7 && start[1] === 9.4)
  assert.equal(ascents[0].count, mapped[5][0])
  for (const cap of laneTreads) {
    for (const fraction of [-0.499, 0, 0.499]) {
      for (const across of [-0.48, 0, 0.48]) {
        const point = cap.point(fraction * cap.w, across * cap.d)
        assert.ok(H(...point) < cap.top, 'soil breaks through tread at ' + point)
        assert.ok(Math.abs(floor(...point) - cap.top) < 0.001, 'floor at ' + point)
      }
    }
  }
  for (const f of ascents) {
    let prev = floor(...f.point(-0.1, 0))
    for (let i = 0; i <= f.count * 10; i++) {
      const point = f.point(f.run * (i + 0.5) / 10, 0)
      assert.ok(!player.start(...point, 0).error, 'obstruction at ' + point)
      const height = floor(...point)
      assert.ok(Math.abs(height - prev) < 0.24)
      prev = height
    }
  }
  for (const r of laneRails) assert.ok(player.start(r.x, r.z, 0).error)
  for (const [path] of bankWalks) {
    for (const [i, a] of path.slice(1).entries()) {
      const b = path[i]
      for (let k = 0; k <= 20; k++) {
        const p = a.map((v, j) => v + (b[j] - v) * k / 20)
        assert.ok(!player.start(...p, 0).error, 'bank path blocked at ' + p)
      }
    }
  }
})

test('all three service stairs reach a closed door without crossing the shop wall', () => {
  const H = deliveryTerrain()
  const floor = (x,z) => localFloor(x,z,H(x,z))
  const s = { mode:'walk', doorOpen:true, doorSlide:1 }
  const player = walker(town,s,true,floor,H)
  const { run, rise, count } = dockStairs
  for (const { wall, mid, dir, width, depth } of docks) {
    const end = mid + dir * width / 2
    for (let i=0;i<=count;i++) {
      const x = end + dir * (i-0.5) * run
      for (const t of [0.4,0.5,0.6]) {
        const p = wall.point(x,depth*t)
        assert.ok(!player.start(...p,0).error)
        assert.ok(Math.abs(floor(...p) - (deliveryLevel-i*rise))<0.001)
      }
      assert.ok(player.start(...wall.point(x,depth),0).error)
    }
    assert.ok(!player.start(...wall.point(mid,depth*0.5),0).error)
    assert.ok(player.start(...wall.point(mid,0.08),0).error)
    const [x,z] = wall.point(mid,depth*0.5)
    assert.equal(doorAction({...s,x,z}),undefined)
    const approach = wall.point(end + dir*(count*run+0.25),depth/2)
    assert.ok(!player.start(...approach,0).error)
    assert.ok(Math.abs(floor(...approach) - (deliveryLevel-count*rise)) < 0.18)
  }
})

test('Pyaterochka has a clear delivery lane between solid yard fixtures', () => {
  const H = deliveryTerrain()
  const player = walker(town,{},true,H,H)
  assert.ok(player.start(storeShed.x,storeShed.z,0).error)
  for (const [x,z] of [...yardBins, ...palletStacks, ...binFence])
    assert.ok(player.start(...market.point(x,z),0).error)
  for (let x=-3;x<27;x+=0.25) for(const z of [-22.92,-23.8,-25.13])
    assert.ok(!player.start(...market.point(x,z),0).error)
  for (let z=-22;z<-7;z+=0.25)
    assert.ok(!player.start(...market.point(32.13,z),0).error)
})

test('the stepped approach at No 4 stays above the ground and reaches the door', () => {
  const H = deliveryTerrain()
  const player = walker(town, {}, true)
  const check = (u, v, y) => {
    const [x, z] = wing.point(u, v)
    assert.ok(H(x, z) < y, JSON.stringify([x, z, y, H(x, z)]))
    assert.ok(Math.abs(localFloor(x, z, H(x, z)) - y) < 0.002)
  }
  for (const s of [footStairs, bankStairs, wingStairs]) {
    for (let i = 0; i < s.count; i++) {
      const offset = s.top + (i + 0.5) * s.run
      const [x, z] = wing.point(s.u ?? offset, s.v ?? offset)
      assert.deepEqual(player.start(x, z, 0), { x, z })
      for (const edge of [-0.49, 0, 0.49])
        for (const t of [0.02, 0.5, 0.98]) {
          const at = s.top + (i + t) * s.run
          if (s === wingStairs) check(s.u + edge * s.w, at, wingDeck - (i + 1) * s.rise)
          else check(at, s.v + edge * s.w, landing - (s === footStairs ? bankStairs.count * bankStairs.rise : 0) - (i + 1) * s.rise)
        }
    }
  }
  check(46.16,footStairs.v,landing - bankStairs.count * bankStairs.rise)
  check(36.78,bankStairs.v,landing)
  check(wingStairs.u, bankStairs.v, landing)
  check(wingStairs.u, 0.78, wingDeck)
})

import {
  kniStop,
  kniLoop,
  kniCars,
  notice,
  seats,
  litterBins,
  gardenSpans,
  shelterPad,
  kniTrees,
  brickLaneTrees,
} from '../src/kniPlan.js'

test('House 23 has a clear viewpoint on the highway and a level two-leaf gate', () => {
  const player = walker(town, {}, true)
  const view = places.find((p) => p.id === 'kni').otherWalk
  const [x, z] = view.walk
  assert.deepEqual(player.start(x, z, 0), { x, z })
  assert.equal(view.walkFov, 60)
  const [, ring] = town.buildings.find(([id]) => id === 223392942)
  const front = elevations(ring, town.architecture[223392942].entrances).find((s) => s.doors.length)
  const toward = view.heading * Math.PI / 180
  assert.equal(front.doors.length, 2)
  for (const door of front.doors) {
    const dx = front.x + Math.cos(front.angle) * door.u - x
    const dz = front.z + Math.sin(front.angle) * door.u - z
    const forward = dx * Math.sin(toward) - dz * Math.cos(toward)
    assert.ok(forward > 12 && forward < 19)
    assert.ok(Math.abs(dx * Math.cos(toward) + dz * Math.sin(toward)) < forward * 0.55)
  }
  const levels = []
  let leaves = 0
  gardenSpans(([a, b, t], length, gate, kind) => {
    if (!kind) return
    for (const d of [-length / 2, 0, length / 2]) {
      levels.push(H(a + Math.cos(t) * d, b + Math.sin(t) * d))
    }
    if (kind !== 'drive') return
    assert.ok(gate && player.start(a, b, 0).error)
    leaves++
  })
  assert.equal(leaves, 2)
  assert.ok(Math.max(...levels) - Math.min(...levels) < 0.25, levels)
})

test('KNI trees stand on the verge outside roads and the brick courtyards', () => {
  const lookup = roadIndex(town.roads)
  const walls = town.buildings.filter(([id]) =>
    [34071611, 60770951, 60770957, 60770959, 223392942, 223392965].includes(id),
  )
  for (const [x, z] of [...kniTrees, ...brickLaneTrees]) {
    assert.ok(!lookup.blocked(x, z, null, 0.48), [x, z])
    for (const [id, ring] of walls)
      for (let k = 0; k < ring.length; k++) {
        const [a, b] = ring[k],
          [c, d] = ring[(k + 1) % ring.length],
          dx = c - a,
          dz = d - b
        const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
        assert.ok(Math.hypot(x - a - t * dx, z - b - t * dz) > 2.3, [x, z, id])
      }
  }
})

test('the KNI bus loop rejoins the highway, preserving the climb and easing both entrances', () => {
  const bend = town.roads[4][0],
    through = town.roads[829][0],
    out = town.roads[830][0],
    into = town.roads[816][0]
  assert.deepEqual(bend.at(-1), through[0])
  assert.deepEqual(out.at(-1), through[0])
  assert.deepEqual(into.at(-1), out[0])
  assert.deepEqual(into[0], through.at(-1))
  assert.deepEqual(through.at(-1), town.roads[831][0][0])
  assert.deepEqual(town.roads[6][0][0], town.roads[831][0][1])
  assert.deepEqual(town.roads[152][0].at(-1), [-27.86, -109.17])
  assert.ok(bend.some(([x, z]) => x === -27.86 && z === -109.17))
  const bay = kniLoop(town.roads)
  assert.equal(bay.entry, into)
  assert.equal(bay.exit, out)
  assert.deepEqual(bay.line, [...into, ...out.slice(1)])
  assert.equal(kniLoop([town.roads[816]]), undefined)
  const loop = journey(bay.line)
  for (let i = 1; i < loop.length; i++) assert.ok(Math.abs(H(...loop.at(i)) - H(...loop.at(i - 1))) < 0.05, i)
  const grades = audit(town, H).issues
  for (const [id, cap] of [
    [4, 0.05],
    [21, 0.05],
    [109, 0.075],
    [110, 0.06],
    [152, 0.06],
    [817, 0.035],
    [829, 0.02],
    [830, 0.02],
  ]) {
    const row = grades.find(([n]) => n === id)
    assert.ok(row[4] < 0.19 && row[8] <= cap, JSON.stringify(row))
  }
  const west = journey(town.roads[109][0])
  const rise = H(...west.at(west.length)) - H(...west.at(west.length - 47))
  assert.ok(rise > 4.5 && rise < 5.1, rise)
  // The survey had crowns here instead of the road. Opposite views from (30, -25)
  // and (92, 55) show no crest, and the hill at (218, 190) does stand above both.
  assert.ok(Math.abs(H(10.83, -50.6) - H(-52.2, -122.4)) < 1)
  assert.ok(Math.abs(H(10.83, -50.6) - H(76.4, 43.4)) < 1.2)
  for (const id of [223392942, 223392965, 60770959]) {
    const h = town.buildings.find(([n]) => n === id)[1].map((p) => H(...p))
    assert.ok(Math.max(...h) - Math.min(...h) < 0.48, [id, h])
  }
})

test('the platform has an open front, a level slab and solid sides, seats, bins and gates', () => {
  const player = walker(town, {}, true)
  const [x, z, t] = kniStop
  const at = (u, w) => [x + u * Math.cos(t) - w * Math.sin(t), z + u * Math.sin(t) + w * Math.cos(t)]
  const steps = westStairs(H)
  for (let u = -1.8; u <= 1.8; u += 0.2) {
    for (let w = 0.34; w < 1.13; w += 0.23) {
      const [a, b] = at(u, w)
      assert.equal(steps.height(a, b, H(a, b)), H(x, z) + shelterPad.rise)
      assert.deepEqual(player.start(a, b, 0), { x: a, z: b })
    }
  }
  for (const [a, b] of [
    at(0, -0.45),
    at(2.34, 0.08),
    at(-2.34, 0.08),
    at(0, -0.85),
    notice,
    ...seats,
    ...litterBins,
    ...kniCars,
  ])
    assert.ok(player.start(a, b, 0).error, [a, b])
  gardenSpans(([a, b]) => assert.ok(player.start(a, b, 0).error, [a, b]))
  for (const [a, b] of [
    [-48.23, -123.57],
    [-173.55, -233.55],
    [-90.88, -184.36],
    [-111.17, -217.87],
    [-115.32, -224.18],
  ])
    assert.deepEqual(player.start(a, b, 0), { x: a, z: b })
})

test('the spur at No. 5 leaves both bays on a gentle slope and the end wall on level ground', () => {
  const gable = town.buildings.find(([id]) => id === 58881419)[1].map((p) => H(...p))
  assert.ok(Math.max(...gable) - Math.min(...gable) < 0.1)
  const bays = kniCars.filter(([x, z]) => x < -290 && z < -345)
  assert.equal(bays.length, 2)
  for (const [x, z, a] of bays) {
    const at = (u, v) => H(x + u * Math.cos(a) - v * Math.sin(a), z + u * Math.sin(a) + v * Math.cos(a))
    const tyres = [-1.324, 1.324].flatMap((u) => [-0.781, 0.781].map((v) => at(u, v)))
    assert.ok(Math.max(...tyres) - Math.min(...tyres) < 0.3, tyres)
    assert.ok(Math.abs(tyres[0] + tyres[3] - tyres[1] - tyres[2]) / 4 < 0.025, tyres)
  }
})

test('the nine parked cars near KNI stay off the mapped carriageways and footpaths', () => {
  const lookup = roadIndex(town.roads)
  assert.equal(kniCars.length, 9)
  for (const [x, z, a] of kniCars)
    for (const u of [-2.22, -1, 0, 1, 2.22])
      for (const v of [-0.903, 0, 0.903]) {
        const p = x + Math.cos(a) * u - Math.sin(a) * v,
          q = z + Math.sin(a) * u + Math.cos(a) * v
        assert.ok(!lookup.blocked(p, q, null, 0.15), [x, z, p, q])
      }
})

test('wide desktop walks keep a natural horizontal view and portrait stays usable', () => {
  for (const [w, h] of [
    [1680, 855],
    [1920, 1080],
    [2560, 1080],
    [1280, 800],
  ]) {
    const lens = (walkLens(w, h) * Math.PI) / 180
    const across = (2 * Math.atan((Math.tan(lens / 2) * w) / h) * 180) / Math.PI
    assert.ok(Math.abs(across - 96) < 0.01)
  }
  assert.equal(walkLens(390, 844), 73)
  assert.equal(walkLens(3840, 900), 44)
})

test('the railing stops on the Solnishko lawn, leaving the turn into the car park clear', () => {
  const player = walker(town, {}, true)
  assert.ok(player.start(...shopPoint(20.24, 1.7), 0).error)
  for (let w = -3; w < 8; w += 0.1) {
    for (let u = 22.5; u <= 24.9; u += 0.15) {
      const [x, z] = shopPoint(u, w)
      assert.equal(player.start(x, z, 0).error, undefined, `Solnishko drive at ${x}, ${z}`)
    }
  }
})

import {
  powerBoundary, powerClearing, garageId as powerGarage, yardDrive, yardSpur,
  powerPoint, powerEntry, powerAction, usePowerDoor, advancePowerDoor,
  tanks, stands, portals, cabinets,
} from '../src/substationPlan.js'
import { castPanel, wallWire } from '../src/substationWall.js'

test('the recessed concrete field carries one continuous painting across its folds, clear of the rim and back', () => {
  const field = [], trim = []
  castPanel(1.47, -0.49, (vertices, indices) => {
    if (!indices) return trim.push(...vertices)
    for (let i = 0; i < indices.length; i += 3) {
      const [[x, y], [u, v], [a, b]] = indices.slice(i, i + 3).map(k => vertices[k])
      assert.ok((u - x) * (b - y) - (v - y) * (a - x) > 0)
    }
    field.push(...vertices)
  })
  assert.ok(trim.every(p => p.length === 3))
  const side = Math.max(...field.map(p => p[0]))
  const lo = Math.min(...field.map(p => p[1])), hi = Math.max(...field.map(p => p[1]))
  const rim = Math.max(...trim.map(p => p[2]))
  assert.ok(side > 1.25 && lo > 0.2 && hi < 2.15)
  assert.ok(new Set(field.map(p => p[2])).size > 1)
  for (const [x, y, depth, s, t] of field) {
    assert.ok(depth > 0 && depth < rim)
    assert.ok(Math.abs(x - (2 * s - 1) * side) < 1e-8)
    assert.ok(Math.abs(y - lo - (hi - lo) * t) < 1e-8)
  }
})

test('the wire follows the concrete steps and meets at the same pin in both directions', () => {
  function strand(start, height, left, right) {
    const points = []
    wallWire(1.5, (u, h, w) => [start + 1.5 + u, height + h, w], () => {}, (a, b) => points.push(a, b), left, right, true)
    assert.ok(points.every(([, y]) => y >= height + 2.15))
    return points
  }
  const a = strand(0, 0, 0, 0.4), b = strand(3, 0.4, 0, 0), c = strand(6, 0, 0.4, 0)
  assert.deepEqual(a.at(-1), b[0])
  assert.deepEqual(b.at(-1), c[0])
})

test('the two substation views start outside the fence and its equipment stays inside', () => {
  const player = walker(town, {}, true)
  const place = places.find(p => p.id === 'power')
  for (const [x, z] of [place.walk, place.otherWalk.walk]) {
    assert.deepEqual(player.start(x, z, 0), { x, z })
    assert.equal(powerClearing(x, z, 3.7), false)
  }
  for (const [x, z] of [...powerBoundary(town), ...town.buildings.find(([id]) => id === powerGarage)[1]])
    assert.ok(powerClearing(x, z, 0.2))
  // A stand has two legs, with room to walk between them.
  const legs = stands.flatMap(([x, z]) => [[x - 1.71, z], [x + 1.71, z]])
  for (const [x, z] of [...legs, ...tanks, ...cabinets]) {
    assert.ok(powerClearing(x, z))
    assert.ok(player.start(x, z, 0).error)
  }
  for (const [x, z] of stands) assert.ok(!player.start(x, z, 0).error)
  const terminals = town.lines.flatMap(([line, high]) =>
    high ? [line[0], line.at(-1)].filter(([x, z]) => powerClearing(x, z)) : [])
  assert.equal(terminals.length, 4)
  // Check the two solid feet of each overhead span instead of its air gap.
  const incoming = terminals.map(([x, z]) => [z < -75 ? tanks[0][0] : x, z, 13.1])
  for (const [x, z, span] of [...portals, ...incoming]) {
    assert.ok(powerClearing(x, z))
    for (const side of [-1, 1]) assert.ok(player.start(x + side * span / 2, z, 0).error)
  }
  assert.ok(!player.start(portals[0][0], portals[0][1], 0).error)
})

test('the full perimeter stays sealed except for the open pedestrian door', () => {
  const state = {}
  const player = walker(town, state, true)
  const boundary = powerBoundary(town)
  for (let i = 0; i < boundary.length; i++) {
    const [x, z] = boundary[i], [a, b] = boundary[(i + 1) % boundary.length]
    const n = Math.ceil(Math.hypot(x - a, z - b) / 0.08)
    for (let j = 0; j < n; j++) {
      const u = x + (a - x) * j / n, w = z + (b - z) * j / n
      assert.ok(player.start(u, w, 0).error, `fence gap at ${u}, ${w}`)
    }
  }
  Object.assign(state, { powerOpen: true, powerSwing: 1 })
  assert.ok(!player.start(...powerPoint(0, 0), 0).error)
  for (const u of [-6.1, -1, -0.5, 0.5, 1, 2.8]) assert.ok(player.start(...powerPoint(u, 0), 0).error)
  assert.ok(player.start(...yardDrive[0], 0).error)
})

test('jumping toward the closed substation gate and its metal returns cannot skip the buzzer', () => {
  const s = { yaw: -powerEntry.angle }
  const w = walker(town, s, true, H)
  for (const offset of [-3, 0, 1.5]) {
    const [x, z] = powerPoint(offset, 1.8)
    Object.assign(s, { x, z })
    w.reset()
    w.jump()
    w.step(1.15, 0, -1, true)
    assert.ok(s.z < powerPoint(offset, 0)[1])
    assert.equal(s.jump, 0)
  }
})

test('buzz in on foot, keep the swing clear, close behind the walker and reopen from inside', () => {
  const [x, z] = powerPoint(0, 2.6)
  const yaw = -powerEntry.angle
  const s = { x, z, mode: 'walk', season: 1, yaw, pitch: 0.18 }
  const p = walker(town, s, true, H)
  p.reset()
  function walk(seconds) {
    p.step(seconds, 0, -1, false)
    p.stop()
    return s.z - powerPoint(0, 0)[1]
  }
  assert.equal(powerAction({ ...s, mode: 'map' }), undefined)
  assert.equal(powerAction({ ...s, yaw: yaw + Math.PI }), undefined)
  assert.equal(powerAction({ ...s, z: z - 3 }), undefined)
  assert.equal(powerAction(s), 'buzz')
  const [buttonX, buttonZ] = powerPoint(powerEntry.buttonX, 0.46)
  assert.equal(powerAction({ ...s, x: buttonX, z: buttonZ }), 'buzz')
  assert.ok(walk(1) < 0)
  assert.ok(usePowerDoor(s))
  assert.equal(s.yaw, yaw)
  assert.equal(s.pitch, 0.18)
  advancePowerDoor(s, 0.1, false)
  assert.ok(s.powerSwing > 0 && s.powerSwing < 1)
  advancePowerDoor(s, 0.5, false)
  assert.equal(s.powerSwing, 1)
  assert.ok(walk(0.29) > 0)
  s.yaw += Math.PI
  assert.ok(!usePowerDoor(s))
  s.yaw = yaw
  assert.ok(walk(1.1) > 3.5)
  advancePowerDoor(s, 0.6, false)
  assert.equal(s.powerSwing, 0)
  s.yaw += Math.PI
  assert.ok(walk(1.8) > 0)
  assert.equal(powerAction(s), 'open')
  assert.ok(usePowerDoor(s))
  assert.equal(s.powerOut, true)
  advancePowerDoor(s, 0.01, true)
  assert.ok(walk(1.24) < -3.5)
  advancePowerDoor(s, 0.01, true)
  assert.equal(s.powerSwing, 0)
})

test('the substation drive meets the mapped gate and clears the transformer pads and truss feet', () => {
  const player = walker(town, {}, true)
  const [x0, z0] = yardDrive[0]
  assert.ok(town.roads.some(([path]) => path.some(([x, z]) => Math.hypot(x - x0, z - z0) < 0.2)))
  const feet = portals.flatMap(([x, z, span]) => [[x - span / 2, z], [x + span / 2, z]])
  for (const line of [yardDrive, yardSpur]) {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1], [a, b] = line[i]
      const count = Math.ceil(Math.hypot(a - x, b - z) * 2)
      for (let j = 0; j <= count; j++) {
        const u = x + (a - x) * j / count, v = z + (b - z) * j / count
        // The two endpoints are the closed vehicle gate and the garage wall.
        if (Math.hypot(u - x0, v - z0) > 0.7 && Math.hypot(u - 486.5, v + 105.5) > 0.45)
          assert.equal(player.start(u, v, 0).error, undefined, `drive blocked at ${u}, ${v}`)
        for (const [tx, tz] of tanks) assert.ok(Math.abs(tx - u) > 7 || Math.abs(tz - v) > 5.5)
        for (const [fx, fz] of feet) assert.ok(Math.hypot(fx - u, fz - v) > 2.3)
      }
    }
  }
})

test('vehicle roads remain free of solid objects along their centrelines up to the substation and school gates', () => {
  const player = walker(town, {}, true)
  for (const [id, [line, width]] of town.roads.entries()) {
    if (width < 2) continue
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1],
        dx = line[i][0] - a,
        dz = line[i][1] - b
      const count = Math.ceil(Math.hypot(dx, dz) / 0.16)
      for (let j = 0; j <= count; j++) {
        const x = a + (dx * j) / count,
          z = b + (dz * j) / count
        const { error } = player.start(x, z, 0)
        if (!error || error === 'Choose a spot inside the outlined area') continue
        if (id === 374 && Math.hypot(x - 377.5, z + 114.5) < 0.75) continue
        // The school's drive meets the shut leaf by its post. Walkers use the gap beside it.
        if (id === 770 && Math.hypot(x - schoolGate[1][0], z - schoolGate[1][1]) < 0.75) continue
        // The gate on Molodyozhnaya was shut in 2019. Walkers use the open wicket at its side.
        if (id === 773 && Math.hypot(x - (driveGate[0][0] + driveGate[1][0]) / 2, z - (driveGate[0][1] + driveGate[1][1]) / 2) < 1.2) continue
        assert.fail(`road ${id} at ${x}, ${z} — ${error}`)
      }
    }
  }
})

test('strips crossing between nodes get distinct levels without lifting distant lanes', () => {
  const height = pavementLevels()
  const junction = [
    [
      [-90.1, -2.7],
      [118.6, 1.7],
    ],
    [
      [33.6, 110.2],
      [33.9, -100.5],
    ],
    [
      [43.1, 6.2],
      [28, -4.3],
    ],
    [
      [4, 8],
      [48, -5],
    ],
  ].map((line) => height(line, 4, 0.07))
  assert.equal(new Set(junction).size, 4)
  assert.equal(junction[0], 0.0705)
  for (const y of junction) assert.ok(Math.abs(y * 1000 - Math.round(y * 1000)) > 0.49)
  assert.ok(junction.every((y) => Math.abs(y - 0.07) < 0.0061))
  assert.equal(
    height(
      [
        [435, -25],
        [441, 90],
      ],
      4,
      0.07,
    ),
    junction[0],
  )
})

import * as THREE from 'three'
import { channels } from '../src/streams.js'
import { graniteField } from '../src/granite.js'
import { cragPlan } from '../src/cragPlan.js'
import {
  marshDepth, marshLevel, marshRing, marshDeck, marshBed, meadowMargin, reedOpening, winterReedHeight,
  joinMarsh, fitRailLake, marshTreeHeight, onSandHeaps, railwayLake,
} from '../src/railMarsh.js'
import { bankClumps } from '../src/marshAlders.js'

test('winter snow covers the near rushes and breaks up the reed bed towards the lake', () => {
  const sample = (z, x = 268) => Array.from({length: 100}, (_, i) => winterReedHeight(x + i / 10, z))
  for (const z of [-102, -105, -106]) assert.ok(sample(z).every(h => h < 0.09))
  const middle = sample(-114)
  assert.ok(middle.filter(h => h < 0.1).length > 40)
  assert.ok(middle.filter(h => h > 0.25).length > 10)
  // From the bridge the band bends west. Keeping the same x here as
  // at the landing used to require a wall of straw across the open ice.
  for (const [z, x] of [[-134, 256], [-150, 249]]) {
    const standing = sample(z, x)
    assert.ok(standing.filter(h => h > .35).length > 55)
    assert.ok(standing.every(h => h >= 0 && h <= .77))
    assert.ok(sample(z).filter(h => h < .1).length > 90)
  }
})

test('the reed bed opens toward the lake between the railways and leaves the crossing clear', () => {
  const { beds, level } = approaches(town,H)
  const player = walker(town, {}, true, level)
  for (const { segments } of beds) {
    for (const {a,b} of segments) {
      for (const {x,z} of [a,b]) assert.ok(meadowMargin(x,z)<0, 'reeds on a track')
    }
  }
  for (let k=0; k<43; k++){
    const x=272-k*.33, z=-111-k
    assert.ok(meadowMargin(x,z)>2)
    assert.ok(reedOpening(x,z))
  }
  for(const [x,z] of [[256.9,-156.8],[246.6,-166.6],[239.4,-177]]) assert.ok(reedOpening(x,z))
  for (const [x,z] of [[278.8,-105.2],[268.8,-103.1],[284.1,-112.7],[258.9,-98.3]]) {
    assert.ok(meadowMargin(x,z)<0)
    assert.deepEqual(player.start(x,z,0),{x,z})
  }
  for(const [x,z] of bankClumps){
    // Measure the actual bent trail at either landing, including the turn to the siding.
    for(let i=46;i<=49;i++){
      const [u,v]=town.route[i-1], [a,b]=town.route[i], dx=a-u, dz=b-v
      const along=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)))
      assert.ok(Math.hypot(x-u-along*dx,z-v-along*dz)>1.15)
    }
    assert.ok(marshDepth(x,z)<0,'alder in open water')
  }
})

test('each railway stair changes height at its own board edge and clears the gravel below', () => {
  const { paths, level } = approaches(town, H)
  const { x, z, angle, length, treads } = paths.find((p) => p.bridge)
  const c = Math.cos(angle),
    s = Math.sin(angle)
  let edge = 0
  for (const t of treads) {
    assert.ok(Math.abs(edge - t.start) < 1e-6)
    edge += t.run
    for (const u of [t.start + 0.005, edge - 0.005]) {
      for (const w of [-0.47, 0, 0.47]) {
        const px = x + c * u - s * w,
          pz = z + s * u + c * w
        assert.ok(Math.abs(level(px, pz) - t.y) < 0.001)
      }
    }
  }
  assert.ok(Math.abs(edge - length) < 0.0001)
  for (let i = 0; i < 6; i++) {
    const px = x + c * (length + i * 0.19),
      pz = z + s * (length + i * 0.19),
      g = H(px, pz)
    assert.ok(Math.abs((marshBed(px, pz, g)?.y ?? g) - g) < 0.02)
  }
})

test('the footbridge Walk view lines up with the step and deck corners in the summer reference', () => {
  const {
    walk: [x, z],
    heading,
    tilt,
    walkFov,
  } = places.find((p) => p.id === 'marsh-bridge')
  const { paths, level } = approaches(town, H)
  const b = paths.find((p) => p.bridge)
  const eye = level(x, z) + 1.77,
    yaw = (heading * Math.PI) / 180
  // Paired left and right corners in the 1231 × 911 photo. The final
  // edge belongs to the deck, just before the west flight drops away.
  const corners = [
    [151, 641, 548, 697],
    [239, 531, 591, 573],
    [308, 437, 628, 473],
    [382, 361, 658, 385],
    [687, 213, 813, 222],
  ]
  const errors = []
  for (const [i, pixels] of corners.entries()) {
    const tread = b.treads[i === 4 ? 22 : i]
    const u = tread.start + (i === 4 ? tread.run : 0)
    for (const w of [-b.width / 2, b.width / 2]) {
      const dx = b.x + Math.cos(b.angle) * u - Math.sin(b.angle) * w - x
      const dz = b.z + Math.sin(b.angle) * u + Math.cos(b.angle) * w - z
      const fwd = dx * Math.sin(yaw) - dz * Math.cos(yaw)
      const right = dx * Math.cos(yaw) + dz * Math.sin(yaw)
      const down = eye - tread.y
      const depth = fwd * Math.cos(tilt) + down * Math.sin(tilt)
      assert.ok(depth > 0)
      const scale = 455.5 / (depth * Math.tan((walkFov * Math.PI) / 360))
      const j = w < 0 ? 0 : 2
      errors.push(
        615.5 + right * scale - pixels[j],
        455.5 + (down * Math.cos(tilt) - fwd * Math.sin(tilt)) * scale - pixels[j + 1],
      )
    }
  }
  const rms = Math.hypot(...errors) / Math.sqrt(errors.length)
  assert.ok(rms < 15, `corner error ${rms.toFixed(2)} px per axis`)
})

import { onMat } from '../src/railMat.js'
test('a single water polygon and submerged floor lead from the railway deck to open water', () => {
  const heights = new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2).slice()
  fitRailLake(heights, town.lakes)
  const ground = sampler(heights)
  const terrain = channels(town, ground, roadIndex(town.roads))
  const joined = town.lakes.map(joinMarsh).filter((l, i) => l !== town.lakes[i])
  assert.equal(joined.length, 1)
  assert.deepEqual(terrain.railLake, joined[0])
  const [[level, ring, holes]] = joined
  assert.equal(level, marshLevel)
  assert.equal(holes.length, 0)
  const triangles = THREE.ShapeUtils.triangulateShape(ring.map(([x, z]) => new THREE.Vector2(x, -z)), [])
  assert.equal(triangles.length, ring.length - 2)
  const player = walker(town, {}, true, (x, z) => terrain.floor(x, z, ground(x, z)))
  // Include the old dry neck and the former southern tip. Check all the
  // way to the north bank, including both arms at the north-west bend.
  for (let z = -108; z > -378; z -= 0.5) {
    const cuts = []
    for (const [i, [x, a]] of ring.entries()) {
      const [u, b] = ring[(i + 1) % ring.length]
      if (a > z !== b > z) cuts.push(x + (z - a) * (u - x) / (b - a))
    }
    cuts.sort((a, b) => a - b)
    assert.ok(cuts.length >= 2 && cuts.length % 2 === 0)
    for (let i = 0; i < cuts.length; i += 2) {
      for (let x = cuts[i] + 0.65; x < cuts[i + 1] - 0.65; x += 0.5) {
        assert.ok(terrain.treeGround(x, z) < level, 'dry lakebed at ' + [x,z])
      }
    }
    // Only the floating mat carries a visitor. Elsewhere the lake is open water.
    const middle = (cuts[0] + cuts[1]) / 2
    if (z > -240 && z % 2 === 0) assert.equal(!!player.start(middle, z, 0).error, !onMat(middle, z, ring), `${middle} ${z}`)
  }
  for (const [line] of town.rails) {
    for (let i = 1; i < line.length; i++) {
      const [x,z] = line[i - 1], [u,v] = line[i]
      for (let t = 0; t < 1; t += 0.01) {
        const a = x + (u - x) * t, b = z + (v - z) * t
        if (a < 155 || a > 325 || b < -420 || b > -95) continue
        assert.ok(Math.abs(terrain.treeGround(a, b) - H(a, b)) < 0.001)
      }
    }
  }
})

test('the pale quarry ridge clears the wetland canopy from the middle of the footbridge', () => {
  const bridge = approaches(town, H).paths.find(p => p.bridge)
  const eye = bridge.treads[10].y + 1.77
  const trees = readFileSync('public/geo/trees.bin')
  const stems = new Uint16Array(trees.buffer, trees.byteOffset, trees.length / 2)
  for (const [x, z] of [[47, -1092], [67, -1088], [139, -1224]]) {
    assert.ok(onSandHeaps(x, z, H))
    const slope = (H(x, z) - eye) / (-104.15 - z)
    // The photos resolve a ridge about two degrees above eye level.
    assert.ok(slope > Math.tan(2 * Math.PI / 180))
    for (let i = 0; i < stems.length; i += 3) {
      const v = stems[i + 1] / 10 - 2800
      if (v > -150 || v < z) continue
      const u = stems[i] / 10 - 2800
      const t = (v + 104.15) / (z + 104.15)
      if (Math.abs(u - (273.6 + (x - 273.6) * t)) > 2.5 || reedOpening(u,v) || onSandHeaps(u,v,H)) continue
      const top = H(u, v) + marshTreeHeight(u, v, (stems[i + 2] & 255) / 10, H)
      assert.ok(top < eye + slope * (-104.15 - v), 'crown above sand at ' + [u,v])
    }
  }
})

test('the railway lake has a wet bed on both sides of the planked bridge, with dry landings', () => {
  const terrain = channels(town, H, roadIndex(town.roads))
  const { paths, level } = approaches(town, H)
  const bridge = paths.find((p) => p.bridge)
  const floor = (x, z) => terrain.floor(x, z, level(x, z))
  const player = walker(town, {}, true, floor)
  assert.equal(bridge.treads.length, 30)
  assert.equal(bridge.treads.filter((t) => t.y === bridge.treads[9].y).length, 20)
  for (const { x, y, z } of bridge.treads) {
    assert.ok(Math.abs(marshDeck(x, z).side) < 0.001)
    assert.deepEqual(player.start(x, z, 0), { x, z })
    assert.equal(floor(x, z), y)
  }
  for (const [x, z] of [
    [273.2, -110],
    [273.9, -101.6],
    [274.2, -98.5],
  ]) {
    assert.ok(marshDepth(x, z) > 1)
    assert.ok(marshLevel - floor(x, z) > 0.1)
    assert.ok(player.start(x, z, 0).error)
    assert.ok(player.start(x, z).offset)
  }
  for (const [x, z] of [town.route[47], town.route[48], [258.9, -98.3], [284.1, -112.7]]) {
    assert.ok(marshDepth(x, z) < 0)
    assert.ok(floor(x, z) > marshLevel)
    assert.deepEqual(player.start(x, z, 0), { x, z })
  }
  for (const [x, z] of marshRing) assert.ok(Math.abs(marshDepth(x, z)) < 0.003)
})

test('open stream beds are below the surface and meet the banks, buried drains leave the lane intact', () => {
  const network = channels(town, H, roadIndex(town.roads))
  // The centreline wholly inside Bogatyrsky Bay no longer creates stream banks.
  // The open seasonal drain opposite Tsentralnaya 6 adds a short reach.
  assert.equal(network.lines.length, 59)
  assert.equal(town.waterways.length, town.streams.length)
  for (const [i, [, covered]] of town.waterways.entries()) {
    assert.equal(
      network.lines.some((r) => r.index === i),
      !covered,
    )
  }
  const bed = (x, z) => network.floor(x, z, H(x, z))
  for (const [x, z] of [
    [344, 2],
    [344.1, 9.47],
    [1325, -62],
    [1438, -56.2],
  ]) {
    const s = network.nearest(x, z)
    assert.ok(s.level - bed(x, z) > 0.16)
    const [dx, dz] = x < 1300 ? [s.width + 0.89, 0] : [0, s.width + 1.1]
    assert.ok(Math.min(bed(x + dx, z + dz), bed(x - dx, z - dz)) > s.level)
  }
  for (const z of [1, 5, 9, 12]) assert.equal(network.nearest(344, z).level, 9.545)
  assert.ok(creekFloor(344.1, 9.47, bed(344.1, 9.47)) > 10.25)
  assert.equal(bed(1449.75, -46.25), H(1449.75, -46.25))
  assert.equal(network.inside(1449.75, -46.25), false)
  assert.equal(bed(353, 5), H(353, 5))
})

test('quarry benches and cliffs stop a walker at the foot and let one drop from the brow', () => {
  // A face 8 m high running east. The low ground lies to the south.
  const ground = (x, z) => (z < -2 ? 8 : 0)
  const face = [1]
  for (let x = -300; x <= 300; x += 60) face.push(x, 0, 80, 0)
  const plan = cragPlan([face], ground)
  assert.ok(plan.columns.length > 12 && plan.columns.every((c) => c.nz > 0.99))
  // Full height along the face. The ends sink into the slope and never rise above it.
  assert.ok(plan.columns.every((c) => (Math.abs(c.x) < 23 ? c.rise === 8 : c.top <= 8.21)))
  const level = (x, z) => plan.level(x, z, ground(x, z))
  assert.ok(Math.abs(level(0, -7.9) - 8) < 0.3 && level(0, 6) === 0)
  for (const start of [-9, 0, 7]) {
    const s = { x: start, z: 9, yaw: 0 }
    const p = walker({ ...town, roads: [], buildings: [] }, s, true, level, () => 0)
    for (let i = 0; i < 4; i++) {
      p.step(0.5, 0, -1, true)
      p.jump()
      p.step(0.9, 0, -1, true)
    }
    p.step(1, 0, 0, false)
    assert.ok(s.z > 0 && p.surface(s.x, s.z) < 0.4, [start, s.z, p.surface(s.x, s.z)])
    // Walking off the edge ends on the ground below.
    Object.assign(s, { x: start, z: -5, yaw: Math.PI })
    const q = walker({ ...town, roads: [], buildings: [] }, s, true, level, () => 0)
    for (let i = 0; i < 40; i++) q.step(0.1, 0, -1, false)
    q.step(1.5, 0, 0, false)
    assert.ok(s.z > 3 && s.jump === 0 && q.surface(s.x, s.z) < 0.4, [start, s.z])
  }
})

test('mapped cliffs and surveyed benches have joints, ledges and fallen blocks clear of the roads', () => {
  const roads = roadIndex(town.roads)
  const plan = cragPlan(town.crags, H, roads.blocked)
  const metres = (kind) => plan.columns.reduce((sum, c) => sum + (c.cut === kind ? c.w : 0), 0)
  assert.ok(metres(1) > 20000 && metres(0) > 3500, [metres(1), metres(0)])
  // Upright joints are irregular and most columns have several beds.
  const widths = new Set(plan.columns.slice(0, 200).map((c) => c.w.toFixed(1)))
  assert.ok(widths.size > 20, widths.size)
  assert.ok(plan.columns.filter((c) => c.beds.length > 1).length > plan.columns.length * 0.7)
  assert.ok(plan.fallen.length > plan.columns.length)
  for (const { x, z, r } of plan.fallen) assert.ok(!roads.blocked(x, z, null, r + 0.35))
  // Within reach, every mapped cliff that still rises 6 m in the survey has a face beside it.
  const missing = town.cliffs.filter((line) => {
    const [x, z] = line[line.length >> 1]
    if (x < -1930 || x > 2140 || z < -2475 || z > 1950) return false
    const around = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => H(x + 9 * Math.cos(i * 0.785), z + 9 * Math.sin(i * 0.785)))
    if (Math.max(...around) - Math.min(...around) < 6) return false
    return !plan.columns.some((c) => Math.hypot(c.x - x, c.z - z) < 24)
  })
  assert.ok(missing.length === 0, JSON.stringify(missing.map((l) => l[l.length >> 1])))
})

test('stone tops agree with ray intersections in the pit and on the forested slope', () => {
  const world = new THREE.Scene()
  const field = graniteField(world, town, H, {}, {}, roadIndex(town.roads), [])
  const ray = new THREE.Raycaster()
  world.updateMatrixWorld()
  assert.ok(town.cliffs.length >= 40)
  let checked = 0
  for (const kind of [0, 1])
    for (const [x, z] of town.outcrops.filter((o) => o[4] === kind && o[3] > 4 && Math.hypot(o[0], o[1]) < 2200).slice(0, 60)) {
      const top = field(x, z, H(x, z))
      if (top < H(x, z) + 0.6) continue
      // The full shapes stand only around the walker.
      field.focus(x, z)
      for (const mesh of field.close) mesh.updateMatrixWorld()
      ray.set(new THREE.Vector3(x, 160, z), new THREE.Vector3(0, -1, 0))
      const [hit] = ray.intersectObjects(field.close)
      assert.ok(Math.abs(hit.point.y - top) < 0.002, [x, z, hit.point.y, top])
      assert.ok(field.near(x, z))
      checked++
    }
  assert.ok(checked > 40, checked)

  for (const [road] of town.roads)
    for (let i = 1; i < road.length; i++) {
      const [x, z] = road[i - 1],
        [a, b] = road[i],
        n = Math.ceil(Math.hypot(x - a, z - b) / 1.5)
      for (let j = 0; j < n; j++) {
        const u = x + ((a - x) * j) / n,
          v = z + ((b - z) * j) / n,
          h = H(u, v)
        assert.equal(field(u, v, h), h)
      }
    }
  assert.deepEqual(walker(town, {}, true).start(873, -2170, 0), { x: 873, z: -2170 })
})

import { bogLake, bogPlan, bogLevel, southShelf, westShelf } from '../src/volkovskoye.js'

test('Maloye Volkovskoye has an open pool, a walkable peat strip and separate water along the trees', () => {
  const grid = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
  const plan = bogPlan(town)
  assert.equal(plan.water.length, 6)
  plan.fit(grid)
  const ground = sampler(grid)
  const player = walker(town, {}, true, ground)
  for (const [x, z] of [
    [1570, -625],
    [1504, -683],
    [1639, -608],
  ]) {
    assert.ok(plan.shore(x, z) < -2)
    assert.ok(ground(x, z) < bogLevel)
    assert.ok(plan.opening(x, z))
    assert.ok(player.start(x, z, 0).error)
  }
  for (const [x, z] of [
    [1568, -550],
    [1530, -630],
    [1616, -613],
  ]) {
    assert.ok(plan.peat(x, z) && plan.shore(x, z) > 3)
    assert.ok(ground(x, z) > bogLevel && ground(x, z) < bogLevel + 0.32)
    assert.deepEqual(player.start(x, z, 0), { x, z })
  }
  const place = places.find((p) => p.id === 'volkovskoye')
  assert.ok(place.render && place.aboutRu)
  for (const [x, z] of [place.walk, southShelf, westShelf]) {
    assert.ok(plan.rock(x, z))
    assert.ok(ground(x, z) > bogLevel + 6)
    assert.deepEqual(player.start(x, z, 0), { x, z })
  }
  for (const [x, z] of [[1325, -610], [1205, 426], ...town.route]) assert.equal(ground(x, z), H(x, z))
})

test('the filled pond is walkable and its two neighbours remain water', () => {
  assert.equal(town.lakes.length, sourceTown.lakes.length - 1)
  assert.equal(eastMap(town), town)
  const withoutOldLake = eastMap({ ...sourceTown, lakes: town.lakes })
  assert.equal(withoutOldLake.roads.length, sourceTown.roads.length)
  assert.equal(withoutOldLake.lakes, town.lakes)
  assert.ok(sourceTown.lakes.some(([, ring]) => ring === town.infill))
  const grid = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
  eastGrade(grid, town)
  const surface = sampler(grid)
  const player = walker(town, {}, true, surface)
  const place = places.find((p) => p.id === 'granite-field')
  assert.deepEqual(place.walk, glade)
  for (const [x, z] of [glade, [1617, 32], [1636, 62], [1654, 60], [1674, 62], [1696, 70], [1713, 76]]) {
    assert.ok(basinDistance(town.infill, x, z) > 12)
    assert.ok(surface(x, z) > H(x, z) + 0.4 && surface(x, z) < 14)
    assert.deepEqual(player.start(x, z, 0), { x, z })
  }
  for (const [x, z] of [
    [1704, 11],
    [1724, -14],
  ]) {
    assert.ok(player.start(x, z, 0).error)
    assert.equal(surface(x, z), H(x, z))
  }
  for (const [x, z] of [[1205, 426], [1585, -531], ...town.route]) assert.equal(surface(x, z), H(x, z))
})

test('the young pine stand occupies a separate dry hollow below a walkable ridge', () => {
  const grid = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
  eastGrade(grid, town)
  const surface = sampler(grid)
  const player = walker(town, {}, true, surface)
  const place = places.find((p) => p.id === 'pine-basin')
  const [x, z] = place.walk
  assert.ok(pineDistance(x, z) > 4)
  assert.ok(pineDistance(1858, 335) < 0)
  assert.equal(basinDistance(town.infill, x, z), -32)
  assert.equal(pineDistance(...glade), -32)
  assert.ok(pineDistance(1800, 454) < 0)
  assert.ok(surface(1686, 452) - surface(x, z) > 20)
  assert.equal(surface(1686, 452), H(1686, 452))
  assert.deepEqual(player.start(x, z, 0), { x, z })
  const roads = { blocked: () => false }
  for (let a = pineTrail[0][1]; a <= pineTrail.at(-1)[1]; a++) {
    const b = trailX(a)
    assert.ok(ridgeOpening(town, roads, b, a))
    assert.deepEqual(player.start(b, a, 0), { x: b, z: a })
    assert.ok(Math.abs(surface(b, a) - surface(trailX(a + 1), a + 1)) < 0.7)
  }
  for (let a = 438; a <= 466; a++) assert.ok(ridgeOpening(town, roads, 1793 - (466 - a) * 0.116, a))
})

test('the branches meet the bank trail and stay clear and walkable through the young pines', () => {
  const grid = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
  eastGrade(grid, town)
  const surface = sampler(grid)
  const player = walker(town, {}, true, surface)
  const roads = { blocked: () => false }
  const end = pineTrail.at(-1)
  assert.ok(pathDistance(...end) < 1)
  const connected = new Set([pinePaths[0][0].join()])
  for (const path of pinePaths) {
    assert.ok(connected.has(path[0].join()))
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1], [u, v] = path[i]
      connected.add(path[i].join())
      const steps = Math.ceil(Math.hypot(u - a, v - b) * 2)
      let last = surface(a, b)
      for (let j = 0; j <= steps; j++) {
        const x = a + (u - a) * j / steps, z = b + (v - b) * j / steps
        assert.ok(pathDistance(x, z) < 1e-6)
        assert.ok(ridgeOpening(town, roads, x, z))
        assert.ok(Math.abs(surface(x, z) - last) < 0.31)
        assert.deepEqual(player.start(x, z, 0), { x, z })
        last = surface(x, z)
      }
    }
  }
  assert.ok(connected.has(places.find((p) => p.id === 'pine-basin').otherWalk.walk.join()))
  // Trees stand inside the ring of the track.
  assert.ok(pathDistance(1774.5, 316) > 6)
  // The hollow is all nature: no car stands in it or in the woods around it.
  assert.ok(parked.every(([x, z]) => pineDistance(x, z) < -30 && Math.hypot(x - 1790, z - 330) > 250))
})

test('the dry strip only occupies part of the filled pond', () => {
  assert.ok(stripDistance(...glade) > 5)
  assert.ok(basinDistance(town.infill, 1652, 92) > 0 && stripDistance(1652, 92) < 0)
})

test('the upper shelf has a view over young woodland without affecting the rest of the forest', () => {
  const grid = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
  eastGrade(grid, town)
  const surface = sampler(grid)
  const [u, v] = places.find((p) => p.id === 'church').pose
  for (const [x, z] of [
    [1560, 420],
    [1569, 413],
  ]) {
    const eye = surface(x, z) + 1.68
    for (let i = 10; i < 90; i++) {
      const t = i / 100
      const a = x + (u - x) * t,
        b = z + (v - z) * t
      const top = surface(a, b) + ridgeHeight(a, b, 18, surface)
      assert.ok(top < eye + (42 - eye) * t, 'tree obscures the dome at ' + [a, b])
    }
  }
  assert.equal(ridgeHeight(1450, 356, 18, surface), 18)
  assert.equal(ridgeHeight(1740, 156, 18, surface), 18)
})

test('the church lookout is clear above the woods and no road climbs to it', () => {
  const grid = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
  eastGrade(grid, town)
  const surface = sampler(grid)
  const player = walker(town, {}, true, surface)
  const spot = places.find((p) => p.id === 'church-ridge')
  const church = places.find((p) => p.id === 'church')
  const [x, z] = spot.walk
  assert.deepEqual(spot.walk, ledge)
  assert.deepEqual(player.start(x, z, 0), { x, z })
  // The survey, with its tree crowns, reaches 36.5 m.
  assert.ok(surface(x, z) > 36.5 && surface(x, z) < 38)
  const [u, v] = church.pose
  assert.ok(Math.hypot(x - u, z - v) > 350)
  const bearing = 270 + (Math.atan2(z - v, x - u) * 180) / Math.PI
  assert.ok(Math.abs(spot.heading - bearing) < 4)
  for (let i = 0; i <= 1; i += 0.005)
    assert.ok(surface(x + (u - x) * i, z + (v - z) * i) < surface(x, z) + 1.55)
  // The nearest road or path keeps to the foot of the hill, or ends on its south shoulder.
  for (const [line] of town.roads)
    for (const [a, b] of line) assert.ok(Math.hypot(a - x, b - z) > 190, [a, b])
  // Nothing stops a walker who pushes through the bushes from the end of that road.
  for (const line of [[[1633.4, 656.2], [1612, 540], [1612, 480], ledge], [[1625, 440], ledge]]) {
    const path = journey(line)
    for (let i = 0; i < path.length; i += 0.5) {
      const [a, b] = path.at(i)
      assert.deepEqual(player.start(a, b, 0), { x: a, z: b })
      assert.ok(Math.abs(surface(...path.at(Math.min(i + 0.5, path.length))) - surface(a, b)) < 0.24, [a, b])
    }
  }
})

test('dense bushes surround the rock and leave only its top and the view of the dome open', () => {
  let seed = 1
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const bushes = []
  plantThicket((x, z) => 0, { rand, bush: (x, z, h) => bushes.push([x, z, h]), birch() {}, tuft() {}, young: [[], [], []], sprouts: [] })
  assert.ok(bushes.length > 1400 && bushes.length < 3600, bushes.length)
  assert.ok(bushes.every(([x, z]) => !onKnoll(x, z)))
  // Every way in from the landward side passes metres of foliage, usually six or more.
  const deep = []
  for (let a = 15; a <= 165; a += 5) {
    const dx = Math.sin(a * Math.PI / 180), dz = -Math.cos(a * Math.PI / 180)
    let touched = 0
    for (let r = 8; r < 24; r += 0.5)
      if (bushes.some(([x, z, h]) => Math.hypot(ledge[0] + dx * r - x, ledge[1] + dz * r - z) < 0.35 * h)) touched++
    assert.ok(touched > 4, [a, touched])
    deep.push(touched / 2)
  }
  assert.ok(deep.reduce((sum, l) => sum + l) / deep.length > 6, deep)
  assert.ok(thicketDistance(1612, 480) > 10 && thicketDistance(1648, 446) < 0)
  const opening = places.find((p) => p.id === 'church-ridge').otherWalk.walk
  assert.ok(thicketDistance(...opening) > 5 && !onKnoll(...opening))
})

test('the forest road follows the mapped course round the foot of the hill between dense verges', () => {
  const [line, width, dirt] = town.roads.find(([l]) => footRoad(l))
  const [source] = sourceTown.roads.find(([l]) => footRoad(l))
  assert.ok(dirt && width === roadWidth)
  // Every mapped point stays where it was, and the eased bends stay close to the map.
  for (const [x, z] of source) assert.ok(line.some(([a, b]) => a === x && b === z))
  const mapped = journey(source)
  for (const [x, z] of line) {
    let near = Infinity
    for (let i = 0; i <= mapped.length; i += 0.5) near = Math.min(near, Math.hypot(mapped.at(i)[0] - x, mapped.at(i)[1] - z))
    assert.ok(near < 5, [x, z, near])
  }
  const lanes = town.roads.filter(([l]) => underHill(l))
  assert.equal(lanes.length, 4)
  assert.ok(lanes.every(([l, , unpaved]) => unpaved && (footRoad(l) || line.some(([x, z]) => l.some(([a, b]) => a === x && b === z)) ||
    lanes.some(([o]) => o !== l && !footRoad(o) && l.at(-1).join() === o.at(-1).join() || o.some((p) => p.join() === l.at(-1).join())))))
  const { walk, otherWalk } = places.find((p) => p.id === 'church-track')
  for (const [x, z] of [walk, otherWalk.walk]) assert.equal(roadIndex([[line, width, dirt, '', false, null]]).underfoot(x, z)?.line, line)
  // The ruts lie nearly level with each other, apart from a natural lean of up to 30 cm on
  // the bend by the lake, and the climb stays walkable.
  let climb = 0
  const leans = []
  for (const p of paces(town, 2)) {
    const across = H(p.x + p.dx * p.half, p.z + p.dz * p.half) - H(p.x - p.dx * p.half, p.z - p.dz * p.half)
    leans.push(Math.abs(across))
    climb = Math.max(climb, Math.abs(H(p.x + p.dz, p.z - p.dx) - H(p.x - p.dz, p.z + p.dx)) / 2)
  }
  assert.ok(climb < 0.24, climb)
  leans.sort((a, b) => a - b)
  assert.ok(leans.at(-1) < 0.31 && leans[Math.floor(leans.length * 0.9)] < 0.15, leans.slice(-5))
  // Foliage closes both sides but never stands in the ruts.
  const plants = { meadow: [], grass: [], flowers: [], trees: [] }, bushes = [], stems = []
  const roads = roadIndex(town.roads)
  plantFoothill(town, () => 0, { plants, roads, tree: (x, z) => stems.push([x, z]), bush: (x, z, h) => bushes.push([x, z, h]), sprouts: [] })
  for (const [x, z, h] of bushes) assert.ok(!roads.blocked(x, z, null, 0.3 + 0.74 * h))
  for (const [x, z] of [...stems, ...plants.trees]) assert.ok(!roads.blocked(x, z, null, 1.4))
  let open = 0, all = 0
  for (const p of paces(town, 6)) {
    if (!p.main) continue
    for (const side of [-1, 1]) {
      all++
      const x = p.x + p.dx * side * 4.6, z = p.z + p.dz * side * 4.6
      if (!bushes.some(([a, b, h]) => Math.hypot(a - x, b - z) < 0.6 * h)) open++
    }
  }
  assert.ok(open < all * 0.12, [open, all])
})

import {
  churchFloor,
  churchPoint,
  memorial,
  porchStart,
  treads,
  stepRise,
  porchLevel,
} from '../src/churchPlan.js'
test('the church columns and apse are solid and the six steps reach the doorway', () => {
  const player = walker(town, {}, true)
  for (const [u, w] of [[-11.05, 1.56], [-11.05, -1.56], [-8.56, 0], [11.98, 0.13], memorial]) {
    const [x, z] = churchPoint(u, w)
    assert.ok(player.start(x, z, 0).error)
  }
  for (let i = 0; i < treads; i++) {
    const [x, z] = churchPoint(porchStart + 0.125 + i * 0.314, 0)
    assert.deepEqual(player.start(x, z, 0), { x, z })
    assert.ok(Math.abs(churchFloor(x, z, H(x, z)) - 26.25 - stepRise * (i + 1)) < 0.001)
  }
  const [x, z] = churchPoint(-9.12, 0)
  assert.deepEqual(player.start(x, z, 0), { x, z })
  assert.ok(Math.abs(churchFloor(x, z, H(x, z)) - 26.25 - porchLevel) < 0.001)
})

import { beachClearing, containerPoint, parkingPost, shoreFringe, shoreOpening } from '../src/shoreAccess.js'
import { highwayTrees } from '../src/kniPlan.js'
import { bankSteps } from '../src/cornerHomes.js'
import { dormId, dormPorch, cornerPoint, cornerBoundaries, cornerHuts, cornerCars } from '../src/crossroads.js'
import { clump } from '../src/beachBank.js'

test('the court faces the wide vehicle gate with separate narrow pedestrian entrances', () => {
  const { nets, fence } = beachPlan(town.beach)
  const player = walker(town, {}, true)
  const bearing = ([x, z]) => (Math.atan2(x + 817.99, -z - 1535.86) * 180 / Math.PI + 360) % 360
  const gate = town.beach.entrance[3]
  const [far, near] = nets[0].map(bearing)
  assert.ok(Math.abs(near - bearing(gate) - 10) < 1.5)
  assert.ok(Math.abs(far - near - 168) < 2)
  for (const p of town.beach.entrance) {
    const half = p === gate ? 2.55 : 1.54
    let ends = 0
    for (const { start, len, angle } of fence) {
      const end = [start[0] + len * Math.cos(angle), start[1] + len * Math.sin(angle)]
      for (const [x, z] of [start, end]) {
        if (Math.hypot(x - p[0], z - p[1]) > 3) continue
        ends++
        assert.ok(Math.abs(Math.hypot(x - p[0], z - p[1]) - half) < 0.01)
        assert.ok(player.start(x, z, 0).error)
        const t = 1 - 0.55 / half
        const a = p[0] + t * (x - p[0]), b = p[1] + t * (z - p[1])
        assert.deepEqual(player.start(a, b, 0), { x: a, z: b })
      }
    }
    assert.equal(ends, 2)
  }
})

test('the granite block stays in place between the volleyball court and the water', () => {
  const [x, z] = shoreBlock.at
  const s = { season: 1 }
  const p = walker(town, s, true, H)
  for (const season of [0, 1, 2, 3]) {
    s.season = season
    assert.ok(p.start(x, z, 0).error)
    assert.equal(p.surface(x, z), H(x, z) + shoreBlock.tops[0])
    assert.deepEqual(p.start(x, z - 1, 0), { x, z: z - 1 })
  }
})

test('the winter hut clears the east view from the ice and the walk along the sand', () => {
  const [x, z] = winterBeach.dressing_room[0]
  const angle = Math.atan2(x + 807.9, -z - 1518.9) * 180 / Math.PI
  assert.ok(angle > 47 && angle < 66)
  const p = walker(town, { mode: 'walk', season: 3 }, true, H)
  for (let i = 0; i <= 80; i++) {
    const u = -808.4 + i * .2
    assert.deepEqual(p.start(u, -1521, 0), { x: u, z: -1521 })
  }
})

test('winter beach huts, fence and benches stay in step with the view from the posts', () => {
  const [x, z] = winterBeach.dressing_room[0]
  const bearing = Math.atan2(x + 817.99, -z - 1535.86) * 180 / Math.PI
  assert.ok(Math.abs(bearing - 125) < 1)
  const s = { mode: 'walk', season: 3, x, z, yaw: 0, pitch: 0 }
  const p = walker(town, s, true, H)
  const open = ([x, z]) => !p.start(x, z, 0).error
  for (const season of [3, 0, 1, 2, 3]) {
    s.season = season
    for (const layout of [town.beach, winterBeach]) {
      const active = (season === 3) === (layout === winterBeach)
      for (const pos of [...layout.dressing_room, ...layout.bench]) assert.equal(open(pos), !active, String(pos))
      for (const [x, z] of layout.bench) assert.equal(p.surface(x, z) > H(x, z) + 0.39, active)
    }
    for (const pos of [...town.beach.entrance, ...eastBeachWalk]) assert.ok(open(pos))
    assert.equal(open([-788.6, -1529.9]), season !== 3)
    assert.equal(open([-784.4, -1547.3]), season === 3)
  }
  // A hut appearing around a walker must allow them to leave once.
  for (const [season, [[x, z]]] of [[1, town.beach.dressing_room], [3, winterBeach.dressing_room]]) {
    p.reset()
    Object.assign(s, { x, z, season: season === 3 ? 1 : 3 })
    p.step(0.1, 0, 0, false)
    s.season = season
    p.step(1.1, 1, 0, false)
    assert.ok(s.x > x + 1.75)
    // Back again they slide round it.
    p.step(1.5, -1, 0, false)
    assert.ok(Math.hypot(s.x - x, s.z - z) > 1.1 && !p.start(s.x, s.z, 0).error)
  }
})

test('seasonal seats and roofs cannot leave a visitor suspended above the sand', () => {
  const s = { mode: 'walk', season: 1, yaw: 0, pitch: 0 }
  const roof = roofField(H)
  const p = walker(town, s, true, H, H, [], roof)
  for (const [season, [[x, z, a = benchAngle(x, z)]]] of [[1, town.beach.bench], [3, winterBeach.bench]]) {
    p.reset()
    Object.assign(s, { season, x: x - Math.sin(a), z: z + Math.cos(a), yaw: -a })
    assert.ok(p.toggleSeat())
    assert.ok(s.seat)
    s.season = season === 3 ? 1 : 3
    p.step(0.1, 0, 0, false)
    assert.ok(!s.seat && !p.start(s.x, s.z, 0).error)
    assert.equal(p.surface(s.x, s.z), H(s.x, s.z))
    assert.ok(!p.toggleSeat())
  }
  const [x, z] = winterBeach.dressing_room[0]
  const top = H(x, z) + 2.24
  roof.face([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u, v]) => [x + u, top, z + v]),
    undefined, true, 0, () => s.season === 3)
  p.reset()
  Object.assign(s, { x, z, season: 3 })
  p.standOnRoof()
  p.step(0.1, 0, 0, false)
  assert.equal(p.surface(x, z), top)
  s.season = 1
  p.step(1, 0, 0, false)
  assert.equal(p.surface(x, z), H(x, z))
  assert.equal(s.jump, 0)
})

test('the winter court opens between the posts and the net returns without trapping a walker', () => {
  const [x, z] = town.beach.beachvolleyball[0]
  const state = { x, z, yaw: 0, season: 3 }
  const player = walker(town, state, true)
  player.reset()
  assert.deepEqual(player.start(x, z, 0), { x, z })
  for (const post of [[-819.81, -1531.83], [-814.99, -1539.77]]) {
    assert.ok(player.start(...post, 0).error)
  }
  assert.ok(player.start(...clump, 0).error)
  assert.ok(player.start(-808, -1511, 0).error)
  // How far in front of the net, which runs askew across the map.
  const [[ax, az], [bx, bz]] = [[-819.81, -1531.83], [-814.99, -1539.77]]
  const past = () => ((state.x - ax) * (az - bz) + (state.z - az) * (bx - ax)) / Math.hypot(bx - ax, bz - az)
  state.season = 1
  assert.ok(player.start(x, z, 0).error)
  player.step(0.6, 1, 0, false)
  assert.ok(past() > 1)
  player.step(1.1, -1, 0, false)
  assert.ok(past() > 0.4 && past() < 0.5)
  state.season = 3
  player.step(1.1, -1, 0, false)
  assert.ok(past() < -1)
})

test('the Priozerskoye corner has a clear four-way crossing and reachable drives on both sides', () => {
  const roads = roadIndex(town.roads)
  const player = walker(town, {}, true)
  const clear = (x, z) => assert.deepEqual(player.start(x, z, 0), { x, z })
  for (const [x, z, a, b] of cornerBoundaries) {
    const n = Math.ceil(Math.hypot(a - x, b - z) * 4)
    for (let i = 0; i <= n; i++) {
      const px = x + (a - x) * i / n
      const pz = z + (b - z) * i / n
      assert.ok(!roads.blocked(px, pz, null, 0.54), [px, pz])
      assert.ok(player.start(px, pz, 0).error)
      assert.ok(!cornerHuts.some(([h]) => h.contains(px, pz, 0.12)))
    }
  }
  for (const [h] of cornerHuts) {
    assert.ok(player.start(h.x, h.z, 0).error)
    for (const p of h.ring) assert.ok(!roads.blocked(...p, null, 0.5))
    for (const [other] of cornerHuts) if (other !== h) assert.ok(!other.overlaps(h, 0.28))
    for (const [x, z] of cornerCars) assert.ok(!h.contains(x, z, 1.5))
  }
  for (let u = -29; u <= 32; u += 0.25) {
    for (const side of [-1, 0, 1]) clear(...cornerPoint(u, 1.2 - u * 0.014 + side * 1.46))
  }
  for (let d = -46; d < 40; d += 0.25) {
    for (const side of [-1, 0, 1]) clear(...cornerPoint(side * 2.67 + Math.max(0, d * 0.021), d))
  }
  for (const d of [-35.4, 32.1])
    for (let u = 3; u < 12; u += 0.25) clear(...cornerPoint(u, d))
})

test('the raised lawn at No. 11 has five walkable steps and a clear approach across the lane', () => {
  const player = walker(town, {}, true, H)
  const sides = id => elevations(town.buildings.find(r => r[0] === id)[1], town.architecture[id].entrances)
  const end = sides(24877938).find(s => s.length < 16 && Math.cos(s.angle) > 0)
  const { x, z, angle } = end
  const c = Math.cos(angle), s = Math.sin(angle)
  const point = (u, w) => [x + u * c - w * s, z + u * s + w * c]
  const at = (u, w) => H(...point(u, w))
  const stairs = landings()
  const heights = []
  bankSteps(at, (u, w, d, y) => {
    const [x, z] = point(u, w)
    stairs.add({ x, z }, angle, 1.74, d, y)
    assert.equal(stairs.height(x, z, H(x, z)), y)
    heights.push(y)
    assert.ok(!player.start(x, z, 0).error)
  })
  assert.equal(heights.length, 6)
  assert.equal(heights.at(-1), heights.at(-2))
  let last = at(9.49, 5.23)
  for (const y of heights.slice(0, -1)) {
    assert.ok(y - last > 0.11 && y - last < 0.19, [last, y])
    last = y
  }
  checkStationLane([point(9.49, 9.4), point(9.49, 1.25), point(-1.6, 1.25)], player, 0.61)
  const lane = audit(town, H).issues.find(([id]) => id === 252)
  assert.ok(lane[4] < 0.15 && lane[6] < 0.1 && lane[8] <= 0.05, JSON.stringify(lane))
  const porch = dormPorch(sides(dormId).find(s => s.length < 16 && s.doors.length))
  const [[a, b], , [p, q]] = porch.ring
  assert.ok(player.start((a + p) / 2, (b + q) / 2, 0).error)
  for (const road of [252, 109, 110, 307]) checkStationLane(town.roads[road][0], player)
})

test('the lake opening stays on the downhill side and the highway trees leave the junction clear', () => {
  assert.ok(shoreOpening(-661, -1404))
  for (const u of [-12, 0, 16]) {
    assert.ok(shoreOpening(...vergePoint(u, 9)))
    assert.ok(!shoreOpening(...vergePoint(u, 9), true))
    assert.ok(shoreOpening(...vergePoint(u, 4.9), true))
    assert.ok(shoreOpening(...vergePoint(u, 19), true))
  }
  assert.ok(!shoreOpening(-641, -1420))
  assert.ok(shoreOpening(-764, -1272))
  assert.ok(!shoreOpening(-805, -1518))
  const roads = roadIndex(town.roads)
  const player = walker(town, {}, true)
  for (const [x, z] of highwayTrees) {
    assert.ok(!roads.blocked(x, z, null, 0.95), [x, z])
  }
  for (const [x, z] of [[-213.2, -335.5], [-189.3, -296.8], [-650, -1413.9]]) {
    assert.deepEqual(player.start(x, z, 0), { x, z })
  }
})

test('Okunovka keeps a continuous turnout, a sloping approach and both gate paths', () => {
  const loop = town.roads.findIndex(([[[x, z]]]) => x === -814.8 && z === -1589.6)
  const climb = town.roads.findIndex(([line]) => line.some(([x, z]) => x === -777.7 && z === -1543.5))
  const { issues } = audit(town, H)
  for (const id of [loop, climb]) {
    const [, , , , edge, , rise, , bump] = issues.find(([k]) => k === id)
    assert.ok(edge <= 0.17 && bump <= 0.06, [id, edge, bump])
    assert.ok(id === climb ? rise >= 0.17 && rise <= 0.21 : rise <= 0.13, [id, rise])
  }
  const lane = journey(town.roads[loop][0])
  for (let i = 0; i <= lane.length; i++) {
    const p = lane.at(i)
    assert.ok(beachClearing(...p), p)
  }
  assert.ok(Math.abs(H(-820, -1582) - H(-828, -1582)) < 0.55)
  const player = walker(town, {}, true)
  for (const p of [containerPoint(town.beach.waste_disposal[0]), parkingPost(town.beach.parking[0])])
    assert.ok(player.start(...p, 0).error)
  assert.ok(beachClearing(...town.beach.parking[0]))
  assert.ok(beachClearing(...town.beach.entrance[3]))
  for (const [x, z] of [town.beach.parking[0], town.beach.entrance[0], town.beach.entrance[3]]) {
    assert.deepEqual(player.start(x, z, 0), { x, z })
  }
})

test('both eastern gates connect to a descending path below the fence', () => {
  const player = walker(town, {}, true)
  for (const i of [1, 2]) {
    const [x, z] = town.beach.entrance[i]
    assert.deepEqual(player.start(x, z, 0), { x, z })
  }
  const path = journey(eastBeachWalk)
  let y = H(...path.at(0))
  for (let i = 0; i < path.length; i += 0.25) {
    const [x, z] = path.at(i)
    assert.ok(sandTrack(x, z) < 0.01 && shoreOpening(x, z))
    assert.deepEqual(player.start(x, z, 0), { x, z })
    const next = H(x, z)
    assert.ok(next - y < 0.025 && y - next < 0.15, [x, z, next - y])
    y = next
  }
  assert.ok(H(...path.at(0)) - y > 7)
})

test('the wooded bank opposite Okunovka stays above water and clear of the road', () => {
  const plants = { trees: [], shrubs: [] }
  const roads = roadIndex(town.roads)
  shoreFringe(town, H, roads, plants)
  const lowBank = plants.trees.filter(([, , , , lift]) => lift < 0)
  assert.ok(lowBank.some(([x, z, , k]) => x < -790 && z > -1300 && k < 0))
  assert.ok(lowBank.some(([x, z, , k]) => x > -720 && z < -1420 && k >= 0))
  for (const [x, z, h] of lowBank) {
    assert.ok(Math.hypot(x + 691, z + 1442.4) >= 5)
    if (shoreOpening(x, z)) assert.ok(z < -1310 && H(x, z) + h < 53)
  }
  assert.ok(plants.trees.length > 100)
  for (const [x, z] of plants.trees) {
    assert.ok(H(x, z) > 43.63 && !roads.blocked(x, z, null, 2.2))
    assert.ok(z > -1483 && z < -1207)
  }
})

import { site } from '../src/allotmentPlan.js'
import {
  novBuildings,
  novSheds,
  workshopRows,
  yardFences,
  yardGrade,
  yardLane,
  yardTracks,
} from '../src/novYards.js'
import { workshops } from '../src/garages.js'

test('Novostroyek outbuildings leave all three lanes and the smaller access tracks clear', () => {
  assert.equal(novSheds.filter((s) => s.mapped).length, 41)
  assert.equal(novBuildings.length, 111)
  const lanes = town.roads.filter(([line]) => yardLane(line))
  assert.equal(lanes.length, 3)
  const network = [...town.roads, ...yardTracks],
    roads = roadIndex(network)
  const player = walker(town, {}, true)
  const fences = yardFences(town)
  assert.ok(fences.length > 25)
  for (const [i, r] of novBuildings.entries()) {
    assert.ok(player.start(r.x, r.z, 0).error)
    for (const other of novBuildings.slice(i + 1)) assert.ok(!r.overlaps(other, 0.8))
    for (const fence of fences) assert.ok(!r.overlaps(fence, 0.8))
    for (const [line, width] of network)
      for (let j = 1; j < line.length; j++) {
        const [x, z] = line[j - 1],
          [a, b] = line[j]
        const len = Math.hypot(a - x, b - z)
        if (Math.hypot(x - r.x, z - r.z) > len + 30) continue
        const strip = site((x + a) / 2, (z + b) / 2, len + width, width, Math.atan2(b - z, a - x))
        assert.ok(!r.overlaps(strip, 0.75), [r.x, r.z, x, z])
      }
  }
  for (const f of fences) {
    assert.ok(player.start(f.x, f.z, 0).error)
    for (let u = -f.w / 2; u <= f.w / 2; u += 0.14) assert.ok(!roads.blocked(...f.point(u, 0), null, 1.2))
  }
  for (const [line, w] of [...lanes, ...yardTracks])
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1],
        dx = line[j][0] - x,
        dz = line[j][1] - z
      const len = Math.hypot(dx, dz)
      for (let a = 0; a <= len; a += 0.5)
        for (const v of [-0.4 * w, 0, 0.4 * w]) {
          const X = x + (dx * a - dz * v) / len,
            Z = z + (dz * a + dx * v) / len
          assert.deepEqual(player.start(X, Z, 0), { x: X, z: Z })
        }
    }
})

test('every reconstructed garage has an unobstructed apron and meets the terrain at its outer edge', () => {
  const grid = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
  eastGrade(grid, town)
  const H = sampler(grid)
  const roads = roadIndex([...town.roads, ...yardTracks])
  const before = grid.slice()
  yardGrade(grid, H, roads)
  for (let i = 0; i < grid.length; i++)
    if (grid[i] !== before[i]) {
      const x = (i % 1401) * 4 - 2800,
        z = Math.floor(i / 1401) * 4 - 2800
      assert.ok(!roads.blocked(x, z, null, 0.46))
      assert.ok(x > 1200 && x < 1464 && z > 6 && z < 390)
    }
  const garages = workshops(H)
  assert.equal(garages.length, workshopRows.length)
  assert.equal(
    garages.reduce((n, row) => n + row.doors.length, 0),
    25,
  )
  const player = walker(town, {}, true, H)
  for (const { at, uv, doors } of garages)
    for (const { height, u, width, length, y } of doors) {
      assert.ok(width >= 2.75)
      for (const t of [-1.19, 0, 1.19]) {
        const base = H(...at(u + t, 0))
        assert.ok(Math.abs(height(t, 0, base) - y) < 0.07)
        for (let v = 0.5; v <= length; v += 0.2) {
          const [x, z] = at(u + t, v)
          assert.deepEqual(player.start(x, z, 0), { x, z })
          const [U, V] = uv(x, z)
          assert.ok(Math.abs(U - u - t) < 1e-6 && Math.abs(V - v) < 1e-6)
        }
        const level = H(...at(u + t, length))
        assert.equal(height(t, length, level), level)
      }
    }
})

import { courtPoint, fountain, fountainCars, pots as courtPots, pastFountain } from '../src/fountainPlan.js'
import { cutThroughs, hatch, spans, onPioneerPaving } from '../src/pioneerGreen.js'

test('the No. 3 shortcut links Ladozhskaya to all four stairs clear of cars and planting', () => {
  const player = walker(town, {}, true, H)
  const paths = cutThroughs.filter(([[x]]) => x < 1280)
  const drive = town.roads.find(([[[x, z]]]) => x === 1196.7 && z === -339.2)[0]
  checkStationLane(drive.slice(0, 5), player, 1.29)
  const lane = town.roads.find(([[[x, z]]]) => x === 1222.2 && z === -410.3)[0]
  checkStationLane(lane, player, 0.32)
  for (const path of paths) {
    checkStationLane(path, player, 0.21)
    for (const [x, z] of path) assert.ok(onPioneerPaving(x, z, 0))
  }
  const [, ring] = town.buildings.find(([id]) => id === 170846912)
  for (const [index] of town.architecture[170846912].entrances) {
    const [x, z] = ring[index]
    assert.ok(paths.some(path => Math.hypot(x - path.at(-1)[0], z - path.at(-1)[1]) < 2.2))
  }
})

test('the fountain, all five bowls and the parked cars are solid and leave the drives open', () => {
  const player = walker(town, {}, true, H)
  for (const [x, z] of [
    fountain,
    ...courtPots.map((p) => courtPoint(...p)),
    ...fountainCars,
    hatch,
  ])
    assert.ok(player.start(x, z, 0).error, [x, z])
  for (const side of [-1, 1]) {
    for (let v = -12.7; v <= 15.5; v += 0.21) {
      const [x, z] = courtPoint(3.8 * side, v)
      assert.deepEqual(player.start(x, z, 0), { x, z })
    }
  }
  const paths = roadIndex([...town.roads, ...cutThroughs.map((line) => [line, 1.19])])
  for (const [x, z] of [...spans, hatch, ...courtPots.map((p) => courtPoint(...p))])
    assert.ok(!paths.blocked(x, z, null, 0.58), [x, z])
  for (const [x, z, a] of fountainCars)
    for (let u = -2.18; u < 2.21; u += 0.21)
      for (const d of [-0.86, 0.86])
        assert.ok(
          !paths.blocked(
            x + Math.cos(a) * u - Math.sin(a) * d,
            z + Math.sin(a) * u + Math.cos(a) * d,
            null,
            0.16,
          ),
          [x, z],
        )
})

test('the path between the planter and the pool is connected at both ends, clear all the way uphill', () => {
  const [line] = town.roads.find(([[[x, z]]]) => x === 1276.3 && z === -142.4)
  assert.equal(line.length, 6)
  assert.deepEqual(line.at(-1), [1256.8, -172.2])
  const route = [line, 1.35, true, '', false, null]
  assert.equal(pastFountain(route), route)
  const player = walker(town, {}, true, H)
  for (const path of [line, ...cutThroughs]) {
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1],
        [c, d] = path[i]
      for (let j = 0; j <= 60; j++) {
        const x = a + ((c - a) * j) / 60,
          z = b + ((d - b) * j) / 60
        assert.deepEqual(player.start(x, z, 0), { x, z })
      }
    }
  }
})

test('Pyaterochka doors block a run, slide clear, protect both tracks and reopen from the shop', () => {
  const [x, z] = market.point(axis, 5.1)
  const s = { x, z, mode: 'walk', yaw: -market.a }
  const player = walker(town, s, false)
  assert.equal(doorAction(s), 'open')
  player.jump()
  player.step(1.5, 0, -1, true)
  assert.ok(shopCoords(s.x, s.z)[1] < doorPlanes[0])
  assert.ok(useDoor(s))
  slideDoor(s, 0.05, false)
  assert.ok(s.doorSlide > 0 && s.doorSlide < 1)
  player.step(0.1, 0, -1, true)
  assert.ok(shopCoords(s.x, s.z)[1] < doorPlanes[0])
  slideDoor(s, 0.7, false)
  assert.equal(s.doorSlide, 1)
  player.reset()
  player.step(1.31, 0, -1, false)
  assert.ok(inShop(s.x, s.z))
  assert.equal(doorAction(s), undefined)
  s.yaw += Math.PI
  assert.equal(doorAction(s), 'close')
  useDoor(s)
  slideDoor(s, 0.1, true)
  assert.equal(s.doorSlide, 0)
  player.step(0.6, 0, -1, false)
  assert.ok(inShop(s.x, s.z))
  assert.ok(useDoor(s))
  slideDoor(s, 0.7, true)
  player.step(1.36, 0, -1, false)
  assert.ok(shopCoords(s.x, s.z)[1] < -4.2)
  for (const d of doorPlanes) {
    ;[s.x, s.z] = market.point(axis, -d)
    s.doorOpen = false
    slideDoor(s, 0.05, false)
    assert.ok(s.doorOpen)
    assert.equal(useDoor(s), false)
  }
  s.mode = 'aerial'
  assert.equal(useDoor(s), false)
})

test('Retail fixtures have solid footprints with through routes along both sides of each row', () => {
  const player = walker(town, { doorSlide: 1, doorOpen: true }, true)
  function clear(u, d) {
    const [x, z] = market.point(u, -d)
    assert.deepEqual(player.start(x, z, 0), { x, z }, [u, d].join(','))
  }
  for (const f of fixtures) assert.ok(player.start(...market.point(f.x, -f.d), 0).error, f.kind)
  for (const u of [
    0.83,
    5.62,
    ...Array.from({ length: 6 }, (_, i) => (shelfX(i) + shelfX(i + 1)) / 2),
    22.71,
  ])
    for (let j = 0; j <= 99; j++) clear(u, 5.13 + j * 0.1)
  for (let k = 0; k < 205; k++) {
    clear(2.22 + k * 0.1, 4.55)
    clear(2.22 + k * 0.1, 14.88)
  }
  for (let j = 0; j < 90; j++) clear(axis, -5.1 + 0.1 * j)
  for (let j = 0; j <= 48; j++) {
    const u = 0.83 + j * 0.1
    for (const d of tillRows) clear(u, d - 1)
    if (u >= axis && u <= 4.95) clear(u, 3.1)
  }
  for (let j = 0; j < 18; j++) clear(4.7, 3 + j * 0.1)
  for (let j = 0; j < 9; j++) clear(0.83 + j * 0.1, 4.07)
  assert.ok(player.start(...market.point(27, -5), 0).error)
})

test('each staffed lane keeps the avatar in the chair and its reach over the counter', () => {
  const group = new THREE.Group()
  const staff = checkoutStaff(group, () => new THREE.Texture(), { label() {} })
  const chairs = fixtures.filter(f => f.kind === 'chair')
  assert.equal(group.children.length, tillRows.length)
  for (const [lane, body] of group.children.entries()) {
    const { x, d, width, depth } = chairs[lane]
    const [cx, cz] = market.point(x, 1 - tillRows[lane])
    const eye = { x: cx, z: cz }
    const pose = (t, at = eye) => {
      staff(at, t)
      const bounds = new THREE.Box3().setFromObject(body)
      assert.ok(bounds.min.x > x - width / 2 && bounds.max.x < x + width / 2)
      assert.ok(bounds.min.z > -d - depth / 2 && bounds.max.z < -tillRows[lane] + 0.46)
      assert.ok(bounds.min.y > 0.17 && bounds.max.y > 1.5 && bounds.max.y < 1.9)
      return bounds.max.z
    }
    const rest = pose(null)
    assert.equal(pose(null, { x: cx + 1, z: cz }), rest, 'reduced motion')
    const next = 3 - scanPhase(3, lane)
    assert.ok(pose(next) > rest + 0.01)
  }
})

test('Pyaterochka sounds stay inside, follow refrigerated cases and pan with each till', () => {
  const at = (u, d, turn = 0) => {
    const [x, z] = market.point(u, -d)
    return { x, z, yaw: turn - market.a, season: 1 }
  }
  const outside = at(axis, doorPlanes[0] - 0.1), lobby = at(axis, -1), shop = at(3.04, 4.5)
  assert.equal(storeLevel(outside), 0)
  assert.ok(storeLevel(lobby) > 0 && storeLevel(lobby) < storeLevel(shop))
  assert.ok(storeLevel(at(6, 15.8)) > storeLevel(shop))
  assert.ok(storeLevel(at(15, 4.5)) > storeLevel(shop))
  assert.ok(natureMap(town)({ ...shop, onRoof: true }).wind > 0)
  for (const [lane, d] of tillRows.entries()) {
    assert.equal(tillMix(outside, lane).level, 0)
    assert.ok(tillMix(at(3, d - 1), lane).level > 10 * tillMix(at(20, d), lane).level)
    assert.ok(tillMix(at(1, d), lane).pan > 0.5)
    assert.ok(tillMix(at(1, d, Math.PI), lane).pan < -0.5)
  }
})

test('checkout chimes fire once per reach for a stationary player without replaying missed scans', () => {
  const sounds = []
  const context = {
    createBuffer(channels, length) {
      const data = Array.from({ length: channels }, () => new Float32Array(length))
      return { getChannelData: i => data[i] }
    },
    createGain: () => ({ gain: {}, connect() {} }),
    createBufferSource: () => ({ playbackRate: {}, connect() {}, start() { sounds.push(this.buffer) } }),
  }
  const [x, z] = market.point(3, -4.5)
  const scan = registerSounds(context, {})
  const tick = time => scan(time, { x, z, yaw: -market.a })
  for (let frame = 0; frame <= 130; frame++) tick(frame / 10)
  assert.equal(new Set(sounds).size, 3)
  tick(40)
  assert.equal(sounds.length, 3)
  const fans = coolerLoop(context)
  for (const samples of [...sounds.map(s => s.getChannelData(0)), fans.getChannelData(0), fans.getChannelData(1)]) {
    let peak = 0
    for (const s of samples) peak = Math.max(peak, Math.abs(s))
    assert.ok(peak > 0.01 && peak < 0.6)
    assert.ok(Math.abs(samples[0] - samples.at(-1)) < 0.01)
  }
})

test('the three tills cross the left side and the gate clears the marked entrance in both directions', () => {
  const tills = fixtures.filter((f) => f.kind === 'checkout')
  assert.equal(tills.length, 3)
  for (const [i, f] of tills.entries()) {
    assert.ok(f.width > 3 * f.depth)
    assert.ok(Math.abs(f.x - 2.85) < 0.31)
    assert.ok(Math.abs(f.d - [5.5, 8, 13.3][i]) < 0.69)
  }
  const opening = (u, d) => gateOpening(...market.point(u, -d))
  assert.equal(opening(axis, 0.62), 0)
  assert.equal(opening(6, 3.1), 0)
  assert.equal(opening(0, 12), 0)
  assert.ok(opening(2.25, 3.1) > 0.2 && opening(2.25, 3.1) < 0.8)
  for (const u of [gate.x - 0.34, gate.x, gate.x + 0.4, gate.x + 1.15]) assert.equal(opening(u, 3.1), 1)
  const player = walker(town, { doorSlide: 1, doorOpen: true }, true)
  for (const d of [gate.near, gate.far]) assert.ok(player.start(...market.point(gate.x, -d), 0).error)
})

import { shedDoor } from '../src/yardDoors.js'
import { yardRoofs } from '../src/yardRoofs.js'

test('shed fronts use plain metal leaves or vertical boards with chipped lower ends', () => {
  for (const width of [0.982, 1.97, 2.87]) {
    for (const timber of [true, false]) {
      const panels = []
      const face = (points, colour, uv, indices = [0, 1, 2, 0, 2, 3]) => {
        assert.equal(uv.length, 2 * points.length)
        assert.ok(points.flat().every(Number.isFinite))
        assert.ok(indices.every((index) => index >= 0 && index < points.length))
        assert.ok(points.every(([x]) => Math.abs(x) <= width * 0.5))
        const [bl, br, tr, tl] = timber ? [points[0], ...points.slice(2)] : points
        assert.equal(bl[0], tl[0])
        assert.equal(br[0], tr[0])
        assert.ok(tl[1] > 1.8 && bl[1] < 0.2)
        panels.push(points)
      }
      // Only axis-aligned hardware and frames. No exposed diagonal braces.
      const frame = { local: (...coords) => coords, box: (...args) => assert.equal(args.length, 7) }
      const batch = timber ? { boards: { face } } : { metal: { face } }
      shedDoor(frame, batch, width, 1.95, 0x75543a, 12, timber)
      if (timber) {
        assert.ok(panels.length >= 6)
        assert.ok(panels.some(([a, b]) => b[1] - a[1] > 0.1))
      } else assert.equal(panels.length, width < 1.55 ? 1 : 2)
    }
  }
})

test('corrugated sheets meet at troughs and face up on both slopes of a shed roof', () => {
  const scene = new THREE.Scene()
  const roofs = yardRoofs()
  const v = (x, y, z) => new THREE.Vector3(x, y, z)
  for (const side of [1, -1]) roofs.cover(v(0, 3, 0), v(3, 3, 0), v(0, 2, 2 * side), 0x898780)
  roofs.finish(scene, { concrete_wall_004: new THREE.Texture() }, { value: new THREE.Vector3() })
  const [roof] = scene.children
  assert.equal(roof.count, 6)
  const { position } = roof.geometry.attributes
  for (let i = 0; i <= 96; i += 8) {
    assert.ok(Math.abs(position.getY(i) - (i % 16 === 0 ? 0 : 0.042)) < 1e-6)
  }
  const matrix = new THREE.Matrix4()
  for (let index = 0; index < roof.count; index++) {
    roof.getMatrixAt(index, matrix)
    assert.ok(matrix.determinant() > 0)
    assert.ok(matrix.elements[5] > 0)
    const start = v(0, 0, 0).applyMatrix4(matrix)
    const end = v(1, 0, 1).applyMatrix4(matrix)
    assert.equal(start.y, 3)
    assert.equal(end.y, 2)
    assert.equal(Math.abs(end.z), 2)
    assert.equal(Math.abs(end.x - start.x), 1)
  }
})

import { eastStore, storeFronts, yieldPost } from '../src/eastStores.js'

test('service lanes leave room at the shop and old apartment entrances', () => {
  const index = roadIndex(town.roads)
  for (const id of [183583307, 183583313, 585774707]) {
    const [, ring] = town.buildings.find(([ref]) => ref === id)
    const wall = journey([...ring, ring[0]])
    for (let d = 0; d < wall.length; d += 0.25) {
      assert.ok(!index.blocked(...wall.at(d), null, 1.5), 'verge at ' + id + ' / ' + d)
    }
  }
})

test('the eastern garage lanes join the existing streets and stay walkable', () => {
  const player = walker(town, {}, true, H)
  const starts = [[1542.7, -86.3], [1549.4, -126.7], [1490, -107.9], [1667.2, -178.2], [1650.4, -201.7]]
  for (const [index, [a, b]] of starts.entries()) {
    const [line] = town.roads.find(([[[x, z]]]) => x === a && z === b)
    const joins = ([x, z]) => town.roads.some(([other]) =>
      other !== line && other.some(([u, v]) => x === u && z === v))
    assert.ok(joins(line[0]))
    if (index < 2) assert.ok(joins(line.at(-1)))
    const route = journey(line)
    for (let d = 0; d < route.length; d += 0.4) {
      const [x, z] = route.at(d)
      assert.deepEqual(player.start(x, z, 0), { x, z }, 'lane blocked at ' + [x, z])
    }
  }
})

test('Novostroyek fork has open approaches to each storage bay and solid poles', () => {
  const player = walker(town, {}, true, H)
  const rows = town.buildings.filter(([id]) => eastStore(id))
  assert.equal(rows.length, 21)
  for (const [id, ring] of rows) {
    for (const { x, z, angle, width, count } of storeFronts(id, ring)) {
      const c = Math.cos(angle)
      const s = Math.sin(angle)
      for (let j = 0; j < count; j++) {
        const u = (width * (j + 0.5)) / count
        for (const v of [0.85, 1.5, 2.15]) {
          const X = x + c * u - s * v
          const Z = z + s * u + c * v
          assert.deepEqual(player.start(X, Z, 0), { x: X, z: Z }, id + ' bay ' + (j + 1))
        }
      }
    }
  }
  assert.ok(player.start(...yieldPost, 0).error)
})

function roofScene({ height = 3, slope = 0, z = 0.55, yaw = 0, floor = () => 0, lakes = [], canopy = false } = {}) {
  const s = { x: 0, z, yaw, season: 0 }
  const p = [[-3, 0], [3, 0], [3, -6], [-3, -6]]
  const roof = roofField(floor)
  roof.face(p.map(([x, z]) => [x, height - z * slope, z]), undefined, !canopy)
  const w = walker({ buildings: canopy ? [] : [[11, p]], lakes }, s, true, floor, floor, [], roof)
  const feet = () => w.surface(s.x, s.z) + s.jump
  return { s, w, feet, roof }
}

test('jump facing a roof, catch it with both hands and stand on its slope without a camera snap', () => {
  const { s, w, feet } = roofScene({ height: 3.55, slope: 0.32 })
  assert.ok(w.start(0, -1).offset)
  w.jump()
  let last = feet(), caught = false, contacts = 0
  for (let i = 0; i < 145; i++) {
    w.step(1 / 120, 0, 0, false, () => contacts++)
    if (w.climbing && !caught) {
      caught = true
      s.yaw = 0.83
      w.jump()
    }
    assert.ok(Math.abs(feet() - last) < 0.08)
    last = feet()
  }
  assert.equal(caught, true)
  assert.equal(s.yaw, 0.83)
  assert.equal(contacts, 1)
  assert.equal(w.onRoof, true)
  assert.ok(s.z < -0.45 && s.z > -0.6)
  s.yaw = 0
  w.step(0.55, 0, -1, false)
  assert.ok(Math.abs(feet() - (3.55 - s.z * 0.32)) < 0.0001)
  const takeoff = feet()
  w.jump()
  w.step(0.4, 0, 0, false)
  assert.ok(Math.abs(feet() - takeoff - 1.48) < 0.001 && !w.onRoof)
  w.step(0.6, 0, 0, false)
  assert.ok(w.onRoof)
  w.step(1, 0, 1, false)
  assert.ok(!w.onRoof && s.z > 0 && feet() > 0)
  w.step(1, 0, 1, false)
  assert.equal(feet(), 0)
  assert.ok(s.z > 3)
})

test('run into a garage, jump from the wall and walk across, including in winter', () => {
  for (const fps of [24, 60, 120]) {
    const { s, w } = roofScene({ height: 2.62, z: 2.5 })
    s.season = 3
    w.step(1, 0, -1, true)
    assert.ok(s.z >= 0.42 && !w.onRoof)
    w.jump()
    for (let i = 0; i < fps; i++) w.step(1 / fps, 0, -1, true)
    assert.ok(w.onRoof && s.z < -1)
    w.reset()
    assert.ok(!w.onRoof && !w.climbing)
  }
})

test('hands cannot reach a high or distant roof, a roof behind the player, or across water', () => {
  for (const options of [{ height: 3.8 }, { z: 0.94 }, { yaw: Math.PI },
    { lakes: [[12, [[-2, 0.1], [2, 0.1], [2, 0.25], [-2, 0.25]], []]] }]) {
    const { w, feet, s } = roofScene(options)
    w.jump()
    w.step(1.4, 0, 0, false)
    assert.equal(feet(), 0)
    assert.ok(!w.climbing && !w.onRoof && s.z > 0)
  }
})

test('land directly from high ground and from a low roof onto another without a pull-up', () => {
  const { w, s, roof, feet } = roofScene({ height: 3, floor: (_, z) => z > 0.2 ? 2.2 : 0 })
  w.jump()
  w.step(0.24, 0, 0, false)
  w.step(0.65, 0, -1, false)
  assert.ok(!w.climbing && w.onRoof && s.z < -1)
  assert.equal(feet(), 3)
  roof.face([[3.6, 2.6, 0], [7, 2.6, 0], [7, 2.6, -6], [3.6, 2.6, -6]])
  w.step(0.51, 1, 0, false)
  w.jump()
  w.step(0.95, 1, 0, false)
  assert.ok(w.onRoof && s.x > 4)
  assert.equal(feet(), 2.6)
})

test('a low canopy requires crouching and defers standing until clear of the edge', () => {
  const { w, s, feet } = roofScene({ height: 1.6, canopy: true })
  w.step(0.5, 0, -1, false)
  assert.ok(s.z >= 0)
  w.step(0.6, 0, -1, false, undefined, true)
  assert.ok(s.z < -0.8)
  w.step(0.4, 0, 0, false)
  assert.equal(eyeHeight(s), 1.1)
  w.jump()
  w.step(0.15, 0, 0, false)
  assert.ok(feet() + eyeHeight(s) < 1.6)
  w.step(0.8, 0, 0, false)
  assert.equal(feet(), 0)
  w.step(1, 0, 1, false)
  assert.ok(s.z > 0)
  assert.equal(eyeHeight(s), 1.77)
})

test('a canopy has head clearance underneath, blocks jumping through, and can be climbed from outside', () => {
  const { w, s, feet } = roofScene({ canopy: true, height: 2.7, z: 1.2 })
  w.step(0.85, 0, -1, false)
  assert.ok(s.z < -1 && feet() === 0)
  w.jump()
  w.step(0.29, 0, 0, false)
  assert.ok(feet() <= 0.84 && !w.climbing)
  w.step(1, 0, 0, false)
  assert.equal(feet(), 0)
  const outside = roofScene({ canopy: true, height: 2.7 })
  outside.w.jump()
  outside.w.step(1, 0, 0, false)
  assert.equal(outside.w.onRoof, true)
})


test('a second pull-up uses the roof underfoot as its takeoff point and cannot be triggered by falling', () => {
  const { w, roof, feet, s } = roofScene({ height: 2.55 })
  roof.face([[-3, 5.82, -1.1], [3, 5.82, -1.1], [3, 5.82, -6], [-3, 5.82, -6]])
  w.jump()
  w.step(1, 0, 0, false)
  assert.equal(feet(), 2.55)
  w.jump()
  w.step(1.2, 0, 0, false)
  assert.equal(feet(), 5.82)
  assert.ok(w.onRoof)
  w.step(0.29, 0, 1, false)
  w.step(1, 0, 0, false)
  assert.ok(s.z > -1.1 && s.z < 0)
  assert.equal(feet(), 2.55)
  w.jump()
  w.step(0.48, 0, 0, false)
  assert.ok(w.climbing)
  w.reset()
  s.z = 2
  w.step(1, 0, 0, false)
  assert.ok(!w.climbing && !w.onRoof && s.z === 2 && feet() === 0)
})

test('a jump cannot carry the player through a thin wall or onto a narrow projecting sliver', () => {
  const roof = roofField(() => 0)
  const s = { x: 0, z: 0.7, yaw: 0 }
  const barrier = [[-3, 0.2], [3, 0.2], [3, 0.1], [-3, 0.1]]
  roof.face([[-3, 3, 0], [3, 3, 0], [3, 3, -2], [-3, 3, -2]])
  const w = walker({ buildings: [[11, barrier]], lakes: [] }, s, true, () => 0, undefined, [], roof)
  w.jump()
  w.step(1.2, 0, -1, false)
  assert.ok(!w.onRoof && s.z > 0.61)
  const ledge = roofScene({ height: 10, z: 1.8 })
  ledge.roof.face([[-3, 3, 1.3], [3, 3, 1.3], [3, 3, 1.1], [-3, 3, 1.1]])
  ledge.w.jump()
  ledge.w.step(1.2, 0, 0, false)
  assert.equal(ledge.feet(), 0)
})


test('a close running jump catches a projecting eave before the head slips underneath', () => {
  for (const z of [0.05, 0.25, 0.5, 0.75, 1.5]) {
    const { w } = roofScene({ height: 3, z, canopy: true })
    w.jump()
    w.step(0.47, 0, -1, true)
    assert.equal(w.climbing, true)
    w.step(0.64, 0, 0, false)
    assert.equal(w.onRoof, true)
  }
})


test('each Pyaterochka product has distinct print artwork, a ticket and a place on a shelf', () => {
  const { slots } = groceryPrint(() => null)
  const catalogue = Object.values(range).flatMap(items => Object.keys(items))
  assert.equal(slots.size, catalogue.length)
  const used = new Set(Object.values(displays).flatMap(levels => levels.flatMap(([, , list]) => list.split(' '))))
  assert.deepEqual(used, new Set(catalogue))
  assert.equal(used.size, 56)
  const occupied = new Set()
  for (const { x, y, wrap, ticket } of slots.values()) {
    assert.ok(x < 1800 || y < 1680, 'last slot reserved for the side print')
    for (const [u, v, w, h] of [wrap, ticket]) {
      assert.ok(u > 0 && v > 0 && u + w < 1 && v + h < 2016 / 2048)
      assert.ok(!occupied.has(u + ',' + v))
      occupied.add(u + ',' + v)
    }
    assert.ok(wrap[1] + wrap[3] < ticket[1])
  }
})

test('Pyaterochka packages face the aisle, stay inside the rack and share instanced meshes', () => {
  const group = new THREE.Group()
  const tickets = []
  const parts = {
    box() {}, cylinder() {}, panel() {}, mark: () => 0, since: () => [], hide() {},
    label(map, x, y, d, w, h, nx, nd, uv) { tickets.push(uv) },
  }
  const shelves = groceryShelves(group, () => new THREE.Texture(), parts)
  const length = 7.44 - 0.106
  for (const [i, type] of ['juice', 'beer', 'sweet', 'snack'].entries())
    shelves.fill(type, i * 2, 0, i ? -1 : 1, 0, length * [1, 2/3, 1, 1/2][i], 0.48)
  shelves.finish()
  assert.ok(group.children.length <= 10)
  assert.ok(tickets.length > 100)
  const { slots } = groceryPrint(() => null)
  const seen = new Set()
  const matrix = new THREE.Matrix4()
  for (const mesh of group.children) {
    assert.ok(mesh.isInstancedMesh)
    const uv = mesh.geometry.getAttribute('printRect')
    assert.equal(uv.count, mesh.count)
    const box = new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position)
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const world = box.clone().applyMatrix4(matrix)
      const rack = 2 * Math.round(matrix.elements[12] / 2)
      assert.ok(world.min.x >= rack - 0.51 && world.max.x <= rack + 0.51, mesh.name)
      assert.ok(world.min.y > 0.47 && world.max.y < 2.22)
      assert.ok(world.min.z > -length / 2 - 0.03 && world.max.z < length / 2 + 0.03)
      seen.add(uv.getX(i) + ',' + uv.getY(i))
    }
  }
  for (const [name, { wrap }] of slots) assert.ok(seen.has(wrap[0] + ',' + wrap[1]), name)
})


import { events, periods, skies, readConditions, shareConditions, loadPreferences, savePreference } from '../src/conditions.js'
import { atmosphere, lightScene, outdoorMaterials } from '../src/atmosphere.js'
import { Color as SkyColor, Vector3 as SkyPosition } from 'three'

test('copied walks reproduce all 192 environments regardless of the recipient’s saved choices', () => {
  const params = new URLSearchParams('season=winter&weather=rain&time=midnight&lang=ru')
  assert.deepEqual(readConditions(params), { season: 3, weather: 'rain', timeOfDay: 'daytime', event: 'none' })
  for (const event of events) for (let season = 0; season < 4; season++) for (const weather of skies) for (const timeOfDay of periods) {
    const choice = { season, weather, timeOfDay, event }
    shareConditions(params, choice)
    assert.deepEqual(readConditions(params, { season: 'winter', weather: 'snow', timeOfDay: 'night', event: 'new-year' }), choice)
    assert.equal(params.has('weather'), false)
    assert.equal(params.get('lang'), 'ru')
  }
  shareConditions(params, readConditions(new URLSearchParams('sky=bad&time=invalid')))
  assert.equal(params.get('season'), 'summer')
  assert.equal(params.get('sky'), 'clear')
  assert.equal(params.get('time'), 'daytime')
  assert.equal(readConditions(new URLSearchParams('sky=overcast')).weather, 'overcast')
})

function settingsBrowser() {
  const store = () => {
    const data = new Map()
    return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)) }
  }
  const location = new URL('https://example.test/Kuznechnoe/?other=1#walk=1,2,3')
  const history = { replaceState(_, title, url) { location.href = url.href } }
  return { localStorage: store(), sessionStorage: store(), location, history }
}

test('only explicit choices are remembered and editing a shared view survives refresh', () => {
  const browser = settingsBrowser()
  const start = { labels: true, season: 1, weather: 'clear', timeOfDay: 'daytime', event: 'none' }
  assert.deepEqual(loadPreferences(browser), start)
  const personal = { labels: false, season: 3, weather: 'snow', timeOfDay: 'night', event: 'new-year' }
  for (const [key, value] of Object.entries(personal)) savePreference(key, value, browser)
  assert.equal(browser.location.search, '?other=1')
  assert.deepEqual(loadPreferences(browser), personal)
  browser.location.search = '?other=1&weather=rain&time=bogus&season=spring'
  assert.deepEqual(loadPreferences(browser), { ...personal, weather: 'rain', season: 0 })
  savePreference('weather', 'mist', browser)
  assert.equal(browser.location.hash, '#walk=1,2,3')
  assert.equal(browser.location.searchParams.get('other'), '1')
  assert.equal(browser.location.searchParams.has('weather'), false)
  assert.deepEqual(loadPreferences(browser), { ...personal, season: 0, weather: 'mist' })
  browser.location.search = ''
  assert.deepEqual(loadPreferences(browser), { ...personal, weather: 'mist' })
  for (const [key, value] of Object.entries(start)) savePreference(key, value, browser)
  assert.deepEqual(loadPreferences(browser), start)
})

test('invalid preferences, disabled storage and standalone tab recovery are safe', () => {
  const browser = settingsBrowser()
  for (const k of ['season', 'weather', 'timeOfDay', 'labels', 'event']) browser.localStorage.setItem('kuznechnoe.' + k, 'bad')
  assert.deepEqual(loadPreferences(browser), { labels: true, season: 1, weather: 'clear', timeOfDay: 'daytime', event: 'none' })
  browser.location.href = 'file:///Friends.html'
  savePreference('season', 0, browser)
  savePreference('labels', false, browser)
  const blocked = { get() { throw new Error('Storage disabled') } }
  Object.defineProperty(browser, 'localStorage', blocked)
  assert.equal(loadPreferences(browser).season, 0)
  assert.equal(loadPreferences(browser).labels, false)
  Object.defineProperty(browser, 'sessionStorage', blocked)
  browser.location.href = 'https://example.test/#map'
  savePreference('timeOfDay', 'morning', browser)
  assert.equal(loadPreferences(browser).timeOfDay, 'morning')
  assert.equal(browser.location.hash, '#map')
  browser.history.replaceState = () => { throw new Error('No history access') }
  assert.doesNotThrow(() => savePreference('season', 2, browser))
})

test('morning and evening reverse the sun direction, mist clears above town and the shop stays dry', () => {
  const uniforms = atmosphere()
  const scene = { fog: { color: new SkyColor() } }
  const sun = { color: new SkyColor() }, ambient = { color: new SkyColor() }
  const camera = { position: new SkyPosition(0, 1.77, 0) }
  const cloudy = {}
  const show = (weather, timeOfDay = 'daytime', view = {}) =>
    lightScene(uniforms, scene, sun, ambient, cloudy, { weather, timeOfDay, ...view }, camera, () => 0)
  // The large map of the lamplight stays off the graphics card until the lamps are lit.
  const sheet = uniforms.streetMap.sheet = {}
  show('clear', 'daytime')
  show('clear', 'morning')
  assert.equal(uniforms.streetMap.value, null)
  assert.ok(uniforms.sunRay.value.x > 0.9)
  show('clear', 'evening')
  assert.equal(uniforms.streetMap.value, sheet)
  assert.ok(uniforms.sunRay.value.x < -0.9)
  show('rain', 'night')
  assert.equal(uniforms.air.value.z, 1)
  assert.equal(uniforms.air.value.w, 1)
  assert.equal(cloudy.value, 1)
  const rainLight = uniforms.daylight.value.b
  show('thunderstorm', 'night')
  assert.equal(uniforms.air.value.z, 1)
  assert.ok(uniforms.daylight.value.b < rainLight)
  const lightning = { x: 840, z: 110, strength: .9 }
  show('thunderstorm', 'night', { lightning })
  assert.ok(uniforms.daylight.value.b > rainLight)
  assert.equal(uniforms.lightning.value.w, .9)
  // The haze alone takes far hills into the sky on foot. Fog would leave them darker than it.
  show('clear', 'night', { mode: 'walk' })
  assert.equal(scene.fog.density, 0)
  show('clear', 'daytime', { mode: 'walk' })
  assert.ok(scene.fog.density > 0)
  show('clear', 'night', { mode: 'aerial', r: 700 })
  assert.ok(scene.fog.density > 0)
  show('mist')
  assert.equal(uniforms.lightning.value.w, 0)
  const near = uniforms.air.value.x
  assert.ok(near > 0.01)
  for (const r of [75, 230, 715, 882, 2100]) {
    show('mist', 'evening', { mode: 'aerial', r })
    const depth = uniforms.air.value.x * r
    assert.ok(Math.exp(-depth * (0.35 + depth)) > 0.6, 'town visible at orbit focus')
  }
  camera.position.y = 500
  show('mist')
  assert.ok(uniforms.air.value.x < near / 5)
  const [x,z] = market.point(axis, -4)
  assert.ok(inShop(x,z))
  camera.position.set(x,1.77,z)
  assert.equal(show('thunderstorm', 'night'), true)
  const beforeFlash = uniforms.daylight.value.clone()
  assert.equal(show('thunderstorm', 'night', { lightning }), true)
  assert.ok(uniforms.daylight.value.equals(beforeFlash))
  assert.equal(show('snow'), true)
  assert.equal(uniforms.air.value.x, 0)
  camera.position.y = 8
  assert.equal(show('snow'), false)
  show('clear')
  assert.equal(cloudy.value, 0)
  assert.equal(uniforms.air.value.length(), 0)
  assert.equal(sun.intensity, 2.72)
  assert.equal(ambient.intensity, 1.38)
})

test('all sixteen Walk presets have a distinct outdoor mix and stay quiet inside', () => {
  const mix = natureMap(town)
  const [x, z] = market.point(axis, -4)
  const balances = new Set()
  for (const season of [0, 1, 2, 3]) {
    for (const timeOfDay of ['morning', 'daytime', 'evening', 'night']) {
      const state = { season, timeOfDay, yaw: 0, weather: 'clear' }
      const outside = mix({ ...state, x: 274, z: -102 })
      const shop = mix({ ...state, x, z })
      for (const name of natureLayers) {
        assert.ok(outside[name] >= 0 && outside[name] <= 1, name)
        assert.equal(shop[name], 0, name)
      }
      balances.add(natureLayers.map((name) => outside[name]).join(','))
      assert.equal(outside.birds > 0, season !== 3 && (timeOfDay !== 'night' || season === 1))
      // One bird that stays awake on a light summer night, far from a chorus.
      if (timeOfDay === 'night') assert.ok(outside.birds < .4 * mix({ ...state, timeOfDay: 'evening', x: 274, z: -102 }).birds || season === 3)
      assert.equal(outside.owl > 0, timeOfDay === 'night' && season !== 3)
      assert.equal(outside.frost > 0, season === 3 && timeOfDay !== 'night')
      assert.equal(outside.leaves > 0, season === 2)
      assert.equal(outside.crickets > 0, season !== 3)
      assert.equal(outside.frogs > 0, season < 2)
    }
  }
  assert.equal(balances.size, 16)
})

test('dawn favours birds and warm evenings bring out crickets and frogs by the reeds', () => {
  const mix = natureMap(town)
  const at = (season, timeOfDay, overrides) =>
    mix({ x: 290, z: -105, yaw: 0, season, timeOfDay, weather: 'clear', ...overrides })
  const spring = at(0, 'evening')
  const summer = at(1, 'evening')
  assert.deepEqual(at(1), at(1, 'daytime'))
  assert.ok(at(0, 'morning').birds > at(0, 'daytime').birds && at(0, 'daytime').birds > spring.birds)
  assert.ok(summer.crickets > at(1, 'daytime').crickets && summer.crickets > spring.crickets)
  assert.ok(spring.frogs > summer.frogs && spring.frogs > at(0, 'daytime').frogs)
  assert.ok(spring.frogsPan < 0 && Math.abs(spring.frogsPan + at(0, 'evening', { yaw: Math.PI }).frogsPan) < 1e-6)
  assert.equal(at(0, 'evening', { x: 1094, z: 211 }).frogs, 0)
  assert.ok(at(1, 'evening', { weather: 'rain' }).crickets < summer.crickets)
  const flakes = at(0, 'evening', { weather: 'snow' })
  assert.equal(flakes.frogs + flakes.crickets, 0)
})

function winterWalk() {
  const s = { mode: 'walk', season: 3, x: 0, z: 0, yaw: 0, pitch: 0 }
  const player = walker({ buildings: [], lakes: [] }, s, true, () => 10)
  const snow = snowPlay(s, player)
  snow.step(0)
  return { s, snow, player }
}

test('a snowball can be set aside until thrown or winter ends and binoculars never throw it', () => {
  const { s, snow } = winterWalk()
  s.pitch = .93
  assert.equal(snow.use(), 'scoop')
  snow.takeInHand('lens')
  assert.ok(s.hasSnowball && !s.snowball)
  assert.equal(heldItem(s), 'lens')
  assert.equal(snow.use(), undefined)
  snow.takeInHand(null)
  assert.ok(!heldItem(s) && s.hasSnowball)
  snow.takeInHand('snowball')
  assert.equal(heldItem(s), 'snowball')
  assert.equal(snow.use(), 'throw')
  assert.ok(!s.hasSnowball && !heldItem(s))
  assert.equal(snow.use(), 'scoop')
  snow.takeInHand('rocket')
  s.season = 1
  snow.step(.1)
  assert.equal(heldItem(s), 'rockets')
  assert.equal(s.hasSnowball, false)
})

test('every pickup replaces the held item and replays the lift, including outside winter', () => {
  const { s, snow } = winterWalk()
  s.pitch = .93
  assert.equal(snow.use(), 'scoop')
  assert.ok(s.snowball)
  snow.takeInHand('rocket')
  assert.ok(s.rocket && !s.snowball && !s.sparkler)
  assert.equal(snow.action(), undefined)
  s.season = 1
  assert.ok(snow.step(.2))
  assert.equal(snow.lift, .2)
  snow.takeInHand('rocket')
  assert.equal(snow.lift, 0)
  assert.ok(s.rocket)
  snow.step(.4)
  assert.equal(snow.step(.05), false)
  snow.takeInHand('sparkler')
  assert.ok(s.sparkler && !s.rocket && !s.snowball)
  assert.ok(snow.lightSparkler({ useSparkler: () => true }))
  snow.takeInHand('rocket')
  assert.ok(s.rocket && !s.sparkler && !s.sparkTime && !s.reaching)
  assert.ok(snow.lift === 0 && snow.release > .23)
})

test('a sparkler spends one on ignition, interpolates separate strokes and burns out', () => {
  const { s, snow, player } = winterWalk()
  const bag = pocket(undefined, () => null)
  Object.assign(s, { sparkler: true, pitch: .93 })
  assert.equal(snow.lightSparkler(bag), false)
  bag.takeSparklers(2)
  assert.equal(snow.use(), undefined)
  assert.ok(snow.lightSparkler(bag))
  snow.step(.2)
  assert.equal(snow.marks.length, 1)
  assert.ok(s.sparkReach > .85)
  s.yaw += .4
  snow.step(.1)
  const first = snow.marks.length
  assert.ok(first > 10)
  snow.releaseSparkler()
  s.yaw += .4
  snow.step(.1)
  assert.equal(snow.marks.length, first)
  snow.lightSparkler(bag)
  snow.step(.1)
  assert.equal(snow.marks.length, first + 1)
  assert.equal(bag.sparklers, 1)
  player.snowBlocked = () => true
  s.yaw += .1
  snow.step(.2)
  assert.equal(snow.marks.length, first + 1)
  player.snowBlocked = () => false
  snow.step(sparkLife)
  assert.ok(!s.reaching && !s.sparkler && !s.sparkTime)
  assert.equal(snow.action(), 'scoop')
  snow.step(markLife)
  assert.equal(snow.marks.length, 0)
})

test('friends draw bounded trails, clear on thaw and can still light sparklers in summer', () => {
  const { s, snow } = winterWalk()
  const friend = { slot: 2, x: 1, z: 0, y: 10, crouch: 0, pitch: 1, yaw: 0, sparkTime: 20, reaching: true, stroke: 2 }
  snow.step(.1, [friend])
  assert.equal(snow.marks.length, 1)
  for (let i = 0; i < 210; i++) {
    friend.yaw = i % 2 ? .6 : 0
    snow.step(.05, [friend])
  }
  assert.equal(snow.marks.length, maxMarks)
  s.season = 1
  s.sparkler = true
  assert.ok(snow.lightSparkler({ useSparkler: () => true }))
  snow.step(.5, [friend])
  assert.equal(snow.marks.length, 0)
  assert.equal(s.sparkTime, sparkLife - .5)
  snow.stowSparkler()
  assert.ok(!s.sparkler && !s.reaching)
})

test('winter trails alternate, skip airborne travel and teleports, and fade for both walkers', () => {
  const { s, snow } = winterWalk()
  const friend = { x: 6, z: 0, yaw: 0, crouch: 0 }
  snow.step(0.1, friend)
  for (let i = 0; i < 17; i++) {
    s.z -= 0.1
    snow.step(0.03, friend)
  }
  assert.equal(snow.prints.length, 2)
  assert.ok(snow.prints[0].x < 0 && snow.prints[1].x > 0)
  s.jump = 1
  s.z -= 1.3
  snow.step(0.2, friend)
  assert.equal(snow.prints.length, 2)
  s.jump = 0
  snow.step(0.15, { ...friend, z: -1 })
  assert.equal(snow.prints.length, 5)
  s.x += 50
  snow.step(0.01)
  assert.equal(snow.prints.length, 5)
  snow.step(printLife)
  assert.equal(snow.prints.length, 0)
})

test('scooping requires accessible snow and clicking again throws a gravity-driven ball', () => {
  const { s, snow, player } = winterWalk()
  assert.equal(snow.use(), undefined)
  s.pitch = 0.93
  s.jump = 0.7
  assert.equal(snow.use(), undefined)
  s.jump = 0
  player.snowBlocked = (x, y, z) => z < -0.5
  assert.equal(snow.use(), undefined)
  player.snowBlocked = () => false
  assert.equal(snow.use(), 'scoop')
  s.pitch = 0
  assert.equal(snow.use(), 'throw')
  assert.equal(s.snowball, false)
  snow.step(0.3)
  assert.equal(snow.balls.length, 1)
  assert.ok(snow.balls[0].y < 11.3 && snow.balls[0].z < -5)
  snow.step(0.4)
  assert.equal(snow.balls.length, 0)
  assert.equal(snow.bursts.length, 1)
  assert.ok(snow.bursts[0].mine)
  snow.step(0.5)
  assert.equal(snow.bursts.length, 0)
  s.pitch = 1
  assert.equal(snow.use(), 'scoop')
  s.season = 1
  snow.step(0.1)
  assert.ok(!s.snowball && !snow.use())
})

test('snowball sounds follow the throwing hand and distinguish powder, walls and coats', () => {
  for (const target of ['powder', 'wall', 'coat', 'snowman']) {
    const { s, player } = winterWalk()
    const events = [], snow = snowPlay(s, player, (kind, p) => events.push({ kind, p }))
    s.pitch = .94
    snow.use()
    s.pitch = 0
    snow.use()
    if (target === 'wall') player.snowBlocked = (x, y, z) => z <= -2
    if (target === 'snowman') snow.men = { struck: ball => ball.z < -2, hit() {} }
    const friends = target === 'coat' ? [{ slot: 2, x: 0, y: 10, z: -3, crouch: 0 }] : []
    snow.step(.7, friends)
    assert.deepEqual(events.map(e => e.kind), ['scoop', 'throw', target === 'snowman' ? 'powder' : target])
    assert.ok(events[2].p.z < -1.5)
    assert.equal(events[2].p.z, snow.bursts[0].z)
    snow.step(.1, friends)
    assert.equal(events.length, 3)
  }
})

test('only the struck walker gets a brief camera kick, leaving aim and movement untouched', () => {
  for (const reduced of [false, true]) {
    const { s, player } = winterWalk()
    const sounds = []
    const snow = snowPlay(s, player, kind => sounds.push(kind), reduced)
    const friend = { slot: 0, x: 0, y: 10, z: -4, yaw: Math.PI, pitch: 0, crouch: 0 }
    const before = { ...s }
    snow.receive(friend, 0)
    snow.step(.17, [friend])
    assert.equal(snow.balls.length, 1)
    assert.equal(snow.kick(), null)
    snow.step(.08, [friend])
    assert.equal(snow.balls.length, 0)
    assert.equal(snow.bursts[0].target, 'local')
    assert.ok(snow.status().hitYou)
    snow.step(.04, [friend])
    if (reduced) assert.equal(snow.kick(), null)
    else {
      const { pitch, roll } = snow.kick()
      assert.ok(pitch > .005 && pitch < .02 && Math.abs(roll) < .012)
    }
    snow.step(.32, [friend])
    assert.equal(snow.kick(), null)
    snow.step(.12)
    assert.equal(snow.status().hitYou, false)
    assert.deepEqual(sounds, ['throw', 'coat'])
    assert.deepEqual(s, before)
  }
})

test('the first walker shields those behind, including in a relayed throw with a host in slot zero', () => {
  const { snow } = winterWalk()
  const first = { slot: 1, x: 0, y: 10, z: -4, crouch: 0 }
  const behind = { ...first, z: -2, slot: 3 }
  const thrower = { ...first, slot: 0, z: -6, yaw: Math.PI, pitch: 0 }
  snow.receive(thrower, 0)
  snow.step(.5, [behind, thrower, first])
  assert.equal(snow.bursts.length, 1)
  assert.equal(snow.bursts[0].target, 1)
  assert.ok(snow.bursts[0].hit && !snow.bursts[0].mine)
  assert.ok(snow.bursts[0].z < -4)
  assert.equal(snow.kick(), null)
  assert.ok(!snow.status().hitYou)
})

test('snowballs catch walkers crossing the flight path, but ignore teleports and ducked heads', () => {
  for (const [offset, crouch, hit] of [[.55, 0, true], [6, 0, false], [.55, .67, false]]) {
    const { snow } = winterWalk()
    snow.takeInHand('snowball')
    assert.equal(snow.use(), 'throw')
    const friend = { slot: 2, y: 10, z: -2.55, crouch }
    snow.step(.1, [{ ...friend, x: -offset }])
    snow.step(.1, [{ ...friend, x: offset }])
    assert.equal(snow.status().hit, hit)
    assert.equal(snow.balls.length, hit ? 0 : 1)
    assert.ok(!snow.status().hitYou && !snow.kick())
  }
})

test('near misses and walls do not shake the camera and leaving winter cancels a hit', () => {
  const { s, snow, player } = winterWalk()
  const from = { x: .62, y: 10, z: -3, yaw: Math.PI, pitch: 0, crouch: 0 }
  snow.receive(from, 1)
  snow.step(.25)
  assert.ok(!snow.status().hitYou && snow.balls.length === 1)
  player.snowBlocked = (x, y, z) => z > -1
  snow.receive({ ...from, x: 0 }, 1)
  snow.step(.25)
  assert.ok(!snow.status().hit && !snow.kick())
  player.snowBlocked = () => false
  snow.receive({ ...from, x: 0 }, 1)
  snow.step(.25)
  assert.ok(snow.status().hitYou)
  s.season = 1
  snow.step(.01)
  assert.ok(!snow.status().hitYou && !snow.kick())
})

test('snowballs burst on walls and friends without changing their position', () => {
  const { s, snow, player } = winterWalk()
  const friend = { x: 0, y: 10, z: -3, yaw: Math.PI, pitch: 0, crouch: 0 }
  const before = { ...s }
  snow.receive(friend)
  snow.step(0.25)
  assert.ok(snow.status().hit)
  assert.deepEqual(s, before)
  player.snowBlocked = (x, y, z) => z >= -1.5
  snow.receive(friend)
  snow.step(0.2)
  assert.equal(snow.balls.length, 0)
  assert.ok(snow.bursts.at(-1).z < -1.3 && !snow.bursts.at(-1).hit)
})

test('winter nights keep a gentle breeze and quieter footsteps in every weather', () => {
  const mix = natureMap(town)
  for (const weather of skies) {
    const state = { x: 1094, z: 211, yaw: 0, season: 3, weather, overcast: weather !== 'clear' }
    const day = mix({ ...state, timeOfDay: 'daytime' })
    const night = mix({ ...state, timeOfDay: 'night' })
    assert.ok(night.wind > 0 && night.wind < day.wind)
    assert.ok(night.snow > 0 && night.snow < day.snow)
    assert.equal(night.frost + night.owl, 0)
    assert.equal(night.rain, day.rain)
  }
})

test('night quiets birds, walls soften rain and winter alone controls snow contacts', () => {
  const mix = natureMap(town)
  const state = { x: 274, z: -102, yaw: 0, season: 1, weather: 'rain', timeOfDay: 'daytime' }
  const wet = mix(state)
  assert.ok(wet.rain > 0 && wet.birds > 0)
  assert.equal(mix({ ...state, timeOfDay: 'night' }).birds, 0)
  const flakes = mix({ ...state, weather: 'snow' })
  assert.equal(flakes.snow, 0)
  assert.equal(flakes.rain, 0)
  assert.ok(flakes.birds > wet.birds)
  assert.equal(mix({ ...state, season: 3 }).snow, 1)
  const storm = mix({ ...state, weather: 'thunderstorm' })
  assert.ok(storm.rain > wet.rain && storm.wind > wet.wind)
  for (const [x,z] of [market.point(axis, -4), shopPoint(rocketStand.x, -3.6),
    stairPoint(0, -flatDepth), stairPoint(halfWidth + 2, -flatDepth - 3)]) {
    for (const weather of ['rain', 'thunderstorm']) {
      const here = { ...state, weather, x, z }
      const inside = mix(here), roof = mix({ ...here, onRoof: true })
      assert.ok(inside.sheltered && !roof.sheltered)
      assert.ok(inside.rain > 0 && inside.rain < roof.rain * .5)
      assert.equal(inside.wind + inside.birds + inside.snow, 0)
    }
  }
})

test('shared lightning has one peak, the same forks and independent sound travel times', () => {
  const state = { x: 0, z: 0, yaw: 0, weather: 'thunderstorm' }
  const guest = { ...state, z: -343 }
  const sent = [], heard = []
  const remote = thunderstorm({ state: guest, reduced: true, send: assert.fail, play: () => heard.push('guest') })
  const host = thunderstorm({ state, random: () => .5, play: () => heard.push('host'),
    send(strike) { sent.push(strike); remote.receive(strike) } })
  const strengths = []
  function advance(frames) {
    for (let i = 0; i < frames; i++) {
      host.step(.05, true)
      remote.step(.05, false)
      if (state.lightning) strengths.push(state.lightning.strength)
    }
  }
  advance(82)
  assert.equal(sent.length, 1)
  assert.equal(guest.lightning, undefined)
  assert.deepEqual(forks(state.lightning), forks(sent[0]))
  assert.ok(forks(sent[0]).length > 1)
  assert.ok(Math.abs(host.delay - remote.delay - 1) < .051)
  advance(35)
  assert.deepEqual(heard, ['guest'])
  assert.equal(state.lightning, null)
  assert.equal(strengths.filter((s, i) => s > (strengths[i - 1] ?? 0) && s > (strengths[i + 1] ?? 0)).length, 1)
  advance(30)
  assert.deepEqual(heard, ['guest', 'host'])
  advance(343)
  assert.equal(sent.length, 2)
  state.weather = guest.weather = 'rain'
  advance(500)
  assert.equal(sent.length, 2)
  assert.equal(host.delay, null)
  assert.equal(state.lightning, null)
  assert.equal(heard.length, 2)
})

test('thunder rolls decay to silence and leave headroom under the weather mix', () => {
  const context = { createBuffer: (_, n) => {
    const data = new Float32Array(n)
    return { getChannelData: () => data }
  } }
  const rms = a => Math.sqrt(a.reduce((sum, s) => sum + s*s, 0) / a.length)
  for (const seed of [0, 2319, 0xffffffff]) {
    const data = thunderSound(context, seed).getChannelData(0)
    assert.equal(Math.abs(data[0]) + Math.abs(data.at(-1)), 0)
    assert.ok(data.every(x => Math.abs(x) <= .16))
    assert.ok(rms(data.subarray(0, 24000)) > .02)
    assert.ok(rms(data.subarray(-24000)) < .006)
  }
})


import { hangLamp, roadsidePosts } from '../src/lampPosts.js'
import { streetLighting, terrainLight, lampField } from '../src/streetLighting.js'

test('every roadside pole has a lens, halo and light on the road, including sloping verges', () => {
  const lights = [], scene = new THREE.Scene(), climate = atmosphere()
  const noop = () => {}
  function frame(x, y, z, angle) {
    const m = new THREE.Matrix4().makeRotationY(-angle).setPosition(x, y, z)
    const local = (...p) => new THREE.Vector3(...p).applyMatrix4(m)
    const lamp = (a, b, size) => hangLamp(lights, noop, local(...a), local(...b), size)
    return { box: noop, local, lamp }
  }
  roadsidePosts(scene, town.roads, H, frame, noop, () => null)
  const posts = scene.children[0]
  // Pionerskaya, Molodyozhnaya and Zelyonaya have their own rows of lamps, tested with each street.
  // Zelyonaya, the lane behind it and the southern road have few lamps on timber poles instead of a row of concrete ones.
  // The views of 2025 show no lamp on the highway between the level crossing and the lake, so 12 went there. The track by the
  // railway and Zaozyornaya lost their concrete rows too. Zaozyornaya has a lamp at its mouth and a few on timber poles.
  // Ladozhskaya has one on a timber pole and three on the dormitory.
  // One old brown post lights the bend by the station, where the views show no other, so two went there.
  // The views of 2019 show old poles, some with a lamp, instead of 14 concrete posts on Novostroyek.
  // On Privokzalnaya the concrete posts repeated its own line of poles. Seven fewer stand in all.
  // Zavodskaya has fifteen lamps on timber poles.
  assert.ok(posts.count + 1 + 2 + pionerskayaLamps.length + molodyozhnayaLamps.length + zelyonayaLamps.length + zaozyornayaLamps.length + 1 + 4 + lampRow.length + lampRowNorth.length + 2 + 14 + 15 + 7 >= 171, posts.count)
  assert.equal(lights.length, posts.count + 1 + 15)
  const { glows, field } = streetLighting(scene, lights, climate)
  // The heads are grouped by neighbourhood. Every lamp has exactly one.
  const heads = scene.children.filter((o) => o.material.userData.streetLens).flatMap((mesh) =>
    Array.from({ length: mesh.count }, (_, i) => {
      const at = new THREE.Matrix4()
      mesh.getMatrixAt(i, at)
      return new THREE.Vector3(0, -.135, 0).applyMatrix4(at)
    }))
  assert.equal(heads.length, lights.length)
  assert.equal(glows.geometry.attributes.position.count, lights.length)
  assert.equal(climate.streetMap.sheet, field.map)
  const terrain = new THREE.BufferGeometry().setFromPoints(lights.map(({ bulb }) => bulb))
  terrainLight(terrain, field)
  // A bank is drawn from the points of its tile, so one list of light does for both. Points of its own get a list of their own.
  const bank = new THREE.BufferGeometry().setAttribute('position', terrain.attributes.position), other = terrain.clone()
  terrainLight(bank, field)
  terrainLight(other, field)
  assert.equal(bank.attributes.streetLight, terrain.attributes.streetLight)
  assert.notEqual(other.attributes.streetLight, terrain.attributes.streetLight)
  assert.deepEqual(other.attributes.streetLight.array, terrain.attributes.streetLight.array)
  const m = new THREE.Matrix4()
  let concrete = 0
  lights.forEach(({ bulb }, i) => {
    if (Math.hypot(bulb.x - bendLamp[0], bulb.z - bendLamp[1]) > 3 && !(Math.abs(works.along(bulb.x, bulb.z)[1]) < 6 && works.along(bulb.x, bulb.z)[0] > 20)) {
      posts.getMatrixAt(concrete++, m)
      const foot = new THREE.Vector3().setFromMatrixPosition(m)
      assert.ok(Math.abs(H(foot.x, foot.z) - foot.y) < .005)
      assert.ok(Math.abs(foot.y + 7.865 - bulb.y) < .001)
    }
    assert.equal(heads.filter((head) => head.distanceTo(bulb) < .001).length, 1)
    assert.ok(new THREE.Vector3().fromBufferAttribute(glows.geometry.attributes.position, i).distanceTo(bulb) < .001)
    assert.ok(terrain.attributes.streetLight.getX(i) > .6)
  })
  assert.equal(concrete, posts.count)
})

test('pavement light covers outlying fixtures, follows the floodlight direction and fades to zero', () => {
  const bulb = new THREE.Vector3(1595.1, 18.2, -48.82)
  const lamp = { bulb, angle: 0, size: .75 }
  const field = lampField([lamp])
  function sample(field, x, z) {
    const { data, width } = field.map.image
    const i = Math.floor(bulb.x + x - field.box.x), j = Math.floor(bulb.z + z - field.box.y)
    return data[2 * (j * width + i)]
  }
  assert.ok(sample(field, 0, 0) > 120)
  assert.ok(sample(field, 0, 6) > sample(field, 0, 9))
  assert.equal(sample(field, 0, 25), 0)
  assert.equal(sample(lampField([lamp, lamp]), 0, 0), 255)
  const flood = lampField([{ ...lamp, flood: true }])
  assert.ok(sample(flood, 9, 0) > 90)
  assert.equal(sample(flood, -9, 0), 0)
})

import {
  counters,
  tentPosts,
  fairDrive,
  shopFront,
  onFairPaving,
  entranceSteps,
  pavingHeight,
} from '../src/fairPlan.js'

test('market stalls leave room for the access drive and a passage between every pair of tables', () => {
  const { level } = approaches(town, H)
  const player = walker(town, {}, true, level)
  const clear = (x, z) => assert.deepEqual(player.start(x, z), { x, z }, 'obstruction at ' + [x, z])
  clear(1286.97, -100.755)
  clear(1291.5, -92.68)
  const [line, w] = town.roads.find(([line]) => fairDrive(line))
  for (let j = 1; j < line.length; j++) {
    const [x, z] = line[j - 1],
      dx = line[j][0] - x,
      dz = line[j][1] - z,
      d = Math.hypot(dx, dz)
    for (let i = 0; i < d; i += 0.2)
      for (const side of [-1, 0, 1]) {
        const t = side * (w / 2 - 0.32)
        clear(x + (dx * i - dz * t) / d, z + (dz * i + dx * t) / d)
      }
  }
  for (const stall of counters) {
    assert.ok(stall.ring.every(([x, z]) => onFairPaving(x, z)))
    for (const [u, v] of [[0, 0], ...tentPosts(stall)]) {
      const [x, z] = stall.point(u, v)
      assert.notDeepEqual(player.start(x, z), { x, z })
    }
    clear(...stall.point(0, 1.12))
  }
  for (const x of [1294.28, 1298.58, 1302.44]) for (let z = -88; z < -81; z += 0.12) clear(x, z)
  for (let x = 1290; x < 1310; x += 0.15) clear(x, -81.88)
  for (const u of [2.45, 20.26]) {
    for (let v = 0.52; v < 6.9; v += 0.15) clear(...shopFront.point(u, v))
  }
  for (const step of entranceSteps)
    assert.equal(level(step.x, step.z), Math.max(step.top, H(step.x, step.z) + pavingHeight))
})


import { stopShelter, stopPole, stopPad, townSign, signLegs } from '../src/entrancePlan.js'
import { blueBooth, press, arcade, seats as shopSeats, doorsAt } from '../src/retailPlan.js'
import { pavilions, breadDoor } from '../src/fairPlan.js'

import {
  centreStop, centrePad, centreLift, centrePole, centreBin, centreRoofs, centreFences, onCentreBay,
  forestStop, forestPad, forestBin, forestPole, centreWalks, centreLinks, centreCrossing, waysideCross,
} from '../src/centrePlan.js'

test('the church pavements link both stops and the crossing with clear, graded walking lines', () => {
  const grid = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
  eastGrade(grid, town)
  const terrain = sampler(grid)
  const shore = lakeApproach(town)
  const floor = (x, z) => localFloor(x, z, shore.height(x, z, terrain(x, z)))
  const player = walker(town, {}, true, floor, terrain)
  for (const { line } of centreWalks) checkStationLane(line, player, 0.48)
  for (const { x, z, dx, dz, size } of centreLinks) {
    for (let t = 0; t < size; t += 0.18) {
      const a = x + dx * t, b = z + dz * t
      const lift = floor(a, b) - terrain(a, b)
      assert.ok(lift > 0.068 && lift < 0.23, 'step or gap at ' + [a, b])
      const slope = terrain(a + dz, b - dx) - terrain(a - dz, b + dx)
      assert.ok(Math.abs(slope) < 0.14, 'bank across pavement at ' + [a, b])
    }
  }
  const at = centreCrossing.point
  checkStationLane([at(0, -5.28), at(0, 5.28)], player, 1.42)
  checkStationLane([[1077.4, 318], [1081.6, 321.2], [1092, 329.26]], player, 1.5)
  for (const u of [-1.6, 0, 1.6]) {
    for (let v = -5.9; v <= 5.9; v += 0.1) {
      const [x, z] = at(u, v)
      assert.ok(Math.abs(floor(x, z) - terrain(x, z) - 0.105) < 0.001, 'raised kerb at ' + [u, v])
    }
  }
  for (const { x, z } of [waysideCross, forestPole, forestBin])
    assert.notDeepEqual(player.start(x, z, 0), { x, z })
})

test('the wayside cross is on the right of the garden turn uphill from the church lane', () => {
  const [lane, width] = town.roads.find(([line]) => bendRoad(line))
  const [[x, z], [X, Z]] = lane
  const dx = X - x, dz = Z - z
  for (const [a, b] of waysideCross.ring) {
    const right = ((b - z) * dx - (a - x) * dz) / Math.hypot(dx, dz)
    assert.ok(right > width / 2 + 1 && Math.hypot(a - x, b - z) < 12)
    assert.ok(onCentreBay(a, b, 0.1))
  }
  const shore = lakeApproach(town)
  const floor = (a, b) => localFloor(a, b, shore.height(a, b, H(a, b)))
  checkStationLane(lane.slice(0, 2), walker(town, {}, true, floor, H), 1.5)
})

import { roadLampSites } from '../src/lampPosts.js'
import { crossingBuildings, vergeRail, spanFeet } from '../src/crossingYard.js'

test('Priozerskoye loop keeps both gravel entrances and the trackside lane clear', () => {
  const [line, width, dirt] = town.roads.find(([[[x, z]]]) => x === 509.2 && z === 764.7)
  assert.equal(width, 4)
  assert.ok(dirt)
  const player = walker(town, {}, true, H)
  checkStationLane(line, player, .72)
  for (const [key, lot] of crossingBuildings) {
    const [, ring] = town.buildings.find(([id]) => id === key)
    for (const [x, z] of lot.ring)
      assert.ok(ring.some(([a, b]) => Math.hypot(a - x, b - z) < .06), 'corner of ' + key)
    assert.ok(player.start(lot.x, lot.z, 0).error)
  }
  for (const { x, z } of [vergeRail, ...spanFeet])
    assert.ok(player.start(x, z, 0).error, 'missing obstacle at ' + [x, z])
  const streets = roadIndex(town.roads)
  const lamps = [...roadLampSites(town.roads)].filter(([x, z]) => x > 500 && x < 550 && z > 750 && z < 797)
  assert.equal(lamps.length, 2)
  for (const [x, z] of lamps) assert.ok(!streets.blocked(x, z, null, .55))
})

import {
  railStop, railSigns, railZebra, stopSign, returnSign, litterBin, plotScreens,
  porch as bendPorch, platformHeight, zebraHeight, bendLift, onBendPaving, bendLamp, bendPriority,
} from '../src/railBendPlan.js'

test('Novostroyek station stops have a clear route and a level crossing between dropped kerbs', () => {
  const [x, z] = railStop.point(0, .85)
  const s = { mode: 'walk', x, z, season: 1, yaw: -railStop.a, pitch: .15 }
  const floor = (x, z) => localFloor(x, z, H(x, z))
  const player = walker(town, s, true, floor, H)
  checkStationLane([
    [695.8, 764.4], [704.8, 759.5], [709.4, 756.8], [716.8, 753.8], [721.1, 752.2],
    [725.4, 751.2], [731, 750.45], [735.4, 749.6], [740, 749.2], [744, 749.1],
    [757.4, 749.2], [757.3, 758.7], [770.7, 760.5], [782, 764.45], [792, 765], [800, 764.35],
  ], player, .52)
  for (const u of [-1.57, 0, 1.57]) {
    for (let v = -5.32; v <= 5.32; v += .08) {
      const [a, b] = railZebra.point(u, v)
      assert.ok(Math.abs(floor(a, b) - H(a, b) - zebraHeight) < .001, 'kerb at ' + [a, b])
      assert.deepEqual(player.start(a, b, 0), { x: a, z: b })
    }
  }
  for (const p of [railStop, stopSign, returnSign, litterBin]) assert.equal(bendLift(p.x, p.z), platformHeight)
  for (const p of [stopSign, returnSign, litterBin, bendPriority, ...railSigns, ...plotScreens, bendPorch])
    assert.ok(player.start(p.x, p.z, 0).error, 'missing obstacle at ' + [p.x, p.z])
  assert.equal(bendLift(739.9, 749), 0)
  assert.equal(bendLift(787, 762.45), 0)
  assert.ok(onBendPaving(787, 762.45, 0))
  assert.ok(player.toggleSeat())
  const [a, b] = railStop.point(0, 10.9)
  assert.ok((s.x - a) * Math.sin(s.yaw) + (s.z - b) * Math.cos(s.yaw) > 10)
  assert.ok(player.toggleSeat())
})

test('lamps leave both station bus platforms and their bays clear', () => {
  let count = 0, near = 0
  for (const [x, z] of roadLampSites(town.roads)) {
    assert.ok(++count < 1000, 'lamp placement must advance along the road')
    if (x > 695 && x < 820 && z > 745 && z < 776) near++
    assert.ok(!onBendPaving(x, z, .09), 'lamp in the stop at ' + [x, z])
  }
  assert.ok(near >= 3)
})

test('the forest-side shelter opens to the pavement and its bench faces the road', () => {
  const [x, z] = forestStop.point(0, 0.85)
  const s = { mode: 'walk', x, z, season: 1, yaw: -forestStop.a, pitch: 0.15 }
  const shore = lakeApproach(town)
  const floor = (x, z) => localFloor(x, z, shore.height(x, z, H(x, z)))
  const player = walker(town, s, true, floor, H)
  checkStationLane([forestStop.point(-7.4, 2.56), forestStop.point(7.4, 2.56)], player, 0.55)
  for (let u = -7.45; u < 7.45; u += 0.05) {
    const [a, b] = forestStop.point(u, 2.56)
    const height = forestPad.contains(a, b) ? centreLift : 0.194
    assert.ok(Math.abs(floor(a, b) - H(a, b) - height) < 0.001)
  }
  assert.ok(player.toggleSeat())
  const [roadX, roadZ] = forestStop.point(0, 10.9)
  assert.ok((s.x - roadX) * Math.sin(s.yaw) + (s.z - roadZ) * Math.cos(s.yaw) > 10)
  assert.ok(player.toggleSeat())
  assert.deepEqual(player.start(s.x, s.z, 0), { x: s.x, z: s.z })
})

test('Kuznechnoe Centre has a clear path across the platform and a usable seat facing the road', () => {
  const grid = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
  eastGrade(grid, town)
  const terrain = sampler(grid)
  const floor = (x, z) => localFloor(x, z, terrain(x, z))
  const [x, z] = centreStop.point(0, 0.85)
  const s = { mode: 'walk', x, z, season: 1, yaw: -centreStop.a, pitch: 0.15 }
  const player = walker(town, s, true, floor, terrain)
  for (const { x, z } of [centrePole, centreBin, ...centreRoofs, ...centreFences])
    assert.notDeepEqual(player.start(x, z, 0), { x, z })
  for (let u = -7; u <= 7; u += 0.2) {
    const [a, b] = centreStop.point(u, 2.55)
    assert.deepEqual(player.start(a, b, 0), { x: a, z: b })
    assert.ok(centrePad.contains(a, b) && onCentreBay(a, b))
    assert.ok(Math.abs(floor(a, b) - terrain(a, b) - centreLift) < 0.001)
  }
  assert.ok(player.toggleSeat())
  const [roadX, roadZ] = centreStop.point(0, 11)
  assert.ok((s.x - roadX) * Math.sin(s.yaw) + (s.z - roadZ) * Math.cos(s.yaw) > 10)
  assert.ok(player.toggleSeat())
  assert.deepEqual(player.start(s.x, s.z, 0), { x: s.x, z: s.z })
})

test('both meadow tracks lead through open gates and the garden fences clear the roofs', () => {
  const player = walker(town, {}, true, H)
  const place = places.find(p => p.id === 'centre-stop')
  const clear = (x, z) => assert.deepEqual(player.start(x, z, 0), { x, z }, 'blocked at ' + [x, z])
  clear(...place.walk)
  clear(...place.otherWalk.walk)
  for (const p of centreRoofs) {
    assert.ok(centreFences.every(fence => !fence.overlaps(p, 0.1)))
    assert.ok(centreRoofs.every(other => other === p || !other.overlaps(p, 0.1)))
  }
  const [x, z] = place.walk
  for (let u = 0; u < 43; u += 0.15) clear(x + u, z + 0.58 * u + 0.6 * Math.sin(u * 0.18))
  for (let v = 0; v < 31; v += 0.15) clear(x + 0.326 * v - Math.sin(v * 0.21), z + v)
})

test('Rovnoye has a clear platform, three signposts and a walkable opening to the bench', () => {
  const { level } = approaches(town, H)
  const player = walker(town, {}, true, level)
  const blocked = (x, z) => assert.notDeepEqual(player.start(x, z), { x, z })
  const clear = (x, z) => assert.deepEqual(player.start(x, z), { x, z })
  blocked(stopPole.x, stopPole.z)
  for (const u of signLegs) blocked(...townSign.point(u, 0))
  for (const s of [-1, 1]) {
    clear(...townSign.point(1.37 * s, 0))
    blocked(...stopShelter.point(1.88 * s, 0))
  }
  blocked(...stopShelter.point(0, -0.31))
  for (let v = 0.59; v < 3.54; v += 0.19) {
    const [x, z] = stopShelter.point(0, v)
    clear(x, z)
    assert.ok(stopPad.contains(x, z))
    assert.ok(Math.abs(localFloor(x, z, level(x, z)) - H(x, z) - 0.173) < 0.001)
  }
  for (let i = 0; i <= 40; i++) clear(1559.2 - i * 0.0125, -65.2 + i * 0.2225)
})
test('Yubileynaya 1 and the facing kiosks share shopfronts, clear paths and stepped entrances', () => {
  const { level } = approaches(town, H)
  const player = walker(town, {}, true, level)
  for (const { x, z } of [...pavilions, press, blueBooth, breadDoor, ...shopSeats]) {
    assert.notDeepEqual(player.start(x, z), { x, z })
  }
  const clear = (x, z) => assert.deepEqual(player.start(x, z), { x, z }, 'obstruction at ' + [x, z])
  for (const u of doorsAt) {
    for (let j = 0; j < 5; j++) {
      const [x, z] = arcade.point(u, 1.432 + j * 0.344)
      clear(x, z)
      assert.ok(Math.abs(level(x, z) - (17.024 - 0.15 * j)) < 0.001)
    }
    for (let v = 3.45; v < 26; v += 0.13) clear(...arcade.point(u, v))
  }
  for (let u = 23.9; u < 44; u += 0.1) clear(...arcade.point(u, 15.37))
  for (const f of pavilions) clear(...f.point(0, f.d / 2 + 1.53))
})


import {
  pondRoad, northTrack, southTrack, pondPaths, pondHuts, pondFences, findPond,
} from '../src/forestPondPlan.js'

test('leaves fall in autumn and in no other season', () => {
  const scene = new THREE.Scene(), shade = treeShade()
  const base = new THREE.Float32BufferAttribute([1166, 28, 134, 11], 4)
  const species = new THREE.Float32BufferAttribute([4, 0.3, 0.5, 0.7], 4)
  const season = { value: new THREE.Vector3() }, breeze = { value: 1 }
  const camera = new THREE.PerspectiveCamera()
  const plants = wildPlants(scene, new Map(), season, { value: 0 }, breeze, true, null)
  const autumn = driftingLeaves(scene, shade, { base, species }, { season, breeze, treeEye: { value: camera.position } })
  shade.index(base, species, autumn)
  const falling = scene.getObjectByName('autumn leaves')
  function visit(x) {
    camera.position.set(x, 30, 133)
    shade.update(camera.position, plants(camera))
    return falling.visible
  }
  assert.ok(!visit(1167.99))
  season.value.y = 1
  assert.ok(visit(1168.01))
  for (const muted of [[0, 0, 1], [1, 0, 0], [0, 0, 0]]) {
    season.value.set(...muted)
    assert.ok(!visit(1168.01))
  }
})

test('pond banks, swimming, floating leaves and winter ice share the same waterline', () => {
  const pond = findPond(town.lakes), lake = railwayLake(town.lakes)
  assert.ok(pond[1].length > findPond(sourceTown.lakes)[1].length)
  const wet = waterField(town.lakes)
  const plan = channels(town, H, roadIndex(town.roads))
  assert.equal(wet(1984, 169), null)
  assert.ok(plan.shoreHeight(1984, 169) > pond[0])
  for (const area of [pond, lake]) {
    const pads = lilyBeds(area, area === pond)
    assert.ok(pads.some(p => p.flower))
    for (const { x, z, r } of pads) {
      for (const [dx, dz] of [[0, r], [0, -r], [r, 0], [-r, 0]])
        assert.equal(wet(x + dx, z + dz)?.level, area[0])
    }
  }
  const scene = new THREE.Scene(), season = { value: new THREE.Vector3() }
  const show = waterLilies(scene, season, { value: 0 }, pond, lake)
  show(1166, 133)
  assert.ok(scene.children.every(m => !m.visible && !m.geometry.index))
  for (const [x, z, level] of [[1984, 169, pond[0]], [274, -104, lake[0]]]) {
    season.value.z = 0
    show(x, z)
    const active = scene.children.filter(m => m.visible)
    assert.equal(active.length, 1)
    const [{ geometry, position }] = active
    assert.equal(position.y, level)
    assert.ok(geometry.attributes.position.array.every(Number.isFinite))
    assert.ok(geometry.index.array.every(i => i < geometry.attributes.position.count))
    season.value.z = 1
    show(x, z)
    assert.ok(scene.children.every(m => !m.visible))
  }
})

test('forest pond tracks connect the two marked bends and keep every garden path open', () => {
  const p = walker(town, {}, true, H)
  assert.ok(findPond(town.lakes))
  for (const line of [pondRoad, northTrack, southTrack]) {
    assert.ok(town.roads.some(([road, , dirt]) => road === line && dirt))
  }
  const place = places.find(({ id }) => id === 'forest-pond')
  for (const { walk: [x, z] } of [place, place.otherWalk]) assert.deepEqual(p.start(x, z, 0), { x, z })
  for (const { x, z } of [...pondHuts, ...pondFences]) assert.ok(p.start(x, z, 0).error)
  // The far end of the through road continues outside the walkable map.
  for (const line of [pondRoad, northTrack.slice(0, -1), southTrack, ...pondPaths]) {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1], [u, v] = line[i]
      const steps = Math.ceil(2 * Math.hypot(u - a, v - b))
      for (let j = 0; j <= steps; j++) {
        const x = a + (u - a) * j / steps, z = b + (v - b) * j / steps
        assert.deepEqual(p.start(x, z, 0), { x, z })
      }
    }
  }
})

test('walking past the pond and down the southern climb returns to the granite bend', () => {
  const s = { mode: 'walk', season: 1, x: northTrack[0][0], z: northTrack[0][1], yaw: 0, pitch: 0 }
  const p = walker(town, s, true, H)
  p.reset()
  const loop = [
    ...northTrack.slice(1, 5), ...pondPaths[0].slice(1),
    ...southTrack.slice(0, 8).reverse(), ...pondRoad.slice(8, 12).reverse(),
  ]
  for (const [x, z] of loop) {
    for (let step = 0; step < 260 && Math.hypot(s.x - x, s.z - z) > 0.48; step++) {
      s.yaw = Math.atan2(s.x - x, s.z - z)
      p.step(0.05, 0, -1, true)
      assert.ok(!s.swimming)
    }
    assert.ok(Math.hypot(s.x - x, s.z - z) <= 0.48, `Stopped at ${s.x},${s.z} before ${x},${z}`)
  }
})

import { mast as radioTower, footings, blueStop, platform as outboundPad, platformLift,
  radioHut, brickHouse, workshop, stacks, mastClearing, truckWarning, blueMarker } from '../src/mastPlan.js'

test('both posts sit beyond the walkable shoulder on the way to the mast', () => {
  const player = walker(town, {}, true, H)
  for (const p of [blueMarker, truckWarning]) {
    assert.ok(player.start(...p, 0).error)
    assert.ok(!roadIndex(town.roads).blocked(...p, null, 2))
  }
  checkStationLane([[1647, -53.36], [1664, -53.24], [1679.3, -53.2], [1691, -53.65]], player, 0.64)
})

test('The blue shelter has a raised platform, three solid walls and an open street side', () => {
  const { level } = approaches(town, H)
  const player = walker(town, {}, true, level)
  for (const [u, v] of [[0, -.935], [-2.59, 0], [2.59, 0], [0, -.52]]) {
    const [x, z] = blueStop.point(u, v)
    assert.notDeepEqual(player.start(x, z), { x, z })
  }
  for (const u of [-1.85, 0, 1.85]) {
    for (let v = .24; v < 4.5; v += .14) {
      const [x, z] = blueStop.point(u, v)
      assert.deepEqual(player.start(x, z), { x, z })
      const rise = outboundPad.contains(x, z) ? platformLift : 0
      assert.ok(Math.abs(localFloor(x, z, level(x, z)) - H(x, z) - rise) < .001)
    }
  }
})

test('The four mast piers block movement individually and the centre stays walkable', () => {
  const { level } = approaches(town, H)
  const player = walker(town, {}, true, level)
  assert.equal(footings.length, 4)
  for (const { x, z, ring } of [...footings, radioHut, brickHouse, workshop, ...stacks]) {
    assert.notDeepEqual(player.start(x, z), { x, z })
    for (const [a, b] of ring) assert.ok(mastClearing(a, b))
  }
  for (let i = -4; i < 4; i += .15) {
    for (const [x, z] of [radioTower.point(0, i), radioTower.point(i, 0)]) {
      assert.deepEqual(player.start(x, z), { x, z })
    }
  }
})


import { doorX, sill, rise, stair, sunAction, swingSunDoors, useSunDoor, rocketStand } from '../src/sunPlan.js'
import { sunRoom } from '../src/sunInterior.js'

test('both Solnishko rooms keep floors and trim behind the exterior brick', () => {
  for (const upper of [false, true]) {
    const boxes = [], floors = []
    sunRoom({
      box: (...args) => boxes.push(args),
      panel: (_, corners) => floors.push(corners),
    }, () => {}, null, upper)
    for (const [x, , d, w, , length] of boxes) {
      assert.ok(x - w / 2 >= 0.04 && x + w / 2 <= 11.96, 'side wall clearance')
      assert.ok(d - length / 2 >= 0.04 && d + length / 2 <= 8.61, 'front and rear clearance')
    }
    const spansDoor = boxes.some(([x, y, d, w, h]) =>
      d < 0.2 && Math.abs(x - doorX) < w / 2 && Math.abs(y - 1.5) < h / 2)
    assert.equal(spansDoor, upper)
    const right = floors.find((face) => face[0][0] === stair.wall)
    assert.equal(right[0][2], 0, 'floor still meets the threshold')
    assert.equal(right[2][2], upper ? stair.start : 8.59)
  }
})

function solnishko() {
  const [x, z] = shopPoint(doorX, 2.6)
  const s = { mode: 'walk', x, z, yaw: -shopAngle, season: 3 }
  const player = walker(town, s, true, (x, z) => courtFloor(x, z, H(x, z)))
  const move = (right, forward) => {
    const metres = Math.hypot(right, forward)
    player.step(metres / 3.8, right / metres, -forward / metres, false)
    player.step(0.55, 0, 0, false)
  }
  const here = () => {
    const [u, w] = shopLocal(s.x, s.z)
    return [u, -w, player.surface(s.x, s.z)]
  }
  const press = (action) => {
    assert.equal(sunAction(s), action)
    assert.ok(useSunDoor(s))
    assert.ok(swingSunDoors(s, 0.63, false))
  }
  return { s, player, move, here, press }
}

test('Solnishko has a separate door, a clear threshold and a safe swing in either direction', () => {
  const { s, move, here, press } = solnishko()
  move(0, 3.5)
  assert.ok(here()[1] < -0.325)
  s.doorOpen = true
  s.doorSlide = 1
  press('open')
  move(0, 0.65)
  assert.equal(sunAction(s), undefined)
  assert.equal(here()[2], sill)
  move(0, 1.6)
  s.yaw += Math.PI
  press('close')
  assert.equal(s.doorSlide, 1)
  move(0, 2.45)
  assert.ok(here()[1] > 0.325)
  press('open')
  assert.equal(s.sunOut, true)
  move(0, 2.8)
  assert.ok(here()[1] < -2.3)
})

test('Only the return flight reaches the upper room and walking downstairs restores the ground floor', () => {
  const { s, move, here, press, player } = solnishko()
  press('open')
  move(0, 5)
  const ground = here()
  move(-1.3, 0)
  move(0, 3)
  assert.ok(here()[1] < stair.start && !s.sunUpper)
  move(0, -0.8)
  move(1.3, 0)
  move(0, 2.8)
  const midway = here()
  assert.ok(midway[2] > sill + 0.5 && midway[2] < sill + rise / 2)
  move(-1.25, 0)
  assert.ok(here()[0] > stair.divider)
  move(0.2, 0)
  move(0, 7.45 - here()[1])
  assert.equal(here()[2], sill + rise / 2)
  move(8.63 - here()[0], 0)
  assert.equal(s.sunUpper, true)
  move(0, ground[1] - here()[1])
  move(ground[0] - here()[0], 0)
  assert.ok(Math.abs(here()[2] - ground[2] - rise) < 0.001)
  assert.equal(sunAction(s), undefined)
  player.jump()
  player.step(0.32, 0, 0, false)
  assert.ok(s.jump < 0.77)
  player.step(1, 0, 0, false)
  move(0, 3)
  assert.ok(here()[1] < stair.start && s.sunUpper)
  move(0, -0.77)
  move(8.63 - here()[0], 0)
  move(0, 7.45 - here()[1])
  move(doorX - here()[0], 0)
  move(0, -10)
  assert.ok(!s.sunUpper && here()[1] < -2.4 && !s.jump)
})

test('The counter hatch opens from both sides. The freezer, clerk and glass case stay solid', () => {
  const { s, move, here, press, player } = solnishko()
  press('open')
  move(0, 5)
  const blocked = (u, d) => Boolean(player.start(...shopPoint(u, -d), 0).error)
  assert.ok(blocked(4.27, 0.86) && blocked(4.96, 6.25) && blocked(2.85, 5.5))
  assert.ok(blocked(6.65, 5.4))
  move(-3.28, 0)
  move(0, 1.56)
  press('raise')
  assert.ok(!blocked(6.65, 5.4))
  move(0, 1.39)
  assert.equal(sunAction(s), undefined)
  move(0, 1.48)
  s.yaw += Math.PI
  press('lower')
  assert.ok(blocked(6.65, 5.4))
  press('raise')
  move(0, 2.82)
  assert.ok(here()[1] < 4.34)
  assert.equal(s.sunSwing, 1)
  const mix = natureMap(town)(s)
  assert.equal(mix.snow + mix.birds + mix.wind, 0)
})

import { fireworks, nearbyThing, readDrop, readRocket, ascent, lifetime, fuseTime } from '../src/fireworks.js'
import { gate as schoolGate } from '../src/schoolFrontPlan.js'

test('aiming at either half of the free pack selects what goes straight into your hand', () => {
  for (const u of [4.1, 5, 5.8]) {
    const d = 3.32
    const [x, z] = shopPoint(u, -d)
    for (const [offset, kind] of [[-.224, 'rockets'], [.224, 'sparklers']]) {
      const yaw = -shopAngle - Math.atan2(rocketStand.x + offset - u, rocketStand.d - d)
      const s = { mode: 'walk', x, z, yaw, sunUpper: true }
      assert.equal(sunAction(s), kind)
      assert.ok(!useSunDoor(s))
      assert.notEqual(sunAction({ ...s, sunUpper: false }), kind)
      assert.notEqual(sunAction({ ...s, yaw: yaw + Math.PI }), kind)
    }
  }
})

test('the upstairs counter offers repeatable six-packs, and storage survives a reload', () => {
  const [x, z] = shopPoint(rocketStand.x, -3.6)
  const s = { mode: 'walk', x, z, yaw: -shopAngle, sunUpper: true }
  assert.equal(sunAction(s), 'rockets')
  assert.ok(!useSunDoor(s))
  assert.notEqual(sunAction({ ...s, yaw: s.yaw + Math.PI }), 'rockets')
  assert.notEqual(sunAction({ ...s, sunUpper: false }), 'rockets')
  let saved
  const storage = () => ({ getItem: () => saved, setItem: (_, text) => { saved = text } })
  const bag = pocket(undefined, storage)
  bag.takeRockets(rocketStand.pack)
  bag.takeRockets(rocketStand.pack)
  assert.equal(bag.rockets, 12)
  // Older saves could lock items away in Storage. They are simply yours again.
  saved = JSON.stringify({ ...JSON.parse(saved), stored: ['rockets', 'lens'] })
  const reloaded = pocket(undefined, storage)
  assert.ok(reloaded.useRocket())
  assert.ok(!('stored' in reloaded.state()))
  assert.equal(pocket(undefined, storage).rockets, 11)
  reloaded.takeSparklers(rocketStand.pack)
  assert.ok(reloaded.useSparkler())
  assert.equal(pocket(undefined, storage).sparklers, 5)
})

test('only the host schedules New Year volleys after dusk and they never use personal rockets', () => {
  const sent = []
  const s = { event: 'new-year', timeOfDay: 'daytime' }
  const show = fireworks({ s, sound() {}, send: shot => sent.push(shot) })
  const advance = (seconds, host = true) => {
    for (let i = 0; i < seconds * 10; i++) show.step(.1, host)
  }
  advance(10)
  s.timeOfDay = 'evening'
  advance(10, false)
  advance(4)
  assert.equal(sent.length, 0)
  advance(4)
  assert.equal(sent.length, 3)
  assert.equal(new Set(sent.map(shot => shot.x)).size, 3)
  for (const shot of sent) {
    assert.ok(shot.celebration)
    assert.deepEqual(readRocket(JSON.stringify(shot)), shot)
  }
  s.timeOfDay = 'night'
  advance(56)
  assert.equal(sent.length, 3)
  advance(2)
  assert.equal(sent.length, 4)
  const { celebration, ...manual } = sent[0]
  show.receive(manual)
  s.event = 'none'
  show.step(.1)
  assert.equal(show.shells.length, 1)
  assert.equal(show.shells[0].seed, manual.seed)
  advance(65)
  assert.equal(sent.length, 4)
})

test('plant, light and launch the last rocket with a shared fuse and timed explosion', () => {
  const bag = pocket(undefined, () => null)
  const s = { mode: 'walk', x: 100, z: 0, pitch: 0, yaw: 9, crouch: .35, jump: 0 }
  const events = [], sent = [], heard = []
  let inside = true
  const player = { surface: () => 7, snowBlocked: () => false, dropPoint: () => null }
  const show = fireworks({ s, player, bag, inside: () => inside,
    sound: kind => events.push(kind), send: shot => sent.push(shot) })
  const remote = fireworks({ sound: kind => heard.push(kind) })
  assert.equal(show.launch(), 'empty')
  bag.takeRockets(1)
  assert.equal(show.launch(), 'inside')
  inside = false
  s.swimming = true
  assert.equal(show.launch(), 'ground')
  s.swimming = false
  assert.equal(show.launch(), 'blocked')
  player.dropPoint = () => ({ x: 100, z: 1.1, y: 7 })
  assert.equal(bag.rockets, 1)
  assert.equal(show.launch(), 'planted')
  assert.equal(sent.length, 0)
  assert.equal(bag.rockets, 0)
  s.x += 4
  assert.equal(show.launch(), 'closer')
  s.x -= 4
  assert.equal(show.launch(), 'lit')
  show.launch()
  assert.equal(sent.length, 1)
  assert.equal(sent[0].z, 1.1)
  assert.equal(sent[0].y, 7)
  assert.deepEqual(s.planted, [])
  const parsed = readRocket(JSON.stringify(sent[0]))
  assert.deepEqual(parsed, sent[0])
  remote.receive(parsed)
  assert.deepEqual(show.shells[0].peak, remote.shells[0].peak)
  assert.ok(show.shells[0].peak.y > 50)
  assert.deepEqual(events, ['fuse'])
  assert.deepEqual(heard, events)
  for (const side of [show, remote]) {
    side.step(fuseTime)
    side.step(ascent)
    side.step(.25)
    side.step(lifetime)
    assert.equal(side.shells.length, 0)
  }
  assert.deepEqual(events, ['fuse', 'launch', 'burst'])
  assert.deepEqual(heard, events)
  for (const bad of [{ yaw: 10 }, { angle: -1 }, { seed: -1 }, { at: null }, { y: 500 }])
    assert.ok(!readRocket(JSON.stringify({ ...parsed, ...bad })))
})

test('a drop stops before a closed shop door and pickup respects facing and floor', () => {
  const { s, player, move } = solnishko()
  move(0, 1.7)
  const item = player.dropPoint()
  assert.ok(item && shopLocal(item.x, item.z)[1] > 0)
  assert.deepEqual(readDrop(JSON.stringify(item)), item)
  assert.ok(!readDrop('{"x":4,"z":0}'))
  const pose = { ...s, jump: 0 }
  const items = new Map([[1, { ...item, y: item.y + 2.86 }]])
  assert.equal(nearbyThing(items, pose, player), undefined)
  items.set(2, item)
  assert.equal(nearbyThing(items, pose, player), 2)
  const distant = { ...pose, x: pose.x + 4 }
  assert.equal(nearbyThing(items, distant, player), undefined)
  const [x, z] = shopPoint(doorX, 1.9)
  assert.equal(nearbyThing(items, { ...pose, x, z, yaw: s.yaw + Math.PI }, player), undefined)
})

test('the green rails and stump on Privokzalnaya stand clear of every mapped path', () => {
  const gap = (x, z) =>
    Math.min(
      ...town.roads.flatMap(([line, width]) =>
        line.slice(1).map(([u, v], i) => {
          const [a, b] = line[i], X = u - a, Z = v - b
          const t = Math.max(0, Math.min(1, ((x - a) * X + (z - b) * Z) / (X * X + Z * Z || 1)))
          return Math.hypot(x - a - t * X, z - b - t * Z) - width / 2
        }),
      ),
    )
  for (const [x, z, a, b] of greenRails)
    for (let i = 0; i <= 20; i++) {
      const p = [x + ((a - x) * i) / 20, z + ((b - z) * i) / 20]
      assert.ok(gap(...p) > 0.3, `rail at ${p.map((v) => v.toFixed(2))} is ${gap(...p).toFixed(2)} m from a path`)
    }
  assert.ok(gap(...stumpPosition) > 0.3)
})
