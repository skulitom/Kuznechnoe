import { lot } from './stationYard.js'

// Aged stucco on the station corner. The southern section of the long
// elevation retained much more red paint than the end by the junction.
// Use the original concrete detail and the shared public school glass.
function renderFinish(surface, assets) {
  return surface(2048, 1024, (g, w, h) => {
    for (let i = 0; i < 2; i++) {
      const top = i * 512
      const base = g.createLinearGradient(0, top, 0, top + 512)
      for (const [t, color] of [
        [0, '#977453'],
        [0.12, '#deb578'],
        [0.58, '#e2b272'],
        [0.94, '#d6a162'],
        [1, '#947354'],
      ])
        base.addColorStop(t, color)
      g.fillStyle = base
      g.fillRect(0, top, w, 512)
      const faded = g.createRadialGradient(195, top + 400, 56, 190, top + 400, 890)
      faded.addColorStop(0, '#b05c4afd')
      faded.addColorStop(0.47, '#b55f49ca')
      faded.addColorStop(1, '#b1664c00')
      g.fillStyle = faded
      g.globalAlpha = i ? 0.22 : 1
      g.fillRect(0, top, w, 512)
      g.globalAlpha = 1
      if (!i) {
        // Blend a section of the plaster from plate 186282 into the left
        // pier, with a soft return onto the ochre section of the wall.
        for (let j = 0; j < 20; j++) {
          g.globalAlpha = 0.88 * (1 - j / 20) ** 0.45
          g.drawImage(
            assets.eastwork.image,
            ((566 + j * 8.6) * 2) / 3,
            768 + 328 * 0.75,
            (8.6 * 2) / 3,
            124 * 0.75,
            j * 32,
            top,
            32,
            512,
          )
        }
        g.globalAlpha = 1
      }
      const tile = assets.concrete_wall_004.image
      g.globalCompositeOperation = 'multiply'
      for (const [step, opacity] of [
        [1024, 0.31],
        [512, 0.21],
        [256, 0.16],
      ]) {
        g.globalAlpha = opacity
        for (let j = 0; j < w; j += step)
          for (let k = 0; k < 512; k += step)
            g.drawImage(
              tile,
              0,
              0,
              tile.width,
              tile.height * Math.min(1, 512 / step),
              j,
              top + k,
              step,
              Math.min(512, step),
            )
      }
      g.globalCompositeOperation = 'source-over'
      g.globalAlpha = 1
      // Uneven repairs in the render, strongest at ground level.
      let seed = 51 + i
      const random = () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296
      for (let j = 0; j < 680; j++) {
        const x = random() * w,
          y = top + 12 + 492 * (1 - random() ** 2.1),
          r = 1 + random() ** 2 * 18
        g.fillStyle = random() > 0.52 ? '#7956431b' : '#e7d4b224'
        for (let a = 0; a < 18; a++) {
          const width = r * (0.04 + random() * 0.47)
          g.fillRect(x + (random() - 0.5) * r, y + (random() - 0.5) * r, width, width * (0.2 + random()))
        }
      }
      for (let k = 0; k < 190; k++) {
        const x = (k * 117.63) % w,
          y = top + 509,
          depth = 12 + Math.cos(k * 1.58) ** 14 * 75
        const mark = g.createLinearGradient(0, y, 0, y - depth)
        mark.addColorStop(0, '#553f305a')
        mark.addColorStop(1, '#44312700')
        g.fillStyle = mark
        g.fillRect(x, y - depth, 3 + Math.sin(k) ** 6 * 32, depth)
      }
    }
  })
}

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
    patch(glazing, u, depth + 0.04, 0, 1.32, 2.32, atlas.uv(20))
    for (const side of [-1, 1]) {
      box(u + side * 0.689, 1.18, depth + 0.062, 0.14, 2.36, 0.182, 0x85664d)
      rod(local(u + side * 0.91, 2.56, depth + 1.19), local(u + side * 0.91, 1.67, depth), 0.041, iron)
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
      box(u, top - 0.038, w + 0.019, width + 0.025, 0.076, d + 0.035, 0xaca095)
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
  // Bench beneath the broad south window.
  const seat = local(-8.14, 0, depth + 0.93)
  const y = H(seat.x, seat.z) - floor
  for (const i of [-1, 1]) {
    box(-8.14 + i * 0.865, y + 0.2, depth + 0.93, 0.134, 0.46, 0.41, iron)
    box(-8.14, y + 0.447, depth + 0.93 + i * 0.116, 2.36, 0.082, 0.21, 0x938576)
  }
}
