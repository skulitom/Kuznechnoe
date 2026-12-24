import { shopFloor } from './shopFloor.js'
import { garageId } from './substationPlan.js'

// The old control house of the substation: the yard side of the long building whose other side
// is garages. Remembered: the age of the place, an entry hall with protective gear hanging on
// its right side, a dark corridor straight ahead of the entrance, rooms full of shining
// switches behind it, a telephone with a dial and a hum that never stops. The measurements, the
// duty room and the make of the switches are guesses. x runs to the right along the front as
// seen from the yard, d in from it, in metres.
const { PI, atan2, cos, hypot, max, min, sin, sqrt } = Math
export const yardLevel = 18.82, sill = 0.32, height = 3.3
export const corner = [454.9, -102.3], angle = atan2(-0.2, 31.6)
export const shell = { left: 0, right: 16.2, front: 0, back: 9.75 }
export const room = { left: 0.35, right: 15.8, front: 0.4, back: 9.6 }
export const level = yardLevel + sill

export const entry = { x: 7.6, w: -0.12, width: 0.96, height: 2.1, outwardAngle: 100 * PI / 180 }
export const opening = { left: 7.1, right: 8.1, top: 2.13 }
// The duty room looks out over the yard. The two panes on the right are milky: batteries stand
// behind them, and that room stays locked.
export const windows = [[1.3, 4.1], [10.6, 12.4], [13.4, 15.2]].map(([left, right], i) => ({ left, right, low: 0.95, high: 2.65, milky: i > 0 }))

// Thin walls, most with one way through: along d in a wall at x, along x in a wall at d.
export const inner = [
  { left: 5.55, right: 5.7, front: room.front, back: 3.4, gap: [1.5, 2.5], top: 2.1 },
  { left: 9.5, right: 9.65, front: room.front, back: 3.4 },
  { left: room.left, right: room.right, front: 3.4, back: 3.55, gap: [6.9, 8.3], top: 2.45 },
  { left: 6.75, right: 6.9, front: 3.55, back: 6.2, gap: [4.35, 5.35], top: 2.1 },
  { left: 8.3, right: 8.45, front: 3.55, back: 6.2, gap: [4.35, 5.35], top: 2.1 },
  { left: room.left, right: room.right, front: 6.2, back: 6.35, gap: [6.9, 8.3], top: 2.45 },
]
export const lengthways = wall => wall.right - wall.left > 1
const partitions = inner.flatMap(({ gap, top, ...wall }) => !gap ? [wall] : lengthways(wall)
  ? [{ ...wall, right: gap[0] }, { ...wall, left: gap[1] }] : [{ ...wall, back: gap[0] }, { ...wall, front: gap[1] }])

export const desk = { x: 2.7, d: 0.98, width: 2.2, depth: 0.8, top: 0.76 }
export const chair = [2.7, 1.82]
export const couch = { left: room.left, right: 1.2, front: 1.42, back: 3.38 }
export const shelf = { left: 4.4, right: 5.5, front: 3.05, back: 3.4 }
export const teaTable = { left: 4.4, right: 5.5, front: room.front, back: 0.9 }
export const bench = { left: 9.1, right: 9.5, front: 0.7, back: 3.1 }
export const poles = { left: 5.74, right: 6.84, front: 3.12, back: 3.4 }
export const racks = [{ left: 1.2, right: 6.3, front: 3.55, back: 4 }, { left: 1.2, right: 6.3, front: 5.75, back: 6.2 }, { left: room.left, right: 0.8, front: 3.55, back: 6.2 }]
export const boards = { left: 8.85, right: 15.4, front: 5.85, back: 6.2 }
export const cabinets = { left: 8.85, right: 13.1, front: 3.55, back: 3.95 }
export const panels = { left: 0.68, right: 15.47, front: 8.95, back: 9.55, count: 17 }
const battery = { left: 9.65, right: room.right, front: room.front, back: 3.4 }

