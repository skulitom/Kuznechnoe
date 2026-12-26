import { indoors } from './ambience.js'
import { story } from './gameMode.js'
import { tr } from './language.js'
import { mapperId } from './mapperPlan.js'
import { places } from './places.js'
import { heldItem } from './pocket.js'

// These are outdoor approaches. The map pin itself may be on a building,
// across a ravine or hundreds of metres from the footpath.
const stops = places.filter(p => ['power', 'marsh-bridge', 'quarry'].includes(p.id))

export function returnStop(id, bag) {
  // A friend's map can reveal a pin. Only this walker's own visits count.
  if (story() && bag.visited.has(id) && bag.portions(mapperId)) return stops.find(p => p.id === id)
}

export function returnObstacle(s, player, health, carrying) {
  if (health !== 100 || s.hurtRest || s.arms < 1 || s.limp > 0 || s.smart > 0)
    return tr('Сначала отдохните и поправьтесь.', 'Rest and recover before returning.')
  if (s.hold || carrying || s.cast || s.fling < Infinity || s.tied || s.offer || s.binoculars || heldItem(s) && s.food !== mapperId)
    return tr('Освободите руки. Карту можно оставить.', 'Free your hands first. You can keep the map out.')
  if (s.seat || s.seatMotion || s.ride || s.jump || s.stuck || s.struggle || s.swimming || s.wading ||
    s.onIce || s.onShoulders || s.press || s.stairStep || s.sunUpper || player.onRoof || player.reeling ||
    player.climbing || player.sliding || player.velocity().up || indoors(s.x, s.z))
    return tr('Встаньте на твёрдую землю на улице.', 'Stand on firm ground outside first.')
}

export function returnLanding(id, bag, player, others) {
  const place = returnStop(id, bag)
  if (!place) return
  const open = (x, z) => !indoors(x, z) && others.every(p => Math.hypot(p.x - x, p.z - z) >= 1)
  const at = player.start(...place.walk, 2, false, false, 0, open)
  if (!at.error) return { x: at.x, z: at.z, yaw: -place.heading * Math.PI / 180, pitch: place.tilt, stairStep: 0 }
}
