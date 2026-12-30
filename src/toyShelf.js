import { bright } from './shopKit.js'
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

// A red rubber ball with a cream band and a recessed valve.
export function rubberBall(w, t, y, v, r = .079) {
  const half = [[-1, 0], [-.966, .259], [-.866, .5], [-.707, .707], [-.5, .866], [-.259, .966], [-.135, .99]]
  const shell = (profile, color) => turnedToy(w, t, y + r, v, r, profile, color, { twist: .35 })
  shell(half, 0xc73932)
  shell([[-.135, .99], [0, 1], [.135, .99]], 0xf3dea0)
  shell(half.map(([h, a]) => [-h, a]).reverse(), 0xc73932)
  w.ball(t + .50 * r, y + 1.57 * r, v + .65 * r, .077 * r, .077 * r, .018 * r, 0x922321, -.67, .3)
  w.ball(t + .51 * r, y + 1.58 * r, v + .66 * r, .019 * r, .019 * r, .019 * r, 0x342021)
}

// Both the toy counter and the beach display carry this blue bottle.
export function bubbleBottle(w, t, base, v, k) {
  const y = base + .052 * k, red = 0xe04a32
  turnedToy(w, t, y, v, k, [[-.052, .02], [-.048, .023], [.022, .023], [.026, .022], [.033, .0165]], 0x208ab1)
  turnedToy(w, t, y, v, k, [[-.038, .02335], [.015, .02335]], bright(1.12), { print: w.crop('soap') })
  w.rod(t, y + .0385 * k, v, .019 * k, .013 * k, 0xf5bd29)
  w.rod(t, y + .06 * k, v, .0022 * k, .033 * k, red)
  turnedToy(w, t, y + .092 * k, v, k, hoopProfile(.0165, .00225), red, { upright: true })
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
