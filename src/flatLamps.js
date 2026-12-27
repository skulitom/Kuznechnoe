import { flatDepth, flatStep, roomAt } from './flatPlan.js'
import { flatRoom, halfWidth, rise, stairBay, stairPoint } from './stairPlan.js'
import { powered } from './powerCut.js'
import { daylightAt } from './daylight.js'

// The lamps of the flat, in metres from its entrance like the furniture. `bulbs` are where the
// light comes from, `over` how high a small lamp hangs. `key` is the switch: across, up, along, and the way it faces. The
// switches of the hall, the lounge, the room with the cacti and the two small rooms are where
// photographs show them. The other four are estimates.
const plain = [1.1, 1.035, 0.96], yellow = [1.11, 0.96, 0.83], between = [1.105, 1, 0.905]
const candle = { power: 0.62, mean: 0.115, far: 0.95, even: 0.34, tint: [1.4, 0.8, 0.36] }
export const lamps = {
  hall: { room: 'hall', bulbs: [[1.5, 0.19], [4.6, 0.19]], tint: plain, key: [0.21, 1.44, 0.675, 1, 0] },
  living: { room: 'living', bulbs: [[1.25, 4.67]], tint: plain, key: [2.028, 1.47, 1.536, 0, 1] },
  cactus: { room: 'cactus', bulbs: [[4.795, 2.5]], tint: between, key: [3.4, 1.47, 3.92, 0, -1] },
  nyusha: { room: 'nyusha', bulbs: [[4.795, 5.4]], tint: between, key: [3.285, 1.47, 5.965, 1, 0] },
  computer: { room: 'computer', bulbs: [[4.8075, -2.5]], tint: between, key: [5.12, 1.47, -0.685, 0, -1] },
  passage: { room: 'passage', bulbs: [[2.6425, -1.89]], tint: yellow, key: [3.27, 1.47, -0.555, 0, 1] },
  toilet: { room: 'toilet', bulbs: [[1.02, -1.105]], tint: yellow, key: [2.121, 1.565, -1.895, 1, 0] },
  bath: { room: 'bath', bulbs: [[1.02, -2.375]], tint: yellow, key: [2.121, 1.565, -1.933, 1, 0] },
  kitchen: { room: 'kitchen', bulbs: [[1.6225, -4.265]], tint: yellow, key: [2.05, 1.47, -3.225, 0, -1] },
  // Three small ones: the blue lamp above the homework, the white ring beside the bed and the
  // long arm over the computer. Each has its button at its foot.
  homework: { room: 'living', bulbs: [[2.935, 4.33]], over: 0.985, power: 1.3, tint: [1.2, 0.98, 0.72], key: [2.96, 0.9, 4.33] },
  ring: { room: 'cactus', bulbs: [[4.068, 3.69]], over: 1.058, power: 0.9, tint: [1.06, 1.05, 1.02], key: [4.01, 0.98, 3.69] },
  desk: { room: 'computer', bulbs: [[4.0, -3.78]], over: 1.27, power: 2.8, tint: [1.12, 1.04, 0.92], key: [4.02, 1.15, -3.79] },
  // Candles, for when the power is out. They stand on something at the height `stands`.
  candleKitchen: { flame: true, room: 'kitchen', bulbs: [[2.385, -4.42]], stands: 0.7575, over: 0.92, key: [2.385, 0.87, -4.42], ...candle },
  candleLounge: { flame: true, room: 'living', bulbs: [[0.8, 5.93]], stands: 0.6152, over: 0.822, key: [0.8, 0.75, 5.93], ...candle },
  candleCactus: { flame: true, room: 'cactus', bulbs: [[3.46, 3.62]], stands: 0.862, over: 0.934, key: [3.46, 0.91, 3.62], ...candle },
}
export const lampNames = Object.keys(lamps)

