import * as T from 'three'
import { furniture, screen } from './flatPlan.js'
import { cases, tapePaint, tapes } from './tapePaint.js'

const uv = (x, y, w, h) => [x / 1024, y / 1024, w / 1024, h / 1024]
const walnut = 0x3a251c, black = 0x1d1b20, cream = 0xf1e6d5
const half = Math.PI / 2

// From left to right: a fibre-optic lamp, a tall red vase, bottles, and a
// big goblet of pine cones. A small grey rabbit sits at the end.
function cabinetTop({ rod, oval, lathe, box }, x, y, d) {
  const u = x - 0.3
  lathe(u, y, d, [[0.03, 0.09], [0.068, 0.05], [0.086, 0.012], [0.086, 0]], black)
  for (let i = 0; i < 90; i++) {
    const a = i * 2.4, q = Math.sqrt((i + 0.5) / 90), fall = 0.17 * q
    const tip = [0.21 * q * Math.cos(a), 0.31 - fall * q, 0.13 * q * Math.sin(a)]
    const mid = [tip[0] * 0.5, 0.25 - fall * 0.3, tip[2] * 0.5]
    rod(u, y + 0.08, d, mid[0], mid[1] - 0.08, mid[2], 0.0011, 0xe6e8ea)
    rod(u + mid[0], y + mid[1], d + mid[2], tip[0] - mid[0], tip[1] - mid[1], tip[2] - mid[2], 0.0011, 0xf4f5f5)
    if (i % 3 === 0) oval(u + tip[0], y + tip[1], d + tip[2], 0.0032, 0.0032, 0.0032, 0xffffff)
  }
  lathe(x - 0.075, y, d + 0.05, [[0.052, 0.235], [0.062, 0.23], [0.05, 0.19], [0.066, 0.14], [0.04, 0.03], [0.05, 0]], 0xb3202b)
  lathe(x - 0.075, y + 0.232, d + 0.05, [[0.05, 0], [0, 0]], 0x3b0f14)
  lathe(x + 0.025, y, d - 0.03, [[0.012, 0.125], [0.013, 0.1], [0.027, 0.09], [0.03, 0]], cream, { segments: 14 })
  lathe(x + 0.025, y, d - 0.03, [[0.0305, 0.066], [0.0305, 0.03]], 0x28497f, { segments: 14 })
  lathe(x + 0.095, y, d + 0.02, [[0.012, 0.2], [0.02, 0.19], [0.026, 0.165], [0.026, 0]], black, { segments: 14 })
  lathe(x + 0.095, y, d + 0.02, [[0.0265, 0.14], [0.0265, 0.03]], 0x8e979c, { segments: 14 })
  const g = x + 0.235
  lathe(g, y, d, [[0.008, 0.075], [0.009, 0.03], [0.055, 0.004], [0.058, 0]], 0xd5e0e2, { glass: true })
  lathe(g, y + 0.075, d, [[0.064, 0.185], [0.082, 0.12], [0.084, 0.085], [0.056, 0.025], [0.008, 0]], 0xd5e0e2, { glass: true, segments: 26 })
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, q = i ? 0.036 : 0
    for (let k = 0; k < 3; k++) oval(g + q * Math.cos(a), y + 0.115 + 0.022 * (i % 3) + k * 0.009, d + q * Math.sin(a), 0.021 - k * 0.005, 0.009, 0.021 - k * 0.005, k % 2 ? 0x7a5231 : 0x4c3020)
  }
  const rabbit = x + 0.37
  oval(rabbit, y + 0.05, d + 0.03, 0.036, 0.055, 0.032, 0xa5a9ad)
  oval(rabbit, y + 0.113, d + 0.03, 0.035, 0.032, 0.034, 0xa5a9ad)
  oval(rabbit, y + 0.108, d - 0.003, 0.011, 0.006, 0.006, black)
  for (const s of [-1, 1]) {
    oval(rabbit + s * 0.015, y + 0.158, d + 0.03, 0.01, 0.029, 0.009, cream, 0, -s * 0.25)
    oval(rabbit + s * 0.012, y + 0.123, d, 0.004, 0.005, 0.004, black)
    oval(rabbit + s * 0.02, y + 0.015, d + 0.015, 0.017, 0.013, 0.026, cream)
  }
  box(x + 0.15, y + 0.005, d - 0.1, 0.1, 0.01, 0.04, 0x25262a, 0.3)
}

