import { periods, skies } from './conditions.js'
import { sockets } from './dialPlan.js'
import { story } from './gameMode.js'
import { feederAction, feederSupply } from './feeder.js'
import { shopFloor } from './shopFloor.js'
import { garageId } from './substationPlan.js'

// The old control house of the substation: the yard side of the long building whose other side
// is garages. Remembered: the age of the place, the main door in the end wall by the gate and
// another one that was used less, an entry hall with protective gear hanging on its right side, a
// dark corridor straight ahead of the entrance, rooms full of shining switches along it, a
// telephone with a dial and a hum that never stops. The measurements, the duty room, the place of
// the second door and the make of the switches are guesses. x runs to the right along the front as
// seen from the yard, d in from it, in metres. The main door is at the far end of x.
const { PI, atan2, cos, hypot, max, min, sin, sqrt } = Math
export const yardLevel = 18.82, sill = 0.32, height = 3.3
export const corner = [454.9, -102.3], angle = atan2(-0.2, 31.6)
export const shell = { left: 0, right: 31.6, front: 0, back: 9.75 }
export const room = { left: 0.35, right: 31.2, front: 0.4, back: 9.6 }
export const level = yardLevel + sill

export const entry = { x: 7.6, w: -0.12, width: 0.96, height: 2.1, outwardAngle: 100 * PI / 180 }
export const opening = { left: 7.1, right: 8.1, top: 2.13 }
// The main door has two leaves and a pane over them. Here u runs to the right along the end wall
// as seen from the gate, which is the same as d.
export const mainEntry = { x: 3.225, w: -0.12, width: 0.95, height: 2.34, pair: true, outwardAngle: 100 * PI / 180 }
export const mainOpening = { left: 1.775, right: 3.725, top: 2.37, pane: 2.86 }
// The duty room looks out over the yard. The two panes on the right are milky: batteries stand
// behind them, and that room stays locked.
export const windows = [[1.3, 4.1], [10.6, 12.4], [13.4, 15.2]].map(([left, right], i) => ({ left, right, low: 0.95, high: 2.65, milky: i > 0 }))

// Thin walls, most with one way through: along d in a wall at x, along x in a wall at d.
export const inner = [
  { left: 5.55, right: 5.7, front: room.front, back: 3.4, gap: [1.5, 2.5], top: 2.1 },
  { left: 9.5, right: 9.65, front: room.front, back: 3.4, gap: [2.1, 3.25], top: 2.3 },
  { left: room.left, right: 9.65, front: 3.4, back: 3.55, gap: [6.9, 8.3], top: 2.45 },
  // The long corridor from the main hall, with the room of the control desk on its right.
  { left: 9.65, right: 20, front: 3.4, back: 3.55, gap: [16.5, 17.7], top: 2.1 },
  { left: 20, right: 27.15, front: 3.4, back: 3.55, gap: [24.9, 26.4], top: 2.45 },
  { left: 9.65, right: 27.15, front: 1.8, back: 1.95 },
  { left: 27.15, right: 27.3, front: room.front, back: room.back, gap: [2.05, 3.35], top: 2.45 },
  { left: 27.3, right: room.right, front: 5.6, back: 5.75 },
  { left: 15.8, right: 15.95, front: 3.55, back: room.back, gap: [4.35, 5.35], top: 2.1 },
  { left: 6.75, right: 6.9, front: 3.55, back: 6.2, gap: [4.35, 5.35], top: 2.1 },
  { left: 8.3, right: 8.45, front: 3.55, back: 6.2, gap: [4.35, 5.35], top: 2.1 },
  { left: room.left, right: 15.8, front: 6.2, back: 6.35, gap: [6.9, 8.3], top: 2.45 },
]
export const lengthways = wall => wall.right - wall.left > 1
const partitions = inner.flatMap(({ gap, top, ...wall }) => !gap ? [wall] : lengthways(wall)
  ? [{ ...wall, right: gap[0] }, { ...wall, left: gap[1] }] : [{ ...wall, back: gap[0] }, { ...wall, front: gap[1] }])

