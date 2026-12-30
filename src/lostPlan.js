import { camps, logsAt } from './firePlan.js'
import { foodCount, isDevice, isRest, left, roomFor, single } from './foodPlan.js'
import { handful, isFind } from './foragePlan.js'
import { carried } from './items.js'
import { isPaper } from './paperPlan.js'
import { story } from './gameMode.js'
import { allGarments, baseLayers, wornGarment } from './garments.js'
import { dialId } from './dialPlan.js'
import { hookId, wireId } from './strandTools.js'
import { hookSpots, wireSpots } from './strandSites.js'
import { mapperBase, mapperId, mapperSpot } from './mapperPlan.js'
import { angle, desk, heldHelmet, inDutyRoom, level, powerHouse, toggleHelmet } from './powerHousePlan.js'
import { slotOf } from './pocket.js'
import { canChangeShoes, layerRack, shoeRack } from './shoes.js'
import { packedApparel, wearPlace } from './apparel.js'
import { isHat } from './hats.js'
import { discId, isSled, sledId } from './sledPlan.js'
import { deckId, isTape } from './tapeList.js'
import { field, seats } from './stadiumPlan.js'
import { rareIds } from './rarePlan.js'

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

// The pouch adds to the walker's own pockets, even without a backpack.
// Empties always fit and share one stack in the inventory and on the bar.
// All mushrooms, fish, radio parts and rare rockets each share a pocket. The cassette player
// has a handle, the map and forecast have clips, and cassettes hardly take any room.
// Handheld devices take a regular pocket. Older saves above capacity keep everything.
const light = id => id === 'snowball' || id === deckId || id === mapperId || id === dialId || isTape(id) || isPaper(id)
function pocketSpace(bag) {
  const grade = bag.craftGrade?.('pouch')
  return 20 + (grade === 2 ? 5 : grade === 1 ? 2 : 0)
}
export const space = bag => pocketSpace(bag) + (bag.pack ? 10 : 0)

// Keep a single record per item, including any clothes on the quick bar.
export function packedGear(s, bag, worn = bag.wornTools()) {
  const items = packedApparel(bag, worn).filter(({ id }) => id !== 'helmet')
  // The helmet is with the walker and not in the save.
  return heldHelmet(s) && !s.helmet ? [{ id: 'helmet', slot: 'helmet', wear: 'head', count: null }, ...items] : items
}
// A clip carries one actual item. Spare binoculars share a place in the bag.
function stored(items, gear, bag) {
  const worn = Object.values(gear), seen = new Set()
  const packed = items.filter(({ id, slot, count, held, wear }) => {
    if (wear || light(id) || count === 0 && !held || seen.has(slot)) return false
    if (worn.includes(id) && !(count > 1)) return false
    seen.add(slot)
    return true
  })
  // Outstanding requests can share an existing stack just like a pickup.
  // Clothing already in a pocket is counted separately by packedGear.
  for (const [id] of bag.incoming ?? []) {
    if (light(id) || bag.packed?.(id) > 0) continue
    const slot = slotOf(id)
    if (!seen.has(slot)) packed.push({ id, slot })
    seen.add(slot)
  }
  return packed
}
export const kinds = (s, bag, items = carried(s, bag), gear = bag.wornTools()) =>
  stored(items, gear, bag).concat(packedGear(s, bag, gear))

// The player can browse one stack of empties even with every pocket full.
export const inPockets = (s, bag, items, gear) => kinds(s, bag, items, gear).filter(item => item.slot !== 'rests')

// A piece of the starting outfit can go straight on where nothing is worn,
// unless a canvas jacket or gaiters would hide it. A jump while the host
// answers doesn't take away that space.
const covers = { top: 'coat', bottom: 'legs' }
export function bareFor(s, bag, id, restore = false) {
  const place = wearPlace(id)
  if (place === 'head') return !s.helmet && !bag.hat
  if (place === 'helmet') return !heldHelmet(s)
  if (place === 'back') return !bag.hasPack
  if (place === 'ear') return bag.linked && !bag.hasToken
  if (place === 'watch' || place === 'light') return !bag.owned(id) && bag.wornTools([id])[place] === id
  if (place === 'coat' || place === 'legs') return !bag.layer(place)
  if (!place) return false
  return covers[place] ? (restore || !bag.layer?.(covers[place])) && !wornGarment(bag, place) : !bag.wornPair(place)
}
const mayReturnToBody = (s, bag, id) => bareFor(s, bag, id, bag.returningWear?.has(id)) && !bag.packed(id)
// Only one piece can use that spare place, even if two identical hats are
// lying side by side.
function reserved(s, bag, place) {
  return [...bag.incoming?.keys() ?? []].some(k => wearPlace(k) === place && mayReturnToBody(s, bag, k)) &&
    inPockets(s, bag, carried(s, bag, false)).length > space(bag)
}
export const placeReserved = (s, bag, id) => reserved(s, bag, wearPlace(id))
export const headReserved = (s, bag) => reserved(s, bag, 'head')

