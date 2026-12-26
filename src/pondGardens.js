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
  if (x < 584 || x > 692 || z < -146 || z > -38) return false
  const u = (x - ox) * c + (z - oz) * s,
    w = (z - oz) * c - (x - ox) * s
  return (u > -17 && u < 25 && w > 1 && w < 27) || (u > -36 && u < 27 && w < -1 && w > -44)
}

// The two small sheds behind the gate and the eastern glasshouse use
// roof estimates from the same registered footprints as the upper plots.
// Other roof positions are estimated from the two panoramas.
function plot(u, w, width, depth, turn = 0) {
  return site(...gardenPoint(u, w), width, depth, axis + turn)
}
// Where something stands in the panorama of January 2017: its compass heading and
// distance from the camera on the landing. Distances are estimates.
export const landingEye = [639.12, -85.59]
const seen = (heading, d) => {
  const a = heading * Math.PI / 180
  return [landingEye[0] + d * Math.sin(a), landingEye[1] - d * Math.cos(a)]
}
// The pole down the slope, and the one with a leaning second leg across the road.
export const poleAhead = seen(295.7, 18.6)
export const bracedPole = seen(70.2, 11.6)
const plotAt = (heading, d, width, depth, turn = 0) => site(...seen(heading, d), width, depth, axis + turn)
export const huts = [
  [plot(-5.21, 24.24, 2.42, 4.76, 0.05), 1.99, 1.24, 0x219461, 'green'],
  [plot(-0.7, 20.7, 3.85, 3.25, -0.14), 2.16, 0.34, 0x5d4636, 'veranda'],
  [plotAt(189.8, 35, 4.1, 4.8, -0.2), 2.6, 1.4, 0xa49e92, 'shed'],
  [plotAt(195.4, 31.5, 4.2, 4.9, 0.25), 2.6, 1.45, 0x9b958a, 'shed'],
  [plotAt(202.6, 29.5, 4, 4.6, 0.1), 2.5, 1.3, 0x98927f, 'shed'],
  [plotAt(177, 28.5, 2.7, 3.9, 0.25), 2.25, 1.2, 0x74a89d, 'shed'],
  [plot(16.32, 14.97, 3.7, 4.88, 0.3), 1.75, 1.3, 0x6a3128, 'shed'],
  [plotAt(258.5, 38, 3.4, 4.6, 0.37), 1.6, 0.6, 0x5a4a3e, 'shed'],
  [plot(-5.64, -19.02, 5, 5.46, Math.PI + 0.15), 2.68, 1.51, 0xc48b45, 'hill'],
  [plot(-2.91, -10.31, 1.05, 1.38, Math.PI + 0.23), 2.23, 0.09, 0x74a88c, 'booth'],
  // Leaning sheds along the brow, and the long grey store behind the poles.
  [plotAt(33.4, 14.2, 2, 2.1, 0.2), 1.66, 0.24, 0x5b4738, 'brow'],
  [plotAt(78, 34.5, 2.7, 6.4, 0.5), 1.9, 0.62, 0x8c887e, 'shed'],
]
const greenhouses = [
  [plot(-9.05, 20.07, 2.32, 5.24, 1.15), false],
  [plotAt(250.5, 18.6, 2.34, 4.8, 2.2), true],
  [plot(12.36, 23.26, 2.33, 4.16, 0.21), false],
]
const gateU = 1.62
const gate = plot(gateU, 6.44, 1.02, 0.093, 0.03)
const lines = [
  [gate.point(-0.51, 0), gardenPoint(-4.98, 5.77), gardenPoint(-13.55, 6.21), gardenPoint(-18.6, 7.91)],
  [gate.point(0.51, 0), gardenPoint(3.08, 6.19), gardenPoint(12.87, 8.39), gardenPoint(21.12, 10.23)],
]
const panels = lines.flatMap((line) =>
  line.slice(1).map(([x, z], i) => {
    const [a, b] = line[i]
    return site((a + x) / 2, (b + z) / 2, Math.hypot(x - a, z - b), 0.078, Math.atan2(z - b, x - a))
  }),
)

