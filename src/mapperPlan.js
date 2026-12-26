import { oldSet } from './litterPlan.js'

// A device somebody has thrown out: a map that draws itself wherever its owner walks. It stands in front
// of the old television at the bins across from 4 Novostroyek, facing the house, and only in the story.
export const mapperId = 'karta'
const { a } = oldSet, out = .4, along = -.17 // Clear of the loose wires.
export const mapperSpot = { id: mapperId, x: oldSet.x - out * Math.sin(a) + along * Math.cos(a), z: oldSet.z + out * Math.cos(a) + along * Math.sin(a), a: .12 - a, up: .072, tall: .1, story: true } // On top of the paving.

// How long the first look at it takes: everything walked until then is drawn again, from the start.
export const replayTime = 3.4
// The lamp on it shows for a moment every few seconds. How bright it is, from 0 to 1.
export const lampPeriod = 2.6
export function lampAt(time) {
  const t = time % lampPeriod
  return t > .5 ? 0 : Math.sin(Math.PI * t / .5) ** 2
}