// Count reservations on the phone, but not the pieces which will have
// to go straight on. Older saves can really have more than the limit.
export function usedPockets(s, bag, items) {
  const used = inPockets(s, bag, items).length, limit = space(bag)
  if (used <= limit || !bag.incoming?.size) return used
  const places = new Set()
  for (const id of bag.incoming.keys()) {
    if (mayReturnToBody(s, bag, id)) places.add(wearPlace(id))
  }
  return Math.max(limit, used - places.size)
}

// The last copy only frees its pocket once a throw or gift is confirmed.
// A refusal would put the other copy straight back into that stack.
const stackStays = (bag, id) => bag.packed?.(id) > 1 || bag.incoming?.has(id)
const crowded = (s, bag, id) => placeReserved(s, bag, id) && stackStays(bag, id)

export function changeClip(s, bag, place, id) {
  const items = carried(s, bag)
  const size = gear => inPockets(s, bag, items, gear).length
  return bag.clip(place, id, (before, after) => size(after) <= Math.max(space(bag), size(before)))
}

// The worn piece goes in the other item's pocket during a swap. Taking
// it off or buying a new item needs a free pocket unless only the base is on.
export function roomToDress(s, bag, part, id) {
  const worn = wornGarment(bag, part)
  if (bag.ownsGarment(id) && !stackStays(bag, id)) return true
  return worn ? fits(s, bag, worn) : !reserved(s, bag, part)
}

export function changeGarment(s, bag, part, id) {
  if (part !== 'top' && part !== 'bottom') return false
  if (!canChangeShoes(s) || (wornGarment(bag, part) ?? null) === id || !roomToDress(s, bag, part, id)) return false
  return bag.wearGarment(part, id ?? baseLayers[part])
}

// A matching item can be swapped with a full bag. Removing the backpack
// must leave room for both its contents and the backpack itself.
export function changeWear(s, bag, place, id) {
  const stow = id === null
  if (place === 'back') {
    if (stow) return bag.pack && inPockets(s, bag).length < pocketSpace(bag) && bag.togglePack()
    return id === 'backpack' && !bag.pack && bag.togglePack()
  }
  if (place === 'head') {
    if (s.helmet) return stow && fits(s, bag, 'helmet') && toggleHelmet(s)
    if (id === 'helmet') return toggleHelmet(s)
    if (!stow && !isHat(id)) return false
    if (crowded(s, bag, id)) return false
    if (bag.hat && (stow || stackStays(bag, id)) && !fits(s, bag, bag.hat)) return false
    return bag.wearHat(id)
  }
  if (place === 'feet' || place === 'hands') {
    if (!canChangeShoes(s)) return false
    const previous = bag.wornPair(place)
    if (id === previous || crowded(s, bag, id) || previous && (stow || stackStays(bag, id)) && !fits(s, bag, previous)) return false
    return bag.wearPair(place, id)
  }
  if (layerRack.some(layer => layer.id === place)) {
    const part = place === 'coat' ? 'top' : place === 'legs' ? 'bottom' : null
    if (part && (stow ? !bag.layer(place) : allGarments[id]?.slot === part)) return changeGarment(s, bag, part, id)
    if (!canChangeShoes(s)) return false
    if (stow) return bag.layer(place) && fits(s, bag, place) && bag.toggleLayer(place)
    return id === place && !bag.layer(place) && bag.toggleLayer(place)
  }
  return changeClip(s, bag, place, id)
}

// A borrowed outer layer covers the place a returning jacket or trousers
// could occupy. A layer from the bag frees its own pocket instead.
export function tryOnLayer(s, bag, id) {
  if (!canChangeShoes(s) || id !== 'coat' && id !== 'legs') return false
  if (bag.hasLayer(id)) return changeWear(s, bag, id, bag.layer(id) ? null : id)
  return !reserved(s, bag, id === 'coat' ? 'top' : 'bottom') && bag.tryLayer(id)
}

// A new rack item doesn't vacate a pocket for the pair it replaces.
export function tryOnPair(s, bag, place, id) {
  if (!canChangeShoes(s)) return false
  const hands = place === 'hands'
  if (hands ? id !== 'hands' : place !== 'feet' || !shoeRack.some(pair => pair.id === id)) return false
  const previous = bag.wornPair(place)
  if (hands ? bag.hasLayer(id) : bag.hasPair(id)) return changeWear(s, bag, place, previous === id ? null : id)
  if (previous ? !fits(s, bag, previous) : reserved(s, bag, place)) return false
  return hands ? bag.tryLayer(id) : bag.tryPair(id)
}

