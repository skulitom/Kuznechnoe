import { pondApproach } from './haulRoute.js'
import { tr } from './language.js'
import { entry, feederAt, inner, powerHouse } from './powerHousePlan.js'
import { powerClearing, powerPoint } from './substationPlan.js'

const point = ([x, z]) => ({ x, z })
const house = (x, d) => point(powerHouse.point(x, d))
export const buzzerGate = point(powerPoint(0, 0))
const corner = house(34, -2.2)
const porch = house(entry.x, -1.58)
const [partition] = inner
const doorway = house((partition.left + partition.right) / 2, (partition.gap[0] + partition.gap[1]) / 2)

// The paired doors at the end of the building open into the switch rooms.
// Someone already inside can follow the hall without going back outdoors.
function inside(x, d) {
  if (d < 3.4 && x < partition.right) return { at: feederAt, title: tr('Счётчик в дежурке', 'Duty room meter') }
  const hall = (u, v) => ({ at: house(u, v), title: tr('Коридор дежурки', 'Duty room corridor') })
  if (x > 27.15) return hall(26.45, 2.69)
  if (d > 3.4) {
    if (x > 15.8) return hall(x < 21 ? 17.1 : 25.65, 2.66)
    if (x < 6.9 || x > 8.3) return hall(7.6, d >= 6.2 ? 7 : 4.85)
    return hall(7.6, 2.1)
  }
  if (x > 9.5) return hall(8.55, 2.67)
  // Clear the porch jamb before turning left into the narrow doorway.
  if (d < 1.25 && Math.abs(x - entry.x) < .8) return hall(entry.x, 2)
  return { at: doorway, title: tr('Дверь с трубкой', 'Doorway with the handset') }
}

export function dutyApproach(s) {
  const { x, z } = s
  if (powerHouse.inside(x, z)) return inside(...powerHouse.coords(x, z))
  if (!powerClearing(x, z)) {
    const way = pondApproach(s)
    if (way) return way
    // Skirt the pond end of the fence before turning down the garage lane.
    if (x > 527 && x < 625 && z > -116)
      return { at: { x: 540, z: -119 }, title: tr('Проезд вдоль гаражей', 'Garage lane') }
    return { at: buzzerGate, title: tr('Подстанция · Калитка со звонком', 'Substation · Buzzer gate') }
  }
  if (x > 486.3 && z < -101.2)
    return { at: corner, title: tr('Угол у двойных дверей', 'Corner by the double doors') }
  if (x < 437 && z < -101.4)
    return { at: { x: 435, z: -99 }, title: tr('За гаражами', 'Behind the garages') }
  return { at: porch, title: tr('Крыльцо с трубкой', 'Porch with the handset') }
}

export function dutyBearing(s, bearingTo) {
  const { title, at } = dutyApproach(s)
  return bearingTo ? title + ' · ' + bearingTo(at, true) : title
}
