import { Mountain, Printer, Scale } from 'lucide'
import { indoors } from './ambience.js'
import { partyLanding } from './partyLanding.js'
import { dialId } from './dialPlan.js'
import { story } from './gameMode.js'
import { tr } from './language.js'
import { mapperId } from './mapperPlan.js'
import { places } from './places.js'
import { heldItem } from './pocket.js'
import { pressLandings, pressMachine, sidingLanding } from './pressSidingPlan.js'
import { scalePoint } from './quarryPath.js'
import { stairBay, stairEntry, stairPoint } from './stairPlan.js'
import { strandKind } from './strandTools.js'
import { cairnRadius, tops } from './summitPlan.js'
import { facing } from './walkView.js'
import { inStudy } from './television.js'

// These are outdoor approaches. The map pin itself may be on a building,
// across a ravine or hundreds of metres from the footpath.
const stops = new Map(places.map(p => [p.id, p]))
const bend = pressLandings(1)[0]
const press = {
  id: 'press', press: true, shortRu: 'Пресс', ru: 'Пресс на повороте', name: 'Siding press', label: 'Siding press',
  icon: Printer, walk: [bend.x, bend.z], pose: [pressMachine.x, pressMachine.z],
}
const bench = {
  id: 'bench', bench: true, shortRu: 'Весовая', ru: 'Весовая', name: 'Quarry scales', label: 'Quarry scales',
  icon: Scale, walk: [scalePoint.x, scalePoint.z + 1.2], pose: [scalePoint.x, scalePoint.z], tilt: .36,
}
const summits = new Map(tops.map(({ id: summit, x, z, name: [shortRu, name] }) => {
  const id = 'top-' + summit
  return [id, { id, summit, shortRu, ru: shortRu, name, label: name, icon: Mountain, walk: [x, z], pose: [x, z], tilt: .72 }]
}))
const home = { id: 'home', shortRu: 'Домой', name: 'Home', walk: stairPoint(stairEntry.x, 4.5), heading: stairBay.angle * 180 / Math.PI, tilt: .05 }
export const mapEquipped = bag => story() && bag.neural && bag.portions(mapperId) > 0 && bag.wornTools().map === mapperId

function learned(id, bag) {
  if (id === press.id) return bag.knows?.('day-press') || bag.knows?.('blank-press') ? press : undefined
  if (id === home.id) return bag.visits?.inside ? home : undefined
  if (id === bench.id) return bag.weighbill && bag.stampCount ? bench : undefined
  const top = summits.get(id)
  if (top) return bag.stamped?.includes(top.summit) ? top : undefined
  // A friend's map can reveal a pin. Only this walker's own visits count.
  if (bag.visited.has(id)) return stops.get(id)
}

export function returnStop(id, bag) {
  if (story() && bag.neural && bag.railway === 3) {
    if (id === 'station') return stops.get(id)
    if (id === home.id) return home
  }
  if (mapEquipped(bag)) return learned(id, bag)
}

export function summitStops(bag) {
  if (!story() || !bag.neural) return []
  const list = (bag.stamped ?? []).map(id => summits.get('top-' + id)).filter(Boolean)
  if (learned(bench.id, bag)) list.push(bench)
  if (learned(press.id, bag)) list.push(press)
  return list
}

export function returnStops(bag) {
  if (!mapEquipped(bag)) return []
  const list = [...bag.visited].map(id => stops.get(id)).filter(Boolean)
  list.push(...summitStops(bag))
  const label = p => tr(p.shortRu, p.name)
  list.sort((a, b) => label(a).localeCompare(label(b), tr('ru', 'en')))
  if (learned(home.id, bag)) list.unshift(home)
  return list
}

// The return fold and the school desk can stow idle tools. A live line, loose cargo and a
// parcel in somebody's hands still take priority.
export const foldTool = id => !!strandKind(id) || id === dialId

