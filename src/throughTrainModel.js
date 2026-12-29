import * as T from 'three'

const { PI, cos, sin } = Math
const sides = [-1, 1]
const black = 0x201f1e, steel = 0x353838, iron = 0x4e4840, rust = 0x784939, silver = 0x9c9c90
const cream = 0xf1d8a4, glass = 0x263946, red = 0xb53625

// Build one indexed mesh for a whole car. Keep the ridges sharp and
// paint the steel in the vertices, including the stencils and rust marks.
export function metalwork() {
  const vertices = [], colours = [], triangles = [], paint = new T.Color()
  function face(color, a, b, c, d) {
    const i = vertices.length / 3
    vertices.push(...a, ...b, ...c)
    paint.set(color)
    const { r, g, b: blue } = paint
    colours.push(r, g, blue, r, g, blue, r, g, blue)
    triangles.push(i, i + 1, i + 2)
    if (d) {
      vertices.push(...d)
      colours.push(r, g, blue)
      triangles.push(i, i + 2, i + 3)
    }
  }
  function box(x, y, z, length, height, width, color) {
    const l = x - length / 2, r = x + length / 2, a = y - height / 2, b = y + height / 2
    const n = z - width / 2, f = z + width / 2
    const A = [l, a, n], B = [r, a, n], C = [r, b, n], D = [l, b, n]
    const E = [l, a, f], F = [r, a, f], G = [r, b, f], H = [l, b, f]
    face(color, A, D, C, B)
    face(color, E, F, G, H)
    face(color, A, E, H, D)
    face(color, B, C, G, F)
    face(color, D, H, G, C)
    face(color, A, B, F, E)
  }
  function rod(a, b, radius, color, count = 6) {
    const axis = new T.Vector3().subVectors(new T.Vector3(...b), new T.Vector3(...a)).normalize()
    const u = new T.Vector3(...(Math.abs(axis.y) > .9 ? [1, 0, 0] : [0, 1, 0])).cross(axis).normalize()
    const v = new T.Vector3().crossVectors(axis, u)
    const at = (p, t) => p.map((n, i) => n + radius * (cos(t) * u.getComponent(i) + sin(t) * v.getComponent(i)))
    let left = at(a, 0), right = at(b, 0)
    for (let j = 1; j <= count; j++) {
      const t = 2 * PI * j / count, l = at(a, t), r = at(b, t)
      face(color, left, l, r, right)
      face(color, a, l, left)
      face(color, b, right, r)
      left = l
      right = r
    }
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
    g.setIndex(triangles)
    g.computeVertexNormals()
    return g
  }
  return { box, rod, face, finish }
}

// Pair of flanged wheels on one axle. A dab of white paint on the
// outside of each web shows the wheels turning behind the axle boxes.
function wheelset(radius) {
  const { rod, box, finish } = metalwork()
  rod([0, 0, -1.15], [0, 0, 1.15], .097, iron)
  for (const s of sides) {
    const disk = (lo, hi, r, tint) => rod([0, 0, s * lo], [0, 0, s * hi], r, tint, 20)
    disk(.67, .705, radius + .025, iron)
    disk(.705, .835, radius, silver)
    disk(.834, .858, radius - .041, iron)
    disk(.857, .865, radius - .096, steel)
    disk(.862, .976, .17, rust)
    box(0, radius - .15, .872 * s, .039, .12, .015, cream)
  }
  return finish()
}

function suspension(axles, radius) {
  const { box, rod, finish } = metalwork(), span = axles.at(-1)
  box(0, .924, 0, 1.18, .243, 2.37, black)
  for (const s of sides) {
    const z = 1.07 * s
    box(0, .775, z, 2 * span + .74, .218, .216, steel)
    for (const x of axles) {
      box(x, radius, z, .453, .42, .36, iron)
      rod([x, radius, s * 1.24], [x, radius, s * 1.33], .148, steel, 10)
      rod([x, radius, s * 1.33], [x, radius, s * 1.354], .077, iron)
      box(x, .827, z, .51, .279, .317, steel)
    }
    for (let j = 1; j < axles.length; j++) {
      const x = (axles[j] + axles[j - 1]) * .5
      box(x, .317, z, .794, .145, .29, iron)
      for (const sign of sides) {
        rod([x + sign * .35, .313, z], [x + sign * .77, .713, z], .081, steel)
        box(x + sign * .162, .536, z, .189, .354, .203, black)
        for (let i = 0; i < 4; i++) box(x + sign * .162, .401 + i * .082, z, .22, .044, .234, iron)
      }
    }
  }
  return finish()
}