// Tall pines along the crest and behind the plots: x, z, height, trunk radius, form.
const crest = { clear: 0.26, spread: 0.21 }, yard = { clear: 0.46, spread: 0.19 }
export const knollPines = [
  [2, 34, 9.4, 0.15, crest], [5.5, 32.5, 10.2, 0.16, crest], [7.6, 36, 9, 0.13, crest],
  [17, 29, 10.6, 0.16, { clear: 0.24, spread: 0.17 }], [26.5, 27.5, 11.4, 0.18, crest], [33, 25.6, 12.2, 0.19, crest],
  [37.4, 27.4, 12.8, 0.2, crest], [42.6, 26.2, 12.3, 0.19, crest], [46, 29.4, 11.8, 0.17, crest],
  [48.8, 24.2, 13.1, 0.21, { clear: 0.42, spread: 0.2 }], [51.6, 28.6, 8.6, 0.13, crest],
  // The far end of the brow, down towards the pond.
  [321, 44, 8.6, 0.14, crest], [327.6, 38, 10.4, 0.17, crest], [331, 34, 12.4, 0.2, { clear: 0.2, spread: 0.24 }], [334.8, 36.5, 12.8, 0.2, crest], [339, 41, 9.6, 0.15, crest],
  [83.2, 49, 11.4, 0.19, crest], [87, 48, 9.6, 0.15, crest],
  // Beyond the roofs, standing apart against the sky.
  [129.7, 76, 14.2, 0.2, { clear: 0.62, spread: 0.13 }], [143, 56, 14.6, 0.23, { clear: 0.3, spread: 0.19 }],
  [165, 37, 20.6, 0.29, { clear: 0.32, spread: 0.15 }], [179.8, 43, 17.6, 0.24, { clear: 0.5, spread: 0.16 }],
  [188, 50, 13, 0.2, yard], [191.5, 53, 12.4, 0.19, yard], [197.5, 55, 16, 0.24, yard], [202.5, 56, 15.6, 0.23, yard],
  [213, 60, 13.4, 0.2, yard], [246, 58, 12.6, 0.19, yard],
].map(([heading, d, ...tree]) => [...seen(heading, d), ...tree])

// Old apple trees over the fence and two thin birches by the rail.
export const gardenTrees = [
  [192, 11.2, 3.5, 0.075, { lime: 0, clear: 0.24, spread: 0.95 }],
  [202, 13.6, 3.7, 0.08, { lime: 0, clear: 0.26, spread: 0.9 }],
  [184, 17.8, 3.4, 0.07, { lime: 0, clear: 0.25, spread: 0.9 }],
  [214, 27, 8.6, 0.12, { lime: 0, clear: 0.3, spread: 0.4, bark: 0x8f897c }],
  [170.5, 40, 13, 0.14, { lime: 0, clear: 0.36, spread: 0.34, bark: 0x9a9486 }],
  [153, 52, 12, 0.13, { lime: 0, clear: 0.34, spread: 0.36, bark: 0x9a9486 }],
  [208, 47, 14, 0.15, { lime: 0, clear: 0.36, spread: 0.36, bark: 0x9a9486 }],
].map(([heading, d, ...tree]) => [...seen(heading, d), ...tree])

// Thin alders and birches over the whole bank, thickest below the brow.
export const knollSaplings = []
{
  let seed = 2017
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  for (let i = 0; i < 520; i++) {
    const u = -31 + 45 * rand(), w = -5.8 - 15 * rand()
    const [x, z] = gardenPoint(u, w), size = 1.9 + 3.4 * rand() * (w < -9 ? 1 : 0.72), pale = rand() < 0.22
    if (huts.some(([p]) => p.contains(x, z, 0.7))) continue
    knollSaplings.push([x, z, size, pale])
  }
  knollSaplings.push([...seen(228, 5.9), 5.7, true], [...seen(260, 7.2), 6.6, false], [...seen(296, 9.5), 3.4, false], [...seen(284, 8.2), 4.2, false])
}

