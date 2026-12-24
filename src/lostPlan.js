import { camps, logsAt } from './firePlan.js'
import { isRest } from './foodPlan.js'
import { carried } from './items.js'
import { isMushroom } from './mushroomPlan.js'
import { isFish } from './fishPlan.js'
import { isPart } from './partPlan.js'
import { isRare } from './rarePlan.js'
import { discId, isSled, sledId } from './sledPlan.js'
import { field, seats } from './stadiumPlan.js'

const { sin, cos, hypot } = Math

// Things that somebody left behind. Each is there for every walker who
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
  // The only sled in town leans on the end wall of the long row of garages,
  // within reach of the dog on the chain.
  { id: sledId, x: 1380.58, z: 61.96, a: -.467, up: .44, tall: .1, lean: 1.32 },
  // In winter there are discs at the top of good hills, pointing the way down.
  ...[[1036, 914, 2.25], [1190, 430, 2], [-463.5, -474, 2.94], [-89, -471.5, 4.98], [236, 936, 4.47]].map(([x, z, a]) => ({ id: discId, x, z, a, up: 0, tall: .05, winter: true })),
]

// Pockets hold ten different things, however many there are of each, and the
// backpack makes that twenty. Everything empty counts as one thing, and so do
// all the mushrooms, all the fish, all the radio parts and all the rare rockets. Whoever already carries more keeps it all.
const alike = (a, b) => a === b || isMushroom(a) && isMushroom(b) || isFish(a) && isFish(b) || isPart(a) && isPart(b) || isRare(a) && isRare(b)
export const space = bag => bag.pack ? 20 : 10
export const kinds = (s, bag) => carried(s, bag).filter((i, n, all) => i.id !== 'snowball' && (i.count !== 0 || i.held) && n === all.findIndex(j => alike(i.id, j.id)))
export function fits(s, bag, ...ids) {
  const here = kinds(s, bag), fresh = ids.filter(id => id !== 'snowball' && !isRest(id) && !here.some(i => alike(i.id, id)))
  return !fresh.length || here.length + fresh.length <= space(bag)
}

// What lies there for this player and is close and near the middle of view. What is
// `hidden` for a day can be taken once on that day, and is there for friends all the same.
export function lostPlay({ s, player, bag, ground, hidden = [] }) {
  const spots = [...lost, ...hidden].map(it => {
    // The floors of the ruin and of the old tower are not the land itself.
    const y = (it.day === undefined ? ground : player.surface)(it.x, it.z) + it.up
    if (!isSled(it.id) || it.lean) return { ...it, y, tip: it.lean ?? it.tip ?? 0 }
    // It lies as the hill does.
    const n = sin(it.a), c = cos(it.a), at = (along, across) => ground(it.x - n * along + c * across, it.z - c * along - n * across)
    return { ...it, y: Math.max(y, (at(.4, 0) + at(-.4, 0)) / 2), tip: Math.atan((at(.4, 0) - at(-.4, 0)) / .8), bank: Math.atan((at(0, .17) - at(0, -.17)) / .34) }
  })
  const has = (id, { winter, day } = {}) => winter && s.season !== 3 || (day !== undefined ? bag.hunted(id) === day : id === 'backpack' ? bag.pack : bag.portions(id) > 0)
  s.lost = spots
  function target() {
    if (s.mode !== 'walk' || s.swimming || player.climbing || s.seat || s.onShoulders) return
    return spots.find(spot => {
      const { id, x, y, z, tall } = spot
      if (has(id, spot)) return
      const dx = x - s.x, dz = z - s.z, far = hypot(dx, dz)
      if (far > 2.3 || Math.abs(y - player.surface(s.x, s.z)) > 1.6) return
      const dy = y + tall - player.surface(s.x, s.z) - 1.55, d = hypot(far, dy), c = cos(s.pitch)
      return far < .5 || (-dx * sin(s.yaw) * c - dy * sin(s.pitch) - dz * cos(s.yaw) * c) / d > .93
    })
  }
  return { target, gone: has, spots }
}
