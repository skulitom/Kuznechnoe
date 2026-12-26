import { panels, photoPlane } from './projection.js'

// Public DomoPhoto photographs (3dfxVoodoo3, CC BY-SA 4.0) with corresponding
// house numbers and credits in public/licenses.txt. Points use a 600x400 grid.
export const pionerEaves = new Map([
  [183583318, 9.42],
  [183583315, 7.35],
  [183583321, 8.29],
])
// The dark boards and paired loft opening behind the pale eaves of No. 12.
// Use the roof's own span and ridge so the last boards meet the verge.
export function pioneerGable({ local, box, solid, eaves, width, rise, x, out }) {
  const half = width / 2 + .49
  const point = (u, h) => local(x, eaves + h, u - width / 2)
  const n = Math.round(half / .175)
  for (const k of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const a = k * half * i / n, b = k * half * (i + 1) / n
      const pts = [point(a, 0), point(a, rise * (1 - i / n)), point(b, 0)]
      if (i + 1 < n) pts.push(point(b, rise * (1 - (i + 1) / n)))
      solid.face(pts, [0x443c36, 0x393533, 0x423f3c, 0x353432][i % 4], null,
        pts.length === 3 ? [0, 1, 2] : [0, 1, 2, 2, 1, 3])
    }
  }
  box(x + out * .034, eaves + .753, -width / 2, .095, 1.06, 1.14, 0x514b44)
  for (const k of [-1, 1])
    box(x + out * .087, eaves + .748, -width / 2 + k * .25, .028, .92, .445, 0x171c23)
}

const iron = 0x403933,
  limestone = 0xd4cec2
