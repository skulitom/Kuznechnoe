import * as T from 'three'
import { merge, part, plain, solid, speckle } from './foodParts.js'

// Parts of old radios and televisions, in metres. Each is built the way the hand holds it, round
// the origin. `rest` lays it down, and `hold` says how the hand takes it.
const { cos, sin, PI } = Math
const tin = 0xb7babb, silver = 0xcdd0d0, dark = 0x2b2c2d, copper = 0xc06a35, board = 0xb0803f, lead = 0xa8aaa6
const box = (x, y, z, w, h, d, color, turn = 0) => part(new T.BoxGeometry(w, h, d).rotateZ(turn).translate(x, y, z), color)
// A cylinder from one point to another.
function rod(from, to, r, color, sides = 7, wide = r) {
  const a = new T.Vector3(...from), way = new T.Vector3(...to).sub(a), long = way.length()
  return part(new T.CylinderGeometry(wide, r, long, sides).translate(0, long / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize())).translate(...from), color)
}
const bent = (points, r, color, n = 10) => part(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), n, r, 5), color)
// Lay out the miniature components in millimetres. Everything on the bench
// still becomes one vertex-coloured mesh in metres, including the markings.
const build = pieces => merge(pieces).scale(.001, .001, .001)
const disc = (x, y, z, r, color, sides = 10) =>
  part(new T.CircleGeometry(r, sides).rotateY(z < 0 ? PI : 0).translate(x, y, z), color)
const strip = (x, y, z, w, h, color, a = 0) =>
  part(new T.PlaneGeometry(w, h).rotateY(z < 0 ? PI : 0).rotateZ(a).translate(x, y, z), color)
const twice = fn => [-1, 1].flatMap(fn)
const copies = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).flat()
// Each station of the profile gives the height, radius, and finish of the
// band leading to it. Keep the curved normals but give the paint sharp edges.
function turned(profile, sides) {
  const g = solid(profile, 0xffffff, sides)
  const colors = g.attributes.color, tint = new T.Color()
  for (let i = 0; i < colors.count; i += 6) {
    tint.set(profile[1 + (i / 6) % (profile.length - 1)][2])
    for (let j = i; j < i + 6; j++) colors.setXYZ(j, tint.r, tint.g, tint.b)
  }
  return g
}

