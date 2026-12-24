import * as T from 'three'
import { merge, part, plain } from './foodParts.js'

// Thirty metres of knotted rope, coiled up and bound round the middle. In the fist it hangs from the
// loop at its top. As a thing that lies about, it stands on the origin.
const { sin, cos, PI } = Math
const reds = [0xc8452c, 0xb83e28, 0xd2543a], dark = 0x2c2f36
const fleck = i => (x, y, z) => sin(x * 940 + y * 1260 + z * 810) > .78 ? dark : reds[i % 3]
const tube = (points, r, color, bends, sides, closed) => part(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), closed), bends, r, sides, closed), color)
const long = .4, slim = .062

function hank() {
  const list = []
  // Turn upon turn, each a little off the one before.
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, x = .024 * cos(a) * Math.sqrt(i / 11), z = .03 * sin(a) * Math.sqrt(i / 11), l = long * (.95 + .07 * sin(i * 1.7)), w = slim * (.9 + .22 * cos(i * 2.9))
    list.push(tube([[x, 0, z], [x + w * .7, -.05, z], [x + w, -l * .45, z * 1.5], [x + w * .8, -l * .86, z * 1.3], [x, -l, z], [x - w * .8, -l * .86, z * 1.2], [x - w, -l * .45, z * 1.4], [x - w * .7, -.05, z]], .0062, fleck(i), 44, 6, true))
    // Its knots.
    for (const [k, s] of [[.3 + .05 * (i % 4), 1], [.72 - .06 * (i % 3), -1]]) list.push(part(new T.IcosahedronGeometry(.0125, 1).scale(1, 1.2, 1).translate(x + s * w * .97, -l * k, z * 1.45), fleck(i)))
  }
  // Bound with its own end below the hand.
  for (let i = 0; i < 6; i++) list.push(part(new T.TorusGeometry(.05, .0062, 6, 26).rotateX(PI / 2).rotateZ(.05 * sin(i * 2)).scale(1.12, 1, .92).translate(0, -.085 - i * .0118, 0), fleck(i + 1)))
  return merge(list)
}
let whole
// Hanging from the fist, whose fingers close round the origin.
export function ropeInHand() {
  return new T.Mesh(whole ??= hank(), plain())
}
// Lying on the ground, on its flat side.
export function ropeCoil() {
  const mesh = new T.Mesh(whole ??= hank(), plain())
  mesh.rotation.x = -PI / 2
  mesh.position.set(0, .045, -long / 2)
  return mesh
}
