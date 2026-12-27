import { brickBlocks, gagarinaEntries, streetBrick, plinth, timberBalcony } from './gagarinaOne.js'
import { forkBalconies } from './gagarinaFork.js'

// Gagarina. House numbers and staircase spacing follow the map. Visible
// balcony finishes are taken from the July 2020 photographs. The reverse
// elevation of each building is inferred where the photographer could not see it.
export function gagarina(
  {
    id,
    L,
    angle,
    base,
    doors,
    local,
    wall,
    surface,
    rect,
    box,
    tube,
    tile,
    entry,
    pipe,
    shadow,
    forward,
    eaves,
    at,
    image,
    solid,
    bricks,
    numberTile,
  },
  steps,
) {
  const number = brickBlocks.get(id)
  const one = number === 1, two = number === 2, three = number === 3, four = number === 4
  const five = id === 77045657,
    six = id === 40810480
  const end = L < 14
  const shopEnd = one && end && Math.sin(angle) < 0
  const top = eaves - 0.119
  const coal = 0x473f39
  const paint = [0x4f483e, 0x72685c, 0x51756d, 0x8d7a59, 0xb6b5af, 0x566377]
  if (L < 1.1) return
  const shell = number && streetBrick({ local, solid, bricks, L, eaves })
  if (shell) {
    // No. 4 has short kitchen windows over the entrance bays.
    if (!four) gagarinaEntries({ L, angle, doors, box, image, shadow, numberTile: one ? numberTile : null })
    plinth({ L, doors, box, at })
  }
  const windows = [
    [
      319,
      [
        [344, 226],
        [403, 211],
        [403, 287],
        [344, 304],
      ],
    ],
    [
      319,
      [
        [345, 374],
        [404, 369],
        [404, 444],
        [345, 452],
      ],
    ],
    [
      318,
      [
        [936, 162],
        [997, 172],
        [997, 250],
        [936, 241],
      ],
    ],
    [
      303,
      [
        [989, 311],
        [1073, 295],
        [1073, 367],
        [989, 377],
      ],
    ],
    [
      303,
      [
        [989, 429],
        [1072, 421],
        [1072, 494],
        [989, 499],
      ],
    ],
  ]
  function pane(u, n, j, tiny = false, door = 0) {
    const low = 1.271 + n * 2.945 + (tiny ? 0.418 : 0),
      w = tiny ? 0.994 : j > 2 ? 1.917 : 1.346,
      h = tiny ? 0.877 : 1.49
    const [k, sample] = tiny
      ? [
          303,
          [
            [898, 274],
            [939, 263],
            [939, 293],
            [898, 305],
          ],
        ]
      : windows[j]
    const depth = shell ? shell.open(n, u, w, low, low + h) : .044
    wall(k, sample, u - w / 2, w, low, low + h, depth, shell ? 1 : 4, shell ? 1 : 3, [.5, .5, .99, .96])
    // On open balconies the outer sash belongs to the
    // balcony door. Keep the lit photograph above its solid kick panel.
    const leaf = door ? (end ? .68 : .73) : 0
    const sill = u - door * (leaf + .08) / 2
    const inset = shell ? -depth : 0
    box(sill, low - .039, .093 - inset / 2, w - leaf + (door ? .043 : .123), .069, .186 + inset, 0xb4b2ab)
    box(u, low + h + 0.057, 0.049, w + 0.362, 0.096, 0.105, 0x969391)
    shadow(sill, low - 0.05, w - leaf + 0.34, 0.305)
    if (door) {
      const x = u + door * (w - leaf) / 2, floor = balconyLevel(n) + .0845
      const frame = j === 4 ? 0xb9b3a3 : 0xe4e3d8
      box(x, (floor + low) / 2, .061, leaf, low - floor, .084, frame)
      box(x, (floor + low) / 2, .106, leaf - .14, low - floor - .14, .016, 0xc0bdb1)
      box(x, floor + .026, .09, leaf + .08, .052, .18, 0x90867b)
      const mid = (.115 + depth) / 2, jamb = .115 - depth
      box(x, low + .023, mid, leaf, .046, jamb, frame)
      for (const side of [-1, 1])
        box(x + side * leaf / 2, (floor + low + h) / 2, mid, .053, low + h - floor, jamb, frame)
    }
  }
  const balconyLevel = n => .627 + n * 2.945
  function balcony(u, n, j, w = 2.87) {
    // On the Solnishko corner, the glazing is a three-pane enclosure
    // with a solid, horizontally clad skirt. The top floor is open.
    const nearest = one && !end && u > L - 7
    const pale = shopEnd && n < 3 ? 0xd4c8a5 : nearest ? 0xa9b5ae : coal
    const y = balconyLevel(n),
      d = 1.038,
      c = shopEnd && n === 4 ? 0x805a37 : paint[j]
    box(u, y, 0.523, w + 0.084, 0.169, 1.133, 0x827d74)
    box(u, y - 0.084, 1.043, w + 0.04, 0.074, 0.083, 0x51433b)
    shadow(u, y + 0.011, w + 0.526, 1.87)
    if ((shopEnd || nearest) && j === 4) {
      const trim = 0xddd9cb
      const glazing = nearest && n === 1
        ? [[590, 663], [649, 652], [649, 772], [590, 778]]
        : [[1073, 309], [1183, 333], [1183, 479], [1073, 462]]
      // Only the upper glass takes lamplight, never the white siding.
      wall(318, glazing, u - w / 2, w, y + 0.08, y + 2.829, d + 0.026, 6, 4, [.5, .303, .946, .548])
      box(u, y + 2.833, d / 2, w + .09, .067, d + .095, 0x8f8a7d)
      for (const s of [-1, 1]) {
        const a = u + s * (w / 2 - 0.013)
        box(a, y + 1.46, d / 2 + .018, 0.068, 2.76, d + .036, trim)
        for (let k = 1; k < 17; k++)
          box(a + s * 0.034, y + 0.08 + k * 0.159, d / 2 + .018, 0.014, 0.016, d + .036, 0x99988c)
      }
      for (let k = 0; k < 4; k++)
        box(u + w * (k / 3 - 0.5), y + 2.014, d + 0.05, 0.05, 1.653, 0.063, trim)
      for (const h of [0.133, 1.221, 2.824]) box(u, y + h, d + 0.043, w + 0.096, 0.071, 0.071, trim)
      return
    }
    const closed = shell && j >= 4
    if (!closed) {
      for (const a of [u - w / 2, u + w / 2]) {
        box(a, y + 1.136, d * 0.5, 0.045, 0.052, d, pale)
        for (let j = 1; j <= 6; j++) box(a, y + 0.593, (d * j) / 6, 0.023, 1.062, 0.024, pale)
      }
      box(u, y + 1.134, d, w + 0.052, 0.05, 0.052, pale)
    }
    if (shopEnd && n === 4) timberBalcony({ u, y, d, w, box, solid, local })
    if (shopEnd && n === 2) {
      // A pair of hangers under the floor above carries the washing.
      // Pegs and folds follow the same two lengths of cord.
      const half = w / 2 - .15
      const height = x => y + 2.276 + .061 * Math.abs(x) / half
      for (const x of [-half, half]) {
        tube([u + x, height(x), .38], [u + x, balconyLevel(n + 1), .38], .014, coal)
        tube([u + x, height(x), .38], [u, height(0), .38], .009, coal)
      }
      for (const [offset, colour, drop] of [[-0.79, 0x762d23, 0.77], [0.04, 0xdad6e1, 0.66]]) {
        // Slightly uneven folds on the washing line in the 2020 view.
        const hem = (i, bottom) => {
          const x = offset - .3 + i * .1
          return local(u + x, height(x) - (bottom ? drop + .035 * Math.sin(i * 1.6) : 0),
            .38 + Math.cos(i * 2.5) * (bottom ? .066 : .006))
        }
        for (let i = 0; i < 6; i++)
          solid.face([hem(i, true), hem(i + 1, true), hem(i + 1, false), hem(i, false)], colour)
        for (const x of [offset - .24, offset + .24]) box(u + x, height(x), .38, .027, .094, .033, 0xcfa673)
      }
    }
    if (nearest && n === 2) {
      // A green screen as in 186318. Its depth and rods are estimates.
      const corner = u - w / 2 + .04
      box(corner, y + 1.19, d / 2, .016, 1.984, d - .1, 0x507866)
      tube([corner, y + 2.19, .02], [corner, y + 2.19, d], .017, pale)
      tube([corner, y + 1.13, d], [corner, y + 2.19, d], .017, pale)
    }
    if (j) {
      // The steel pickets stand outside the apron. Avoid doubling
      // them with a second set of ribs on the same plane.
      if (!shell) {
        box(u, y + 0.537, d, w - 0.045, 0.876, 0.047, c)
        for (let i = 0; i < 15; i++)
          box(u - w * 0.47 + i * w * 0.067, y + 0.535, d + 0.026, 0.025, 0.87, 0.022, c)
      } else if (!closed) box(u, y + .556, d - .026, w - .045, .875, .031, c)
      if (j === 4 || j === 5) {
        box(u, y + 2.851, d / 2, w + 0.07, 0.117, d + 0.13, coal)
        wall(
          303,
          [
            [1120, 264],
            [1240, 238],
            [1240, 349],
            [1120, 383],
          ],
          u - w / 2,
          w,
          y + 0.126,
          y + 2.76,
          d + 0.058,
          5,
          3,
        )
        for (const a of [u - w / 2, u + w / 2]) {
          box(a, y + 1.465, d / 2, 0.077, 2.718, d, c)
          box(a, y + 1.92, d / 2, 0.091, 1.448, d - 0.092, 0x677375)
          if (one) {
            const x = a + Math.sign(a - u) * 0.049
            surface(303, rect(1011, 312, 1044, 375), (s, t) =>
              local(x, y + 2.62 - 1.38 * t, 0.067 + s * (d - 0.134)),
            )
            for (const v of [0.107, 0.45, 0.939]) box(x, y + 1.929, v, 0.035, 1.507, 0.039, c)
            for (let k = 0; k < 7; k++)
              box(x, y + 0.174 + 0.133 * k, d * 0.5, 0.038, 0.012, d - 0.016, j === 4 ? 0x888579 : 0x4e5357)
          }
        }
        for (const sign of [-1, 1])
          box(u + sign * w * 0.173, y + 1.84, d + 0.091, 0.043, 1.62, 0.034, 0xd0d2cb)
        if (shell) {
          // Fold the front round to meet both sides instead of leaving
          // a strip of daylight between the glazing and the cladding.
          for (const x of [u - w / 2, u + w / 2]) box(x, y + 1.44, d + .032, .071, 2.748, .119, c)
          for (const h of [.109, 2.774]) box(u, y + h, d + .039, w, .094, .087, c)
        }
      } else if (shell) {
        for (const k of [-1, 1]) box(u + (k * w) / 2, y + 0.59, 0.5, 0.012, 0.952, 0.961, c)
        if (one && j === 2) {
          box(u - 0.647, y + 1.307, 0.821, 0.564, 0.341, 0.219, 0x78604d)
          for (const x of [u - .84, u - .45]) box(x, y + 1.121, .9, .032, .044, .316, pale)
        }
      }
    }
    if (j < 4) {
      const front = d + (shell ? 0 : .041)
      if (shell) {
        box(u, y + .124, front, w + .034, .042, .038, pale)
        for (const x of [u - w / 2, u + w / 2]) box(x, y + .124, d / 2, .037, .042, d, pale)
      }
      for (let i = 0; i < 18; i++)
        box(u - w * 0.465 + w * 0.055 * i, y + 0.61, front, 0.021, 1.048, 0.021, pale)
    }
  }
  function loggia(u, w, j) {
    for (let n = 0; n < 5; n++) {
      const y = 0.586 + n * 2.945
      const c = paint[((j + n) % 3) + 3]
      box(u, y + 1.456, 0.161, w, 2.935, 0.324, c)
      box(u, y + 1.891, 0.325, w - 0.151, 1.65, 0.047, 0x635e59)
      wall(
        303,
        [
          [1120, 264],
          [1240, 238],
          [1240, 349],
          [1120, 383],
        ],
        u - w * 0.483,
        w * 0.966,
        y + 0.067,
        y + 2.81,
        0.362,
        5,
        3,
      )
      box(u, y + 0.01, 0.226, w + 0.093, 0.133, 0.415, 0x787673)
      for (let i = 0; i < 6; i++) box(u, y + 0.188 + i * 0.138, 0.362, w, 0.039, 0.014, c)
      shadow(u, y - 0.027, w + 0.397, 0.36)
    }
  }

  if (id === 60382270) {
    // The red brick administration building. The external stair serves
    // the second floor. Do not add a third residential staircase here.
    const brick = [
      [494, 246],
      [649, 301],
      [649, 477],
      [494, 438],
    ]
    tile(304, brick, 0, L, 0.561, top, 2.93, 2.92)
    if (end && forward) {
      tile(
        304,
        [
          [338, 224],
          [475, 174],
          [475, 354],
          [338, 397],
        ],
        0,
        L,
        0.56,
        top,
        2.91,
        3.08,
        0.022,
      )
      for (const u of [1.54, 3.83, 6.14]) {
        wall(
          304,
          [
            [164, 531],
            [193, 530],
            [193, 643],
            [164, 643],
          ],
          u - 0.66,
          1.32,
          0.93,
          3.15,
          0.044,
        )
        box(u, 0.913, 0.133, 1.47, 0.095, 0.255, 0xaaa49f)
        if (u !== 3.83)
          wall(
            304,
            [
              [165, 322],
              [194, 313],
              [194, 443],
              [165, 450],
            ],
            u - 0.66,
            1.32,
            4.154,
            6.32,
            0.044,
          )
        else
          wall(
            304,
            [
              [248, 298],
              [282, 286],
              [282, 465],
              [248, 459],
            ],
            u - 0.64,
            1.28,
            3.912,
            6.34,
            0.044,
          )
      }
      for (let i = 0; i < 19; i++) {
        const a = 8.67 - i * 0.233,
          y = 0.16 + i * 0.208
        // The landing takes the place of the top tread.
        if (i < 18) box(a, y, 0.599, 0.244, 0.063, 1.09, 0x785034)
        steps.add(local(a, 0, 0.599), angle, 0.234, 1.092, base + y + 0.0315)
        if (i % 3 === 0) box(a, y + 0.497, 1.126, 0.037, 0.966, 0.039, 0x755838)
      }
      for (const z of [0.043, 1.114]) tube([8.78, 0.025, z], [4.51, 3.788, z], 0.067, 0x705034)
      tube([8.69, 1.132, 1.12], [4.33, 4.945, 1.12], 0.036, 0xc7a439)
      box(3.87, 3.874, 0.576, 1.47, 0.123, 1.172, 0x746351)
      steps.add(local(3.87, 0, 0.576), angle, 1.47, 1.172, base + 3.9355)
      for (let i = 0; i < 5; i++) box(3.23 + i * 0.245, 4.41, 1.114, 0.042, 0.971, 0.037, 0xc7a439)
      box(3.86, 4.911, 1.114, 1.444, 0.056, 0.044, 0xc7a439)
      for (const a of [3.21, 4.08]) {
        tube([a, 4.01, 1.248], [a, 8.347, 1.248], 0.033)
        tube([a, 8.347, 1.248], [a, 8.664, 0.874], 0.033)
        tube([a, 8.664, 0.874], [a, 7.34, -0.27], 0.033)
      }
      for (let i = 0; i < 13; i++)
        tube([3.21, 4.134 + i * 0.32, 1.226], [4.08, 4.134 + i * 0.32, 1.226], 0.018)
    } else if (!end) {
      const udoor = L * 0.45
      for (let j = 0; j < 15; j++) {
        const u = 3.39 + (j * (L - 6.44)) / 14
        for (let n = 0; n < 2; n++) {
          if (!n && forward && Math.abs(u - udoor) < 2.14) continue
          const y = 1.246 + n * 3.17
          wall(
            304,
            [
              [697, 289],
              [783, 309],
              [783, 445],
              [697, 429],
            ],
            u - 1.006,
            2.012,
            y,
            y + 1.917,
            0.041,
            3,
            4,
          )
          box(u, y - 0.061, 0.119, 2.14, 0.086, 0.228, 0xbab5a7)
          box(u, y + 1.967, 0.07, 2.36, 0.11, 0.159, 0xc7c5b7)
          shadow(u, y - 0.071, 2.53, 0.531)
        }
      }
      if (forward) entry(udoor, 22, { d: 2.082, w: 1.79, threshold: 0.825, canopy: 0x817259 })
      pipe(0.317)
    } else for (const u of [2.5, 6, 9.5]) for (const n of [0, 1]) pane(u, n, 3)
    return
  }
  const brick = [
    [1273, 192],
    [1333, 222],
    [1333, 399],
    [1273, 386],
  ]
  if (six && end && forward) {
    wall(
      305,
      [
        [118, 199],
        [566, 37],
        [579, 868],
        [118, 875],
      ],
      0.016,
      L - 0.032,
      0.57,
      top,
      0.025,
      17,
      15,
    )
    tube([L * 0.81, top, 0.183], [L * 0.806, 1.62, 0.183], 0.019)
    const mid = L * 0.814
    box(mid, 0.824, 0.645, 2.041, 1.464, 1.291, 0x837e72)
    box(mid, 1.583, 0.685, 2.17, 0.079, 1.37, 0xbbb5a9)
    box(mid + 0.25, 1.13, 1.29, 1.05, 0.618, 0.066, 0x242524)
    for (let j = 0; j < 7; j++) box(mid - 0.23 + j * 0.157, 1.126, 1.34, 0.032, 0.66, 0.03, 0x8c8780)
    tube([L * 0.533, 1.66, 0.11], [mid, 1.66, 0.11], 0.04, 0x4d4743)
    tube([L * 0.533, 1.66, 0.11], [L * 0.533, 0.28, 0.11], 0.039, 0x4d4743)
    return
  }
  // Gagarina 6 in 186305. The enclosed loggia is against the
  // corner, followed by the living room and the small service lights.
  // Split at the change of plane just before the paired entrances.
  if (six && !forward && L > 9 && L < 11 && local(0, 0, 0).x > 1010) {
    wall(
      305,
      [
        [574, 34],
        [838, 227],
        [841, 904],
        [596, 877],
      ],
      0,
      L,
      0.54,
      top,
      0.024,
      12,
      17,
    )
    const mid = 1.956
    box(mid, 7.637, 0.135, 3.17, 14.18, 0.26, 0x88837a)
    wall(
      305,
      [
        [588, 111],
        [666, 162],
        [677, 875],
        [598, 870],
      ],
      0.403,
      3.11,
      0.59,
      14.65,
      0.277,
      6,
      18,
    )
    for (let n = 0; n < 5; n++) {
      // The photograph was oblique enough that evenly spaced sills
      // miss their openings. Use the plane coordinates of the reveals.
      const y = [0.49, 3.245, 6.164, 9.124, 12.181][n]
      const sill = [1.543, 4.538, 7.369, 10.182, 12.906][n]
      box(mid, y, 0.236, 3.39, 0.123, 0.353, n === 2 ? 0x6e7371 : 0x97948e)
      box(mid, [1.26, 4.271, 7.115, 10.08, 12.818][n], 0.288, 3.19, 0.059, 0.118, 0xb6b2ab)
      box(5.2 + n * 0.027, sill, 0.102, 2.178, 0.079, 0.209, 0xbebfb9)
      box(5.2 + n * 0.027, sill + 1.849, 0.073, 2.39, 0.098, 0.141, 0xa3a29d)
      if (n > 0) box(8.482, [0, 3.475, 6.26, 9.13, 11.854][n], 0.101, 1.424, 0.073, 0.193, 0x6b635c)
      if (n === 2)
        for (let i = 0; i < 4; i++) {
          const l = 0.453 + i * 0.758
          for (const s of [-1, 1])
            tube([l, y + 1.865 - 0.728 * s, 0.317], [l + 0.732, y + 1.865 + 0.728 * s, 0.317], 0.014)
        }
    }
    box(8.61, 1.14, 0.074, 1.176, 2.235, 0.122, 0x483430)
    box(8.61, 1.11, 0.14, 1.034, 2.155, 0.035, 0x604549)
    box(8.253, 1.049, 0.181, 0.047, 0.238, 0.088, 0x9a998d)
    box(8.61, 2.326, 0.092, 1.6, 0.134, 0.171, 0x93918d)
    return
  }
  if (six && !forward && doors.length === 2 && L > 12 && L < 13) {
    // Repeated stair core, with canopies and a single light on the return.
    wall(
      305,
      [
        [844, 251],
        [1006, 368],
        [1015, 862],
        [846, 866],
      ],
      0,
      L,
      0.57,
      top,
      0.025,
      11,
      14,
    )
    for (const { u } of doors) entry(u, 20, { w: 1.13, d: 1.449, canopy: 0x554e47 })
    for (let j = 0; j < 4; j++)
      for (let n = 1; n < 5; n++) {
        const u = [0.45, 3.584, 7.79, 11.41][j]
        box(u, [0, 3.528, 6.458, 9.437, 12.333][n], 0.087, j === 0 ? 0.978 : 1.424, 0.069, 0.144, 0xb7b6ae)
      }
    tube([0, 2.811, 0.184], [L, 2.811, 0.184], 0.028, 0x4c493f)
    tube([0.24, 4.246, 0.083], [0.24, 4.728, 0.733], 0.043)
    box(0.24, 4.687, 0.788, 0.239, 0.142, 0.406, 0x413e39)
    return
  }
  // Photo 186318 shows a standing-seam cap on the east parapet and
  // a projecting soffit along the two long elevations.
  if (shopEnd) {
    box(L / 2, eaves + 0.201, 0, L + 0.368, 0.476, 0.373, 0x858781)
    for (let i = 0; i <= 15; i++)
      box((i * L) / 15, eaves + 0.211, 0, 0.023, 0.49, 0.405, 0x414644)
  } else if (one && !end) {
    box(L / 2, eaves - 0.187, 0.258, L + 0.03, 0.107, 0.517, 0x8a8176)
    box(L / 2, eaves - 0.078, 0.494, L + 0.06, 0.128, 0.122, 0x393735)
    for (let u = 1.1; u < L; u += 2.1)
      box(u, eaves - 0.283, 0.263, 0.053, 0.096, 0.47, 0x534f47)
  }
  if (!shell) tile(303, brick, 0, L, 0.56, top, 1.278, 3.38)
  if (one && !end && !doors.length) {
    // Low service pipe visible from the wooded lane.
    let last
    for (let i = 0; i <= 32; i++) {
      const u = (L * i) / 32
      const h = at(u, 0.38) + 0.25
      const p = [u, h, 0.397]
      if (last) tube(last, p, 0.128, 0x828682)
      box(u, h - 0.186, 0.393, 0.124, 0.314, 0.137, 0x65594c)
      tube([u - 0.058, h, 0.397], [u + 0.058, h, 0.397], 0.142, 0x55544f)
      last = p
    }
    tube(last, [L + 0.337, last[1], 0.397], 0.126, 0x888985)
    tube([L + 0.337, last[1], 0.397], [L + 0.337, last[1], -0.756], 0.126, 0x888985)
    tube([L + 0.337, last[1], -0.756], [L + 0.337, last[1] - 0.49, -0.756], 0.126, 0x888985)
  }
  function aerial(u, h, turn) {
    const dish = (x, y, z) => [
      u + x * Math.cos(turn) + z * Math.sin(turn),
      h + y,
      0.443 - x * Math.sin(turn) + z * Math.cos(turn),
    ]
    const disk = (a) => local(...dish(0.332 * Math.cos(a), 0.368 * Math.sin(a), -0.115 * Math.sin(a)))
    box(u, h - .176, .037, .146, .248, .071, 0x645c52)
    tube([u, h - 0.176, 0.023], [u, h, 0.416], 0.041)
    for (let j = 0; j < 22; j++) {
      const a = (j * Math.PI) / 11
      solid.face([disk(a), disk(a + Math.PI / 11), local(...dish(0, 0, -0.065))], 0xc3cecc, null, [0, 1, 2])
      tube(
        dish(0.332 * Math.cos(a), 0.368 * Math.sin(a), -0.115 * Math.sin(a)),
        dish(
          0.332 * Math.cos(a + Math.PI / 11),
          0.368 * Math.sin(a + Math.PI / 11),
          -0.115 * Math.sin(a + Math.PI / 11),
        ),
        0.009,
        0xa1a4a2,
      )
    }
    tube(dish(0, -0.282, 0.089), dish(0, -0.097, 0.397), 0.015)
    tube(dish(0, -0.112, 0.346), dish(0, -0.035, 0.391), 0.045, 0x6e6f69)
    // The coax leaves the arm, drops below its fixing and turns back
    // to the brick pier, away from the window and the balcony.
    tube([u, h - .1, .19], [u, h - .52, .13], .009, coal)
    tube([u, h - .52, .13], [u, h - .61, 0], .009, coal)
  }
  if (shopEnd) {
    aerial(3.52, 9.77, -0.36)
    aerial(8.03, 7.926, -0.56)
  }
  if (one && !end && !doors.length) aerial(L - 3.1, 2.135, 0.93)
  if (shell) {
    if (end) {
      const u = L / 2
      const finishes = shopEnd ? [0, 0, 0, 4, 1]
        : one ? [0, 0, 0, 2, 1]
        : three ? [0, 0, 1, 0, 0]
        : [0, 1, 3, 2, 3]
      for (let n = 0; n < 5; n++) {
        for (const a of [u - 3.44, u + 3.37]) pane(a, n, (n + (a > u ? 0 : 2)) % 3)
        pane(u, n, n % 2, false, n && finishes[n] < 4 ? 1 : 0)
        if (n) balcony(u, n, finishes[n], 3.436)
      }
      shell.finish()
      if (three && !forward) {
        // Clip the service pipe to the brick between the lintels and the slab.
        tube([.03, 3.12, .114], [L - .02, 3.12, .114])
        for (let i = 0; i <= 6; i++) box(.32 + (L - .64) * i / 6, 3.12, .073, .046, .08, .146, coal)
      }
      return
    }
    const count = four || two ? 2 : 6
    const span = L / count
    for (let j = 0; j < count; j++) {
      const center = (j + 0.5) * span
      if (doors.length && !four) {
        const u = doors[j].u
        entry(u, 20 + (j % 4))
        for (let n = 1; n < 5; n++) image(5, u, -0.11 + n * 2.945, 1.04, 1.826)
        for (let n = 0; n < 5; n++)
          for (const d of [-5.53, -2.624, 2.61, 5.51]) {
            const sash = Math.floor(Math.abs(Math.sin(13 * (center + d) + n * 47)) * 13)
            pane(center + d, n, (j + n + sash) % 3)
          }
      } else {
        for (let k = 0; k < 5; k++) {
          const u = center + ((k - 2) * span) / 5
          const stack = k === 1 || k === 3
          for (let n = 0; n < 5; n++) {
            if (!n && doors.some(({ u: a }) => Math.abs(u - a) < 1.36)) continue
            const finish = one && j === 5
              ? (k === 3 ? [0, 4, 0, 4, 0] : [0, 0, 2, 0, 0])[n]
              : [0, 1, 2, 0, 4, 3, 0, 5, 1, 2][(n + 4 * k + 3 * j + (one ? 2 : 0)) % 10]
            const door = n && stack && finish < 4 ? k - 2 : 0
            pane(u, n, k === 2 ? (j + n) % 2 : 3 + ((j + n) % 2), k === 2 && four, door)
            if (n && stack) balcony(u, n, finish)
          }
        }
        if (doors[j]) entry(doors[j].u, 21 + j)
      }
      if (two && doors.length) {
        box(center, eaves + 0.698, -3.35, 3.26, 1.396, 2.28, 0xa19c90)
        box(center, eaves + 1.46, -3.35, 3.52, 0.141, 2.54, 0x535253)
        for (const h of [0.33, 0.57, 0.81, 1.05]) box(center, eaves + h, -2.18, 2.97, 0.154, 0.078, 0x514f4a)
      }
      box(center, eaves + 0.277, -4.43, 1.127, 0.601, 0.652, 0x9f968c)
    }
    shell.finish()
    return
  }
  // Series 85. The two doorways of a staircase bay are very near its
  // returns. The shorter kitchen windows alternate with broad living rooms.
  if (five) {
    const start = local(0, 0, 0)
    const stacks = forkBalconies(id, start.x, start.z)
    if (stacks) {
      if (!stacks.length) return
      for (let n = 0; n < 5; n++) {
        for (const u of [1.45, 7.51, 9.72, 23.72, 25.88, 31.9]) pane(u, n, (n + Math.floor(u)) % 3)
        if (!n) for (const u of [4.68, 28.65]) pane(u, 0, 3)
      }
      // Wide pairs of enclosed loggias, flanked by narrower balconies
      // with a mix of solid skirts, railings and enclosed upper floors.
      const finishes = [
        [0xb1afa4, 0x795448, 0xaca79f, 0x99bca7, 0xd1d2cb],
        [0x8c7561, 0x694a39, 0xb87643, 0xe1ded5, 0x9b4b32],
      ]
      for (const [j, { u, width, first }] of stacks.entries()) {
        if (first) {
          for (let n = first; n < 5; n++) {
            pane(u, n, 3)
            balcony(u, n, (j ? [0, 1, 0, 1, 4] : [0, 1, 4, 0, 4])[n], width)
          }
          continue
        }
        loggia(u, width, j)
        for (let n = 0; n < 5; n++) {
          const y = .586 + n * 2.945
          const paint = finishes[j - 1][n]
          box(u, y + .598, .383, width - .09, 1.038, .034, paint)
          for (let k = 1; k < 6; k++) {
            box(u, y + .08 + .17 * k, .404, width - .11, .021, .015, paint)
            box(u + (k / 6 - .5) * width, y + 1.965, .39, .051, 1.68, .047, 0xcccac1)
          }
        }
      }
      return
    }
  }
  if (five && end && forward && L > 10) {
    pipe(L - 0.305)
    return
  }
  if (L < 14 && doors.length) {
    for (const { u } of doors) entry(u, 20, { w: 1.22, d: 1.37 })
    for (let n = 0; n < 5; n++) {
      for (let j = 0; j < 4; j++) {
        const u = ((j + 0.5) * L) / 4
        if (!n && (j === 0 || j === 3)) continue
        pane(u, n, (n + j) % 3, j === 0 || j === 3)
      }
    }
    return
  }
  if (L < 14) {
    if (five && !forward && L > 11.9) {
      // Recessed anchors, surface pipe and house number on the
      // exposed north gable above the diagonal footpath.
      for (const u of [2.391, 6.172, 10.02])
        for (let k = 1; k <= 5; k++) {
          box(u, k * 2.94 - 0.216, 0.042, 0.103, 0.117, 0.069, 0x4c4339)
          shadow(u, k * 2.94 - 0.206, 0.19, 0.19)
        }
      for (const u of [1.19, 10.76]) {
        tube([u, 0.34, 0.232], [u, 3.26, 0.232], 0.058, 0x807666)
        for (let i = 0; i < 3; i++) box(u, 0.83 + i, 0.149, 0.161, 0.056, 0.189, 0x575449)
      }
      tube([0.05, 3.26, 0.232], [L - 0.08, 3.26, 0.232], 0.056, 0x7e7059)
      tube([1.21, 3.83, 0.021], [1.21, 4.26, 0.872], 0.036)
      box(1.21, 4.22, 0.89, 0.268, 0.124, 0.451, 0x555751)
      box(1.21, 4.144, 0.89, 0.222, 0.057, 0.361, 0xddd7be)
      box(1.26, 2.582, 0.079, 0.427, 0.401, 0.08, 0x244269)
      for (let i = -1; i <= 1; i++) box(1.26, 2.582 + i * 0.124, 0.129, 0.177, 0.03, 0.02, 0xe3e8e1)
      for (let s of [-1, 1]) box(1.26 + 0.075 * s, 2.582 - s * 0.064, 0.129, 0.03, 0.124, 0.02, 0xe3e8e1)
      for (const u of [3.29, 8.93]) {
        box(u, 0.351, 0.074, 0.687, 0.253, 0.147, 0x373533)
        for (let i = 0; i < 6; i++) box(u - 0.259 + i * 0.105, 0.35, 0.178, 0.024, 0.258, 0.03, 0x686861)
      }
      return
    }
    const pos = L * 0.782
    for (const n of [0, 1, 2, 3, 4]) {
      pane(L * 0.173, n, n % 2, true)
      pane(L * 0.449, n, 3 + (n % 2))
    }
    loggia(pos, 3.13, six ? 1 : 0)
    return
  }
  const modules = Math.round(L / 3.16)
  for (let j = 0; j < modules; j++) {
    const u = (L * (j + 0.5)) / modules
    if (j % 6 === 3) loggia(u, 2.938, j)
    else for (let n = 0; n < 5; n++) pane(u, n, 3 + ((n + j) % 2))
  }
}
