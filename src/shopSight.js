import { Frustum, Matrix4, Vector3 } from 'three'
import { alreadyDrawn } from './sameAgain.js'

// The software renderer has its programs from the first picture.
// Elsewhere, a wall may still be waiting for its shader.
export function wallReady(renderer, camera, wall) {
  return wall.visible && wall.material.visible && wall.layers.test(camera.layers) &&
    (renderer.software || alreadyDrawn(renderer, wall))
}

// Work in the room's own coordinates. Local Z points out of the shop.
// The opening covers the whole doorway, even when the door is shut.
export function shopView(opening, depth) {
  const view = new Matrix4(), inverse = new Matrix4(), frustum = new Frustum(), eye = new Vector3()

  function locate(camera, fixtures) {
    view.multiplyMatrices(camera.matrixWorldInverse, fixtures.matrixWorld)
    eye.setFromMatrixPosition(inverse.copy(view).invert())
    frustum.setFromProjectionMatrix(view.premultiply(camera.projectionMatrix), camera.coordinateSystem, camera.reversedDepth)
    // Keep the whole near plane on the same side of the wall as the eye.
    const lens = camera.projectionMatrix.elements
    return .05 + camera.near * Math.hypot(1, (1 + Math.abs(lens[8])) / lens[0], (1 + Math.abs(lens[9])) / lens[5])
  }

  function doorInView() {
    return eye.z > -depth && frustum.intersectsBox(opening)
  }

  // Only for stock inside a solid room viewed from outside. Project
  // the ends of the shelf onto the plane through the front wall.
  function missesEntrance({ min, max }) {
    const { x, z } = eye
    const near = (z + depth) / (z - max.z), far = (z + depth) / (z - min.z)
    return x + Math.min(near * (min.x - x), far * (min.x - x)) > opening.max.x ||
      x + Math.max(near * (max.x - x), far * (max.x - x)) < opening.min.x
  }

  return { eye, frustum, locate, doorInView, missesEntrance }
}
