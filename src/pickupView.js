import { Matrix4, Quaternion, Vector3 } from 'three'
import { smooth } from './throwPose.js'

// The world item has already been collected. Its held model takes its
// place immediately, while the glove travels to it and closes around it.
export const contactTime = .115
export function pickupView(camera) {
  const target = new Vector3(), pose = new Matrix4(), inverse = new Matrix4()
  const saved = new Matrix4(), q = new Quaternion(), rotation = new Quaternion(), scale = new Vector3()
  const up = new Vector3(0, 1, 0), wrist = new Vector3(), grip = new Quaternion()
  let loose
  // Restore the model before its next animation, including when a throw,
  // another pickup, or leaving the walk interrupts the reach.
  function reset() {
    if (loose) {
      saved.decompose(loose.position, loose.quaternion, loose.scale)
      loose = null
    }
  }
  function aim(group, origin, age, more, free, entering) {
    camera.updateWorldMatrix(true, false)
    target.copy(origin).applyMatrix4(camera.matrixWorldInverse)
    const depth = -target.z, lens = camera.projectionMatrix.elements
    if (depth < camera.near) return 0
    const u = target.x * lens[0] / depth, v = target.y * lens[5] / depth
    // Keep the contact on the sightline, within arm's length. Turning
    // away smoothly gives control back to the ordinary pickup animation.
    const weight = free * (1 - smooth(Math.max(Math.abs(u), Math.abs(v)), .94, 1.28))
    if (!weight) return 0
    const extend = smooth(age, 0, contactTime)
    const lift = smooth(age, .14, .34), hit = Math.min(.61, Math.max(.42, depth))
    target.multiplyScalar(hit / depth)
    const amount = weight * (more ? extend : 1) * (1 - lift)
    group.position.lerp(target, amount)
    // Turn across the body on long reaches so the forearm clears the grip.
    group.quaternion.premultiply(q.setFromAxisAngle(up, (.4 + Math.atan(-u / lens[0]) * .85) * amount))
    if (entering && !more && age < contactTime) {
      const approach = weight * (1 - extend)
      group.position.x += (.43 - u) * hit / lens[0] * approach
      group.position.y -= (1.38 + v) * hit / lens[5] * approach
      group.position.z += .16 * approach
    }
    return weight
  }
  function reach(group, hand, origin, age, source, free, pointing) {
    const more = source === 'more'
    const weight = origin && aim(group, origin, age, more, free, !pointing)
    const trayRotation = hand.userData.item?.userData.paper && origin?.rotation
    if (weight && trayRotation) {
      // Meet the page flat on the tray. Bringing it within arm's length
      // must preserve its apparent size until the wrist starts to turn.
      const flat = weight * (1 - smooth(age, contactTime, .31))
      const depth = -target.copy(origin).applyMatrix4(camera.matrixWorldInverse).z
      group.scale.lerp(scale.setScalar(Math.min(1, .61 / depth)), flat)
      camera.getWorldQuaternion(q).invert().multiply(rotation.copy(trayRotation))
      group.quaternion.slerp(q, flat * smooth(age, 0, .085))
    }
    if (more || age >= contactTime || !hand.userData.item) return
    grip.copy(group.quaternion).multiply(hand.quaternion)
    if (pointing) {
      // The pointing model pivots at the wrist, the held model at the item.
      // Move the wrist between poses and solve backwards for the grip.
      const f = free * (1 - smooth(age, 0, contactTime))
      const offset = hand.userData.wrist
      wrist.copy(offset).applyQuaternion(grip).multiplyScalar(group.scale.x).add(group.position).lerp(pointing.position, f)
      q.copy(hand.quaternion).multiply(hand.userData.frame).invert()
        .premultiply(pointing.children[0].quaternion).premultiply(pointing.quaternion)
      group.quaternion.slerp(q, f)
      group.scale.lerp(pointing.scale, f)
      target.copy(offset).applyQuaternion(hand.quaternion).applyQuaternion(group.quaternion)
      group.position.copy(wrist).addScaledVector(target, -group.scale.x)
    }
    if (!weight && !pointing) return
    loose = hand.userData.item
    loose.updateMatrix()
    saved.copy(loose.matrix)
    if (!weight) {
      // Empty fingers until the hand reaches the pocket.
      loose.scale.multiplyScalar(1 - .999 * free * (1 - smooth(age, .07, contactTime)))
      return
    }
    group.updateMatrix()
    hand.updateMatrix()
    inverse.multiplyMatrices(group.matrix, hand.matrix).invert()
    // Blend in the item's parent frame. A bottle can start on its side,
    // whereas a shelf marker may only provide a centre.
    target.copy(origin).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(inverse)
    scale.setScalar(1 / group.scale.x)
    q.copy(group.quaternion).multiply(hand.quaternion).invert()
    if (origin.rotation) {
      q.multiply(camera.getWorldQuaternion(rotation).invert()).multiply(rotation.copy(origin.rotation))
    } else q.multiply(grip)
    pose.compose(target, q, scale).multiply(saved)
    pose.decompose(target, q, scale)
    const grasp = weight * (1 - smooth(age, trayRotation ? .085 : .045, contactTime))
    loose.position.lerp(target, grasp)
    loose.quaternion.slerp(q, grasp)
    loose.scale.lerp(scale, grasp)
    // Form the ball as the glove cups it. A throw can finish the scoop
    // early, so let the ball reach its full size by release in that case too.
    if (source === 'scoop') loose.scale.multiplyScalar(1 - .999 * weight * (1 - smooth(age, .04, contactTime)))
  }
  function sleeve(group, arm, pointing, age, free) {
    q.copy(group.quaternion).invert().multiply(pointing.quaternion)
    arm.quaternion.slerp(q, free * (1 - smooth(age, 0, contactTime)))
  }
  return { reset, reach, sleeve }
}
