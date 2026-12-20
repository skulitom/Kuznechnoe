import { site } from './allotmentPlan.js'
import { benchAngle } from './beach.js'
import { carPlan } from './carPlan.js'
import { bench, parked } from './eastLayout.js'
import { bench as officeBench } from './gagarinaCourt.js'
import { seats as hillSeats } from './hillCourt.js'
import { seats as kniSeats } from './kniPlan.js'
import { benches, level, market, palletStacks, yardBins } from './novostroyekPlan.js'
import { channelTop, ledgeRuns, shopId, shopLocal, shopPoint } from './shopPlan.js'
import { bearing, datum, deck, railPoint, seats } from './stationPlan.js'
import { eighteen, stumpPosition } from './westLayout.js'

// These footprints still block map starts. While moving, use the support
// under the player's feet, including sloping roofs and the backs of seats.
export function addLandings(data, terrain, add) {
  const ids = new Set(data.buildings.map(([id]) => id))
  const across = (x, z, a) => {
    const c = Math.cos(a), s = Math.sin(a)
    return (X, Z) => (Z - z) * c - (X - x) * s
  }
  function seat([x, z, a], width, depth, height, back = 0, base = terrain(x, z)) {
    const lateral = across(x, z, a)
    add(site(x, z, width, depth, a).ring, (X, Z) =>
      base + (back && lateral(X, Z) * Math.sign(back) > 0.16 ? Math.abs(back) : height),
    )
  }
  if (ids.has(166152622)) {
    for (const [x, z, angle, , type] of parked) {
      const length = type === 'hatch' ? 3.829 : type === '4x4' ? 4.07 : 4.47
      add(site(x, z, length, 1.815, angle).ring, carPlan(x, z, angle, type, terrain).top)
    }
  }
  if (ids.has(197684472)) {
    for (const [u, v, pallets] of [...yardBins, ...palletStacks]) {
      const [x, z] = market.point(u, v)
      const top = terrain(x, z) + 0.101 + (pallets ? pallets * 0.148 : 1.23)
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
    for (const b of benches) seat([b.x, b.z, b.a], b.w, b.d, 0.475, 0.975, level)
  }
  if (ids.has(77045657)) seat(bench, 2.62, 0.581, 0.505, 1.01)
  if (ids.has(60382270)) seat(officeBench, 1.93, 0.59, 0.554, 0.951)
  if (ids.has(58901616)) for (const p of hillSeats) seat(p, 1.87, 0.57, 0.51, 0.946)
  if (ids.has(38615526)) for (const p of kniSeats) seat(p, 2.06, 0.6, 0.546, -0.97)
  if (!data.beach) return
  for (const [x, z] of data.beach.bench) seat([x, z, benchAngle(x, z)], 2.04, 0.492, 0.487)
  for (const [x, z] of data.beach.picnic_site) {
    const lateral = across(x, z, 0.19)
    const base = terrain(x, z)
    add(site(x, z, 2.26, 1.96, 0.19).ring, (X, Z) =>
      base + (Math.abs(lateral(X, Z)) <= 0.54 ? 0.839 : 0.492),
    )
  }
}
