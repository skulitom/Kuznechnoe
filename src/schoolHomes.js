import { pierced } from './shopKit.js'
import { photoWall } from './projection.js'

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
// Measured centres and widths of the windows on the south gables.
const endWindows = {
  3: [[.307, 1.35], [.704, .95]],
  5: [[.328, 1.50], [.719, .85]],
  7: [[.303, 1.30], [.716, .95]],
  6: [[.328, 1.45], [.702, .95]],
  8: [[.329, 1.50], [.741, .95]],
  9: [[.358, 1.20], [.589, 1.20], [.840, 1.10]],
}
const dark = 0x443d36,
  zinc = 0x888c91

// Clear strips of plaster from between the windows in DomoPhoto
// 186310–312. Keep each house's paint and weathering on both floors.
// South gable, north gable, street, courtyard.
const finishes = {
  3: [[484, 225, 638, 544], [118, 326, 178, 575], [355, 261, 397, 584], [824, 254, 899, 473]],
  5: [[320, 190, 416, 575], [199, 267, 245, 447], [683, 261, 775, 458], [501, 176, 568, 443]],
  7: [[1197, 340, 1281, 699], [1333, 368, 1390, 609], [997, 306, 1098, 697], [878, 328, 960, 666]],
}
// The old stencilled numbers and the two enamel street plates on the
// gables. The photographs look along the wall, so rectify each separately.
const endNames = {
  3: [0, [[577, 566], [645, 565], [645, 619], [577, 619]]],
  5: [1, [[388, 600], [440, 595], [440, 653], [388, 653]]],
  6: [3, [[609, 579], [657, 575], [657, 595], [609, 598]]],
  7: [2, [[1355, 624], [1378, 624], [1378, 641], [1355, 642]]],
}
// Rectified centres in the July 2020 courtyard views. The second row
// over the doorways is a little more irregular than the ground floor.
const upperBays = {
  3: [.081, .212, .326, .442, .569, .696, .801, .927],
  5: [.084, .207, .310, .443, .573, .685, .806, .937],
  6: [.054, .152, .256, .357, .483, .624, .751, .943],
  8: [.067, .171, .275, .388, .516, .642, .786, .920],
}

