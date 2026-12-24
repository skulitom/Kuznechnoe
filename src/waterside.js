import { Matrix4, Vector3 } from 'three'
import { findPond } from './forestPondPlan.js'
import { marshGrowth } from './marshPlants.js'
import { pondGreens } from './pondPlan.js'
import { bankGrowth } from './streams.js'

// What grows in and along the water, and the stones that the water has left there. The page needs all of
// this only after the houses, and it is nothing but numbers, so the worker for the ground can settle it.
export function waterside(lakes, streams, H, roads) {
  const brooks = bankGrowth(streams, H, roads), marsh = marshGrowth(H, roads, streams, findPond(lakes))
  const ponds = pondGreens(lakes, streams.pondGround, (x, z, gap) => roads.blocked(x, z, null, gap))
  for (const name of ['tufts', 'shrubs', 'grass']) ponds[name] = new Float64Array(ponds[name])
  return { brooks, marsh, ponds }
}
// The memory behind all numbers in a part of the town, which goes over without a copy.
export const buffersIn = part => ArrayBuffer.isView(part) ? [part.buffer] : part?.constructor === Object ? Object.values(part).flatMap(buffersIn) : []

// Adds rows of numbers to a list of plants, and stones to the rocks: seven numbers each for turn, size and place.
export function sow(rows, list) {
  for (const v of rows) list.push(v)
}
export function strewStones(stones, rocks) {
  for (let i = 0; i < stones.length; i += 7) {
    const stone = new Matrix4().makeRotationY(stones[i])
    stone.scale(new Vector3(stones[i + 1], stones[i + 2], stones[i + 3]))
    stone.setPosition(stones[i + 4], stones[i + 5], stones[i + 6])
    rocks.push([stone])
  }
}