export function fits(s, bag, ...ids) {
  // Checking space must not rearrange the shortcuts or write the bag.
  const here = new Set(inPockets(s, bag, carried(s, bag, false)).map(item => item.slot))
  const limit = Math.max(space(bag), here.size)
  const worn = new Set(Object.values(bag.wornTools(ids)))
  for (const id of ids) {
    if (bag.incoming?.has(id) && single(id)) return false
    if (light(id) || isRest(id)) continue
    if (worn.delete(id) && !(id === 'lens' ? bag.lenses : bag.owned?.(id) || bag.amount(id))) continue
    here.add(slotOf(id))
  }
  return here.size <= limit
}

// A snowman's eyes and buttons come off as one set. Never leave part
// of a set behind just because its stack is nearly full.
export function fitsDecoration(s, bag, id, n) {
  if (!fits(s, bag, id)) return false
  if (isFind(id)) return (s[id] ?? 0) + (bag.incoming?.get(id) ?? 0) + n <= handful[id]
  return !(single(id) && bag.portions(id)) && foodCount(bag) + n <= roomFor
}

// The space freed by planting a rocket may have been filled on the walk.
// Take back the one in reach, or the whole row from the inventory.
export function collectRockets(s, bag, one) {
  if (!s.planted.length || one && !s.planted.includes(one)) return false
  const gained = {}
  for (const p of one ? [one] : s.planted) {
    const id = p.rare ? rareIds[p.rare - 1] : 'rockets'
    gained[id] = (gained[id] ?? 0) + 1
  }
  if (!fits(s, bag, ...Object.keys(gained)) || !bag.takeStanding(gained)) return false
  s.planted = one ? s.planted.filter(p => p !== one) : []
  return gained
}

// A skewer takes a slot, but using the last stick or the last food in a
// slot frees one. Other mushroom or fish species still occupy their slot.
export function fitsSkewer(s, bag, from) {
  const n = bag.portions(from) + (bag.incoming?.get(from) ?? 0)
  if (left(from, n) > 1 && foodCount(bag) >= roomFor) return false
  if (s.sticks === 1 && !bag.incoming?.has('sticks')) return true
  if (n === 1) {
    const others = [...bag.foods(), ...(bag.incoming?.keys() ?? [])]
    if (!others.some(id => id !== from && slotOf(id) === slotOf(from))) return true
  }
  return inPockets(s, bag, carried(s, bag, false)).length < space(bag)
}

// What lies there for this player and is close and near the middle of view. What is
// `hidden` for a day can be taken once on that day, and is there for friends all the same.
export function lostPlay({ s, player, bag, ground, hidden = [] }) {
  const spots = [...lost, ...hidden].map(it => {
    // The floors of the ruin and of the old tower are not the land itself.
    const y = it.y?.(ground) ?? (it.day === undefined && !isTape(it.id) ? ground : player.surface)(it.x, it.z) + it.up
    if (it.id === mapperId) return {
      ...it, y, ...mapperBase(ground, y),
      get taken() { return bag.noted.devices.has(mapperId) },
      get mark() { return bag.claim?.mark },
    }
    const loose = it.flat && !it.y && !it.up
    if (!loose && !isSled(it.id) || it.lean) return { ...it, y, tip: it.lean ?? it.tip ?? 0 }
    // It lies as the hill or the rock does.
    const n = sin(it.a), c = cos(it.a), at = (along, across) => (loose ? player.surface : ground)(it.x - n * along + c * across, it.z - c * along - n * across)
    if (loose) return { ...it, y: (at(.05, 0) + at(-.05, 0)) / 2 + .002, tip: Math.atan((at(.05, 0) - at(-.05, 0)) / .1), bank: Math.atan((at(0, .05) - at(0, -.05)) / .1) }
    return { ...it, y: Math.max(y, (at(.4, 0) + at(-.4, 0)) / 2), tip: Math.atan((at(.4, 0) - at(-.4, 0)) / .8), bank: Math.atan((at(0, .17) - at(0, -.17)) / .34) }
  })
  // A claimed tool stays gone even if it has changed hands during the day.
  const has = (id, { winter, day, story: told } = {}) => winter && s.season !== 3 || told && !story() ||
    (isDevice(id) ? !bag.neural || bag.noted.devices.has(id) : isTape(id) ? bag.noted.tapes.has(id) :
      day !== undefined ? bag.hunted(id) === day : id === 'backpack' ? bag.hasPack || bag.incoming?.has(id) : bag.portions(id) > 0)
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
