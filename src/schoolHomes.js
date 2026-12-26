import { photoPlane, photoWall } from './projection.js'

// DomoPhoto 186310–315. Two flat plans occur on both sides of the road,
// with the staircases on the east. Measurements in the photographs use
// the SW and SE corners, just below the cornice and at the plinth.
export const schoolRow = new Map([
  [183583319, 3],
  [175525469, 5],
  [175525465, 7],
  [146972225, 6],
  [146972226, 8],
  [137880257, 9],
])
// The part of a window picture that can light up at night: middle and size.
const glass = [0.5, 0.5, 1, 1]
// Windows inside the pictures of the end walls: share of the wall's length, width and sill.
const endWindows = {
  3: [[0.307, 1.35, 4.88], [0.704, 0.95, 4.88], [0.726, 0.9, 1.09]],
  5: [[0.328, 1.5, 4.71], [0.719, 0.85, 4.71]],
  7: [[0.303, 1.3, 4.88], [0.716, 0.95, 4.88]],
  6: [[0.328, 1.45, 4.97], [0.702, 0.95, 4.97], [0.324, 1.5, 1.45], [0.723, 0.95, 1.45]],
  8: [[0.329, 1.5, 4.97], [0.741, 0.95, 4.97]],
  9: [[0.358, 1.2, 4.6], [0.589, 1.2, 4.6], [0.84, 1.1, 4.6]],
}
const dark = 0x443d36,
  zinc = 0x888c91
