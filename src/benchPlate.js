import * as T from 'three'
import { merge, part } from './foodParts.js'
import { brass, iron } from './strandFinish.js'

// A pressed recess on each of the machines. Its outline matches the object
// that fits it. Everything bakes into the existing case, including the screws.
export function benchPlate(id) {
  const ivory = 0xffefca, black = 0x1f3536, wash = 0x477579
  const plate = []
  const rect = (x, y, z, w, h, colour, a = 0) => plate.push(
    part(new T.PlaneGeometry(w, h).rotateZ(a).translate(x, y, z), colour))
  const disc = (x, y, z, radius, colour, n = 16) => plate.push(
    part(new T.CircleGeometry(radius, n).translate(x, y, z), colour))
  plate.push(part(new T.BoxGeometry(300, 158, 9).translate(0, 0, -4.5), iron))
  rect(0, 0, 1, 294, 152, brass)
  rect(0, 0, 2, 242, 134, black)
  for (const x of [-134, 134]) for (const y of [-58, 58]) {
    disc(x, y, 3, 9, iron, 8)
    rect(x, y, 4, 10, 3, ivory, .67 * Math.sign(x * y))
  }
  if (id === 'lens') {
    rect(0, -2, 3, 120, 21, brass)
    disc(0, -3, 4, 15, ivory)
    for (const sign of [-1, 1]) {
      const centre = sign * 59
      rect(sign * 48, 28, 3, 54, 44, ivory, sign * .31)
      rect(sign * 43, 52, 4, 38, 9, brass)
      disc(centre, -11, 5, 46, ivory, 24)
      disc(centre, -11, 6, 36, black, 24)
      disc(centre, -11, 7, 29, wash, 24)
      rect(centre, -11, 8, 35, 4, ivory)
      for (const i of [-1, 0, 1]) rect(centre + i * 13, -11, 8, 4, i ? 10 : 22, ivory)
    }
  } else {
    const slipper = new T.Shape()
    slipper.moveTo(-99, -10).bezierCurveTo(-94, 20, -49, 17, -26, 42)
      .lineTo(-9, 41).quadraticCurveTo(0, -3, 90, 6)
      .quadraticCurveTo(104, -16, 98, -26).lineTo(-91, -26).closePath()
    plate.push(part(new T.ShapeGeometry(slipper, 6).translate(0, 0, 3), ivory))
    rect(0, -42, 3, 196, 14, brass)
    for (let i = -4; i <= 4; i++) rect(i * 21, -31, 4, 6, 22, ivory, -.31)
    for (let i = 0; i < 3; i++) rect(51, 34, 4, 44, 6, ivory, i * Math.PI / 3)
  }
  return merge(plate).scale(.001, .001, .001)
}