const varnish = 0x9a4328, cream = 0xe2d4ae, brass = 0xb5894f
// A phenolic board with clipped corners and real mounting holes. Etched
// tracks run on the solder side, directly under the through-hole leads.
function circuitBoard() {
  const outline = new T.Shape()
  outline.moveTo(-75, -46).lineTo(-71, -50).lineTo(71, -50).lineTo(75, -46)
    .lineTo(75, 46).lineTo(71, 50).lineTo(-71, 50).lineTo(-75, 46).closePath()
  const pieces = []
  for (const x of [-67, 67]) for (const y of [-43, 43]) {
    const hole = new T.Path()
    hole.absarc(x, y, 2.4, 0, 2 * PI)
    outline.holes.push(hole)
    for (const s of [-1, 1])
      pieces.push(part(new T.RingGeometry(2.4, 4.3, 8).translate(x, y, s * 1.16), brass))
  }
  const base = new T.ExtrudeGeometry(outline, { depth: 2.2, bevelEnabled: false, curveSegments: 4 })
  pieces.push(part(base.translate(0, 0, -1.1), (x, y, z) => z < 0 ? 0x724c2b : x + y < -30 ? 0x97622d : board))
  function trace(...path) {
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i - 1], [u, v] = path[i]
      pieces.push(strip((x + u) / 2, (y + v) / 2, -1.25, Math.hypot(u - x, v - y) + 1.6, 1.8, copper, Math.atan2(v - y, u - x)))
    }
  }
  function solder(x, y) {
    pieces.push(disc(x, y, -1.4, 2.45, copper, 6), disc(x, y, -1.8, 1.6, lead, 5))
  }
  trace([-64, 32], [-64, 22], [-64, 12], [-60, 8], [-60, -8])
  trace([-40, 32], [-40, 42], [-31, 42], [0, 42], [0, 34])
  trace([-40, 22], [-35, 22], [-31, 18], [-21, 18], [-21, 13])
  trace([34, 34], [41, 34], [49, 26], [49, 6], [38, -5], [28, -5], [28, -17], [22, -23], [22, -34])
  trace([-60, -32], [-56, -36], [-42, -36], [-34, -28], [-15, -28])
  trace([-40, -12], [-40, -22], [-32, -30], [-32, -42], [-2, -42], [-2, -34])
  trace([-32, -12], [-25, -12], [-17, -4], [-6, -4], [-6, 8], [-1, 13], [14, 13], [14, 2], [9, -3], [9, -16])
  trace([-9, -28], [4, -28], [9, -23], [9, -16])
  trace([46, -34], [51, -34], [57, -28], [57, -13], [64, -6], [64, 6], [55, 6])
  trace([55, 26], [64, 26], [69, 21], [69, -28], [55, -42], [22, -42], [22, -34])

  // Enamel resistor bodies on folded tinned leads, with painted end bands.
  for (const [x, y, a, body, band] of [
    [-52, 32, 0, 0x406749, cream], [-52, 22, 0, 0x83342b, cream],
    [-31, 30, PI / 2, 0x477150, 0xdb683f], [10, -34, 0, 0x8c3a28, cream],
    [34, -34, 0, 0x406749, brass], [-60, -20, PI / 2, 0x83342b, cream],
  ]) {
    const place = g => g.rotateZ(a).translate(x, y, 3.9)
    pieces.push(strip(x, y - .7, 1.21, 15, 5.1, 0x825122, a))
    pieces.push(place(turned([[-6.5, .5], [-6.5, 2.2, body], [-4.8, 2.3, body], [-3.3, 2.3, band],
      [3.2, 2.3, body], [4.7, 2.3, band], [6.5, 2.2, body], [6.5, .5, body]], 6).rotateZ(PI / 2)))
    for (const s of [-1, 1]) {
      pieces.push(place(rod([s * 6.5, 0, 0], [s * 12, 0, -3], .52, lead, 3)))
      solder(x + 12 * s * cos(a), y + 12 * s * sin(a))
    }
  }
  // Blue electrolytics with rolled tops, cathode stripe and scored vent.
  for (const [x, y, r, h] of [[-36, -12, 8.5, 26.8], [-12, -28, 6, 18]]) {
    pieces.push(disc(x + 1, y - 1, 1.21, r + 1.2, 0x754b26),
      strip(x - r - 4, y, 1.3, 5, .9, cream), strip(x - r - 4, y, 1.3, .9, 5, cream))
    pieces.push(rod([x, y, 1], [x, y, h - .6], r, (u, v) => u - x > .8 * r ? 0xb2c7cb : 0x315984, 12),
      rod([x, y, h - .6], [x, y, h], .86 * r, silver, 10))
    for (const s of [-1, 1]) {
      pieces.push(strip(x, y, h + .07, r * 1.35, .46, 0x797b79, s * .77))
      solder(x + s * Math.round(r / 2), y)
    }
  }
  // Screening cans, slotted ferrite cores, transistor cans and a foil capacitor.
  for (const y of [26, 6]) {
    pieces.push(strip(53, y - .8, 1.21, 16, 16, 0x754b26))
    pieces.push(box(52, y, 9, 14, 14, 17, tin), disc(52, y, 17.6, 5.1, dark),
      disc(52, y, 17.8, 3.9, y === 26 ? 0x84634d : varnish), strip(52, y, 18, 7.5, 1, dark, y * .19))
    solder(49, y)
    solder(55, y)
  }
  for (const [x, y] of [[-21, 13], [-6, 8], [14, 13]]) {
    pieces.push(rod([x, y, 1], [x, y, 2.3], 5, dark, 8),
      rod([x, y, 2.3], [x, y, 11], 4.1, x > 0 ? 0x525958 : tin, 9),
      disc(x + 1, y, 11.1, .9, varnish, 6))
    solder(x, y)
  }
  pieces.push(strip(17, 33, 1.21, 28, 11, 0x825122), strip(20, -11, 1.23, 24, 13.4, 0x714522),
    rod([4, 34, 6.3], [30, 34, 6.3], 5.4, 0xc5af84, 10),
    rod([6, 34, 6.3], [8, 34, 6.3], 5.65, varnish, 8),
    box(57, -21, 6, 10, 21, 9.8, varnish), box(20, -11, 4.4, 21, 7.4, 4.7, dark),
    disc(12, -11, 6.8, 1, 0x858783, 6))
  for (const s of [-1, 1]) {
    const x = 17 + s * 17
    pieces.push(rod([x, 34, 1], [17 + s * 13, 34, 6.3], .6, lead, 4))
    solder(x, 34)
    for (let i = 0; i < 7; i++)
      pieces.push(strip(12.2 + i * 2.6, -11 + s * 4.9, 2.6, 1.1, 2.7, silver))
  }
  // A broken pair at the corner, still attached to the pads.
  for (const x of [-56, -50]) {
    pieces.push(disc(x, -44, 1.3, 2.8, lead, 8))
    solder(x, -44)
    trace([x, -44], [x, -36])
  }
  pieces.push(bent([[-56, -44, 2], [-78, -56, 10], [-70, -74, 4], [-82, -90, 8]], 1.1, 0xaf3227),
    bent([[-50, -44, 2], [-60, -62, 12], [-66, -82, 2]], 1.1, 0x324774))
  return build(pieces)
}

