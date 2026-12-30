import { goodMushrooms } from './mushroomPlan.js'
import { inPieces, wholeFish } from './fishPlan.js'
import { bounds } from './outskirts.js'

// A campfire: how it burns, what it does to bread, sausages and potatoes, and
// how friends are told about it. Wood is counted in sticks.
const { max, min, exp, hypot, sin, cos, PI, ceil, round } = Math

// A log keeps it going for as long as twelve more.
export const need = 4, most = 12, logWood = 12
// Seconds that one stick feeds the flames, and that the coals glow after them.
export const stickTime = 46, coalTime = 190
// Below this the coals are too cold to toast on or to catch a new stick.
export const warm = .14
// How far from the middle a walker can still see to it, and where they stop.
export const reach = 2.75, ring = .46
// Cold ones are gone after a while. Old fire rings stay where they are.
export const coldLife = 420, mostFires = 6
export const bakeTime = 40, mostPotatoes = 4

// Old fire rings among the rocks in the forest. Each spot was checked in the
// finished world: soft level ground with room for two logs beside it. The last
// number turns the logs, so that they leave the best view open.
export const camps = [
  [1398.2, -480, 2.2], [631.7, -140, 1.2], [1158, 926.3, 3], [1262.5, -1000.3, 0], [-806.7, -1252.1, 0],
  [-1184.7, -634.7, 1.5], [-1462.3, -1331.9, 2.5], [1635.2, -398.2, 0], [-1292.3, 1300, .6],
]

// A new plot tests every root against every fire ring. Only measure
// the full distance when the ring is close enough along the first axis.
export function clearOfCamps(x, z, radius) {
  for (const camp of camps) {
    const dx = camp[0] - x
    if (Math.abs(dx) <= radius && Math.hypot(dx, camp[1] - z) <= radius) return false
  }
  return true
}

export const log = { length: 1.9, thick: .17, away: 1.62, seat: .33 }
// Two logs at an angle to one another, facing the fire.
export const logsAt = ([x, z, turn]) => [-.95, .95].map(side => {
  const a = turn + side
  return { x: x + sin(a) * log.away, z: z + cos(a) * log.away, a: -a }
})

export function makeFire(id, x, y, z, a = 0) {
  return { id, x, y, z, a, wood: 0, lit: false, heat: 0, coal: 0, burnt: false, cold: 0, potatoes: [] }
}
export const campFires = ground => camps.map(([x, z, a], i) => {
  const fire = makeFire(i + 1, x, ground(x, z), z, a)
  // Somebody was here before.
  fire.burnt = fire.old = true
  return fire
})

export const sticksIn = f => ceil(f.wood - 1e-6)
export const ready = f => !f.lit && f.wood >= need - 1e-6
export const hot = f => f.lit || f.coal > warm
export const canAdd = f => f.wood <= most - 1

export function addStick(f) {
  if (!canAdd(f)) return false
  f.wood += 1
  f.cold = 0
  // Coals that still glow set it alight.
  if (!f.lit && f.coal > warm) f.lit = f.burnt = true
  return true
}
export function light(f) {
  if (!ready(f)) return false
  f.lit = f.burnt = true
  f.cold = 0
  return true
}

// How wet it is: rain hurries a fire along and quenches the coals.
export const wetness = weather => weather === 'rain' || weather === 'thunderstorm' ? 1 : weather === 'snow' ? .3 : 0
export function burn(f, dt, wet = 0) {
  f.damp = wet
  const flames = f.lit ? min(1, .34 + f.wood / 7) * (1 - .4 * wet) : 0
  f.heat += (flames - f.heat) * (1 - exp(-dt / (flames > f.heat ? 3.4 : 1.6)))
  if (!f.lit && f.heat < .004) f.heat = 0
  if (f.lit) {
    f.wood = max(0, f.wood - dt / stickTime * (1 + 1.5 * wet))
    f.coal = min(1, f.coal + dt / 30)
    if (!f.wood) f.lit = false
  } else if (f.coal) f.coal = max(0, f.coal - dt / coalTime * (1 + 3 * wet))
  else f.cold += dt
  if (hot(f)) for (let i = 0; i < f.potatoes.length; i++) f.potatoes[i] = min(bakeTime, f.potatoes[i] + dt)
}
export const baked = f => f.potatoes.filter(age => age >= bakeTime).length
// How brightly it lights up what stands around.
export const glow = f => max(f.heat, .3 * f.coal)

// What goes on a stick, and what that makes. Each is a slice or a sausage from
// a whole loaf or packet.
export const onStick = { borodinsky: 'fire-bread', darnitsky: 'fire-bread', sosiski: 'fire-sausage', ...Object.fromEntries(goodMushrooms.map(id => [id, 'fire-mushroom'])),
  ...Object.fromEntries(wholeFish.map(id => [id, 'fire-fish'])), ...Object.fromEntries(inPieces.map(id => [id, 'fire-chunks'])) }
