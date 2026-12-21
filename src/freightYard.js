import { bearing, datum, railPoint, serviceWagons, shunter } from './stationPlan.js'

// One shared strip of worn paint, rust below the ribs, and faded stencils.
// The numbers are representative. The photo does not resolve individual IDs.
function paintMap(surface) {
  return surface(1536, 256, (g, width, height) => {
    let state = 41635
    const rand = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296
    const wash = g.createLinearGradient(0, 0, 0, height)
    for (const [v, tone] of [[0, '#776653'], [0.06, '#c3b9a7'], [0.24, '#eae5d9'], [0.74, '#dfdcce'], [1, '#776250']])
      wash.addColorStop(v, tone)
    g.fillStyle = wash
    g.fillRect(0, 0, width, height)
    for (let i = 0; i < 9100; i++) {
      g.fillStyle = i % 3 ? '#24170812' : '#f6f3ce17'
      g.fillRect(rand() * width, rand() * height, rand() * 6, rand() * 8)
    }
    for (let n = 0; n <= 10; n++) {
      const x = n * width / 10
      for (let i = 0; i < 90; i++) {
        g.fillStyle = '#4824100d'
        g.fillRect(x + (rand() - 0.5) * 42, rand() * 80, 1 + 7 * rand(), 220 * rand())
      }
    }
  })
}

const green = [0x376553, 0x38644c, 0x496a46, 0x226477, 0x445543, 0x346650, 0x634936, 0x3b795b]
const steel = 0x343535, rust = 0x563e30, black = 0x252421
export function freightYard({ scene, Batch, surface, frame, rod }, truck) {
  const walls = new Batch(), lettering = new Batch()
  const at = ([u, w, turn]) => {
    const [x, z] = railPoint(u, w)
    return frame(x, datum, z, bearing + turn)
  }
  for (const [i, pose] of serviceWagons.entries()) {
    const f = at(pose), { box, local: p } = f
    const covered = pose[1] > 25 && pose[1] < 28 && Math.abs(pose[0] - 87) < 1
    const coat = covered ? 0x497744 : i < 2 ? 0x743f30 : green[(i * 5 + Math.floor(i / 6)) % green.length]
    const high = covered ? 4.27 : 3.89
    const mid = (high + 1.4) / 2
    truck(f, -4.37)
    truck(f, 4.37)
    box(0, 1.4, 0, 13.46, 0.38, 2.89, 0x352e28)
    box(0, 1.32, 0, 13.97, 0.19, 0.42, steel)
    for (const s of [-1, 1]) {
      // The interior is dark even when the outer paint is sunlit.
      box(0, mid, 1.46 * s, 13.42, high - 1.4, 0.106, 0x413632)
      walls.face([p(-6.68 * s, 1.42, 1.53 * s), p(6.68 * s, 1.42, 1.53 * s),
        p(6.68 * s, high, 1.53 * s), p(-6.68 * s, high, 1.53 * s)], coat, [0, 0, 1, 0, 1, 1, 0, 1])
      for (const y of [1.53, high]) box(0, y, 1.51 * s, 13.47, 0.113, 0.197, rust)
      for (let j = -5; j <= 5; j++) {
        const x = 1.324 * j
        box(x, mid, 1.56 * s, 0.13, high - 1.44, 0.14, coat)
        if (!covered && j % 2 === 0) box(x, mid, 1.39 * s, 0.104, high - 1.49, 0.094, rust)
      }
      box(6.63 * s, mid, 0, 0.149, high - 1.41, 2.94, 0x484139)
      for (const z of [-1.39, 0, 1.39]) box(6.73 * s, mid, z, 0.106, high - 1.45, 0.119, rust)
      for (let j = 0; j < 4; j++)
        box(6.74 * s, 1.72 + j * 0.594, 0, 0.14, 0.119, 2.82, coat)
      for (const j of [-1, 1]) rod(p(j * 6.58, 1.58, 1.56 * s), p(j * 5.34, high - 0.07, 1.56 * s), 0.067, rust)
      for (const j of [-1, 1]) {
        const x = j * s * 4.635, y = high - 0.57
        const row = (i + (j > 0 ? 1 : 0)) % 8
        lettering.face([p(x - s * 0.53, y - 0.24, 1.55 * s), p(x + s * 0.53, y - 0.24, 1.55 * s),
          p(x + s * 0.53, y + 0.24, 1.55 * s), p(x - s * 0.53, y + 0.24, 1.55 * s)], 0xffffff,
          [0, 1 - (row + 1) / 8, 1, 1 - (row + 1) / 8, 1, 1 - row / 8, 0, 1 - row / 8])
      }
      if (covered) {
        box(0, mid, 1.62 * s, 3.26, 2.52, 0.14, 0x406030)
        for (const y of [1.69, 2.84, 4.04]) box(0, y, 1.704 * s, 3.28, 0.082, 0.06, steel)
        for (const x of [2.1, 2.59]) box(x, 3.51, s * 1.64, 0.28, 0.67, 0.041, 0xc29a36)
      }
    }
    if (covered) box(0, high + 0.08, 0, 13.52, 0.19, 3.3, 0xb5bab0)
    else for (let j = -2; j <= 2; j++) box(2.48 * j, 1.615, 0, 0.09, 0.06, 2.84, black)
  }
  walls.finish(scene, paintMap(surface))
  const marks = surface(256, 1024, g => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = '#cac8a9'
      g.font = 'bold 44px monospace'
      g.fillText(String(61324560 + i * 219403), 12, 56 + 128 * i)
      g.font = 'bold 21px monospace'
      g.fillText('РЖД   69 т   73 м³', 12, 91 + 128 * i)
    }
  })
  lettering.finish(scene, marks, { alphaTest: 0.44 })
  yardEngine(at(shunter), truck, rod)
}