// A nine-pin miniature valve. The anode shows through the clear area of the
// envelope, with narrow reflections along the glass and a silvery getter flash.
function valve() {
  const glass = 0x98b2af, mica = 0xd8cba9, nickel = 0x838984
  const pieces = [
    turned([[-30, 0], [-30, 10.8, glass], [-29, 12, 0xa2b6b9], [-27, 12.5, 0xd3e0da],
      [-25.5, 11.8, glass], [-25.5, 0, 0x7f9491]], 20),
    solid([[25, 12.6], [29, 12.5], [33, 11.6], [37, 9.5], [40, 5.5], [41, 3.1],
      [44, 1.8], [46, 1.2], [47, 0]], (x, y, z) => {
      if (y > 41) return glass
      if (y < 28) return 0x606f70
      if (x > 5 && z > 2 || x < -9) return 0xe7ebe5
      return z < -2 ? 0x829394 : 0xb4bdbc
    }, 24),
    rod([0, -21, 0], [0, 22, 0], 8.7, (x, y, z) => Math.abs(x) < 5 ? 0x414848 : 0x606564, 14),
    rod([0, 20, 0], [0, 28, 0], 1.8, nickel),
    rod([0, -27, 0], [0, -19, 0], 3.8, glass),
  ]
  for (const s of [-1, 1]) {
    pieces.push(rod([0, 20 * s, 0], [0, 21.3 * s, 0], 11.7, mica, 16),
      box(s * 12, s * 20.7, 0, 2.6, 1.2, 3, mica),
      box(9.3 * s, 0, 0, 2.7, 37, 1.8, nickel),
      box(4.8 * s, 0, 7.5, 1.3, 36, 1.6, nickel),
      rod([s * 7, -26, -7], [s * 7, 27, -7], .48, tin, 5),
      rod([s * 7, -26, 7], [s * 7, 27, 7], .48, tin, 5))
    for (let i = -2; i <= 2; i++)
      pieces.push(strip(0, 5 * i, s * 8.76, 5.2, 1.2, 0x191b1c))
    // Catch lights at opposite edges, tapered before the shoulder.
    const a = s > 0 ? 1.17 : -1.42
    pieces.push(part(new T.CylinderGeometry(12.6, 12.6, 51, 3, 1, true, a, .16), 0xb9cfcd),
      part(new T.CylinderGeometry(12.6, 12.6, 48, 3, 1, true, a + .18, .04), 0xf4fffa),
      part(new T.CylinderGeometry(12.6, 12.6, 20, 3, 1, true, s * .64, .055).translate(0, 14, 0), 0xe1e9e8))
  }
  for (let i = 0; i < 9; i++) {
    const a = (i + .5) * PI / 5, x = 7.5 * cos(a), z = 7.5 * sin(a)
    pieces.push(rod([x, -30, z], [x, -38, z], .68, lead, 6),
      rod([x, -30.6, z], [x, -29.9, z], 1.42, 0x576460, 7),
      rod([x, -25.5, z], [x * .8, -21, z * .8], .4, nickel, 4))
  }
  return build(pieces)
}

