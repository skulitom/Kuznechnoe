import { flatDepth, flatStep, furniture, rooms } from './flatPlan.js'
import { halfWidth, rise, stairBay, stairLocal, stairPoint } from './stairPlan.js'

// The big cushions of the corner sofa come off and make a house. Remembered: forts were built of
// them. The sizes are guessed from the sofa in the lounge, and all six are the same: `wide`
// across, `long` the other way, and `thick`. They stand on a short side, `long` high.
// Measured across the flat and along it, like the furniture.
const { abs, cos, sin, hypot, round } = Math
export const wide = 0.66, long = 0.88, thick = 0.13
// From wall to wall, so that one laid across ends flush with both.
export const span = long - thick
const [l, , r, b] = furniture.sofa, [, , end] = furniture.returnSeat

// Where each belongs: three to sit on, then the three behind them. `out` is the way that the good
// side faces, and `along` the way of its length.
const X = [1, 0, 0], D = [0, 0, 1], up = [0, 1, 0]
export const homes = [
  ...[5.77, 6.65].map(d => ({ at: [(l + r) / 2 + 0.06, 0.425, d], along: D, out: up })),
  { at: [(r + end) / 2, 0.425, 7.18], along: X, out: up },
  ...[5.77, 6.65].map(d => ({ at: [l + 0.135, 0.675, d], along: D, out: X, back: true })),
  { at: [end - 0.46, 0.675, b - 0.13], along: X, out: [0, 0, -1], back: true },
]
export const count = homes.length
// Those that lean against the back have to go before the ones to sit on.
export const behind = i => i + 3
export const seatRows = { sofa: [0, 1], returnSeat: [2] }

export const fresh = () => homes.map(() => ({ at: 'home' }))
// Quarter turns: which way the good side of a standing one faces. Even ones run across the flat.
const facing = [[0, 1], [1, 0], [0, -1], [-1, 0]]
const across = turn => turn % 2 === 0
// Half the footprint, across and along.
export function half({ at, turn }) {
  const other = at === 'up' ? thick : long
  return across(turn) ? [wide / 2, other / 2] : [other / 2, wide / 2]
}
const overlap = (p, q, spare = 0.012) => {
  const [a1, b1] = half(p), [a2, b2] = half(q)
  return abs(p.x - q.x) < a1 + a2 - spare && abs(p.d - q.d) < b1 + b2 - spare
}
const same = (p, x, d, turn) => p.at === 'up' && across(p.turn) === across(turn) && hypot(p.x - x, p.d - d) < 0.05
// Two walls, or one and an end, carry a cushion laid across.
export function carried(list, { x, d, turn }) {
  const [n, w] = across(turn) ? [[0, 1], [1, 0]] : [[1, 0], [0, 1]]
  const sides = [-1, 1].filter(k => list.some(p => same(p, x + k * span / 2 * n[0], d + k * span / 2 * n[1], turn)))
  const ends = [-1, 1].filter(k => list.some(p => same(p, x + k * (wide + thick) / 2 * w[0], d + k * (wide + thick) / 2 * w[1], turn + 1)))
  return { sides, ends, holds: sides.length === 2 || sides.length === 1 && ends.length > 0 }
}

const playrooms = ['living', 'balcony', 'nyusha', 'cactus', 'computer', 'kitchen'].map(name => rooms[name])
const margin = .07, squeeze = .06
const roomFor = (x, d, u = 0, v = 0) => playrooms.find(([l, a, r, b]) => x - u > l + margin && x + u < r - margin && d - v > a + margin && d + v < b - margin)
export function fits(list, piece, but = -1) {
  if (piece.at !== 'flat' && list.some((p, i) => i !== but && p.at === piece.at && overlap(p, piece))) return false
  const [u, v] = half(piece), { x, d } = piece
  if (!roomFor(x, d, u, v)) return false
  for (const name in furniture) {
    const [l, a, r, b] = furniture[name]
    if (x + u > l && x - u < r && d + v > a && d - v < b) return false
  }
  if (piece.at === 'roof') return carried(list.filter((_, i) => i !== but), piece).holds
  // One that stands and one that lies keep clear of each other, but a floor may be a tight fit.
  return !list.some((p, i) => i !== but && p.at === (piece.at === 'up' ? 'flat' : 'up') && overlap(p, piece, squeeze))
}
// Up to six cushions make a mattress. Two neighbours side by side
// support the same layer. A stepped pile can reach up from just one side.
function layer(list, i) {
  let height = 0
  for (let j = 0; j < i; j++) {
    if (list[j].at === 'flat' && overlap(list[i], list[j], .1)) height = Math.max(height, 1 + layer(list, j))
  }
  return height
}

export function level(list, i) {
  const p = list[i]
  if (p.at === 'up') return long / 2
  if (p.at === 'roof') return long + thick / 2
  return thick / 2 + thick * layer(list, i)
}

