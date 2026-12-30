import { giftShapes } from './giftShapes.js'

const { PI, sin, cos, hypot } = Math
const around = Array.from({ length: 17 }, (_, i) => [-sin(i * PI / 8), -cos(i * PI / 8)])
const paint = { map: null }
export const hoopProfile = (r, wire) =>
  Array.from({ length: 7 }, (_, i) => [wire * sin(i * PI / 3), r + wire * cos(i * PI / 3)])

// A turned piece of wood, tin or plastic. Rows run from crown to foot.
// The profiles share one sheet in the room, even across different toys.
export function turnedToy(w, t, y, v, k, profile, color, { twist = 0, upright, print = w.plain ?? paint } = {}) {
  const a = sin(twist), b = cos(twist)
  w.cloth(print, profile.slice().reverse().map(([h, r]) => around.map(([s, c]) => {
    const x = r * s, z = r * c
    if (upright) return [t + x * k, y + z * k, v - h * k]
    return [t + (x * b - h * a) * k, y + (h * b + x * a) * k, v + z * k]
  })), color)
}

// The distance up from the foot to the palm origin of each hand model.
// Preserve the proportions of the original, including the tiny face parts.
const base = { bear: .076, truck: .011, rings: .079, doll: .107, nest: .08, pail: .068 }
export function shelfToy(w, gift, t, y, v, k) {
  y += base[gift.kind] * k
  if (gift.kind === 'truck') t += .013 * k
  if (gift.kind === 'bear') v -= .014 * k
  giftShapes[gift.kind](gift, {
    speckle: color => color,
    gem(x, h, z, a, b, c, color, twist = 0) {
      w.ball(t + x * k, y + h * k, v + z * k, a * k, b * k, c * k, color, 0, -twist)
    },
    panel(x, h, z, a, b, c, color, twist = 0) {
      w.box(t + x * k, y + h * k, v + z * k, a * k, b * k, c * k, color, 0, -twist)
    },
    wheel(x, h, z, r, depth, color) {
      w.rod(t + x * k, y + h * k, v + z * k, r * k, depth * k, color, PI / 2)
    },
    solid(profile, color, h = 0, twist = 0) {
      turnedToy(w, t, y + h * k, v, k, profile, color, { twist })
    },
    hoop(x, h, z, r, wire, color, upright) {
      turnedToy(w, t + x * k, y + h * k, v + z * k, k, hoopProfile(r, wire), color, { upright })
    },
    thread(points, r, color) {
      for (let i = 1; i < points.length; i++) {
        const [x, h, z] = points[i - 1], [u, b, d] = points[i]
        const length = hypot(u - x, b - h, d - z)
        w.rod(t + (x + u) * k / 2, y + (h + b) * k / 2, v + (z + d) * k / 2,
          r * k, (length + r * .5) * k, color, Math.asin((d - z) / length), Math.atan2(u - x, b - h))
      }
    },
  })
}
