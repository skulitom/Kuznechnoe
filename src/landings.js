import { hutTop, plank } from './heavyPlan.js'
import { site } from './allotmentPlan.js'
import { benchAngle, boxSeat, winterBeach } from './beach.js'
import { slabs, slabSeats } from './beachStone.js'
import { carPlan } from './carPlan.js'
import { doorYards, bench as doorBench } from './doorYards.js'
import { parkBench } from './litterPlan.js'
import { bench, parked } from './eastLayout.js'
import { bench as officeBench, courtPlayLandings } from './gagarinaCourt.js'
import { stationPlayLandings } from './playgroundPlan.js'
import { seats as hillSeats } from './hillCourt.js'
import { seats as kniSeats, kniStop, shelterPad, litterBins } from './kniPlan.js'
import { stopShelter } from './entrancePlan.js'
import { railStop, platformHeight as railStopHeight, litterBin } from './railBendPlan.js'
import { centrePlatforms, centreLift } from './centrePlan.js'
import { blueStop, platformLift } from './mastPlan.js'
import { club, clubPoint, seats as hallSeats, shelter, shelterFloor } from './plazas.js'
import { seats as retailSeats, bins as retailBins } from './retailPlan.js'
import { camps, log, logsAt } from './firePlan.js'
import { iceSeats } from './icePlan.js'
import { field, seats as fieldSeats, schoolId } from './stadiumPlan.js'
import { cornerId, lot } from './stationYard.js'
import { shopPad, shopPlanters, shopWallCaps, yardSeats } from './terracePlan.js'
import { benches, level, market, marketLift, palletStacks, yardBins } from './novostroyekPlan.js'
import { channelTop, ledgeRuns, shopId, shopLocal, shopPoint } from './shopPlan.js'
import { bearing, datum, deck, railPoint, seats } from './stationPlan.js'
import { bench as restBench, restHouseId } from './restHousePlan.js'
import { eighteen, stumpPosition } from './westLayout.js'

