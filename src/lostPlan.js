import { camps, logsAt } from './firePlan.js'
import { isRest } from './foodPlan.js'
import { carried } from './items.js'
import { isMushroom } from './mushroomPlan.js'
import { isFish } from './fishPlan.js'
import { field, seats } from './stadiumPlan.js'

const { sin, cos, hypot } = Math

// Three things that somebody left behind. Each is there for every walker who
// has none, so friends can all find one. Heights are above the ground.
const [log] = logsAt(camps[1]), face = camps[1][2] - .95
const [benchX, benchZ] = field.point(34.5, seats[1] + .8)
export const lost = [
  // Leaning on a log by the old campfire.
  { id: 'backpack', x: log.x + cos(face) * .55 - sin(face) * .33, z: log.z - sin(face) * .55 - cos(face) * .33, a: face + Math.PI, up: 0, tall: .3 },
  // On a bench by the school stadium.
  { id: 'whistle', x: benchX, z: benchZ, a: 2.2, up: .49, tall: .02 },
  // By the wall of the hut on the beach.
  { id: 'thermos', x: -799.83, z: -1533.62, a: .5, up: 0, tall: .15 },
]

// Pockets hold ten different things, however many there are of each, and the
// backpack makes that twenty. Everything empty counts as one thing, and so do
// all the mushrooms and all the fish. Whoever already carries more keeps it all.
const alike = (a, b) => a === b || isMushroom(a) && isMushroom(b) || isFish(a) && isFish(b)
export const space = bag => bag.pack ? 20 : 10
export const kinds = (s, bag) => carried(s, bag).filter((i, n, all) => i.id !== 'snowball' && (i.count !== 0 || i.held) && n === all.findIndex(j => alike(i.id, j.id)))
export function fits(s, bag, ...ids) {
  const here = kinds(s, bag), fresh = ids.filter(id => id !== 'snowball' && !isRest(id) && !here.some(i => alike(i.id, id)))
  return !fresh.length || here.length + fresh.length <= space(bag)
}

// What lies there for this player and is close and near the middle of view.
export function lostPlay({ s, player, bag, ground }) {
  const spots = lost.map(it => ({ ...it, y: ground(it.x, it.z) + it.up })), has = id => id === 'backpack' ? bag.pack : bag.portions(id) > 0
  s.lost = spots
  function target() {
    if (s.mode !== 'walk' || s.swimming || player.climbing || s.seat || s.onShoulders) return
    return spots.find(({ id, x, y, z, tall }) => {
      if (has(id)) return
      const dx = x - s.x, dz = z - s.z, far = hypot(dx, dz)
      if (far > 2.3 || Math.abs(y - player.surface(s.x, s.z)) > 1.6) return
      const dy = y + tall - player.surface(s.x, s.z) - 1.55, d = hypot(far, dy), c = cos(s.pitch)
      return far < .5 || (-dx * sin(s.yaw) * c - dy * sin(s.pitch) - dz * cos(s.yaw) * c) / d > .93
    })
  }
  return { target, gone: has, spots }
}