// Every place next to those that stand already where another one belongs.
export function joints(list, but) {
  const spots = [], add = (at, x, d, turn) => {
    const piece = { at, x: round(x * 1000) / 1000, d: round(d * 1000) / 1000, turn: (turn + 4) % 4 }
    if (!spots.some(p => p.at === at && across(p.turn) === across(turn) && hypot(p.x - x, p.d - d) < 0.05) && fits(list, piece, but)) spots.push(piece)
  }
  list.forEach((p, i) => {
    if (i === but || p.at !== 'up') return
    const [n, w] = across(p.turn) ? [[0, 1], [1, 0]] : [[1, 0], [0, 1]]
    for (const k of [-1, 1]) {
      const cell = [p.x + k * span / 2 * n[0], p.d + k * span / 2 * n[1]]
      add('up', p.x + k * span * n[0], p.d + k * span * n[1], p.turn)
      add('up', p.x + k * wide * w[0], p.d + k * wide * w[1], p.turn)
      for (const m of [-1, 1]) add('up', cell[0] + m * (wide + thick) / 2 * w[0], cell[1] + m * (wide + thick) / 2 * w[1], p.turn + 1)
      add('roof', ...cell, p.turn)
      if (!list.some((q, j) => j !== but && q.at === 'flat' && hypot(q.x - cell[0], q.d - cell[1]) < 0.1)) add('flat', ...cell, p.turn + 1)
    }
  })
  return spots
}
// In front of somebody at (x, d) who looks along (fx, fd): standing, or lying for whoever looks down.
export function inFront(list, but, { x, d, fx, fd, down }) {
  const turn = abs(fx) > abs(fd) ? fx > 0 ? 3 : 1 : fd > 0 ? 2 : 0
  for (const other of [0, 1]) for (const far of down ? [0.62, 0.75, 0.95, 1.2, 1.45] : [1.05, 0.9, 1.25, 1.5, 0.75]) {
    const piece = { at: down ? 'flat' : 'up', x: round((x + far * fx) * 100) / 100, d: round((d + far * fd) * 100) / 100, turn: (turn + other) % 4 }
    if (fits(list, piece, but)) return piece
  }
}

// One thing by one person: take a cushion, put it down somewhere, or back on the sofa.
export const canLift = (list, i) => list[i]?.at !== 'held' && !(list[i]?.at === 'home' && list[behind(i)]?.at === 'home')
export const heldBy = (list, slot) => list.findIndex(p => p.at === 'held' && p.by === slot)
export function apply(list, { act, n, piece }, slot) {
  if (!list[n]) return false
  if (act === 'lift') {
    if (!canLift(list, n) || heldBy(list, slot) >= 0) return false
    list[n] = { at: 'held', by: slot }
  } else {
    if (heldBy(list, slot) !== n || act === 'put' && !fits(list, piece, n)) return false
    list[n] = act === 'put' ? { ...piece } : { at: 'home' }
  }
  settle(list)
  return true
}
const slide = hypot(long, wide)
// On each axis the closest clear position is the starting point or an
// edge. Try the edge and either side at the precision shared with friends.
function nearest(origin, edges) {
  const values = new Set([origin])
  for (const edge of edges) {
    if (abs(edge - origin) > slide + .001) continue
    const at = mm(edge)
    for (let n = at - 1; n <= at + 1; n++) values.add(n / 1000)
  }
  return [...values].sort((a, b) => abs(a - origin) - abs(b - origin))
}

// Let the roof turn or slide up to its own diagonal in the same room.
// As with a placement by hand, it goes home only if there is no room.
function fall(list, i, roof) {
  const room = roomFor(roof.x, roof.d)
  let best = { at: 'home' }, distance = slide + 1e-9
  if (!room) return best
  const turns = [roof.turn, (roof.turn + 1) % 4]
  for (const turn of turns) {
    const piece = { ...roof, at: 'flat', turn }
    if (fits(list, piece, i)) return piece
  }
  const [l, a, r, b] = room
  const obstacles = Object.values(furniture).filter(([left, top, right, bottom]) => left < r && right > l && top < b && bottom > a)
  for (const wall of list) if (wall.at === 'up') {
    const [u, v] = half(wall)
    obstacles.push([wall.x - u + squeeze, wall.d - v + squeeze, wall.x + u - squeeze, wall.d + v - squeeze])
  }
  for (const turn of turns) {
    const [u, v] = half({ at: 'flat', turn })
    const xs = [l + margin + u, r - margin - u], ds = [a + margin + v, b - margin - v]
    for (const [left, top, right, bottom] of obstacles) {
      xs.push(left - u, right + u)
      ds.push(top - v, bottom + v)
    }
    // Discard blocked strips, leaving exact edge contacts to fits().
    const epsilon = 1e-9
    const depths = nearest(roof.d, ds).filter(d => d - v > a + margin && d + v < b - margin)
    for (const x of nearest(roof.x, xs)) {
      if (abs(x - roof.x) >= distance) break
      if (x - u <= l + margin || x + u >= r - margin) continue
      const strip = obstacles.filter(([left, , right]) => x + u > left + epsilon && x - u < right - epsilon)
      for (const d of depths) {
        if (strip.some(bounds => d + v > bounds[1] + epsilon && d - v < bounds[3] - epsilon)) continue
        const far = hypot(x - roof.x, d - roof.d)
        if (far >= distance) break
        const piece = { at: 'flat', x, d, turn }
        if (!fits(list, piece, i)) continue
        best = piece
        distance = far
        break
      }
    }
  }
  return best
}

