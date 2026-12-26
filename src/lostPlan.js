import { camps, logsAt } from './firePlan.js'
import { isDevice, isRest } from './foodPlan.js'
import { carried } from './items.js'
import { story } from './gameMode.js'
import { dialId } from './dialPlan.js'
import { hookId, wireId } from './strandTools.js'
import { hookSpots, wireSpots } from './strandSites.js'
import { mapperSpot } from './mapperPlan.js'
import { angle, desk, inDutyRoom, level, powerHouse } from './powerHousePlan.js'
import { slotOf } from './pocket.js'
import { discId, isSled, sledId } from './sledPlan.js'
import { deckId, isTape } from './tapeList.js'
import { field, seats } from './stadiumPlan.js'

const { sin, cos, hypot } = Math

// Things that somebody left behind. Each is there for every walker who
// has none, so friends can all find one. Heights are above the ground.
const [log] = logsAt(camps[1]), face = camps[1][2] - .95
const [benchX, benchZ] = field.point(34.5, seats[1] + .8)
const [x, z] = powerHouse.point(desk.x - .58, desk.d + .15)
export const dialSpot = {
  id: dialId, x, z, y: () => level + desk.top + .005, a: Math.PI - angle - .46, tall: .08, story: true,
  reachable: inDutyRoom,
}
export const lost = [
  // Leaning on a log by the old campfire.
  { id: 'backpack', x: log.x + cos(face) * .55 - sin(face) * .33, z: log.z - sin(face) * .55 - cos(face) * .33, a: face + Math.PI, up: 0, tall: .3 },
  // On a bench by the school stadium.
  { id: 'whistle', x: benchX, z: benchZ, a: 2.2, up: .49, tall: .02 },
  // By the wall of the hut on the beach.
  { id: 'thermos', x: -799.83, z: -1533.62, a: .5, up: 0, tall: .15 },
  // The only sled in town leans on the end wall of the long row of garages,
  // within reach of the dog on the chain.
  { id: sledId, x: 1380.58, z: 61.96, a: -.467, up: .44, tall: .1, lean: 1.32 },
  // In winter there are discs at the top of good hills, pointing the way down.
  ...[[1036, 914, 2.25], [1190, 430, 2], [-463.5, -474, 2.94], [-89, -471.5, 4.98], [236, 936, 4.47]].map(([x, z, a]) => ({ id: discId, x, z, a, up: 0, tall: .05, winter: true })),
  // In the story, a map that somebody has thrown out.
  mapperSpot, dialSpot,
  ...hookSpots.map(spot => ({ ...spot, id: hookId, story: true })),
  ...wireSpots.map(spot => ({ ...spot, id: wireId, story: true })),
]

// Pockets hold ten different things, however many there are of each, and the
// backpack makes that twenty. Everything empty counts as one thing, and so do
// all the mushrooms, all the fish, all the radio parts and all the rare rockets. The cassette player
// has a handle, the map a clip, and cassettes hardly take any room, so they always fit. Whoever already carries more keeps it all.
const light = id => id === 'snowball' || id === deckId || isDevice(id) || isTape(id)
export const space = bag => bag.pack ? 20 : 10
// Number keys still reach everything. A clip carries one actual item, so
// any spare binoculars still share a place in the bag.
function stored(items, gear) {
  const worn = Object.values(gear), seen = new Set()
  return items.filter(({ id, slot, count, held }) => {
    if (light(id) || count === 0 && !held || seen.has(slot)) return false
    if (worn.includes(id) && !(count > 1)) return false
    seen.add(slot)
    return true
  })
}
export const kinds = (s, bag) => stored(carried(s, bag), bag.wornTools())

export function changeClip(s, bag, place, id) {
  const items = carried(s, bag)
  return bag.clip(place, id, (before, after) =>
    stored(items, after).length <= Math.max(space(bag), stored(items, before).length))
}

export function fits(s, bag, ...ids) {
  const here = new Set(kinds(s, bag).map(item => item.slot))
  const limit = Math.max(space(bag), here.size)
  const worn = new Set(Object.values(bag.wornTools(ids)))
  for (const id of ids) {
    if (light(id) || isRest(id)) continue
    if (worn.delete(id) && !(id === 'lens' ? bag.lenses : bag.amount(id))) continue
    here.add(slotOf(id))
  }
  return here.size <= limit
}

// What lies there for this player and is close and near the middle of view. What is
// `hidden` for a day can be taken once on that day, and is there for friends all the same.
export function lostPlay({ s, player, bag, ground, hidden = [] }) {
  const spots = [...lost, ...hidden].map(it => {
    // The floors of the ruin and of the old tower are not the land itself.
    const y = it.y?.(ground) ?? (it.day === undefined && !isTape(it.id) ? ground : player.surface)(it.x, it.z) + it.up
    const loose = it.flat && !it.y && !it.up
    if (!loose && !isSled(it.id) || it.lean) return { ...it, y, tip: it.lean ?? it.tip ?? 0 }
    // It lies as the hill or the rock does.
    const n = sin(it.a), c = cos(it.a), at = (along, across) => (loose ? player.surface : ground)(it.x - n * along + c * across, it.z - c * along - n * across)
    if (loose) return { ...it, y: (at(.05, 0) + at(-.05, 0)) / 2 + .002, tip: Math.atan((at(.05, 0) - at(-.05, 0)) / .1), bank: Math.atan((at(0, .05) - at(0, -.05)) / .1) }
    return { ...it, y: Math.max(y, (at(.4, 0) + at(-.4, 0)) / 2), tip: Math.atan((at(.4, 0) - at(-.4, 0)) / .8), bank: Math.atan((at(0, .17) - at(0, -.17)) / .34) }
  })
  // A hidden cassette is found once, and then it is gone from there for good. So is the map.
  const has = (id, { winter, day, story: told } = {}) => winter && s.season !== 3 || told && !story() || (isDevice(id) ? bag.noted.devices.has(id) : isTape(id) ? bag.noted.tapes.has(id) : day !== undefined ? bag.hunted(id) === day : id === 'backpack' ? bag.pack : bag.portions(id) > 0)
  s.lost = spots
  function target() {
    if (s.mode !== 'walk' || s.swimming || player.climbing || s.seat || s.onShoulders) return
    return spots.find(spot => {
      const { id, x, y, z, tall } = spot
      if (has(id, spot)) return
      const dx = x - s.x, dz = z - s.z, far = hypot(dx, dz)
      if (far > 2.3 || spot.reachable && !spot.reachable(s.x, s.z) || Math.abs(y - player.surface(s.x, s.z)) > 1.6) return
      const dy = y + tall - player.surface(s.x, s.z) - 1.55, d = hypot(far, dy), c = cos(s.pitch)
      return far < .5 || (-dx * sin(s.yaw) * c - dy * sin(s.pitch) - dz * cos(s.yaw) * c) / d > .93
    })
  }
  return { target, gone: has, spots }
}