// Figures of a running number, punched through a metal stencil.
const digits = [0x7b6f, 0x2492, 0x73e7, 0x73cf, 0x5bc9, 0x79cf, 0x79ef, 0x7249, 0x7bef, 0x7bcf]
function number(face, text, x, y, z, h) {
  const unit = h / 5
  const point = (u, v) => [x + Math.sign(z) * unit * (u - text.length * 2), y + unit * v, z]
  for (let i = 0; i < text.length; i++) {
    const pattern = digits[text[i]]
    for (let j = 0; j < 15; j++) if (pattern & (1 << j)) {
      const u = i * 4 + 2 - j % 3, v = Math.floor(j / 3)
      face(cream, point(u, v), point(u + .94, v), point(u + .94, v + .94), point(u, v + .94))
    }
  }
}

function frame({ box, rod }, half) {
  box(0, 1.214, 0, 2 * half - .93, .285, 2.819, steel)
  box(0, .921, 0, 2 * half - .96, .432, .699, black)
  for (const s of sides) {
    const x = s * (half - .54)
    box(x, 1.03, 0, .16, .426, 2.88, iron)
    rod([x, .994, .349], [x + .21 * s, .62, .3], .041, black)
    rod([x + .21 * s, .62, .3], [x + .42 * s, .64, .224], .041, rust)
  }
}

