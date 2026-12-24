// Lovers' Rock («Скала любви»), the open granite hill 400 m east of the station. Fifty
// visitor photos from 2020 to 2026 show a pale whaleback with long straight cracks, moss
// along its edges, a few small pines, birch woods below eye level on the slopes, a wall on
// its steep side, a pair of poles in concrete rings by the path and an old fire place.
// The outlines of the bare rock are read from above and its height comes from the survey,
// see tools/lovers_rock.py. Joints, blocks and single plants are estimates.
import { jointed } from './outcropPlan.js'
import { outlineDistance } from './outline.js'

const { sin, cos, min, max, hypot, floor, abs, PI } = Math
const ease = (t) => (t = min(1, max(0, t))) * t * (3 - 2 * t)
function dice(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

// Bare granite as x, z, with the height of the low scrub that the survey saw on it.
export const bareRock = [
  { scrub: 0, ring: [[712.9, 431.5], [721.0, 427.2], [729.7, 427.2], [738.3, 430.1], [748.4, 440.2], [753.6, 448.8], [749.8, 457.5], [759.9, 462.7], [761.4, 468.1], [754.2, 473.3], [745.5, 476.8], [737.4, 474.8], [735.4, 466.1], [732.0, 460.4], [725.3, 451.7], [716.7, 443.1]] },
  { scrub: 0.3, ring: [[699.4, 463.2], [705.2, 466.1], [715.2, 468.1], [725.3, 469.9], [734.0, 482.0], [739.7, 490.1], [738.3, 497.0], [729.7, 495.8], [721.0, 489.2], [712.4, 479.7], [702.3, 471.9]] },
  { scrub: 0.5, ring: [[667.7, 460.4], [676.3, 461.8], [680.7, 469.0], [685.9, 474.8], [680.7, 479.7], [673.5, 476.2], [668.6, 469.0]] },
  { scrub: 0.5, ring: [[655.3, 430.1], [661.1, 431.5], [662.2, 444.5], [661.9, 457.5], [657.0, 460.4], [654.7, 446.0]] },
  { scrub: 0.5, ring: [[659.0, 483.4], [667.7, 485.4], [676.3, 500.7], [687.9, 511.4], [686.4, 519.4], [677.8, 519.4], [669.7, 509.4], [661.1, 495.0]] },
  { scrub: 0.5, ring: [[710.3, 525.2], [715.2, 526.7], [716.7, 536.7], [726.8, 535.3], [732.0, 541.1], [731.1, 551.1], [725.3, 558.4], [715.2, 558.4], [708.0, 554.0], [709.5, 542.5]] },
  { scrub: 0.5, ring: [[746.9, 565.6], [752.7, 557.5], [759.9, 562.7], [761.4, 577.1], [755.6, 580.0], [746.9, 580.0]] },
  { scrub: 0.5, ring: [[661.1, 405.6], [667.7, 398.4], [677.8, 400.7], [680.1, 415.7], [682.1, 428.7], [677.8, 430.1], [669.1, 424.3], [661.9, 414.3]] },
  { scrub: 0.5, ring: [[713.8, 392.6], [721.0, 398.4], [723.9, 409.9], [726.8, 420.0], [721.0, 421.5], [713.8, 414.3]] },
  { scrub: 0.5, ring: [[801.1, 467.6], [808.0, 464.7], [807.5, 477.7], [801.7, 479.7]] },
  { scrub: 0, ring: [[768.6, 464.7], [775.8, 467.6], [774.3, 477.7], [768.6, 474.8]] },
  { scrub: 0, ring: [[742.6, 480.5], [751.3, 479.7], [755.6, 486.3], [751.3, 490.6], [744.1, 487.2]] },
]
export const summit = [737, 451]
// Where the map opens the walk: on the crown, and below the wall.
export const lookout = [739.5, 455], wallFoot = [774.5, 443.5]

// The wall on the north-east side and a lower step in front of it: x, z and rise along the
// lip, going north-west, so that the faces look down to the lake.
const walls = [
  [[759.8, 463.4, 2], [757, 457.4, 3.5], [754.6, 452, 4.6], [751.8, 447.6, 3.4]],
  [[751.2, 449.8, 3.2], [748.2, 444.8, 4.9], [744.6, 440, 4.6], [740.2, 435, 3.4], [734.8, 430.8, 1.9]],
  [[769.8, 461.6, 1.6], [767.4, 456.6, 2.4], [765.8, 452.2, 1.7]],
  [[760.8, 446.4, 1.6], [758.4, 442.4, 2.5], [754.8, 438.2, 2.6], [751, 435.2, 1.5]],
]
// The same form as the cliffs traced from the survey. The -1 leaves the top behind the lip bare.
export const loversFaces = (H) =>
  walls.map((line) => [-1, ...line.flatMap(([x, z, rise]) => {
    const ground = H(x, z)
    return [x, z, ground + 0.6 * rise, ground - 0.4 * rise].map((v) => Math.round(v * 10))
  })])

// The ground through its 4 m points without the flat triangles between them.
export function swell(H, [west, north, east, south]) {
  const step = 4, x0 = floor(west / step) - 2, z0 = floor(north / step) - 2
  const cols = Math.ceil(east / step) + 3 - x0, rows = Math.ceil(south / step) + 3 - z0
  const node = new Float32Array(cols * rows)
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) node[j * cols + i] = H((x0 + i) * step, (z0 + j) * step)
  const curve = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
  return (x, z) => {
    const u = min(cols - 2.001, max(1, x / step - x0)), v = min(rows - 2.001, max(1, z / step - z0))
    const i = floor(u), j = floor(v), row = (k) => {
      const n = k * cols + i
      return curve(node[n - 1], node[n], node[n + 1], node[n + 2], u - i)
    }
    return curve(row(j - 1), row(j), row(j + 1), row(j + 2), v - j)
  }
}

