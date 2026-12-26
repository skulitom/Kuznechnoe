import * as T from 'three'
import { mail } from './plazas.js'
import { hallId } from './pioneerGreen.js'
import { garageRow } from './eastJunction.js'
import { plots } from './upperPlots.js'
import { isGarage } from './garages.js'
import { timberHouse, railOffice, formerToiletsId } from './railPlots.js'
import { serviceBooths } from './transformerHouse.js'
import { yardHouses } from './yubileynayaYards.js'
import { shopId } from './shopPlan.js'
import { bathId } from './bathPlan.js'
import { depotBuildings } from './stationPlan.js'
import { garageId as powerGarage } from './substationPlan.js'
import { yardWall } from './powerHousePlan.js'
import { oldHouses } from './pionerskaya.js'
import { cornerId } from './stationYard.js'
import { bendHouseId } from './railBendPlan.js'
import { crossingBuildings } from './crossingYard.js'
import { magnitId, kioskId } from './fairPlan.js'
import { hospitalId, hospitalYardId } from './hospitalPlan.js'
import { barn as milkaBarn, milkaId } from './milkaPlan.js'
import { restHouseId } from './restHousePlan.js'
import { fireStationId } from './fireStationPlan.js'
import { hallId as gymId } from './pineRoadPlan.js'
import { cornerShops, hotel, serviceHouse } from './tsentralnayaPlan.js'
import { towerId } from './waterTowerPlan.js'
import { isLaneHouse } from './zelyonayaPlan.js'
import { isLakeHouse } from './zaozyornayaPlan.js'
import { isLadozhskayaHouse } from './ladozhskayaPlan.js'
import { isShkolnayaHouse } from './shkolnayaPlan.js'
import { isAlmazHouse } from './almazPlan.js'
import { isMiddleHome } from './tsentralnayaHomesPlan.js'
import { isGardenStreetHouse } from './gardenStreetsPlan.js'
import { isRoadHouse } from './southRoadPlan.js'
import { garageId } from './stationRoadsPlan.js'
import { annexeId } from './schoolAnnexe.js'
import { dist, mix } from './lineGeometry.js'

const { atan2 } = Math

// Buildings with their own models leave gaps in this pass. Keep their random
// draws in map order so replacing a building never moves the rest of the town.
export function genericBuildings({ buildings, architecture }, { H, frame, block, solid, walls, tops, rand }) {
  const pick = colours => colours[Math.floor(rand() * colours.length)]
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
      architecture[id] ||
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
  buildings.forEach(building)
}
