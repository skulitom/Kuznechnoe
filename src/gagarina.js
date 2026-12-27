import { brickBlocks, gagarinaEntries, streetBrick, plinth, timberBalcony } from './gagarinaOne.js'
import { series85, glazedBay } from './gagarinaSeries.js'

// Gagarina. House numbers and staircase spacing follow the map. Visible
// balcony finishes are taken from the July 2020 photographs. The reverse
// elevation of each building is inferred where the photographer could not see it.
export function gagarina(data) {
  const {
    id, L, angle, doors, local, wall, surface, rect, box, tube, entry, shadow,
    forward, eaves, at, image, solid, numberTile, brickWindow,
  } = data
  const number = brickBlocks.get(id)
  const one = number === 1, two = number === 2, three = number === 3, four = number === 4
  const end = L < 14
  const shopEnd = one && end && Math.sin(angle) < 0
  const coal = 0x473f39
  const paint = [0x4f483e, 0x72685c, 0x51756d, 0x8d7a59, 0xb6b5af, 0x566377]
  const shell = streetBrick(data)
  if (L < 1.1) return shell.finish()
  function pane(u, n, w = 1.346, door = 0) {
    const tiny = w < 1
    const low = 1.271 + n * 2.945 + (tiny ? .418 : 0)
    const h = tiny ? .877 : 1.49
    // Match the post in the glazing to the door leaf, including the
    // narrower opening on the long walls.
    const leaf = door ? w * (end ? .5 : .35) : 0
    const floor = balconyLevel(n) + .0845
    const depth = shell.open(n, u, w, low, low + h, door, leaf, floor)
    brickWindow(u, n, w, low, low + h, depth, door)
    const sill = u - door * (leaf + .08) / 2
    const inset = -depth
    box(sill, low - .039, .093 - inset / 2, w - leaf + (door ? .043 : .123), .069, .186 + inset, 0xb4b2ab)
    box(u, low + h + 0.057, 0.049, w + 0.362, 0.096, 0.105, 0x969391)
    shadow(sill, low - 0.05, w - leaf + 0.34, 0.305)
    if (door) {
      const x = u + door * (w - leaf) / 2, frame = 0xe4e3d8
      const post = x - door * leaf / 2
      box(x, (floor + low) / 2, depth + .014, leaf, low - floor, .028, frame)
      box(x, (floor + low) / 2, depth + .033, leaf - .14, low - floor - .14, .016, 0xc0bdb1)
      box(x, floor + .026, -.045, leaf + .08, .052, .18, 0x90867b)
      box(x, low + .018, depth + .027, leaf, .046, .054, frame)
      for (const a of [post, x + door * (leaf / 2 - .028)])
        box(a, (floor + low + h) / 2, depth + .029, .053, low + h - floor, .058, frame)
      box(post + door * .033, low + .43, depth + .074, .024, .137, .038, 0x837f76)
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
    const closed = j >= 4
    if (closed && number === 5) {
      glazedBay(data, u, w, n, y, d, 0x8292a1)
      box(u, y + 2.86, d / 2, w + .07, .117, d + .13, coal)
      return
    }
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
      if (!closed) box(u, y + .556, d - .026, w - .045, .875, .031, c)
      if (closed) {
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
        // Fold the front round to meet the cladding on both sides.
        for (const x of [u - w / 2, u + w / 2]) box(x, y + 1.44, d + .032, .071, 2.748, .119, c)
        for (const h of [.109, 2.774]) box(u, y + h, d + .039, w, .094, .087, c)
      } else {
        for (const k of [-1, 1]) box(u + (k * w) / 2, y + 0.59, 0.5, 0.012, 0.952, 0.961, c)
        if (one && j === 2) {
          box(u - 0.647, y + 1.307, 0.821, 0.564, 0.341, 0.219, 0x78604d)
          for (const x of [u - .84, u - .45]) box(x, y + 1.121, .9, .032, .044, .316, pale)
        }
      }
    }
    if (!closed) {
      box(u, y + .124, d, w + .034, .042, .038, pale)
      for (const x of [u - w / 2, u + w / 2]) box(x, y + .124, d / 2, .037, .042, d, pale)
      for (let i = 0; i < 18; i++)
        box(u - w * 0.465 + w * 0.055 * i, y + 0.61, d, 0.021, 1.048, 0.021, pale)
    }
  }

  if (number === 5 || number === 6) {
    series85(data, number, pane, balcony)
    return shell.finish()
  }
  // No. 4 has short kitchen windows over the entrance bays.
  if (!four) gagarinaEntries({ L, angle, doors, box, image, shadow, numberTile: one ? numberTile : null })
  plinth({ L, doors, box, at })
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
  if (end) {
    const u = L / 2
    const finishes = shopEnd ? [0, 0, 0, 4, 1]
      : one ? [0, 0, 0, 2, 1]
      : three ? [0, 0, 1, 0, 0]
      : [0, 1, 3, 2, 3]
    for (let n = 0; n < 5; n++) {
      for (const a of [u - 3.44, u + 3.37]) pane(a, n)
      pane(u, n, 1.346, n && finishes[n] < 4 ? 1 : 0)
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
          pane(center + d, n)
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
          pane(u, n, k === 2 ? (four ? .994 : 1.346) : 1.917, door)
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
}