// Metres inside the ragged edge of the bare rock, on a grid of one metre.
function inland(rings, [west, north, east, south]) {
  const cols = Math.ceil(east - west) + 2, rows = Math.ceil(south - north) + 2, deep = new Float32Array(cols * rows)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const x = west + i, z = north + j
      deep[j * cols + i] = max(...rings.map((ring) => outlineDistance(ring, x, z))) +
        0.75 * sin(0.83 * x + 0.41 * z) + 0.55 * sin(1.37 * z - 0.6 * x + 2)
    }
  return (x, z) => {
    const u = min(cols - 1.001, max(0, x - west)), v = min(rows - 1.001, max(0, z - north))
    const i = floor(u), j = floor(v), a = u - i, b = v - j, k = j * cols + i
    return (deep[k] * (1 - a) + deep[k + 1] * a) * (1 - b) + (deep[k + cols] * (1 - a) + deep[k + cols + 1] * a) * b
  }
}

// Joints run along the back of the hill and across it.
const angle = -0.69
// The trodden way over the rock: from the mapped path to the top.
const way = [[728, 499], [727, 489], [724, 477], [729, 464], [735, 455]]
export function wayDistance(x, z) {
  let near = 99
  for (let i = 1; i < way.length; i++) {
    const [a, b] = way[i - 1], dx = way[i][0] - a, dz = way[i][1] - b
    const t = min(1, max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
    near = min(near, hypot(a + dx * t - x, b + dz * t - z))
  }
  return near
}

// Three pieces of rock: the crown, the western shelves by the pylon and the outlying patches.
const parts = [
  { use: [0, 1, 10, 11], step: 0.2, open: 0.3, lichen: 0.25 },
  { use: [2, 3, 4, 7], step: 0.3, open: 0.28, lichen: 0.3, low: true },
  { use: [5, 6, 8, 9], step: 0.3, open: 0.28, lichen: 0.3, low: true },
]
export function loversSites(H) {
  return parts.map(({ use, step, open, lichen, low }) => {
    const rings = use.map((i) => bareRock[i].ring), xs = rings.flat().map((p) => p[0]), zs = rings.flat().map((p) => p[1])
    const box = [min(...xs) - 3, min(...zs) - 3, max(...xs) + 3, max(...zs) + 3]
    const hill = swell(H, box), deep = inland(rings, box)
    const dome = (x, z) => {
      const d = deep(x, z)
      return hill(x, z) + (d > 0 ? 0.4 * ease(d / 3.2) : max(-0.9, 0.5 * d))
    }
    const sheets = jointed(dome, { angle, wide: 2.7, long: 6.4, sheet: 0.25, uneven: 0.06, seam: 0.05, wander: 0.3 })
    return {
      box, angle, step, open, lichen, low,
      keep: (x, z) => wayDistance(x, z) > 0.9 && hypot(x - hearth[0], z - hearth[1]) > 1.6,
      top(x, z) {
        const d = deep(x, z)
        if (d < -1.6) return hill(x, z) - 0.8
        // Smooth on the back, broken into low steps towards the edges and on the steep sides.
        const pitch = hypot(hill(x + 1.5, z) - hill(x - 1.5, z), hill(x, z + 1.5) - hill(x, z - 1.5)) / 3
        const broken = max(1 - ease(d / 3), ease((pitch - 0.32) / 0.3))
        return sheets(x, z, 0.14 + 0.62 * broken * ease((wayDistance(x, z) - 0.4) / 1.5)) + 0.03 * sin(1.3 * x + 0.7 * z)
      },
      // Cushions gather along the edges. The open back carries only a dry film.
      moss: (x, z) => 0.05 + 0.42 * (1 - ease((deep(x, z) + 0.4) / 2.6)) + 0.1 * sin(0.37 * x - 0.29 * z),
    }
  })
}

// A place near a point on one of the long joints, which run along the back of the hill or `across`
// it, and from 0 to 1 how much moss creeps out of the joint there. The shader in outcrop.js draws
// the same lines.
export function jointNear(x, z, across) {
  let p = .7712 * x - .6365 * z, q = .7712 * z + .6365 * x, moist
  const bend = () => .048 * sin(q * .9) + .021 * sin(q * 2.7 + 1)
  if (across) {
    // Each row of sheets has one of these, on its upper or its lower side.
    const slant = .34 * p + .12 * sin(p * .8), row = floor((.94 * q + slant) / 6.4 + .5), shift = .17 * sin(row * 2.3)
    q = (6.4 * (row + (shift > 0 ? .5 : -.5) - shift) - slant) / .94
    const chance = sin(floor((p + bend()) / 2.7) * 7.3) * 91
    moist = chance - floor(chance) < .2 ? 0 : ease((sin(p * .83 + 1.7 * row) + .5 * sin(p * 2.1 + row) + .3) / 1.1)
  } else {
    const line = floor((p + bend()) / 2.7 + .5)
    p = 2.7 * line - bend()
    moist = ease((sin(q * .61 + 2.1 * line) + .5 * sin(q * 1.7 + line) + .3) / 1.1)
  }
  // The shader turns by rounded numbers, whose squares make a little less than one.
  const whole = .7712 ** 2 + .6365 ** 2
  return [(.7712 * p + .6365 * q) / whole, (.7712 * q - .6365 * p) / whole, moist]
}

// Pines rooted in cracks and at the rim: x, z, height, trunk radius. The two tall ones stand
// at the edge in the photos. Where the small ones grow is an estimate.
export const rockPines = [
  [727.4, 424.8, 7.4, 0.14], [757.8, 474.6, 8.2, 0.16], [709.4, 459.4, 6.2, 0.115],
  [722.4, 446.8, 2.2, 0.035], [731.8, 433.2, 2.9, 0.045], [746.4, 472.2, 3.1, 0.05], [741.2, 478.8, 2.4, 0.04],
  [716.2, 475.6, 2.7, 0.045], [712.6, 443.4, 3.8, 0.06], [752.2, 464.4, 1.7, 0.03], [736.6, 494.2, 3.4, 0.055],
  [703.6, 464.6, 2.6, 0.04], [718.8, 455.6, 1.4, 0.026], [741.4, 488.8, 1.6, 0.028], [721.4, 463.8, 1.2, 0.024],
]
export const deadTree = { x: 720.2, z: 438.6, h: 3.7, r: 0.085 }

// Plants that people photographed on and under the rock in the summers from 2022 to 2026: kind, x, z
// and size. Their phones place them only to within some metres.
export const ledgePlants = [
  ['juniper', 726.4, 438.8, 1.1], ['juniper', 766, 463.4, 0.62], ['fern', 763.2, 455.4, 1], ['fern', 764.4, 457, 0.86],
  ['fern', 712.8, 474.6, 0.85], ['fern', 714.1, 475.8, 0.78], ['polypody', 745.2, 489.8, 0.24], ['polypody', 745.6, 489.3, 0.2],
  ['orpine', 761.9, 456.2, 0.3], ['orpine', 725.4, 476.5, 0.32], ['orpine', 713.6, 487.2, 0.28], ['seal', 703.4, 459.2, 0.38], ['seal', 703.9, 459.8, 0.42],
  ['seal', 704.3, 459.1, 0.36], ['seal', 703.1, 460, 0.4],
]

// A pole and its leaning brace stand in concrete rings filled with broken granite. A photo
// shows them beside the path. The place along it is an estimate.
export const poles = [
  { x: 697.7, z: 468.2, h: 7.6, r: 0.115 },
  { x: 695.9, z: 465.9, h: 6.2, r: 0.1, to: 0 },
]
export const ringRadius = 0.52
// Charcoal of old fires in the hollow below the top.
export const hearth = [729.6, 469.2]

// Room for the rock among the trees of the survey, and the same trees kept off the way up.
export function loversClearing(x, z) {
  if (x < 645 || x > 816 || z < 385 || z > 590) return false
  if (wayDistance(x, z) < 3 || hypot(x - poles[0].x, z - poles[0].z) < 3) return true
  if (rockPines.some(([a, b]) => hypot(a - x, b - z) < 1.5)) return true
  // Thin soil between the two upper patches carries only grass and heather.
  return bareRock.some(({ ring }, i) => outlineDistance(ring, x, z) > (i < 2 ? -6 : -1.2))
}
// From the top one looks over the woods on every side. The crowns end a few metres below eye level.
const crownTop = 37.2
export function loversTreeHeight(x, z, h, ground) {
  const far = hypot(x - summit[0], z - summit[1])
  if (far > 210) return h
  const limit = crownTop + 0.012 * far + 1.1 * sin(0.31 * x + 0.23 * z) + 0.7 * sin(0.17 * z - 0.4 * x) - ground
  const low = max(3.2, min(h, limit))
  return low + (h - low) * ease((far - 150) / 60)
}
// Birch and aspen with some pine, as in the photos from the top.
export const loversBirch = (x, z) => hypot(x - summit[0], z - summit[1]) < 105 && sin(x * 0.19 + z * 0.13) + sin(z * 0.41 - x * 0.23) > -0.75

// Blocks at the foot of the wall and along the lower edges, sunk into the turf.
export function loversBlocks() {
  const rand = dice(61118), blocks = []
  const add = (x, z, r) => {
    const block = { x, z, r, spin: 6.283 * rand(), flat: 0.46 + 0.36 * rand(), deep: 0.68 + 0.32 * rand(), cut: 0 }
    if (wayDistance(x, z) > r + 1.2 && poles.every((p) => hypot(p.x - x, p.z - z) > r + 1) && rockPines.every((p) => hypot(p[0] - x, p[1] - z) > r + 0.4))
      blocks.push(block)
  }
  for (const [x, z, r] of [[765.8, 445.6, 1.5], [769.6, 451.2, 1.1], [761.2, 437.2, 1.25], [772.8, 458.4, 0.9], [755, 430.8, 1], [748.6, 426, 0.7]]) add(x, z, r)
  const outside = (x, z) => bareRock.every(({ ring }) => outlineDistance(ring, x, z) < -0.2)
  for (let i = 0; i < 900 && blocks.length < 88; i++) {
    const { ring } = bareRock[floor(rand() ** 1.6 * bareRock.length)], k = floor(rand() * ring.length), t = rand()
    const a = ring[k], b = ring[(k + 1) % ring.length], away = 0.6 + 5 * rand() ** 2, turn = 2 * PI * rand(), r = 0.18 + 0.72 * rand() ** 2.4
    const x = a[0] + (b[0] - a[0]) * t + cos(turn) * away, z = a[1] + (b[1] - a[1]) * t + sin(turn) * away
    if (outside(x, z)) add(x, z, r)
  }
  // Stones set round the fire.
  for (let i = 0; i < 7; i++) blocks.push({ x: hearth[0] + 0.62 * cos(i * 0.9 + 0.2), z: hearth[1] + 0.62 * sin(i * 0.9 + 0.2), r: 0.15 + 0.06 * rand(), spin: 6.283 * rand(), flat: 0.6, deep: 0.5, cut: 0 })
  return blocks
}

// Lily of the valley under the birches below the wall and beside the path: x, z, size, turn.
export function lilies() {
  const rand = dice(20527), found = []
  for (const [x, z, reach, count] of [[774, 446.5, 6, 460], [765, 431, 3.6, 170], [690, 484, 3.4, 150]])
    for (let i = 0; i < count; i++) {
      const a = 2 * PI * rand(), r = reach * rand() ** 0.6, X = x + r * cos(a), Z = z + r * sin(a) * 0.8, size = 0.8 + 0.45 * rand(), turn = 2 * PI * rand()
      // They grow in drifts from creeping roots.
      if (sin(X * 1.3 + Z * 0.7) + cos(Z * 1.1 - X * 0.5) < -0.5) continue
      if (bareRock.every(({ ring }) => outlineDistance(ring, X, Z) < -0.5)) found.push([X, Z, size, turn])
    }
  return found
}

// Trunks and rings that stop a walker.
export function loversBlocked(x, z) {
  if (x < 690 || x > 762 || z < 420 || z > 500) return false
  return rockPines.some(([a, b, h, r]) => h > 2 && hypot(a - x, b - z) < r + 0.25) ||
    hypot(deadTree.x - x, deadTree.z - z) < deadTree.r + 0.25 ||
    poles.some((p) => hypot(p.x - x, p.z - z) < ringRadius + 0.24)
}
