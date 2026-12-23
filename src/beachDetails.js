import * as T from 'three'

// Small things on the sand and the wood at its western end. The sandpit with its round
// shade and the blocks at the gate follow street views of September 2025, the wood photos
// of 2024, and the bathing hole in the ice a photo of February 2025. Distances between
// them are measured from two panoramas. Sizes and single trees are estimates.
const { sin, cos, PI, hypot, floor } = Math
const paints = [0x6b503b, 0x74403a, 0x566a50, 0x86694a]

export const sandpit = { at: [-808, -1534.5], reach: 1.85, pole: [-807.5, -1534.8], shade: 1.2, height: 2.16 }
// Short painted logs stand in a ring with two gaps to walk in.
export const pitLogs = Array.from({ length: 30 }, (_, i) => {
  const a = (i / 30) * 2 * PI, out = sandpit.reach + 0.05 * sin(5 * i)
  return { x: sandpit.at[0] + out * cos(a), z: sandpit.at[1] + out * sin(a), r: 0.115 + 0.018 * sin(3.7 * i), h: 0.3 + 0.07 * sin(2.3 * i), paint: paints[(i * 7) % 4] }
}).filter((_, i) => i % 15 > 2)

export const iceHole = { at: [-811.5, -1497.4], angle: 0.12, length: 6.4, width: 2.1, bank: 0.75 }
export function detailObstacles(rect) {
  for (const { x, z, r, h } of pitLogs) rect([x, z], 0, r * 2, r * 2, h, false)
  rect(sandpit.pole, 0, 0.16, 0.16, undefined, false)
  rect(iceHole.at, iceHole.angle, iceHole.length, iceHole.width, undefined, true)
}

export function sandpitView(group, H, Batch, shadow) {
  const wood = new Batch(), sides = 9
  const post = (x, z, r, from, to, paint, top) => {
    const point = (k, y, s = 1) => [x + s * r * cos((k / sides) * 2 * PI), y, z + s * r * sin((k / sides) * 2 * PI)]
    for (let k = 0; k < sides; k++) {
      wood.face([point(k, from), point(k + 1, from), point(k + 1, to), point(k, to)], paint)
      wood.face([point(k, to), point(k + 1, to), [x, to + 0.004, z]], top, null, [0, 2, 1])
    }
  }
  for (const { x, z, r, h, paint } of pitLogs) {
    const y = H(x, z)
    post(x, z, r, y - 0.15, y + h, paint, 0x9a8262)
    shadow([x, z], r * 2.1, r * 2.1, 0.75)
  }
  const [x, z] = sandpit.pole, y = H(x, z), { height, shade } = sandpit
  shadow(sandpit.pole, 0.4, 0.4, 0.7)
  post(x, z, 0.06, y - 0.3, y + height, 0x8b8377, 0x8b8377)
  // The round top: a low cone with a turned-down rim, brown-red and faded in patches.
  const ring = (k, r, up) => [x + r * cos((k / 14) * 2 * PI), y + height + up, z + r * sin((k / 14) * 2 * PI)]
  for (let k = 0; k < 14; k++) {
    const tone = new T.Color(0x7d3b2c).multiplyScalar(0.86 + 0.2 * sin(k * 2.1) ** 2)
    wood.face([ring(k, 0.07, 0.24), ring(k + 1, 0.07, 0.24), ring(k + 1, shade, -0.06), ring(k, shade, -0.06)], tone, null, [0, 2, 1, 0, 3, 2])
    wood.face([ring(k, shade, -0.06), ring(k + 1, shade, -0.06), ring(k + 1, shade - 0.02, -0.13), ring(k, shade - 0.02, -0.13)], 0x5e2f25, null, [0, 2, 1, 0, 3, 2])
    wood.face([ring(k, shade - 0.02, -0.08), ring(k + 1, shade - 0.02, -0.08), ring(k + 1, 0.07, 0.16), ring(k, 0.07, 0.16)], 0x6f5d48, null, [0, 2, 1, 0, 3, 2])
    if (k % 7 === 0) for (const s of [0.5, 1]) wood.face([ring(k, 0.05, -0.42), ring(k, shade * 0.62 * s, 0), ring(k + 0.12, shade * 0.62 * s, 0), ring(k + 0.4, 0.05, -0.42)], 0x7d7264)
  }
  const mesh = wood.finish(group, null, {}, true)
  mesh.name = 'sandpit'
}