const plan = shopFloor({
  name: 'powerHouse', id: garageId, title: ['Подстанция «Кузнечная»', 'Kuznechnaya substation'],
  corner, angle, ground: yardLevel, sill, height, room, shell, partitions, underfoot: 'boards',
  porch: [
    { left: 6.7, right: 8.5, near: 0, far: 1.05, top: sill },
    { left: 6.7, right: 8.5, near: 1.05, far: 1.38, top: sill / 2 },
  ],
  fittings: [
    { left: desk.x - desk.width / 2, right: desk.x + desk.width / 2, front: room.front, back: desk.d + desk.depth / 2 }, couch, shelf, teaTable, bench, poles, ...racks, boards, cabinets, battery,
    { left: room.left, right: room.right, front: panels.front, back: room.back },
  ],
  doors: [{ name: 'powerHouse', entry, opening, sound: 'timber' }],
})
// Floor boards in the two front rooms, tiles in the corridor and behind it.
export const powerHouse = { ...plan, floorAt(x, z) { return plan.coords(x, z)?.[1] > 3.5 ? 'tile' : 'boards' } }

// The bank behind the building would come up through its floor. The survey's grid is 4 m wide.
export function gradePowerHouse(raw) {
  const n = sqrt(raw.length), grid = 5600 / (n - 1)
  for (const x of [456, 460, 464, 468, 472]) raw[Math.round((-112 + 2800) / grid) * n + Math.round((x + 2800) / grid)] = Math.round(100 * (yardLevel + 0.05))
}
// The outer wall of the building from p to q in pieces around the door and the windows:
// [from, to, low, high, whether it is the plinth].
export function yardWall(p, q, low, foot, high) {
  const long = hypot(q[0] - p[0], q[1] - p[1])
  const along = Math.abs(q[1] - p[1]) < 1, here = along && hypot(p[0] - corner[0], p[1] - corner[1]) < 0.1, back = along && hypot(q[0] - corner[0], q[1] - corner[1]) < 0.1
  if (!here && !back) return [[0, long, low, foot, true], [0, long, foot, high, false]]
  const holes = [{ ...opening, low: 0, high: opening.top }, ...windows].map(h => ({ l: back ? long - h.right : h.left, r: back ? long - h.left : h.right, lo: level + h.low, hi: level + h.high })).sort((a, b) => a.l - b.l)
  const out = [], fill = (l, r, lo, hi) => {
    if (lo < foot) out.push([l, r, lo, min(hi, foot), true])
    if (hi > foot) out.push([l, r, max(lo, foot), hi, false])
  }
  let start = 0
  for (const { l, r, lo, hi } of holes) { fill(start, l, low, high); fill(l, r, low, lo); fill(l, r, hi, high); start = r }
  fill(start, long, low, high)
  return out
}

const at = (x, y, d) => { const [X, Z] = plan.point(x, d); return { x: X, y: level + y, z: Z } }
// The chair at the duty desk looks out of the window. The old sofa stands against the end wall.
export const houseSeats = [
  { ...at(chair[0], 0.47, chair[1]), a: angle + PI, width: 0.68, back: 1, pitch: 0, room: true },
  { ...at(couch.left + 0.42, 0.46, (couch.front + couch.back) / 2), a: angle + PI / 2, width: 1.86, back: 1, pitch: 0, edge: 0.05, room: true },
]

// ----- Helmets -----
// They hang in a row on the right of the hall. Anybody may take one, and it hangs there again afterwards.
export const helmets = [
  { color: 0xe9e6da, ru: 'белую', en: 'white' }, { color: 0xd8702a, ru: 'оранжевую', en: 'orange' }, { color: 0x7a4a2e, ru: 'старую коричневую', en: 'old brown' },
  { color: 0xb8322b, ru: 'красную', en: 'red' }, { color: 0xd9b13a, ru: 'жёлтую', en: 'yellow' },
].map((helmet, i) => ({ ...helmet, spot: [bench.right - 0.17, 1.8, 2.84 - 0.47 * i] }))
export const readHelmet = n => Number.isInteger(n) && n > 0 && n <= helmets.length ? n : undefined

// ----- Light -----
// The front rooms are always lit: somebody is on duty. The corridor and the rooms behind it stay
// dark until a visitor turns the key, and everybody on the walk sees the same.
export const keys = [
  { name: 'corridor', open: 'dutyCorridorOpen', at: 'dutyCorridorSwing', spot: [8.44, 1.42, 3.385] },
  { name: 'rooms', open: 'dutyRoomsOpen', at: 'dutyRoomsSwing', spot: [8.285, 1.42, 5.62] },
]

// ----- Telephone -----
// It stands on the duty desk. The receiver and the dial are doors as far as sharing goes, so
// everybody hears it and sees it off the hook.
export const phone = { u: -0.62, v: -0.02, turn: 0.3 }
export const dialling = 4.6, ringing = 17
export const phoneAt = at(desk.x - phone.u, desk.top + 0.09, desk.d - phone.v)