// Twin cabs. The corners of the engine are cut back and the split
// windscreen leans toward a projecting visor under the central lamp.
function diesel(body, lamps, north) {
  const { box, face, rod } = body
  const [paint, trim, stripe, serial] = north
    ? [0x365b44, 0x203d35, 0xe6b359, '1268']
    : [0x38776c, 0x215653, cream, '1573']
  frame(body, 8.7)
  box(0, 2.567, 0, 15.75, 2.47, 2.98, paint)
  const roof = 0x73756d
  box(0, 4.012, 0, 15.82, .426, 2.12, roof)
  box(0, .723, 0, 4.85, .903, 2.34, steel)
  box(0, 4.212, 0, 10.34, .109, 2.069, iron)
  for (const x of [-2.71, -.24]) {
    rod([x, 4.174, 0], [x, 4.281, 0], .933, steel, 24)
    for (let j = -5; j <= 5; j++) {
      const width = 2 * Math.sqrt(.804 - (j * .153) ** 2)
      box(x + j * .153, 4.309, 0, .047, .056, width, iron)
    }
  }
  for (const x of [2.14, 2.82]) {
    rod([x, 4.1, 0], [x, 4.598, 0], .253, steel, 12)
    rod([x, 4.594, 0], [x, 4.615, 0], .206, black, 12)
  }
  for (const a of sides) {
    const end = 8.235 * a
    box(7.983 * a, 2.573, 0, .504, 2.475, 2.29, paint)
    box(7.97 * a, 4.012, 0, .49, .426, 2.12, roof)
    box(end, 1.461, 0, .15, .32, 2.342, red)
    box(end, 2.186, 0, .037, .228, 2.296, stripe)
    box(end, 2.417, 0, .039, .041, 2.296, stripe)
    box(end, 3.735, 0, .224, .075, 2.461, trim)
    box(end, 2.614, 0, .048, .079, 2.304, red)
    box(end, 1.844, 0, .068, .359, 1.231, trim)
    const label = (tint, ...points) => face(tint, ...points.map(([u, y]) => [8.28 * a, y, -a * u]))
    number(label, serial, 0, 1.714, 1, .239)
    box(end, .641, 0, .099, .239, 2.75, red)
    for (let i = -5; i <= 5; i++) box(end, .373, i * .229, .081, .344, .067, steel)
    box(7.972 * a, 4.036, 0, .742, .524, .657, trim)
    box(8.19 * a, 4.309, 0, .511, .059, .718, roof)
    rod([8.322 * a, 4.044, 0], [8.373 * a, 4.044, 0], .226, steel, 16)
    const light = a === 1 ? lamps : body
    light.rod([8.374 * a, 4.044, 0], [8.39 * a, 4.044, 0], .172, a === 1 ? cream : black, 16)
    for (const s of sides) {
      const corner = (lo, hi, color, offset = 0) => {
        const point = (t, y) => [(8.235 - .36 * t + offset) * a, y, (1.145 + .345 * t + offset) * s]
        face(color, point(0, lo), point(1, lo), point(1, hi), point(0, hi))
      }
      corner(1.34, 3.803, paint)
      corner(2.072, 2.3, stripe, .01)
      corner(2.397, 2.438, stripe, .01)
      corner(2.575, 2.654, red, .01)
      face(roof, [8.235 * a, 3.803, 1.145 * s], [7.875 * a, 3.803, 1.5 * s],
        [7.875 * a, 4.225, 1.06 * s], [8.215 * a, 4.225, 1.06 * s])
      const pane = (low, high, l, r, color, offset) => {
        const at = (y, z) => [a * (8.25 + .091 * (y - 2.72) + offset), y, z * s]
        face(color, at(low, l), at(low, r), at(high, r), at(high, l))
      }
      pane(2.689, 3.709, .046, 1.091, black, 0)
      pane(2.75, 3.652, .096, 1.041, glass, .006)
      pane(3.402, 3.651, .096, 1.041, 0x566d73, .012)
      rod([8.3 * a, 2.747, .221 * s], [8.372 * a, 3.34, .84 * s], .017, black)
      rod([8.32 * a, 1.84, s * .92], [8.199 * a, 1.84, s * .92], .172, steel, 12)
      light.rod([8.322 * a, 1.84, s * .92], [8.344 * a, 1.84, s * .92], .116, a === 1 ? cream : red, 12)
      rod([8.23 * a, 1.84, s * 1.174], [8.327 * a, 1.84, s * 1.174], .079, red, 10)
      rod([8.223 * a, 1.637, s * .591], [8.376 * a, 1.354, s * .54], .025, silver)
      // The small pair of horns and the handholds beside the cab steps.
      rod([s * 6.46, 4.216, a * .355], [s * 6.46, 4.373, a * .355], .031, steel)
      rod([s * 6.339, 4.397, a * .355], [s * 6.669, 4.397, a * .355], .054, iron)
      rod([s * 6.669, 4.397, a * .355], [s * 6.75, 4.397, a * .355], .079, black)
    }
    // Corrugated engine-room panels, radiator shutters and cab doors.
    const z = 1.5 * a
    box(0, 1.467, z, 15.79, .307, .098, trim)
    box(0, 2.186, z, 15.785, .228, .033, stripe)
    box(0, 2.417, z, 15.785, .041, .035, stripe)
    box(0, 3.81, z, 15.85, .074, .127, iron)
    face(roof, [-7.875, 3.803, z], [7.875, 3.803, z], [7.875, 4.225, 1.06 * a], [-7.875, 4.225, 1.06 * a])
    for (let j = -4; j <= 4; j++) {
      rod([j * 1.45, 3.833, 1.48 * a], [j * 1.45, 4.236, 1.063 * a], .019, iron)
    }
    for (let i = 0; i < 4; i++) box(0, 1.67 + i * .114, z, 10, .035, .045, trim)
    for (const s of sides) {
      const x = s * 6.304
      box(x, 2.626, z, 1.008, 2.287, .049, trim)
      for (const [pos, width] of [[x, .762], [s * 7.364, .923]]) {
        box(pos, 3.124, a * 1.529, width, .933, .056, black)
        box(pos, 3.124, a * 1.559, width - .096, .837, .014, glass)
        box(pos, 3.393, a * 1.571, width - .096, .277, .012, 0x516b6f)
      }
      box(x, 2.186, a * 1.533, .949, .226, .032, stripe)
      for (const b of sides) rod([x + b * .57, 1.285, z], [x + b * .57, 2.814, z], .024, silver)
      for (let j = 0; j < 4; j++) box(x, .393 + j * .287, 1.44 * a, .674, .061, .241, iron)
    }
    for (const x of [-3.93, -1.987, 2.32, 4.264]) {
      box(x, 3.124, z, 1.795, 1.141, .05, black)
      for (let i = 0; i < 9; i++) box(x, 2.634 + .121 * i, 1.535 * a, 1.674, .055, .085, trim)
    }
    for (const x of [-.67, .158, .986]) box(x, 3.135, z, .596, .71, .059, glass)
    box(.16, 2.826, 1.54 * a, 2.065, .458, .06, trim)
    number(face, serial, .164, 2.684, 1.578 * a, .29)
    rod([-2.56, 1.041, a * 1.21], [2.56, 1.041, a * 1.21], .171, iron, 10)
  }
}

