import { renderFinish } from './photoPaint.js'
import { lot } from './stationYard.js'

export function cornerHouse({
  scene,
  H,
  frame,
  rod,
  tops,
  solid,
  glazing,
  atlas,
  steps,
  assets,
  surface,
  Batch,
  contacts,
  east,
}) {
  const { x, z, angle, depth, half } = lot
  const floor = 10.64
  const house = frame(x, floor, z, angle)
  const { local, box } = house
  const stucco = new Batch()
  const eave = 6.62
  const iron = 0x554841
  const uv = [0, 0, 1, 0, 1, 1, 0, 1]
  function wall(u, w, turn, span, bays, front = false) {
    const { box, local: at } = frame(...local(u, 0, w), angle + turn)
    const face = (batch, a, b, wide, h, d, col, texture) =>
      batch.face(
        [
          at(a - wide / 2, b, d),
          at(a + wide / 2, b, d),
          at(a + wide / 2, b + h, d),
          at(a - wide / 2, b + h, d),
        ],
        col,
        texture,
      )
    box(0, -0.57, -0.078, span + 0.05, 1.1, 0.23, 0x71685c)
    for (let j = 0; j < Math.floor(span / 1.22); j++) {
      const width = span / Math.floor(span / 1.22)
      box(
        -span * 0.5 + (j + 0.5) * width,
        -0.355,
        0.052,
        width - 0.02,
        0.563,
        0.07,
        [0x69635a, 0x756b61, 0x766e60, 0x615e57][j % 4],
      )
    }
    box(0, -0.038, -0.016, span + 0.06, 0.113, 0.213, 0x877b6b)
    const t = front ? 0.996 : 0.496
    face(stucco, 0, -0.01, span + 0.035, eave + 0.01, 0, 0xffffff, [
      0.004,
      t - 0.492,
      0.996,
      t - 0.492,
      0.996,
      t,
      0.004,
      t,
    ])
    // Keep the mapped window spacing and sample the surviving sash in each bay.
    face(contacts, 0, eave - 0.75, span + 1, 0.76, 0.008, 0xffffff, uv)
    for (const [j, [a, wide]] of bays.entries()) {
      const tiny = wide < 0.9
      for (let k = 0; k < 2; k++) {
        if (!k && front && Math.abs(a) === 4.85) continue
        const bottom = (tiny ? 1.54 : 0.861) + k * 3.09
        const h = tiny ? 0.72 : 1.696
        const newFrame =
          (front && (a === 2.2 || (!k && a >= -2.2 && !tiny))) || (!front && (j * 3 + k) % 5 === 3)
        const trim = newFrame ? 0xe4e0d4 : 0x704138
        const cell = (wide > 1.8 ? 8 : 0) + ((k * 5 + j) % 8)
        face(contacts, a, bottom - 0.6, wide + 0.45, 0.68, 0.013, 0xffffff, uv)
        face(glazing, a, bottom, wide, h, 0.025, newFrame ? 0xfaf6ec : 0xa97d70, atlas.uv(cell))
        if (front) {
          const crops = k
            ? [
                [769, 357, 852, 374, 457, 446],
                [913, 388, 948, 393, 467, 463],
                [998, 406, 1026, 411, 474, 472],
                [1057, 415, 1069, 417, 444, 442],
                [1084, 417, 1095, 419, 448, 447],
                [1118, 430, 1144, 435, 491, 489],
                [1179, 442, 1197, 444, 501, 499],
                [1237, 452, 1271, 458, 512, 506],
              ]
            : [
                [771, 547, 848, 551, 627, 626],
                null,
                [999, 558, 1028, 560, 628, 627],
                [1057, 560, 1067, 561, 587, 586],
                [1084, 562, 1092, 563, 587, 587],
                [1118, 565, 1141, 566, 625, 625],
                null,
                [1236, 573, 1268, 576, 626, 626],
              ]
          const [x, l, r, y, b, d] = crops[j]
          east.surface(
            282,
            [
              [x, l],
              [r, y],
              [r, b],
              [x, d],
            ],
            (s, t) => at(a + wide * (s - 0.5), bottom + h * (1 - t), 0.043),
          )
        }
        box(a, bottom - 0.006, 0.113, wide + 0.16, 0.084, 0.244, 0x938372)
        box(a, bottom + h, 0.056, wide + 0.083, 0.076, 0.133, iron)
        for (const dir of [-1, 1])
          box(a + dir * (wide * 0.5 - 0.042), bottom + h * 0.5, 0.068, 0.088, h, 0.13, trim)
        if (tiny) continue
        box(a, bottom + h * 0.674, 0.077, wide, 0.05, 0.068, trim)
        const count = wide > 1.8 ? 3 : 2
        for (let k = 1; k < count; k++)
          box(a + wide * (k / count - 0.5), bottom + h * 0.5, 0.07, 0.06, h, 0.085, trim)
        // In 186282 one small vent sash is swung out over the yard.
        if (u === -half && j === 3 && k === 1) {
          const y = bottom + h * .674 - .224, hinge = a - .03
          const leaf = frame(...at(hinge, y, .119), angle + turn - 1.05)
          box(hinge - .248, y, .071, .489, .36, .03, 0x332a27)
          box(hinge - .248, y - .202, .078, .516, .045, .068, trim)
          leaf.box(-.248, 0, 0, .46, .33, .018, 0x566068)
          for (const y of [-.165, .165]) leaf.box(-.248, y, 0, .502, .035, .045, trim)
          for (const x of [-.479, -.017]) leaf.box(x, 0, 0, .035, .308, .045, trim)
        }
        if (front && j === 0 && !k) {
          for (let k = 0; k <= 12; k++)
            rod(
              at(a - wide * 0.46 + (k * wide * 0.92) / 12, bottom, 0.18),
              at(a - wide * 0.46 + (k * wide * 0.92) / 12, bottom + h * 0.69, 0.18),
              0.012,
              iron,
            )
        }
      }
    }
  }
  const end = [
    [-5.1, 1.23],
    [-2.62, 1.24],
    [0, 0.68],
    [2.62, 1.23],
    [5.1, 1.23],
  ]
  wall(
    0,
    depth,
    0,
    2 * half,
    [
      [-7.92, 2.36],
      [-4.85, 1.27],
      [-2.18, 1.23],
      [-0.52, 0.56],
      [0.52, 0.56],
      [2.2, 1.23],
      [4.85, 1.27],
      [7.94, 2.36],
    ],
    true,
  )
  wall(half, 0, -Math.PI / 2, 2 * depth, end)
  wall(-half, 0, Math.PI / 2, 2 * depth, end)
  wall(0, -depth, Math.PI, 2 * half, [
    [-10.35, 1.85],
    [-7.1, 1.39],
    [-4.3, 1.34],
    [-1.52, 1.37],
    [1.52, 1.37],
    [4.3, 1.34],
    [7.1, 1.4],
    [10.35, 1.85],
  ])
  const plaster = renderFinish(surface, assets)
  // Low sun leaves the entrance side in shade. Preserve reflected colour.
  stucco.finish(scene, plaster, { emissive: 0xfff6ea, emissiveMap: plaster, emissiveIntensity: 0.36 }, true)

  // Low hipped roof and projecting corrugated edge. Separate the two
  // roof vents from the four groups of masonry stacks.
  const a = half + 0.48,
    b = depth + 0.49
  const ridge = (i) => local(i * 7.12, 8.08, 0)
  for (const i of [-1, 1]) {
    const p = (u, w) => local(u * a, eave, w * b)
    tops.face([p(-1, i), p(1, i), ridge(1), ridge(-1)], 0x837f7b)
    tops.face([p(i, 1), p(i, -1), ridge(i)], 0x87827c, null, [0, 1, 2])
    box(0, eave - 0.057, b * i, 2 * a, 0.129, 0.09, 0x554e48)
    box(i * a, eave - 0.057, 0, 0.09, 0.129, 2 * b, 0x62584c)
    box(0, eave - 0.105, i * (depth + 0.22), 2 * a, 0.088, 0.58, 0x493e33)
    box(i * (half + 0.22), eave - 0.108, 0, 0.58, 0.088, 2 * b, 0x493e33)
    const u = i * 6.12
    box(u, 7.37, 4.87, 1.33, 0.92, 1.54, 0x4d433a)
    for (let k = -3; k <= 3; k++) box(u + k * 0.17, 7.53, 5.664, 0.059, 0.54, 0.063, 0x24211f)
    box(u, 7.858, 4.87, 1.69, 0.083, 1.94, 0x686460)
    for (let k = -14; k <= 14; k += 0.28) {
      const offset = Math.max(0, Math.min(1, (a - Math.abs(k)) / (a - 7.12)))
      rod(
        local(k, eave + 0.013, b * i),
        local(k, eave + 0.013 + offset * 1.46, b * i * (1 - offset)),
        0.021,
        0x97928a,
      )
    }
  }
  for (const u of [-9.81, -8.58, -2.27, 0.045, 9.57, 10.62]) {
    const wide = Math.abs(u) > 7,
      peak = wide ? 8.57 : 9.11
    box(u, (peak + 6.5) / 2, 0.86, wide ? 0.96 : 0.67, peak - 6.5, 1.08, wide ? 0x968f84 : 0xbbb1a1)
    box(u, peak, 0.86, wide ? 1.09 : 0.78, 0.164, 1.18, 0x686660)
    for (let j = 7.66; j < peak - 0.15; j += 0.29) box(u, j, 0.86, wide ? 0.98 : 0.69, 0.022, 1.11, 0x7f7569)
  }

  function patch(batch, u, w, y, width, h, texture) {
    const p = (i, j) => local(u + (i * width) / 2, y + j * h, w)
    batch.face([p(-1, 0), p(1, 0), p(1, 1), p(-1, 1)], 0xffffff, texture)
  }
  for (const u of [-4.85, 4.85]) {
    patch(contacts, u, depth + 0.02, 0.61, 3.21, 2.32, uv)
    // Brown boarded doors under the red hoods in the same July photo.
    // At the south entrance the outer leaf is cracked open, with a dark
    // inner door behind it. Keep the swing inside the wall's walking margin.
    const south = u < 0, width = south ? 1.045 : 1.21
    box(u, 1.15, depth + .041, 1.32, 2.3, .036, 0x302824)
    box(u, 2.286, depth + .098, 1.25, .102, .125, 0x735342)
    box(u, .032, depth + .097, 1.25, .052, .198, 0x847668)
    const door = frame(...local(u + .608, 0, depth + .097), angle - (south ? .1 : 0))
    door.box(-width / 2, 1.144, 0, width, 2.154, .058, 0x563221)
    for (let j = 0; j < 7; j++)
      door.box(-width * (j + .5) / 7, 1.144, .032, width / 7 - .006, 2.14, .025,
        [0x70412a, 0x78472c, 0x74442a, 0x804b2e][(j + (south ? 1 : 0)) % 4])
    for (const y of [.123, .849, 2.157]) door.box(-width / 2, y, .055, width, .095, .034, 0x623921)
    for (const y of [.39, 1.92]) door.box(-.07, y, .05, .164, .048, .024, iron)
    const pull = -width + .096
    for (const y of [.986, 1.151]) rod(door.local(pull, y, .041), door.local(pull, y, .108), .014, iron)
    rod(door.local(pull, .986, .108), door.local(pull, 1.151, .108), .016, iron)
    for (const side of [-1, 1]) {
      box(u + side * 0.689, 1.18, depth + 0.062, 0.14, 2.36, 0.182, 0x85664d)
      const x = u + side * .91
      box(x, 2.25, depth + .039, .067, 1.28, .08, iron)
      rod(local(x, 2.56, depth + 1.19), local(x, 1.67, depth), .041, iron)
      rod(local(x, 2.56, depth + 1.19), local(x, 2.915, depth), .036, iron)
    }
    const awning = (i, j) => local(u + i * 1.16, 2.96 - 0.42 * j, depth + j * 1.29)
    tops.face([awning(-1, 0), awning(-1, 1), awning(1, 1), awning(1, 0)], 0x96312e)
    box(u, 2.511, depth + 1.29, 2.32, 0.109, 0.08, 0x772526)
    box(u, 2.994, depth + 0.04, 2.38, 0.097, 0.12, 0xb1b2ad)
    for (let i = -10; i <= 10; i++) rod(awning(i / 10, 0), awning(i / 10, 1), 0.021, 0xb6423d)
    const lower = local(u, 0, depth + 1.64)
    const rise = floor - H(lower.x, lower.z)
    const n = Math.max(2, Math.round(rise / 0.155))
    for (let i = 0; i < n; i++) {
      const top = (-rise * i) / n,
        w = depth + (i ? 0.89 + i * 0.329 : 0.53),
        d = i ? 0.335 : 1.11
      const width = 1.96 + i * 0.31
      box(u, top - 0.382, w, width, 0.764, d, 0x847d75)
      box(u, top - 0.033, w + 0.019, width + 0.025, 0.076, d + 0.035, 0xaca095)
      steps.add(local(u, top, w), angle, width, d, floor + top)
    }
  }
  patch(glazing, 12.52, depth + 0.035, 2.37, 1.16, 0.44, atlas.uv(27))
  for (const i of [-1, 1]) {
    box(i * 12.51, 0.06, depth + 0.318, 1.16, 1.22, 0.56, 0x874e44)
    box(i * 12.51, 0.7, depth + 0.318, 1.24, 0.082, 0.65, 0x5e4e45)
    box(i * 12.51, 0.06, depth + 0.607, 0.041, 1.22, 0.056, iron)
    rod(local(i * 12.51, 0.7, depth + 0.095), local(i * 12.51, 2.18, depth + 0.095), 0.027, iron)
  }
  rod(local(-12.51, 2.18, depth + 0.095), local(-6.22, 2.18, depth + 0.095), 0.027, iron)
  rod(local(-6.22, 2.18, depth + 0.095), local(-6.22, 3.27, depth + 0.095), 0.027, iron)
  rod(local(-half, 3.27, depth + 0.095), local(6.13, 3.27, depth + 0.095), 0.03, iron)
  rod(local(6.13, 3.27, depth + 0.095), local(6.13, 2.18, depth + 0.095), 0.027, iron)
  rod(local(6.13, 2.18, depth + 0.095), local(12.51, 2.18, depth + 0.095), 0.027, iron)
  // The black service cable comes down at the south corner and hangs
  // above the metal pipe, just clear of both hoods.
  const line = [[-half + .12, eave - .12], [-half + .13, 4.61], [-half + .4, 3.73],
    [-9.1, 3.55], [-5.83, 3.6], [-.2, 3.49], [3.41, 3.58], [4, 3.32], [4, 2.97]]
  for (let i = 1; i < line.length; i++)
    rod(local(...line[i - 1], depth + .049), local(...line[i], depth + .049), .014, 0x34302c)
  // Bench beneath the broad south window.
  const seat = local(-8.14, 0, depth + 0.93)
  const y = H(seat.x, seat.z) - floor
  for (const i of [-1, 1]) {
    box(-8.14 + i * 0.865, y + 0.2, depth + 0.93, 0.134, 0.46, 0.41, iron)
    box(-8.14, y + 0.447, depth + 0.93 + i * 0.116, 2.36, 0.082, 0.21, 0x938576)
  }
}