// Scrub below the walkway and along the lower fence, open in front of the gate. It grows
// tallest down towards the pond.
export const bankBushes = []
{
  let seed = 1701
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  const plant = (x, z, h) => {
    if (!huts.some(([p]) => p.contains(x, z, 0.6)) && !greenhouses.some(([p]) => p.contains(x, z, 0.5))) bankBushes.push([x, z, h])
  }
  for (let i = 0; i < 46; i++) {
    const u = -3.4 - 13 * rand(), w = 4.1 + 1.9 * rand() + (u < -9 ? 1.6 * rand() : 0)
    plant(...gardenPoint(u, w), 0.8 + (0.5 + 0.11 * Math.max(0, -u - 3)) * rand())
  }
  for (let i = 0; i < 74; i++) plant(...seen(259 + 29 * rand(), 13 + 21 * rand()), 1.7 + 2.3 * rand())
  for (let i = 0; i < 18; i++) plant(...gardenPoint(3 + 14 * rand(), 7.6 + 2.6 * rand()), 0.7 + 0.7 * rand())
  for (let i = 0; i < 18; i++) plant(...gardenPoint(-24 + 38 * rand(), -5.4 - 3 * rand()), 0.7 + 0.9 * rand())
}

// Ice-worn ledges and boulders that show through the snow on the bank:
// x, z, half length, half height, turn, tint, lift.
export const knollRocks = [
  [350, 15.5, 1.7, 0.42, 0.4], [357, 17.4, 2.1, 0.5, 0.2], [4, 15.2, 1.5, 0.5, 0.7], [9.5, 17, 1.9, 0.46, 0.3], [12.6, 12.8, 1.1, 0.36, 1.1],
  [22, 15.6, 1.5, 0.52, 0.5], [27, 17.8, 1.9, 0.55, 0.1], [31, 13.4, 1.2, 0.4, 0.9], [36, 16.2, 1.9, 0.6, 0.4], [41, 18.8, 2.3, 0.7, 0.2],
  [44.5, 14.4, 1.4, 0.44, 0.8], [49, 17.6, 1.8, 0.56, 0.3], [343, 17.8, 1.4, 0.4, 0.6],
].map(([heading, d, w, h, turn], i) => [...seen(heading, d), w * 1.15, h * 1.05, turn, [0x7c776c, 0x6d695f, 0x878175][i % 3], -0.3 - 0.45 * h])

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
  const plain = kind === 'shed' || kind === 'brow'
  const floor = (kind === 'hill' || kind === 'brow' ? H(x, z) - 0.25 : Math.max(...ground)) + 0.074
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
  const roof = kind === 'veranda' ? 0x3f4038 : plain ? 0x8f9592 : 0x797e79
  // Keep the two roof sheets at the heights seen from the garden steps. Carry
  // the boards all the way to the lining, especially under the steep green gable.
  const ridge = eaves + rise + .097, pitch = (rise + .152) / (l + .17)
  const peak = ridge - .035, shoulder = peak - pitch * l
  box(0, base / 2, 0, w - 0.039, -base, d - 0.039, 0x423b33)
  for (const sign of [-1, 1]) {
    const end = sign * r,
      edge = sign * l,
      verge = sign * (l + 0.17)
    wood.face([local(-l, 0, end), local(l, 0, end), local(l, shoulder, end), local(-l, shoulder, end)], paint, [
      0,
      0,
      w / 2.14,
      0,
      w / 2.14,
      .98,
      0,
      .98,
    ])
    wood.face([local(edge, 0, -r), local(edge, 0, r), local(edge, shoulder, r), local(edge, shoulder, -r)], paint, [
      0,
      0,
      d / 2.14,
      0,
      d / 2.14,
      .98,
      0,
      .98,
    ])
    wood.face(
      [local(-l, shoulder, end), local(l, shoulder, end), local(0, peak, end)],
      paint,
      [0, .18, w / 2.14, .18, l / 2.14, .18 + Math.min(.8, (peak - shoulder) / 2.14)],
      [0, 1, 2],
    )
    for (const k of [-1, 1]) {
      box(k * l, shoulder / 2, end, 0.08, shoulder, 0.071, trim)
      if (kind !== 'booth') {
        box(k * l, shoulder - .085, end + sign * .14, .112, .119, .38, trim)
      }
    }
    const sheet = (t, v, drop = 0) => local(verge * t, ridge - t * (rise + .152) - drop, v)
    const span = r + 0.24
    cover(sheet(0, -span), sheet(0, span), sheet(1, -span), roof)
    solid.face([sheet(0, -span, .035), sheet(0, span, .035), sheet(1, span, .035), sheet(1, -span, .035)], 0x4a4036)
    for (const t of [-span, span]) rod(sheet(0, t), sheet(1, t), 0.049, trim)
    box(verge, eaves - 0.064, 0, 0.058, 0.12, 2 * span, trim)
  }
  const green = kind === 'green'
  const door = green ? 0.24 : kind === 'booth' ? 0 : -l * 0.52
  if (kind === 'booth') box(0, 0.39, front, w, 1.13, 0.05, 0x542d23)
  else if (kind !== 'hill') {
    // On the low sheds the old full-height door used to come through the roof.
    // The planks, hinge straps and the latch are estimates.
    const head = Math.min(1.9, peak - pitch * (Math.abs(door) + .446) - .04)
    box(door, head / 2, front, .892, head, .082, trim)
    box(door, head / 2 - .01, front - .05, .74, head - .16, .023, green ? 0x777c73 : 0x42352b)
    const board = (x, y) => local(door + x, y, front - .067)
    wood.face([board(-.37, .07), board(.37, .07), board(.37, head - .09), board(-.37, head - .09)],
      green ? 0xb8bfb5 : 0x655140, [0, 0, .3125, 0, .3125, .92, 0, .92])
    box(door, .055, front - .06, .78, .045, .085, trim)
    for (const y of [.29, head - .32]) {
      box(door + .255, y, front - .077, .279, .045, .024, 0x443d36)
      box(door + .384, y, front - .063, .04, .129, .065, 0x524d46)
    }
    box(door - .274, head * .46, front - .089, .088, .035, .061, 0x302924)
  }
  if (kind === 'booth') return
  if (green) {
    box(0, 2.54, front, 0.35, 0.529, 0.09, trim)
    box(0, 2.54, front - 0.05, 0.237, 0.41, 0.025, 0x366963)
    box(0, 2.278, front - .049, .391, .038, .12, trim)
    box(-0.754, 1.16, front, 0.96, 0.64, 0.081, trim)
    for (const k of [-1, 1]) box(-0.752 + 0.21 * k, 1.16, front - 0.056, 0.394, 0.52, 0.038, 0x294567)
    box(-.754, .855, front - .051, 1.014, .044, .156, trim)
  } else if (kind !== 'hill' && !plain) {
    const u = 0.47 * l
    box(u, 1.42, front, l * 0.94, 0.903, 0.07, 0xb2aa92)
    for (let j = -1; j <= 1; j++)
      box(u + j * l * 0.303, 1.42, front - 0.041, l * 0.274, 0.804, 0.035, 0x344241)
    box(u, .984, front - .051, l * .97, .044, .15, 0xb2aa92)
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

function greenhouse([p, arch], { H, frame, rod, glass: panes, solid, wood }) {
  // The hoop is covered with white film, the others are glazed.
  const glass = arch ? solid : panes
  const { x, z, w, d, a } = p,
    l = w / 2,
    r = d / 2
  const { local, box, on, laid } = frame(x, H(x, z), z, a)
  const n = arch ? 10 : 2,
    count = Math.ceil(d / 0.81)
  const edge = arch ? 0.59 : 1.36
  const section = (i, v) => {
    const t = (i * Math.PI) / n
    return local(l * Math.cos(t), edge + (arch ? 1.03 : 0.63) * Math.sin(t), v)
  }
  const steel = arch ? 0x899083 : 0x9b988c
  const color = arch ? 0xd8dbd6 : 0x73847e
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
      rod(on(u, -0.27, v), local(u, edge, v), 0.024, steel)
      if (j === count) continue
      glass.face([local(u, 0.17, v), local(u, edge, v), local(u, edge, b), local(u, 0.17, b)], color)
    }
  }
  for (const t of [0, n / 2, n]) rod(section(t, -r), section(t, r), 0.027, steel)
  for (const v of [-r, r]) {
    glass.face([on(-l, -0.05, v), local(-l, edge, v), local(l, edge, v), on(l, -0.05, v)], color)
    for (const k of [-1, 1]) rod(on(k * 0.414, -0.1, v), local(k * 0.414, 1.56, v), 0.025, steel)
    box(0, 1.55, v, 0.865, 0.045, 0.048, steel)
  }
  for (const u of [-l, l]) {
    // The end board reaches the ground, or keeps its straight edge where the ground is higher.
    const foot = v => { const p = on(u, -0.1, v); p.y = Math.min(p.y, local(u, 0.17, v).y); return p }
    wood.face(
      [foot(-r), local(u, 0.17, -r), local(u, 0.17, r), foot(r)],
      0x675343,
      [0, 0, 0.34, 0, 0.34, 2, 0, 2],
    )
    laid(0.53 * u, 0.1, 0, w * 0.22, 0.39, d - 0.06, 0x57432c)
  }
}

