import { site } from './allotmentPlan.js'

// The east and west arms of the junction by Priozerskoye 11 meet at
// (-213.2,-335.5). Along is positive towards the lake. Across is
// positive towards the cottages. Positions are estimates from winter views.
const angle = (-32 * Math.PI) / 180
const c = Math.cos(angle), s = Math.sin(angle)
export function cornerPoint(across, along) {
  return [-212.6 + c * across + s * along, -334.5 + s * across - c * along]
}

function boundary(start, end, height, paint, wire = false) {
  return [...cornerPoint(...start), ...cornerPoint(...end), paint, wire, height]
}
const timber = 0x726052
const green = 0x42715b
export const cornerBoundaries = [
  // Tall lapped boards and a cut-back tree at the bend. A pair of
  // braced mesh gates gives a view through to the low roofs behind.
  boundary([6.2, 5.2], [6.6, 21.9], 1.76, timber),
  boundary([6.6, 21.9], [6.8, 30.3], 1.7, 0x665447),
  boundary([6.9, 33.9], [7.2, 39.6], 1.55, 0x676957),
  boundary([6.2, 5.2], [7.72, 5.15], 1.76, timber),
  boundary([7.72, 5.15], [12.28, 5.08], 1.29, green, true),
  boundary([12.28, 5.08], [24.6, 5.03], 1.21, green, true),
  boundary([24.6, 5.03], [33.8, 4.76], 1.27, green, true),
  // The other corner is solid, with a long return under the pine.
  boundary([6.12, -3.82], [22, -3.95], 1.72, 0x726851),
  boundary([22, -3.95], [27.4, -4.1], 1.66, 0x819497),
  boundary([6.12, -3.82], [6.05, -24.9], 1.76, 0x675d4d),
  boundary([6.05, -24.9], [6.22, -33.4], 1.62, 0x655946),
  boundary([6.4, -37.4], [6.61, -47], 1.61, 0x807251),
]

// Ancillary timber buildings below the eaves of No. 24. Retain the
// mapped main house. The little gables face the lane to the south.
export const cornerHuts = [
  [site(...cornerPoint(12.28, 13.42), 5.85, 8.16, Math.PI + angle), 2.54, 1.91, 0x85543b],
  [site(...cornerPoint(17.48, 12.05), 3.67, 6.81, Math.PI + angle), 2.01, 1.08, 0x874533],
  [site(...cornerPoint(28.1, 13.14), 5.12, 6.96, Math.PI + angle), 2.61, 1.97, 0x965b37],
]

export const cornerCars = [
  [...cornerPoint(22.57, 8.63), angle - 0.08, 0xbdc2bb, 'car'],
  [...cornerPoint(-17.4, 6.94), angle + 0.071, 0x282f31, '4x4'],
  [...cornerPoint(-24.6, 6.27), angle + 3.06, 0x44494c, 'hatch'],
  [...cornerPoint(-25.26, -4.02), angle - 0.038, 0x999f9f, 'car'],
]