export function returnObstacle(s, player, health, carrying, ticket = false) {
  const desk = (ticket === 'calendar' || ticket === 'proof') && inStudy(s)
  if (s.splintered) return tr('Вы раздвоились. Присядьте на скамейку или подождите.',
    'Splintered. Sit on a bench or wait before travelling again.')
  if (health !== (s.maxHealth ?? 100) || s.hurtRest || s.arms < 1 || s.limp > 0 || s.smart > 0)
    return ticket === 'proof' ? tr('Помятых не сгибать. Сперва поправься.', 'Do not fold damaged goods. Recover first.')
      : ticket === 'freight' ? tr('Тара хрупкая. Сначала поправься.', 'Fragile cargo. Recover first.')
      : ticket === 'coach' || ticket === 'calendar' || ticket === 'school' ? tr('Место за тобой. Сначала отдохни и поправься.', 'Your seat is safe. Rest and recover first.')
      : ticket ? tr('Бак принимает только целых свидетелей. Сначала поправься.',
      'The bin only accepts witnesses in one piece. Recover first.') : tr('Карта перевозит только целых пассажиров. Сначала отдохните и поправьтесь.', 'The map requires intact passengers. Rest and recover first.')
  const occupied = heldItem(s) && !s.paper && s.food !== mapperId && !((ticket === 'proof' || ticket === 'school') && foldTool(s.food))
  if (s.hold || carrying || s.cast || s.fling < Infinity || s.tied || s.offer || s.binoculars || occupied)
    return ticket === 'proof' ? tr('Освободи руки. Сгиб подождёт.', 'Free your hands first. The fold will wait.')
      : ticket ? tr('Сначала освободи руки. Талон подождёт.', 'Free your hands first. The ticket can wait.') : tr('Ручная кладь запрещена. Для себя карта сделала исключение.', 'Empty hands only. The map has made an exception for itself.')
  if (s.seat || s.seatMotion || s.ride || s.jump || s.stuck || s.struggle || s.swimming || s.wading ||
    s.onIce || s.onShoulders || s.press || s.sunUpper || player.onRoof || player.reeling ||
    player.climbing || player.sliding || player.velocity().up || !desk && (s.stairStep || indoors(s.x, s.z)))
    return ticket ? tr('Для посадки встань на твёрдую землю.', 'Stand on firm ground to board.') : tr('Карта и полы не ладят. Встаньте на твёрдую землю на улице.', 'The map insists on firm ground outside.')
}

export function returnLanding(id, bag, player, others, slot) {
  const stop = returnStop(id, bag)
  if (stop === press) {
    const at = sidingLanding(1, player, others, slot)
    if (at) return { x: at.x, z: at.z, yaw: at.yaw, pitch: at.pitch, stairStep: 0 }
    return
  }
  return landing(stop, player, others, slot)
}

// A punched transfer brings one person to the bench without adding a map pin.
export function benchLanding(player, others, slot) {
  return landing(bench, player, others, slot)
}

function landing(place, player, others, slot) {
  if (!place) return
  // Use the first ring around the stones so everyone faces the notebook
  // within arm's reach, even on a summit with a steep drop on one side.
  const [cx, cz] = place.walk
  const open = (x, z) => (!place.summit || Math.hypot(x - cx, z - cz) > cairnRadius &&
    Math.abs(player.surface(x, z) - player.surface(cx, cz)) < .4) &&
    (!place.bench || z > scalePoint.z + .5 && Math.hypot(x - scalePoint.x, z - scalePoint.z) < 2.15) &&
    !indoors(x, z)
  return partyLanding(others, slot, cx, cz, free => {
    const at = player.start(cx, cz, place.summit ? 1 : 2, false, false, 0, (x, z) => open(x, z) && free(x, z))
    if (!at.error) return { x: at.x, z: at.z, yaw: facing(place, at), pitch: place.tilt ?? .018, stairStep: 0 }
  })
}
