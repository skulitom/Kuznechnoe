// The board ends stop short of the tracks, in the gap between the alders.
export const crossing = { west: 250.5, east: 279.75, z: -126.85, half: .75 }
const { west, east, z, half } = crossing
export const bridgeEnds = [
  { x: west, y: 13.55, z: z + .94, act: 'span' },
  { x: east, y: 14.57, z: z + .94, act: 'span' },
]

// A shallow ramp at either bank keeps the centre above the tall reeds.
export function bridgeFloor(x, atZ) {
  if (x < west || x > east || Math.abs(atZ - z) > half) return -Infinity
  return Math.min(14.18, 12.18 + .32 * (x - west), 13.22 + .32 * (east - x))
}