// A long hole sawn in the ice for winter swimmers, with the snow thrown up along its sides.
export function iceHoleView(group, level, Batch) {
  const { at: [x, z], angle, length, width, bank } = iceHole, c = cos(angle), s = sin(angle)
  const place = (u, y, v) => [x + c * u - s * v, level + y, z + s * u + c * v]
  const water = new Batch(), snow = new Batch()
  const a = length / 2, b = width / 2
  water.face([place(-a, 0.012, -b), place(a, 0.012, -b), place(a, 0.012, b), place(-a, 0.012, b)], 0x0b1a20, null, [0, 2, 1, 0, 3, 2])
  water.finish(group)
  // Around the rim: the sawn edge, the crest of the bank and its foot on the ice.
  const rim = [], round = 2 * (length + width), count = 64
  for (let i = 0; i <= count; i++) {
    let t = ((i % count) / count) * round, u, v
    if (t < length) (u = t - a), (v = -b)
    else if ((t -= length) < width) (u = a), (v = t - b)
    else if ((t -= width) < length) (u = a - t), (v = b)
    else (u = -a), (v = b - (t - length))
    const h = 0.17 + 0.09 * sin(i * 1.7) + 0.07 * sin(i * 3.9 + 1), far = bank * (0.85 + 0.22 * sin(i * 2.3)), l = hypot(u / a, v / b) || 1
    const push = (d) => [u + (d * u) / a / l * 1.3, v + (d * v) / b / l * 1.3]
    rim.push([[u, 0.005, v], [push(0.1)[0], 0.09, push(0.1)[1]], [push(far * 0.45)[0], h, push(far * 0.45)[1]], [push(far)[0], 0.002, push(far)[1]]].map((p) => place(...p)))
  }
  for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++)
    snow.face([rim[i][k], rim[i + 1][k], rim[i + 1][k + 1], rim[i][k + 1]], k ? 0xe3e9f1 : 0xb9c9d6, null, [0, 1, 2, 0, 2, 3])
  snow.finish(group)
}

// The tall mixed wood comes down to the sand and the water west of the beach.
export function westWood(plants, H, roads, keepOff) {
  let seed = 662117
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const shore = [[-848.5, -1514.6], [-869.7, -1515.4], [-893.8, -1518.5], [-923.9, -1528.2]]
  const edge = (x) => {
    for (let i = 1; i < shore.length; i++) if (x >= shore[i][0]) {
      const [a, b] = shore[i - 1], [u, v] = shore[i]
      return b + ((v - b) * (x - a)) / (u - a)
    }
    return shore.at(-1)[1]
  }
  const stems = []
  for (let i = 0; i < 1500 && stems.length < 96; i++) {
    const x = -848 - 72 * rand(), deep = 1.2 + 17 * rand() ** 1.25, z = edge(Math.min(-848.5, x)) - deep, chance = rand(), size = rand(), kind = floor(rand() * 4)
    if (stems.some(([a, b]) => hypot(a - x, b - z) < (deep < 5 ? 1.5 : 2.1)) || roads.blocked(x, z, null, 1.9) || keepOff(x, z)) continue
    stems.push([x, z])
    const front = deep < 4.5
    // Birch and alder lean over the water, with pines and a few spruces behind them.
    if (front && chance < 0.62) plants.trees.push([x, z, 6.5 + 6.5 * size, chance < 0.4 ? kind % 2 : 2, -0.05])
    else if (chance < 0.7) plants.trees.push([x, z, 13 + 6.5 * size, -4, -0.05])
    else if (chance < 0.88) plants.trees.push([x, z, 11 + 7 * size, kind % 2, -0.05])
    else plants.trees.push([x, z, 8 + 9 * size, -1 - (kind % 3), -0.05])
  }
  // Low growth: pale willow at the corner of the sand, then alder shoots, sedge and ferns.
  for (let i = 0; i < 150; i++) {
    const x = -848.6 - 74 * rand(), deep = 0.3 + 5.5 * rand() ** 1.6, z = edge(x) - deep, h = 0.7 + 1.5 * rand() * (deep < 2 ? 1 : 0.7), a = rand(), b = rand(), c = rand()
    if (roads.blocked(x, z, null, 1.2) || keepOff(x, z)) continue
    plants.shrubs.push(x, H(x, z) - 0.06, z, h, 4 + floor(4 * a), a, b, c)
  }
  for (const [dx, dz, h] of [[-0.6, -0.9, 2.5], [-2, -0.6, 2.1], [-1.4, -2.2, 2.9], [-3.4, -1.3, 1.8]])
    plants.shrubs.push(-848.4 + dx, H(-848.4 + dx, -1514.6 + dz) - 0.08, -1514.6 + dz, h, 5, 0.86, 0.7 + 0.1 * dx, 0.5)
  for (let i = 0; i < 900; i++) {
    const x = -849 - 74 * rand(), z = edge(x) - 0.15 - 3.2 * rand() ** 1.7, h = 0.24 + 0.42 * rand()
    if (!roads.blocked(x, z, null, 0.4) && !keepOff(x, z)) plants.grass.push(x, H(x, z) - 0.04, z, h)
  }
}
