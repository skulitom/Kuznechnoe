import { paving } from './paving.js'

// Priozerskoye Shosse. Keep the mapped walls and both entrance nodes.
// All distances are in metres along the facade, up, and out towards the road.
export const house23 = 223392942

export function house23Front({
  L,
  base,
  bottom,
  floor,
  pitch,
  eaves,
  angle,
  doors,
  local,
  box,
  rod,
  at,
  face,
  apron,
  H,
  image,
  shadow,
  bricks,
  facings,
  solid,
  tops,
  steps,
  numberTile,
}) {
  const mid = L / 2,
    wing = 4.88,
    gallery = 1.93
  const clay = 0xb56045,
    iron = 0x363334,
    stone = 0xb8b2aa,
    cap = 0x585351
  const bar = (a, b, r = 0.022, c = iron) => rod(local(...a), local(...b), r, c)
  function brick(l, r, y, h, c, w = 0, batch = bricks) {
    const u = (r - l) / 5.08,
      v = (h - y) / 1.19
    batch.face(face(l, r, y, h, w), c, [0, 0, u, 0, u, v, 0, v])
  }
  function rail(l, r, y, w) {
    if (l > r) [l, r] = [r, l]
    for (const h of [0.13, 0.79, 0.94]) box((l + r) / 2, y + h, w, r - l, 0.036, 0.038, iron)
    const n = Math.ceil((r - l) / 0.16)
    for (let i = 0; i <= n; i++) {
      const size = i % 6 ? 0.016 : 0.038
      box(l + ((r - l) * i) / n, y + 0.46, w, size, 0.935, size, iron)
    }
  }
  function windowBay(u, y, tile, width = 1.72, h = 1.53) {
    box(u, y + h / 2, 0.018, width + 0.16, h + 0.15, 0.064, 0x524943)
    image(tile, u, y, width, h, 0.056)
    box(u, y - 0.046, 0.089, width + 0.22, 0.079, 0.225, 0xd8d6cb)
    brick(u - width * 0.56, u + width * 0.56, y + h + 0.03, y + h + 0.265, clay, 0.072)
    shadow(u, y - 0.08, width + 0.24, 0.21)
  }
  // Follow the skewed boundary of the plot. The gallery and lean-to
  // shade the top of the drive even with real-time shadows disabled.
  function point(u, t) {
    const w = (7.26 + 0.078 * u) * t
    const p = local(u, 0, w)
    return [p.x, p.z, u / 3, w / 3]
  }
  const first = apron.vertices.length / 3
  const concrete = { r: 0.46, g: 0.432, b: 0.405 }
  const bays = Math.ceil(L)
  for (let i = 0; i < bays; i++) {
    const a = (L * i) / bays,
      b = (L * (i + 1)) / bays
    for (let j = 0; j < 8; j++) {
      const t = j / 8,
        next = (j + 1) / 8
      paving(apron, [point(a, t), point(a, next), point(b, next), point(b, t)], 0.052, concrete, H)
    }
  }
  const flights = doors.map(({ u }) => u + Math.sign(u - mid) * 1.06)
  const { used: laid } = apron.uv, { used: tints } = apron.colours
  for (let i = first; i < apron.vertices.length / 3; i++) {
    const u = laid[i * 2] * 3,
      w = laid[i * 2 + 1] * 3
    const porch = u < wing ? 5.84 : u < L - wing ? gallery : 0
    const edge = Math.min(...flights.map((a) => Math.abs(a - u)))
    const underRoof = 0.37 + 0.63 * Math.min(1, Math.max(0, (w - porch + 0.76) / 2))
    const stairs = Math.min(1, 0.37 + Math.max(0, edge - 1.25, w - 5.91) * 0.61)
    for (let j = 0; j < 3; j++) tints[i * 3 + j] *= underRoof * stairs
  }
  brick(0, L, bottom, floor, 0x924834)
  brick(wing, L - wing, floor, eaves, 0x984c39)
  box(mid, eaves - 0.023, 0.045, L + 0.27, 0.16, 0.31, cap)
  for (const u of [wing + 0.25, mid, L - wing - 0.25]) {
    box(u, eaves / 2 - 0.44, gallery - 0.22, 0.53, eaves + 0.88, 0.47, 0x864633)
    brick(u - 0.27, u + 0.27, -0.9, eaves, clay, gallery + 0.02, facings)
    box(u, eaves + 0.062, gallery - 0.22, 0.63, 0.128, 0.59, cap)
  }
  for (const h of [floor, floor + pitch, eaves]) {
    const depth = h === eaves ? gallery + 0.09 : gallery
    box(mid, h - 0.105, depth / 2, L - 2 * wing + 0.27, 0.21, depth, h === eaves ? cap : stone)
    shadow(mid, h - 0.19, L - 2 * wing, 1.47)
    if (h === eaves) {
      const l = wing - 0.135,
        r = L - l
      tops.face(
        [
          local(l, h + 0.012, depth),
          local(r, h + 0.012, depth),
          local(r, h + 0.012, 0),
          local(l, h + 0.012, 0),
        ],
        cap,
      )
      continue
    }
    if (h === floor) steps.add(local(mid, 0, depth / 2), angle, L - 2 * wing, depth, base + h)
    for (const s of [-1, 1]) {
      const outer = h === floor ? 3.24 : mid - wing - 0.43
      rail(mid + s * 0.23, mid + s * outer, h, gallery - 0.073)
    }
  }
  // Side wings frame the two stacked open galleries.
  for (const s of [-1, 1]) {
    const left = s < 0 ? 0 : L - wing
    brick(left, left + wing, floor, eaves, 0xfffdf5)
    for (const y of [floor + pitch - 0.04, eaves - 0.78]) brick(left, left + wing, y, y + 0.185, clay, 0.012)
    const u = mid + s * (mid - wing + 0.75)
    for (const [i, y] of [floor, floor + pitch].entries()) {
      windowBay(u, y + 0.71, s < 0 ? 9 + i : 13 + i, 1.94)
      windowBay(mid + s * 1.91, y + 0.71, s < 0 ? 11 + i : 14 - i)
    }
    box(u, 0.16, 0.028, 2.3, 1.58, 0.074, 0x593e35)
    box(u, 0.16, 0.075, 0.04, 1.58, 0.025, iron)
    const flue = mid + s * 3.23
    box(flue, eaves + 0.77, -0.78, 1.63, 1.56, 1.08, 0x914d38)
    brick(flue - 0.815, flue + 0.815, eaves, eaves + 1.55, clay, -0.232, facings)
    box(flue, eaves + 1.617, -0.78, 1.91, 0.155, 1.32, cap)
  }
  for (const [index, { u }] of doors.entries()) {
    const s = Math.sign(u - mid),
      stair = flights[index]
    box(u, floor + 1.04, 0.04, 1.44, 2.14, 0.13, 0x52352c)
    image(21, u, floor, 1.22, 2.04, 0.113, 0xc59884)
    windowBay(u, floor + pitch + 0.071, s < 0 ? 0 : 4, 1.48, 2.145)
    // Set each flight out from its landing to the actual grade at its toe.
    const end = 5.91,
      count = 14,
      run = (end - gallery) / count
    const rise = (floor - at(stair, end) - 0.054) / (count + 1)
    for (let i = 0; i < count; i++) {
      const w = gallery + run * (i + 0.5),
        top = floor - rise * (i + 1),
        bed = at(stair, w) - 0.32
      box(stair, (top + bed) / 2, w, 2.23, top - bed, run + 0.003, 0x9c9890)
      box(stair, top - 0.025, w + run * 0.5, 2.26, 0.055, 0.049, stone)
      steps.add(local(stair, 0, w), angle, 2.23, run, base + top)
      for (const side of [-1, 1]) {
        const a = stair + side * 1.218
        const lip = floor + 0.29 - Math.floor(i / 3) * 3 * rise
        box(a, (bed + lip) / 2, w, 0.245, lip - bed, run + 0.005, 0x934f39)
        box(a, lip, w, 0.267, 0.064, run, cap)
      }
    }
    for (const side of [-1, 1]) {
      const a = stair + side * 1.21
      bar([a, floor + 0.934, gallery], [a, floor + 0.934 - count * rise, end], 0.04)
      for (const i of [0, 7, 14]) {
        const w = gallery + i * run
        bar([a, floor - i * rise, w], [a, floor + 0.94 - i * rise, w], 0.031)
      }
    }
    // Gabled canopies start just below the gallery slab.
    const front = 3.47,
      rear = gallery - 0.09,
      low = floor + 2.06,
      ridge = floor + pitch - 0.225,
      span = 1.57
    for (const side of [-1, 1]) {
      const a = stair + span * side
      const line = (w) => [local(stair, ridge, w), local(a, low, w)]
      const [p, q] = line(front),
        [r, t] = line(rear)
      tops.face(side > 0 ? [p, q, t, r] : [q, p, r, t], 0x62483f)
      rod(p, q, 0.074, iron)
      rod(q, t, 0.068, iron)
      bar(
        [stair + side * 1.21, floor - 0.72, front - 0.21],
        [stair + side * 1.21, low + 0.16, front - 0.21],
        0.048,
      )
    }
    solid.face(
      [
        local(stair - span, low, front - 0.025),
        local(stair + span, low, front - 0.025),
        local(stair, ridge, front - 0.025),
      ],
      0x59433a,
      null,
      [0, 1, 2],
    )
    box(stair, low + 0.015, (rear + front) / 2, span * 2, 0.034, front - rear, 0x493a34)
    bar([stair, ridge, front], [stair, ridge, rear], 0.063)
    box(stair, low, front - 0.035, span * 2, 0.095, 0.082, iron)
  }
  if (numberTile != null) image(numberTile, mid, floor + 1.56, 0.431, 0.343, gallery + 0.055)

  // Shallow lean-to on the left, roof falling towards the road.
  const top = (w) => 2.24 - 0.154 * w
  for (const u of [-0.09, 4.24]) {
    for (const w of [0.36, 6.22]) bar([u, at(u, w), w], [u, top(w), w], 0.074, 0x563e33)
    bar([u, top(0), 0], [u, top(6.45), 6.45], 0.091)
  }
  tops.face(
    [
      local(-0.32, top(6.45), 6.45),
      local(4.47, top(6.45), 6.45),
      local(4.47, top(0), 0),
      local(-0.32, top(0), 0),
    ],
    0x535758,
  )
  for (let i = 0; i <= 27; i++) {
    const u = -0.32 + i * 0.177
    bar([u, top(0), 0], [u, top(6.45), 6.45], 0.024, 0x686966)
  }
}
