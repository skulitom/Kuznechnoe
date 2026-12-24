// Blueberries and lingonberries on the forest floor under the conifers. They
// come on top of the checked patches in foragePlan.js, which lie farther apart.
import { hash } from './fallenSticks.js'
import { berryPatches, plantBed } from './foragePlan.js'
import { rooted } from './mushroomPlan.js'

const { floor, ceil, hypot } = Math

// Squares of half a metre where something small grows that a fern would hide.
// `found` hears of each new place.
export function smallPlaces(found = () => {}) {
  const squares = new Set(), key = (i, j) => i * 16384 + j
  return {
    add(x, z, r) {
      for (let i = floor(2 * (x - r)); i <= floor(2 * (x + r)); i++) for (let j = floor(2 * (z - r)); j <= floor(2 * (z + r)); j++) squares.add(key(i, j))
      found(x, z)
    },
    has: (x, z) => squares.has(key(floor(2 * x), floor(2 * z))),
  }
}

const cell = 12, share = .62, apart = 3.6
export const lowBerries = ['blueberry', 'lingonberry']

// What grows within a radius. Each corner of the forest is worked out once, so
// a bush that was picked stays the same one. `clear` says where the ground is
// free, `spare` keeps a single bush off smaller things, and `grown` hears of
// the plants of each new patch and where its middle is.
export function berrySpots(woods, ground, clear = () => true, spare = () => true, grown = () => {}) {
  const known = new Map(), taken = new Map(), key = (i, j) => i * 4096 + j
  for (const [x, z] of berryPatches) {
    const k = key(floor(x / cell), floor(z / cell))
    taken.set(k, [...taken.get(k) ?? [], [x, z]])
  }
  function free(x, z, i, j) {
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++)
      if (taken.get(key(a, b))?.some(([u, v]) => hypot(u - x, v - z) < apart)) return false
    return clear(x, z)
  }
  function corner(i, j) {
    const k = key(i, j)
    if (known.has(k)) return known.get(k)
    const found = []
    known.set(k, found)
    if (hash(i, j, 21) > share) return found
    const x = (i + .15 + .7 * hash(i, j, 22)) * cell, z = (j + .15 + .7 * hash(i, j, 23)) * cell
    let trees = 0, leafy = 0
    woods.each(x, z, 9, (a, b, tall, broad) => {
      if (hypot(a - x, b - z) > 9) return
      trees++
      leafy += broad
    })
    if (trees < 5 || leafy > .45 * trees || !free(x, z, i, j)) return found
    // Lingonberries like more light, blueberries the deeper shade.
    const kind = lowBerries[hash(i, j, 24) < (trees > 9 ? .72 : .52) ? 0 : 1]
    plantBed(found, kind, x, z, (a, b) => clear(a, b) && !rooted(woods, a, b) && spare(a, b))
    for (const p of found) p.y = ground(p.x, p.z)
    if (found.length) grown(found, x, z)
    return found
  }
  return (x, z, r) => {
    const near = []
    // A patch can reach over into the next corner.
    for (let i = floor((x - r - 2) / cell); i < ceil((x + r + 2) / cell); i++) for (let j = floor((z - r - 2) / cell); j < ceil((z + r + 2) / cell); j++)
      for (const p of corner(i, j)) if (hypot(p.x - x, p.z - z) < r) near.push(p)
    return near
  }
}
