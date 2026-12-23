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
// Open to the sky behind the fences: gardens and sheds, no forest.
export function cornerView(x, z) {
  const dx = x + 212.6, dz = z + 334.5, u = c * dx + s * dz, w = s * dx - c * dz
  return (u > 3 && u < 46 && w > -46 && w < 44) || (u > -30 && u <= 3 && w > -48 && w < 60)
}

// Along the highway both ways the wood by the road is bare in winter. Firs stand
// only at the far end of the lane.
export function cornerGrove(x, z) {
  const dx = x + 212.6, dz = z + 334.5, u = c * dx + s * dz, w = s * dx - c * dz
  return Math.hypot(u, w) < 135 && (u < 14 || Math.abs(w) > 60)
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
  // The other corner is solid and stands well back behind the pine. A few
  // bluish sheets close the lane side in front of the three pines.
  boundary([6.9, -8.1], [21.6, -8], 1.72, 0x5d5748),
  boundary([21.6, -8], [21.9, -5.7], 1.66, 0x819497),
  boundary([21.9, -5.7], [27.4, -5.8], 1.66, 0x819497),
  boundary([6.9, -8.1], [6.3, -24.9], 1.8, 0x5b594a),
  boundary([6.3, -24.9], [6.22, -33.4], 1.62, 0x575243),
  boundary([6.4, -37.4], [6.61, -47], 1.61, 0x807251),
]

// Ancillary timber buildings below the eaves of No. 24. Retain the
// mapped main house. The little gables face the lane to the south.
export const cornerHuts = [
  [site(...cornerPoint(11.4, 17.8), 5.85, 8.16, Math.PI + angle), 2.57, 1.91, 0x998574, 'aerial'],
  [site(...cornerPoint(12.42, 11.34), 3.67, 3.46, Math.PI + angle), 2.04, 0.96, 0x81513b],
  [site(...cornerPoint(23.79, 15.49), 6.14, 8.26, Math.PI + angle), 2.78, 2.12, 0x996042],
]

// The side entrance at No. 3 projects beyond the mapped rectangle.
export const dormId = 60770959
export function dormPorch({ x, z, angle, doors }) {
  const u = doors[0].u + 1.38, depth = 2.8
  const plan = site(
    x + Math.cos(angle) * u - Math.sin(angle) * depth / 2,
    z + Math.sin(angle) * u + Math.cos(angle) * depth / 2,
    5.42, depth, angle,
  )
  return { u, depth, width: plan.w, ring: plan.ring }
}

export const cornerCars = [
  [...cornerPoint(22.57, 8.63), angle - 0.08, 0xbdc2bb, 'car'],
  [...cornerPoint(-22.6, 5.23), angle + 3.21, 0x282f31, 'car'],
  [...cornerPoint(-27.6, 5.0), angle - 0.081, 0x465565, 'hatch'],
  [...cornerPoint(-18.31, -3.85), angle + 0.09, 0x999f9f, 'car'],
  [...cornerPoint(-43.5, 3.96), angle - 0.11, 0x943130, 'hatch'],
  [...cornerPoint(-51.3, -4.84), angle - 0.08, 0xc6c7bd, 'car'],
  [...cornerPoint(48.8, 4.61), angle + 3.166, 0x864237, 'van'],
]

