import { indoors } from './ambience.js'
import { story } from './gameMode.js'
import { tr } from './language.js'
import { mapperId } from './mapperPlan.js'
import { places } from './places.js'
import { heldItem } from './pocket.js'
import { stairBay, stairEntry, stairPoint } from './stairPlan.js'

// These are outdoor approaches. The map pin itself may be on a building,
// across a ravine or hundreds of metres from the footpath.
const stops = places.filter(p => ['power', 'marsh-bridge', 'quarry'].includes(p.id))
const home = { id: 'home', walk: stairPoint(stairEntry.x, 4.5), heading: stairBay.angle * 180 / Math.PI, tilt: .05 }

export function returnStop(id, bag) {
  if (!story() || !bag.portions(mapperId)) return
  if (id === home.id) return bag.kerchief?.inside ? home : undefined
  // A friend's map can reveal a pin. Only this walker's own visits count.
  if (bag.visited.has(id)) return stops.find(p => p.id === id)
}

export function returnObstacle(s, player, health, carrying) {
  if (health !== 100 || s.hurtRest || s.arms < 1 || s.limp > 0 || s.smart > 0)
    return tr('Карта перевозит только целых пассажиров. Сначала отдохните и поправьтесь.', 'The map requires intact passengers. Rest and recover first.')
  if (s.hold || carrying || s.cast || s.fling < Infinity || s.tied || s.offer || s.binoculars || heldItem(s) && s.food !== mapperId)
    return tr('Ручная кладь запрещена. Для себя карта сделала исключение.', 'Empty hands only. The map has made an exception for itself.')
  if (s.seat || s.seatMotion || s.ride || s.jump || s.stuck || s.struggle || s.swimming || s.wading ||
    s.onIce || s.onShoulders || s.press || s.stairStep || s.sunUpper || player.onRoof || player.reeling ||
    player.climbing || player.sliding || player.velocity().up || indoors(s.x, s.z))
    return tr('Карта и полы не ладят. Встаньте на твёрдую землю на улице.', 'The map insists on firm ground outside.')
}

export function returnLanding(id, bag, player, others) {
  const place = returnStop(id, bag)
  if (!place) return
  const open = (x, z) => !indoors(x, z) && others.every(p => Math.hypot(p.x - x, p.z - z) >= 1)
  const at = player.start(...place.walk, 2, false, false, 0, open)
  if (!at.error) return { x: at.x, z: at.z, yaw: -place.heading * Math.PI / 180, pitch: place.tilt, stairStep: 0 }
}
