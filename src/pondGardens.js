import { site } from './allotmentPlan.js'

// Uphill along the road, then across into the gardens. The two seasonal
// views share the pole, the gate, the green gable and the upper landing.
const ox = 641.6,
  oz = -87.95,
  axis = 0.53,
  c = Math.cos(axis),
  s = Math.sin(axis)
export function gardenPoint(u, w) {
  return [ox + c * u - s * w, oz + s * u + c * w]
}
export function gardenMargin(x, z) {
  if (x < 600 || x > 686 || z < -121 || z > -38) return false
  const u = (x - ox) * c + (z - oz) * s,
    w = (z - oz) * c - (x - ox) * s
  return (u > -17 && u < 25 && w > 1 && w < 27) || (u > -14 && u < 21 && w < -1 && w > -22)
}

// The two small sheds behind the gate and the eastern glasshouse use
// roof estimates from the same registered footprints as the upper plots.
// Other roof positions are estimated from the two panoramas.
function plot(u, w, width, depth, turn = 0) {
  return site(...gardenPoint(u, w), width, depth, axis + turn)
}
const huts = [
  [plot(-5.21, 24.24, 2.52, 4.76, -0.18), 1.99, 1.24, 0x219461, 'green'],
  [plot(-0.7, 20.7, 3.85, 3.25, -0.14), 2.16, 0.34, 0x974f37, 'veranda'],
  [plot(5.02, 22.01, 3.12, 5.13, 1.65), 2.18, 1.03, 0x788477],
  [plot(16.32, 14.97, 3.39, 4.88, -1.11), 2.12, 1.08, 0x7d4934],
  [plot(-16.4, 16.95, 3.62, 4.89, 0.37), 1.91, 0.76, 0x6d4834],
  [plot(-5.64, -19.02, 5, 5.46, Math.PI + 0.15), 2.68, 1.51, 0xc48b45, 'hill'],
  [plot(-2.91, -10.31, 1.05, 1.38, Math.PI + 0.23), 2.23, 0.09, 0x74a88c, 'booth'],
  [plot(17.26, -9.26, 3.17, 6.14, 1.73), 1.94, 0.93, 0x93826a],
]
const greenhouses = [
  [plot(-9.05, 20.07, 2.32, 5.24, 1.15), false],
  [plot(-13.26, 14.18, 2.34, 4.27, 0.74), true],
  [plot(12.36, 23.26, 2.33, 4.16, 0.21), false],
  [plot(7.15, 11.94, 2.27, 4.51, 0.84), true],
  [plot(3.38, 17.14, 2.43, 5.3, 0.14), false],
]
const gateU = 1.62
const gate = plot(gateU, 6.44, 1.02, 0.093, 0.03)
const lines = [
  [gate.point(-0.51, 0), gardenPoint(-4.98, 5.77), gardenPoint(-13.55, 6.21), gardenPoint(-18.6, 7.91)],
  [gate.point(0.51, 0), gardenPoint(3.08, 6.19), gardenPoint(12.87, 8.39), gardenPoint(21.12, 10.23)],
  [gardenPoint(-4.43, -9.32), gardenPoint(-2.04, -9.3)],
  [gardenPoint(-0.72, -9.25), gardenPoint(6.43, -8.91), gardenPoint(11.72, -7.79)],
]
const panels = lines.flatMap((line) =>
  line.slice(1).map(([x, z], i) => {
    const [a, b] = line[i]
    return site((a + x) / 2, (b + z) / 2, Math.hypot(x - a, z - b), 0.078, Math.atan2(z - b, x - a))
  }),
)
export function gardenObstacles() {
  return [
    { ring: gate.ring, height: 1.77 },
    ...panels.map(({ ring }) => ({ ring, height: 1.36 })),
    ...huts.map(([p]) => p),
    ...greenhouses.map(([p]) => p),
  ]
}