export function settle(list) {
  list.forEach((p, i) => { if (p.at === 'roof' && !carried(list, p).holds) list[i] = fall(list, i, p) })
}

// Under every roof there is room for one, who looks out of the open end.
export function dens(list) {
  return list.flatMap((p, i) => {
    if (p.at !== 'roof') return []
    const w = across(p.turn) ? [1, 0] : [0, 1], { ends } = carried(list, p)
    return [{ i, x: p.x, d: p.d, ways: [-1, 1].map(k => ({ x: k * w[0], d: k * w[1], shut: ends.includes(k) })) }]
  })
}

// Nobody walks through a wall, or upright under a roof.
export function blocks(list, x, d, reach = 0.17) {
  return list.some(p => {
    if (p.at !== 'up' && p.at !== 'roof') return false
    const [u, v] = half(p), dx = Math.max(abs(x - p.x) - u, 0), dd = Math.max(abs(d - p.d) - v, 0)
    return dx * dx + dd * dd < reach * reach
  })
}

// How a cushion lies in space: its middle, the way of its length and the way of its good side.
export function pose(list, i) {
  const p = list[i]
  if (p.x == null) return homes[i]
  const at = [p.x, level(list, i), p.d], lean = 0.022 * sin(i * 7.3 + 1), c = cos(lean), s = sin(lean)
  if (p.at === 'up') { const [x, d] = facing[p.turn]; return { at, along: up, out: [x * c - d * s, 0, d * c + x * s] } }
  return { at, along: across(p.turn) ? [-s, 0, c] : [c, 0, s], out: up }
}
// Carried in front of the chest. (fx, fd) is the way ahead.
export const carriedAt = (x, d, fx, fd) => ({ at: [x + 0.44 * fx, 0.86, d + 0.44 * fd], along: up, out: [fx, 0, fd] })

// The box of a lying cushion in the town.
export function cushionBox(x, h, d, ax, ad, high) {
  const [X, Z] = stairPoint(x + halfWidth, -d - flatDepth), [U, W] = stairPoint(x + ax + halfWidth, -d - ad - flatDepth), floor = stairBay.sill + flatStep * rise
  return { x: X, y: floor + h - thick / 2, z: Z, a: Math.atan2(U - X, W - Z), top: floor + h + thick / 2, u: long / 2, v: wide / 2, low: floor + (high ? 0 : h - thick / 2) }
}
export function flatAt(x, z) {
  const p = stairLocal(x, z)
  return p && { x: p[0] - halfWidth, d: -p[1] - flatDepth }
}

// The state in a few letters for each cushion, and one deed.
const codes = { up: 'u', flat: 'f', roof: 'r' }, names = { u: 'up', f: 'flat', r: 'roof' }
const mm = v => round(v * 1000)
const writePiece = ({ at, x, d, turn }) => `${codes[at]}${mm(x)},${mm(d)},${turn}`
function readPiece(text) {
  const [, code, x, d, turn] = /^([ufr])(-?\d{1,4}),(-?\d{1,4}),([0-3])$/.exec(text) ?? []
  return code && { at: names[code], x: x / 1000, d: d / 1000, turn: +turn }
}
export const writeFort = list => list.map(p => p.at === 'home' ? 'h' : p.at === 'held' ? 'c' + p.by : writePiece(p)).join(' ')
export function readFort(text) {
  const parts = typeof text === 'string' && text.length < 160 ? text.split(' ') : []
  if (parts.length !== count) return
  const list = parts.map(t => t === 'h' ? { at: 'home' } : /^c[0-3]$/.test(t) ? { at: 'held', by: +t[1] } : readPiece(t))
  return list.every(Boolean) ? list : undefined
}
export const writeDeed = ({ act, n, piece }) => `${act} ${n}${piece ? ' ' + writePiece(piece) : ''}`
export function readDeed(text) {
  const [, act, n, rest] = /^(lift|home|put) (\d)(?: (\S+))?$/.exec(text) ?? [], piece = rest && readPiece(rest)
  if (!act || !homes[n] || (act === 'put') !== !!piece) return
  return { act, n: +n, ...(piece && { piece }) }
}