// The shrink sleeve folds over the crimped aluminium end of the can.
function capacitor() {
  const blue = 0x365c85, rubber = 0x29292a
  const pieces = [turned([[-36, 0], [-36, 14.7, tin], [-36, 16, silver], [-34, 17.2, blue],
    [-29, 17.2, blue], [-27.5, 15.8, 0x25415e], [-26, 17.2, blue], [32, 17.2, blue],
    [33, 16.7, blue], [34, 17.2, 0x233b55], [36, 16, tin], [36, 14.5, silver],
    [34.5, 13.8, dark], [34.5, 0, rubber]], 20)]
  for (const s of [-1, 1]) {
    pieces.push(rod([6 * s, 34.5, 0], [6 * s, 36, 0], 3.3, brass, 10),
      box(6 * s, 40, 0, 1.2, 11, 4, silver), box(6 * s, 43, 0, 1.3, 2.3, 1.8, dark))
  }
  // Conform the polarity stripe and rating to the cylindrical sleeve.
  const ink = (x, y, w, h, color, r) => part(new T.CylinderGeometry(r, r, h, Math.ceil(w / 3), 1, true,
    (x - w / 2) / r, w / r).translate(0, y, 0), color)
  pieces.push(ink(27, 3, 12, 58, 0xd9dfd9, 17.28))
  for (let y = -18; y < 30; y += 10) pieces.push(ink(27, y, 7, 1.8, rubber, 17.43))
  // Stencilled 470 above the voltage marking.
  for (const [x, y, code] of [[-8, 9, 'bcfg'], [0, 9, 'abc'], [8, 9, 'abcdef'],
    [-8, -6, 'abdeg'], [0, -6, 'acdfg']]) {
    const strokes = [[0, 5, 6, 1], [2.5, 2.5, 1, 5], [2.5, -2.5, 1, 5], [0, -5, 6, 1],
      [-2.5, -2.5, 1, 5], [-2.5, 2.5, 1, 5], [0, 0, 6, 1]]
    for (const letter of code) {
      const [u, v, w, h] = strokes[letter.charCodeAt(0) - 97]
      pieces.push(ink(x + u, y + v, w, h, 0xd2ddd4, 17.3))
    }
  }
  // Cyrillic В for volts, set smaller than the numerals.
  for (const [x, y, w, h] of [[6, -7.5, 1, 7], [10, -6, 1, 2.8], [10.5, -9, 1, 2.8],
    [8, -4.5, 4, 1], [8, -7.5, 4, 1], [8, -10.5, 4, 1]])
    pieces.push(ink(x, y, w, h, 0xd2ddd4, 17.3))
  return build(pieces)
}

function resistors() {
  const bands = [[0xc69e66, 0x734027, dark, 0xa63725], [0x64785c, 0xc7b348, 0x734579, 0xc5582c],
    [0x914730, cream, dark, 0xc69147]]
  const pieces = copies(9, i => {
    const a = i * 2.4, out = 18 * Math.sqrt(i / 9)
    const at = t => [out * t * cos(a) * 1.5, 55 * t - 30, out * t * sin(a) * 1.5]
    const [body, first, second, third] = bands[i % 3]
    const axis = new T.Vector3(...at(1)).sub(new T.Vector3(...at(0))).normalize()
    const bead = turned([[-10, .6], [-9, 3.1, body], [-8, 3.6, body], [-6, 3.6, body],
      [-4.7, 3.6, first], [-3, 3.2, body], [-1.5, 3.2, second], [.4, 3.2, body],
      [2, 3.2, third], [5.3, 3.6, body], [6.9, 3.6, brass], [8.6, 3.6, body], [10, .6, body]], 7)
    return [rod(at(-.25), at(1.5), .6, lead, 4),
      bead.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis)).translate(...at(.98 + .03 * (i % 2)))]
  })
  pieces.push(rod([0, -34, 0], [0, -25, 0], 3, 0x867355, 9),
    rod([0, -32, 0], [0, -27, 0], 3.2, cream, 9))
  return build(pieces)
}

