import { food } from './foodPlan.js'
import { grandmaPick } from './grandmaOutdoors.js'
import { solidThings } from './solid.js'
import { spot, tableTop } from './teaPlan.js'

// On the aisle side of the cloth, between the striped mug and the spare tea glass.
const place = spot([2.4, -4.35], tableTop)

export function leaveRussula(friends) {
  // Only the owner puts it down. At walkParty's limit a toss can evict somebody's food.
  if (!friends.schedulesBlasts || friends.drops.size >= 400) return false
  const k = grandmaPick.food, solid = solidThings()
  for (const [id, drop] of friends.drops) solid.add(id, solid.box(drop.k, drop))
  const { x, y, z } = solid.rest(k, place)
  if (x !== place.x || y !== place.y || z !== place.z) return false
  return friends.toss({ ...place, k, r: food(k).portions, a: 0, s: Math.floor(Math.random() * 1e6), legs: null })
}
