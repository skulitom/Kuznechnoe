import { oldSet } from './litterPlan.js'
import { binApronLift } from './shopPlan.js'

// The portable set lies face down at the wire end of the discarded TV,
// across the road from 4 Novostroyek.
export const mapperId = 'karta'
const { a } = oldSet, out = .4, along = -.17 // Clear of the loose wires.
export const mapperSpot = {
  id: mapperId, x: oldSet.x - out * Math.sin(a) + along * Math.cos(a),
  z: oldSet.z + out * Math.cos(a) + along * Math.sin(a), a: .12 - a,
  up: binApronLift + .006, tall: .1, story: true,
}

// Follow the paving along the hinge. The television sits level on its own
// feet, so the loose end of its lead can be a few centimetres higher.
export function mapperBase(ground, y) {
  const { x, z, a } = mapperSpot
  const at = d => ground(x + d * Math.sin(a), z + d * Math.cos(a))
  return { tip: Math.atan2(at(0) - at(.16), .16), wireRise: ground(oldSet.x, oldSet.z) + oldSet.lift - y }
}

// How long the first look at it takes: everything walked until then is drawn again, from the start.
export const replayTime = 3.4
// The lamp on it shows for a moment every few seconds. How bright it is, from 0 to 1.
export const lampPeriod = 2.6
export function lampAt(time) {
  const t = time % lampPeriod
  return t > .5 ? 0 : Math.sin(Math.PI * t / .5) ** 2
}
