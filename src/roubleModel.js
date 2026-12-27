import * as T from 'three'
import { gloss, merge, part, solid } from './foodParts.js'

// The dies are outlines rather than text on a plane. The rim and the edges
// of the raised strokes reflect the light as the walker goes past.
function numeral(n) {
  const s = new T.Shape()
  if (n === 1) return s.moveTo(-11, 10).lineTo(1, 20).lineTo(6, 20).lineTo(6, -13)
    .lineTo(12, -13).lineTo(12, -20).lineTo(-10, -20).lineTo(-10, -13)
    .lineTo(-2, -13).lineTo(-2, 9).lineTo(-8, 4).closePath()
  if (n === 2) return s.moveTo(-15, 10).bezierCurveTo(-10, 28, 19, 22, 14, 4)
    .quadraticCurveTo(13, -1, -4, -13).lineTo(15, -13).lineTo(15, -20)
    .lineTo(-15, -20).lineTo(-15, -14).bezierCurveTo(-12, -8, 6, 2, 6, 8)
    .bezierCurveTo(6, 15, -6, 15, -8, 7).closePath()
  if (n === 5) return s.moveTo(13, 20).lineTo(-12, 20).lineTo(-14, -2).lineTo(-7, -4)
    .bezierCurveTo(1, 3, 8, 0, 7, -7).bezierCurveTo(6, -15, -5, -16, -8, -8)
    .lineTo(-16, -11).bezierCurveTo(-11, -27, 15, -23, 15, -6)
    .quadraticCurveTo(15, 10, -5, 6).lineTo(-4, 13).lineTo(13, 13).closePath()
  s.absellipse(0, 0, 14, 21, 0, 2 * Math.PI)
  s.holes.push(new T.Path().absellipse(0, 0, 6, 14, 0, 2 * Math.PI))
  return s
}

function sign() {
  const s = new T.Shape()
  s.moveTo(-6, 10).lineTo(1, 10).bezierCurveTo(12, 10, 12, -2, 1, -2)
    .lineTo(-2, -2).lineTo(-2, -4).lineTo(5, -4).lineTo(5, -7).lineTo(-2, -7)
    .lineTo(-2, -10).lineTo(-6, -10).lineTo(-6, -7).lineTo(-9, -7).lineTo(-9, -4)
    .lineTo(-6, -4).lineTo(-6, -2).lineTo(-9, -2).lineTo(-9, 1).lineTo(-6, 1).closePath()
  s.holes.push(new T.Path().moveTo(-2, 7).lineTo(1, 7).bezierCurveTo(7, 7, 7, 1, 1, 1).lineTo(-2, 1).closePath())
  return s
}

const dies = new Map()
function strike(value) {
  // Millimetres on a common blank. Nickel for small change and brass for ten.
  const [dark, edge, face, shine] = value === 10
    ? [0x70400e, 0xb37b26, 0xefd06d, 0xfff5b7]
    : [0x424753, 0x818389, 0xced1ca, 0xfffdf0]
  const pieces = [solid([[0, 0], [0, 48], [1, 50], [6, 50], [8, 48], [8, 45], [6, 43]],
    (x, y, z) => {
      const r = Math.hypot(x, z)
      if (y === 8) return shine
      if (r > 49) return Math.cos(32 * Math.atan2(x, z)) > 0 ? edge : dark
      return edge
    }, 64)]
  pieces.push(part(new T.CircleGeometry(43, 64).rotateX(-Math.PI / 2).translate(0, 6, 0),
    (x, y, z) => x - z > 50 ? shine : face))
  function stamp(shape, x, y, width = 1) {
    const g = new T.ExtrudeGeometry(shape, { depth: 1.1, bevelSize: .55, bevelThickness: .45, bevelSegments: 1, curveSegments: 5 })
    pieces.push(part(g, (x, y, z) => z > 1.4 ? dark : z > 0 ? shine : edge)
      .scale(width, 1, 1).translate(x, y, 6).rotateX(-Math.PI / 2))
  }
  if (value === 10) {
    stamp(numeral(1), -14, 9, .86)
    stamp(numeral(0), 10, 9)
  } else stamp(numeral(value), 0, 9)
  stamp(sign(), 0, -26)
  // Paired sprays of little burnished leaves below the value.
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
    const angle = .55 + i * .27
    pieces.push(part(new T.OctahedronGeometry(1), (x, y) => y > 0 ? shine : edge)
      .scale(2.5, 1.25, 5.6).rotateY(side * (angle - 1.1)).translate(35 * side * Math.sin(angle), 6, 35 * Math.cos(angle)))
  }
  const scale = ({ 1: .94, 2: 1, 5: 1.08, 10: 1.12 })[value] * .001
  return merge(pieces).scale(scale, scale, scale)
}

// Face up, its underside at y=0. Only the transform belongs to each find.
export function roubleModel(value) {
  if (!dies.has(value)) dies.set(value, strike(value))
  return new T.Mesh(dies.get(value), gloss())
}
