import * as T from 'three'
import { merge, part } from './foodParts.js'
import { yellow } from './strandFinish.js'

const ink = 0x352f27
const disc = (x, y, z, r, colour) => part(new T.CircleGeometry(r, 20).translate(x, y, z), colour)

// The same punch makes the mark on the card and on the two switch drums.
export function yardContact(second, radius) {
  const parts = [disc(0, 0, 0, 1, ink), disc(0, 0, .012, .86, yellow)]
  for (const x of second ? [-.22, .22] : [0])
    parts.push(part(new T.PlaneGeometry(.23, 1.09).translate(x, 0, .025), ink))
  return merge(parts).scale(radius, radius, radius)
}

// Millimetres from the centre of the slip. The lower screws of the meter
// hold two reinforced eyelets. The wire comes round from behind the garage.
export function yardTag() {
  const parts = [
    part(new T.BoxGeometry(296, 94, 2), 0xa67d4f),
    part(new T.PlaneGeometry(292, 90).translate(0, 0, 1.1), 0xffecc0),
    yardContact(false, 27).translate(-91, -5, 2),
    yardContact(true, 27).translate(-28, -5, 2),
  ]
  for (const x of [-124, 124]) parts.push(disc(x, 37, 1.6, 10, ink))
  const line = (z, width, colour, ...points) => {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1], [u, v] = points[i]
      const mark = new T.PlaneGeometry(Math.hypot(u - x, v - y) + width * .5, width)
      parts.push(part(mark.rotateZ(Math.atan2(v - y, u - x)).translate((x + u) / 2, (y + v) / 2, z), colour))
    }
  }
  for (let y = -36; y <= 36; y += 12) line(1.5, 2, 0xbd9865, [10, y], [10, y + 5])
  line(2, 5, ink, [20, 19], [108, 19])
  line(2, 4, ink, [24, 18], [24, -24], [104, -24], [104, 18])
  line(2, 5, ink, [49, 19], [49, 29])
  line(2, 3, ink, [43, 29], [55, 29])
  for (const x of [45, 83]) {
    parts.push(part(new T.PlaneGeometry(30, 31).translate(x, -8, 1.5), 0x65736d))
    line(2, 3, ink, [x - 15, -24], [x - 15, 8], [x + 15, 8], [x + 15, -24])
    line(2, 2, ink, [x, -24], [x, 8])
    for (const side of [-1, 1]) line(2, 2, 0xa4aaa0, [x + side * 8, -20], [x + side * 8, 4])
  }
  line(2.5, 6, 0xba3927, [107, -6], [122, -6], [132, 1], [132, 10], [124, 16],
    [116, 11], [116, 3], [133, -19], [139, -19])
  line(2.5, 3, ink, [141, -19], [145, -19])
  return merge(parts).scale(.001, .001, .001)
}
