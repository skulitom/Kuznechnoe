import * as T from 'three'
import { paving } from './paving.js'

// Measured footprints with inferred details based on the street-facing sides.
export function localFrontages({ data, H, frame, rod, tops, solid, apron, glazing, atlas, steps }) {
  function pad(vertices, tint = 0xbeb9ae) {
    paving(
      apron,
      vertices.map(([x, z]) => [x, z, x / 4, z / 4]),
      0.063,
      new T.Color(tint),
      H,
    )
  }
  const kiosk = data.buildings.find(([id]) => id === 1302596858)
  if (kiosk) {
    const [, ring] = kiosk
    const [[x1, z1], , , [x, z]] = ring
    const angle = Math.atan2(z1 - z, x1 - x)
    // The hipped roof, one shutter and the gabled porch appear in both
    // street surveys. Use the later uncluttered facade, without the stall.
    const width = Math.hypot(x - x1, z - z1),
      depth = 4.26
    const mid = width / 2,
      peak = -depth / 2
    const base = H(x1, z1) + 0.185
    const { box, local } = frame(x, base, z, angle)
    const red = 0x85352d,
      eave = 0x582a26
    const ground = (u, w) => {
      const p = local(u, 0, w)
      return H(p.x, p.z) - base
    }
    const pave = (a, b, c, d, tint, h = 0.062) => {
      const quad = [
        [a, b],
        [a, d],
        [c, d],
        [c, b],
      ].map(([u, w]) => {
        const p = local(u, 0, w)
        return [p.x, p.z, u / 2, w / 2]
      })
      paving(apron, quad, h, new T.Color(tint), H)
    }
    pave(-2.1, -5.18, width + 3.1, 4.75, 0xc69687)
    pave(-3.75, 4.75, width + 5.94, 9.15, 0xc89c90)
    for (let j = 0; j < 6; j++) pave(-3.13 + j * 2.98, 5.28, -0.91 + j * 2.98, 8.51, 0xb7b2aa, 0.067)
    box(mid, 1.439, peak, width, 2.862, depth, 0xead8b6)
    box(mid, -0.296, peak, width + 0.087, 0.773, depth + 0.09, 0x736961)
    for (let i = 0; i < 34; i++) {
      const u = ((i + 0.5) * width) / 34
      box(u, -0.093, 0.06, width / 34 - 0.009, 0.309, 0.089, [0x908478, 0xa59785, 0x827a74, 0x9a8b76][i % 4])
    }
    for (let sign of [-1, 1]) {
      const w = peak + sign * (depth / 2 + 0.26)
      for (let i = 0.19; i < width; i += 0.43)
        box(i, 1.422, peak + (sign * depth) / 2, 0.026, 2.707, 0.043, 0xbda783)
      for (let j = 0.12; j < depth; j += 0.43) box(mid + sign * mid, 1.422, -j, 0.043, 2.707, 0.026, 0xbda783)
      tops.face(
        [
          local(-0.27, 2.887, w),
          local(width + 0.27, 2.887, w),
          local(width - 1.87, 3.789, peak),
          local(1.87, 3.789, peak),
        ],
        red,
      )
      const side = mid + sign * (mid + 0.27),
        tip = mid + sign * (mid - 1.87)
      tops.face(
        [local(side, 2.887, 0.26), local(side, 2.887, -depth - 0.26), local(tip, 3.789, peak)],
        red,
        null,
        [0, 1, 2],
      )
      for (let s of [-1, 1])
        rod(local(side, 2.916, peak + s * (depth / 2 + 0.26)), local(tip, 3.824, peak), 0.056, eave)
      for (let j = 1; j < 11; j++) {
        const t = j / 11,
          v = 2.886 + 0.902 * t
        rod(
          local(-0.27 + t * 2.14, v, w + (peak - w) * t),
          local(width + 0.27 - 2.14 * t, v, w + (peak - w) * t),
          0.028,
          0x75332a,
        )
        const a = side + (tip - side) * t,
          l = (depth / 2 + 0.26) * (1 - t)
        rod(local(a, v, peak - l), local(a, v, peak + l), 0.028, 0x75332a)
      }
    }
    box(mid, 2.799, peak, width + 0.553, 0.178, depth + 0.562, eave)
    rod(local(1.87, 3.794, peak), local(width - 1.87, 3.794, peak), 0.074, eave)
    const shutter = 5.014
    box(shutter, 1.596, 0.058, 1.673, 1.596, 0.127, red)
    box(shutter, 1.596, 0.121, 1.48, 1.421, 0.065, 0xbab5ac)
    for (let j = 0; j < 19; j++) box(shutter, 0.933 + j * 0.073, 0.16, 1.44, 0.065, 0.022, 0xdbd8cd)
    box(shutter, 2.39, 0.115, 1.72, 0.142, 0.28, red)
    box(shutter, 0.794, 0.127, 1.719, 0.071, 0.278, 0x824238)
    const door = 7.673
    box(door, 1.186, 0.075, 1.265, 2.339, 0.17, 0x62372c)
    box(door, 1.137, 0.161, 1.139, 2.228, 0.076, red)
    for (let j = 0; j < 2; j++) box(door, 0.636 + j * 1.069, 0.198, 0.974, 0.971, 0.023, 0x753127)
    box(door - 0.422, 1.133, 0.243, 0.046, 0.295, 0.098, 0xc7965e)
    for (let s of [-1, 1]) {
      const u = door + 1.096 * s
      tops.face(
        [local(u, 2.431, 0.03), local(u, 2.431, 1.49), local(door, 3.096, 1.49), local(door, 3.096, 0.03)],
        red,
      )
      rod(local(u, 2.43, 1.49), local(door, 3.096, 1.49), 0.061, eave)
      box(door + s * 0.896, 1.201, 1.26, 0.07, 2.463, 0.074, 0xb57739)
    }
    solid.face(
      [local(door - 1.08, 2.431, 1.46), local(door + 1.08, 2.431, 1.46), local(door, 3.074, 1.46)],
      0xdebb87,
      null,
      [0, 1, 2],
    )
    box(door, -0.205, 0.742, 2.055, 0.476, 1.517, 0xa0988e)
    steps.add(local(door, 0, 0.742), angle, 2.055, 1.517, base + 0.033)
    const low = ground(9.522, 1)
    box(9.522, low + 0.436, 1, 0.497, 0.76, 0.498, 0x2b594c)
    box(9.522, low + 0.824, 1, 0.535, 0.049, 0.54, 0x1e3833)
    box(9.522, low + 0.855, 1, 0.413, 0.032, 0.423, 0x242624)
    for (let i = 0; i < 3; i++) {
      const u = -1.07 + 2.544 * i,
        w = 4.362,
        v = ground(u, w)
      box(u, v + 0.16, w, 2.34, 0.34, 0.76, 0x548d85)
      box(u, v + 0.35, w, 2.409, 0.072, 0.821, 0x72a799)
      box(u, v + 0.389, w, 2.272, 0.039, 0.699, 0x4b4435)
      for (let j = 0; j < 12; j++) {
        const a = u - 1.04 + j * 0.186,
          b = w + 0.153 * Math.sin(j * 2.41),
          h = v + 0.52 + 0.1 * Math.cos(3 * j)
        rod(local(a, v + 0.387, b), local(a, h, b), 0.027, 0x5e7937)
        box(a, h, b, 0.092, 0.061, 0.087, [0xc35340, 0xe7c470, 0xc78377][j % 3])
      }
    }
    // The retaining wall stops on either side of the mapped staircase.
    for (let i = 1; i < 11; i++) {
      const w = -11.24 + i * 1.143,
        u = 16.103
      const bottom = ground(u, w)
      box(u, bottom + 0.139, w, 0.413, 0.785, 1.133, 0x898072)
      box(u, bottom + 0.553, w, 0.494, 0.099, 1.144, 0xb4ab9b)
    }
  }
  // Corner paving and the low painted curb on the shop side of Gagarina.
  pad([
    [1063.5, -173.2],
    [1059, -161.5],
    [1063.7, -159.7],
    [1068.3, -171.4],
  ])
  pad([
    [1061.4, -156],
    [1058.4, -157.1],
    [1063.15, -171.36],
    [1066.42, -170.03],
  ])
  function kerb(a, b, paint) {
    const length = Math.hypot(b[1] - a[1], b[0] - a[0])
    const n = Math.ceil(length / 0.83)
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
    const { local } = frame(a[0], 0, a[1], angle)
    for (let i = 0; i < n; i++) {
      const p = local((length * (i + 0.5)) / n, 0, 0)
      frame(p.x, H(p.x, p.z), p.z, angle).box(
        0,
        0.064,
        0,
        length / n,
        0.27,
        0.19,
        paint ? (i % 2 ? 0xd1a739 : 0xa84332) : 0xa7a395,
      )
    }
  }
  kerb([1068.4, -171.4], [1075.6, -168.6], true)
  kerb([1075.6, -168.6], [1070, -154], true)
  // Pionerskaya. The asphalt parking apron runs alongside the south wing.
  pad(
    [
      [991.9, -404.2],
      [988.9, -395.1],
      [1024.2, -382.4],
      [1027.6, -392.8],
    ],
    0x999894,
  )
  pad([
    [1022, -394.7],
    [1027.5, -392.8],
    [1031.5, -405.3],
    [1026.4, -407.2],
  ])
  pad([
    [1013.2, -411.8],
    [1016, -421],
    [1035.6, -413.8],
    [1032.8, -404.7],
  ])
  kerb([989, -395.1], [1013.4, -386.3], false)
  for (const [x, z] of [
    [1031.6, -406.8],
    [1029, -395],
    [1012.7, -386.8],
    [992.1, -394.1],
    [1021.2, -419.7],
  ]) {
    const { local, box } = frame(x, H(x, z), z, 0.36)
    rod(local(0, 0, 0), local(0, 4.88, 0), 0.06, 0x3e4142)
    rod(local(0, 0, 0), local(0, 0.74, 0), 0.108, 0x464743)
    box(0, 4.86, 0, 0.59, 0.071, 0.59, 0x373c3e)
    box(0, 5.06, 0, 0.37, 0.38, 0.37, 0xe4e3d4)
    box(0, 5.28, 0, 0.64, 0.086, 0.64, 0x333838)
  }
}
