import { lockerEnd } from './eastLayout.js'
// Station neighbourhood. July 2020 photographs 186283–6 and 186258.
// The cabinets at Nos. 7, 8 and 9 and the steps are physical walk obstacles.
export function railHomes({
  id,
  L,
  angle,
  forward,
  rect,
  local,
  box,
  doors,
  wall,
  tile,
  tube,
  pipe,
  entry,
  eaves,
  at,
  image,
  shadow,
  solid,
}) {
  const five = id === 138475038,
    seven = id === 138475042,
    eight = id === 138475045,
    nine = id === 138475048
  const end = L < 15
  const top = eaves - 0.119
  const steel = 0x4a4540
  const brick = seven
    ? [
        [640, 316],
        [724, 326],
        [724, 465],
        [640, 461],
      ]
    : [
        [663, 264],
        [840, 293],
        [840, 377],
        [663, 351],
      ]
  const brickTile = (l, r, hi = top) =>
    tile(seven ? 284 : 286, brick, l, r, 0.56, hi, seven ? 1.24 : 2.68, seven ? 2.13 : 1.13)
  const pane = (u, n, wide = false, yellow = false) => {
    const y = 1.13 + n * 2.984,
      w = wide ? 1.82 : 1.22
    if (wide)
      wall(
        286,
        [
          [391, 352],
          [450, 327],
          [451, 445],
          [392, 464],
        ],
        u - w / 2,
        w,
        y,
        y + 1.54,
        0.041,
      )
    else if (yellow)
      wall(
        284,
        [
          [731, 344],
          [812, 354],
          [812, 448],
          [731, 439],
        ],
        u - w / 2,
        w,
        y,
        y + 1.54,
        0.042,
      )
    else
      wall(
        286,
        n
          ? [
              [923, 301],
              [987, 309],
              [987, 437],
              [923, 428],
            ]
          : rect(905, 559, 975, 689),
        u - w / 2,
        w,
        y,
        y + 1.54,
        0.042,
      )
    box(u, y - 0.033, 0.129, w + 0.12, 0.085, 0.239, 0xbab3a6)
    box(u, y + 1.573, 0.068, w + 0.326, 0.133, 0.133, 0x999587)
    shadow(u, y - 0.064, w + 0.28, 0.31)
  }
  function locker(u, w, c, depth = 0.78) {
    const y = at(u, 0.45)
    box(u, y + 0.547, depth * 0.5, w, 1.26, depth, c)
    box(u, y + 1.186, depth * 0.5, w + 0.096, 0.071, depth + 0.13, 0x565453)
    for (let i = 0; i < 2; i++) {
      const a = u + ((i - 0.5) * w) / 2
      box(a, y + 0.596, depth, w * 0.487, 1.149, 0.058, i ? c : eight ? 0x416b63 : 0x5e5549)
      const edge = u + (i - 0.5) * (w - 0.093)
      for (const h of [0.28, 0.96]) box(edge, y + h, depth + 0.045, 0.049, 0.116, 0.043, steel)
      for (const h of [0.079, 0.139, 0.211])
        box(a, y + h, depth + 0.034, w * 0.27, 0.018, 0.018, 0x34312a)
      box(u + (i - 0.5) * 0.132, y + 0.716, depth + 0.048, 0.041, 0.19, 0.076, steel)
    }
    shadow(u, 1.48, w + 0.47, 0.5)
  }
  // Keep the photographed positions and tilt. The wall brackets,
  // receiver heads and short loops of cable are estimates.
  function dish(u, y, dia) {
    // The highest dish at No. 52 sits above the flat roof. Anchor its
    // bracket below the fascia and carry the mast up past the edge.
    const h = Math.min(y, top - .25), rim = .5 * dia
    box(u, h - .094, .059, .125, .353, .083, steel)
    tube([u, h, .075], [u, h, .375], .032, steel)
    tube([u, h - .242, .076], [u, h, .34], .019, steel)
    if (y > h) tube([u, h, .375], [u, y, .375], .029, steel)
    const point = (k, r, back = 0) => {
      const a = k * Math.PI / 8, side = Math.cos(a) * r
      return local(u + rim * side, y + rim * r * Math.sin(a), .375 + .135 * r * r + .086 * side - back)
    }
    const centre = local(u, y, .375)
    for (let j = 0; j < 16; j++) {
      const a = point(j, .55), b = point(j + 1, .55), l = point(j, 1), r = point(j + 1, 1)
      solid.face([centre, a, b], 0xb5b8b9, null, [0, 1, 2])
      solid.face([a, l, r, b], 0xb5b8b9)
      solid.face([l, point(j, 1, .023), point(j + 1, 1, .023), r], 0x797d7d)
    }
    const feed = [u - .1, y, .756]
    tube([u, y - rim, .51], feed, .014, steel)
    tube(feed, [u - .076, y, .659], .037, 0xd0caba)
    // A drip loop before the cable enters the brickwork below the bracket.
    const loop = [u + .13, h - .441, .106]
    tube([u, h, .28], loop, .009, 0x383635)
    tube(loop, [u + .172, h - .287, .01], .009, 0x383635)
  }
  if (seven || eight || nine) {
    if (end) {
      if (!forward && eight) {
        // One perspective projection from the eaves down past both sills.
        // The van and cabinets at the foot of the photo stay out of the crop.
        wall(
          286,
          [
            [651, 198],
            [1337, 348],
            [1339, 664],
            [650, 735],
          ],
          0,
          L,
          0.73,
          top,
          0.022,
          16,
          10,
        )
        tile(286, brick, 0, L, 0.53, 0.73, 2.68, 1)
        // The cabinets sit either side of a short stack of reclaimed brick.
        for (let row = 0; row < 4; row++) {
          const y = at(6.09, 0.33) + row * 0.083
          for (let i = 0; i < 4 - Math.floor(row / 2); i++)
            box(5.74 + 0.25 * i + 0.07 * row, y + 0.034, 0.27, 0.241, 0.081, 0.38,
              [0x7f4a37, 0x85422d, 0x985d44, 0x725344][(i + row) % 4], (i - row) * 0.063)
        }      } else if (!forward && nine) {
        brickTile(0, L)
        wall(
          285,
          [
            [821, 277],
            [1180, 327],
            [1180, 650],
            [821, 648],
          ],
          4.05,
          5.93,
          0.94,
          top,
          0.021,
          10,
          8,
        )
        wall(285, rect(641, 527, 696, 599), 0.91, 0.87, 1.52, 2.69, 0.037)
      } else if (forward && seven) {
        brickTile(0, L)
        for (const u of [3.795, 8.726]) for (const n of [0, 1]) pane(u, n, false, n && u < 5)
        for (const u of [5.86, 6.52])
          for (const n of [0, 1])
            wall(284, rect(890, 359, 911, 395), u, 0.367, 1.934 + 2.932 * n, 2.61 + 2.932 * n, 0.04)
        dish(L - 1.24, 4.22, 0.822)
        dish(L - 0.43, 4.22, 0.735)
        dish(1.02, 4.45, 1.06)
        // The pair of vent stacks visible above the hipped end.
        for (const u of [3.31, 8.86]) {
          box(u, eaves + 0.93, -2.74, 0.78, 1.94, 0.73, 0xaaa28f)
          box(u, eaves + 1.94, -2.74, 0.89, 0.12, 0.84, 0x625c55)
        }
      } else {
        brickTile(0, L)
        for (const u of [0.327 * L, 0.69 * L]) for (let n = 0; n < 2; n++) pane(u, n)
      }
      if (lockerEnd(id, forward)) {
        if (!seven) {
          // Paired brick flues at No. 9 and the smaller cluster behind
          // the dormer at No. 8. These replace the generic ridge vents.
          const flues = eight
            ? [[8.16, 2.37, 1.26], [2.6, 8.92, 1.34], [2.6, 11.12, 1.29], [8.16, 20.25, 1.25]]
            : [[2.77, 2.84, 1.96], [8.37, 2.84, 1.84], [2.11, 16.52, 1.36], [7.61, 22.6, 1.42]]
          for (const [u, d, h] of flues) {
            box(u, eaves + h / 2, -d, 0.68, h, 0.75, 0xa79d90)
            for (let y = h - 0.18; y > 0.33; y -= 0.147)
              box(u, eaves + y, -d, 0.697, 0.025, 0.769, 0x81796e)
            box(u, eaves + h, -d, 0.777, 0.117, 0.864, 0x655f59)
          }
          const high = eaves + (eight ? 4.57 : 2.46)
          tube([1.91, eaves, -6.92], [1.91, high, -6.92], 0.024, steel)
          for (const h of [high - 0.21, high - 0.36])
            tube([1.61, h, -6.92], [2.21, h, -6.92], 0.015, steel)
          tube([0, top - 0.28, 0.085], [L - 0.15, top - 0.28, 0.085], 0.015, steel)
          const riser = eight ? 8.01 : L - 1.14
          tube([riser, 0.64, 0.074], [riser, top - 0.28, 0.074], 0.019, steel)
        }
        const colour = eight ? 0x33605a : 0x694e41
        locker(1.78, 2.26, colour)
        locker(L - 1.13, 1.67, colour)
        for (let n = 0; n < 2; n++)
          tube([0.05, 2.91 + n * 0.26, 0.055], [L - 0.08, 2.91 + n * 0.26, 0.055], 0.019)
      }
    } else {
      brickTile(0, L)
      for (let i = 0; i < 8; i++) {
        const u = ((i + 0.5) * L) / 8
        for (let n = 0; n < 2; n++)
          if (n || !doors.some((d) => Math.abs(d.u - u) < 1.544)) pane(u, n, i === 1 || i === 6, i % 3 === 0)
      }
      for (const { u } of doors) {
        entry(u, 20, {
          tent: eight,
          roof: !nine,
          d: 1.037,
          w: 1.192,
          canopy: eight ? 0x434044 : 0x82584b,
          threshold: 0.116,
        })
        locker(u + 1.73, 0.842, eight ? 0x386453 : 0x7b5445)
      }
      if (doors.length) {
        if (eight || nine) pipe(0.31)
        tube([0, 2.93, 0.12], [L, 2.93, 0.12], 0.025)
        for (const { u } of doors) tube([u - 0.81, 2.93, 0.13], [u - 0.81, 0.43, 0.13], 0.028)
      }
      if (seven && forward) dish(20.47, 4.26, 1.17)
    }
    return
  }
  if (five) {
    // The two slender aerials in 186283 sit well forward of the ridge.
    if (L > 36) {
      for (const u of [6.1, 24.5]) {
        const high = eaves + (u < 10 ? 3.24 : 2.88)
        tube([u, eaves, -12.3], [u, high, -12.3], 0.033, steel)
        tube([u - 0.81, high - 0.15, -12.3], [u + 0.83, high - 0.15, -12.3], 0.026, steel)
        for (let i = -2; i <= 2; i++) {
          const x = u + 0.33 * i
          tube([x, high - 0.15, -12.64], [x, high - 0.15, -11.96], 0.017, 0x777875)
        }
      }
    }
    // The mapped brickwork steps forward at both projecting loggias.
    if (L < 1.4) return
    brickTile(0, L)
    if (L < 3.45) {
      // The short return at No. 5 in 186283. The railing and the balcony
      // door are at different depths. Sample the sash ABOVE the railing so
      // a second copy of the rails doesn't appear on the brick wall.
      const mid = L / 2, width = L - .1, brown = 0x583330, blue = 0x253346
      const left = .16 * L, right = .741 * L, split = (left + right) / 2
      wall(283, [[431, 378], [528, 389], [528, 476], [431, 469]],
        left, right - left, 4.36, 5.91, .04)
      box((left + split) / 2, 4, .043, split - left, .73, .048, 0x6a6d76)
      for (const x of [left, split, right]) {
        const low = x === right ? 4.36 : 3.635
        box(x, (low + 5.91) / 2, .063, .055, 5.91 - low, .069, 0x86888c)
      }
      box(split, 5.98, .043, right - left + .3, .14, .097, 0x999587)
      box((right + split) / 2, 4.36, .103, right - split + .1, .067, .21, 0xbcb6aa)

      // The lower room has a plank skirt and eight narrow glazed lights.
      // Register the dividers with the photograph's staggered crosspieces.
      // Its corners match the walking obstacle in eastLayout.js.
      const sill = 1.71, head = 3.499, pitch = width / 8
      box(mid, 1.965, .334, width, 3.07, .66, 0x68403b)
      wall(283, [[429, 565], [593, 567], [593, 770], [429, 792]],
        .05, width, .43, head, .67, 8, 5)
      for (let j = 0; j <= 8; j++) {
        const x = .05 + j * pitch
        box(x, (head + sill) / 2, .676, .038, head - sill, .02, brown)
        if (j < 8) box(x + pitch / 2, j % 2 ? 2.48 : 2.68, .677, pitch - .038, .04, .022, brown)
      }
      for (const y of [sill, 2.31, 3.115]) box(mid, y, .679, width + .016, .052, .024, brown)
      for (const x of [.056, L - .056]) {
        for (let j = 0; j < 4; j++)
          box(x, 1.964, .095 + j * .16, .033, 3.069, .153, j % 2 ? 0x78463e : 0x703a36)
      }

      // The open balcony above has a dark blue rail with returns all the
      // way to the wall. The lower bar sits just above the slab.
      box(mid, 3.568, .4, L + .04, .138, .89, 0x727170)
      for (const y of [3.705, 4.391]) {
        box(mid, y, .823, L, .043, .047, blue)
        for (const x of [.051, L - .051]) box(x, y, .407, .045, .043, .824, blue)
      }
      for (let j = 0; j < 19; j++) {
        const x = .051 + (L - .102) * j / 18
        box(x, 4.001, .823, .024, .758, .024, blue)
      }
      for (const x of [.051, L - .051]) for (let j = 1; j <= 5; j++)
        box(x, 4.044, .823 - .142 * j, .024, .686, .024, blue)
    } else if (L < 8.5) {
      if (L < 6.6) {
        pane(L * 0.52, 0)
        pane(L * 0.52, 1)
        box(L * 0.44, 0.591, 0.411, 2.52, 0.103, 0.874, 0x784a42)
        dish(0.297, 2.52, 1.03)
      } else {
        for (const x of [0.285, 0.71]) for (const n of [0, 1]) pane(x * L, n, n === 1)
      }
    } else {
      const count = Math.round(L / 3.36)
      for (let i = 0; i < count; i++) {
        const u = ((i + 0.5) * L) / count
        for (let n = 0; n < 2; n++)
          if (!doors.some((d) => Math.abs(d.u - u) < 1.42) || n) pane(u, n, i % 2 === 1)
      }
      for (const { u } of doors) entry(u, 20, { canopy: 0x77594d })
      if (doors.length) {
        box(L / 2, top + 0.736, -3.65, 1.822, 1.534, 0.917, 0xada7a1)
        box(L / 2, top + 1.53, -3.65, 2.06, 0.092, 1.048, steel)
      }
    }
    return
  }
  // No. 52. Glassed-in end gallery and fixed ladder on the road side.
  if (!end && doors.length) {
    wall(
      258,
      [
        [468, 421],
        [1141, 308],
        [1140, 536],
        [468, 570],
      ],
      13.14,
      L - 13.14,
      2.846,
      top,
      0.023,
      18,
      10,
    )
    tile(258, rect(1036, 467, 1120, 528), 0, 13.14, 0.56, top, 1.779, 1.42)
    tile(258, rect(1036, 467, 1120, 528), 13.14, L, 0.56, 2.846, 1.779, 1.42)
    for (const u of [1.73, 5.18, 8.77, 11.94]) image(9, u, 4.81, 1.8, 1.225)
    for (const u of [2.57, 5.3, 10.8, 14.8, 19.42, 26.67, 29.789])
      wall(
        258,
        [
          [971, 381],
          [1104, 365],
          [1104, 445],
          [971, 460],
        ],
        u - 1.16,
        2.32,
        1.166,
        2.763,
        0.047,
      )
    for (const { u } of doors) entry(u, 23, { w: 1.66, d: 0.95 })
    for (const u of [7.6, 21.07]) {
      box(u, 7.618, -4.168, 1.815, 1.477, 1.13, 0x99968b)
      box(u, 8.441, -4.168, 2.52, 0.129, 1.84, steel)
    }
  } else if (end && !forward) {
    wall(
      258,
      [
        [1163, 299],
        [1392, 395],
        [1392, 691],
        [1163, 710],
      ],
      0,
      L,
      0.61,
      top,
      0.023,
      8,
      8,
    )
    // In 186258 the ladder is bolted to the pale brick pier, not the
    // panel joint to its left. Register both stiles with their shadows.
    const ladder = [2.74, 4.02], iron = 0x36383b
    for (const u of ladder) {
      tube([u, 1.92, 0.233], [u, 7.79, 0.233], 0.039, iron)
      for (const y of [2.07, 3.61, 5.15, 6.69])
        box(u, y, 0.133, 0.089, 0.054, 0.248, iron)
    }
    for (let j = 0; j < 20; j++) {
      const y = 1.98 + j * 0.3
      tube([ladder[0], y, 0.231], [ladder[1], y, 0.231], 0.018, iron)
    }
    // Open gallery over a glazed room. Leave the original reflections
    // visible between four white sashes and retain the dark bay below.
    const left = 5.48, right = 10.38, mid = (left + right) / 2, span = right - left
    const white = 0xd5d8d5, concrete = 0xb6b6b3
    for (const u of [left, right]) box(u, 4.43, 0.22, 0.122, 4.92, 0.45, concrete)
    box(mid, top - 0.063, 0.248, span + 0.38, 0.158, 0.52, 0x93918a)
    box(mid, 4.006, 0.257, span + 0.22, 0.199, 0.548, concrete)
    box(mid, 2.059, 0.188, span + 0.24, 0.086, 0.398, white)
    const sashes = [6.87, 7.68, 8.48, 9.46, 10.25]
    for (const u of sashes) box(u, 2.941, 0.066, 0.069, 1.708, 0.114, white)
    for (const y of [2.134, 3.779]) box(8.56, y, 0.084, 3.434, 0.085, 0.118, white)
    // Six subdivisions of pale infill, with a double horizontal grid.
    for (let j = 0; j < 6; j++)
      box(left + (j + 0.5) * span / 6, 4.612, 0.34, span / 6, 0.976, 0.038, j % 2 ? 0xafa99a : 0xb7b3a9)
    for (let j = 0; j <= 6; j++)
      box(left + j * span / 6, 4.602, 0.371, 0.046, 1.05, 0.063, iron)
    for (const y of [4.135, 4.463, 4.791, 5.119])
      box(mid, y, 0.386, span + 0.054, 0.046, 0.056, iron)
  } else {
    tile(258, rect(1036, 467, 1120, 528), 0, L, 0.56, top, 1.779, 1.42)
    if (!end) {
      dish(11.34, 7.34, 1.37)
      dish(25.03, 3.22, 1.04)
      pipe(17.8)
    }
    const n = end ? 2 : 9
    for (let j = 0; j < n; j++)
      for (let i = 0; i < 2; i++) image(8 + (j % 4), (L * (j + 0.5)) / n, 1.13 + i * 3.024, 1.97, 1.61)
  }
}
