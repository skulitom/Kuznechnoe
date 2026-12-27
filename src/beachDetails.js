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

// A strip shares its normals round the circumference but breaks cleanly
// at the next fold. Follow the section up the post and in across its top.
function bands(batch, sides) {
  const strip = [], cap = []
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides
    strip.push(i, i + sides, j + sides, i, j + sides, j)
    cap.push(i, sides, j)
  }
  return (a, b, paint) => batch.face([...a, ...b], paint, null, b.length === 1 ? cap : strip)
}

export function sandpitView(group, H, Batch, shadow) {
  const wood = new Batch(), cuts = 9, log = bands(wood, cuts), worn = new T.Color(0xbd9c72)
  for (const [i, { x, z, r, h, paint }] of pitLogs.entries()) {
    const y = H(x, z), top = y + h
    const ring = (radius, up, offset = 0) => Array.from({ length: cuts }, (_, k) => {
      const a = k * 2 * PI / cuts + i
      return [x + radius * cos(a) + offset * cos(i), up, z + radius * sin(a) + offset * sin(i)]
    })
    // Paint worn back at the bevel. The darker heartwood is slightly off centre.
    const shoulder = ring(r, top - 0.017), cut = ring(r - 0.014, top)
    const heart = ring(r * (0.54 + 0.07 * sin(i * 3.7)), top, 0.012)
    log(ring(r, y - 0.15), shoulder, paint)
    log(shoulder, cut, new T.Color(paint).lerp(worn, 0.42))
    log(cut, heart, 0xb89b76)
    log(heart, [[x, top, z]], 0x9a7d5c)
    shadow([x, z], r * 2.1, r * 2.1, 0.75)
  }
  const [x, z] = sandpit.pole, y = H(x, z), { height, shade } = sandpit
  shadow(sandpit.pole, 0.4, 0.4, 0.7)
  const sides = 16, band = bands(wood, sides)
  const ring = (r, h) => Array.from({ length: sides }, (_, k) =>
    [x + r * cos(k * 2 * PI / sides), y + height + h, z + r * sin(k * 2 * PI / sides)])
  // One continuous skin, from the buried foot up through the collar,
  // across the underside and round the folded lip to the crown.
  let last = ring(0.08, -height - 0.3)
  function turn(r, h, paint) {
    const next = ring(r, h)
    band(last, next, paint)
    last = next
  }
  turn(0.08, -height + 0.17, 0x655d52)
  turn(0.06, -height + 0.19, 0x958b79)
  turn(0.06, -0.46, 0x8b8377)
  turn(0.084, -0.46, 0x51473b)
  turn(0.084, -0.36, 0x705e4d)
  turn(0.06, -0.36, 0x938270)
  turn(0.06, 0.115, 0x736959)
  turn(0.14, 0.115, 0x574333)
  turn(0.14, 0.18, 0x825b45)
  turn(shade - 0.05, -0.09, 0x77634d)
  turn(shade - 0.05, -0.13, 0x55382b)
  turn(shade - 0.01, -0.13, 0x9b5238)
  turn(shade, -0.105, 0x5e2f25)
  turn(shade, -0.06, 0x743325)
  const crown = ring(0.14, 0.22)
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides
    const tone = new T.Color(0x8a4230).multiplyScalar(0.83 + 0.29 * sin(i * 2.1) ** 2)
    wood.face([last[i], crown[i], crown[j], last[j]], tone)
  }
  last = crown
  turn(0.14, 0.246, 0x663023)
  band(last, [[x, y + height + 0.276, z]], 0xa55a41)

  // Raised folds run out from under the crown. Every other one sits
  // over a stiffening rib, braced back to the collar on the pole.
  const strut = bands(wood, 4)
  for (let i = 0; i < 8; i++) {
    const c = cos(i * PI / 4), s = sin(i * PI / 4)
    const at = (r, h, w = 0) => [x + r * c - w * s, y + height + h, z + r * s + w * c]
    const start = at(0.13, 0.237), end = at(shade - 0.025, -0.039)
    const a = at(shade - 0.025, -0.064, 0.014), b = at(shade - 0.025, -0.064, -0.014)
    wood.face([start, at(0.13, 0.214, 0.014), a, end], 0xa5563c)
    wood.face([start, end, b, at(0.13, 0.214, -0.014)], 0x813c2b)
    wood.face([end, a, b], 0x5e2f25, null, [0, 1, 2])
    if (i % 2) continue
    const section = (r, h) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([w, v]) =>
      at(r, h + 0.015 * v, 0.017 * w))
    strut(section(0.12, 0.16), section(shade - 0.035, -0.106), 0x685440)
    strut(section(0.07, -0.41), section(0.82, 0.018), 0x8b7864)
  }
  const mesh = wood.finish(group, null, { side: T.FrontSide }, true)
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