export const desk = { x: 2.7, d: 0.98, width: 2.2, depth: 0.8, top: 0.76 }
export const chair = [2.7, 1.82]
export const couch = { left: room.left, right: 1.2, front: 1.42, back: 3.38 }
export const shelf = { left: 4.4, right: 5.5, front: 3.05, back: 3.4 }
export const teaTable = { left: 4.4, right: 5.5, front: room.front, back: 0.9 }
export const bench = { left: 28.7, right: 31.1, front: 5.2, back: 5.6 }
export const poles = { left: 27.4, right: 28.5, front: 5.32, back: 5.6 }
export const racks = [{ left: 1.2, right: 6.3, front: 3.55, back: 4 }, { left: 1.2, right: 6.3, front: 5.75, back: 6.2 }, { left: room.left, right: 0.8, front: 3.55, back: 6.2 }]
export const boards = { left: 8.85, right: 15.4, front: 5.85, back: 6.2 }
export const cabinets = { left: 8.85, right: 15.65, front: 3.55, back: 3.95 }
export const panels = { left: 0.68, right: 15.47, front: 8.95, back: 9.55, count: 17 }
// The room next to the main hall: a desk of keys and lamps faces a second wall of panels, and more
// copper switches stand behind whoever sits there.
export const farPanels = { left: 16.3, right: 26.74, front: 8.95, back: 9.55, count: 12 }
export const keyDesk = { left: 19.1, right: 24.1, front: 6.35, back: 7.25 }
export const farBoards = { left: 18.5, right: 23.9, front: 3.55, back: 3.9 }
export const farChair = [21.6, 5.72]
const battery = { left: 9.65, right: 27.15, front: room.front, back: 1.8 }, store = { left: 27.3, right: room.right, front: 5.75, back: room.back }

const plan = shopFloor({
  name: 'powerHouse', id: garageId, title: ['Подстанция «Кузнечная»', 'Kuznechnaya substation'],
  corner, angle, ground: yardLevel, sill, height, room, shell, partitions, underfoot: 'boards',
  porch: [
    { left: 6.7, right: 8.5, near: 0, far: 1.05, top: sill },
    { left: 6.7, right: 8.5, near: 1.05, far: 1.38, top: sill / 2 },
    { wall: 'right', left: 1.35, right: 4.15, near: 0, far: 1.35, top: sill },
    { wall: 'right', left: 1.35, right: 4.15, near: 1.35, far: 1.7, top: sill / 2 },
  ],
  fittings: [
    { left: desk.x - desk.width / 2, right: desk.x + desk.width / 2, front: room.front, back: desk.d + desk.depth / 2 }, couch, shelf, teaTable, bench, poles, ...racks, boards, cabinets, battery, store, keyDesk, farBoards,
    { left: room.left, right: 27.15, front: panels.front, back: room.back },
  ],
  doors: [{ name: 'powerHouse', entry, opening, sound: 'timber' }, { name: 'powerHouseMain', entry: mainEntry, opening: mainOpening, wall: 'right', sound: 'timber' }],
})
// Which lamps light a place. The two halls and the duty room are the front, the rest is behind them.
export function zoneOf(x, d) {
  if (x > 27.225) return d < 5.675 ? 'front' : 'rooms'
  if (d < 3.475) return x < 9.575 ? 'front' : 'corridor'
  return d < 6.275 && x > 6.825 && x < 8.375 ? 'corridor' : 'rooms'
}
// Floor boards in the front rooms, tiles in the corridors and behind them.
export const powerHouse = { ...plan, floorAt(x, z) { const p = plan.coords(x, z); return p && zoneOf(...p) !== 'front' ? 'tile' : 'boards' } }

// The entrance hall shares the floor and lighting, but sits on the
// other side of the partition from both phones.
export function inDutyRoom(x, z) {
  if (!powerHouse.inside(x, z)) return false
  const [u, d] = powerHouse.coords(x, z)
  return u < inner[0].left && d < inner[0].back
}

