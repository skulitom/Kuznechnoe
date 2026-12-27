import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Radius and height in millimetres. Give the lips their own dye without
// separate meshes for seams or reinforcing ribs.
function turn(profile) {
  const shape = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 24)
  const n = shape.attributes.position.count, tint = new T.Color(), colors = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) tint.setHex(profile[i % profile.length][2]).toArray(colors, i * 3)
  shape.setAttribute('color', new T.BufferAttribute(colors, 3))
  return shape.scale(.001, .001, .001)
}

// The sleeve widens by a millimetre every centimetre from the cuff.
function loop(at, radius, edge, cloth, thread) {
  return turn([
    [radius - 7, at - 14, edge], [radius, at - 14, edge], [radius + 1, at - 12, cloth],
    [radius, at + 5, cloth], [radius, at + 6, thread], [radius, at + 9, thread],
    [radius - 1, at + 11, cloth], [radius - 2, at + 12, edge], [radius - 10, at + 12, edge],
  ])
}

function wraps(grade) {
  const first = loop(-53, 63, 0x872e26, 0xec5830, 0xffce6d)
  return grade === 1 ? first : mergeGeometries([first, loop(-86, 66, 0x164853, 0x24b9a8, 0x99f6d8)])
}

// A rolled edge cups the joint. The front of the upgraded shell is the
// ridged shoulder of the bottle, leaving the orange rim exposed.
function pads(grade) {
  const rim = [
    [76, -31, 0x263942], [99, -31, 0x263942], [108, -23, 0x3d545b],
    [111, -13, 0xb33d27], [112, -8, 0xf67d36], [112, -4, 0xffbf66],
    [112, 1, 0xffbf66], [112, 5, 0xec632d], [108, 31, 0xdd532c],
  ]
  const face = grade === 1 ? [
    [98, 60, 0xed6c2c], [80, 85, 0xf78a40], [56, 102, 0xfa8a42], [27, 112, 0xf27936], [0, 115, 0xf27936],
  ] : [
    [106, 42, 0x863729], [108, 45, 0x184b53], [107, 53, 0x65dace],
    [99, 65, 0x36b1ac], [90, 72, 0x247b85], [90, 78, 0x83e7db],
    [75, 93, 0x3eacae], [62, 99, 0x308194], [61, 103, 0x8be2d8],
    [38, 114, 0x56c8be], [0, 119, 0x46a8b0],
  ]
  return turn([...rim, ...face]).scale(.96, 1, 1.06)
}

// One draw per limb. Both sides share the same buffers and the same
// material, and a plain outfit never builds them.
const shapes = { wraps: [], pads: [] }
let fabric
export function climbGear(limbs, name, grade, parent) {
  const shape = grade && (shapes[name][grade] ??= (name === 'wraps' ? wraps : pads)(grade))
  for (const limb of limbs) {
    if (!grade) {
      limb[name]?.removeFromParent()
      continue
    }
    fabric ??= new T.MeshLambertMaterial({ vertexColors: true, userData: { held: true } })
    const mesh = limb[name] ??= new T.Mesh(shape, fabric)
    mesh.name = name
    mesh.geometry = shape
    if (!mesh.parent) (parent ?? limb.sleeve).add(mesh)
  }
}