const ends = {
  3: [
    0,
    [
      [104, 313],
      [645, 149],
      [645, 729],
      [104, 704],
    ],
    0.56,
  ],
  5: [
    1,
    [
      [54, 348],
      [425, 130],
      [425, 718],
      [54, 695],
    ],
    0.92,
  ],
  7: [
    2,
    [
      [985, 244],
      [1392, 366],
      [1392, 738],
      [985, 787],
    ],
    0.83,
  ],
  6: [
    3,
    [
      [185, 331],
      [707, 174],
      [707, 707],
      [185, 690],
    ],
    0.55,
  ],
  8: [
    4,
    [
      [132, 321],
      [482, 124],
      [482, 681],
      [132, 658],
    ],
    0.64,
  ],
  9: [
    5,
    [
      [932, 310],
      [1405, 414],
      [1405, 700],
      [932, 773],
    ],
    0.59,
  ],
}
const front = {
  3: [
    0,
    [
      [653, 151],
      [1408, 427],
      [1408, 698],
      [653, 752],
    ],
  ],
  5: [
    1,
    [
      [441, 130],
      [1435, 454],
      [1435, 701],
      [441, 705],
    ],
  ],
  6: [
    3,
    [
      [716, 176],
      [1355, 465],
      [1355, 645],
      [716, 704],
    ],
  ],
  8: [
    4,
    [
      [493, 125],
      [1407, 421],
      [1407, 649],
      [493, 674],
    ],
  ],
}
// Apply an entire plane only where it is unobstructed. Finish occluded
// areas using masonry and individual windows from the same street.
export function schoolHomes(side, skin) {
  const { id, L, forward, local, doors, box, tube, eaves, shadow, entry, solid } = side
  const photo = photoWall(skin, local)
  const no = schoolRow.get(id),
    end = L < 15,
    plaster = no === 3 || no === 5 || no === 7
  const top = eaves - 0.184
  const sill = (u, y, w) => {
    box(u, y - 0.042, 0.113, w + 0.135, 0.064, 0.233, 0xb6b0a4)
    box(u, y - 0.012, 0.179, w + 0.171, 0.026, 0.203, 0xd4d2c8)
    shadow(u, y - 0.079, w + 0.28, 0.29)
  }
  const mortar = (tile, points, span, height) => {
    const nx = Math.round(L / span),
      ny = Math.round((top - 0.51) / height)
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++)
        photo(
          tile,
          points,
          (i * L) / nx,
          L / nx,
          0.51 + (j * (top - 0.51)) / ny,
          0.51 + ((j + 1) * (top - 0.51)) / ny,
          0.011,
          1,
          1,
        )
  }
  if (plaster) {
    if (end && forward && no === 3)
      mortar(
        0,
        [
          [513, 252],
          [607, 223],
          [607, 482],
          [513, 486],
        ],
        1.96,
        3.24,
      )
    else if (!end && doors.length)
      mortar(
        0,
        [
          [671, 286],
          [739, 300],
          [739, 459],
          [671, 449],
        ],
        1.55,
        1.89,
      )
    else
      mortar(
        2,
        [
          [998, 339],
          [1083, 353],
          [1083, 633],
          [998, 636],
        ],
        1.55,
        1.89,
      )
    for (const [y, d, c] of [
      [0.19, 0.286, 0x997e68],
      [0.257, 0.21, 0xe8d5b7],
      [0.298, 0.12, 0xb39c86],
      [0.35, 0.09, 0xe0ccb2],
    ])
      box(L / 2, eaves - y, d * 0.44, L + d, 0.055, d, c)
  } else
    mortar(
      3,
      [
        [369, 415],
        [435, 405],
        [435, 519],
        [369, 527],
      ],
      1.39,
      2.11,
    )
  box(L / 2, 0.455, 0.04, L, 0.092, 0.132, 0x70695e)
  const win = [
    [
      0,
      [
        [750, 235],
        [806, 252],
        [806, 378],
        [750, 368],
      ],
    ],
    [
      0,
      [
        [752, 534],
        [807, 535],
        [807, 674],
        [752, 671],
      ],
    ],
    [
      3,
      [
        [784, 264],
        [828, 280],
        [828, 402],
        [784, 389],
      ],
    ],
    [
      4,
      [
        [598, 218],
        [656, 236],
        [656, 348],
        [598, 333],
      ],
    ],
    [
      5,
      [
        [780, 389],
        [855, 374],
        [855, 491],
        [780, 498],
      ],
    ],
    [
      5,
      [
        [697, 409],
        [751, 398],
        [751, 506],
        [697, 511],
      ],
    ],
    [
      2,
      [
        [388, 408],
        [437, 401],
        [437, 504],
        [388, 512],
      ],
    ],
  ]
  const pane = (u, k, j, w = 1.39, balconyDoor = false) => {
    const y = 1.19 + 3.32 * k
    const [tile, sample] = win[j]
    photo(tile, sample, u - w / 2, w, y, y + 1.64, 0.043, 2, 2, glass)
    if (!balconyDoor) sill(u, y, w)
  }
  // The same picture again over a window inside a whole-wall picture, so that it can light up.
  const relight = (tile, project, u, low, bottom, w = 1.24) => {
    const [a, b] = [u / L - w / 2 / L, u / L + w / 2 / L], [s, t] = [low + 1.5, low].map((y) => (top - y) / (top - bottom))
    photo(tile, [project(a, s), project(b, s), project(b, t), project(a, t)], u - w / 2, w, low, low + 1.5, 0.031, 2, 2, glass)
  }
  if (end) {
    const [tile, points, y] = ends[no]
    // Under a tree or car, stop the projected image at the last
    // unobstructed brick course and restore the lower window in 3D.
    const masked = plaster || no === 9 || no === 8
    if (forward) {
      const cut = masked ? (no === 3 ? 0.589 : no === 5 ? 0.732 : 1) : 0
      const project = photoPlane(...points)
      const region = (a, b, t) =>
        photo(
          tile,
          [project(a, 0), project(b, 0), project(b, t), project(a, t)],
          L * a,
          L * (b - a),
          top - (top - y) * t,
          top,
          0.023,
          8,
          6,
        )
      if (cut) region(0, cut, no === 5 ? 0.48 : no === 3 ? 0.578 : 0.49)
      if (cut < 1) region(cut, 1, 1)
      for (const [u, w, low] of endWindows[no]) relight(tile, project, u * L, low, y, w)
    }
    const bays =
      no === 9 ? [0.37, 0.65, 0.87] : no === 5 ? [0.245, 0.61] : no === 7 ? [0.269, 0.703] : [0.246, 0.647]
    for (let j = 0; j < bays.length; j++)
      for (let k = 0; k < 2; k++) {
        const u = bays[j] * L
        if (!forward || (!k && masked && (no !== 3 || !j))) pane(u, k, plaster ? k : 2 + k, 1.27)
      }
    if (no === 6 && forward) {
      box(6.32, 1.29, 0.219, 0.93, 1.29, 0.416, 0xb2b2af)
      box(6.32, 1.99, 0.26, 1.14, 0.093, 0.53, zinc)
      tube([6.32, 0.77, 0.216], [6.32, -0.14, 0.41], 0.069, 0x8e3229)
      tube([6.32, 1.87, 0.13], [6.32, top, 0.13], 0.028)
    }
    return
  }
  const courtyard = doors.length > 0
  if (courtyard) {
    const [tile, points] = front[no] || front[5]
    // Project only the upper storey continuously. Doors and the service
    // runs are modelled at map scale, so exclude their images below.
    const project = photoPlane(...points)
    const facadeHeight = top - (tile === 1 ? 1.03 : 0.5)
    if (no !== 9) {
      const t = (top - 3.984) / facadeHeight
      photo(tile, [points[0], points[1], project(1, t), project(0, t)], 0, L, 3.984, top, 0.023, 23, 4)
      // Downstairs windows, including the flower pots at No. 5.
      const panes = [
        [
          0,
          [
            [748, 528],
            [819, 531],
            [819, 677],
            [748, 676],
          ],
        ],
        [
          0,
          [
            [908, 541],
            [967, 543],
            [967, 670],
            [908, 671],
          ],
        ],
        [
          1,
          [
            [581, 543],
            [664, 548],
            [664, 697],
            [581, 697],
          ],
        ],
        [
          1,
          [
            [783, 560],
            [847, 565],
            [847, 698],
            [783, 699],
          ],
        ],
        [
          3,
          [
            [784, 504],
            [831, 513],
            [831, 634],
            [784, 631],
          ],
        ],
        [
          4,
          [
            [597, 479],
            [657, 486],
            [657, 616],
            [597, 615],
          ],
        ],
        [
          4,
          [
            [773, 493],
            [824, 500],
            [824, 619],
            [773, 616],
          ],
        ],
      ]
      const positions = [0.091, 0.222, 0.444, 0.556, 0.778, 0.91]
      const order = plaster ? (no === 5 ? [2, 3, 0, 1, 1, 0] : [0, 1, 1, 3, 0, 1]) : [5, 4, 6, 5, 4, 6]
      positions.forEach((f, j) => {
        const [k, q] = panes[order[j]]
        const u = L * f
        photo(k, q, u - 0.693, 1.386, 1.148, 2.901, 0.043, 3, 3, glass)
        sill(u, 1.2, 1.348)
      })
      if (no === 3)
        photo(
          0,
          [
            [683, 546],
            [739, 551],
            [739, 587],
            [683, 582],
          ],
          0.489,
          1.04,
          2.3,
          2.72,
          0.041,
        )
      if (no === 5)
        photo(
          1,
          [
            [490, 568],
            [562, 573],
            [562, 618],
            [490, 613],
          ],
          0.51,
          1.08,
          2.05,
          2.55,
          0.041,
        )
    }
    if (no === 7)
      photo(
        2,
        [
          [1352, 623],
          [1389, 621],
          [1389, 646],
          [1352, 648],
        ],
        0.51,
        1.08,
        2.05,
        2.55,
        0.041,
      )
    // Locate the sill lip on the actual photographed opening. The
    // perspective of the far end changes by more than a factor of two.
    if (no !== 9) {
      const courses = [
        [
          [777, 935, 1044, 1134, 1216, 1284, 1332, 1382],
          [382, 413, 437, 456, 472, 485, 493, 507],
        ],
        [
          [615, 817, 949, 1086, 1194, 1271, 1342, 1407],
          [386, 431, 458, 481, 497, 516, 530, 540],
        ],
        null,
        [
          [807, 936, 1037, 1112, 1184, 1246, 1290, 1342],
          [392, 425, 455, 477, 500, 510, 527, 540],
        ],
        [
          [627, 796, 929, 1045, 1151, 1235, 1314, 1375],
          [338, 378, 406, 425, 445, 460, 475, 491],
        ],
      ]
      const [xs, upper] = courses[tile]
      for (let j = 0; j < xs.length; j++) {
        const t = (xs[j] - points[0][0]) / (points[1][0] - points[0][0])
        const near = points[3][1] - points[0][1],
          far = points[2][1] - points[1][1]
        const s = (t * far) / ((1 - t) * near + t * far)
        const y = project(s, 0)[1],
          height = project(s, 1)[1] - y
        const lip = top - ((upper[j] - y) / height) * facadeHeight
        sill(s * L, lip, 1.184)
        relight(tile, project, s * L, lip + 0.04, top - facadeHeight)
      }
    }
    if (no === 9)
      for (let j = 0; j < 12; j++) {
        const u = (L * (j + 0.5)) / 12
        if (!doors.some((d) => Math.abs(d.u - u) < 1.64)) pane(u, 0, 2 + (j % 4))
        pane(u, 1, 2 + ((j + 1) % 4))
      }
    // Gas main, rising elbow and brackets follow the staggered lines
    // above the two doors. The left door at No. 5 has a barrel canopy.
    const x = no === 8 ? L * 0.36 : 0.11,
      y = no === 6 ? 3.93 : 3.54
    if (no === 5) {
      // Two stepped runs overlap by the first entrance in 186311. Register
      // their elbows against the door rather than the edge of the photo.
      const u = doors[0].u, gas = 0xc0a669
      const run = (a, b, h) => {
        tube([a, h, 0.117], [b, h, 0.117], 0.044, gas)
        for (let i = a + 0.44; i < b; i += 2.37) box(i, h, 0.079, 0.061, 0.162, 0.168, dark)
      }
      run(x + 0.13, u + 1.93, 3.794)
      run(u + 1.13, L - 0.14, 3.534)
      for (const [a, h, bottom] of [[x, 3.794, -0.1], [u + 1, 3.534, 2.49]]) {
        tube([a, bottom, 0.117], [a, h - 0.13, 0.117], 0.043, gas)
        tube([a, h - 0.13, 0.117], [a + 0.13, h, 0.117], 0.044, gas)
      }
      tube([u + 1.93, 3.794, 0.117], [u + 2.06, 3.664, 0.117], 0.044, gas)
      tube([u + 2.06, 3.664, 0.117], [u + 2.06, 3.534, 0.117], 0.044, gas)
      box(u + 1, 2.503, 0.074, 0.102, 0.081, 0.167, dark)
    } else {
      tube([x, -0.1, 0.117], [x, y, 0.117], 0.043, 0xb19c61)
      tube([x, y, 0.117], [L - 0.14, y - 0.12, 0.117], 0.044, 0xc0a669)
      for (let u = x + 0.48; u < L; u += 2.37) box(u, y - (0.12 * u) / L, 0.075, 0.055, 0.164, 0.15, dark)
    }
    for (let i = 0; i < doors.length; i++) {
      const { u } = doors[i]
      entry(u, no === 6 ? 23 : no === 5 ? 21 : 22, { w: 1.18, d: 0.563, roof: false, threshold: 0.064 })
      if ((no === 5 || no === 7) && !i) {
        const arc = (j, w, drop = 0) =>
          [u + 0.986 * Math.cos((j * Math.PI) / 12), 2.402 + 0.592 * Math.sin((j * Math.PI) / 12) - drop, w]
        const point = (j, w, drop) => local(...arc(j, w, drop))
        const back = no === 5 ? 0.009 : 0.084
        for (let j = 0; j < 12; j++) {
          solid.face([point(j, back), point(j + 1, back), point(j + 1, 1.325), point(j, 1.325)], 0x434140)
          if (j % 3 === 0) tube(arc(j, 0), arc(j, 1.33), 0.019)
          if (no === 5)
            solid.face([point(j, 1.325), point(j + 1, 1.325), point(j + 1, 1.325, 0.061), point(j, 1.325, 0.061)], dark)
        }
        if (no === 5) {
          // The arch carries a central iron ring above its straight tie.
          box(u, 2.386, 1.304, 1.99, 0.052, 0.048, dark)
          const ring = (a) => [u + 0.26 * Math.cos(a), 2.672 + 0.26 * Math.sin(a), 1.302]
          for (let j = 0; j < 12; j++) tube(ring(j * Math.PI / 6), ring((j + 1) * Math.PI / 6), 0.016, dark)
          for (const side of [-1, 1]) {
            const post = u + side * 0.986
            box(post, 2.089, 0.067, 0.075, 0.639, 0.128, dark)
            box(post, 2.382, 0.664, 0.055, 0.06, 1.329, dark)
            tube([post, 1.817, 0.086], [post, 2.38, 1.18], 0.024, dark)
          }
        }
        shadow(u, 2.85, 2.36, 1.44)
      }
      box(u, 2.427, 0.186, 0.204, 0.121, 0.243, 0xd1c6ad)
    }
    const lamp = L * (no === 3 ? 0.324 : no === 5 ? 0.319 : 0.364)
    if (no === 5) {
      box(lamp, 3.163, 0.063, 0.216, 0.214, 0.108, dark)
      box(lamp, 3.763, 0.805, 0.259, 0.048, 0.359, 0xe2dfce)
    }
    tube([lamp, 3.17, 0.07], [lamp, 3.84, 0.73], 0.038)
    box(lamp, 3.85, 0.788, 0.31, 0.154, 0.45, zinc)
    return
  }

  // Street wall. The small, open balconies on the plaster houses
  // flank the row of four pairs of windows. No. 9 has no balconies.
  if (no === 9) {
    photo(
      5,
      [
        [208, 468],
        [919, 313],
        [919, 586],
        [208, 581],
      ],
      L * 0.212,
      L * 0.788,
      3.56,
      top,
      0.023,
      23,
      4,
    )
    for (let j = 0; j < 3; j++) pane(((j + 0.52) * L) / 14, 1, 5)
    for (let j = 0; j < 14; j++) {
      const u = ((j + 0.52) * L) / 14
      pane(u, 0, 4 + (j % 2), j % 4 === 1 ? 1.95 : 1.31)
    }
    return
  }
  // The pale downpipe in 186312 falls between the central pair of bays.
  if (no === 7) side.pipe(L / 2)
  for (let j = 0; j < 10; j++) {
    const u = (L * (j + 0.58)) / 10.16
    const open = plaster && [0, 2, 7, 9].includes(j)
    const width = [3, 4, 6, 8].includes(j) ? 1.79 : 1.21
    pane(u, 0, plaster ? j % 2 : 2 + (j % 2), width)
    pane(u, 1, plaster ? 6 : 2 + ((j + 1) % 2), width, open && no === 7)
    if (!open) continue
    const y = 3.76
    box(u, y, 0.443, 1.97, 0.144, 0.934, 0x80786d)
    if (no === 7) {
      // Keep the lit photograph above the kick panels. The leaves meet
      // the slab without an ordinary window sill running through them.
      const paint = j === 7 ? 0xbeb6a4 : 0xe2ded0
      box(u, 4.17, .059, width, .68, .083, paint)
      box(u, 3.858, .097, width + .14, .05, .196, 0x827971)
      for (const sign of [-1, 1]) {
        box(u + sign * .303, 4.18, .105, .451, .446, .023, 0xb7b3a8)
        box(u + sign * .628, 4.998, .053, .068, 2.35, .087, paint)
      }
      box(u, 5, .061, .051, 2.31, .073, paint)
      box(u, 6.177, .053, 1.33, .073, .087, paint)
    } else {
      box(u, 4.32, 0.104, 0.93, 1.13, 0.078, 0x545353)
      box(u, 4.31, 0.147, 0.822, 0.937, 0.026, 0xbcb5a1)
    }
    for (let j = 0; j < 13; j++) box(u - 0.925 + j * 0.154, y + 0.574, 0.882, 0.025, 1.054, 0.024, dark)
    for (const v of [0.13, 0.62, 1.08]) box(u, y + v, 0.882, 1.898, 0.035, 0.043, dark)
    for (const a of [-0.927, 0.927]) {
      for (let j = 1; j < 6; j++) box(u + a, y + 0.574, 0.14 * j, 0.022, 1.06, 0.022, dark)
      box(u + a, y + 1.073, 0.45, 0.035, 0.04, 0.903, dark)
      if (no === 7) {
        // The first two railings are open all the way up to the cornice.
        // Tie the returns to the plaster, including the two covered bays.
        for (const h of [.13, 1.073]) box(u + a, y + h, .047, .11, .11, .084, dark)
        box(u + a, y + .13, .45, .035, .035, .896, dark)
        continue
      }
      tube([u + a, y + 1.06, 0.871], [u + a, y + 2.78, 0.884], 0.023, j === 9 ? 0x456385 : dark)
      tube([u + a, y + 2.78, 0.884], [u + a, y + 2.89, 0.061], 0.027)
    }
    if (j >= 7) {
      if (no === 7) balconyHood(side, u, y, j === 9)
      else box(u, y + 2.855, 0.588, 2.22, 0.068, 1.18, 0x5c5851)
    }
    shadow(u, y - 0.022, 2.41, 1.416)
  }
}