// The steep ends, ribs and lettering are based on the wagons beyond the
// blue electric in public/textures/train.jpg. Heights of the loads vary.
const loads = [
  [0x3a6050, 0x314940, 3.37], [0x854935, 0x613a31, 3.19],
  [0x527363, 0x344b42, 0], [0x396364, 0x284946, 3.4],
  [0x6d4033, 0x52332b, 0], [0x315c43, 0x244632, 3.26],
]

export const freightLength = 17.4 + loads.length * 13.92

// Oxide trails run down from the top angle and the rivets.
function streaks(face, x, y, z, edge, noise) {
  for (const sign of sides) {
    const start = x + sign * (.07 + .034 * noise()), wide = .018 + .124 * noise()
    face(noise() < .45 ? rust : edge, [start, y, z], [start + sign * wide, y, z],
      [start + .018, y - .067 - noise() * 1.13, z])
  }
}

function lettering({ box, face }, serial, x, z, h, noise) {
  number(face, serial.slice(0, 4), x, 2.965, z, h)
  number(face, serial.slice(4), x, 2.623, z, h)
  const s = Math.sign(z)
  for (let i = 0; i < 3; i++) box(x - .044 * s, 2.421 - .101 * i, z - .004 * s, .27 + noise() * .437, .036, .013, 0xcac1a5)
}

function gravelWagon(body, index, noise) {
  const { box, face, rod } = body, [paint, edge, load] = loads[index]
  box(0, 1.412, 0, 13.008, .185, 2.805, iron)
  for (const x of [-4, 0, 4]) {
    box(x, 1.515, 0, .096, .07, 2.886, rust)
    box(x, .981, 0, .135, .137, 2.953, iron)
  }
  for (const s of sides) {
    // The end wall flares over a short access platform.
    const p = (y, w) => [s * (5.56 + .45 * (y - 1.5)), y, w]
    face(iron, p(1.5, -1.399), p(1.5, 1.399), p(3.84, 1.399), p(3.84, -1.399))
    for (const z of [-1.1, 0, 1.1]) rod(p(1.5, z), p(3.84, z), .067, edge, 5)
    box(6.616 * s, 3.846, 0, .126, .123, 2.985, edge)
    box(6.398 * s, 1.701, 0, .121, .603, .839, steel)
    for (const z of [-1.309, 1.309]) {
      rod([6.356 * s, 1.308, z], [6.356 * s, 2.481, z], .029, iron)
      rod([6.356 * s, 2.481, z], [5.868 * s, 2.481, z], .029, iron)
    }
    const panel = (w, color) => face(color, [-5.56, 1.49, s * w], [5.56, 1.49, s * w],
      [6.62, 3.85, s * w], [-6.62, 3.85, s * w])
    panel(1.395, iron)
    panel(1.456, paint)
    box(0, 1.427, s * 1.425, 12.971, .254, .177, edge)
    box(0, 3.864, s * 1.454, 13.338, .143, .173, edge)
    for (let i = -4; i <= 4; i++) {
      const x = i * 1.343
      box(x, 2.633, s * 1.49, .139, 2.245, .138, edge)
      box(x, 1.656, s * 1.512, .242, .25, .124, iron)
      streaks(face, x, 3.803, 1.46 * s, edge, noise)
    }
    for (const end of sides) {
      rod([end * 5.534, 1.51, s * 1.458], [end * 6.634, 3.818, s * 1.458], .093, edge)
      box(end * 5.909, 1.066, s * 1.388, .638, .061, .311, iron)
    }
    for (let i = 0; i < 6; i++) box(-4.726 * s, 1.678 + .378 * i, s * 1.527, .514, .041, .147, iron)
    lettering(body, String(53121804 + index * 73163), s * 3.365, s * 1.469, .266, noise)
  }
  if (!load) return
  // Broken granite in low overlapping heaps bleached on the high faces.
  const rock = [0x827c74, 0x6a6968, 0x817a74, 0x747170, 0x85827e]
  const shade = () => rock[Math.floor(noise() * rock.length)]
  let last
  for (let i = 0; i <= 40; i++) {
    const row = [], x = (i - 20) * .306
    for (let j = 0; j <= 9; j++) {
      const z = (j - 4.5) * .31
      const y = load + (.235 + .123 * sin(x * 1.7 + index)) * (1.45 - Math.abs(z)) + .203 * noise()
      // Close the load against the same inclined end as the steel.
      row.push([(i - 20) * (5.56 + .45 * (y - 1.5)) / 20, y, z])
      if (last && j) {
        face(shade(), last[j - 1], last[j], row[j])
        face(shade(), last[j - 1], row[j], row[j - 1])
      }
    }
    last = row
  }
}

