// Feeding pigeons with sunflower seeds: a handful on the ground, and who comes for it.
// A handful is one message. Everybody lets the same seeds fall in the same places.
import { bounds } from './outskirts.js'

const { PI, abs, cos, floor, hypot, imul, max, min, round, sin, sqrt } = Math
const trim = n => round(n * 1000) / 1000

export const seedId = 'semechki'
export const perHandful = 28
// The arm goes out, the seeds leave the hand on the way, and it comes back.
export const strewTime = .95, strewAt = .4
// Nobody throws faster than this, so the host lets no more through.
export const strewRest = 700
// Seeds lie this long if nobody eats them, and never more than so many at once.
export const lieFor = 90, mostSeeds = 240
// How far the middle of a handful can fall from the feet, and how wide it spreads.
const nearest = 1.9, farthest = 3, least = 1.1, wide = .8

// How far each kind sees seeds on the ground.
export const notices = { pigeon: 45, sparrow: 18 }
// Handfuls this close together are one meal.
export const oneMeal = 7
// The flock stays about for this long after the last handful.
export const lingers = 45
// More pigeons join with every handful, until there are this many.
export const mostGuests = 22
export const newcomers = (n, seed) => (n === 1 ? 3 : 2) + seed % 2
// A flock worth remembering.
export const flockful = 10
// After a fright they keep away for a while.
export const calmAfter = [7, 11]

export function dice(seed) {
  let n = seed >>> 0
  const roll = () => (n = (imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 6; i++) roll()
  return roll
}

// Looking at the feet drops them close by, looking up throws them a little further, and a wall
// or a car in the way cuts it short. `open` tells whether somebody could stand at a spot.
export function handful(s, open = () => true, random = Math.random) {
  const down = max(0, s.pitch), eye = 1.6, free = r => open(s.x - sin(s.yaw) * r, s.z - cos(s.yaw) * r)
  let far = down > .2 ? max(nearest, min(farthest, eye / Math.tan(down))) : farthest - .5
  for (let r = .6; r < far + .4; r += .3) if (!free(r)) far = max(least, r - .7)
  return { x: trim(s.x), z: trim(s.z), yaw: trim(s.yaw % (2 * PI)), far: trim(far), seed: floor(random() * 0x100000000) }
}
export function readFeed(text) {
  let p
  try { p = JSON.parse(text) } catch { return }
  if (!p) return
  const { x, z, yaw, far, seed, at } = p
  if (![x, z, yaw, far].every(Number.isFinite) || x < bounds.west || x > bounds.east || z < bounds.north || z > bounds.south ||
      abs(yaw) > 7 || far < least || far > farthest || !Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) return
  // Older players send only the spread. The host can time those by arrival.
  return { x, z, yaw, far, seed, ...(Number.isSafeInteger(at) && at >= 0 && { at }) }
}
export const middle = ({ x, z, yaw, far }) => [x - sin(yaw) * far, z - cos(yaw) * far]

// Where every seed of a handful comes down, and after how long.
export function seedsOf(shot) {
  const roll = dice(shot.seed), [cx, cz] = middle(shot), list = []
  for (let i = 0; i < perHandful; i++) {
    const a = 2 * PI * roll(), r = wide * sqrt(roll()), along = 1.25 * r * cos(a), across = r * sin(a), sy = sin(shot.yaw), cy = cos(shot.yaw)
    list.push({ x: cx - sy * along + cy * across, z: cz - cy * along - sy * across, wait: .16 * roll(), time: .38 + .1 * shot.far * roll(), arc: .16 + .22 * roll(), turn: roll() })
  }
  return list
}

// Which way they come from over the roofs, or leave: the last stretch has to be free of houses.
// `clear` tells that for a straight line. Returns where they are first seen.
export function skyway([x, z], clear, roll) {
  const start = 2 * PI * roll(), far = 52 + 18 * roll()
  for (const free of [34, 24]) for (let i = 0; i < 12; i++) {
    const a = start + i * 5 * PI / 6, dx = sin(a), dz = cos(a)
    if (clear(x, z, x + dx * free, z + dz * free)) return { x: x + dx * far, z: z + dz * far, up: free > 30 ? 25 : 30 }
  }
}
export const near = (a, b, r) => hypot(a.x - b.x, a.z - b.z) < r
