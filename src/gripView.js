import * as T from 'three'
import { carryHand } from './carryHand.js'
import { jacketColor } from './partyPlayers.js'
import { barAhead, handsOnBar } from './pullUpBar.js'
import { sleeveView } from './wave.js'

// The walker's own hands on something heavy that lies in the world.
export function graspView(scene) {
  const group = new T.Group()
  scene.add(group)
  const arms = [-1, 1].map(side => {
    const arm = new T.Group(), fist = carryHand(true, new T.Group())
    fist.scale.y = side
    const { sleeve, jacket } = sleeveView(arm, new T.Group())
    sleeve.scale.setScalar(.92)
    arm.add(fist)
    group.add(arm)
    return { arm, fist, sleeve, jacket, side }
  })
  const back = new T.Vector3(), along = new T.Vector3(), down = new T.Vector3(0, -1, 0), basis = new T.Matrix4(), shoulder = new T.Vector3(), forearm = new T.Vector3(0, -1, 0)
  return (points, camera, slot) => {
    group.visible = !!points
    if (!points) return
    // Level, whichever way the eyes look.
    along.subVectors(points[1], points[0]).setY(0).normalize()
    back.set(-along.z, 0, along.x)
    for (const { arm, fist, sleeve, jacket, side } of arms) {
      arm.position.copy(points[side < 0 ? 0 : 1])
      fist.quaternion.setFromRotationMatrix(basis.makeBasis(back, shoulder.copy(along).negate(), down))
      sleeve.position.copy(back).multiplyScalar(.045).addScaledVector(down, .055)
      shoulder.copy(camera.position).addScaledVector(along, side * .23).addScaledVector(down, .3).addScaledVector(back, .34).sub(arm.position)
      // As long as it takes to reach out of sight.
      sleeve.scale.y = Math.max(.92, shoulder.length() / .52)
      sleeve.quaternion.setFromUnitVectors(forearm, shoulder.normalize())
      jacket.color.setHex(jacketColor(slot))
    }
  }
}

// The walker's own hands on a pull-up bar. They stay on the bar in the world
// while the eyes rise past them, so they are not fixed to the camera.
export function gripView(scene, camera) {
  const group = new T.Group()
  scene.add(group)
  const arms = [-1, 1].map(side => {
    const arm = new T.Group()
    // Fingers go over the bar and the thumbs point at each other.
    const fist = carryHand(true, new T.Group())
    fist.scale.y = side
    const { sleeve, jacket } = sleeveView(arm, new T.Group())
    // The upper arm carries on past the eyes while the elbow is straight.
    const upper = new T.Mesh(new T.CylinderGeometry(.096, .1, .5, 24).translate(0, -.25, 0), jacket)
    upper.position.y = -.522
    sleeve.add(upper)
    sleeve.scale.setScalar(.92)
    arm.add(fist)
    group.add(arm)
    return { arm, fist, sleeve, upper, jacket }
  })
  const basis = new T.Matrix4(), back = new T.Vector3(), along = new T.Vector3(), down = new T.Vector3(0, -1, 0)
  const wrist = new T.Vector3(), reach = new T.Vector3(), out = new T.Vector3(), forearm = new T.Vector3(0, -1, 0)
  return (hang, slot) => {
    group.visible = !!hang
    if (!hang) return
    const { yaw, lift } = hang
    back.set(Math.sin(yaw), 0, Math.cos(yaw))
    along.set(-Math.cos(yaw), 0, Math.sin(yaw))
    // An upright phone sees only a narrow strip of the bar. Bring the hands closer
    // on the way up, while they are still above the view. Hanging straight, the
    // sleeves would cross in front of the eyes.
    const half = Math.tan(camera.fov * Math.PI / 360) * camera.aspect * barAhead
    const spread = T.MathUtils.lerp(.23, Math.min(.23, Math.max(.1, half)), T.MathUtils.smoothstep(lift, .1, .5))
    for (const { side, x, y, z } of handsOnBar(hang, spread)) {
      const { arm, fist, sleeve, upper, jacket } = arms[side < 0 ? 0 : 1]
      arm.position.set(x, y, z)
      fist.quaternion.setFromRotationMatrix(basis.makeBasis(back, along, down))
      wrist.copy(back).multiplyScalar(.045).addScaledVector(down, .055)
      sleeve.position.copy(wrist)
      // Straight down to the shoulder, then folded beside the ribs.
      reach.set(0, -1, 0).addScaledVector(back, .24 - .1 * lift)
      reach.addScaledVector(out.copy(along).multiplyScalar(-side), .5 * lift).normalize()
      sleeve.quaternion.setFromUnitVectors(forearm, reach)
      upper.scale.y = Math.max(.02, 1 - lift)
      jacket.color.setHex(jacketColor(slot))
    }
  }
}
