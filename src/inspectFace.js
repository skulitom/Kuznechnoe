import { Vector3 } from 'three'
import { dialId } from './dialPlan.js'
import { mapperId } from './mapperPlan.js'

// Clip coordinates of the four corners. Allow a sliver of the bevel to
// leave the picture, but the middle and the stamped digit must be in view.
export function plateInFrame(facing, corners) {
  return facing >= .72 && corners.every(({ x, y }) => Math.abs(x) <= 1.07 && Math.abs(y) <= 1.07)
}

export function visiblePlate(plane, camera) {
  if (!plane) return false
  const normal = new Vector3(0, 0, 1).transformDirection(plane.matrixWorld)
  const { width, height } = plane.geometry.parameters
  const corners = []
  for (const x of [-.5, .5]) for (const y of [-.5, .5])
    corners.push(new Vector3(width * x, height * y, 0).applyMatrix4(plane.matrixWorld).project(camera))
  return plateInFrame(normal.z, corners)
}

// The paper alternative has two faces. Its reverse is a square fitted
// inside the stage, with the same pan and magnification as the front.
export function paperPlate(id, { yaw, pitch, zoom, panX, panY }, width, height) {
  const facing = id === dialId ? -Math.sin(pitch) : -Math.cos(yaw) * Math.cos(pitch)
  const edge = .76 * Math.min(width, height) * zoom / 360
  const [cx, cy] = id === mapperId ? [46, 80] : [0, 0]
  const corners = []
  for (const x of [-42, 42]) for (const y of [-20, 20])
    corners.push({ x: 2 * (panX + (cx + x) * edge / width), y: 2 * (panY + (cy + y) * edge / height) })
  return { back: facing > 0, clear: plateInFrame(facing, corners) }
}
