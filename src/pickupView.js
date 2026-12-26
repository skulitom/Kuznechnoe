import { Matrix4, Quaternion, Vector3 } from 'three'
import { smooth } from './throwPose.js'

// The world item has already been collected. Its held model takes its
// place immediately, while the glove travels to it and closes around it.
export const contactTime = .115
export function pickupView(camera) {
  const target = new Vector3(), pose = new Matrix4(), inverse = new Matrix4()
  const saved = new Matrix4(), q = new Quaternion(), rotation = new Quaternion(), scale = new Vector3()
  const up = new Vector3(0, 1, 0)
  let loose
  // Restore the model before its next animation, including when a throw,
  // another pickup, or leaving the walk interrupts the reach.
  function reset() {
    if (loose) {
      saved.decompose(loose.position, loose.quaternion, loose.scale)
      loose = null
    }
  }
  function reach(group, hand, origin, age, source, free) {
    camera.updateWorldMatrix(true, false)
    target.copy(origin).applyMatrix4(camera.matrixWorldInverse)
    const depth = -target.z, lens = camera.projectionMatrix.elements
    if (depth < camera.near) return false
    const u = target.x * lens[0] / depth, v = target.y * lens[5] / depth
    // Keep the contact on the sightline, within arm's length. Turning
    // away smoothly gives control back to the ordinary pickup animation.
    const weight = free * (1 - smooth(Math.max(Math.abs(u), Math.abs(v)), .94, 1.28))
    if (!weight) return false
    const more = source === 'more', extend = smooth(age, 0, contactTime)
    const lift = smooth(age, .14, .34), hit = Math.min(.61, Math.max(.42, depth))
    target.multiplyScalar(hit / depth)
    const amount = weight * (more ? extend : 1) * (1 - lift)
    group.position.lerp(target, amount)
    // Turn across the body on long reaches so the forearm clears the grip.
    group.quaternion.premultiply(q.setFromAxisAngle(up, Math.atan(-u / lens[0]) * .72 * amount))
    if (more || age >= contactTime || !hand.userData.item) return true

    // Keep the object in its old frame until the fingers arrive. Move the
    // arm independently, then let the fitted grip own the object as usual.
    const approach = weight * (1 - extend)
    group.position.x += (.43 - u) * hit / lens[0] * approach
    group.position.y -= (1.38 + v) * hit / lens[5] * approach
    group.position.z += .16 * approach
    loose = hand.userData.item
    loose.updateMatrix()
    saved.copy(loose.matrix)
    group.updateMatrix()
    hand.updateMatrix()
    inverse.multiplyMatrices(group.matrix, hand.matrix).invert()
    // Blend in the item's parent frame. A bottle can start on its side,
    // whereas a shelf marker may only provide a centre.
    target.copy(origin).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(inverse)
    scale.setScalar(1 / group.scale.x)
    if (origin.rotation) {
      camera.getWorldQuaternion(q).multiply(group.quaternion).multiply(hand.quaternion).invert().multiply(rotation.copy(origin.rotation))
    } else q.identity()
    pose.compose(target, q, scale).multiply(saved)
    pose.decompose(target, q, scale)
    const grasp = weight * (1 - smooth(age, .045, contactTime))
    loose.position.lerp(target, grasp)
    loose.quaternion.slerp(q, grasp)
    loose.scale.lerp(scale, grasp)
    // Loose snow only forms a ball as the fingers cup it.
    if (source === 'scoop') loose.scale.multiplyScalar(Math.max(.001, smooth(age, .04, contactTime)))
    return true
  }
  return { reset, reach }
}
