import * as T from 'three'
import { gestureGlove } from './handModel.js'
import { addCuff, wool } from './handWool.js'
import { fingers } from './handShape.js'
import { jacketColor } from './partyPlayers.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const waveDuration = 1.9

// Both views follow the same lift, two wrist sweeps and release.
export function wavePose(remaining, reduced) {
  if (remaining <= 0) return null
  if (reduced) return { lift: 1, swing: 0 }
  const t = waveDuration - remaining
  const lift = T.MathUtils.smoothstep(Math.min(t, remaining), 0, 0.37)
  return { lift, swing: Math.sin((t - 0.32) * 10) * lift }
}

// The right hand is at the wrist, palm facing -Z. Keep the index
// parallel to the hand's Y axis so it points right through the marker.
const pointingPose = {
  fingers: [[0, 0, 0, -fingers[0].lean], [1.12, 1.66, 1.04, -.02], [1.15, 1.6, 1.07, .05], [1.11, 1.52, 1.03, .14]],
  thumb: [.18, .44, 1.27, .72, .46],
}
const wavingPose = {
  fingers: [[0, .04, .02, .14], [0, .03, .02, .025], [.02, .04, .02, -.07], [.04, .06, .03, -.2]],
  thumb: [.2, .1, .25, .12, .06],
}
let spread, point
export function openHand(pointing = false) {
  if (pointing) point ??= gestureGlove(pointingPose)
  else spread ??= gestureGlove(wavingPose)
  return new T.Mesh(pointing ? point : spread, wool)
}

// At the tap and when inspecting a scrape the gloves come off.
export function bareHand() {
  const hand = new T.Group()
  const skin = new T.MeshLambertMaterial({ userData: { held: true }, color: 0xc88a67 })
  const nail = new T.MeshLambertMaterial({ userData: { held: true }, color: 0xe5ab8b })
  function part(geometry, x, y, z, angle = 0) {
    const mesh = new T.Mesh(geometry, skin)
    mesh.position.set(x, y, z)
    mesh.rotation.z = angle
    hand.add(mesh)
    return mesh
  }
  part(new T.CylinderGeometry(0.039, 0.034, 0.064, 16), 0, 0.005, 0).scale.z = 0.74
  part(new RoundedBoxGeometry(0.101, 0.103, 0.049, 3, 0.022), 0, 0.058, 0)
  part(new T.CapsuleGeometry(0.021, 0.045, 4, 12), -0.041, 0.046, -0.009, 0.64)
  part(new T.CapsuleGeometry(0.015, 0.047, 4, 12), -0.072, 0.078, -0.019, 0.86)
  for (const [x, length, radius, spread] of [
    [-0.035, 0.073, 0.0137, 0.23],
    [-0.011, 0.084, 0.0135, 0.046],
    [0.014, 0.076, 0.0126, -0.12],
    [0.036, 0.055, 0.011, -0.34],
  ]) {
    const shape = new T.CapsuleGeometry(radius, length, 5, 12).translate(0, length / 2, 0)
    const finger = part(shape, x, 0.09, 0, spread)
    const tip = new T.Mesh(new T.SphereGeometry(1, 12, 8), nail)
    tip.scale.set(radius * 0.64, radius * 0.79, 0.0025)
    tip.position.set(0, length - 0.002, radius - 0.002)
    finger.add(tip)
  }
  return hand
}

// A forearm in front of the camera, with the wrist at the origin. It is longer than a real one, so
// that it ends out of sight, unless an elbow is drawn as well.
export function sleeveView(camera, hand, long = .46) {
  const sleeve = new T.Group()
  const jacket = new T.MeshLambertMaterial({ userData: { held: true } })
  sleeve.add(hand)
  camera.add(sleeve)
  const coat = new T.Mesh(new T.CylinderGeometry(.057, long < .4 ? .084 : .096, long, 24), jacket)
  coat.position.y = -.045 - long / 2
  sleeve.add(coat)
  addCuff(sleeve)
  return { sleeve, jacket }
}

export function waveView(camera) {
  const hand = openHand(), { sleeve, jacket } = sleeveView(camera, hand)
  return (pose) => {
    sleeve.visible = !!pose
    if (!pose) return
    const { lift, swing, slot, push = 0 } = pose
    jacket.color.setHex(jacketColor(slot))
    // Position in view space so zoom and narrow screens keep the gesture in frame.
    const height = 0.25 / camera.projectionMatrix.elements[5]
    const scale = height * Math.min(2.85, camera.aspect * 3.6)
    sleeve.scale.setScalar(scale)
    sleeve.position.set(
      height * camera.aspect * 0.54 - scale * 0.033 * swing,
      height * (-1.68 + 1.34 * lift),
      -0.25 - .05 * push,
    )
    if (pose.five) {
      sleeve.position.x *= .62 - .3 * push
      sleeve.position.y += height * .22
    }
    sleeve.rotation.set(-0.1, -0.18, 0.21 + 0.12 * swing)
    hand.rotation.z = -0.12 + 0.27 * swing
  }
}
