import * as T from 'three'
import { trailWalker } from './trailWalker.js'

// The herder behind the cows, in a canvas cape with a hood, with a long stick. Nobody in
// particular.
const canvas = 0x77704f, fold = 0x5b5539, bark = 0x7a6247

export function herdsman(reduced) {
  const figure = trailWalker(reduced, false, 0x5d6048), { chest, head, limbs, collar } = figure
  for (const part of collar) part.visible = false
  const cloth = new T.MeshLambertMaterial({ color: canvas, side: T.DoubleSide }), dark = new T.MeshLambertMaterial({ color: fold, side: T.DoubleSide }), wood = new T.MeshLambertMaterial({ color: bark })
  // The cape falls in folds, wider towards the hem.
  const cape = new T.LatheGeometry([[.06, .7], [.12, .672], [.185, .628], [.27, .565], [.325, .47], [.35, .3], [.385, .1], [.4, .06]].map(([x, y]) => new T.Vector2(x, y)), 40), p = cape.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i)), loose = Math.max(0, .56 - p.getY(i)) * .075, wave = 1 + loose * Math.sin(9 * a + 1.3 * Math.sin(2 * a))
    p.setXYZ(i, p.getX(i) * wave, p.getY(i), p.getZ(i) * wave * .74)
  }
  cape.computeVertexNormals()
  chest.add(new T.Mesh(cape, cloth))
  const hood = new T.Mesh(new T.SphereGeometry(.195, 22, 14, Math.PI * .72, Math.PI * 1.56, 0, Math.PI * .72).rotateY(Math.PI * 1.5), cloth)
  hood.position.set(0, .125, .012)
  hood.scale.set(.96, 1.06, 1.02)
  head.add(hood)
  const seam = new T.Mesh(new T.BoxGeometry(.012, .5, .006), dark)
  seam.position.set(.01, .32, -.262)
  seam.rotation.x = .07
  chest.add(seam)
  const right = limbs[1], stick = new T.Mesh(new T.CylinderGeometry(.0125, .016, 1.75, 7), wood)
  stick.position.set(0, -.33, -.045)
  right.fore.add(stick)
  const lean = new T.Quaternion(), up = new T.Quaternion()
  return {
    root: figure.root,
    update(at, dt) {
      if (!at) return figure.update(null)
      figure.update({ x: at.x, y: at.y, z: at.z, yaw: at.yaw + Math.PI, pitch: .06, crouch: 0, depth: 0, left: 0 }, dt, 3, null, false, 0)
      // The stick stays nearly upright however the arm swings.
      right.fore.updateWorldMatrix(true, false)
      right.fore.getWorldQuaternion(up)
      stick.quaternion.copy(up.invert()).multiply(lean.setFromEuler(new T.Euler(.1, at.yaw, .05)))
    },
  }
}