// The bank behind the building would come up through its floor. The survey's grid is 4 m wide.
export function gradePowerHouse(raw) {
  const n = sqrt(raw.length), grid = 5600 / (n - 1)
  for (const x of [456, 460, 464, 468, 472, 476]) raw[Math.round((-112 + 2800) / grid) * n + Math.round((x + 2800) / grid)] = Math.round(100 * (yardLevel + 0.05))
}
// The outer wall of the building from p to q in pieces around the door and the windows:
// [from, to, low, high, whether it is the plinth].
const far = plan.point(shell.right, 0)
export function yardWall(p, q, low, foot, high) {
  const long = hypot(q[0] - p[0], q[1] - p[1])
  const front = Math.abs(q[1] - p[1]) < 1, end = Math.abs(q[0] - p[0]) < 1, from = front ? corner : far, starts = ([x, z]) => (front || end) && hypot(x - from[0], z - from[1]) < 0.12
  const here = starts(p), back = starts(q)
  if (!here && !back) return [[0, long, low, foot, true], [0, long, foot, high, false]]
  const holes = (front ? [{ ...opening, low: 0, high: opening.top }, ...windows] : [{ ...mainOpening, low: 0, high: mainOpening.pane }]).map(h => ({ l: back ? long - h.right : h.left, r: back ? long - h.left : h.right, lo: level + h.low, hi: level + h.high })).sort((a, b) => a.l - b.l)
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
// The chair at the duty desk looks out of the window and the one at the keys looks at the panels. The old sofa stands against the end wall.
export const houseSeats = [
  { ...at(chair[0], 0.47, chair[1]), a: angle + PI, width: 0.68, back: 1, pitch: 0, room: true },
  { ...at(farChair[0], 0.47, farChair[1]), a: angle, width: 0.68, back: 1, pitch: 0, room: true },
  { ...at(couch.left + 0.42, 0.46, (couch.front + couch.back) / 2), a: angle + PI / 2, width: 1.86, back: 1, pitch: 0, edge: 0.05, room: true },
]

// ----- Helmets -----
// They hang in a row on the right of the main hall. Anybody may take one, and it hangs there again afterwards.
export const helmets = [
  { color: 0xe9e6da, ru: 'белую', en: 'white' }, { color: 0xd8702a, ru: 'оранжевую', en: 'orange' }, { color: 0x7a4a2e, ru: 'старую коричневую', en: 'old brown' },
  { color: 0xb8322b, ru: 'красную', en: 'red' }, { color: 0xd9b13a, ru: 'жёлтую', en: 'yellow' },
].map((helmet, i) => ({ ...helmet, spot: [bench.left + 0.26 + 0.47 * i, 1.8, bench.back - 0.17] }))
export const readHelmet = n => Number.isInteger(n) && n > 0 && n <= helmets.length ? n : undefined
// Only the one on the head stops a stone. Either way its peg stays empty.
export const heldHelmet = s => readHelmet(s.helmet) ?? readHelmet(s.packedHelmet)
export function toggleHelmet(s) {
  const n = heldHelmet(s)
  if (!n) return false
  if (s.helmet) {
    delete s.helmet
    s.packedHelmet = n
  } else {
    delete s.packedHelmet
    s.helmet = n
  }
  return true
}

// ----- Light -----
// The front rooms are always lit: somebody is on duty. The corridors and the rooms along them stay
// dark until a visitor turns a key, and everybody on the walk sees the same. Each circuit can be
// turned on from either end. A spot is a place on a wall and the way that wall looks.
export const keys = [
  { name: 'corridor', open: 'dutyCorridorOpen', at: 'dutyCorridorSwing', spots: [[27.312, 1.42, 3.66, 1, 0], [8.44, 1.42, 3.385, 0, -1]] },
  { name: 'rooms', open: 'dutyRoomsOpen', at: 'dutyRoomsSwing', spots: [[24.6, 1.42, 3.385, 0, -1], [8.285, 1.42, 5.62, -1, 0]] },
]

// ----- Telephone -----
// It stands on the duty desk. The receiver and the dial are doors as far as sharing goes, so
// everybody hears it and sees it off the hook.
export const phone = { u: -0.62, v: -0.02, turn: 0.3 }
export const dialling = 4.6, ringing = 17
export const phoneAt = at(desk.x - phone.u, desk.top + 0.09, desk.d - phone.v)
export const directPhone = { u: -.86, v: .2 }
export const directAt = at(desk.x - directPhone.u, desk.top + .115, desk.d - directPhone.v - .015)

export const feederAt = at(2.75, 1.84, 3.33)
const tagAt = at(2.75, 1.625, 3.33)
export function feederTarget(s, eye) {
  if (!story() || !ready(s) || s.seat || s.ride || s.cast || s.climb || s.onShoulders || s.hold ||
    Math.abs(s.x - feederAt.x) > 2 || Math.abs(s.z - feederAt.z) > 2 || !inDutyRoom(s.x, s.z)) return
  const { away, off: miss } = off(s, eye, feederAt)
  const tag = off(s, eye, tagAt)
  if (tag.away < 2 && tag.off < miss && tag.off < .025 + Math.atan2(.12, Math.max(.35, tag.away)))
    return { kind: 'feeder', what: feederAction(s) === 'test' ? 'test' : 'tag', off: tag.off, at: tagAt }
  if (away < 2 && miss < .06 + Math.atan2(.2, Math.max(.5, away)))
    return { kind: 'feeder', what: feederAction(s), off: Math.max(0, miss - .1), at: feederAt }
}

const ready = s => s.mode === 'walk' && !s.target && !s.jump && !s.wave && !s.binoculars
function off(s, eye, p) {
  const dx = p.x - s.x, dy = p.y - eye, dz = p.z - s.z, away = hypot(dx, dy, dz)
  const ahead = -sin(s.yaw) * dx - cos(s.yaw) * dz, aside = cos(s.yaw) * dx - sin(s.yaw) * dz
  return { away, off: ahead <= 0 ? PI : hypot(atan2(aside, ahead), atan2(-dy, hypot(dx, dz)) - s.pitch) }
}
const pegs = helmets.map(({ spot }) => at(...spot)), knobs = keys.flatMap(({ spots }, n) => spots.map(([x, y, d]) => ({ ...at(x, y, d), n })))
// What can be done with whatever is in the middle of the view: { act, n, off }.
export function houseAction(s, eye, taken = []) {
  if (!ready(s) || !powerHouse.inside(s.x, s.z)) return
  const call = off(s, eye, phoneAt)
  if (call.away < 1.75 && call.off < 0.24) {
    const busy = s.dutyDialOpen || s.dutyDialSwing || s.dutyDialled || s.dutyLine?.full
    return { act: !s.dutyPhoneOpen ? 'lift' : busy ? 'hang' : 'dial', off: call.off }
  }
  if (s.seat) return
  let best
  const offer = (act, n, o) => { if (!best || o < best.off) best = { act, n, off: o } }
  knobs.forEach(p => { const { away, off: o } = off(s, eye, p); if (away < 1.8 && o < 0.26) offer(s[keys[p.n].open] ? 'dark' : 'light', p.n, o) })
  const mine = heldHelmet(s)
  // Keep the place for a helmet being picked up or returned by the host.
  if (!mine && s.helmetPending) return best
  pegs.forEach((p, i) => {
    const n = i + 1, { away, off: o } = off(s, eye, p)
    if (away < 1.9 && o < 0.3 && (mine === n || !taken.includes(n))) offer(mine ? 'doff' : 'don', mine || n, o)
  })
  return best
}
export function useHouse(s, { act, n }) {
  if (act === 'don' && !s.helmetPending && !heldHelmet(s) && readHelmet(n)) s.helmet = n
  else if (act === 'doff' && heldHelmet(s) === n) {
    delete s.helmet
    delete s.packedHelmet
  } else if (act === 'light' || act === 'dark') s[keys[n].open] = act === 'light'
  else if (act === 'lift') s.dutyPhoneOpen = true
  else if (act === 'dial') s.dutyDialOpen = true
  else if (act === 'hang') s.dutyPhoneOpen = s.dutyDialOpen = s.dutyDialled = false
}
const moving = ['dutyPhoneSwing', 'dutyDialSwing', 'dutyPhoneOpen', 'dutyDialOpen', ...keys.map(key => key.at)]
// With an aerial listening beside the telephone the line is not dead, and whoever lifts the receiver
// is heard. Nobody speaks. There are short tones in three groups, over and over: as many as the
// number of the season, of the time of day and of the weather that somebody has chosen.
const beside = 4
const atPhone = p => hypot(p.x - phoneAt.x, p.z - phoneAt.z) < 3.2 && inDutyRoom(p.x, p.z)
export const onLine = s => !!s.deck?.air && hypot(s.deck.x - phoneAt.x, s.deck.z - phoneAt.z) < beside &&
  Math.abs(s.deck.y - phoneAt.y) < 2.5 && inDutyRoom(s.deck.x, s.deck.z)
export const lampBanks = [4, periods.length, skies.length]
export const groups = s => [s.season + 1, max(0, periods.indexOf(s.timeOfDay)) + 1, max(0, skies.indexOf(s.weather)) + 1]
// Return true in the gap after the last group.
export function stepTones(s, line, dt, sound, at) {
  line.lit = max(0, line.lit - dt)
  if ((line.wait -= dt) > 0) return
  if (line.left > 0) {
    sound('pip', at)
    // Count what actually sounded. Leave the three banks lit in the
    // pause between answers, including the changed middle group.
    if (!line.lamps || line.restart) {
      line.lamps = [0, 0, 0]
      line.restart = false
    }
    line.lamps[line.group]++
    line.lit = 0.2
    line.left--
    line.wait += 0.42
  } else {
    if (++line.group === 3) {
      line.restart = true
      return true
    }
    line.left = line.hour && line.group === 1 ? periods.indexOf(line.hour) + 1 : (line.tones ?? groups(s))[line.group]
    line.wait += line.group ? 0.9 : 2.4
  }
}
function speak(s, dt, sound, dial) {
  const there = s.dutyPhoneOpen && s.dutyPhoneSwing === 1 && !s.dutyDialOpen && feederSupply(s) > .5 && onLine(s)
  if (!there) return void delete s.dutyLine
  const full = dial === sockets.length && story()
  if (s.dutyLine?.full !== full) {
    if (!s.dutyLine) sound('pickup', phoneAt)
    s.dutyLine = { wait: 2.2, group: -1, left: 0, lit: 0, full, tones: full ? groups(s) : null }
  }
  s.dutyCall = 0
  const line = s.dutyLine
  if (line.group === -1) line.local = atPhone(s)
  else if (line.local && !atPhone(s)) line.local = false
  if (!stepTones(s, line, dt, sound, phoneAt)) return
  if (line.local) line.listened = true
  line.group = -1
  if (!line.tones) return
  if (!line.hour) {
    line.firstLocal = line.local
    line.hour = line.tones[1] === 1 ? 'night' : 'morning'
  } else {
    if (line.firstLocal && line.local) s.lastCall = line.tones
    delete line.hour
    line.tones = null
  }
}
// The dial runs round by itself and stops. Whoever leaves puts the receiver down.
export function advanceHouse(s, dt, reduced, friends = [], sound = () => {}, dial) {
  const before = moving.map(key => s[key]).join(), hour = s.dutyLine?.hour, busy = s.dutyLine?.full
  const lit = s.dutyLine?.lit > 0
  if (s.dutyPhoneOpen && !atPhone(s) && !friends.some(p => atPhone(p.told ?? p))) s.dutyPhoneOpen = false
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
  speak(s, dt, sound, dial)
  if (s.dutyCall) s.dutyCall = s.dutyPhoneOpen ? max(0, s.dutyCall - dt) : 0
  return before !== moving.map(key => s[key]).join() || hour !== s.dutyLine?.hour || busy !== s.dutyLine?.full ||
    lit !== (s.dutyLine?.lit > 0)
}
// How far round the dial is while three figures are dialled: up to the stop and back, slower.
export const figures = [7, 3, 9]
export function dialTurn(t) {
  if (!(t > 0 && t < 1)) return 0
  const k = min(figures.length - 1, Math.floor(t * figures.length)), u = t * figures.length - k
  const far = (figures[k] + 2.2) / 12 * 2 * PI
  return -far * (u < 0.36 ? sin(u / 0.36 * PI / 2) : u < 0.86 ? 1 - (u - 0.36) / 0.5 : 0)
}
