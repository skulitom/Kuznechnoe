import * as T from 'three'
import { gloss, merge, part } from './foodParts.js'
import { discLong, discWide } from './sledPlan.js'

// A ledyanka: a thin red plastic disc with a ridge down the middle and a handle
// in front. It lies on the origin with the handle to -Z. For somebody who sits
// on it the handle is bent up between the knees.
const { sin, cos, min, max, exp, hypot, PI } = Math
const step = T.MathUtils.smoothstep
const red = new T.Color(0xd42a3c), pad = new T.Color(0xba1e31), rim = new T.Color(0xf0616b), mix = new T.Color()
const [w, l] = [discWide / 2, discLong / 2], thick = .0045
export const handleAt = -.392

const height = (x, z) => .005 + .021 * step(hypot(x / w, z / l), .5, 1.04) + .024 * step(-z, -.13, .08) * exp(-((x / .021) ** 2))
function shade(x, z) {
  const r = hypot(x / w, z / l), felt = step(Math.abs(x), .024, .034) * (1 - step(r, .76, .79)) * step(-z, -.17, -.15)
  mix.copy(red).lerp(pad, felt).lerp(rim, .75 * step(r, .93, 1) * (1 - step(-z, l - .03, l)))
  return mix.getHex()
}
// The front bends up on a small round.
function bent(x, y, z, held) {
  const from = .185, s = -z - from, R = .075, most = held ? 1.28 : 0
  if (s <= 0 || !most) return [x, y, z]
  const a = min(most, s / R), rest = max(0, s - most * R)
  return [x, y * cos(a) + R * (1 - cos(a)) + rest * sin(a), -from - R * sin(a) - rest * cos(a) + y * sin(a)]
}
// One sheet with an upper and a lower side, from a grid of points on its plan.
function sheet(rows, columns, at, held) {
  const list = [], n = (rows + 1) * (columns + 1)
  for (const up of [1, 0]) {
    const p = new Float32Array(3 * n), index = []
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= columns; j++) {
      const [x, z] = at(i / rows, j / columns), k = i * (columns + 1) + j
      p.set(bent(x, height(x, z) + (up ? thick : 0), z, held), 3 * k)
      if (i < rows && j < columns) index.push(...up ? [k, k + 1, k + columns + 1, k + 1, k + columns + 2, k + columns + 1] : [k, k + columns + 1, k + 1, k + 1, k + columns + 1, k + columns + 2])
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(p, 3))
    g.setIndex(index)
    g.computeVertexNormals()
    list.push(part(g, (x, y, z) => shade(x, max(z, -l + .01))))
  }
  return list
}
function build(held) {
  const list = [
    ...sheet(11, 44, (i, j) => { const a = 2 * PI * j; return [w * i * sin(a), min(l * i * cos(a), .94 * l + .02 * i)] }, held),
    // The tongue between the disc and the handle.
    ...sheet(10, 8, (i, j) => { const z = -.165 - .125 * i; return [-(2 * j - 1) * (.034 + .062 * (1 - i) ** 2.2), z] }, held),
  ]
  const band = (points, r, color, closed, flat = .5) => {
    const curve = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)), closed), g = new T.TubeGeometry(curve, closed ? 60 : 72, r, 8, closed), p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...bent(p.getX(i), p.getY(i) * flat + height(p.getX(i), p.getZ(i)) + thick / 2, p.getZ(i), held))
    g.computeVertexNormals()
    list.push(part(g, color))
  }
  // A bead round the edge as far as the tongue, and the flat loop for the hand.
  band(Array.from({ length: 41 }, (_, i) => { const a = PI + .5 + (2 * PI - 1) * i / 40; return [w * sin(a), min(l * cos(a), .94 * l + .02)] }), .0042, 0xf0616b, false)
  band([[0, -.281], [.034, -.292], [.058, -.335], [.079, -.383], [.066, -.399], [0, handleAt], [-.066, -.399], [-.079, -.383], [-.058, -.335], [-.034, -.292]], .0145, 0xdd3a4a, true, .26)
  const whole = merge(list)
  whole.computeBoundingSphere()
  whole.computeBoundingBox()
  return whole
}
const made = []
export const discModel = (held = false) => new T.Mesh(made[+held] ??= build(held), gloss())

// Carried by the handle: the bar goes through the fist, and the disc hangs from
// the fingers, away from the arm.
const bar = new T.Vector3(0, 1, 0), away = new T.Vector3(-.62, 0, -.785).normalize()
const frame = (a, b) => new T.Matrix4().makeBasis(a, new T.Vector3().crossVectors(b, a), b)
export function discInHand() {
  const group = new T.Group(), hung = new T.Group(), disc = discModel()
  disc.position.z = -handleAt
  hung.quaternion.setFromRotationMatrix(frame(bar, away))
  hung.add(disc)
  group.add(hung)
  return group
}
// How to turn that fist so that the bar lies along `along` and the disc hangs `down`.
export function hanging(along, down) {
  const b = new T.Vector3(...down).normalize(), a = new T.Vector3(...along).addScaledVector(b, -b.dot(new T.Vector3(...along))).normalize()
  return new T.Quaternion().setFromRotationMatrix(frame(a, b).multiply(frame(bar, away).transpose()))
}
