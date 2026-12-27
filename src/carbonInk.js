import * as T from 'three'
import { merge, part } from './foodParts.js'

// Millimetres. Each line is a continuous stroke of blue carbon.
const drawings = {
  moon: [[[-2, 25], [-16, 19], [-23, 8], [-24, -5], [-17, -18], [-4, -24], [9, -22],
    [20, -14], [24, -3], [12, -6], [1, -1], [-5, 9], [-2, 25]]],
  pine: [[[0, 27], [-15, 10], [-8, 10], [-21, -4], [-13, -4], [-25, -17], [24, -17], [13, -4],
    [21, -4], [8, 10], [15, 10], [0, 27]], [[0, -17], [0, -26]]],
  fish: [[[-27, 0], [-18, 12], [-5, 16], [8, 11], [17, 0], [8, -10], [-5, -15], [-18, -12], [-27, 0]],
    [[17, 0], [27, 13], [27, -13], [17, 0]], [[-6, 15], [-2, 6], [-2, -6], [-6, -15]], [[-15, 3], [-13, 3]]],
}
export const carbonStrokes = mark => drawings[mark]

export function carbonInk(mark) {
  const bits = []
  for (const line of drawings[mark]) {
    for (let i = 1; i < line.length; i++) {
      const [x, y] = line[i - 1], [u, v] = line[i]
      bits.push(part(new T.BoxGeometry(Math.hypot(u - x, v - y) + 2.6, 4.4, .6), 0x243763)
        .rotateZ(Math.atan2(v - y, u - x)).translate((x + u) / 2, (y + v) / 2, 0))
    }
  }
  return merge(bits)
}
