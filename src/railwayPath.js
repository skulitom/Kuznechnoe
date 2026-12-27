import { tr } from './language.js'
import { depot, planCoordinates } from './plazas.js'
import { deck, flights, railLocal, railPoint, stationSurface } from './stationPlan.js'
import { entry, inTicketOffice } from './ticketPlan.js'

export function stationPoint(u, w) {
  const c = Math.cos(depot.angle), s = Math.sin(depot.angle)
  return { x: depot.x + c * u - s * w, z: depot.z + s * u + c * w }
}

export const sideSteps = flights.find(a => a.dir === Math.PI / 2 && a.hi === deck)
const porch = stationPoint(entry.x, entry.w + 1.15)
function landing(w) {
  const [x, z] = railPoint(sideSteps.u, w)
  return { x, z }
}
const lower = landing(sideSteps.w - .7), upper = landing(0)
const stairs = at => ({ at, title: tr('Лестница у платформы', 'Platform stairs') })

// Bearings printed on a personal ticket. Neither entrance is a trigger:
// a walker who arrived another way can still use either tray or either sign.
export function railApproach(s, stage, trays, signs) {
  const outbound = stage === 1
  const distance = p => (s.x - p.x) ** 2 + (s.z - p.z) ** 2
  const nearer = points => points.reduce((a, b) => distance(a) < distance(b) ? a : b)
  if (inTicketOffice(s.x, s.z)) return outbound
    ? { at: porch, title: tr('Выход к платформе', 'Platform exit') }
    : { at: nearer(trays), title: tr('Касса', 'Ticket window') }

  const [u, w] = railLocal(s.x, s.z)
  const platform = w >= -2.52 && w <= 1.9 && stationSurface(u, w) === deck
  const aligned = Math.abs(u - sideSteps.u) < sideSteps.width / 2 - .25
  if (platform) {
    if (outbound) return { at: nearer(signs), title: tr('Вывеска', 'Station sign') }
    return stairs(aligned ? lower : upper)
  }
  if (aligned && w >= sideSteps.w - (outbound ? 1.5 : 0) && w < -2.52)
    return stairs(outbound ? upper : lower)

  // The timber hall has four porches. Only the one facing the tracks opens.
  const [x, z] = planCoordinates(depot, s.x, s.z)
  if (z < 4 && Math.abs(x) < 22 && z > -32) {
    const end = (x < 0 ? -1 : 1) * 8.6
    const rear = Math.abs(x) < 7.2 && z < -4
    return { at: stationPoint(end, rear ? -6.8 : 6.8), title: tr('Торец вокзала', 'End of the station building') }
  }
  return outbound ? stairs(lower) : { at: porch, title: tr('Вокзал · Вход со стороны путей', 'Station · Trackside entrance') }
}