export function hut([p, eaves, rise, paint, kind], { H, frame, rod, wood, solid, cover }) {
  const { x, z, w, d, a, ring } = p
  const ground = ring.map(([x, z]) => H(x, z))
  const floor = (kind === 'hill' ? H(x, z) - 0.25 : Math.max(...ground)) + 0.074
  const base = Math.min(...ground) - floor - 0.17
  const { local, box } = frame(x, floor, z, a)
  const l = w / 2,
    r = d / 2,
    front = -r - 0.04
  if (kind === 'aerial') {
    const top = eaves + rise + 2.24
    rod(local(0, eaves, front), local(0, top, front), 0.027, 0x4b4e4b)
    rod(local(-0.69, top - 0.4, front), local(0.69, top - 0.4, front), 0.023, 0x585958)
    for (const i of [-2, -1, 1, 2])
      rod(local(i * 0.32, top - 0.8, front), local(i * 0.32, top, front), 0.018, 0x464847)
  }
  const trim = kind === 'green' ? 0x183b57 : kind === 'hill' ? 0x784731 : 0x564734
  const roof = kind === 'veranda' ? 0x3f4038 : 0x797e79
  box(0, base / 2, 0, w - 0.039, -base, d - 0.039, 0x423b33)
  for (const sign of [-1, 1]) {
    const end = sign * r,
      edge = sign * l,
      verge = sign * (l + 0.17)
    wood.face([local(-l, 0, end), local(l, 0, end), local(l, eaves, end), local(-l, eaves, end)], paint, [
      0,
      0,
      w / 2.14,
      0,
      w / 2.14,
      1,
      0,
      1,
    ])
    wood.face([local(edge, 0, -r), local(edge, 0, r), local(edge, eaves, r), local(edge, eaves, -r)], paint, [
      0,
      0,
      d / 2.14,
      0,
      d / 2.14,
      1,
      0,
      1,
    ])
    wood.face(
      [local(-l, eaves, end), local(l, eaves, end), local(0, eaves + rise, end)],
      paint,
      [0, 1, w / 2.14, 1, l / 2.14, 1 + rise / 2.14],
      [0, 1, 2],
    )
    for (const k of [-1, 1]) {
      box(k * l, eaves / 2, end, 0.08, eaves, 0.071, trim)
      if (kind !== 'booth') {
        box(k * l, eaves + 0.022, end + sign * 0.14, 0.112, 0.119, 0.38, trim)
      }
    }
    const sheet = (t, v) => local(verge * t, eaves + rise + 0.097 - t * (rise + 0.152), v)
    const span = r + 0.24
    cover(sheet(0, -span), sheet(0, span), sheet(1, -span), roof)
    for (const t of [-span, span]) rod(sheet(0, t), sheet(1, t), 0.049, trim)
    box(verge, eaves - 0.064, 0, 0.058, 0.12, 2 * span, trim)
  }
  const green = kind === 'green'
  const door = green ? 0.24 : kind === 'booth' ? 0 : -l * 0.52
  if (kind === 'booth') box(0, 0.39, front, w, 1.13, 0.05, 0x542d23)
  else if (kind !== 'hill') {
    box(door, 0.95, front, 0.892, 1.9, 0.082, trim)
    box(door, 0.94, front - 0.05, 0.743, 1.74, 0.04, green ? 0xb2b5a0 : 0x4b3930)
    box(door - 0.274, 0.87, front - 0.089, 0.088, 0.035, 0.061, 0x302924)
  }
  if (kind === 'booth') return
  if (green) {
    box(0, 2.54, front, 0.35, 0.529, 0.09, trim)
    box(0, 2.54, front - 0.05, 0.237, 0.41, 0.025, 0x366963)
    box(-0.754, 1.16, front, 0.96, 0.64, 0.081, trim)
    for (const k of [-1, 1]) box(-0.752 + 0.21 * k, 1.16, front - 0.056, 0.394, 0.52, 0.038, 0x294567)
  } else if (kind !== 'hill') {
    const u = 0.47 * l
    box(u, 1.42, front, l * 0.94, 0.903, 0.07, 0xb2aa92)
    for (let j = -1; j <= 1; j++)
      box(u + j * l * 0.303, 1.42, front - 0.041, l * 0.274, 0.804, 0.035, 0x344241)
    if (kind === 'veranda') {
      box(u, 0.73, front, l, 0.55, 0.069, 0x625f57)
      for (const dir of [-1, 1])
        for (const x of [u - 0.46, u + 0.46])
          rod(
            local(x - 0.42, 0.73 - dir * 0.22, front - 0.041),
            local(x + 0.42, 0.73 + dir * 0.22, front - 0.041),
            0.024,
            0xc5cfbb,
          )
    }
  }
}