function yardEngine(f, truck, rod) {
  const { box, local: p } = f
  const red = 0xb52f28, grey = 0x878884, yellow = 0xcf9e3d
  for (const side of [-1, 1]) truck(f, side * 4.95)
  box(0, 1.43, 0, 15.95, 0.41, 3.02, 0x333537)
  box(0, 1.24, 0, 16.8, 0.21, 0.45, black)
  box(-2.65, 2.77, 0, 10.21, 2.43, 2.23, red)
  box(-2.65, 4.01, 0, 10.3, 0.122, 2.38, steel)
  box(6.42, 2.42, 0, 2.4, 1.66, 2.13, grey)
  box(3.91, 2.49, 0, 3.12, 1.94, 2.93, red)
  box(3.91, 3.81, 0, 3.06, 0.98, 2.88, 0x273638)
  box(3.91, 4.43, 0, 3.4, 0.32, 3.11, grey)
  for (const x of [-2.78, 0.91]) {
    box(x, 4.18, 0, 0.44, 0.38, 0.56, steel)
    box(x, 4.39, 0, 0.57, 0.089, 0.64, black)
  }
  for (const s of [-1, 1]) {
    box(0, 1.71, 1.523 * s, 16, 0.195, 0.105, yellow)
    box(-1.39, 2.87, 1.123 * s, 5.82, 2.12, 0.06, grey)
    for (let j = 0; j < 6; j++) {
      const x = -3.83 + 0.978 * j
      box(x, 2.87, 1.161 * s, 0.031, 2.03, 0.018, 0x545659)
      box(x + 0.14, 2.64, 1.187 * s, 0.062, 0.18, 0.043, steel)
      for (let k = 0; k < 6; k++) box(x + 0.47, 3.16 + k * 0.105, 1.164 * s, 0.687, 0.047, 0.033, steel)
    }
    box(3.91, 3.28, 1.472 * s, 3.18, 0.11, 0.077, steel)
    box(3.91, 4.29, 1.45 * s, 3.12, 0.094, 0.103, red)
    for (let j = 0; j < 3; j++) box(7.31, 0.58 + j * 0.28, 1.36 * s, 0.74, 0.066, 0.27, steel)
    for (const x of [6.96, 7.66]) box(x, 0.995, s * 1.37, 0.056, 0.904, 0.19, steel)
    for (let i = 0; i < 9; i++) box(-5.94, 2.32 + 0.16 * i, 1.137 * s, 2.38, 0.077, 0.07, steel)
    for (const x of [2.42, 3.86, 5.39]) box(x, 3.82, s * 1.45, 0.112, 0.94, 0.116, red)
    box(3.91 + s * 1.54, 3.82, 0, 0.104, 0.96, 0.091, red)
    for (let i = 0; i <= 8; i++) box(-7.7 + i * 1.22, 2.3, s * 1.439, 0.053, 1.1, 0.058, steel)
    for (const y of [2.25, 2.84]) rod(p(-7.75, y, s * 1.438), p(2.18, y, s * 1.438), 0.034, steel)
    for (const z of [-0.86, 0.86]) box(7.73 * s, 2.35, z, 0.31, 0.23, 0.23, 0xe4c492)
  }
}