const split = 3.75
export function schoolHomes(side, skin) {
  const { id, L, forward, local, doors, box, tube, eaves, shadow, entry, solid, bricks, brickWindow } = side
  const photo = photoWall(skin, local)
  const no = schoolRow.get(id), end = L < 15, plaster = no === 3 || no === 5 || no === 7
  const holes = [[], []]
  // Anchor the plaster to wall coordinates so the grain continues above
  // and below the openings. Mirror at the joins to avoid a hard seam.
  const [x, y, right, bottom] = finishes[no]?.[end ? forward ? 0 : 1 : doors.length ? 3 : 2] ?? []
  // No. 7 has one large patch of bare render under the south cornice.
  const span = no === 7 && end && forward ? L * .83 : L / Math.ceil(L / 3.5)
  const v = h => y + (bottom - y) * (eaves - h) / (eaves - .585)
  function wall(l, r, low, high) {
    if (plaster) {
      for (let i = Math.floor(l / span); i * span < r - .0001; i++) {
        const a = Math.max(l, i * span), b = Math.min(r, (i + 1) * span)
        const u = t => x + (right - x) * Math.abs(t / span - i - i % 2)
        photo((no - 3) / 2, [[u(a), v(high)], [u(b), v(high)], [u(b), v(low)], [u(a), v(low)]],
          a, b - a, low, high, 0, 1, 1)
      }
    } else {
      const a = l / 10.4, b = r / 10.4, y = low / 2.1, top = high / 2.1
      bricks.face([local(l, low, 0), local(r, low, 0), local(r, high, 0), local(l, high, 0)],
        0xf4f3ef, [a, y, b, y, b, top, a, top])
    }
  }
  function masonry() {
    pierced(0, L, .585, split, holes[0], wall)
    pierced(0, L, split, eaves, holes[1], wall)
  }
  function pane(u, n, w, balcony = false, low = 1.19 + 3.32 * n, h = 1.64) {
    const left = u - w / 2, right = u + w / 2, top = low + h, depth = -.16
    const sill = balcony ? 3.832 : low
    holes[n].push({ left, right, sill, top })
    const paint = plaster ? 0xcbb9a6 : 0xc6c5bf
    function reveal(x, y, a, b, colour) {
      solid.face([local(x, y, 0), local(a, b, 0), local(a, b, depth), local(x, y, depth)], colour)
    }
    reveal(left, sill, left, top, paint)
    reveal(right, top, right, sill, paint)
    reveal(left, top, right, top, plaster ? 0x877368 : 0x8c8a84)
    reveal(right, sill, left, sill, 0xe4ded2)
    brickWindow(u, n, w, low, top, depth, balcony ? 1 : 0)
    if (balcony) {
      // Double doors. Both leaves reach the slab. Fit the solid lower
      // panels below the glass, with one centre post running to the head.
      const colour = 0xe2ded0
      box(u, (sill + low) / 2, depth + .024, w, low - sill, .048, colour)
      box(u, sill + .026, -.025, w + .14, .052, .28, 0x827971)
      for (const sign of [-1, 1])
        box(u + sign * w / 4, (sill + low) / 2, depth + .056, w / 2 - .15, low - sill - .19, .023, 0xb7b3a8)
      box(u, (sill + top) / 2, depth + .036, .06, top - sill, .072, colour)
    } else {
      box(u, sill - .034, .027, w + .135, .068, .382, 0xb6b0a4)
      if (plaster) box(u, sill - .016, .179, w + .171, .032, .203, 0xd4d2c8)
      else box(u, top + .052, .024, w + .32, .103, .06, 0x9b9992)
      shadow(u, sill - .068, w + .28, .29)
    }
  }
  if (plaster) {
    for (const [y, d, c] of [
      [.19, .286, 0x997e68], [.257, .21, 0xe8d5b7], [.298, .12, 0xb39c86], [.35, .09, 0xe0ccb2],
    ]) box(L / 2, eaves - y, d * .44, L + d, .055, d, c)
  }
  box(L / 2, .455, .04, L, .092, .132, 0x70695e)
  if (end) {
    if (forward) {
      for (const [f, w] of endWindows[no]) {
        pane(f * L, 0, w, false, no === 6 ? 1.45 : 1.19, 1.5)
        pane(f * L, 1, w, false, no === 9 ? 4.6 : no === 5 ? 4.71 : plaster ? 4.88 : 4.97, 1.5)
      }
    } else {
      const bays = no === 9 ? [.37, .65, .87] : no === 5 ? [.245, .61] : no === 7 ? [.269, .703] : [.246, .647]
      for (const f of bays) for (const n of [0, 1]) pane(f * L, n, 1.27)
    }
    masonry()
    if (forward && endNames[no]) {
      const [tile, corners] = endNames[no], plate = no === 6 || no === 7
      const w = plate ? .98 : 1.21, h = plate ? .4 : .69, u = L - 1.12
      if (plate) box(u, 2.34, .024, w + .045, h + .045, .052, 0x58595a)
      photo(tile, corners, u - w / 2, w, 2.34 - h / 2, 2.34 + h / 2, plate ? .055 : .007)
    }
    if (no === 6 && forward) {
      box(6.32, 1.29, 0.219, 0.93, 1.29, 0.416, 0xb2b2af)
      box(6.32, 1.99, 0.26, 1.14, 0.093, 0.53, zinc)
      tube([6.32, 0.77, 0.216], [6.32, -0.14, 0.41], 0.069, 0x8e3229)
      tube([6.32, 1.87, 0.13], [6.32, eaves - .184, 0.13], 0.028)
    }
    return
  }
  if (doors.length) {
    if (no !== 9) {
      for (const f of [.091, .222, .444, .556, .778, .91]) pane(L * f, 0, 1.386, false, 1.148, 1.753)
      for (const f of upperBays[no] ?? upperBays[5]) pane(L * f, 1, 1.24, false, 4.73, 1.5)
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
    if (no === 9) {
      for (let j = 0; j < 12; j++) {
        const u = (L * (j + .5)) / 12
        if (!doors.some((d) => Math.abs(d.u - u) < 1.64)) pane(u, 0, 1.39)
        pane(u, 1, 1.39)
      }
    }
    masonry()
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
    for (let j = 0; j < 14; j++) {
      const u = ((j + .52) * L) / 14
      for (const n of [0, 1]) pane(u, n, j % 4 === 1 ? 1.95 : 1.31)
    }
    return masonry()
  }
  // The pale downpipe in 186312 falls between the central pair of bays.
  if (no === 7) side.pipe(L / 2)
  for (let j = 0; j < 10; j++) {
    const u = (L * (j + 0.58)) / 10.16
    const open = plaster && [0, 2, 7, 9].includes(j)
    const width = [3, 4, 6, 8].includes(j) ? 1.79 : 1.21
    pane(u, 0, width)
    pane(u, 1, width, open)
    if (!open) continue
    const y = 3.76
    box(u, y, .443, 1.97, .144, .934, 0x80786d)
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
  masonry()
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
