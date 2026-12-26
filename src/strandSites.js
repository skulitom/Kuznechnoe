import { bridgeFloor } from './wireCrossing.js'
import { yardLevel } from './powerHousePlan.js'
import { foldRoom } from './foldRoomPlan.js'

export const hookSpots = [
  { x: 1182.8, z: 112.95, a: .72, up: .65, tall: .23 },
  { x: 937.7, z: -161.4, a: -.45, up: .65, tall: .23 },
]
export const wireSpots = [{ x: 435.5, z: -110, a: -1, up: .87, tall: .23 }]

export const practiceRings = [
  { x: 1164.8, y: 29.524, z: 111.45 },
  { x: 919.7, y: 25.27675, z: -153.9 },
].map(land => ({ act: 'anchor', ...land, y: land.y + 3.6, land }))

export const rescueRings = [
  { from: { x: 278, z: -120 }, land: { x: 255, y: 12.0125, z: -120 } },
  { from: { x: 1522, z: -609 }, land: { x: 1497, y: 32.175, z: -609 } },
].map(({ from, land }) => ({ act: 'anchor', ...land, y: land.y + 3.6, land, from }))

export const wireEnds = [
  { x: 437, y: 20.36, z: -100.6 },
  { x: 424.85, y: foldRoom.balcony + .4, z: foldRoom.front - .54 },
]
export const strandSites = [
  { act: 'wire', ...wireEnds[0] },
  { act: 'wire', ...wireEnds[1] },
  { act: 'latch', x: 421.15, y: foldRoom.balcony + .4, z: foldRoom.front - .54 },
  { act: 'a', x: 410, y: 20.05, z: -100.6 },
  { act: 'b', x: 444, y: 20.05, z: -100.6 },
  { act: 'anchor', x: 423, y: 24.45, z: -97.4, powered: true, land: { x: 423, z: -98.6 } },
  { act: 'anchor', x: 411, y: 22.35, z: -97.9, land: { x: 411, z: -99 } },
  { act: 'anchor', x: 453, y: 22.35, z: -97.9, land: { x: 453, z: -99 } },
]

// Each plate includes the narrow joint on either side of the visible tread.
const { balcony: top, x: turn } = foldRoom, start = wireEnds[0].x, lane = -99, end = foldRoom.front - 1.2
const half = 1.1, steps = 16, run = (start - turn - half) / steps, rise = (top - yardLevel) / steps
const links = 6, reach = (end - lane - half) / links
export const plates = [
  ...Array.from({ length: steps }, (_, i) => ({
    x: start - run * (i + .5), y: yardLevel + rise * (i + 1), z: lane, w: run, d: half * 2,
  })),
  { x: turn, y: top, z: lane, w: half * 2, d: half * 2 },
  ...Array.from({ length: links }, (_, i) => ({
    x: turn, y: top, z: lane + half + reach * (i + .5), w: half * 2, d: reach,
  })),
]
export function strandFloor(x, z, s) {
  if (s.strandSpan && x < 300) return bridgeFloor(x, z)
  if (!s.strandPower || x < turn - half || x > start || z < lane - half || z > end) return -Infinity
  if (x <= turn + half) return top
  if (z > lane + half) return -Infinity
  return plates[Math.floor((start - x) / run)].y
}
