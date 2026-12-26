import * as T from 'three'
import { merge, part, plain, solid } from './foodParts.js'
import { blue, red, steel, iron, brass, enamel } from './strandFinish.js'

const sides = [-1, 1], pine = 0xd0a870, edge = 0xa07b50
const box = (x, y, z, w, h, d, tint) => part(new T.BoxGeometry(w, h, d), tint).translate(x, y, z)

// Birch seat with a rounded edge. The four countersunk screws line up with the legs.
function seat() {
  const top = new T.Shape()
  top.moveTo(-178, -178).lineTo(178, -178).quadraticCurveTo(198, -178, 198, -158)
    .lineTo(198, 158).quadraticCurveTo(198, 178, 178, 178)
    .lineTo(-178, 178).quadraticCurveTo(-198, 178, -198, 158)
    .lineTo(-198, -158).quadraticCurveTo(-198, -178, -178, -178)
  const slab = new T.ExtrudeGeometry(top, {
    depth: 20, bevelSegments: 2, bevelThickness: 4, bevelSize: 4, curveSegments: 4,
  })
  return part(slab, (x, y, z) => z < 0 ? edge : z < 21 ? pine : x < y ? 0xebcfa0 : 0xe2bf86)
    .rotateX(-Math.PI / 2).translate(0, -28, 0)
}

function frame(height) {
  const parts = [seat()]
  // Splay the legs without tilting the ends. The feet continue below the local grade.
  const lean = y => 35 * (y - 30) / (height - 30)
  for (const x of sides) for (const z of sides) {
    const leg = new T.BoxGeometry(40, height - 30, 40, 1, 3, 1).translate(0, -(height + 30) / 2, 0)
    const p = leg.attributes.position
    for (let i = 0; i < p.count; i++) {
      const spread = lean(-p.getY(i)), taper = 1 - spread / 180
      p.setX(i, x * (145 + spread) + p.getX(i) * taper)
      p.setZ(i, z * (125 + spread) + p.getZ(i) * taper)
    }
    leg.computeVertexNormals()
    parts.push(part(leg, (u, y) => y < -height * .9 ? edge : y < -60 ? enamel : 0xbeb69d))
    parts.push(solid([[-5, 0], [-5, 6], [-3, 5], [-3, 0]], edge, 8).translate(145 * x, 0, 125 * z),
      box(145 * x, -3, 125 * z, 7, .8, 1.5, iron))
  }
  const low = height * .65
  for (const s of sides) parts.push(
    box(145 * s, -59, 0, 21, 55, 235, enamel),
    box(0, -59, 125 * s, 275, 55, 21, enamel),
    box(s * (145 + lean(low)), -low, 0, 22, 31, 240 + 2 * lean(low), pine),
    box(0, 48 - low, s * (125 + lean(low - 48)), 280 + 2 * lean(low - 48), 31, 22, pine),
  )
  return parts
}

// A split pipe clip and a wing nut hold the butt of the grip.
export function strandRest(kind, up) {
  const parts = frame(1000 * up + 100)
  const paint = kind === 'hook' ? blue : red
  const clip = new T.LatheGeometry([[22, 0], [26, 0], [26, 38], [20, 38], [20, 18], [22, 0]]
    .map(([r, y]) => new T.Vector2(r, y)), 18, .25, 2 * Math.PI - .5)
  parts.push(box(0, -2, 0, 105, 4, 90, steel), part(clip, paint),
    box(0, 19, 34, 44, 5, 5, steel),
    solid([[-15, 0], [-15, 6], [-7, 6], [-7, 0]], brass, 6).rotateZ(-Math.PI / 2).translate(0, 19, 34))
  for (const side of sides) {
    parts.push(box(side * 8, 19, 30, 4, 38, 18, paint),
      part(new T.BoxGeometry(5, 14, 6).rotateZ(-side * .48), brass).translate(14, 19 + side * 6, 34))
    for (const z of sides)
      parts.push(solid([[0, 0], [0, 5], [3, 4], [3, 0]], iron, 6).translate(side * 40, 0, z * 32))
  }
  const stool = new T.Mesh(merge(parts).scale(.001, .001, .001), plain())
  stool.castShadow = stool.receiveShadow = true
  return stool
}