// A stamped power transistor case. The flange carries the collector.
function transistor() {
  const flange = new T.Shape()
  flange.moveTo(-16.4, 0).quadraticCurveTo(-16.4, 6, -5.5, 19)
    .quadraticCurveTo(0, 23, 5.5, 19).quadraticCurveTo(16.4, 6, 16.4, 0)
    .quadraticCurveTo(16.4, -6, 5.5, -19).quadraticCurveTo(0, -23, -5.5, -19)
    .quadraticCurveTo(-16.4, -6, -16.4, 0)
  for (const s of [-1, 1]) {
    const hole = new T.Path()
    hole.absarc(0, s * 16.4, 2.6, 0, 2 * PI)
    flange.holes.push(hole)
  }
  const pieces = [
    part(new T.ExtrudeGeometry(flange, { depth: 2.2, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -1.1), tin),
    turned([[1, 13.1], [1.9, 13, 0x797b78], [2.1, 11.9, silver], [8, 11.4, 0x898e8b],
      [9, 10.6, silver], [9.3, 9.6, tin], [9.3, 0, 0xc5c9c3]], 24).rotateX(PI / 2),
    disc(-7.8, 0, 9.4, 1.1, varnish),
  ]
  // The factory stamp on the lid.
  const ink = 0x494e48
  for (const [x, y, w, h, angle] of [[-3.2, 2, .52, 4], [-2.2, 3, 2.9, .55, .8], [-2.2, 1, 2.9, .55, -.8],
    [2.3, 2, .52, 4], [2.3, 3.8, 3.5, .52]])
    pieces.push(strip(x, y, 9.45, w, h, ink, angle))
  for (const x of [-3.8, 0, 3.8]) {
    for (const y of [-1.3, -5.1]) pieces.push(strip(x, y, 9.45, 2.9, .54, ink))
    for (const s of [-1, 1]) pieces.push(strip(x + s * 1.2, -3.2, 9.45, .5, 4, ink))
    if (x) pieces.push(strip(x, -3.2, 9.45, 2.9, .5, ink))
  }
  for (const [i, [x, y]] of [[-4, 0], [4, 3], [4, -4]].entries()) {
    pieces.push(rod([x, y, -1], [x, y, -2.6], 2.2, i ? 0x724b36 : dark, 9),
      rod([x, y, -2.4], [x, y, -5.6], 1, silver),
      bent([[x, y, -5.5], [x * 1.2, y, -12], [x * 1.9, y - 4 * i, -22]], .9,
        (u, v, z) => z < -19 ? copper : [silver, 0xac3326, 0x403b37][i], 6))
  }
  return build(pieces)
}

function transformer() {
  const pieces = [
    // A stack of electrical steel clamped through the four corners.
    ...copies(13, i => box(0, 0, -14.1 + 2.35 * i, 56, 47, 2.35, [0x504c48, 0x67605a, 0x5f5a55][i % 3])),
    box(0, 0, 0, 30, 31, 46, 0xbf9152),
    ...twice(s => [
      box(22.5 * s, -25.2, 0, 15, 2.5, 40, tin),
      box(0, 15 * s, 0, 33, 2, 46.4, 0x6b4029),
      box(0, 11.3 * s, 0, 30.8, 4.5, 46.3, varnish),
    ]),
  ]
  for (const s of [-1, 1]) {
    for (const j of [-1, 1]) {
      const x = s * 22, y = j * 17
      pieces.push(rod([x, y, 15], [x, y, 17], 3.2, tin, 8),
        strip(x, y, 17.1, 5, .72, dark, x * .053 + y * .087), rod([x, y, -15], [x, y, -17], 3.4, brass, 6))
    }
    // Waxed paper wrapper over the windings with a folded-over seam.
    for (let j = -1; j <= 1; j += 2) {
      for (let i = 0; i < 3; i++)
        pieces.push(strip(0, j * (10 + i * 1.5), s * 23.23, 30.8, .7, 0xd8823d))
    }
    pieces.push(strip(-5, 0, s * 23.1, 1.4, 17, 0x986637),
      strip(.3, 0, s * 23.07, 27, 5.5, 0x922f22, -.03))
  }
  for (const [i, x] of [-10, -3, 4, 11].entries()) {
    const y = 30 + 4 * i, color = [0xb13522, 0xd0af57, 0x365780, 0x415d43][i]
    pieces.push(disc(x, 12, 23.3, 2.3, 0x60442a, 8),
      bent([[x, 12, 23], [x * 1.4, 22, 32], [x * 2, y, 26]], 1,
        (u, v) => v > y - 3 ? copper : color, 7))
  }
  return build(pieces)
}

// The surround rolls into a pressed paper cone. The basket behind it has
// four open windows and folded lips along the sides of each strut.
function speaker() {
  const paper = 0x504b43, gasket = 0x33302b, zinc = 0x93938a
  const pieces = [
    turned([[-1.4, 45], [-1.4, 49.5, zinc], [2.6, 49.5, zinc], [3, 48.7, silver],
      [3, 44, zinc], [2.3, 43.4, gasket], [.1, 42.2, gasket], [1.6, 40.8, 0x574e43],
      [-1, 39.6, gasket], [-.2, 38.2, 0x696055], [-1.8, 37, gasket],
      [-11.6, 17, paper], [-14.7, 13, 0x45413c], [-14, 11.7, dark],
      [-11.6, 10.6, 0x302e2d], [-8.5, 6.3, 0x393736], [-7.5, 0, 0x44413d]], 24).rotateX(PI / 2),
    turned([[-38, 0], [-38, 19, tin], [-36, 19, zinc], [-36, 21.5, dark], [-22, 21.5, 0x413f3c],
      [-22, 22, dark], [-19, 22, zinc], [-19, 13, tin], [-15, 13, 0x825835]], 16).rotateX(PI / 2),
  ]
  for (let i = 0; i < 4; i++) {
    const a = PI * (.25 + i / 2)
    const spoke = (y, z, w, h, color) => box(0, y, z, 34, w, h, color).rotateY(-.63).translate(32, 0, -10.9).rotateZ(a)
    pieces.push(spoke(0, 0, 10.5, 1.3, zinc), spoke(-5, -1, 1, 3, tin), spoke(5, -1, 1, 3, tin))
    const x = 46.3 * cos(a), y = 46.3 * sin(a)
    pieces.push(disc(x, y, 3.07, 2.3, silver, 8), disc(x, y, 3.16, 1.61, dark, 8))
  }
  pieces.push(box(29.7, -23.5, -13, 14, 8, 2, 0x936635, .6),
    bent([[31, -22, -13], [50, -40, -12], [46, -66, -4], [56, -80, -10]], 1.1, 0xb03626),
    bent([[28, -25, -13], [40, -50, -20], [34, -74, -12]], 1.1, 0x3a3b3c))
  for (const s of [-1, 1]) {
    const x = 29.5 + s * 2, y = -23.5 + s * 1.6
    pieces.push(rod([x, y, -14.7], [x, y, -11], 1.4, brass, 6),
      bent([[x, y, -12], [21, -17 + s * 5, -18], [12, -9 + s * 6, -16]], .5, brass, 4))
  }
  return build(pieces)
}

// One corrugated bundle in place of dozens of overlapping toruses. Each
// bright enamel crest falls into the shadow between two turns of wire.
function coil() {
  const radius = 40.45
  const wire = Array.from({ length: 25 }, (_, i) => {
    const a = PI * i / 12, ridge = i % 2
    return [(8.5 + 1.4 * ridge) * sin(a), radius + (5.5 + 1.1 * ridge) * cos(a)]
  })
  const bundle = solid(wire, (x, y, z) => {
    const ridge = Math.hypot((Math.hypot(x, z) - radius) / 6.6, y / 9.9) > .91
    if (!ridge) return 0x6d3017
    return sin(5 * Math.atan2(x, z) + y * .11) > .67 ? 0xf5b16b : 0xc06a35
  }, 26).rotateX(PI / 2)
  const pieces = [bundle, bent([[36, 20, 6], [55, 38, 12], [66, 34, 4], [74, 47, 8]], 1.1, copper)]
  for (const a of [.5, 3.4]) {
    pieces.push(part(new T.TorusGeometry(9.8, 1.6, 5, 12).rotateX(PI / 2).rotateZ(a)
      .translate(40.8 * cos(a), 40.8 * sin(a), -.5), 0xdd8645))
  }
  return build(pieces)
}

function aerial() {
  const pieces = [part(new T.CylinderGeometry(4.5, 4.5, 140, 12, 8),
    (x, y, z) => sin(y * 1.35 + x + z * .25) > .7 ? 0x535454 : 0x37383b)]
  for (const [base, top, start, end, turns] of [[18, 52, 21, 47, 13], [-50, -30, -47, -34, 7]]) {
    pieces.push(rod([0, base, 0], [0, top, 0], 6.2, cream, 12))
    const winding = Array.from({ length: 2 * turns + 1 }, (_, i) =>
      [start + (end - start) * i / (turns * 2), i % 2 ? 6.8 : 6.22])
    pieces.push(solid(winding, (x, y, z) => Math.hypot(x, z) < 6.4 ? 0x64301e : x > 2 ? 0xe7914c : copper, 12))
  }
  pieces.push(bent([[6, 22, 0], [18, 12, 6], [22, -6, 0]], .8, 0xb6ac60),
    bent([[6, -34, 0], [20, -30, 4], [26, -44, 0]], .8, copper))
  return build(pieces)
}

const shapes = {
  plata: circuitBoard, lampa: valve, kondensator: capacitor, rezistory: resistors,
  tranzistor: transistor, transformator: transformer, dinamik: speaker, katushka: coil, ferrit: aerial,
}
// How far it is tipped to lie down.
const rest = {
  plata: .1 - PI / 2, lampa: PI / 2, kondensator: PI / 2, rezistory: PI / 2, tranzistor: .35 - PI / 2, transformator: 0, dinamik: -PI / 2, katushka: -PI / 2, ferrit: PI / 2,
}
// How the hand takes it: by its edge, so far to the left, or in the fist or between two fingers, so far up.
const hold = {
  plata: ['edge', -.043], lampa: ['wrap', .031], kondensator: ['wrap', .027], rezistory: ['stem', .012], tranzistor: ['edge', -.004],
  transformator: ['edge', -.002], dinamik: ['edge', -.016], katushka: ['edge', -.013], ferrit: ['wrap', .034],
}

const made = new Map()
const shape = id => {
  if (!made.has(id)) made.set(id, shapes[id]())
  return made.get(id)
}
export function partGeometry(id) {
  if (!made.has(id + ' lying')) {
    const g = shape(id).clone().rotateX(rest[id])
    g.computeBoundingBox()
    g.translate(0, -g.boundingBox.min.y, 0)
    made.set(id + ' lying', g)
  }
  return made.get(id + ' lying')
}
export const partShape = shape
export function partModel(id) {
  const group = new T.Group(), mesh = new T.Mesh(shape(id), plain()), [kind, at] = hold[id]
  mesh.position[kind === 'edge' ? 'x' : 'y'] = at
  group.add(mesh)
  return { group, hold: kind === 'stem' ? [kind, 'wrap'] : [kind], lips: new T.Vector3(0, .05, 0), show() {} }
}

// A wooden television from the seventies. The back is gone, and so are most of its valves.
export const redLeadEnd = [-.18, .006, .3]
export function oldSetParts() {
  const w = .64, h = .47, d = .36, foot = .03, wood = speckle(0x7a4a26, 0x5c351a, .45), pale = 0x9a7a52, mid = foot + h / 2
  const valve = (x, z, r, tall) => [rod([x, foot + .075, z], [x, foot + .075 + tall, z], r, 0x7f8f8d, 9), rod([x, foot + .075 + tall, z], [x, foot + .08 + tall, z], r * .6, 0xc8cfd2, 7), rod([x, foot + .07, z], [x, foot + .077, z], r * 1.15, dark, 9)]
  return merge([
    box(0, foot + .008, 0, w, .016, d, wood), box(0, foot + h - .008, 0, w, .016, d, wood), ...[-1, 1].map(s => box(s * (w / 2 - .008), mid, 0, .016, h - .03, d, wood)),
    ...[-1, 1].flatMap(s => [-1, 1].map(t => rod([s * .26, 0, t * .13], [s * .26, foot, t * .13], .014, dark, 8))),
    // The front, seen from behind as bare plywood. The tube is still in it.
    box(0, mid, -d / 2 + .012, w - .03, h - .03, .012, (x, y, z) => z < -d / 2 + .01 ? 0x3a2413 : pale), box(-.075, mid + .01, -d / 2 + .003, .43, .35, .012, 0xb59a5e), box(.232, mid + .02, -d / 2 + .003, .13, .3, .008, 0xc0aa78),
    part(new T.SphereGeometry(1, 20, 8, 0, 2 * PI, 0, PI / 2).scale(.2, .022, .16).rotateX(-PI / 2).translate(-.075, mid + .01, -d / 2 - .002), 0x4a5552),
    ...[.1, .02].map(y => rod([.232, mid + y, -d / 2 + .002], [.232, mid + y, -d / 2 - .02], .021, 0x2f2a26, 14)), ...Array.from({ length: 6 }, (_, i) => box(.232, mid - .045 - .014 * i, -d / 2 - .002, .1, .005, .004, 0x5b4a30)),
    part(new T.CylinderGeometry(.03, .17, .15, 16, 1).rotateX(PI / 2).translate(-.075, mid + .01, -d / 2 + .1), 0x34393a), rod([-.075, mid + .01, .0], [-.075, mid + .01, .15], .017, 0x8fa09d, 12), rod([-.075, mid + .01, -.01], [-.075, mid + .01, .035], .034, copper, 14),
    // The chassis along the floor with what is left on it.
    box(.02, foot + .045, .06, .54, .055, .17, 0xa9aba6), box(.23, foot + .125, .05, .075, .1, .08, 0x5d5148), box(.23, foot + .125, .05, .05, .07, .1, 0xc79d5c),
    ...valve(-.2, .1, .012, .06), ...valve(-.13, .06, .011, .05), ...valve(.09, .1, .014, .075), rod([.15, foot + .07, .11], [.15, foot + .14, .11], .018, silver, 14), rod([-.24, foot + .07, .04], [-.24, foot + .13, .04], .016, 0x3c70a4, 14),
    ...[-.06, .0, .045].map(x => rod([x, foot + .068, .1], [x, foot + .08, .1], .013, dark, 9)),
    box(.13, mid + .1, .02, .2, .15, .004, speckle(board, 0x96682f, .4)), ...Array.from({ length: 11 }, (_, i) => box(.05 + .016 * i, mid + .1 + .05 * sin(i * 2.3), .026, .011, .005, .006, [0x3f7a4a, 0x7f2f24, silver, 0x3c70a4][i % 4], i % 3 ? 0 : PI / 2)),
    bent([[.12, foot + .08, .12], [.06, foot + .2, .19], [-.05, foot + .12, .21], [-.1, foot + .02, .24], redLeadEnd], .003, 0xc23a2c, 14), bent([[.2, mid + .04, .03], [.22, mid - .06, .16], [.14, foot + .1, .2], [.12, .01, .27]], .003, 0x3f74b5, 14),
    bent([[-.07, mid + .01, .15], [-.02, mid - .08, .17], [.02, foot + .08, .12]], .0026, 0xe3c33c, 10),
  ])
}

// A torn cardboard box with whatever nobody could mend any more.
export function junkBoxParts() {
  const w = .46, h = .27, d = .34, card = speckle(0xb08a58, 0x9a7646, .35), inside = 0x86683f, tape = 0xcbb98c
  const wall = (x, z, a, lean) => part(new T.BoxGeometry(a ? d : w, .15, .005).rotateX(lean).translate(0, h + .068 * cos(lean), .068 * sin(lean)).rotateY(a).translate(x, 0, z), card)
  const small = (id, x, y, z, turn, tip) => partGeometry(id).clone().rotateX(tip).rotateY(turn).translate(x, y, z)
  return merge([
    ...[-1, 1].flatMap(s => [box(0, h / 2, s * d / 2, w, h, .005, card), box(s * w / 2, h / 2, 0, .005, h, d, card)]), box(0, .06, 0, w - .01, .11, d - .01, inside),
    // The flaps hang open, one of them torn.
    wall(0, d / 2, 0, 2.2), wall(0, -d / 2, PI, 1.75), wall(w / 2, 0, PI / 2, 2.5), box(-w / 2 - .012, h - .03, .07, .005, .1, .15, card, .3), box(0, h / 2, d / 2 + .003, .05, h, .001, tape),
    small('plata', -.11, .13, .02, .4, -1.15), small('plata', .08, .1, -.08, 2.2, -1.3), small('transformator', .13, .115, .08, .8, .3), small('dinamik', -.02, .12, .1, 1.1, -.7), small('katushka', -.12, .12, -.09, .2, .5), small('kondensator', .02, .13, -.01, 2, .5),
    bent([[-.1, .2, .1], [-.16, .29, .15], [-.25, .25, .19], [-.29, .1, .21], [-.34, .006, .24]], .003, 0xc23a2c, 14), bent([[.1, .2, .1], [.14, .3, .16], [.16, .2, .22], [.2, .006, .27]], .003, 0x2b2c2d, 12), bent([[.02, .2, .02], [.09, .3, .03], [.18, .26, -.03]], .0026, 0xe3c33c, 10),
  ])
}
