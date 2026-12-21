import { crossingSnow } from './crossingSnow.js'
import { finishSpan } from './creek.js'
import { marshLevel } from './railMarsh.js'

// Use the walking profile itself for the ends of the level deck. The
// tread that reaches deck height at either end is part of the long boards.
export function marshBridge(path, { frame, rod, Batch, scene, assets, season }) {
  const { local, box } = frame(path.x, 0, path.z, path.angle)
  const steps = path.treads
  const half = path.width * 0.5
  const high = Math.max(...steps.map((t) => t.y))
  const first = steps.findIndex((t) => t.y === high),
    last = steps.findLastIndex((t) => t.y === high)
  const start = steps[first].start,
    end = steps[last].start + steps[last].run
  const timber = new Batch()
  const steel = 0x594130,
    rust = 0x754631,
    bolt = 0x51483c
  let boardId = 0
  function board(a, b, y, l, r, crosswise = false) {
    const v = boardId++,
      tint = [0xfff5ed, 0xfff9ed, 0xf7efe4, 0xf9eee5][v % 4]
    const face = crosswise ? 0x74635a : v % 3 ? 0x988275 : 0x826f60
    box((a + b) / 2, y - 0.032, (l + r) / 2, b - a, 0.061, r - l, face)
    if (crosswise) box((a + b) / 2, y - 0.065, 0, b - a, 0.009, r - l, 0x4a3e33)
    // Keep the end grain and narrow seams aligned with each physical board.
    timber.face(
      [local(a, y, l), local(a, y, r), local(b, y, r), local(b, y, l)],
      tint,
      crosswise
        ? [0, v, 1.84, v, 1.84, v + 0.999, 0, v + 0.999]
        : [0, v, 0, v + 0.999, 1.84, v + 0.999, 1.84, v],
    )
    const nails = crosswise ? [l + 0.051, r - 0.051] : [l + 0.041, r - 0.041]
    const rows = crosswise ? [(a + b) * 0.5] : [a + 0.067, a + (b - a) * 0.33, a + (b - a) * 0.67, b - 0.067]
    for (const u of rows)
      for (const w of nails) {
        const offset = 0.005 * Math.sin(v * 2.11 + w * 13)
        box(u + offset, y + 0.001, w, 0.012, 0.004, 0.012, bolt, v)
        if (crosswise) box(u + offset, y + 0.0003, w, 0.022, 0.001, 0.022, 0x8e7966, v)
      }
  }
  const split = start + 0.545 * (end - start)
  for (let i = 0; i < 7; i++) {
    const l = -half + (i * path.width) / 7 + 0.002,
      r = l + path.width / 7 - 0.004
    const joint = split + ((i % 3) - 1) * 0.57
    board(start + 0.002, joint - 0.003, high, l, r)
    board(joint + 0.003, end - 0.002, high, l, r)
  }
  // Four transverse planks on the near flight. Open risers show the
  // supporting angle irons and their little welded upright brackets.
  for (const [i, { y, run, start: front }] of steps.entries()) {
    if (i >= first && i <= last) continue
    const count = i < first ? 4 : 3
    const pitch = (run - 0.019) / count
    for (let j = 0; j < count; j++) {
      const a = front + j * pitch
      board(a + 0.002, a + pitch - 0.002, y, -half, half, true)
    }
    for (const sign of [-1, 1]) {
      const u = front + run * 0.5,
        w = sign * (half - 0.058)
      box(u, y - 0.078, w, run - 0.018, 0.031, 0.084, steel)
      box(u, y - 0.197, w, 0.057, 0.246, 0.053, 0x88725e)
      box(u, y - 0.106, w + sign * 0.025, run - 0.03, 0.042, 0.009, rust)
    }
  }
  finishSpan(timber, scene, assets, season, true)
  const snow = new Batch()
  for (const [i, step] of steps.entries()) {
    const a = step.start,
      b = a + step.run
    const top = step.y + 0.026
    snow.face(
      [local(a, top, -half), local(a, top, half), local(b, top, half), local(b, top, -half)],
      0xffffff,
      [-half, a, half, a, half, b, -half, b],
    )
  }
  crossingSnow(snow, scene, assets, season, true)
  // Cross ties, two weathered I-beams and angle braces above the water.
  const ties = [start + 0.04, start + 1.34, split - 0.57, split, split + 0.57, end - 1.32, end - 0.04]
  for (const u of ties) box(u, high - 0.117, 0, 0.077, 0.097, path.width - 0.05, steel)
  for (const sign of [-1, 1]) {
    const g = sign * (half - 0.11)
    for (const dy of [-0.175, -0.379]) box((start + end) / 2, high + dy, g, end - start, 0.023, 0.125, steel)
    box((start + end) / 2, high - 0.274, g, end - start, 0.207, 0.027, rust)
    // The outside stringer has an exposed lower flange and a row of
    // closely spaced teeth visible beyond the end of the stair.
    for (let a = start + 0.06; a < end; a += 0.055)
      box(a, high - 0.355, g + sign * 0.047, 0.012, 0.029, 0.051, steel)
    box((start + end) / 2, high - 0.313, g, end - start, 0.08, 0.03, 0x452c1c)
    for (const u of ties) box(u, high - 0.272, g, 0.02, 0.175, 0.111, steel)
    for (const u of [start + 0.14, end - 0.14]) {
      const bottom = marshLevel - 0.73
      box(u, (bottom + high - 0.38) * 0.5, g, 0.094, high - 0.38 - bottom, 0.099, steel)
      rod(local(u, high - 0.959, g), local(u + (u < split ? 0.59 : -0.59), high - 0.362, g), 0.032, steel)
    }
    const w = sign * (half + 0.012)
    const nodes = [
      [-0.47, steps[0].y - 0.715],
      [start + 0.19, high - (sign > 0 ? 0.295 : 0.225)],
      [start + (end - start) * 0.45, high + 0.183],
      [start + (end - start) * 0.69, high + 0.142],
      [end - 0.038, high - 0.137],
      [path.length + 0.19, steps.at(-1).y - 0.158],
    ]
    const paint = 0xb4bbb1
    for (let i = 0; i < nodes.length; i++) {
      const [u, y] = nodes[i],
        edge = i === 0 || i === nodes.length - 1
      const base = edge ? y - 0.48 : high - 0.38
      const enamel = i === 4 && sign < 0 ? 0x74584b : paint
      rod(local(u, base, w), local(u, y + 0.94, w), 0.016, enamel)
      rod(local(u, base, w), local(u, (edge ? y : high) - 0.054, w), 0.019, rust)
      if (!edge) {
        box(u, high - 0.253, sign * (half - 0.048), 0.047, 0.041, 0.153, steel)
        box(u, high - 0.111, w, 0.055, 0.027, 0.043, 0x6f5c50)
      }
      if (!i) continue
      const [a, b] = nodes[i - 1]
      for (const h of [0.418, 0.931]) {
        const radius = h > 0.6 ? 0.017 : 0.011
        // The lower rail is closer to the handrail where it meets the short post.
        const from = local(a, b + h + (i === 1 && h < 0.6 ? 0.29 : 0), w),
          to = local(u, y + h, w)
        rod(from, to, radius, i >= 4 && sign < 0 ? 0x785344 : paint)
        // Worn welds and patches of rust where the enamel has lifted.
        for (const [t, d] of [
          [0.001, 0.017],
          [0.975, 0.997],
          [0.225, 0.231],
        ]) {
          rod(
            from.clone().lerp(to, t),
            from.clone().lerp(to, d),
            radius + 0.0015,
            t === 0.975 ? rust : 0x8e7861,
          )
        }
      }
      if (i === 1 || i === nodes.length - 1) {
        const entry = i === 1
        const p = entry ? -0.054 : end
        const q = entry ? start : path.length + 0.034
        const left = entry ? steps[0].y - 0.317 : high - 0.22
        const right = entry ? high - 0.252 : steps.at(-1).y - 0.314
        const outer = sign * (half - 0.035)
        for (const h of [-0.057, 0, 0.057])
          rod(local(p, left + h, outer), local(q, right + h, outer), 0.044, h > 0 ? 0x967757 : steel)
        rod(local(p, left - 0.12, outer), local(q, right - 0.12, outer), 0.026, rust)
      }
    }
  }
}