function studyCorner({ box, rod, cylinder, face }) {
  const [start, front, end, back] = furniture.laptop
  const seat = (start + end) / 2, mid = (front + back) / 2
  for (const u of [start + 0.024, end - 0.024])
    for (const v of [front + 0.026, back - 0.026]) box(u, 0.216, v, 0.024, 0.433, 0.024, walnut)
  box(seat, 0.443, mid, end - start, 0.042, back - front, 0xa1673b)
  box(seat, 0.606, back - 0.02, end - start, 0.289, 0.031, walnut)
  box(seat, 0.473, mid - 0.042, 0.295, 0.02, 0.21, black)
  box(seat, 0.572, mid + 0.065, 0.295, 0.198, 0.017, black)
  face('painting', seat, 0.572, mid + 0.054, 0.27, 0.173, 0, -1, 0xc0efff)
  for (let i = 0; i < 5; i++) box(seat, 0.485, mid + 0.026 - i * 0.022, 0.26, 0.004, 0.016, 0x434450)
  box(seat, 0.486, mid - 0.104, 0.069, 0.004, 0.051, 0x434450)
  box(seat, 1.03, -0.687, 0.08, 0.076, 0.024, cream)
  cylinder(seat, 1.03, -0.715, 0.022, 0.049, black, half)
  rod(seat, 1.03, -0.737, -0.14, -0.21, -0.008, 0.004, black)
  rod(seat - 0.14, 0.82, -0.745, 0, -0.349, -0.125, 0.004, black)
}

function remotes(kit, x, y, d) {
  // Lay the remotes crosswise, just in front of the cartoon tapes.
  for (const layer of [0, 1]) {
    const a = half + (layer ? 0.1 : -0.08)
    const level = y + layer * 0.027
    const key = (u, v, w, l, color) =>
      kit.box(x + u * Math.cos(a) - v * Math.sin(a), level + 0.024,
        d + layer * 0.01 + u * Math.sin(a) + v * Math.cos(a), w, 0.006, l, color, a)
    kit.box(x, level + 0.011, d + layer * 0.01, 0.056, 0.022, 0.151, layer ? 0xccc3ac : 0x22212a, a)
    key(-0.016, 0.062, 0.012, 0.011, 0xbe2e2b)
    for (let i = 0; i < 4; i++)
      key(i * 0.013 - 0.0195, -0.024, 0.009, 0.009, [0xe53d30, 0x65ba63, 0xf3c447, 0x4095c6][i])
    for (let i = -1; i <= 1; i++) {
      for (let j = 0; j < 4; j++) key(i * 0.016, 0.045 - j * 0.015, 0.012, 0.01, 0x33374a)
      key(i * 0.016, -0.059, 0.012, 0.027, 0x272635)
    }
  }
}


