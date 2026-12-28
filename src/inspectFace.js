import { Box2, Vector3 } from 'three'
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
  const { width, height } = plane.userData?.stitches ?? plane.geometry.parameters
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
  const [cx, cy] = id === mapperId ? [46, 80] : id === 'coat' ? [0, 49] : [0, 0]
  const halfHeight = id === 'coat' ? 32 : 20
  const corners = []
  for (const x of [-42, 42]) for (const y of [-halfHeight, halfHeight])
    corners.push({ x: 2 * (panX + (cx + x) * edge / width), y: 2 * (panY + (cy + y) * edge / height) })
  return { back: facing > 0, clear: plateInFrame(facing, corners) }
}

// Project an interactive face in percentages, independent of the worker's bitmap size.
export function controlRect(tag, camera) {
  if (!tag?.userData.inspectFace) return null
  const { halfWidth: w, halfHeight: h, depth } = tag.userData.inspectFace
  const facing = new Vector3(0, 0, 1).transformDirection(tag.matrixWorld).transformDirection(camera.matrixWorldInverse)
  if (facing.z < .8) return null
  const bounds = new Box2(), corner = new Vector3()
  for (const x of [-w, w]) for (const y of [-h, h]) {
    corner.set(x, y, depth).applyMatrix4(tag.matrixWorld).project(camera)
    if (Math.abs(corner.x) > 1 || Math.abs(corner.y) > 1 || Math.abs(corner.z) > 1) return null
    bounds.expandByPoint(corner)
  }
  const { min, max } = bounds
  return { left: (1 + min.x) * 50, top: (1 - max.y) * 50, width: (max.x - min.x) * 50, height: (max.y - min.y) * 50 }
}
