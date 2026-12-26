import { balconyBays } from './eastLayout.js'
import { photoPlane } from './projection.js'
import { endFoot, endPitch as pitch, storeys, tile } from './tiledPlan.js'
// Two 121-LO blocks at Gagarina 7 and 8 share a 3 m panel grid. Door recesses
// follow the actual mapped returns. The apartment side has groups of two and
// three concrete loggias with a curved soffit below each solid balustrade.
// The bare ends are in tiledBlock.js.
// DomoPhoto 186306–8, July 2020. The garden has silver-grey panels with
// dark strips between the windows. On the other side only the flanks of
// the stair towers are white. No. 8's unseen entrance side follows No. 7.
export function panelBlocks({
  tops, id, L, doors, eaves, local, box, wall, shadow, tube, surface, entry, solid, forward,
}, facing) {
  const teal = 0x30545b, green = 0x396069, chalk = 0xf5f5f1, silver = 0xc7cdd2
  const foot = endFoot + .025, parapet = endFoot + pitch * storeys
  const { tile: fill, seal, seam } = facing
  const garden = forward && L > 43
  // A return just under a metre wide joins each stair projection to the flats.
  if (L < 1.24) {
    fill(0, L, foot, eaves, chalk)
    for (let n = 1; n <= storeys; n++) seal(0, L, endFoot + n * pitch)
    return
  }
  // The edge and centre lines come from the same upright joints on every
  // floor. Opening sizes and the depth of the reveals are estimates.
  function attic(l, r, colour) {
    const u = (l + r) / 2, y = parapet + .36
    fill(l, r, parapet, eaves, colour)
    seal(l, r, parapet)
    if (l > .1) seam(l, parapet + .14, eaves)
    box(u, y, .012, .298, .229, .048, 0x989c96)
    box(u, y, .031, .222, .161, .027, 0x363a3b)
  }
  function bay(l, r, entrance = false) {
    const centre = (l + r) / 2
    const flank = entrance ? 11 * tile : garden ? 9 * tile : 0
    const colour = entrance ? chalk : garden ? silver : green
    const width = entrance || garden ? 1.93 : 1.69
    const left = centre - width / 2, right = centre + width / 2
    if (flank) {
      fill(l, l + flank, foot, parapet, green)
      fill(r - flank, r, foot, parapet, green)
    }
    for (let n = 0; n < storeys; n++) {
      const y = endFoot + n * pitch, sill = y + .94, head = y + 2.45
      const a = l + flank, b = r - flank
      fill(a, b, n ? y : foot, sill, colour)
      fill(a, left, sill, head, colour)
      fill(right, b, sill, head, colour)
      fill(a, b, head, y + pitch, colour)
      if (n) seal(l, r, y)
      facing.window({ u: centre, n, left, right, sill, head })
    }
    if (l > .1) seam(l, foot, parapet - .14)
    attic(l, r, colour)
  }
  // One storey of the staircase, with two windows. Each half of the picture
  // has its own window: where the half ends, and the glass inside it.
  const staircase = photoPlane([917, 200], [988, 186], [988, 316], [917, 329])
  const landings = [
    [0, 0.53, [0.54, 0.3185, 0.73, 0.257]],
    [0.53, 1, [0.55, 0.736, 0.71, 0.252]],
  ]
  function stair() {
    const u = doors[0].u
    const left = u - 1.29, right = u + 1.29
    bay(0, left, true)
    bay(right, L, true)
    fill(left, right, foot, parapet, green)
    attic(left, right, green)
    const start = entry(u, 21, { roof: false, threshold: 0.232 })
    box(u, start, 0.756, 2.83, 0.18, 1.69, 0x938e89)
    box(u, start + 0.14, 0.753, 2.98, 0.11, 1.77, teal)
    for (let n = 0; n < storeys; n++) {
      const y = endFoot + n * pitch
      const width = 2.58
      if (n) {
        for (const [top, end, [cx, cy, w, h]] of landings) {
          const corners = [staircase(0, top), staircase(1, top), staircase(1, end), staircase(0, end)], part = end - top
          wall(307, corners, u - width / 2, width, y + (1 - end) * pitch, y + (1 - top) * pitch, 0.028, 4, 3, [cx, (cy - top) / part, w, h / part, 0.999])
        }
        box(u, y + 0.052, 0.068, width, 0.062, 0.13, 0x969494)
      } else {
        box(u, 1.63, 0.061, width, 2.15, 0.067, teal)
        box(u, start + 0.48, 0.085, width, 0.54, 0.067, teal)
      }
    }
    for (const side of [-1, 1]) box(u + side * 1.25, eaves * 0.5, 0.091, 0.073, eaves - 0.34, 0.11, 0xbebfc1)
  }
  function arc(u, w, y, style) {
    // The top is level. The curved underside and its return are visible
    // when looking up from the ground between the blocks.
    const d = 1.24
    const bottom = (t) => y - 0.403 + 0.315 * (1 - (2 * t - 1) ** 2)
    const point = (t, v, z) => local(u + (t - 0.5) * w, v, z)
    const sample =
      style % 3 === 0
        ? [
            [494, 224],
            [597, 258],
            [597, 311],
            [494, 270],
          ]
        : [
            [149, 249],
            [244, 266],
            [244, 294],
            [149, 282],
          ]
    surface(
      style % 3 === 0 ? 306 : 308,
      sample,
      (s, t) => point(s, (1 - t) * (y + 0.951) + t * bottom(s), d + 0.009),
      14,
      3,
    )
    box(u, y, d * 0.5, w, 0.14, d, 0x909092)
    box(u, y + 0.972, d, w + 0.018, 0.053, 0.138, 0xb9b4a7)
    for (let i = 0; i < 14; i++) {
      const a = i / 14,
        b = (i + 1) / 14
      solid.face(
        [
          point(a, bottom(a), d),
          point(b, bottom(b), d),
          point(b, bottom(b), d - 0.195),
          point(a, bottom(a), d - 0.195),
        ],
        0x817f79,
      )
      rodArc(a, b, 0.094, 0.017, 0x6a6863)
    }
    function rodArc(a, b, v, r, c) {
      tube([u + (a - 0.5) * w, bottom(a) + v, d + 0.018], [u + (b - 0.5) * w, bottom(b) + v, d + 0.018], r, c)
    }
    shadow(u, y, w + 0.32, 1.81)
  }
  const windows = [
    [
      [490, 154],
      [594, 194],
      [594, 253],
      [490, 214],
    ],
    [
      [620, 351],
      [694, 372],
      [694, 410],
      [620, 393],
    ],
    [
      [490, 457],
      [594, 478],
      [594, 529],
      [490, 505],
    ],
    [
      [280, 232],
      [364, 247],
      [364, 286],
      [280, 276],
    ],
    [
      [492, 587],
      [594, 608],
      [594, 662],
      [492, 649],
    ],
  ]
  function stack(u, w, j) {
    // The backing stops inside the side walls, clear of the ends of the slabs.
    box(u, 7.98, 0.051, w - 0.05, 14.91, 0.08, 0x46494a)
    for (const side of [-1, 1]) box(u + side * (w * 0.5 - 0.061), 8.036, 0.641, 0.082, 14.95, 1.271, 0xb3b0a7)
    box(u, 15.22, 0.632, w, 0.166, 1.32, 0x5c605e)
    box(u, 15.55, 1.208, w - 0.022, 0.632, 0.16, teal)
    for (let n = 0; n < 5; n++) {
      const a = j * 7 + n * 3 + (id === 69713250 ? 2 : 0)
      const y = 0.653 + n * pitch
      arc(u, w, y, a)
      tops?.roof?.face([[-1, .09], [1, .09], [1, 1.22], [-1, 1.22]].map(([i, d]) => local(u + i * (w / 2 - .083), y + .107, d)))
      const open = (a % 5 === 1 && n > 0) || a % 11 === 0
      const d = open ? 0.131 : 1.168
      const top = y + pitch - 0.165
      wall(a % 5 === 3 ? 308 : 306, windows[a % 5], u - w * 0.476, w * 0.952, y + 0.942, top, d, 6, 2)
      if (open) {
        box(u, y + 1.31, 0.108, w - 0.25, 2.427, 0.023, 0x383638)
        for (const sign of [-1, 1]) box(u + sign * w * 0.467, y + 1.795, 0.62, 0.072, 1.804, 1.16, 0x89877d)
      } else {
        const c = a % 5 === 4 ? 0x6f4931 : 0xc6c7c3
        for (let j = 0; j <= 3; j++)
          box(u + w * (j / 3 - 0.5) * 0.92, y + 1.802, d + 0.04, 0.04, 1.667, 0.055, c)
        box(u, y + 1.021, d + 0.04, w - 0.082, 0.049, 0.116, c)
      }
    }
  }
  if (garden) {
    const w = L / 16
    for (let j = 0; j < 16; j++) {
      const u = (j + 0.5) * w
      if (!balconyBays.includes(j)) bay(j * w, (j + 1) * w)
      else {
        fill(j * w, (j + 1) * w, foot, parapet, green)
        attic(j * w, (j + 1) * w, green)
        stack(u, w, j)
      }
    }
    // Four individual aerials on the street side of No. 7 in 186306.
    if (id === 175525466)
      for (const [j, n] of [
        [1.82, 4],
        [1.923, 1],
        [4.29, 1],
        [5.82, 2],
      ]) {
        const u = w * j,
          y = 1.186 + n * 2.947
        const rim = (a) => [u + 0.299 * Math.cos(a), y + 0.304 * Math.sin(a), 1.612 - 0.153 * Math.sin(a)]
        tube([u, y - 0.124, 1.21], [u, y, 1.542], 0.027)
        for (let k = 0; k < 16; k++) {
          const a = rim((k * Math.PI) / 8),
            b = rim(((k + 1) * Math.PI) / 8)
          solid.face([local(...a), local(...b), local(u, y, 1.556)], 0xe3e0d7, null, [0, 1, 2])
          tube(a, b, 0.009, 0xaaa9a7)
        }
        tube(rim(-Math.PI / 2), [u, y, 1.964], 0.015)
        tube([u, y, 1.934], [u, y + 0.043, 1.995], 0.046, 0x736f6a)
      }
    return
  }
  if (doors.length) return stair()
  const count = Math.max(1, Math.round(L / 3.12))
  for (let j = 0; j < count; j++) bay(j * L / count, (j + 1) * L / count)
}