export function tvCabinet(kit, surface) {
  const { box, label, panel, top, cylinder, oval } = kit
  const { x, y, width, height } = screen
  const d = screen.d + 0.005
  const [l, front, r, back] = furniture.tvStand
  const middle = (front + back) / 2
  const map = tapePaint(surface)
  const print = (u, v, depth, w, h, rect) => label(map, u, v, depth, w, h, 0, -1, rect)
  studyCorner(kit)
  cabinetTop(kit, x, 1.252, middle)

  // The upper cabinet is open to the wall. Its two side towers are shallower
  // than the bowed shelves under the set.
  box(x, 0.028, middle, 0.906, 0.055, 0.421, walnut)
  box(x, 0.366, back - 0.011, r - l - 0.028, 0.612, 0.022, 0x311c16)
  for (const h of [0.071, 0.695, 1.25]) {
    box(x, h - 0.012, middle + 0.035, r - l, 0.024, back - front - 0.061, walnut)
    for (const s of [-1, 1])
      box(x + s * 0.217, h - 0.013, front + 0.04, 0.446, 0.022, 0.087, walnut, s * 0.156)
    top('cherry', x, h + 0.0015, middle + 0.033, r - l - 0.004, back - front - 0.068, 0x77645a)
  }
  for (const side of [-1, 1]) {
    const u = x + side * 0.368
    for (const offset of [0.27, 0.456]) {
      box(x + side * offset, 0.372, middle + 0.037, 0.022, 0.602, 0.41, walnut)
      box(x + side * offset, 0.961, middle + 0.075, 0.024, 0.531, 0.329, walnut)
    }
    for (const h of [0.244, 0.434, 0.953])
      box(u, h, middle + 0.075, 0.175, 0.019, 0.326, walnut)
    for (let i = 0; i < 5; i++) {
      const h = 0.17 + Math.sin(i * 7) ** 2 * 0.066
      const color = [0x812830, cream, 0x171820, 0x43566e, 0xccad84][i]
      box(u - 0.063 + 0.031 * i, 0.697 + h / 2, middle + 0.036, 0.029, h, 0.188, color)
      if (side < 0) box(u - 0.063 + 0.031 * i, 0.963 + h / 2, middle + 0.033, 0.029, h, 0.18, color)
      for (const level of [0.072, 0.254])
        box(u, level + 0.015 + 0.03 * i, middle + 0.009, 0.15, 0.029, 0.214, side > 0 ? black : color)
    }
  }
  oval(x + 0.363, 1.022, middle, 0.067, 0.061, 0.052, 0x763c32)
  oval(x + 0.363, 1.098, middle, 0.051, 0.056, 0.049, 0xbb7454)
  for (const v of [0.345, 0.381]) oval(x + v, 1.105, middle - 0.044, 0.007, 0.009, 0.006, black)
  for (const h of [0.276, 0.499]) box(x, h, middle + 0.01, 0.519, 0.019, 0.392, walnut)
  for (let i = 0; i < tapes.length; i++) {
    const sleeve = uv(i % 20 * 50 + 3, Math.floor(i / 20) * 256 + 4, 44, 248)
    const color = cases[i % cases.length]
    if (i < 32) {
      const left = i < 9, count = left ? i : (i - 9) % 12
      const u = left ? l + 0.037 + count * 0.0175 : x + 0.228 - count * 0.03
      const face = front + (left ? 0.114 : 0.065) + 0.014 * Math.sin(i * 1.92)
      const h = 0.183 + Math.cos(i * 1.7) * 0.008, w = left ? 0.017 : 0.029
      const v = (left ? 0.444 : i < 21 ? 0.286 : 0.072) + h / 2
      box(u, v, face + 0.062, w, h, 0.124, color)
      print(u, v, face - 0.0015, w - 0.001, h - 0.002, sleeve)
    } else {
      const u = x - 0.186, v = i === 32 ? 0.286 : 0.072
      for (let j = 0; j < 4; j++)
        box(u, v + 0.016 + j * 0.032, front + 0.147, 0.125, 0.032, 0.197,
          [0x23603c, 0x23232a, color, 0xaba392][j])
      const a = u - 0.061, b = u + 0.061
      panel(map, [[b, v + 0.065, front + 0.047], [b, v + 0.095, front + 0.047],
        [a, v + 0.095, front + 0.047], [a, v + 0.065, front + 0.047]], sleeve)
    }
  }
  box(l + 0.104, 0.433, front + 0.057, 0.174, 0.021, 0.094, walnut)
  remotes(kit, l + 0.104, 0.445, front + 0.057)
  for (let i = 0; i < 6; i++)
    box(x + 0.363, 0.461 + 0.033 * i, middle + 0.012, 0.146, 0.031, 0.212, i === 2 ? 0x771c28 : black)
  const glass = new T.MeshBasicMaterial({ color: 0x75635e, transparent: true, opacity: 0.2, depthWrite: false })
  for (const side of [-1, 1]) {
    label(glass, x + side * 0.129, 0.279, front + 0.026, 0.255, 0.411, 0, -1)
    cylinder(x + side * 0.028, 0.368, front + 0.012, 0.013, 0.028, 0xd9a16a, half)
  }

  // Tape slot, transport keys and vacuum fluorescent counter on the SVR-35D.
  box(x, 0.565, d + 0.166, 0.462, 0.112, 0.332, 0x29282a)
  box(x - 0.057, 0.589, d - 0.003, 0.227, 0.042, 0.009, 0x101014)
  box(x - 0.057, 0.59, d - 0.009, 0.219, 0.031, 0.005, 0x343339)
  print(x - 0.057, 0.538, d - 0.002, 0.094, 0.037, uv(764, 704, 252, 92))
  print(x + 0.141, 0.563, d - 0.002, 0.164, 0.092, uv(765, 523, 254, 140))
  for (const u of [-0.198, 0.11, 0.178]) box(x + u, 0.586, d - 0.006, 0.043, 0.01, 0.012, 0x141418)

  // A deep, tapered CRT case with a recessed tube and lower speaker grille.
  box(x, 0.715, middle, 0.398, 0.036, 0.321, black)
  box(x, y - 0.014, d + 0.231, 0.405, 0.337, 0.296, 0x26262a)
  box(x, y - 0.014, d + 0.057, 0.496, 0.402, 0.109, 0x313136)
  box(x, y, d + 0.001, width + 0.018, height + 0.018, 0.009, 0x161618)
  print(x, y, screen.d, width, height, uv(10, 523, 620, 466))
  print(x, y - 0.18, d, 0.056, 0.012, uv(766, 805, 248, 46))
  for (const side of [-1, 1])
    print(x + side * 0.232, y, d, 0.016, 0.306, uv(672, 525, 31, 478))
  box(x, y - 0.203, d - 0.001, 0.288, 0.014, 0.011, black)
  for (let i = 0; i < 5; i++) box(x - 0.112 + i * 0.022, y - 0.203, d - 0.008, 0.017, 0.006, 0.006, 0x404046)
  cylinder(x + 0.168, y - 0.198, d - 0.003, 0.004, 0.009, 0xff4126, half)
  return map
}