// A sheet-iron door in a timber frame, red with rust, and old netting on leaning posts.
function gardenFence({ frame, H, rod, mesh, tops, wood, solid }) {
  const { local, box } = frame(gate.x, H(gate.x, gate.z), gate.z, gate.a)
  const rust = 0x47291f, grey = 0x6d6254
  solid.face([local(-0.46, 0.05, 0), local(0.46, 0.03, 0), local(0.46, 1.72, 0), local(-0.46, 1.75, 0)], rust)
  // Sheet joints, the frame of the door and its brace on the outside.
  for (const [h, tone] of [[0.6, 0x3a221d], [1.18, 0x57332a]]) box(0, h, 0, 0.92, 0.014, 0.012, tone)
  for (const h of [0.09, 1.7]) box(0, h, -0.026, 0.94, 0.075, 0.04, 0x3f2a22)
  for (const u of [-0.44, 0.44]) box(u, 0.89, -0.026, 0.06, 1.68, 0.04, 0x43302a)
  rod(local(-0.4, 1.6, -0.035), local(0.38, 0.2, -0.035), 0.026, 0x3a2720)
  box(0.36, 0.92, -0.06, 0.13, 0.05, 0.05, 0x8d8377)
  box(-0.44, 1.33, -0.05, 0.16, 0.05, 0.03, 0x574f47)
  box(-0.44, 0.42, -0.05, 0.16, 0.05, 0.03, 0x574f47)
  tops.face([local(-0.5, 1.765, -0.05), local(-0.5, 1.765, 0.05), local(0.5, 1.745, 0.05), local(0.5, 1.745, -0.05)], 0x584a3f)
  // One thin post, one thick one, and a spare board propped against it.
  rod(local(-0.535, -0.3, 0.02), local(-0.52, 1.62, 0.02), 0.045, 0x574c41)
  rod(local(0.56, -0.3, 0.03), local(0.545, 1.72, 0.03), 0.075, grey)
  for (const [u, lean, h, w] of [[0.68, 0.1, 1.58, 0.13], [0.8, 0.16, 1.44, 0.11]])
    wood.face([local(u, -0.05, -0.02), local(u + w, -0.05, -0.02), local(u + w + lean, h - 0.05, 0.05), local(u + lean, h, 0.05)], 0x746a5c, [0, 0, 0.06, 0, 0.06, 0.7, 0, 0.7])
  for (const p of panels) {
    const n = Math.ceil(p.w / 2.05)
    // The whole run leans a little, one post more than the next.
    const leg = (u, h, j) => {
      const [x, z] = p.point(u, 0)
      return frame(x, H(x, z), z, p.a).local(0, h, h * (0.07 + 0.09 * Math.sin(2.7 * j + p.x)))
    }
    const up = (j) => 1.3 + Math.cos(j * 9.74 + p.x) * 0.1
    for (let j = 0; j <= n; j++) {
      const u = (j * p.w) / n - p.w / 2,
        v = u + p.w / n,
        h = up(j)
      rod(leg(u, -0.21, j), leg(u, h + 0.2, j), 0.027, j % 3 ? 0x3c342d : 0x5e5346)
      if (j === n) continue
      const long = p.w / n, net = [0x573729, 0x4b3227, 0x624030][j % 3]
      // Netting sags between the posts.
      for (let k = 0; k < 3; k++) {
        const t = k / 3, q = (k + 1) / 3, sag = (t) => up(j) + (up(j + 1) - up(j)) * t - 0.34 * t * (1 - t)
        const a = leg(u + long * t, sag(t), j + t), b = leg(u + long * q, sag(q), j + q)
        rod(a, b, 0.006, 0x503c2e)
        mesh.face([leg(u + long * t, -0.09, j + t), a, b, leg(u + long * q, -0.09, j + q)], net, [
          long * t * 2.3, 0, long * t * 2.3, 3.2, long * q * 2.3, 3.2, long * q * 2.3, 0,
        ])
      }
    }
  }
  // Rusted iron by the gate, then black film and old cloth hung behind the net as a windbreak.
  const from = gate.point(-0.6, 0.12), mid = gardenPoint(-4.98, 5.98), to = gardenPoint(-12.4, 6.36)
  const first = Math.hypot(mid[0] - from[0], mid[1] - from[1]), rest = Math.hypot(to[0] - mid[0], to[1] - mid[1])
  const along = (d) => d < first ? [from[0] + (mid[0] - from[0]) * d / first, from[1] + (mid[1] - from[1]) * d / first]
    : [mid[0] + (to[0] - mid[0]) * (d - first) / rest, mid[1] + (to[1] - mid[1]) * (d - first) / rest]
  const at = (d, h) => {
    const [x, z] = along(d)
    return frame(x, H(x, z), z, axis).local(0, h, 0.05 * Math.sin(d * 5.1) + 0.03)
  }
  const ragged = (d, k) => Math.sin(d * 5.3 + k) * 0.5 + Math.sin(d * 13.7 + 2.1 * k) * 0.3 + Math.sin(d * 31 + k) * 0.2
  const high = (d) => d < 2.1 ? 1.0 + 0.07 * ragged(d, 1) - 0.12 * d : Math.max(0.1, 0.62 + 0.3 * Math.sin(d * 2.3 + 0.8) + 0.16 * ragged(d, 4) - 0.025 * d)
  const step = 0.11
  for (let d = 0; d < first + rest - 0.3; d += step) {
    const metal = d < 2.1
    if (!metal && Math.sin(d * 3.7) + Math.sin(d * 1.3) > 1.35) continue
    const tones = metal ? [0x40281d, 0x4b3022, 0x38231a, 0x523829] : [0x24211f, 0x2d2826, 0x1d1b1a, 0x332c27]
    // Two bands, so that the lower half is damp and darker.
    const mid = 0.42 + 0.12 * ragged(d, 7), next = 0.42 + 0.12 * ragged(d + step, 7), pick = (k) => tones[Math.floor(2 + 1.99 * Math.max(-1, Math.min(0.99, ragged(d * 0.6, k))))]
    const top = [high(d), high(d + step)]
    solid.face([at(d, -0.05), at(d + step, -0.05), at(d + step, Math.min(next, top[1])), at(d, Math.min(mid, top[0]))], pick(3))
    if (top[0] > mid && top[1] > next) solid.face([at(d, mid), at(d + step, next), at(d + step, top[1]), at(d, top[0])], pick(9))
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
  for (let i = 0; i < 4; i++) {
    const [x, z] = gardenPoint(-3.07, 9.75 + i * 1.47)
    // Low boards that follow the slope, half buried in snow.
    const at = (u, w) => {
      const [X, Z] = [x + Math.cos(axis) * u - Math.sin(axis) * w, z + Math.sin(axis) * u + Math.cos(axis) * w]
      return frame(X, H(X, Z), Z, 0).local(0, 0.055, 0)
    }
    for (const sign of [-1, 1]) {
      for (let k = 0; k < 4; k++) rod(at(-1.44 + 0.72 * k, sign * 0.46), at(-0.72 + 0.72 * k, sign * 0.46), 0.042, 0x66574a)
      rod(at(sign * 1.42, -0.46), at(sign * 1.42, 0.46), 0.042, 0x5c4e42)
    }
  }
  const crowded = (x, z) =>
    huts.some(([p]) => p.contains(x, z, 0.62)) || greenhouses.some(([p]) => p.contains(x, z, 0.31))
  for (let j = 0; j < 85; j++) {
    const u = 24 * rand() - 17,
      w = 25.87 + rand() * 13
    const [x, z] = gardenPoint(u, w)
    if (!crowded(x, z)) plants.trees.push([x, z, rand() * 3.6 + 4.2, 1 + j % 3])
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
    const w = hill ? -5.2 - rand() * 14 : lower ? 5.13 + rand() * 2.88 : 6.82 + rand() * 13
    const [x, z] = gardenPoint(u, w)
    if (crowded(x, z) || (hill && w > -10 && Math.abs(u + 2.85) < 1.67)) continue
    const y = H(x, z)
    plants.meadow.push(x, y - 0.026, z, 0.32 + rand() * 0.64)
    if (lower || (hill && i % 9 === 0) || (i % 11 === 0 && (u < -7 || u > -0.23))) {
      let h = hill ? 0.42 + rand() * 0.7 : lower ? 0.8 + rand() * (u < -9 ? 2.6 : 1.1) : 0.58 + rand() * 1.1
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
  // Dry hops and tall grass have grown into the net beyond the gate.
  for (let i = 0; i < 64; i++) {
    const t = rand(), [x, z] = gardenPoint(3 + 16 * t, 6.5 + 3.4 * t + rand() * 0.9)
    plants.meadow.push(x, H(x, z) - 0.02, z, 0.5 + rand() * 0.6)
    if (i % 3 === 0) plants.shrubs.push(x, H(x, z) - 0.1, z, 0.9 + rand() * 0.8, 5 + i % 3, rand() * 0.4, rand() * 0.5, rand())
  }
  // Currants and raspberry canes in the kitchen gardens, low enough to look over.
  for (let i = 0; i < 46; i++) {
    const u = -9.2 + 21 * rand(), w = 8.15 + rand() * 8.18
    const [x, z] = gardenPoint(u, w)
    if (crowded(x, z) || (u < -1.1 && u > -4.93 && w < 14.8)) continue
    const h = u > 4.85 ? 0.77 + rand() * 1.36 : 0.7 + rand() * 0.9
    plants.shrubs.push(x, H(x, z) - 0.08, z, h, 4 + i % 4, rand() * 0.51, rand() * 0.53, rand())
  }
}