const ready = s => s.mode === 'walk' && !s.target && !s.jump && !s.wave && !s.binoculars
function off(s, eye, p) {
  const dx = p.x - s.x, dy = p.y - eye, dz = p.z - s.z, away = hypot(dx, dy, dz)
  const ahead = -sin(s.yaw) * dx - cos(s.yaw) * dz, aside = cos(s.yaw) * dx - sin(s.yaw) * dz
  return { away, off: ahead <= 0 ? PI : hypot(atan2(aside, ahead), atan2(-dy, hypot(dx, dz)) - s.pitch) }
}
const pegs = helmets.map(({ spot }) => at(...spot)), knobs = keys.map(({ spot }) => at(...spot))
// What can be done with whatever is in the middle of the view: { act, n, off }.
export function houseAction(s, eye, taken = []) {
  if (!ready(s) || !powerHouse.inside(s.x, s.z)) return
  const call = off(s, eye, phoneAt)
  if (call.away < 1.75 && call.off < 0.24) return { act: s.dutyPhoneOpen ? s.dutyDialOpen || s.dutyDialSwing || s.dutyDialled ? 'hang' : 'dial' : 'lift', off: call.off }
  if (s.seat) return
  let best
  const offer = (act, n, o) => { if (!best || o < best.off) best = { act, n, off: o } }
  knobs.forEach((p, i) => { const { away, off: o } = off(s, eye, p); if (away < 1.8 && o < 0.26) offer(s[keys[i].open] ? 'dark' : 'light', i, o) })
  pegs.forEach((p, i) => {
    const n = i + 1, { away, off: o } = off(s, eye, p)
    // Any free peg will do for the one on your head.
    if (away < 1.9 && o < 0.3 && (s.helmet === n || !taken.includes(n))) offer(s.helmet ? 'doff' : 'don', s.helmet || n, o)
  })
  return best
}
export function useHouse(s, { act, n }) {
  if (act === 'don') s.helmet = n
  else if (act === 'doff') delete s.helmet
  else if (act === 'light' || act === 'dark') s[keys[n].open] = act === 'light'
  else if (act === 'lift') s.dutyPhoneOpen = true
  else if (act === 'dial') s.dutyDialOpen = true
  else if (act === 'hang') s.dutyPhoneOpen = s.dutyDialOpen = s.dutyDialled = false
}
const moving = ['dutyPhoneSwing', 'dutyDialSwing', 'dutyPhoneOpen', 'dutyDialOpen', ...keys.map(key => key.at)]
// The dial runs round by itself and stops. Whoever leaves puts the receiver down.
export function advanceHouse(s, dt, reduced, friends = []) {
  const before = moving.map(key => s[key]).join()
  if (s.dutyPhoneOpen && ![s, ...friends].some(p => hypot(p.x - phoneAt.x, p.z - phoneAt.z) < 3.2)) s.dutyPhoneOpen = false
  if (!s.dutyPhoneOpen) s.dutyDialOpen = s.dutyDialled = false
  const go = (key, open, rate) => {
    const old = s[key] || 0, target = open ? 1 : 0
    if (old !== target) s[key] = reduced ? target : old + Math.sign(target - old) * min(dt * rate, Math.abs(target - old))
  }
  go('dutyPhoneSwing', s.dutyPhoneOpen, 3.2)
  go('dutyDialSwing', s.dutyDialOpen, s.dutyDialOpen ? 1 / dialling : 9)
  for (const { open, at } of keys) go(at, s[open], 12)
  // The number is dialled: it rings for a while, but there is nobody at the other end.
  if (s.dutyDialSwing === 1) { s.dutyDialOpen = false; s.dutyDialled = true; s.dutyCall = ringing }
  if (s.dutyCall) s.dutyCall = s.dutyPhoneOpen ? max(0, s.dutyCall - dt) : 0
  return before !== moving.map(key => s[key]).join()
}
// How far round the dial is while three figures are dialled: up to the stop and back, slower.
export const figures = [7, 3, 9]
export function dialTurn(t) {
  if (!(t > 0 && t < 1)) return 0
  const k = min(figures.length - 1, Math.floor(t * figures.length)), u = t * figures.length - k
  const far = (figures[k] + 2.2) / 12 * 2 * PI
  return -far * (u < 0.36 ? sin(u / 0.36 * PI / 2) : u < 0.86 ? 1 - (u - 0.36) / 0.5 : 0)
}
