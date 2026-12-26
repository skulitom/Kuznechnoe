import * as T from 'three'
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

// Right hand, wrist at the origin, palm facing -Z. Match the walker's rounded shapes.
// Pointing leaves only the index finger straight.
export function openHand(closeUp = false, pointing = false) {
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
  function bent(radius, ...points) {
    part(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), 14, radius, 10), 0, 0, 0)
    for (const end of [points[0], points.at(-1)]) part(new T.SphereGeometry(radius, 10, 8), ...end)
  }
  if (pointing) {
    // The thumb lies across the curled fingers.
    bent(0.0165, [-0.036, 0.034, -0.012], [-0.056, 0.062, -0.03], [-0.04, 0.085, -0.052], [-0.012, 0.094, -0.059])
    for (const [x, radius] of [[-0.009, 0.0142], [0.016, 0.0134], [0.038, 0.0118]])
      bent(radius, [x, 0.097, 0.006], [x, 0.126, -0.012], [x, 0.119, -0.04], [x, 0.09, -0.047], [x, 0.074, -0.031])
  } else {
    part(new T.CapsuleGeometry(0.021, 0.045, 4, 12), -0.041, 0.046, -0.009, 0.64)
    part(new T.CapsuleGeometry(0.015, 0.047, 4, 12), -0.072, 0.078, -0.019, 0.86)
  }
  for (const [x, length, radius, spread] of [
    [-0.035, 0.073, 0.0137, 0.23],
    [-0.011, 0.084, 0.0135, 0.046],
    [0.014, 0.076, 0.0126, -0.12],
    [0.036, 0.055, 0.011, -0.34],
  ].slice(0, pointing ? 1 : 4)) {
    // A longer, gently tapered index with a rounded tip and two knuckles.
    const extended = pointing && closeUp
    const shape = extended ? new T.LatheGeometry([
      [.013, -.012], [.014, 0], [.012, .024], [.0125, .037], [.011, .05],
      [.0108, .064], [.0097, .079], [.008, .084], [.005, .087], [0, .088],
    ].map(([r, y]) => new T.Vector2(r, y)), 14) :
      new T.CapsuleGeometry(radius, length, 5, 12).translate(0, length / 2, 0)
    const finger = part(shape, x, 0.09, 0, extended ? 0 : pointing ? 0.03 : spread)
    if (closeUp) {
      const tip = new T.Mesh(new T.SphereGeometry(1, 12, 8), nail)
      tip.scale.set(radius * 0.64, radius * 0.79, 0.0025)
      tip.position.set(0, length - 0.002, radius - 0.002)
      if (extended) {
        tip.scale.set(.0068, .0085, .0018)
        tip.position.set(0, .074, .0094)
      }
      finger.add(tip)
    }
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
  // Ribbed navy cuff with the same gold trim as the cat-petting sleeve.
  function band(top, bottom, height, y, material) {
    const mesh = new T.Mesh(new T.CylinderGeometry(top, bottom, height, 24), material)
    mesh.position.y = y
    sleeve.add(mesh)
  }
  const knit = new T.MeshLambertMaterial({ userData: { held: true }, color: 0x233442 })
  const gold = new T.MeshLambertMaterial({ userData: { held: true }, color: 0xfbc758 })
  band(0.061, long < .4 ? 0.084 : 0.096, long, -0.063 - long / 2, jacket)
  band(0.05, 0.058, 0.07, -0.033, knit)
  for (const y of [-0.016, -0.031]) band(0.055, 0.056, 0.006, y, gold)
  return { sleeve, jacket }
}

export function waveView(camera) {
  const hand = openHand(true), { sleeve, jacket } = sleeveView(camera, hand)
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