// The two hoods at the south end of Molodyozhnaya 7. The sheet falls
// towards the street. Only the last balcony has blue posts, a woven
// screen round the bottom of the rail and a cloth over its left end.
function balconyHood({ local, solid, box, tube }, u, y, last) {
  const out = last ? 1.18 : 1.06, half = last ? 1.11 : 1.04
  const h = d => y + 2.93 - d * .17
  const p = (x, d, dy = 0) => local(u + x, h(d) + dy, d)
  const sheet = dy => [p(-half, 0, dy), p(half, 0, dy), p(half, out, dy), p(-half, out, dy)]
  solid.face(sheet(.025).reverse(), 0x6a655b)
  solid.face(sheet(-.018), 0x50483f)
  box(u, h(out) - .015, out, 2 * half, .083, .051, 0x554b41)
  box(u, h(0), .04, 2 * half, .15, .078, 0x6c6459)
  for (const sign of [-1, 1]) {
    const x = u + sign * .927
    tube([x, y + 1.06, .882], [x, h(.882) - .04, .882], .029, last ? 0x446a80 : dark)
    tube([x, h(0) - .043, 0], [x, h(out) - .043, out], .035, 0x564739)
    const edge = sign * half
    solid.face([p(edge, 0, -.056), p(edge, out, -.056), p(edge, out, .025), p(edge, 0, .025)], 0x65594a)
  }
  if (!last) return
  // The cane crosses alternately in front of and behind the pickets.
  for (let i = 0; i < 8; i++) {
    const v = y + .188 + i * .069
    const at = (k, dy) => local(u - .925 + .154 * k, v + dy, .882 + ((i + k) % 2 ? .021 : -.021))
    for (let k = 0; k < 12; k++)
      solid.face([at(k, 0), at(k + 1, 0), at(k + 1, .044), at(k, .044)], [0x977c52, 0xb69b6c, 0x89714f][i % 3])
  }
  // Two unequal ends of the same piece of cloth, folded over the handrail.
  const fold = (i, dy, d) => local(u - .866 + i * .044 + dy * .07, y + dy, d + .016 * Math.cos(i * 2.4))
  const edge = j => [fold(j, .81, .819), fold(j, 1.098, .84), fold(j, 1.098, .932), fold(j, .55 + .029 * Math.sin(j), .961)]
  for (let i = 0; i < 7; i++) {
    const a = edge(i), b = edge(i + 1)
    for (let k = 0; k < 3; k++)
      solid.face([a[k], b[k], b[k + 1], a[k + 1]], i % 2 ? 0x88405e : 0xa75076)
  }
}

