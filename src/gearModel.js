import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { tokenCheck } from './deskCarbon.js'
import { merge, part, speckle } from './foodParts.js'
import { helmetGeometry } from './helmet.js'
import { packModel } from './packModel.js'
import { helmets } from './powerHousePlan.js'
import { torchShape } from './torchModel.js'

// Gear that has been put down or thrown. It lies face up with its top away
// from the wrist, like the folded clothes. Metres, except where parts say so.
const { PI } = Math

// A strap closed into a loop, standing on it with the dial on top.
function watch() {
  const strap = 0x2b3038, metal = 0xbfc3bc, lit = 0xffd991
  const box = (w, h, d, x, y, z, colour, r) =>
    part((r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d)).translate(x, y, z), colour)
  const loop = new T.CylinderGeometry(35, 35, 25, 24, 1, true).rotateZ(PI / 2).scale(1, .72, 1)
  const list = [part(loop, strap), box(31, 5, 9, 0, -25, 0, metal, 2),
    box(62, 13, 50, 0, 27, 0, metal, 5), box(54, 4, 42, 0, 33, 0, strap, 1), box(49, 1, 29, 0, 35, -2, 0x231f20),
    box(6, 7, 14, 32, 27, 0, 0xeea44e, 2)]
  // It stopped at 10:08, as on every watch in a shop window.
  for (const [x, w] of [[-19, 2], [-11, 7], [9, 7], [18, 7]]) {
    list.push(box(w, 1, 15, x, 35.4, -2, lit))
    if (w > 2) list.push(box(3, 1, x > 10 ? 4 : 10, x, 35.6, x > 10 ? -5.5 : -2, 0x231f20))
    if (x > 10) list.push(box(3, 1, 4, x, 35.6, 1.5, 0x231f20))
  }
  for (const z of [-5, 1]) list.push(box(2.5, 1, 2.5, -1, 35.4, z, lit))
  return merge(list).scale(.001, .001, .001)
}

function pack(plainCanvas) {
  const shape = packModel(false).geometry.clone()
  if (plainCanvas) {
    // The flap and the pocket are printed on the canvas. Where there is no
    // print they get the colour of the cloth instead.
    const { color, position } = shape.attributes, cloth = [new T.Color(0x416160), new T.Color(0x304949)]
    for (let i = 0; i < color.count; i++) if (color.getX(i) > .99 && color.getZ(i) > .99) {
      const { r, g, b } = cloth[Number(position.getY(i) < .35)]
      color.setXYZ(i, r, g, b)
    }
  }
  // With nothing in it, it lies a little flatter than on the back.
  return shape.translate(0, -.36, -.08).scale(1, 1, .86).rotateX(-PI / 2)
}

export function gearShape(id, n, plainCanvas) {
  if (id === 'helmet') return part(helmetGeometry(), (helmets[n - 1] ?? helmets[0]).color).rotateY(2.26)
  if (id === 'backpack') return pack(plainCanvas)
  if (id === 'watch') return watch()
  if (id === 'light') return torchShape().rotateX(-PI / 2)
  return tokenCheck().rotateX(-PI / 2).scale(.001, .001, .001)
}
export const packPaint = () => packModel(false).material

// A sheet squeezed into a ball. The creases are the same every time.
let ball
export function crumpled() {
  if (ball) return ball
  const shape = new T.IcosahedronGeometry(.034, 2), p = shape.attributes.position, at = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    at.fromBufferAttribute(p, i)
    const { x, y, z } = at
    at.multiplyScalar(1 + .17 * Math.sin(x * 171 + 2 * Math.cos(z * 143)) * Math.cos(y * 157 + x * 61))
    p.setXYZ(i, at.x, at.y * .88, at.z)
  }
  shape.computeVertexNormals()
  return ball = part(shape, speckle(0xe9e2cc, 0x6b6558, .06))
}
