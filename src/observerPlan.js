import { ruinsPoint } from './forestPlan.js'

// The two courses of concrete in the blind bay stand just behind v = -10.18.
// Keep the radio on the same local coordinates as its sound source.
const u = -2.2, v = -10.18
export const observerFace = 61 * Math.PI / 180
export function byBed(along, y, out = 0) {
  const [x, z] = ruinsPoint(u + along, v + out)
  return { x, y, z, face: observerFace }
}
export const bed = byBed(0, 26.437)
export const radioPosition = [1.03, .115, .235]
export const radioAt = byBed(radioPosition[0], bed.y + radioPosition[1], radioPosition[2])
