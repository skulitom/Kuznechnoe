import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const waveDuration = 1.9
export const jacketColor = (guest) => guest ? 0xeba331 : 0x278db0

// Both views follow the same lift, two wrist sweeps and release.
export function wavePose(remaining, reduced) {
  if (remaining <= 0) return null
  if (reduced) return { lift: 1, swing: 0 }
  const t = waveDuration - remaining
  const lift = T.MathUtils.smoothstep(Math.min(t, remaining), 0, 0.37)
  return { lift, swing: Math.sin((t - 0.32) * 10) * lift }
}

// Right hand, wrist at the origin, palm facing -Z. Match the walker's rounded shapes.
export function openHand(closeUp = false) {
  const hand = new T.Group()
  const skin = new T.MeshLambertMaterial({ color: 0xc88a67 })
  const nail = new T.MeshLambertMaterial({ color: 0xe5ab8b })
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
    const finger = part(new T.CapsuleGeometry(radius, length, 5, 12), x, 0.09, 0, spread)
    finger.geometry.translate(0, length / 2, 0)
    if (closeUp) {
      const tip = new T.Mesh(new T.SphereGeometry(1, 12, 8), nail)
      tip.scale.set(radius * 0.64, radius * 0.79, 0.0025)
      tip.position.set(0, length - 0.002, radius - 0.002)
      finger.add(tip)
    }
  }
  return hand
}

export function waveView(camera) {
  const sleeve = new T.Group()
  const hand = openHand(true)
  const jacket = new T.MeshLambertMaterial()
  sleeve.add(hand)
  camera.add(sleeve)
  // Ribbed navy cuff with the same gold trim as the cat-petting sleeve.
  function band(top, bottom, height, y, material) {
    const mesh = new T.Mesh(new T.CylinderGeometry(top, bottom, height, 24), material)
    mesh.position.y = y
    sleeve.add(mesh)
  }
  const knit = new T.MeshLambertMaterial({ color: 0x233442 })
  const gold = new T.MeshLambertMaterial({ color: 0xfbc758 })
  band(0.061, 0.096, 0.46, -0.293, jacket)
  band(0.05, 0.058, 0.07, -0.033, knit)
  for (const y of [-0.016, -0.031]) band(0.055, 0.056, 0.006, y, gold)
  return (pose) => {
    sleeve.visible = !!pose
    if (!pose) return
    const { lift, swing, guest } = pose
    jacket.color.setHex(jacketColor(guest))
    // Position in view space so zoom and narrow screens keep the gesture in frame.
    const height = 0.25 / camera.projectionMatrix.elements[5]
    const scale = height * Math.min(2.85, camera.aspect * 3.6)
    sleeve.scale.setScalar(scale)
    sleeve.position.set(
      height * camera.aspect * 0.54 - scale * 0.033 * swing,
      height * (-1.68 + 1.34 * lift),
      -0.25,
    )
    sleeve.rotation.set(-0.1, -0.18, 0.21 + 0.12 * swing)
    hand.rotation.z = -0.12 + 0.27 * swing
  }
}