// Somebody is at home: a light is on wherever the day does not reach. In the evening it is on in
// the lounge and the kitchen too, and the other rooms lie in the dusk until night. Winter days
// are short, and dark under cloud.
export function usual(name, s, timeOfDay = s.timeOfDay ?? 'daytime') {
  const { season, weather = 'clear' } = s
  const { room, over } = lamps[name]
  if (over) return false
  if (!['living', 'cactus', 'nyusha', 'computer', 'kitchen'].includes(room)) return true
  if (timeOfDay === 'night' || timeOfDay === 'whiteNight' || weather === 'thunderstorm') return true
  if (timeOfDay === 'evening') return season === 3 || room === 'living' || room === 'kitchen'
  return season === 3 && (timeOfDay === 'morning' || weather !== 'clear')
}

// Only what differs from the usual is kept, so everybody agrees without a word. It is
// forgotten when the hour changes what is usual.
export const switchedOn = (s, name) => usual(name, s) !== !!s.lamps?.[name]
export const lampOn = (s, name) => (lamps[name].flame || powered(s)) && switchedOn(s, name)
// Ease in automatic lighting over the last few minutes before the room
// changes its usual setting. Switches, candles and power cuts are immediate.
// Only the glow changes here. Each switch still has one shared on/off state.
export function lampGlow(s, name, { from, to, blend } = daylightAt(s)) {
  if (lamps[name].over || s.lamps?.[name] || !powered(s)) return +lampOn(s, name)
  const a = +usual(name, s, from)
  if (from === to || blend <= .98) return a
  const b = +usual(name, s, to)
  const t = Math.min(1, (blend - .98) / .02)
  return a + (b - a) * t * t * (3 - 2 * t)
}

export function settleLamps(s) {
  if (!s.lamps) return false
  let changed = false
  const before = s.lampsFor
  for (const name of lampNames) {
    if (!s.lamps[name] || !before || usual(name, before) === usual(name, s)) continue
    s.lamps[name] = false
    ;(s.doorsBy ??= {})['lamp ' + name] = { x: Infinity, z: Infinity }
    changed = true
  }
  if (!before || before.timeOfDay !== s.timeOfDay || before.season !== s.season || before.weather !== s.weather)
    s.lampsFor = { timeOfDay: s.timeOfDay, season: s.season, weather: s.weather }
  return changed
}
export function toggleLamp(s, name) {
  if (!lamps[name]) return false
  if (s.doorsBy) delete s.doorsBy['lamp ' + name]
  ;(s.lamps ??= {})[name] = !s.lamps[name]
  return true
}

const place = ([x, y, d]) => {
  const [X, Z] = stairPoint(halfWidth + x, -flatDepth - d)
  return { x: X, y: stairBay.sill + flatStep * rise + y, z: Z }
}
// A switch is reached from the room it looks into, a small lamp from the room it stands in.
const keys = lampNames.map(name => {
  const { room, key: [x, y, d, nx = 0, nd = 0], over } = lamps[name]
  return { name, at: place([x, y, d]), from: over ? room : roomAt(x + 0.1 * nx, d + 0.1 * nd) }
})
const { atan2, cos, hypot, sin } = Math

// The switch in the middle of the view, close enough to reach.
export function lampInView(s, eye) {
  if (s.mode !== 'walk' || s.target || s.jump || s.wave || s.binoculars || s.stairStep !== flatStep) return
  const room = flatRoom(s.x, s.z)
  if (!room) return
  let best, least = 0.24
  for (const { name, at, from } of keys) {
    if (from !== room) continue
    const dx = at.x - s.x, dy = at.y - eye, dz = at.z - s.z, away = hypot(dx, dy, dz)
    if (away > 1.7 || away < 0.05) continue
    const ahead = -sin(s.yaw) * dx - cos(s.yaw) * dz, aside = cos(s.yaw) * dx - sin(s.yaw) * dz
    if (ahead <= 0) continue
    const off = hypot(atan2(aside, ahead), atan2(-dy, hypot(dx, dz)) - s.pitch)
    if (off < least) [best, least] = [{ name, flame: !!lamps[name].flame, on: switchedOn(s, name), at }, off]
  }
  return best && { ...best, off: least }
}