function greenhouse([p, arch], { H, frame, rod, glass, wood }) {
  const { x, z, w, d, a } = p,
    l = w / 2,
    r = d / 2
  const { local, box } = frame(x, H(x, z), z, a)
  const n = arch ? 10 : 2,
    count = Math.ceil(d / 0.81)
  const edge = arch ? 0.59 : 1.36
  const section = (i, v) => {
    const t = (i * Math.PI) / n
    return local(l * Math.cos(t), edge + (arch ? 1.03 : 0.63) * Math.sin(t), v)
  }
  const steel = arch ? 0x899083 : 0x9b988c
  const color = arch ? 0xd0d5c9 : 0x73847e
  for (let j = 0; j <= count; j++) {
    const v = (d * j) / count - r,
      b = v + d / count
    for (let i = 0; i < n; i++) {
      const p = section(i, v),
        q = section(i + 1, v)
      rod(p, q, 0.019, steel)
      if (j < count) glass.face([p, q, section(i + 1, b), section(i, b)], color)
      if (j === 0 || j === count) glass.face([p, q, local(0, edge, v)], color, null, [0, 1, 2])
    }
    for (const u of [-l, l]) {
      rod(local(u, -0.27, v), local(u, edge, v), 0.024, steel)
      if (j === count) continue
      glass.face([local(u, 0, v), local(u, edge, v), local(u, edge, b), local(u, 0, b)], color)
    }
  }
  for (const t of [0, n / 2, n]) rod(section(t, -r), section(t, r), 0.027, steel)
  for (const v of [-r, r]) {
    glass.face([local(-l, 0, v), local(-l, edge, v), local(l, edge, v), local(l, 0, v)], color)
    for (const k of [-1, 1]) box(k * 0.414, 0.78, v, 0.047, 1.56, 0.051, steel)
    box(0, 1.55, v, 0.865, 0.045, 0.048, steel)
  }
  for (const u of [-l, l]) {
    wood.face(
      [local(u, -0.62, -r), local(u, 0.17, -r), local(u, 0.17, r), local(u, -0.62, r)],
      0x675343,
      [0, 0, 0.34, 0, 0.34, 2, 0, 2],
    )
    box(0.6 * u, 0.22, 0, w * 0.287, 0.39, d, 0x57432c)
  }
}

function gardenFence({ frame, H, rod, mesh, tops, wood }) {
  const { local, box } = frame(gate.x, H(gate.x, gate.z), gate.z, gate.a)
  const rust = 0x403b32
  for (const sign of [-1, 1]) {
    const side = sign * 0.506
    box(side, 0.778, 0, 0.077, 1.97, 0.094, rust)
    box(0, 0.85 + sign * 0.77, -0.031, 1.023, 0.066, 0.031, rust)
    box(-0.46, 0.85 + sign * 0.61, -0.06, 0.134, 0.053, 0.039, 0x675649)
  }
  tops.face(
    [local(-0.58, 1.77, -0.07), local(-0.58, 1.77, 0.07), local(0.58, 1.77, 0.07), local(0.58, 1.77, -0.07)],
    rust,
  )
  wood.face(
    [local(-0.49, 0.024, 0), local(0.49, 0.024, 0), local(0.49, 1.73, 0), local(-0.49, 1.73, 0)],
    0x282823,
    [0, 0, 0.56, 0, 0.56, 1, 0, 1],
  )
  box(0.449, 0.86, -0.04, 0.053, 1.57, 0.042, 0x483a2f)
  box(0.48, 0.92, -0.052, 0.173, 0.068, 0.11, 0x928476)
  box(0.421, 0.859, -0.113, 0.048, 0.123, 0.048, 0x4c4838)
  for (const p of panels) {
    const n = Math.ceil(p.w / 2.05)
    const leg = (u, h) => {
      const [x, z] = p.point(u, 0)
      return frame(x, H(x, z), z, p.a).local(0, h, 0)
    }
    const up = (j) => 1.356 + Math.cos(j * 9.74 + p.x) * 0.063
    for (let j = 0; j <= n; j++) {
      const u = (j * p.w) / n - p.w / 2,
        v = u + p.w / n,
        h = up(j)
      rod(leg(u, -0.21), leg(u, h + 0.17), 0.029, rust)
      if (j === n) continue
      const high = leg(u, h),
        end = leg(v, up(j + 1))
      rod(high, end, 0.009, 0x564535)
      mesh.face([leg(u, -0.09), high, end, leg(v, -0.09)], 0x624938, [
        0,
        0,
        0,
        2.68,
        (p.w * 1.98) / n,
        2.68,
        (p.w * 1.98) / n,
        0,
      ])
    }
  }
}

