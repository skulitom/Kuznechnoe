import { yardWindows, cactusWindow } from './flatPlan.js'
import { halfWidth, pitch, stairBay, stairLights, yardOpening, gableOpening } from './stairPlan.js'

// 4 Novostroyek on one grid. The storeys follow the stairwell and the flat
// that can be walked into, and every window hangs from the same line on all
// four sides. July 2020 photograph by 3dfxVoodoo3 for the arrangement. The
// garden side and the north end are estimates.
const { sin, cos, abs } = Math

export const storeys = 5
export const plinthTop = 1.37
export const joint = 0.036
export const reveal = 0.12
export const eaves = 17.15
// The brown stair panel, and the flat beside it on either hand.
export const stairWidth = 2.93
const beside = halfWidth + yardWindows.kitchen.x

// Heights above the level of the building used by its walls.
export function levels(base) {
  const step = stairBay.sill - base
  const floor = n => step + (n + 0.5) * pitch
  return { step, floor, parapet: floor(storeys) }
}

const { sill, head } = yardWindows.kitchen
const plain = { width: yardWindows.computer.width, sill, head, style: 'sash' }
const wide = { width: yardWindows.kitchen.width, sill, head, style: 'sash' }
const triple = { width: cactusWindow.width, sill: cactusWindow.sill, head: cactusWindow.head, style: 'triple' }
// The lounge and the enclosed loggia at the back of the flat.
const lounge = { width: 2.65, sill: 0.935, head, style: 'triple' }
const balcony = { width: 2.04, sill: 0.935, head, style: 'triple' }

// What stands on one wall: window columns, a stair panel, loggias and the
// vertical joints between the panels. u runs to the right from outside.
export function wallPlan({ length: L, angle, doors }) {
  const columns = [], loggias = [], seams = []
  const column = (u, kind, more) => columns.push({ u, ...kind, ...more })
  if (L < 1.24) return { role: 'return', columns, loggias, seams }
  if (abs(sin(angle)) < 0.5) {
    // Seen from outside, the windows stand right of the joint at the south
    // end and left of it at the north end.
    const south = angle > -1.5
    const u = 6.9713, edge = u - triple.width / 2 - 0.26
    column(south ? u : L - u, triple)
    seams.push(south ? edge : L - edge)
    return { role: 'gable', columns, loggias, seams }
  }
  if (sin(angle) > 0) {
    if (doors.length) {
      const [{ u }] = doors
      column(u - beside, wide)
      column(u + beside, wide)
      return { role: 'entrance', columns, loggias, seams, stair: u }
    }
    if (L < 4) {
      // The end wall's own panel shows as a narrow edge at the corner.
      const south = L > 3.2
      column(south ? 1.6162 : L / 2, plain)
      seams.push(south ? L - 0.3 : 0.3)
      return { role: 'corner', columns, loggias, seams }
    }
    column(L / 4, plain)
    column(L * 3 / 4, plain)
    seams.push(L / 2)
    return { role: 'recess', columns, loggias, seams }
  }
  if (L < 11) {
    column(1.665, lounge)
    column(4.87, balcony)
    column(8.2, plain)
    seams.push(3.42, 6.8)
    return { role: 'garden', columns, loggias, seams }
  }
  const count = L > 30 ? 14 : L > 15 ? 7 : 4, w = L / count
  const projecting = L > 30 ? [2, 3, 8, 9] : L > 15 ? [2, 3, 4] : []
  for (let j = 0; j < count; j++) {
    const u = (j + 0.5) * w
    if (projecting.includes(j)) loggias.push({ u, w, j })
    else column(u, plain)
    if (j && !(projecting.includes(j) && projecting.includes(j - 1))) seams.push(j * w)
  }
  return { role: 'garden', columns, loggias, seams }
}

// Every hole in one wall. `own` marks the windows of the flat, which bring
// their own sashes and the room behind them.
export function openings(side, base) {
  const { columns, stair, role } = wallPlan(side), { floor, step } = levels(base)
  const flat = yardOpening(side, base) || gableOpening(side, base)
  const holes = []
  for (const { u, width, sill, head, style } of columns)
    for (let n = 0; n < storeys; n++)
      holes.push({
        u, n, style, left: u - width / 2, right: u + width / 2, sill: floor(n) + sill, head: floor(n) + head,
        neighbour: n === 1 && role === 'entrance' && side.doors[0].node === 28 && u < stair,
        own: n === 1 && (role === 'garden' ? side.length < 11 && u < 6 : !!flat && abs((flat.left + flat.right) / 2 - u) < 0.01),
      })
  if (stair !== undefined)
    for (const { low, high, half } of stairLights)
      holes.push({ u: stair, n: -1, style: 'stair', left: stair - half, right: stair + half, sill: step + low, head: step + high,
        own: side.doors[0].node === 28 })
  return holes
}

// The bare ends of 7 and 8 Gagarina, tiled white like number 4. Joints and
// windows were measured on number 7 in two photographs by 3dfxVoodoo3, July
// 2020 (186306 and 186307), which agree within 10 cm. Both show the end with
// the loggias round its right-hand corner. The opposite end is taken to mirror
// it, and number 8 to repeat it.
const endHomes = new Map([[175525466, '7'], [69713250, '8']])
export const gagarinaPanel = id => endHomes.has(id)
export const tiledEnd = (id, L) => gagarinaPanel(id) && L > 11.2 && L < 43
export const endFoot = 0.56
export const endPitch = 2.895
export function endPlan({ id, length: L, angle }) {
  const photographed = cos(angle) > 0, at = u => (photographed ? u : L - u)
  const floor = n => endFoot + n * endPitch, u = at(7.46), width = 1.93
  return {
    floor,
    parapet: floor(storeys),
    seam: at(5.86),
    // Short joints between the panels under the roof. One carries on below.
    attic: [2.68, 5.86, 8.95].map(at).sort((a, b) => a - b),
    holes: Array.from({ length: storeys }, (_, n) => ({
      u, n, style: 'triple', left: u - width / 2, right: u + width / 2, sill: floor(n) + 0.94, head: floor(n) + 2.45,
    })),
    address: photographed && { left: 11.39, low: floor(0) + 2.01, number: endHomes.get(id) },
  }
}

// Paint on the end wall and beside the last entrance. Each strip is a piece
// of the sheet in tiledPaint.js, `scale` pixels to the metre, set out from
// the tile joints so that the paint thins along the same lines.
export const tile = 0.048
export const scale = 372
const cells = n => +(n * tile).toFixed(4)
export const paintStrips = [
  { id: 'end', wall: 'gable', left: cells(5), low: cells(29), width: cells(113), height: cells(17), at: [0, 0] },
  { id: 'far', wall: 'gable', left: cells(172), low: cells(29), width: cells(86), height: cells(17), at: [0, 312] },
  { id: 'porch', wall: 'entrance', left: cells(147), low: cells(29), width: cells(24), height: cells(15), at: [1560, 312] },
  { id: 'corner', wall: 'corner', left: cells(5), low: cells(29), width: cells(24), height: cells(15), at: [1560, 590] },
]