export function pioneerHomes({ scene, assets, rod, solid, steps, Batch, surface }) {
  const art = new Map(),
    lime = new Batch(),
    bricks = new Batch()
  function project(number, local, pts, x, w, low, high, z = 0.024, glass = null) {
    if (!art.has(number)) art.set(number, panels(scene, assets['pioner' + number]))
    const sample = photoPlane(...pts)
    art.get(number).add(
      (u, v) => local(x + w * u, high - (high - low) * v, z),
      (s, t) => sample(s, t).map((a) => a * 2.5),
      Math.max(4, Math.ceil(w * 1.6)),
      glass ? 4 : 12,
      glass,
    )
  }
  function draw({ id, sides, side, box, local, image, base, at, terrace, shadow, eaves, numberTile }) {
    const { length: L, angle, doors } = side
    const bar = (a, b, r = 0.019, tint = iron) => rod(local(...a), local(...b), r, tint)
    const end = angle > 1.9 && angle < 1.99
    if (id === 170846912 && end && L > 10) {
      project(
        3,
        local,
        [
          [64, 84],
          [214, 5],
          [216, 337],
          [62, 337],
        ],
        0,
        L,
        0.04,
        eaves - 0.09,
      )
      // The tall grey end has one off-centre three-light per storey.
      // Use all five sashes so the different curtains and open vents stay put.
      const u = 7.45
      const lights = [
        [1.78, 3.32, 278, 275, 302, 304],
        [4.56, 6.09, 227, 222, 249, 252],
        [7.44, 8.95, 176, 169, 194, 200],
        [10.25, 11.81, 125, 116, 142, 150],
        [13.1, 14.63, 76, 65, 90, 100],
      ]
      for (const [low, high, tl, tr, br, bl] of lights) {
        const pane = [[132, tl], [156, tr], [156, br], [132, bl]]
        project(3, local, pane, u - 1.023, 2.046, low, high, .067, [.5, .5, .96, .94])
        for (const offset of [-1.035, -.345, .345, 1.035])
          box(u + offset, (low + high) / 2, .083, .058, high - low, .065, 0xc1beb4)
        box(u, high, .064, 2.185, .076, .095, 0x928f86)
        box(u, low, .122, 2.223, .064, .219, 0xc1c2bd)
        box(u, low - .039, .221, 2.223, .041, .029, 0x858588)
        shadow(u, low - .04, 2.24, .193)
      }
      // Relief blocks along the footing, interrupted by three round vents.
      for (const [x, y] of [[.59, .22], [6.37, .29], [11.24, .34]]) {
        bar([x, y, .026], [x, y, .139], .141, 0x817d77)
        bar([x, y, .139], [x, y, .151], .111, 0x202025)
      }
      box(L / 2, .94, .069, L, .062, .15, 0x71737a)
      // The conduit loops under the box before climbing to the roof.
      const x = L - .737
      box(x, 1.307, .153, .854, .59, .296, 0x554f42)
      box(x, 1.317, .308, .806, .544, .045, 0xada894)
      project(3, local, [[198, 305], [207, 305], [207, 315], [198, 315]], x - .381, .604, 1.07, 1.56, .342)
      box(x + .32, 1.31, .343, .032, .142, .04, iron)
      box(x, 1.619, .185, .925, .057, .383, 0x6e695e)
      const cable = [[.05, 1.043], [.066, .846], [.252, .728], [.461, .774], [.523, .975], [.523, 1.88]]
      for (let i = 1; i < cable.length; i++) {
        const pin = ([dx, y]) => [x + dx, y, .176]
        bar(pin(cable[i - 1]), pin(cable[i]), .018, 0x282729)
      }
      for (const [a, b] of [[[-.24, 1.61], [-.41, 2.18]], [[-.41, 2.18], [-.187, 6.41]], [[-.187, 6.41], [.21, eaves + .116]]])
        bar([x + a[0], a[1], .074], [x + b[0], b[1], .074], .016, 0x302e2b)
      for (const p of [2.2, 6.18, 8.53, 11.29]) {
        const tip = [p, eaves + .376, .016]
        bar([p, eaves, .016], tip, .018, 0x403e3e)
        bar(tip, [p, eaves, -.294], .014, 0x403e3e)
      }
      bar([0, eaves + .324, .016], [L, eaves + .324, .016], .011, iron)
      return true
    }
    if (!pionerEaves.has(id)) return false
    const ten = id === 183583318,
      twelve = id === 183583315
    const fourteen = !ten && !twelve
    const short = L < 15,
      front = doors.length > 0,
      upper = ten ? 7.89 : eaves
    const skin = (points, u, w, h0 = 0.67, h1 = upper - 0.12, z = 0.022) =>
      project(ten ? 10 : twelve ? 12 : 14, local, points, u, w, h0, h1, z)
    // Lift just the sash off the old photograph. A separate panel per opening
    // keeps the evening light and passing shadows inside the frame.
    function sash(u, sill, w, h, [l, t, r, b, fall = 0], trim = limestone) {
      const pts = [[l, t], [r, t + fall], [r, b], [l, b - fall * .5]]
      project(twelve ? 12 : 14, local, pts, u - w / 2, w, sill, sill + h, .073, [.5, .49, .88, .89])
      for (const k of [-1, 1]) box(u + k * w / 2, sill + h / 2, .072, .065, h, .102, trim)
      box(u, sill + h, .058, w + .092, .063, .104, trim)
      box(u, sill - .047, .13, w + .32, .085, .26, trim)
      box(u, sill - .141, .079, w + .18, .11, .16, 0xa29889)
      if (twelve) box(u, sill - .159, .111, w + .24, .046, .186, 0xc2bdaf)
      shadow(u, sill - .18, w + .27, .21)
    }
    const plaster = ten ? 0xddd9cd : twelve ? 0xe2dcd0 : 0xd7c5ad
    function render(l, h, d, tint) {
      lime.face([local(0, l, d), local(L, l, d), local(L, h, d), local(0, h, d)], tint, [
        0,
        l / 5,
        L / 6,
        l / 5,
        L / 6,
        h / 5,
        0,
        h / 5,
      ])
    }
    render(-1.19, 0.889, 0.042, ten ? 0x817264 : twelve ? 0xb8b4aa : front ? 0xb2a193 : 0x754c40)
    render(0.865, upper - 0.26, 0.019, plaster)
    for (const [h, d] of [
      [0.045, 0.381],
      [0.19, 0.253],
      [0.28, 0.176],
    ])
      box(L / 2, upper - h, d / 2, L + 0.11, 0.12, d, plaster)
    if (ten) {
      // No. 10 has a band of silicate brick above the original cornice.
      // Mitre the skirt into both returns of the recessed middle section.
      const i = sides.indexOf(side)
      const turn = (k) => Math.tan((angle - sides[(i + k + sides.length) % sides.length].angle) / 2)
      const left = turn(-1), right = turn(1)
      const edge = (t, d, h) => local(left * d * (1 - t) + (L + right * d) * t, upper + h, d)
      const strip = (d, h, z, y, colour) =>
        solid.face([edge(0, d, h), edge(1, d, h), edge(1, z, y), edge(0, z, y)], colour)
      strip(0, -.03, .91, -.03, 0x5c5146)
      strip(.91, -.03, .91, .046, 0x746f65)
      strip(.91, .046, .036, .37, 0xa9a69b)
      rod(edge(0, .93, .052), edge(0, .034, .38), .047, 0x955e46)
      const repeat = L / 2.08
      bricks.face([edge(0, .036, .32), edge(1, .036, .32), edge(1, .036, 1.4), edge(0, .036, 1.4)],
        0xffffff, [0, 0, repeat, 0, repeat, 1, 0, 1])
      // Two groups on each projecting wing, set towards the corners on the ends.
      const count = L < 3 ? 0 : short ? 2 : Math.round(L / 5)
      for (let j = 0; j < count; j++) {
        const u = short && L > 10 ? (j ? L - 2.42 : 2.42) : L * (j + .5) / count
        const trim = j % 3 === 2 ? 0x77523c : 0xb5ae98
        box(u, upper + .838, .063, 2.22, 1.004, .08, 0x51493d)
        box(u, upper + .84, .108, 2.108, .94, .04, trim)
        for (let pane = -1; pane <= 1; pane++)
          box(u + .682 * pane, upper + .838, .132, .621, .814, .02,
            [0x33383f, 0x43526a, 0x555963, 0x353c4d][(pane + 1 + j) % 4])
        box(u, upper + .382, .148, 2.21, .058, .264, 0x878578)
      }
    }
    if (fourteen) {
      // The broad lower eaves of No. 14 turn the corner over exposed
      // timber brackets. The hip above is part of the main roof.
      const inner = (k, h) => local(k * L, upper + h, 0)
      const lip = (k, h) => local(k ? L + 1.12 : -1.12, upper + h, 1.12)
      solid.face([inner(0, .01), lip(0, -.23), lip(1, -.23), inner(1, .01)], 0x65564a)
      solid.face([lip(0, -.23), lip(0, -.165), lip(1, -.165), lip(1, -.23)], 0x77726b)
      box(L / 2, upper - .314, .981, L + 2, .165, .112, 0x553629)
      const n = Math.round(L / 1.36)
      for (let i = 0; i < n; i++) box(L * (i + .5) / n, upper - .37, .487, .154, .24, .989, 0x50352a)
    }
    if (L < 3) return true
    if (twelve && front) {
      skin([[341, 82], [558, 171], [559, 311], [341, 321]], 0, L, .83, upper - .34)
      // The narrow middle opening has no transom. Below it the angled
      // view of the hood must give way to the actual projecting canopy.
      const above = [
        [2.35, 1.26, [373, 121, 389, 181, 5]],
        [6.12, 1.2, [430, 141, 443, 193, 4]],
        [9.32, 1.23, [470, 156, 480, 201, 3]],
        [12.76, 1.24, [504, 168, 513, 210, 3]],
        [16.15, 1.16, [534, 178, 541, 217, 2]],
      ]
      for (const [u, w, pane] of above) sash(u, 4.73, w, 1.67, pane)
      skin([[349, 226], [365, 228], [365, 312], [349, 313]], 8.25, 4.84, .9, 3.54, .047)
      const left = [374, 232, 391, 287, 1]
      sash(2.41, 1.65, 1.29, 1.63, left)
      sash(6.16, 1.65, 1.2, 1.63, [432, 240, 444, 289, 1])
      sash(12.86, 1.65, 1.34, 1.63, left)
      sash(16.25, 1.65, 1.2, 1.63, [535, 254, 542, 291, 1])
    } else if (twelve && end) {
      skin([[44, 150], [337, 82], [337, 320], [47, 317]], 0, L, .83, upper - .34)
      sash(5.22, 4.65, 1.23, 1.7, [121, 154, 142, 201, -4], 0xb7b6a9)
      sash(5.27, 1.63, 1.24, 1.61, [124, 247, 144, 292, -1], 0xc8c6b8)
    } else if (fourteen && front) {
      // Sample above and below the projecting balcony. The photographed
      // siding and the open outer door would otherwise repeat on the wall.
      skin([[316, 106], [533, 199], [534, 229], [316, 161]], 0, L, 5.2, upper - .36)
      skin([[316, 228], [446, 246], [446, 329], [316, 330]], 0, 9.06, .887, 4.12)
      skin([[482, 256], [534, 263], [536, 326], [482, 328]], 12.92, L - 12.92, .887, 4.12)
      skin([[431, 256], [445, 260], [445, 327], [431, 328]], 9.06, 3.87, .887, 4.12)
      skin([[497, 310], [504, 310], [504, 327], [497, 327]], 12.91, 1.17, .887, 1.65, .041)
      const dark = 0x543c31, pale = 0xd8d5cb
      // The first two window frames above the balcony are still dark wood.
      for (const [u, width, trim, pane] of [
        [3.41, 2.23, dark, [362, 147, 387, 169, 7]],
        [7.59, 1.31, dark, [425, 170, 436, 187, 3]],
        [11.89, 1.36, pale, [190, 161, 210, 205, -6]],
        [16.21, 2.24, pale, [502, 202, 514, 214, 3]],
      ]) {
        sash(u, 5.16, width, 1.87, pane, trim)
        box(u, 6.45, .1, width, .071, .061, trim)
        box(u + width * .11, 6.086, .103, .052, 1.857, .055, trim)
      }
      for (const [u, w, pane] of [
        [3.29, 1.48, [359, 245, 378, 299, 3]],
        [6.74, 1.41, [409, 254, 422, 302, 2]],
        [13.65, 1.49, [511, 272, 519, 307, 1]],
        [17.22, 1.39, [511, 272, 519, 307, 1]],
      ]) {
        sash(u, 1.77, w, 2.01, pane, pale)
        box(u, .53, .055, .31, .348, .08, 0x958b7e)
        box(u, .53, .097, .212, .254, .033, 0x4f423b)
      }
    } else if (fourteen && end) {
      // Stop short of the van parked in front of the corner.
      skin([[70, 184], [307, 105], [307, 306], [73, 290]], 0, L, 1.55, upper - .31)
      sash(5.86, 5.31, 1.37, 2.1, [131, 178, 148, 218, -4], 0x544332)
      sash(9.46, 5.33, 1.32, 2.1, [190, 161, 210, 205, -6])
      sash(5.81, 1.64, 1.36, 1.99, [134, 263, 149, 305, -1])
      sash(9.44, 1.64, 1.34, 1.99, [190, 255, 210, 302, -2])
      box(L / 2, .888, .055, L, .063, .145, 0x776150)
      bar([0, 1.13, .152], [L, 1.13, .152], .042, 0x897344)
    } else {
      const wing = ten && short && Math.cos(angle) > 0.9
      for (let level = 0; level < 2; level++) {
        // Four lower bays between the two staircases and five above.
        // Out on the wings the upper pair opens onto one shared balcony.
        const n = front ? 4 + level : wing ? 2 : short ? 1 : Math.round(L / 3.48)
        const gap = front && !level ? 2.72 : 0
        for (let j = 0; j < n; j++) {
          const u = wing ? L / 2 + (j ? 1.48 : -1.48) : gap + (L - gap * 2) * (.5 + j) / n
          const door = wing && level && j === 0
          const sill = (ten ? 1.87 : 1.1) + level * 3.15
          if (ten) {
            const pts = level
              ? [[389, 162], [403, 164], [403, 197], [389, 195]]
              : [[389, 226], [403, 227], [403, 258], [389, 257]]
            project(10, local, pts, u - .653, 1.306, sill, sill + 1.74, .069, [.49, .5, .88, .88])
          } else image(3 + (j % 3), u, sill, 1.32, 1.74, 0.07)
          if (door) {
            box(u, 4.825, .057, 1.42, .397, .114, limestone)
            box(u - .29, 4.84, .116, .61, .29, .034, 0xbab8ad)
            box(u + .34, 4.84, .116, .48, .29, .034, 0xbab8ad)
          } else {
            box(u, sill - 0.035, 0.142, 1.51, 0.108, 0.264, limestone)
            shadow(u, sill, 1.61, 0.38)
          }
          for (const s of [-1, 1]) box(u + 0.686 * s, sill + 0.86, 0.062, 0.071, 1.849, 0.088, limestone)
          if (ten) {
            box(u, sill + 1.734, .07, 1.44, .072, .108, limestone)
            box(u - .232, sill + .87, .08, .047, 1.74, .043, 0xccc9bf)
            if (wing && !level) railing(u, 1.819, 1.5, .214, 4)
          }
        }
      }
      if (wing) {
        const u = L / 2
        box(u, 4.534, 0.693, 4.53, 0.19, 1.489, 0x6b4a3a)
        railing(u, 4.63, 4.48, 1.369)
        const x = L * 0.112
        bar([x, 4.23, 0.057], [x, 4.46, 0.57], 0.031)
        bar([x, 4.51, 0.55], [x + 0.039, 4.58, 0.643], 0.399, 0xb8b5aa)
        bar([x, 4.226, 0.551], [x + 0.03, 4.47, 1.05], 0.024)
        for (let j = 0; j < 14; j++) box(u - 2.109 + 0.323 * j, 4.411, 0.708, 0.068, 0.076, 1.364, iron)
      }
    }
    function railing(u, y, w, d, count = 11) {
      for (const h of [0.04, 0.233, 0.84, 0.982]) bar([u - w / 2, y + h, d], [u + w / 2, y + h, d], 0.022)
      for (const s of [-1, 1]) {
        const x = u + (s * w) / 2
        bar([x, y + 0.98, d], [x, y + 0.98, 0.04], 0.029)
        for (let i = 1; i < d / 0.19; i++) bar([x, y, 0.19 * i], [x, y + 0.98, 0.19 * i])
      }
      for (let j = 0; j <= count; j++) {
        const x = u - w / 2 + (j * w) / count
        bar([x, y, d], [x, y + 1, d])
        if (j === count) continue
        for (const h of [0.137, 0.878]) {
          const point = (i) => [
            x + (w / count) * (0.42 + 0.31 * Math.cos((i * Math.PI) / 4)),
            y + h + 0.079 * Math.sin((i * Math.PI) / 4),
            d + 0.008,
          ]
          for (let i = 0; i < 8; i++) bar(point(i), point(i + 1), 0.012)
        }
      }
    }
    if (!front) return true
    if (ten) {
      for (let i = 0; i < 14; i++) {
        const wire = (j) => [(L * j) / 14, 3.879 - 0.191 * Math.sin((Math.PI * j) / 14), 0.247]
        bar(wire(i), wire(i + 1), 0.019)
      }
      for (let j = 0; j < 12; j++) box(4.48 + 0.898 * j, 4.19, 1.16, 0.118, 0.142, 2.39, iron)
      // Faded red cellar shutters, clear of the sloping cheeks of the stairs.
      for (const u of [4.5, L - 4.5]) {
        box(u, .713, .069, 1.94, 1.1, .159, 0x59423b)
        for (const k of [-1, 1]) {
          box(u + k * .466, .71, .154, .91, 1.02, .048, k < 0 ? 0x92554d : 0x995d51)
          box(u + k * .066, .73, .192, .038, .126, .053, iron)
          for (const y of [.38, 1.028]) box(u + k * .82, y, .183, .17, .058, .02, 0x613e36)
        }
      }
      for (const u of [6.45, L - 6.45]) {
        box(u, .73, .059, .42, .33, .07, limestone)
        box(u, .73, .098, .314, .246, .028, 0x342f2b)
        for (const k of [-1, 0, 1]) box(u + k * .08, .73, .124, .018, .26, .018, iron)
      }
    } else if (fourteen) {
      const left = .47, split = .687 * L, right = L - .47
      box(L / 2, 4.256, .87, right - left, .207, 1.78, 0x978575)
      // Stained timber soffit, with folded cladding on the outside and ends.
      for (let j = 0; j < 8; j++)
        box(L / 2, 4.135, .105 + j * .218, right - left, .055, .215, [0x88513c, 0x804331, 0x95563c][j % 3])
      for (const [a, b, paint, lip] of [
        [left, split, 0xc6cbcb, 0xa7afb0],
        [split, right, 0x755653, 0x523d40],
      ]) {
        box((a + b) / 2, 4.89, 1.697, b - a, 1.096, .072, paint)
        for (let i = 0; i < 8; i++) box((a + b) / 2, 4.376 + i * .134, 1.74, b - a, .033, .055, lip)
        box((a + b) / 2, 5.453, 1.71, b - a, .063, .136, lip)
        const edge = a === left ? a : b
        box(edge, 4.89, .852, .079, 1.096, 1.71, paint)
        for (let i = 0; i < 8; i++) box(edge, 4.376 + i * .134, .857, .121, .033, 1.714, lip)
        box(edge, 5.453, .854, .136, .063, 1.72, lip)
      }
      for (const u of [left, split, right]) box(u, 4.887, 1.723, .049, 1.132, .105, 0x87827d)
    }
    const line = ten ? 3.79 : twelve ? 3.84 : 3.913
    bar([0, line, .169], [L, line, .169], .044, ten ? iron : 0x764934)
    for (let i = 0; i < L; i += 2.86) box(i, line, .107, .074, .192, .231, iron)
    if (twelve) {
      for (const x of [.04, L - .04]) {
        bar([x, .04, .169], [x, line, .169], .046, 0x805337)
        for (const y of [.63, 2.45]) box(x, y, .12, .103, .051, .245, iron)
      }
    }
    for (const { u } of doors) {
      const landing = ten ? 1.04 : 0.22
      const d = ten ? 2.97 : 1.45
      const low = at(u, d) + 0.045,
        count = Math.max(1, Math.round((landing - low) / 0.174))
      terrace(u, 0, 3.15, 4.49)
      for (let i = 0; i < count; i++) {
        const depth = d - i * 0.33,
          top = low + ((landing - low) * (i + 1)) / count
        box(u, top - 0.139, depth * 0.5, 2.095, 0.275, depth, 0x8c8072)
        steps.add(local(u, 0, depth / 2), angle, 2.095, depth, base + top)
      }
      box(u, landing + 1.18, 0.082, 1.52, 2.463, 0.124, 0x463631)
      if (twelve) {
        // The russet door sits within a stepped stone surround. The little
        // arch of plaster above the hood is separate from its iron hoop.
        box(u, 1.365, .16, 1.27, 2.253, .081, 0x864837)
        box(u, 1.02, .218, 1.235, .032, .038, 0x623e31)
        box(u + .493, 1.32, .211, .088, .274, .027, iron)
        bar([u + .493, 1.25, .242], [u + .493, 1.42, .242], .024)
        for (const k of [-1, 1]) {
          box(u + k * .776, 1.59, .118, .179, 2.78, .244, limestone)
          box(u + k * .776, .537, .152, .235, .697, .27, 0xa6a195)
        }
        for (const [y, w, d] of [[2.951, 1.93, .27], [3.036, 2.18, .352], [3.132, 1.79, .204]])
          box(u, y, d / 2, w, .094, d, limestone)
        const crest = i => [u - .52 * Math.cos(i * Math.PI / 12), 3.18 + .53 * Math.sin(i * Math.PI / 12), .117]
        for (let i = 0; i < 12; i++) bar(crest(i), crest(i + 1), .074, limestone)
      } else if (fourteen) {
        // Green inner door and the brown steel leaf standing open to its right.
        box(u, 1.346, .157, 1.21, 2.217, .061, 0x244c43)
        box(u, 2.717, .157, 1.954, .165, .331, limestone)
        for (const k of [-1, 1]) {
          box(u + .801 * k, 1.51, .108, .14, 2.75, .228, 0xa0937e)
          const x = u + k * .998
          bar([x, 2.74, .097], [x, 3.36, .72], .023)
          bar([x, 3.36, .72], [x, 3.36, .065], .023)
        }
        for (let j = 0; j < 3; j++) box(u, 3.308 + j * .079, .355, 2.04 + j * .105, .085, .635 + .073 * j, limestone)
        const leaf = (w, y, z) => local(u + .632 + .6 * w - .8 * z, y, .22 + .8 * w + .6 * z)
        for (const z of [0, .066])
          solid.face([leaf(0, .247, z), leaf(1.21, .247, z), leaf(1.21, 2.49, z), leaf(0, 2.49, z)], 0x593630)
        for (const w of [0, 1.21])
          solid.face([leaf(w, .247, 0), leaf(w, .247, .066), leaf(w, 2.49, .066), leaf(w, 2.49, 0)], iron)
        solid.face([leaf(0, 2.49, 0), leaf(1.21, 2.49, 0), leaf(1.21, 2.49, .066), leaf(0, 2.49, .066)], iron)
        rod(leaf(1.09, 1.25, .076), leaf(1.09, 1.53, .076), .029, iron)
      } else image(22, u, landing + .009, 1.27, 2.26, .162)
      if (numberTile != null) {
        const x = twelve ? L - .55 : fourteen ? L - .94 : u + (u > L / 2 ? -1.22 : 1.22)
        image(numberTile, x, twelve ? 2.22 : landing + 1.61, .58, .412, .119)
      }
      for (const s of [-1, 1]) {
        const x = u + s * 0.98
        if (ten) {
          const side = (z, h) => local(x, h, z)
          solid.face(
            [side(1.19, landing), side(d + 0.47, low), side(d + 0.47, low - 0.15), side(1.19, low - 0.19)],
            0x726050,
          )
          solid.face(
            [
              side(1.19, landing),
              local(x + s * 0.57, landing, 1.19),
              local(x + s * 0.57, low, d + 0.47),
              side(d + 0.47, low),
            ],
            0x997b6a,
          )
          bar([x, landing + 0.916, 0.17], [x, landing + 0.916, 1.19], 0.029)
          bar([x, landing + 0.916, 1.19], [x, low + 0.96, d], 0.033)
          for (let i = 0; i < 6; i++) {
            const z = 1.19 + ((d - 1.19) * i) / 5,
              y = landing + ((low - landing) * i) / 5
            bar([x, y, z], [x, y + 0.944, z], 0.024)
          }
        } else if (twelve) {
          const brace = i => [x, 2.06 + .65 * Math.sin(i * Math.PI / 14), 1.08 - .96 * Math.cos(i * Math.PI / 14)]
          for (let i = 0; i < 7; i++) bar(brace(i), brace(i + 1), .019)
          bar([x, 2.028, .113], [x, 2.721, .113], .028)
          bar([x, 2.722, .113], [x, 2.722, 1.19], .028)
        }
      }
      if (twelve) {
        bar([u - .99, 2.722, 1.19], [u + .99, 2.722, 1.19], .022)
        for (let i = 0; i < 8; i++) {
          const p = (k, z) => local(u - 0.99 + 0.2475 * k, 2.722 + 0.333 * Math.sin((k * Math.PI) / 8), z)
          solid.face([p(i, 0), p(i, 1.19), p(i + 1, 1.19), p(i + 1, 0)], 0x858787)
          bar(
            [u - 0.99 + 0.2475 * i, 2.722 + 0.333 * Math.sin((i * Math.PI) / 8), 1.19],
            [u - 0.99 + 0.2475 * (i + 1), 2.722 + 0.333 * Math.sin(((i + 1) * Math.PI) / 8), 1.19],
          )
        }
      }
    }
    return true
  }
  return {
    draw,
    finish() {
      for (const a of art.values()) a.finish()
      // The two red courses enclose a row of alternating headers in pioner10.jpg.
      const bond = surface(256, 168, (g) => {
        g.fillStyle = '#848076'
        g.fillRect(0, 0, 256, 168)
        for (let row = 0; row < 14; row++) {
          const step = row === 7 ? 16 : 32
          for (let x = row % 2 ? 0 : -16; x < 256; x += step) {
            const red = row === 5 || row === 9 || (row === 7 && x % 32 === 0)
            const pale = ['#dad7cc', '#c6c4bd', '#d2cec5', '#e1ded5', '#c8cbc7']
            g.fillStyle = red ? '#a45940' : pale[(row * 3 + (x + 16) / 16) % pale.length]
            g.fillRect(x, row * 12, step - 1, 10.8)
          }
        }
        const shadow = g.createLinearGradient(0, 0, 0, 63)
        shadow.addColorStop(0, '#1b140dbb')
        shadow.addColorStop(1, '#1b140d00')
        g.fillStyle = shadow
        g.fillRect(0, 0, 256, 63)
      })
      bricks.finish(scene, bond)
      // Damp bands at ground level, broken patches of older limewash and roughcast.
      const walls = lime.finish(scene, assets.concrete_wall_004)
      walls.material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
       vec3 stucco=texture2D(map,vMapUv).rgb;
       float wear=texture2D(map,vec2(.3,.71)-1.82*vMapUv.yx).r;
       float dirt=1.-smoothstep(.02,.31,vMapUv.y+.093*wear);
       float flake=1.-smoothstep(.25,.48,wear+.21*stucco.g);
       diffuseColor.rgb*=clamp(vec3(.32)+.83*stucco+.44*wear,vec3(.36),vec3(1.09));
       diffuseColor.rgb*=1.-.38*dirt-.31*flake;
     `,
        )
      }
    },
  }
}
