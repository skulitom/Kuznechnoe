import { food, isFood } from './foodPlan.js'

// Bottles, jars and tumblers of real glass break when they hit something hard enough. The big
// lemonades and the spring water come in plastic, which only bounces.
const bottles = new Set('buratino kremsoda sayany pepsi borjomi ess4 ess17 narzan steklo kefirchik shipovnik'.split(' '))
const jars = new Set('ikra kabachok ogurtsy lecho honey jam gorchitsa hren dip-salsa dip-ranch nescafe'.split(' '))
const tumblers = new Set('kruzhka soktomat sokyabloko sokbereza gazirovka mors'.split(' '))
const inside = k => isFood(k) ? food(k).of ?? k : undefined
export const glassKind = k => {
  const id = inside(k)
  return bottles.has(id) ? 'bottle' : jars.has(id) ? 'jar' : tumblers.has(id) ? 'tumbler' : undefined
}
export const isGlass = k => !!glassKind(k)
export const emptyBottles = ['rest-buratino', 'rest-borjomi', 'rest-pepsi', 'rest-narzan', 'rest-sayany', 'rest-steklo']

// How fast it may come down on each kind of ground, in metres a second. A bottle that slips out
// of the hand survives on asphalt, and a good throw does not.
const limits = { ice: 8, stone: 7.3, concrete: 7.3, asphalt: 7.3, tile: 7.3, metal: 7.3, ballast: 7.5, gravel: 8, boards: 8.4, wood: 8.4, carriage: 8.4, earth: 12, grass: 14, leaves: 15, litter: 15, sand: 17 }
const packed = new Set(['stone', 'concrete', 'asphalt', 'metal', 'gravel', 'ballast'])
export const withstands = (kind, snowy = false) => snowy ? packed.has(kind) ? 10 : 25 : limits[kind] ?? 25
// Skimming along the ground counts for less than coming straight down on it.
export const blow = (into, along) => Math.hypot(into, .45 * along)

// Where the pieces go: the same for everybody. `far` is how far they scatter and `way` where to.
export function pieces({ s = 0 }, count, far = 1, way = [0, 0]) {
  let n = (s ^ 0x5bd1e995) >>> 0
  const random = () => { n = n + 0x6d2b79f5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  return Array.from({ length: count }, (_, i) => {
    const a = 2 * Math.PI * (i / count + .35 * random()), out = (.25 + 1.5 * random() ** 1.7) * far
    return { vx: Math.cos(a) * out + way[0], vz: Math.sin(a) * out + way[1], vy: (.5 + 1.7 * random()) * Math.sqrt(far), size: .45 + 1.1 * random() ** 2, turn: 2 * Math.PI * random(), lean: random(), long: .6 + .9 * random() }
  })
}
