import { balconyBays } from './eastLayout.js'
import { photoPlane } from './projection.js'
// The 121-LO blocks share a 3 m panel grid. Door recesses follow the
// actual mapped returns. The apartment side has groups of two and three
// concrete loggias with a curved soffit below each solid balustrade.
export function panelBlocks({
  id,
  L,
  doors,
  openBay,
  rearFlat,
  flatWindow,
  terrace,
  eaves,
  local,
  box,
  wall,
  shadow,
  tube,
  surface,
  entry,
  rect,
  solid,
  forward,
  angle,
  image,
}) {
  const nov = id === 17857373
  const teal = 0x30545b
  const edge = eaves - 0.127,
    pitch = 2.895
  const levels = [0, 1, 2, 3, 4]
  if (L < 1.24) return
  function endPanel() {
    // The near ends are mostly blank with a single column of windows.
    const column = flatWindow ? (flatWindow.left + flatWindow.right) / 2 : L * (nov ? 0.626 : 0.617)
    // The tiled skirt at the channel reaches almost to the sill.
    // Distribute the adjustment over the storeys to retain the roofline.
    const lift = nov ? 0.795 : 0
    if (nov) {
      const corners = [[1103, 31], [1424, 173], [1424, 667], [1103, 676]]
      const bottom = 2.88 + lift * 0.86
      if (flatWindow) {
        // Omit the printed second-storey window. Rescale the tiled margins
        // to keep the upper windows on the same axis as the real casements.
        const { left, right, sill, head } = flatWindow
        const sample = photoPlane(...corners)
        const xs = [0, left, right, L], ys = [edge, head, sill, bottom]
        const us = [0, 0.495, 0.69, 1], vs = [0, 0.767, 0.922, 0.982]
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) {
            if (i === 1 && j === 1) continue
            const a = us[i], b = us[i + 1], t = vs[j], s = vs[j + 1]
            wall(316, [sample(a, t), sample(b, t), sample(b, s), sample(a, s)],
              xs[i], xs[i + 1] - xs[i], ys[j + 1], ys[j], 0.027, [6, 3, 4][i], [12, 2, 1][j])
          }
        }
        for (const u of [left, right])
          box(u, (sill + head) / 2, -0.055, 0.082, head - sill, 0.202, 0xcac9bd)
        box(column, head, -0.055, right - left + 0.09, 0.076, 0.2, 0xd6d5ca)
        box(column, sill, 0.04, right - left + 0.154, 0.069, 0.288, 0xb6b6b2)
        shadow(column, sill - 0.035, right - left + 0.13, 0.29)
      } else wall(316, corners, 0, L, bottom, edge, 0.027, 12, 15)
      wall(
        316,
        [
          [1103, 665],
          [1177, 663],
          [1177, 741],
          [1103, 746],
        ],
        0,
        L,
        0.57 + lift,
        2.88 + lift * 0.86,
        0.024,
        2,
        2,
      )
      image(2, column, 1.33 + lift * 0.96, 1.57, 1.46, 0.071)
      // Tile courses around the end wall, vents and the thin roof guard.
      const stone = [0xb49784, 0xc2a790, 0xaa8d78, 0xbba28b]
      box(L / 2, lift - 0.625, 0.043, L, 2.313, 0.091, 0x594d41)
      for (let row = 0; row < 7; row++) {
        const width = L / 12
        for (let j = 0; j < 12; j++) {
          box(
            (j + 0.5) * width,
            0.355 + lift - 0.405 * row,
            0.057,
            width - 0.041,
            0.376,
            0.117,
            stone[(row + j * 3 + (j % 5)) % 4],
          )
          // The lowest courses are darker where the mortar holds moisture.
          const u = j * width,
            y = 0.355 + lift - 0.405 * row
          if (row < 4) {
            box(u + width * 0.5, y - 0.169, 0.117, width - 0.053, 0.034, 0.019, 0x907c69)
            for (let i = 0; i < 3; i++) {
              const drop = 0.038 + 0.27 * Math.sin(j * 41 + row * 23 + i * 11) ** 4
              box(u + 0.038 + i * 0.041, y + 0.183 - drop / 2, 0.118, 0.037, drop, 0.014, 0x9a816a)
            }
          }
        }
      }
      const seam = flatWindow ? flatWindow.left - 0.18 : L * 0.482
      for (const a of [L * 0.016, seam, L * 0.984]) box(a, lift + 7.329, 0.034, 0.049, 13.524, 0.019, 0x91928f)
      // Upper and lower rails and a short diagonal brace at each post.
      for (let i = 0; i < 8; i++) {
        const a = (L * i) / 8
        tube([a, edge + 0.411, 0.04], [a + 0.267, edge + 0.072, 0.04], 0.013, 0x594e43)
      }
      box(L / 2, 0.574 + lift, 0.068, L, 0.057, 0.163, 0x685852)
      for (const u of [6.53, 10.8])
        tube([u, -0.186 + lift, 0.071], [u, -0.186 + lift, 0.159], 0.115, 0x302d2a)
      for (let i = 0; i <= 8; i++)
        tube([(L * i) / 8, edge, 0.04], [(L * i) / 8, edge + 0.438, 0.04], 0.016, 0x4b4542)
      tube([0, edge + 0.391, 0.04], [L, edge + 0.391, 0.04], 0.014, 0x4b4542)
      // Small, faded paint marks on the ceramic panels.
      function marks(points, c) {
        for (let i = 1; i < points.length; i++)
          tube(
            [points[i - 1][0], points[i - 1][1] + lift, 0.047],
            [points[i][0], points[i][1] + lift, 0.047],
            0.011,
            c,
          )
      }
      marks(
        [
          [0.41, 1.06],
          [0.723, 1.38],
          [1.28, 0.868],
          [1.07, 0.699],
          [0.39, 1.288],
          [0.936, 1.791],
        ],
        0x554c45,
      )
      for (let j = 0; j < 4; j++)
        marks(
          [
            [1.59 + 0.31 * j, 1.134],
            [1.62 + 0.31 * j, 0.856],
            [1.796 + 0.31 * j, 0.805],
            [1.776 + 0.31 * j, 1.024],
          ],
          0x955647,
        )
      for (let j = 0; j < 3; j++) {
        const a = 3.428 + 0.243 * j
        marks(
          [
            [a, 1.131],
            [a + 0.215, 1.328],
          ],
          0x4d7096,
        )
        marks(
          [
            [a, 1.348],
            [a + 0.215, 1.122],
          ],
          0x4d7096,
        )
      }
      marks(
        Array.from({ length: 26 }, (_, j) => [
          3.777 + 0.54 * Math.cos(j * 0.251),
          1.108 + 0.497 * Math.sin(j * 0.251),
        ]),
        0x647e97,
      )
      marks(
        [
          [4.97, 0.741],
          [5.351, 1.182],
          [4.795, 0.983],
          [5.347, 0.812],
          [4.983, 1.337],
          [4.974, 0.704],
        ],
        0x625957,
      )
    } else {
      wall(
        306,
        [
          [149, 254],
          [470, 83],
          [480, 823],
          [150, 755],
        ],
        0,
        L,
        0.57,
        edge,
        0.024,
        12,
        16,
      )
    }
    for (let n = 0; n < 5; n++) {
      const y = flatWindow && n >= 2
        ? flatWindow.head + 0.28 + (n - 2) * (edge - 1.3 - flatWindow.head) / 3
        : 0.58 + pitch * n + lift * (1 - n / 5)
      box(L / 2, y, 0.039, L, 0.045, 0.078, 0x96999b)
      if (nov && n === 0) box(column, y + 0.69, 0.09, 1.66, 0.077, 0.182, 0xc5cbc5)
    }
  }
  const grey = [
    [
      [708, 363],
      [793, 385],
      [793, 496],
      [708, 480],
    ],
    [
      [794, 385],
      [879, 406],
      [879, 512],
      [794, 497],
    ],
  ]
  const tealPanels = [
    [
      [610, 275],
      [699, 258],
      [699, 365],
      [610, 380],
    ],
    [
      [699, 258],
      [785, 238],
      [785, 353],
      [699, 365],
    ],
  ]
  const white = [
    [
      [980, 102],
      [1094, 58],
      [1094, 225],
      [980, 266],
    ],
    [
      [980, 266],
      [1094, 226],
      [1094, 375],
      [980, 408],
    ],
  ]
  // The stairs put the flat half a flight above the printed window grid.
  // Keep all five storeys, fitting the other panels to the real opening.
  function yardPanel(u, w, n) {
    if (!flatWindow || flatWindow.left < u || flatWindow.right > u + w) return false
    const { left, right, sill, head } = flatWindow
    const mid = (left + right) / 2, width = right - left
    // The tiled porch already includes the ground-floor window below the kitchen.
    if (openBay && n === 0) return true
    const lower = openBay ? 0.56 + pitch : sill - 0.95, upper = head + 0.41
    if (n === 1) {
      const concrete = [[1058, 257], [1081, 251], [1081, 353], [1058, 359]]
      for (const [a, b, lo, hi] of [[u, u + w, lower, sill], [u, left, sill, head],
        [right, u + w, sill, head], [u, u + w, head, upper]]) {
        const count = Math.ceil((b - a) / 0.64)
        for (let i = 0; i < count; i++)
          wall(316, concrete, a + i * (b - a) / count, (b - a) / count, lo, hi, 0.021, 1, 3)
      }
      for (const x of [left, right]) box(x, (sill + head) / 2, -0.056, 0.081, head - sill, 0.193, 0xd1d1c6)
      box(mid, head, -0.052, width + 0.074, 0.07, 0.186, 0xd1d1c6)
      box(mid, sill, 0.046, width + 0.15, 0.072, 0.311, 0xbabbbb)
      shadow(mid, sill - 0.028, width + 0.14, 0.31)
      if (openBay) {
        box(mid, lower + 0.87, 0.032, w, 0.031, 0.049, 0x909294)
        box(mid + 0.43, lower + 0.61, 0.051, 0.34, 0.214, 0.056, 0x525454)
        for (let j = 0; j < 4; j++) box(mid + 0.43, lower + 0.54 + j * 0.045, 0.084, 0.32, 0.018, 0.033, 0x909294)
      }
    } else {
      const step = (0.56 + 5 * pitch - upper) / 3
      const lo = n === 0 ? lower - pitch : upper + (n - 2) * step
      const hi = n === 0 ? lower : lo + step
      if (n === 0) wall(316, [[1103, 665], [1177, 663], [1177, 741], [1103, 746]],
        u, w, 0.56, lo, 0.024, 3, 2)
      wall(316, white[n % 2], u, w, lo, hi, 0.021, 4, 3, [0.5, 0.52, 0.59, 0.52])
      box(mid, lo + (hi - lo) * 0.214, 0.062, w * 0.619, 0.068, 0.151, 0xbfc1bf)
      box(u + w / 2, hi, 0.032, w, 0.033, 0.06, 0x909294)
    }
    return true
  }
  function bay(u, w, n) {
    if (yardPanel(u, w, n)) return
    const y = 0.56 + n * pitch
    // Two bays of the photo skin give way to the recessed windows.
    if (rearFlat && u < 2 * w && (n === 1 || n === 2)) {
      if (n === 2) {
        wall(316, white[0], u, w, 6.97, y + pitch, 0.021, 4, 3, [0.5, 0.52, 0.59, 0.52])
        box(u + w / 2, 7.45, 0.056, w * 0.619, 0.068, 0.151, 0xbfc1bf)
      } else {
        // Only the tiled panel below the sill survives from this storey.
        const apron = [[1058, 257], [1081, 251], [1081, 353], [1058, 359]]
        for (let i = 0; i < 5; i++)
          wall(316, apron, u + i * w / 5, w / 5, y, 5.45, 0.021, 1, 3)
        box(u + w / 2, 5.427, 0.065, w * 0.85, 0.076, 0.174, 0xbfc1bf)
        shadow(u + w / 2, 5.377, w * 0.85, 0.31)
      }
      return
    }
    const cell = n % 2
    const k = nov ? 316 : forward && L > 43 ? 306 : 307
    wall(k, (nov ? white : k === 307 ? tealPanels : grey)[cell], u, w, y, y + pitch, 0.021, 4, 3,
      [0.5, 0.52, 0.59, 0.52])
    box(u + w * 0.5, y + 0.619, 0.068, w * 0.619, 0.071, 0.159, 0xbfc1bf)
    shadow(u + w * 0.5, y + 0.617, w * 0.694, 0.26)
  }
  function stair() {
    const u = doors[0].u
    if (openBay) terrace(u, 0, 3.47, 4.16)
    const start = openBay ? 0 : entry(u, nov ? 20 : 21, { roof: false, threshold: 0.232 })
    if (!openBay) box(u, start, 0.756, 2.83, 0.18, 1.69, 0x938e89)
    if (!openBay) box(u, start + 0.14, 0.753, 2.98, 0.11, 1.77, nov ? 0x868886 : teal)
    if (nov && !openBay) {
      // Return the maroon ceramic bands around the recessed stair.
      for (const side of [-1, 1]) {
        const x = u + 1.406 * side
        box(x, 7.796, 0.04, 0.108, 14.24, 0.049, 0x805952)
        box(u + 1.1 * side, start + 0.196, 0.739, 0.048, 0.42, 1.36, 0x525150)
        tube([u + 1.1 * side, start + 0.457, 0.032], [u + 1.1 * side, start + 0.457, 1.431], 0.021)
        tube([u + 1.1 * side, start + 0.45, 1.412], [u + 1.1 * side, start + 0.07, 1.412], 0.019)
      }
      box(u, start + 0.004, 1.599, 2.82, 0.044, 0.095, 0x403e3a)
      box(u - 0.92, start + 0.8, 0.177, 0.34, 0.169, 0.38, 0xdad7c6)
      box(u, start - 0.584, 0.061, 2.86, 1.011, 0.042, 0x654844)
      shadow(u, start, 3.52, 2.191)
    }
    for (let n = 0; n < levels.length; n++) {
      const y = 0.56 + n * pitch
      if (nov) {
        for (const [s, t] of [
          [0, u - 1.47],
          [u + 1.47, L],
        ]) {
          if (yardPanel(s, t - s, n)) continue
          wall(
            316,
            [
              [844, 179],
              [944, 136],
              [944, 274],
              [844, 303],
            ],
            s,
            t - s,
            y,
            y + pitch,
            0.026,
            4,
            3,
          )
        }
      } else {
        for (const sign of [-1, 1]) {
          const a = sign < 0 ? 0 : u + 1.29,
            b = sign < 0 ? u - 1.29 : L
          wall(
            307,
            [
              [792, 237],
              [895, 214],
              [895, 335],
              [792, 351],
            ],
            a,
            b - a,
            y,
            y + pitch,
            0.026,
            4,
            3,
          )
        }
      }
      if (openBay) {
        for (const [a, b] of [[0, u - 1.47], [u + 1.47, L]]) {
          if (flatWindow && a > 0) continue
          box((a + b) / 2, y, 0.042, b - a, 0.04, 0.083, 0x939596)
        }
        continue
      }
      const width = nov ? 2.93 : 2.58
      if (n) {
        if (nov)
          wall(
            316,
            [
              [751, 207],
              [834, 174],
              [834, 282],
              [751, 313],
            ],
            u - width / 2,
            width,
            y,
            y + pitch,
            0.027,
          )
        else
          wall(
            307,
            [
              [917, 200],
              [988, 186],
              [988, 316],
              [917, 329],
            ],
            u - width / 2,
            width,
            y,
            y + pitch,
            0.028,
          )
        box(u, y + 0.052, 0.068, width, 0.062, 0.13, nov ? 0x594743 : 0x969494)
        if (nov) {
          box(u, y + 0.274, 0.043, width - 0.087, 0.363, 0.046, 0x79554e)
          box(u, y + pitch - 0.343, 0.041, width - 0.087, 0.625, 0.043, 0x704d46)
          box(u, y + 0.477, 0.089, width - 0.086, 0.055, 0.208, 0xa39886)
        }
      } else {
        if (!nov) {
          box(u, 1.63, 0.061, width, 2.15, 0.067, teal)
          box(u, start + 0.48, 0.085, width, 0.54, 0.067, teal)
        }
      }
      box(L * 0.5, y, 0.042, L, 0.04, 0.083, 0x939596)
    }
    if (!nov)
      for (const side of [-1, 1])
        box(u + side * 1.25, eaves * 0.5, 0.091, 0.073, eaves - 0.34, 0.11, 0xbebfc1)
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
    box(u, 7.98, 0.051, w, 14.91, 0.08, 0x46494a)
    for (const side of [-1, 1]) box(u + side * (w * 0.5 - 0.042), 8.036, 0.641, 0.082, 14.95, 1.271, 0xb3b0a7)
    box(u, 15.22, 0.632, w, 0.166, 1.32, 0x5c605e)
    box(u, 15.55, 1.208, w - 0.022, 0.632, 0.16, nov ? 0xbabbba : teal)
    for (let n = 0; n < 5; n++) {
      const a = j * 7 + n * 3 + (id === 69713250 ? 2 : 0)
      const y = 0.653 + n * pitch
      arc(u, w, y, a)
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
  if (!nov && forward && L > 43) {
    const w = L / 16
    for (let j = 0; j < 16; j++) {
      const u = (j + 0.5) * w
      if (!balconyBays.includes(j)) {
        for (const n of levels) bay(j * w, w, n)
      } else stack(u, w, j)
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
    for (let i = 0; i < 16; i++)
      box((i + 0.5) * w, 15.428, 0.116, w - 0.033, 0.835, 0.25, balconyBays.includes(i) ? teal : 0xc7c9c8)
    return
  }
  if ((!nov && L > 11.2) || (nov && forward && L > 11.9 && L < 14.2)) {
    endPanel()
    return
  }
  if (nov && forward && angle < -1 && L > 17) {
    // The apartment wall is set back behind the brick extension. Paired
    // curved loggias alternate with four plain window columns.
    const count = L > 30 ? 14 : 7,
      w = L / count
    const projecting = L > 30 ? [2, 3, 8, 9] : [2, 3, 4]
    for (let j = 0; j < count; j++) {
      const u = (j + 0.5) * w
      if (projecting.includes(j)) stack(u, w, j)
      else for (const n of levels) bay(j * w, w, n)
      box(u, 15.47, 0.03, w - 0.024, 0.914, 0.1, 0xc9caca)
      if (!projecting.includes(j)) box(u, 15.43, 0.089, 0.21, 0.19, 0.032, 0x505355)
    }
    return
  }
  const count = Math.max(1, Math.round(L / 3.12))
  if (doors.length === 1 && L > 8.65 && L < 11) stair()
  else {
    for (let j = 0; j < count; j++) {
      const u = ((j + 0.5) * L) / count
      for (const n of levels)
        if (n || !doors.some((v) => Math.abs(v.u - u) < 2)) bay((j * L) / count, L / count, n)
    }
    for (const { u } of doors) entry(u)
  }
  box(L / 2, 15.41, 0.068, L, 0.87, 0.149, nov ? 0xcececd : L > 8 ? 0xabb0ae : teal)
  for (let u = 1.46; u < L; u += 3.21) box(u, 15.59, 0.155, 0.297, 0.184, 0.039, 0x575a59)
}