export const skewers = ['fire-bread', 'fire-sausage', 'fire-mushroom', 'fire-fish', 'fire-chunks']
export const isSkewer = id => skewers.includes(id)
// Both the fire prompt and the bag use one portion of the chosen food.
// Each kind of skewer has one browning value, so never overwrite another.
export function skewerFor(s, bag, from) {
  const id = onStick[from]
  if (id && s.sticks > 0 && bag.portions(from) > 0 && !bag.lent.has(from) && !bag.portions(id) && !bag.incoming?.has(id)) return id
}
// Browning runs from 0 to 1. Around the middle it is golden and best, and at
// the end it is charcoal. Seconds from raw to burnt over a good flame.
export const toastTime = { 'fire-bread': 19, 'fire-sausage': 27, 'fire-mushroom': 23, 'fire-fish': 26, 'fire-chunks': 30 }
export const golden = [.3, .72]
export const done = toast => toast >= golden[0] && toast <= golden[1]
export const toastPower = f => f.lit ? .55 + .45 * f.heat : f.coal > warm ? .3 + .5 * f.coal : 0
export const toasted = (id, toast, dt, f) => min(1, toast + dt * toastPower(f) / toastTime[id])

// Everything about one fire, short enough for a message.
const trim = (n, k = 100) => round(n * k) / k
export const writeFire = f => JSON.stringify({
  i: f.id, x: trim(f.x), y: trim(f.y), z: trim(f.z), a: trim(f.a), w: trim(f.wood), h: trim(f.heat), c: trim(f.coal), ...(f.lit && { l: 1 }), ...(f.burnt && { b: 1 }),
  ...(f.cold > 1 && { o: round(f.cold) }), ...(f.potatoes.length && { p: f.potatoes.map(round) }),
})
const within = (v, low, high) => Number.isFinite(v) && v >= low && v <= high
const whole = (v, high) => Number.isInteger(v) && v >= 1 && v <= high
const parse = text => {
  try { return JSON.parse(text) } catch { /* Not one of ours. */ }
}
const spot = p => within(p.x, bounds.west, bounds.east) && within(p.z, bounds.north, bounds.south)
export function readFire(text) {
  const p = parse(text)
  if (!p || typeof p !== 'object') return
  const { i, x, y, z, a, w, h, c, o = 0, p: potatoes = [] } = p
  if (!whole(i, 1e9) || !spot(p) || !within(y, -50, 300) || !within(a, -7, 7) || !within(w, 0, most + logWood) || !within(h, 0, 1) || !within(c, 0, 1) || !within(o, 0, 1e6) ||
      !Array.isArray(potatoes) || potatoes.length > mostPotatoes || !potatoes.every(age => within(age, 0, bakeTime))) return
  return { ...makeFire(i, x, y, z, a), wood: w, heat: h, coal: c, lit: p.l === 1, burnt: p.b === 1, cold: o, potatoes }
}
// What a guest asks the host for. The first stick also says where.
export const deeds = ['lay', 'add', 'light', 'bury', 'dig']
export const writeDeed = ({ act, fire, x, z }) => JSON.stringify(act === 'lay' ? { o: act, x: trim(x), z: trim(z) } : { o: act, i: fire.id })
export function readDeed(text) {
  const p = parse(text)
  if (!p || !deeds.includes(p.o)) return
  if (p.o === 'lay') return spot(p) ? { act: p.o, x: p.x, z: p.z } : undefined
  return whole(p.i, 1e9) ? { act: p.o, id: p.i } : undefined
}

// The middle of the ground in view, no farther than an arm and a step away.
export function aimedGround({ x, y, z }, yaw, pitch, ground) {
  const down = max(.42, min(1.2, pitch)), away = max(1.25, min(2.3, (y - ground(x, z)) / Math.tan(down)))
  const at = { x: x - sin(yaw) * away, z: z - cos(yaw) * away }
  return { ...at, y: ground(at.x, at.z) }
}
// Nearby places to try when that one will not do.
export const around = ({ x, z }) => [{ x, z }, ...[.35, .7].flatMap(r => Array.from({ length: 8 }, (_, i) => ({ x: x + r * cos(i * PI / 4), z: z + r * sin(i * PI / 4) })))]

// Is it the fire they look at? It is as wide as the ring and as tall as the
// flames.
export function aimsAt(f, eye, yaw, pitch) {
  const c = cos(pitch), dx = -sin(yaw) * c, dy = -sin(pitch), dz = -cos(yaw) * c
  const ax = f.x - eye.x, az = f.z - eye.z, d = hypot(ax, az)
  if (d > reach) return Infinity
  let best = Infinity
  for (const lift of [0, .3, .3 + .5 * f.heat]) {
    const ay = f.y + lift - eye.y, along = ax * dx + ay * dy + az * dz
    if (along > 0) best = min(best, hypot(ax - dx * along, ay - dy * along, az - dz * along))
  }
  return best < .5 + .05 * d ? d : Infinity
}