// These footprints still block map starts. While moving, use the support
// under the player's feet, including sloping roofs and the backs of seats.
export function addLandings(data, terrain, add) {
  const ids = new Set(data.buildings.map(([id]) => id))
  const across = (x, z, a) => {
    const c = Math.cos(a), s = Math.sin(a)
    return (X, Z) => (Z - z) * c - (X - x) * s
  }
  // Collect the same seats for walking and sitting. Back is signed in
  // the local depth direction. Zero means you can sit on either side.
  const rows = []
  function row([x, z, a], width, y, back = 0, pitch = 0, winter) {
    rows.push({ x, z, a, width, y, back: Math.sign(back), pitch, winter })
  }
  function seat([x, z, a], width, depth, height, back = 0, base = terrain(x, z), options = {}) {
    row([x, z, a], options.usable ?? width, base + height, options.back ?? back, options.pitch, options.winter)
    const lateral = across(x, z, a)
    const top = (X, Z) => base + (back && lateral(X, Z) * Math.sign(back) > 0.16 ? Math.abs(back) : height)
    add(site(x, z, width, depth, a).ring, top, options.winter)
  }
  if (ids.has(166152622)) {
    for (const [x, z, angle, , type, lift] of parked) {
      const plan = carPlan(x, z, angle, type, terrain, lift)
      add(plan.body.outline.map(([u, v]) => plan.point(u, v)), plan.top)
    }
  }
  if (ids.has(1302596858)) {
    const [x, z, a] = shopPad, { point } = site(x, z, 0, 0, a)
    // Each coping stone sits level over its own section of the bank.
    const block = (u, w, width, depth, height) => {
      const p = point(u, w), top = terrain(...p) + height
      add(site(...p, width, depth, a).ring, () => top)
    }
    for (const w of shopWallCaps) block(16.103, w, .494, 1.144, .6025)
    for (const u of shopPlanters) block(u, 4.362, 2.409, .821, .4085)
    block(9.522, 1, .535, .54, .871)
  }
  if (ids.has(197684472)) {
    for (const [u, v, pallets] of [...yardBins, ...palletStacks]) {
      const [x, z] = market.point(u, v)
      const top = terrain(x, z) + marketLift + (pallets ? pallets * 0.148 : 1.23)
      add(site(x, z, pallets ? 1.19 : 1.34, pallets ? 0.89 : 1.12, market.a).ring, () => top)
    }
  }
  if (ids.has(shopId)) {
    for (const [l, r, a, b] of ledgeRuns)
      add([shopPoint(l, a), shopPoint(l, b), shopPoint(r, b), shopPoint(r, a)],
        (x, z) => channelTop(shopLocal(x, z)[0]))
  }
  if (ids.has(eighteen)) {
    const [x, z] = stumpPosition
    const top = terrain(x, z) + 1.04
    add(Array.from({ length: 8 }, (_, i) => [
      x + Math.cos((i * Math.PI) / 4) * 0.292, z + Math.sin((i * Math.PI) / 4) * 0.292,
    ]), () => top)
  }
  if (ids.has(138473108)) {
    for (const [u, w] of seats)
      seat([...railPoint(u, w), bearing], 1.92, 0.46, 0.481, w > -3 ? -0.954 : 0, datum + (w > -3 ? deck : 0.105))
    // Stay between the armrests and start looking up at the carving.
    for (const b of benches)
      seat([b.x, b.z, b.a], b.w, b.d, 0.475, 0.975, level, { usable: 1.74, pitch: -0.44 })
  }
  if (ids.has(77045657)) seat(bench, 2.62, 0.581, 0.505, 1.01)
  if (ids.has(60382270)) {
    seat(officeBench, 1.93, 0.59, 0.554, 0.951)
    courtPlayLandings(terrain, add)
  }
  if (ids.has(223392936)) stationPlayLandings(terrain, add)
  if (ids.has(restHouseId)) seat(restBench, 1.7, 0.56, 0.473, 0.93)
  if (ids.has(58901616)) for (const p of hillSeats) seat(p, 1.87, 0.57, 0.51, 0.946)
  // Only the screens of each shelter are walls. The planks and bins
  // stand level on their platforms, even when the verge slopes.
  function bin({ x, z, ring }, height) {
    const top = terrain(x, z) + height
    add(ring, () => top)
  }
  if (ids.has(138473108)) {
    for (const [b, lift] of [
      [stopShelter, .173], [railStop, railStopHeight], ...centrePlatforms.map(({ stop }) => [stop, centreLift]),
    ]) seat([...b.point(0, -.323), b.a], 3.27, .488, .496, -1.0435, terrain(b.x, b.z) + lift)
    seat([...blueStop.point(0, -.528), blueStop.a], 4.89, .445, .535, 0, terrain(blueStop.x, blueStop.z) + platformLift, { back: -1 })
    bin(litterBin, railStopHeight + .7265)
    for (const p of centrePlatforms) bin(p.bin, centreLift + .746)
  }
  if (ids.has(23984016)) {
    retailSeats.forEach(({ x, z, a, w, d }, i) =>
      seat([x, z, a + i * Math.PI], w, d, .562, -1.031))
    for (const p of retailBins) bin(p, .652)
  }
  if (ids.has(38615526)) {
    const [x, z, a] = kniStop
    const p = site(x, z, 0, 0, a).point(0, -.45)
    seat([...p, a], 3.76, .48, .4645, -.8885, terrain(...p) + shelterPad.rise)
    for (const p of kniSeats) seat(p, 2.02, .6, .546, -.97)
    for (const [x, z, a] of litterBins) bin(site(x, z, .507, .43, a), .726)
  }
  // These benches already have obstacles or a floor in their site plans.
  if (ids.has(39472082))
    for (const [x, z, a] of yardSeats) row([x, z, a], 2.04, terrain(x, z) + 0.568, -1)
  if (ids.has(schoolId))
    for (const v of fieldSeats)
      row([...field.point(34.55, v), field.angle + Math.PI / 2], 3.8, field.height + 0.505, -1)
  if (ids.has(cornerId)) {
    const p = site(lot.x, lot.z, 0, 0, lot.angle).point(-8.14, lot.depth + 0.93)
    row([...p, lot.angle], 2.36, terrain(...p) + 0.488)
  }
  if (ids.has(23155802)) {
    const a = club.angle + Math.PI / 2
    for (const v of hallSeats) {
      const p = clubPoint(...v)
      row([...p, a], 1.91, terrain(...p) + 0.548)
    }
    const half = (shelter.far - shelter.near) / 2
    for (const t of [0.5, 1.5])
      row([...clubPoint(shelter.yard - 0.64, shelter.near + half * t), a], half - 0.32, shelterFloor(terrain) + 0.432)
  }
  // The benches at the staircases. One along the wall is only used from the front.
  for (const { bench: { x, z, a }, along } of doorYards(data))
    seat([x, z, a], doorBench.length, doorBench.depth, doorBench.height + .05, 0, terrain(x, z), { back: along ? -1 : 0 })
  if (data.architecture && data.roads) {
    const { x, z, a } = parkBench
    seat([x, z, a], doorBench.length, doorBench.depth, doorBench.height + .05, 0, terrain(x, z), { back: 0 })
  }
  if (!data.beach) return rows
  rows.push({ ...plank, y: hutTop + plank.height })
  // Logs round the old fire rings in the forest.
  for (const at of camps) for (const { x, z, a } of logsAt(at)) seat([x, z, a], log.length, 2 * log.thick, log.seat, 0, terrain(x, z), { back: 1 })
  // The backless seats on the north shore look south over the water.
  for (const [x, z] of data.beach.bench)
    seat([x, z, benchAngle(x, z)], boxSeat.length, boxSeat.depth, boxSeat.height, 0, terrain(x, z), { back: -1, winter: false })
  for (const [x, z, a] of winterBeach.bench)
    seat([x, z, a], 2.4, 0.42, 0.435, 0, terrain(x, z), { winter: true })
  // What the anglers sit on, out on the ice.
  for (const { x, z, yaw, level, high, kind } of iceSeats) {
    const y = level + high, [w, d] = kind === 'log' ? [.32, .32] : [.45, .29]
    rows.push({ x, z, a: -yaw, width: .68, y, back: 1, pitch: .62, winter: true, ice: true })
    add(site(x, z, w, d, -yaw).ring, () => y, true)
  }
  for (const slab of slabs) {
    const base = terrain(...slab.at)
    add(slab.ring, (x, z) => base + slab.heightAt(x, z))
  }
  rows.push(...slabSeats(terrain))
  for (const [x, z] of data.beach.picnic_site) {
    const lateral = across(x, z, 0.19)
    const base = terrain(x, z)
    const table = site(x, z, 2.26, 1.96, 0.19)
    for (const side of [-1, 1]) row([...table.point(0, side * 0.81), table.a], 2.25, base + 0.492, side)
    add(table.ring, (X, Z) =>
      base + (Math.abs(lateral(X, Z)) <= 0.54 ? 0.839 : 0.492),
    )
  }
  return rows
}