// Hipped fibre cement roofs. The flues sit partway down the east slope.
// Model the curved attic louvers in the end hips independently of the walls.
export function schoolRoof(no, { local, box, rod, solid, L, width, eaves, rise }) {
  const c = width / 2
  const edge = (u, w) => local(u, eaves, w)
  const seam = (a, b, r = 0.041, color = zinc) => rod(a, b, r, color)
  const peak = (u) => local(u, eaves + rise + 0.024, -c)
  const h = width * 0.43
  seam(peak(h), peak(L - h), 0.083)
  for (const u of [-0.49, L + 0.49])
    for (const w of [0.49, -width - 0.49]) seam(edge(u, w), peak(u < 0 ? h : L - h), 0.065)
  for (let u = 0.39; u < L; u += 0.91) {
    const t = Math.min(1, (u + 0.49) / (h + 0.49), (L + 0.49 - u) / (h + 0.49))
    for (const s of [-1, 1])
      seam(
        edge(u, -c + s * (c + 0.49)),
        local(u, eaves + rise * t, -c + s * (c + 0.49) * (1 - t)),
        0.016,
        0x7b7b78,
      )
  }
  const n = no === 9 ? 2 : 3
  for (let j = 0; j < n; j++) {
    const u = n === 3 ? L * (0.214 + 0.286 * j) : L * (0.26 + 0.48 * j)
    const y = eaves + (no === 9 ? 1.84 : no === 6 || no === 8 ? 3.73 : 3.15)
    const w = no === 9 ? -c : -width * 0.352
    box(u, (eaves + y) / 2, w, 1.49, y - eaves, 0.672, 0xa39b8e)
    for (let k = 1; k < 14; k++) box(u, y - 0.118 * k, w, 1.512, 0.017, 0.691, 0x8d8276)
    box(u, y - 0.068, w, 1.642, 0.263, 0.784, zinc)
    box(u, y - 0.207, w, 1.69, 0.046, 0.818, dark)
  }
  for (const end of [0, L]) {
    const point = (x, y, d) => local(end ? L - d : d, eaves + y, -c + x)
    const gable = (i, d) => {
      const x = i / 6 - 1
      return point(x * 0.872, 1.05 + (no === 9 ? 1 - Math.abs(x) : Math.sqrt(1 - x * x)) * 0.724, d)
    }
    for (let i = 0; i < 12; i++) {
      const a = gable(i, 1.55),
        b = gable(i + 1, 1.55)
      solid.face([point(0, 0.39, 1.55), a, b], 0x332f2e, null, [0, 1, 2])
      solid.face([a, b, gable(i + 1, 4.9), gable(i, 4.9)], 0x64666b)
      seam(a, b, 0.051)
    }
    for (const x of [-0.865, 0.865]) {
      solid.face(
        [point(x, 0.36, 1.55), point(x, 1.05, 1.55), point(x, 1.05, 4.89), point(x, 0.36, 4.89)],
        0x69594e,
      )
      seam(point(x, 0.34, 1.55), point(x, 1.05, 1.55))
    }
    for (let i = 0; i < 7; i++)
      seam(point(-0.695, 0.68 + i * 0.119, 1.523), point(0.695, 0.68 + i * 0.119, 1.523), 0.033, 0x656268)
    for (const x of [-0.718, 0, 0.718]) seam(point(x, 0.49, 1.498), point(x, 1.44, 1.498), 0.055, dark)
  }
  if (no === 9) {
    for (const u of [L * 0.24, L * 0.76]) {
      box(u, eaves + 0.876, -width + 1.9, 1.64, 1.49, 1.74, 0x574a43)
      box(u, eaves + 1.124, -width + 1.018, 1.28, 0.954, 0.056, dark)
      for (let i = 0; i < 8; i++)
        box(u, eaves + 0.766 + i * 0.104, -width + 0.978, 1.27, 0.037, 0.042, 0x786961)
      for (const s of [-1, 1])
        solid.face(
          [
            local(u, eaves + 2.09, -width + 0.73),
            local(u + s * 1.16, eaves + 1.58, -width + 0.73),
            local(u + s * 1.16, eaves + 1.58, -width + 3.7),
            local(u, eaves + 2.09, -width + 3.7),
          ],
          0x67686b,
        )
    }
  }
}