// Universal four-axle gondolas, with drop-bottom hatches and end doors.
// Ladders at diagonally opposite corners as in ru.wikipedia.org/wiki/Полувагон.
const empties = [
  [0x914e39, 0x67392d, '62654124'], [0x587366, 0x3f5144, '64027519'],
  [0x6b4338, 0x53362c, '61108262'], [0x486256, 0x303e36, '63574107'],
  [0x416267, 0x2e4246, '66105479'], [0x835344, 0x5e3d34, '65094179'],
]

function emptyGondola(body, index, noise) {
  const { box, face } = body, [paint, edge, serial] = empties[index]
  const worn = [0x716258, 0x60554b, 0x68594e, 0x76675b]
  box(0, 1.367, 0, 12.74, .042, 2.88, steel)
  box(0, 1.411, 0, 12.74, .079, .16, iron)
  for (const s of sides) {
    // Seven hinged lids on each side of the spine. Abrasion across each
    // lid and the last little wedges of stone trapped against the wall.
    for (let j = -3; j <= 3; j++) {
      const x = 1.8 * j
      box(x, 1.399, s * .752, 1.751, .062, 1.293, worn[Math.floor(noise() * worn.length)])
      for (const sign of sides) {
        box(x + sign * .57, 1.446, s * .114, .215, .065, .123, iron)
        box(x + sign * .57, 1.233, s * 1.518, .135, .253, .075, iron)
      }
      for (let i = 0; i < 4; i++) {
        const a = x - .76 + .83 * noise(), z = s * (.23 + i * .24 + .11 * noise())
        face(i % 2 ? 0x968677 : iron, [a, 1.435, z], [a + .139, 1.435, z + .052],
          [a + .31 + .43 * noise(), 1.435, z + .088])
      }
      if (noise() < .27) continue
      const span = .2 + .61 * noise(), centre = x + (.85 - span) * (noise() * 2 - 1)
      const a = [centre - span, 1.419, s * 1.42], b = [centre + span, 1.419, s * 1.42]
      const toe = [centre + .18 * noise(), 1.422, s * (1.22 - span * .43)]
      const ridge = [centre - .14 * noise(), 1.45 + .22 * span, s * 1.42]
      face(0x726e68, a, toe, ridge)
      face(0x89827a, toe, b, ridge)
    }

    // End doors meet over a vertical lock. Stiffeners, hinges and latch
    // bars sit proud of the plates, clear of the next car on a bend.
    box(s * 6.37, 3.786, 0, .13, .144, 2.975, edge)
    box(s * 6.399, 2.563, 0, .128, 2.323, .104, steel)
    for (const side of sides) {
      box(s * 6.351, 2.565, side * .733, .078, 2.337, 1.404, paint)
      for (const y of [1.63, 2.564, 3.523]) {
        box(s * 6.41, y, side * .728, .078, .116, 1.34, edge)
        box(s * 6.446, y, side * 1.308, .091, .165, .233, iron)
      }
      box(s * 6.471, 2.57, side * .177, .062, .071, .335, silver)
    }
    box(0, 2.59, s * 1.44, 12.74, 2.4, .04, paint)
    box(0, 1.355, s * 1.437, 12.864, .23, .175, edge)
    box(0, 3.785, s * 1.464, 12.864, .146, .176, edge)
    const inside = s * 1.415
    face(iron, [-6.316, 1.38, inside], [6.316, 1.38, inside], [6.316, 3.734, inside], [-6.316, 3.734, inside])
    for (let i = -7; i <= 7; i++) {
      const x = i * .91
      box(x, 2.585, s * 1.489, .117, 2.301, .165, edge)
      if (Math.abs(i) < 7) {
        streaks(face, x, 3.717, s * 1.466, edge, noise)
        box(x, 2.567, s * 1.403, .07, 2.309, .061, 0x5c5046)
      }
    }
    box(s * 5.914, 1.067, s * 1.447, .595, .061, .263, steel)
    for (let i = 0; i < 6; i++) box(s * 5.914, 1.462 + i * .398, s * 1.522, .511, .047, .155, iron)
    lettering(body, serial, -s * 3.185, s * 1.475, .236, noise)
  }
}

