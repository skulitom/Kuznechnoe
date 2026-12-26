import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { gloss, merge, part, plain, solid } from './foodParts.js'
import { flow } from './liquid.js'

const nickel = 0xb8c0c1, shadow = 0x434f53, bright = 0xe8e5d9, dark = 0x1b2529
const { PI, sin, cos } = Math
const ring = (r, wire, x, y, z, color) => part(new T.TorusGeometry(r, wire, 6, 24).translate(x, y, z), color)
const strip = (x, y, z, w, h, d, color) => part(new RoundedBoxGeometry(w, h, d, 1, .45).translate(x, y, z), color)

// Dimensions in mm, with the pea chamber at the origin and the mouth to -X.
function whistleBody() {
  const shell = new T.CylinderGeometry(11.45, 11.45, 16, 28, 1, true, PI + .69, 2 * PI - .69)
  const tint = new T.Color()
  const brushed = (x, y, z) => tint.set(nickel).multiplyScalar(.85 + .17 * cos(.64 * x) + .11 * sin(.69 * z))
  const parts = [
    part(shell.rotateX(PI / 2), brushed),
    part(new T.CylinderGeometry(10.9, 10.9, 15, 24).rotateX(PI / 2), dark),
    // Air passes between the lips of the mouthpiece and out of the slot above the pea.
    strip(-22.5, 10.3, 0, 31, 1.6, 16.6, brushed), strip(-23, 3.6, 0, 30, 1.6, 16.6, shadow),
    strip(-23, 7, 0, 27.6, 5.2, 14.4, dark),
    strip(-7.7, 10, 0, 1.6, 2, 14, shadow),
    strip(10, 1, 0, 6, 4.5, 5, shadow),
    ring(4.2, .9, 15, 1, 0, nickel),
  ]
  // Pressed cheeks, with a rolled seam and a small stamp on either side.
  const star = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 2 : 4.8, a = .2 * PI * i
    if (!i) star.moveTo(0, r)
    else star.lineTo(r * sin(a), r * cos(a))
  }
  for (const s of [-1, 1]) {
    parts.push(
      strip(-22, 6.9, 7.65 * s, 32, 6.8, 1.5, (x, y) => y < 6 ? 0x859095 : nickel),
      strip(-21.5, 9.7, 8.3 * s, 28, .7, .5, bright),
      solid([[7.5, 11], [8.2, 11.6], [9, 11], [9, 9.8], [8.5, 9.2], [8.5, 0]], brushed, 28).rotateX(s * PI / 2),
      ring(11.1, .65, 0, 0, 8.85 * s, bright), ring(7.3, .48, 0, 0, 8.6 * s, shadow),
      ring(6.7, .32, 0, 0, 8.65 * s, bright),
      part(new T.ShapeGeometry(star).rotateY(s > 0 ? 0 : PI).translate(0, 0, 8.8 * s), shadow),
    )
  }
  return merge(parts).scale(.001, .001, .001)
}

// The doubled red cord passes through the ring, then a short crimped sleeve.
function lanyard() {
  const loop = [[0, 0, 1.7], [2, -9, 1.4], [12, -24, 5], [16.8, -41, 7], [11, -65, 5], [0, -83.6, 2],
    [-9, -80.6, 0], [-16, -54, -5], [-11, -31, -4], [1, -10, -1.4], [0, 0, -1.7], [-1, 1.7, 0]]
  const path = new T.CatmullRomCurve3(loop.map(p => new T.Vector3(...p)), true)
  const braid = new T.TubeGeometry(path, 100, 1.3, 7, true)
  const { uv } = braid.attributes
  const cord = part(braid, 0xc53521)
  const { color } = cord.attributes
  const red = new T.Color()
  for (let i = 0; i < color.count; i++) {
    const j = braid.index.getX(i), t = uv.getX(j) * 43 + uv.getY(j) * 2
    red.set(0xc03925).multiplyScalar(.91 + .3 * cos(2 * PI * t))
    color.setXYZ(i, red.r, red.g, red.b)
  }
  const band = solid([[-4, 3.25], [-3.5, 3.65], [-2.5, 3.25], [2.5, 3.25], [3.5, 3.65], [4, 3.25]], (x, y) => Math.abs(y) > 3 ? nickel : shadow, 14)
  band.scale(.76, 1, 1).rotateZ(.18).translate(1.2, -6, 0)
  return merge([cord, band]).scale(.001, .001, .001)
}

let body, tie
export function whistle() {
  const group = new T.Group(), metal = new T.Mesh(body ??= whistleBody(), gloss()), cord = new T.Mesh(tie ??= lanyard(), plain())
  metal.position.x = -.02
  cord.position.set(-.001, .001, 0)
  group.add(metal, cord)
  let raised = false, since = -Infinity
  return {
    group, hold: ['stem', 'edge'], lips: new T.Vector3(-.057, .0068, 0),
    show(left, blowing = false) {
      if (blowing !== raised) {
        raised = blowing
        since = flow.time
      }
      // A brief swing as the hand comes up or falls away. The ring stays pinched.
      const t = flow.time - since
      const swing = !flow.still && t >= 0 && t < 1 ? (raised ? 1 : -1) * Math.exp(-4 * t) * sin(t * 13) : 0
      cord.rotation.set(.38 * swing, 0, .24 * swing)
    },
  }
}
