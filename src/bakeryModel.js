import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { block, merge, oval } from './foodParts.js'
import { late } from './liquid.js'

const { PI, min, max, sin, cos, abs, sqrt } = Math
const ease = T.MathUtils.smoothstep
const mix = (a, b, t) => a + (b - a) * t
const ink = new T.Color(), other = new T.Color()
const shade = (a, b, t) => ink.setHex(a).lerp(other.setHex(b), max(0, min(1, t))).getHex()
const bake = (x, y, z) => .5 + .18 * sin(76 * x + 45 * z + sin(118 * y)) * cos(124 * y - 75 * z) +
  .14 * sin(182 * x - 127 * y - 160 * z + 2 * cos(x * 96 - z * 69)) + .16 * sin(491 * x + 732 * y + 343 * z)
const scatter = i => {
  const value = sin(57.311 * i + 18.13) * 43263.154
  return value - Math.floor(value)
}

// A common grain for all the baked goods. Flecks of flour and the pores left
// by the dough rising stay put when a second bite is taken or the loaf turns.
let paint
function crust() {
  if (paint) return paint
  const n = 256, data = new Uint8Array(n * n * 4).fill(255)
  let seed = 67
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  const speck = (x, y, tone) => {
    const at = ((y & 255) * n + (x & 255)) * 4
    data.fill(tone, at, at + 3)
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) speck(x, y, 197 + random() * 58)
  for (let i = 0; i < 1150; i++) {
    const x = random() * n | 0, y = random() * n | 0, dark = 65 + 122 * random()
    speck(x, y, dark)
    if (i % 3) speck(x + 1, y, dark + 25)
    if (i % 4 === 0) speck(x, y + 1, dark + 20)
    speck(x, y - 1, 255)
  }
  const map = new T.DataTexture(data, n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  paint = new T.MeshPhongMaterial({ userData: late, vertexColors: true, side: T.DoubleSide, specular: 0x18130e, shininess: 27, map })
  return paint
}

// Bake in the texture coordinates before cutting. Project each triangle
// from its broadest side, so even the edge of a thin crust has some grain.
function dust(g) {
  const { position: p, normal, uv } = g.attributes
  for (let i = 0; i < p.count; i += 3) {
    const x = abs(normal.getX(i)), y = abs(normal.getY(i)), z = abs(normal.getZ(i))
    const side = x > max(y, z), flat = y > z && !side
    for (let j = i; j < i + 3; j++) uv.setXY(j, (side ? p.getZ(j) : p.getX(j)) * 10, (flat ? p.getZ(j) : p.getY(j)) * 10)
  }
  return g
}

// Sweep sections about the long axis. The first and last sample around
// the section are the same vertex, so there is no line in the highlights.
function sweep(rows, sides, point) {
  const g = new T.BufferGeometry(), positions = [], colors = [], index = []
  for (let j = 0; j <= rows; j++) for (let i = 0; i < sides; i++) {
    const a = i * PI * 2 / sides, [x, y, z, color] = point(j / rows, a, j)
    positions.push(x, y, z)
    ink.setHex(color).toArray(colors, colors.length)
    if (j) {
      const r = (j - 1) * sides, p = r + i, q = r + (i + 1) % sides
      index.push(p, q, p + sides, p + sides, q, q + sides)
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.BufferAttribute(new Float32Array(positions.length / 3 * 2), 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g.toNonIndexed()
}

// The lower sides press against the tin. Above the rim the dough spreads
// out and darkens, with a split just under the shoulder.
function tinLoaf(side, top, flesh, seeds, shelf) {
  const body = block(.238, .13, .125, side, { soft: .012, fine: shelf ? .032 : .006 })
  const { position: p, color } = body.attributes
  function dome(x, z) {
    return .0698 - .026 * (z / .063) ** 2 - .011 * (x / .12) ** 6 + .003 * (bake(x, 0, z) - .5)
  }
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const rise = ease(y, .017, .065), shoulder = .022 + .002 * sin(111 * x + 74 * z) + .001 * cos(420 * x)
    const bulge = 1 - .065 * ease(-y, -.034, .065) - .048 * max(0, 1 - abs(y - shoulder) / .009)
    const height = mix(y + .003, dome(x, z) - (.065 - y) * .65, rise)
    p.setXYZ(i, x * bulge, height, z * bulge)
    const dark = ease(y, shoulder - .003, shoulder + .013)
    ink.setHex(side).lerp(other.setHex(top), dark).multiplyScalar(.8 + bake(x, y, z) * .54)
    if (abs(y - shoulder) < .003) ink.multiplyScalar(.62)
    ink.toArray(color.array, i * 3)
  }
  // Smooth the top of the loaf across the corners of the tin.
  const normal = body.attributes.normal
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), high = ease(p.getY(i), .02, .055)
    normal.setXYZ(i, normal.getX(i) + high * .5 * (x / .12) ** 5, normal.getY(i), normal.getZ(i) + high * .81 * z / .063)
  }
  body.normalizeNormals()
  const parts = [body]
  if (seeds) for (let i = 0; i < 52; i += shelf ? 4 : 1) {
    const x = .192 * (scatter(i) - .5), z = .087 * (scatter(74 + i) - .5)
    parts.push(oval(x, dome(x, z), z, .0023, .00145, .0017, i % 3 ? 0xc69451 : 0xe2b573, [-13 * z, i, 0], shelf ? .11 : .18))
  }
  return { skin: merge(parts), flesh, size: [.24, .13, .13] }
}

// Five slanted scores open in the oven, exposing pale crumb below a
// raised, toasted lip. The bread is almost flat where it sat on the tray.
function baton(shelf) {
  const skin = sweep(shelf ? 30 : 98, shelf ? 12 : 36, (t, a) => {
    const x = .165 * (2 * t - 1), r = sqrt(max(.00001, 1 - (x / .165) ** 2))
    const z = .054 * sin(a) * r, height = .052 * cos(a) * r
    const patch = bake(x, height, z)
    const across = x - .4 * z, score = min(2, max(-2, Math.round(across / .055)))
    const cut = (across - .055 * score) / .011
    const width = max(0, 1 - (z / (.041 - .004 * abs(score))) ** 2) * ease(height, 0, .017)
    const slit = ease(width - abs(cut), -.2, .42), rim = width * max(0, 1 - abs(cut - width) * 1.32)
    const y = max(-.044, height) + .003 * (patch - .5) + .004 * rim - .007 * slit
    const baked = shade(0xffce80, 0x9c3f0e, .06 + .34 * patch + .48 * ease(y, -.018, .057) + .19 * rim)
    return [x, y, z, shade(baked, 0xffdfa3, slit * (.56 + .4 * patch))]
  })
  return { skin, flesh: 0xfaf1da, size: [.33, .11, .115] }
}

// Tear away an arc at a time. Seeds on the unbitten side never move.
function ring(share, shelf) {
  const arc = PI * (1 - share), R = .05, r = .0195
  const tube = sweep(shelf ? 20 : Math.ceil(72 * arc / PI), shelf ? 8 : 22, (t, a) => {
    const angle = arc * (2 * t - 1), radius = R + r * cos(a), z = -r * sin(a)
    const x = radius * cos(angle), y = radius * sin(angle)
    return [x, y, z, shade(0xffca74, 0x8c360c, .52 * bake(x, y, z) + .48 * ease(z, -.01, r))]
  })
  const pieces = [tube]
  for (let i = 0; i < 140; i += shelf ? 5 : 1) {
    const a = 2 * PI * (i * .618034 % 1 - .5)
    if (abs(a) > arc - .017) continue
    const b = PI / 2 + 1.9 * (scatter(i) - .5), radius = R + r * cos(b)
    pieces.push(oval(radius * cos(a), radius * sin(a), r * sin(b) + .00005,
      .00135, .0009, .00053, i % 4 ? 0x35242a : 0x563e38, [0, PI / 2 - b, i * 4], shelf ? .11 : .15))
  }
  if (share) for (const s of [-1, 1]) {
    // A torn end has a soft centre and a crisp brown rim.
    const end = sweep(6, 22, (t, a) => {
      const x = r * t * sin(a), z = r * t * cos(a), crumb = bake(x, t, z)
      return [x, -.004 * (1 - t) * (.8 + .8 * crumb), z, t < .98 ? shade(0xe8bf7d, 0xffefc5, crumb) : 0xc97f3b]
    })
    pieces.push(end.rotateX(s > 0 ? PI : 0).translate(R, 0, 0).rotateZ(s * arc))
  }
  return merge(pieces)
}

// Profiles run from the centre of the tray to the top of the filling.
// Radius is a fraction of the footprint, height is in millimetres.
function pastry(rx, rz, profile, shape, sides = 72) {
  return sweep(profile.length - 1, sides, (t, a, i) => {
    const [r, h, tint] = profile[i], u = sin(a), v = cos(a)
    const grain = bake(rx * u * r / 1000, h / 1000, rz * v * r / 1000)
    const [radius, y, color = tint] = shape(r, h, a, grain, tint)
    const wobble = 1 + r * (.009 * sin(3 * a + 1) + .012 * cos(5 * a) + .021 * (grain - .5))
    const scale = max(.0001, radius) * wobble / 1000
    const toast = ink.setHex(color).multiplyScalar(.8 + .4 * grain).getHex()
    return [rx * u * scale, (y + r * (grain - .5)) / 1000, rz * v * scale, toast]
  })
}

// The high, pleated rye edge folds over the potato. The tip of each
// pinch catches more heat than the crease underneath.
function kalitka(shelf) {
  const skin = pastry(70, 47, [
    [0, -12, 0x965c31], [.86, -12, 0x975933], [.96, -10, 0x844421], [.99, -6, 0xb27b42],
    [1, 1, 0x9e5728], [.98, 7, 0xad6d35], [.94, 10, 0x81411d], [.89, 10, 0xa36431],
    [.84, 6, 0x61371d], [.81, 6, 0xc9822a], [.75, 8, 0xefa947], [.64, 9, 0xfbd778],
    [.51, 10, 0xffe396], [.38, 10, 0xffda80], [.26, 10, 0xffe097], [.14, 10, 0xffe193], [0, 10, 0xffda82],
  ], (r, h, a, g, c) => {
    const fold = cos(22 * a + 1.9 * sin(2 * a) + .11 * h)
    const pinch = ease(h, -8, 9) * fold
    if (r > .81) return [r + .052 * pinch, h - 2.5 * pinch, shade(c, 0x6e3315, .38 * pinch)]
    const ripple = sin(31 * r + sin(4 * a)) * r * .95
    return [r + .025 * r * pinch, h + ripple + r * 3 * (g - .5), h > 0 ? shade(c, 0xb46113, ease(g, .59, .9)) : c]
  }, shelf ? 48 : 132)
  return { size: [.142, .026, .096], skin, flesh: (y, z) => y > -.006 && abs(z) < .034 ? 0xfaebbd : 0x9a6a3c }
}

function blueberry(i, shelf) {
  const r = 5.1 + scatter(i) * 1.9, tint = shade(0x261934, 0x53487a, scatter(i + 30))
  // Bloom on the shoulder and a dark, sunken five-point calyx.
  const berry = pastry(r, r, [
    [0, -4, 0x41142f], [.82, -2.5, 0x311222], [1, .4, tint], [.87, 3, tint],
    [.55, 4.3, shade(tint, 0x909ace, .25)], [.29, 4.4, 0x21162e], [.17, 3.6, 0x170e29], [0, 3.8, 0x3a2645],
  ], (r, h, a) => [r + (r === .29 ? .09 * cos(5 * a) : 0), h], shelf ? 6 : 10)
  const angle = i * 2.4, distance = .028 * sqrt(i / 21)
  return berry.rotateX(sin(i) * .74).rotateZ(cos(i * 5) * .75)
    .translate(distance * sin(angle), .014 - distance * .13 + .002 * scatter(i + 70), distance * cos(angle))
}

function chernichnik(shelf) {
  const shell = pastry(40, 40, [
    [0, -13, 0xd7903e], [.73, -13, 0xb35c24], [.83, -11, 0xd78027], [.95, 3, 0xe99943],
    [1, 9, 0xc9762b], [.99, 12, 0xe29643], [.94, 13, 0xffc568], [.86, 12, 0xbd5d1e],
    [.83, 9, 0x6b1834], [.75, 10, 0x52132f], [.63, 11, 0x771e44], [.39, 12, 0x441430], [0, 13, 0x481034],
  ], (r, h, a) => [r + (r >= .81 ? .029 * cos(20 * a) : 0), h], shelf ? 40 : 100)
  return { size: [.082, .036, .082], skin: merge([shell, ...Array.from({ length: 21 }, (_, i) => blueberry(i, shelf))]).translate(0, 0, -.006),
    flesh: (y, z) => y > -.006 && abs(z + .006) < .031 ? 0x551933 : 0xecc684 }
}

// One corner of the square family pie. The two cut edges show the jam
// between the shortcrust and the lattice. Four rotations fit the same pan.
function blueberryPie() {
  const pieces = [
    block(.06, .013, .06, (x, y, z) => shade(0xf6cb80, 0x9b4e20,
      .22 * bake(x, y, z) + (y < -.005 || x > .028 || z > .028 ? .62 : 0))).translate(0, -.008, 0),
    block(.058, .009, .058, (x, y, z) => shade(0x341037, 0x982052, bake(x, y, z))).translate(0, .002, 0),
  ]
  const crust = (width, long, height) => block(width, height, long,
    (x, y, z) => shade(0xffdb89, 0xa54511, bake(x, y, z) * (y > .001 ? 1 : .5)), { soft: .002 })
  pieces.push(crust(.006, .06, .02).translate(.027, .001, 0), crust(.055, .006, .02).translate(-.0025, .001, .027))
  for (let i = 0; i < 9; i++) {
    const x = -.021 + (i % 3) * .018, z = -.021 + Math.floor(i / 3) * .018
    const berry = shade(0x462366, 0x20203e, scatter(i + 3))
    pieces.push(oval(x, .006, z, .006, .004 + scatter(i) * .002, .0065, berry, [0, i, 0], .29))
  }
  for (const offset of [-.012, .006]) {
    pieces.push(crust(.0055, .057, .005).translate(offset, .009, -.001))
    pieces.push(crust(.057, .0055, .005).translate(-.001, .011, offset))
  }
  return { size: [.06, .029, .06], skin: merge(pieces), flesh: y => y < -.001 ? 0xeec377 : 0x6a1a4e }
}

function creamBun(shelf) {
  // A piping nozzle leaves curling ridges below the powdered lid.
  const skin = pastry(44, 44, [
    [0, -27, 0xbc6828], [.63, -27, 0x9e4a20], [.8, -24, 0xc2712e], [.96, -15, 0xe89d44],
    [1, -6, 0xc76f22], [.98, 1, 0xd68126], [.95, 3, 0x9c4718], [.83, 3, 0xf7cf82],
    [.8, 4, 0xd6a769], [.88, 5, 0xf5e2bd], [.96, 9, 0xfff7db], [.96, 12, 0xfffbeb],
    [.92, 15, 0xfff6d7], [.79, 18, 0xebcf9f], [.72, 18, 0xad5c26], [.85, 18, 0xcd762a],
    [.88, 21, 0xe2a34b], [.83, 25, 0xc56919], [.74, 29, 0xa94814], [.63, 32, 0xbf5620],
    [.5, 34, 0xd07a32], [.34, 35, 0xd88439], [.18, 36, 0xe69945], [0, 36, 0xdf8a41],
  ], (r, h, a, g, c) => {
    if (h > 3 && h < 18) {
      const swirl = 10 * a + .16 * h, ridge = cos(3 * swirl)
      return [r + .056 * sin(swirl) + .029 * ridge, h + .95 * cos(swirl)]
    }
    const flour = ease(h, 25, 38) * ease(g, .23, .68)
    return [r, h, shade(c, 0xfff8ed, .92 * flour)]
  }, shelf ? 24 : 120)
  return { size: [.092, .064, .092], skin, flesh: y => y > .003 && y < .018 ? 0xfffdf5 : 0xf3dcab }
}

function vatrushka(shelf) {
  const profile = [
    [0, -21, 0xa85520], [.58, -21, 0xb2591c], [.84, -17, 0xe69740], [.96, -9, 0xf7bc6b],
    [1, 0, 0xe89b42], [.98, 10, 0xce6418], [.93, 17, 0xb34910], [.84, 21, 0xa33a0c],
    [.77, 21, 0xc5530d], [.71, 18, 0xd46c1b], [.68, 14, 0x983811],
  ]
  for (let i = shelf ? 10 : 11; i >= 0; i -= shelf ? 2 : 1) profile.push([i * .06, 19 - i * .37, 0xffe8a1])
  const skin = pastry(70, 70, profile, (r, h, a, g, c) => {
    if (r > .66 || h < 0) return [r, h + r * sin(3 * a + .7), shade(c, 0x94320b, g * ease(h, 4, 25))]
    const curd = 1.8 * (scatter(47 * a + r) - .5) * r + 2.7 * (g - .5)
    const spot = ease(.54 * g + .12 * curd + .17 * r + .61 * scatter(17 * a - r) * ease(r, 0, .1), .78, 1.31)
    return [r, h + curd, shade(c, 0xbf5a17, spot)]
  }, shelf ? 16 : 96)
  return { size: [.142, .046, .142], skin, flesh: (y, z) => y > -.003 && abs(z) < .04 ? 0xfbedbd : 0xf0d295 }
}

// Three rolls proofed side by side have pale seams between their dark tops.
function sweetBun(shelf) {
  const pieces = []
  for (const side of [-1, 0, 1]) {
    const roll = pastry(31, 50, [
      [0, -29, 0xb05e20], [.7, -29, 0xb26824], [.88, -25, 0xd48232], [.95, -17, 0xeaa951],
      [1, -6, 0xf7bf71], [1, 4, 0xe49642], [.96, 12, 0xc66d20], [.88, 18, 0xb35214],
      [.75, 24, 0xb24a11], [.56, 28, 0xa6380c], [.32, 31, 0x9a340a], [0, 32, 0xb14511],
    ], (r, h, a, g, c) => {
      const seam = side ? -side * sin(a) : abs(sin(a))
      return [r, h - (side ? 3.2 * ease(h, -23, 24) : 0), shade(c, 0xffdd99, ease(seam * r, .43, .8))]
    }, shelf ? 12 : 48)
    pieces.push(roll.translate(side * .036, 0, 0))
    for (let i = 0; i < 7; i += shelf ? 3 : 1) {
      const a = (i + .9 * side) * 2.4, r = .48 * sqrt(scatter(i + 7 * side))
      pieces.push(oval(side * .036 + .03 * sin(a) * r, .032 - .014 * r * r - .0032 * abs(side),
        .049 * cos(a) * r, .0026, .0016, .0035, i % 3 ? 0x482017 : 0x71381b, [.2, i, .15], shelf ? .11 : .25))
    }
  }
  return { size: [.134, .062, .1], skin: merge(pieces).translate(0, 0, .004), flesh: 0xf6e4b8 }
}


// A folded seam is pinched alternately from either side of the pie.
function pirozhok(shelf) {
  const skin = sweep(shelf ? 20 : 72, shelf ? 10 : 40, (t, a) => {
    const x = .066 * (2 * t - 1), ring = max(.0001, 4 * t * (1 - t)) ** .63
    const z = .035 * sin(a) * ring, h = .025 * cos(a) * ring
    const g = bake(x, h, z), fold = cos(x * 513 + z * 380)
    const seam = z - .0026 * sin(x * 513)
    const ridge = ease(h, 0, .014) * max(0, 1 - (seam / .01) ** 2)
    const y = max(-.022, h) + (.004 + .0023 * fold) * ridge + .0015 * (g - .5)
    const gold = shade(0xffbd65, 0x98390c, .25 * g + .72 * ease(y, -.01, .025))
    return [x, y, z, shade(gold, 0xffde89, (.55 + .39 * fold) * ridge)]
  })
  return { size: [.132, .052, .07], skin, flesh: (y, z) => Math.hypot(z * .8, y) < .015 ? 0x7f8f42 : 0xf1dcae }
}

// A rectangular sheet puffs up in thin laminated layers. The four
// folded corners frame the jam, which stays low in the middle.
function sloyka(shelf) {
  const profile = [[0, -20, 0xb26121], [.86, -20, 0xba6427]]
  for (let i = 0; i < 7; i += shelf ? 2 : 1) {
    const r = .99 - .011 * i, h = i * 4 - 18
    profile.push([r, h, 0xf7b554], [r + .008, h + 1, 0xffd792], [r - .048, h + 2, 0xa14513])
  }
  profile.push([.92, 9, 0xe4811e], [.92, 14, 0xc96217], [.88, 18, 0xe17b1c],
    [.8, 20, 0xc85b0f], [.73, 18, 0xee9530], [.69, 14, 0xffc66b], [.65, 11, 0xa84710],
    [.62, 12, 0x87112a], [.56, 13, 0xc52936], [.47, 13, 0x7c0a18], [.38, 14, 0xb8182b],
    [.28, 13, 0x921125], [.18, 14, 0xb91930], [0, 14, 0x8c0b1f])
  const skin = sweep(profile.length - 1, shelf ? 16 : 80, (t, a, i) => {
    const [r, h, base] = profile[i], u = sin(a), v = cos(a)
    const corner = (2 * u * v) ** 4, puff = ease(h, 5, 18)
    const g = bake(u * .063 * r, h / 1000, v * .048 * r)
    const square = (u ** 8 + v ** 8) ** (-1 / 8)
    const edge = mix(square, 1 - .29 * corner, ease(.87 - r, 0, .22) * ease(h, 7, 11))
    const jam = h >= 11 && r <= .62
    const fold = .4 * sin(8 * a - i * .45) + .27 * cos(12 * a + i * .28) + (scatter(i + a) - .5) * .65
    const radius = r * edge * (.986 + g * .03 + fold * .028)
    const y = h + r * (sin(5 * a) * 1.6 + g * 2.8 + 2.3 * fold) + puff * r * (corner * 4 - 2) + sin(12 * a) * r * puff
    const stain = jam ? shade(0x7e081e, 0xd72b40, .36 * g + .48 * scatter(a - i) * ease(r, 0, .18)) : base
    const color = ink.setHex(stain).multiplyScalar(.39 + g + .22 * r * fold).getHex()
    return [.063 * u * radius, y / 1000, .048 * v * radius, color]
  })
  return { size: [.128, .045, .098], skin, flesh: (y, z) => y > .007 && abs(z) < .026 ? 0x94132a : sin(y * 1830) > 0 ? 0xffebbf : 0xe9ac57 }
}

// A cheburek is folded along one side. Prongs crimp the curved edge
// shut, and pockets of air blister and darken in the hot oil.
function cheburek(shelf) {
  const profile = [[0, -15], [.47, -14], [.69, -11], [.85, -6], [.96, -4], [1, -2], [1, 1], [.98, 3], [.94, 4], [.89, 4], [.85, 5]]
  for (let j = 13; j >= 0; j--) profile.push([j * .062, 19 - 17 * (j * .062) ** 3])
  const skin = sweep(profile.length - 1, shelf ? 24 : 144, (t, a, i) => {
    const [r, h] = profile[i], u = sin(a) * r, v = cos(a) * r
    const x = .082 * u, z = .056 * v - .038 * u * u
    const g = bake(x, h / 1000, z), crisp = ease(v, -.32, 0) * ease(r, .83, .9)
    const crimp = crisp * (.5 + .5 * cos(36 * a + r * 4)) * ease(h, 0, 3)
    const bubble = h > 6 ? ease(r, 0, .28) * ease(.33 * g + .67 * scatter(a + i), .63, .93) : 0
    const y = h + r * (2 * g - 1 + sin(5 * a)) + 3.1 * bubble - crimp * 2.2
    const toast = .24 + .5 * g + .46 * bubble + .22 * crimp - .17 * crisp
    return [x, y / 1000, z, shade(0xffcc66, 0x933706, toast)]
  })
  return { size: [.164, .04, .116], skin, flesh: (y, z) => abs(y) < .007 && abs(z) < .038 ? 0x7b4a33 : 0xf0d6a0 }
}

const recipes = {
  pirozhok, sloyka, cheburek,
  kalitka, chernichnik, 'home-pie': blueberryPie, slivochnaya: creamBun, vatrushka, bulochka: sweetBun,
  borodinsky: shelf => tinLoaf(0x884421, 0x481e10, 0x81593e, true, shelf),
  darnitsky: shelf => tinLoaf(0xb06530, 0x6e2f11, 0xb08e63, false, shelf),
  kirpich: shelf => tinLoaf(0xeaa254, 0xaf5319, 0xf4dda2, false, shelf),
  nareznoy: baton,
  bublik: () => ({ size: [.139, .139, .039], arc: ring }),
}

// The counter uses the same crust, markings and fillings as the held item,
// sampled at shelf distance. No cut surfaces, bite stages or texture needed.
export function shelfBake(id) {
  const { skin, arc } = recipes[id](true)
  const body = skin ?? arc(0, true)
  // Cuttable crusts have independent triangles. Keep one copy of each
  // shared vertex on a crowded tray, including its paint and normal.
  return mergeVertices(body.deleteAttribute('uv')).center()
}

// The hands and all the dropped pieces share the same crust and cut faces.
// Only the visible stage belongs to a particular player.
const goods = new Map()
export function bakedGood(id) {
  if (!recipes[id]) return
  if (!goods.has(id)) {
    const recipe = recipes[id](), stages = new Map()
    if (recipe.skin) dust(recipe.skin)
    goods.set(id, {
      ...recipe, material: crust(), faceMaterial: crust(), smooth: .005,
      stage(n, share, slice) {
        if (!stages.has(n)) {
          const parts = recipe.arc ? { skin: dust(recipe.arc(share)) } : n ? slice() : { skin: recipe.skin }
          if (parts.face) dust(parts.face)
          stages.set(n, parts)
        }
        return stages.get(n)
      },
    })
  }
  return goods.get(id)
}