// Russian goods trains carry a single red reflective disc on the right
// of the rear buffer beam, seen from behind (+Z in vehicle space).
function tailDisc({ box, rod }) {
  box(-6.539, 1.267, 1.107, .097, .402, .082, steel)
  rod([-6.554, 1.41, 1.107], [-6.603, 1.41, 1.107], .186, silver, 16)
  rod([-6.604, 1.41, 1.107], [-6.617, 1.41, 1.107], .17, red, 16)
  rod([-6.618, 1.41, 1.107], [-6.626, 1.41, 1.107], .118, 0xef4231, 16)
}

export function trainPaint() {
  const enamel = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const light = new T.MeshLambertMaterial({ color: 0xffe8b6, emissive: 0xffcf83, emissiveIntensity: 1.26 })
  light.userData.cabin = true
  return { enamel, light }
}

// Distances measured from the rail crowns. The M62 with jaw-type trucks
// has 8.60 m between pivots and a 4.20 m wheelbase on each truck.
// See the technical table at ru.wikipedia.org/wiki/М62_(тепловоз).
export function throughTrainModel(direction = 1, { enamel, light } = trainPaint()) {
  const north = direction < 0, wagon = north ? emptyGondola : gravelWagon
  const matrix = new T.Matrix4()
  function gear(axles, radius) {
    const frame = suspension(axles, radius), wheels = wheelset(radius)
    return x => {
      const truck = new T.Group(), sets = new T.InstancedMesh(wheels, enamel, axles.length)
      truck.position.x = x
      truck.add(new T.Mesh(frame, enamel), sets)
      sets.instanceMatrix.setUsage(T.DynamicDrawUsage)
      truck.userData.roll = distance => {
        matrix.makeRotationZ(-distance / radius)
        for (let i = 0; i < axles.length; i++) sets.setMatrixAt(i, matrix.setPosition(axles[i], radius, 0))
        sets.instanceMatrix.needsUpdate = true
      }
      truck.userData.roll(0)
      return truck
    }
  }
  const dieselTruck = gear([-2.1, 0, 2.1], .525), freightTruck = gear([-.925, .925], .475)
  const joint = metalwork()
  joint.box(.23, 0, 0, .46, .149, .29, black)
  joint.box(.436, 0, .047, .208, .268, .402, iron)
  const coupler = joint.finish()
  return Array.from({ length: loads.length + 1 }, (_, i) => {
    const root = new T.Group(), body = metalwork(), pivot = i ? 4.37 : 4.3
    const truck = i ? freightTruck : dieselTruck
    const bogies = sides.map(s => truck(pivot * s))
    root.name = i ? (north ? 'Empty gondola ' : 'Gravel wagon ') + i : 'M62 diesel'
    if (i) {
      let seed = 5188 + i
      frame(body, 6.96)
      wagon(body, i - 1, () => (seed = seed * 16807 % 2147483647) / 2147483647)
      if (i === loads.length) tailDisc(body)
    } else {
      const lamps = metalwork()
      diesel(body, lamps, north)
      root.add(new T.Mesh(lamps.finish(), light))
    }
    const hull = body.finish()
    if (!i) {
      // Envelope across the mirrors and grab irons, clear of the bogies.
      const scale = 1.475 / 1.578
      hull.scale(1, 1, scale)
      root.children[0].geometry.scale(1, 1, scale)
    }
    const length = i ? 13.92 : 17.4
    const couplers = sides.map(side => {
      const arm = new T.Mesh(coupler, enamel)
      arm.position.set(side * (length / 2 - .54), 1.014, 0)
      if (side < 0) arm.rotation.y = PI
      return arm
    })
    root.add(new T.Mesh(hull, enamel), ...bogies, ...couplers)
    root.traverse(object => { if (object.isMesh) object.receiveShadow = true })
    root.userData = {
      length, bogies, couplers,
      roll(distance) {
        for (const bogie of bogies) bogie.userData.roll(distance)
      },
    }
    return root
  })
}