export function pondGardens(options) {
  const { frame, rod, strip, turnoff, H, plants } = options
  let seed = 61
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  // The side track runs uphill beside the mesh. Only a worn foot
  // passage crosses the grassy verge from the landing to the gate.
  strip(
    turnoff,
    [gardenPoint(2.48, 0.81), gardenPoint(5.26, 2.31), gardenPoint(9.34, 3.55), gardenPoint(15.32, 4.76)],
    2.72,
    0.063,
    0xbcae9a,
    8.61,
  )
  for (const h of huts) hut(h, options)
  for (const g of greenhouses) greenhouse(g, options)
  gardenFence(options)
  // Kitchen garden. The patchy dark back of the mesh has boards of
  // different lengths, then a row of bare whips and raised beds.
  for (let i = 0; i < 37; i++) {
    const [x, z] = gardenPoint(-0.28 - 0.16 * i, 8.23 - 0.017 * i)
    const height = 0.63 + rand() * 0.34
    frame(x, H(x, z), z, axis).box(0, height / 2, 0, 0.144, height, 0.048, i % 2 ? 0x463829 : 0x62503c)
  }
  for (let i = 0; i < 4; i++) {
    const [x, z] = gardenPoint(-3.07, 9.75 + i * 1.47)
    const { box } = frame(x, H(x, z), z, axis)
    for (const sign of [-1, 1]) {
      box(0, 0.085, sign * 0.46, 2.89, 0.194, 0.049, 0x76634f)
      box(sign * 1.42, 0.085, 0, 0.047, 0.201, 0.91, 0x695745)
    }
  }
  for (const [u, w, h, k] of [
    [21, 17, 14, -2],
    [10.29, 18.9, 13, -1],
    [21.43, 14.14, 12, 1],
    [21.42, 12.43, 13, -3],
    [3.51, 14, 7.6, 2],
    [-3.89, 8.02, 4.52, 3],
    [7.86, -12.3, 11, 3],
    [-8.46, -23, 14, -1],
    [-11.4, -18.4, 10, 1],
    [0.22, -19.6, 11, -2],
  ])
    plants.trees.push([...gardenPoint(u, w), h, k])
  const crowded = (x, z) =>
    huts.some(([p]) => p.contains(x, z, 0.62)) || greenhouses.some(([p]) => p.contains(x, z, 0.31))
  for (let j = 0; j < 85; j++) {
    const u = 24 * rand() - 17,
      w = 25.87 + rand() * 13
    const [x, z] = gardenPoint(u, w)
    if (!crowded(x, z)) plants.trees.push([x, z, rand() * 5 + 5, j % 3 ? -2 : 1])
  }
  // A worn footpath splits the taller plants immediately below the hut.
  for (let j = 0; j < 150; j++) {
    const u = -1.69 + rand() * 1.79,
      w = 1.75 + rand() * 0.47
    const [x, z] = gardenPoint(u, w)
    const y = H(x, z)
    plants.meadow.push(x, y, z, 0.37 + rand() * 0.52)
    if (j % 9 === 0) plants.shrubs.push(x, y - 0.11, z, 0.48 + rand() * 0.27, 7, 0.55, rand(), rand())
  }
  for (let i = 0; i < 850; i++) {
    const hill = i % 3 === 0,
      lower = !hill && i % 4 === 1
    const u = hill ? rand() * 23 - 12 : lower ? -rand() * 14 - 3 : rand() * 22 - 10
    const w = hill ? -3.44 - rand() * 12.54 : lower ? 5.13 + rand() * 2.88 : 6.82 + rand() * 13
    const [x, z] = gardenPoint(u, w)
    if (crowded(x, z) || (hill && w > -10 && Math.abs(u + 2.85) < 1.67)) continue
    const y = H(x, z)
    plants.meadow.push(x, y - 0.026, z, 0.32 + rand() * 0.64)
    if (lower || hill || (i % 11 === 0 && (u < -7 || u > -0.23))) {
      let h = hill ? 0.92 + rand() * 2.72 : lower ? 1.11 + rand() * 3 : 0.58 + rand() * 1.39
      if (lower) h = Math.min(h, Math.max(0.28, (w - 4.56 - Math.max(0, -u - 10) * 0.06) * 1.06))
      plants.shrubs.push(x, y - 0.14, z, h, 4 + (i % 4), rand() * 0.62, rand(), rand())
      if (lower && i % 13 === 1) {
        const { local } = frame(x, y, z, axis)
        for (const t of [-0.22, 0.22]) rod(local(0, 0, 0), local(t, h * 0.71, rand() * 0.34), 0.012, 0x544637)
      }
    }
  }
  for (let i = 0; i < 168; i++) {
    const w = 2.42 + rand() * 3.54
    const u = 0.45 + rand() * Math.min(4.95, (w - 1.21) * 1.33)
    const [x, z] = gardenPoint(u, w)
    const path = Math.abs(u - gateU) < 0.39
    plants.meadow.push(x, H(x, z) - 0.026, z, path ? 0.074 : 0.14 + rand() * 0.28)
  }
  // Young growth in the kitchen gardens breaks up the line of gables.
  for (let i = 0; i < 75; i++) {
    const u = -9.2 + 21 * rand(), w = 8.15 + rand() * 8.18
    const [x, z] = gardenPoint(u, w)
    if (crowded(x, z) || (u < -1.1 && u > -4.93 && w < 14.8)) continue
    const h = u > 4.85 ? 0.77 + rand() * 1.36 : 2.29 + rand() * 2.4
    plants.shrubs.push(x, H(x, z) - 0.08, z, h, 4 + i % 4, rand() * 0.51, rand() * 0.53, rand())
  }
}
