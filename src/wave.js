import * as T from 'three'
import { meetingPoint } from './palView.js'
import { palHeight, palPush } from './palMotion.js'
import { gestureGlove } from './handModel.js'
import { lookOf } from './bodyShape.js'
import { dressSleeve, addCuff, wool, woolColor } from './handWool.js'
import { fingers } from './handShape.js'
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

// In reduced motion the local glove stays in exactly one pose for the
// whole greeting. Keep the timer running without repainting the town.
export function localWave(previous, remaining, reduced, slot) {
  if (remaining <= 0) return null
  if (reduced && previous && !previous.five && previous.slot === slot) return previous
  return { ...wavePose(remaining, reduced), slot }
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

// Keep the fitted finger shapes for reaching and gripping. Only the local
// view's material changes, including grips made after the gloves came off.
export function cameraHands() {
  const material = new T.MeshLambertMaterial({ userData: { held: true }, color: woolColor }), cuffs = []
  let color = woolColor
  function fit(part) {
    part.traverse(node => { if (node.material === wool) node.material = material })
  }
  function cuff(arm) {
    const change = addCuff(arm, material)
    cuffs.push(change)
    if (color !== woolColor) change(true)
  }
  function dress(slot, state) {
    const next = state?.bareHands ? lookOf(slot).skin : woolColor
    if (color !== next) {
      material.color.setHex(color = next)
      for (const change of cuffs) change(!!state?.bareHands)
    }
    return color
  }
  return { fit, cuff, dress }
}

// At the tap and when inspecting a scrape the gloves come off.
const exposed = 0xc88a67
export function bareHand() {
  const hand = new T.Group()
  const skin = new T.MeshLambertMaterial({ userData: { held: true }, color: exposed })
  hand.userData.skin = skin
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
export function sleeveView(camera, hand, long = .46, attached = true) {
  const sleeve = new T.Group(), hands = cameraHands()
  const jacket = new T.MeshLambertMaterial({ userData: { held: true } })
  hands.fit(hand)
  // Hands planted on something in the world orient independently of the sleeve.
  if (attached) sleeve.add(hand)
  const coat = new T.Mesh(new T.CylinderGeometry(.057, long < .4 ? .084 : .096, long, 24), jacket)
  coat.position.y = -.045 - long / 2
  sleeve.add(coat)
  const parts = [coat]
  hands.cuff(sleeve)
  camera.add(sleeve)
  function dress(slot, state) {
    dressSleeve(jacket, slot, state, parts)
    const color = hands.dress(slot, state)
    hand.userData.skin?.color.setHex(state?.bareHands ? color : exposed)
    return color
  }
  return { sleeve, jacket, dress, parts }
}

// A gift can arrive as a high five is coming down. Let the glove slip
// below the frame before the receiving hand starts to come into view.
export function cameraWave({ wave, handoff }, reduced) {
  if (!wave || !handoff) return wave
  if (reduced || handoff.age >= .12) return null
  const lift = 1 - handoff.age / .12
  return { ...wave, lift: wave.lift * lift, push: palPush(wave.strikeAge, wave.push) * lift, strikeAge: Infinity }
}

export function waveView(camera, reduced = false) {
  const hand = openHand(), { sleeve, dress } = sleeveView(camera, hand, 1.22)
  const meet = new T.Vector3(), palm = new T.Vector3()
  return (pose, state) => {
    sleeve.visible = !!pose
    if (!pose) return
    const { lift, swing, slot, push = 0 } = pose
    dress(slot, state)
    // Position in view space so zoom and narrow screens keep the gesture in frame.
    const height = 0.25 / camera.projectionMatrix.elements[5]
    const scale = height * Math.min(2.85, camera.aspect * 3.6)
    sleeve.scale.setScalar(scale)
    if (pose.five) {
      // Lift from below the screen, roll the wrist open and keep the palm
      // itself over the meeting point while the elbow swings out.
      const up = reduced ? 1 : T.MathUtils.smoothstep(lift, 0, 1), arc = 4 * up * (1 - up)
      const tap = reduced ? 0 : palPush(pose.strikeAge, push)
      sleeve.rotation.set(-.18 - .29 * tap, -.1, .32 + .22 * tap)
      hand.rotation.set(.17 - .38 * arc + .28 * tap, -.19 + .22 * tap, -.18 - .29 * tap + .13 * arc)
      sleeve.position.set(height * camera.aspect * (.56 - .22 * up), height * (-1.8 + 1.55 * up), -.25 + .017 * arc)
      if (state?.palAim) meetingPoint(meet, camera, state, state.palAim, palHeight(state.palAim, true), .32, .4)
      else meet.set(0, -.09 * height, -.36)
      palm.set(0, .075, -.021).multiplyScalar(scale).applyQuaternion(hand.quaternion).applyQuaternion(sleeve.quaternion)
      sleeve.position.lerp(meet.sub(palm), tap)
      return
    }
    sleeve.position.set(
      height * camera.aspect * 0.54 - scale * 0.033 * swing,
      height * (-1.68 + 1.34 * lift),
      -0.25 - .05 * push,
    )
    sleeve.rotation.set(-0.1, -0.18, 0.21 + 0.12 * swing)
    hand.rotation.set(0, 0, -0.12 + 0.27 * swing)
  }
}
