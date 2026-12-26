import * as T from 'three'
import { merge, part } from './foodParts.js'
import { late } from './liquid.js'

// Profile rings are [height, radius] in mm, running from blossom to stem.
// Join the seam and poles for smooth normals. Unwrap after splitting the
// triangles for the cutter so the texture wraps at the seam.
const { PI, sin, cos, abs, max, min, hypot, atan2 } = Math
const tint = new T.Color(), next = new T.Color()
const mix = (a, b, t) => tint.set(a).lerp(next.set(b), max(0, min(1, t)))
function grow(profile, sides, shape) {
  const points = [], paint = [], faces = [], uv = []
  let prev, distance = 0
  for (const [i, [height, radius]] of profile.entries()) {
    const row = [], start = distance
    if (i) distance += hypot(height - profile[i - 1][0], radius - profile[i - 1][1]) / 110
    for (let j = 0; j < sides; j++) {
      row.push(points.length / 3)
      const angle = 2 * PI * j / sides
      const [y, r, color, dx = 0, dz = 0] = shape(height, radius, angle)
      points.push(dx + r * sin(angle), y, dz + r * cos(angle))
      tint.set(color).toArray(paint, paint.length)
      if (!radius) break
    }
    if (prev) for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides, a = prev[j % prev.length], b = row[k % row.length]
      const u = j / sides, v = (j + 1) / sides
      if (prev.length > 1) {
        faces.push(a, prev[k], b)
        uv.push(u, start, v, start, v, distance)
      }
      if (row.length > 1) {
        faces.push(a, b, row[j])
        uv.push(u, start, v, distance, u, distance)
      }
    }
    prev = row
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(paint, 3))
  g.setIndex(faces)
  g.computeVertexNormals()
  const geometry = g.toNonIndexed()
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  return geometry
}

// One wrapping sheet of tiny pores. Fruit gets a softer, broader highlight
// than the waxy red pepper. The citrus rind has deeper oil glands.
function pores(rind) {
  const data = new Uint8Array(256 * 128 * 4).fill(255)
  let seed = 2309
  for (let i = 0; i < (rind ? 1600 : 380); i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const pixel = (seed >>> 17) * 4
    data.fill((rind ? 182 : 194) + seed % 44, pixel, pixel + 3)
    if (i % 3 && pixel >= 4) data.fill(232, pixel - 4, pixel - 1)
  }
  const map = new T.DataTexture(data, 256, 128)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
let rindMap, skinMap
const finishes = {}
function finish(kind) {
  const wax = kind === 'wax'
  return finishes[kind] ??= new T.MeshPhongMaterial({
    userData: late, side: T.DoubleSide, vertexColors: true,
    map: kind === 'rind' ? rindMap ??= pores(true) : skinMap ??= pores(false),
    shininess: wax ? 49 : 24, specular: wax ? 0x463b31 : 0x26221e,
  })
}

// Geometry is immutable across instances. Cut faces are made on demand.
function crop(size, build, flesh, kind, firstBite = 0) {
  let skin
  return () => ({
    size, skin: skin ??= merge(build()).scale(.001, .001, .001),
    flesh, firstBite, smooth: .005, material: kind && finish(kind),
  })
}

// A folded blade with a central rib, tapering into a curled point.
function blade(rows, angle, color, rib) {
  const points = [], faces = []
  for (const [z, y, w, drift] of rows) {
    const b = points.length / 3
    points.push(drift - w, y - .22 * w, z, drift, y, z, drift + w, y - .31 * w, z)
    if (b) for (const i of [b - 3, b - 2]) faces.push(i, i + 3, i + 1, i + 1, i + 3, i + 4)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setIndex(faces)
  g.computeVertexNormals()
  const leaf = part(g, color)
  for (let i = 0; i < faces.length; i++) if (faces[i] % 3 === 1) tint.set(rib).toArray(leaf.attributes.color.array, i * 3)
  return leaf.rotateY(angle)
}

function apple(green) {
  const body = grow([
    [-29, 0], [-29.4, 2], [-31.5, 5], [-33, 9], [-33.5, 14], [-32, 19], [-29, 24], [-25, 28],
    [-20, 31.7], [-15, 35.1], [-11, 37], [-8, 37.95], [-4, 38.4], [1, 38.5], [6, 38.2], [11, 37.2],
    [16, 35.6], [21, 33], [25, 29.7], [28, 26], [30, 21], [30.5, 16], [29.4, 11], [27, 7], [23, 3], [22, 0],
  ], 40, (y, r, a) => {
    const pole = (abs(y) / 34) ** 3, rib = cos(5 * a + sin(a) * .55 + y * .018)
    const blush = sin(2 * a + y * .028) * .31 + cos(a - .3) * .26 + .07 * rib
    const streak = .5 + .24 * cos(13 * a + .65 * sin(y * .12)) + .26 * sin(17 * a - y * .052 + .37 * cos(y * .18))
    const skin = green ? mix(0x609329, 0xcbda52, .39 + blush * .66 + .12 * streak)
      : mix(0x80121c, 0xda2e1b, .48 + .4 * blush + .24 * sin(7 * a - y * .042 + .46 * sin(3 * a))).lerp(next.set(0xeca43d), max(0, blush * .82 + streak * .56 - .6))
    skin.lerp(next.set(0x90532a), max(0, 1 - r / 9))
    return [y + min(1, r / 11) * pole * rib * .82, r * (1 + (.009 + .027 * pole) * rib), r < 3 ? 0x52331b : skin, y * .026]
  })
  const stem = grow([[21, 0], [22, 2.3], [26, 1.8], [33, 1.5], [40, 1.35], [44, 1.75], [45.4, 1.55], [45.5, 0]], 9,
    (y, r, a) => [y, r, y > 45 ? 0xb89053 : mix(0x382519, 0x866237, .47 + .38 * cos(3 * a)), .015 * (y - 24) ** 2, .08 * (y - 24)])
  const parts = [body, stem]
  if (green) parts.push(blade([[0, 38, .4, 0], [5, 39, 1, 0], [11, 40, 5, .2], [18, 39, 7, 1], [24, 36, 5, 2], [33, 29, .1, 1]], -1, 0x365e1f, 0x889b35).translate(3, 0, 1))
  return parts
}
const appleFlesh = (x, z) => hypot(x, z) < .008 + .003 * sin(5 * atan2(x, z)) ? 0xe8d39d : 0xfff3d2

// The tab of stem and its scalloped collar sit down in the navel.
function calyx(height, size, green) {
  return grow([[-5, 0], [-3, .6], [0, 1], [.75, .62], [1, .36], [2.4, .29], [2.6, .25], [2.6, 0]], 20,
    (y, r, a) => [height + y, size * r * (1 + .21 * r * cos(5 * a)), y >= 2.6 ? 0xb99353 : mix(0x4f4620, green, .57 + .32 * cos(5 * a))])
}

function mandarin() {
  const body = grow([
    [-26, 0], [-27, 2], [-28.2, 6], [-28.4, 10], [-27.2, 15], [-25, 20], [-21, 25], [-16, 29],
    [-12, 31.2], [-8, 33.1], [-4, 33.5], [0, 34.15], [5, 33.4], [10, 32], [15, 29.9],
    [20, 26], [24, 21], [26.7, 15], [27.5, 10], [27, 6], [25.2, 3], [24, 0],
  ], 40, (y, r, a) => {
    const rib = cos(10 * a + .28 * sin(3 * a) - y * .009), fold = rib * (y / 29) ** 4
    const peel = mix(0xd95608, 0xffb621, .53 - y * .008 + .21 * sin(2 * a) + .07 * rib)
    if (y > 0) peel.lerp(next.set(0x95a72d), max(0, .9 - r / 13))
    return [y + fold * .4, r * (1 + .007 * rib + .017 * fold), r < 3 ? 0xb65913 : peel]
  })
  return [body, calyx(27.5, 5, 0x758633)]
}

function lemon() {
  return [grow([
    [-47, 0], [-46.7, 3], [-45.5, 5], [-42.3, 6.3], [-40, 8], [-37, 14], [-33, 19],
    [-28, 23], [-22, 26], [-16, 28.05], [-12, 28.8], [-7, 29.2], [0, 29.5], [8, 29], [15, 27.8],
    [22, 25.5], [29, 21.7], [34, 17], [38, 11], [41, 7], [43, 5], [44.7, 4], [45, 0],
  ], 40, (y, r, a) => {
    const rind = mix(0xe5a610, 0xffe354, .64 + .17 * sin(a + y * .039) + .11 * cos(4 * a))
    rind.lerp(next.set(0x9ca62b), max(0, (y - 22) / 30))
    return [y, r * (1 + .008 * cos(5 * a + .25 * sin(a))), y < -46.9 ? 0x995329 : rind, 1.6 * (y / 47) ** 3]
  }), calyx(44.4, 3.5, 0x927b29)]
}

const citrus = (n, radius, pulp) => (x, z) => {
  const r = hypot(x, z)
  return r < .003 || r > radius || cos(n * atan2(x, z) - .15) > .91 ? 0xffebbd : pulp
}

function tomato() {
  const body = grow([
    [-30.5, 0], [-31, 2], [-31.6, 5], [-31.2, 11], [-29.8, 16], [-27.5, 21], [-24, 26],
    [-20, 30], [-15, 33.4], [-11, 35], [-7, 36], [-3, 36.5], [2, 36.8], [7, 36.1],
    [12, 34.9], [17, 32.7], [22, 29.4], [26, 25], [29, 19.5], [30, 14], [29, 9], [27, 5], [26, 0],
  ], 48, (y, r, a) => {
    const rib = cos(6 * a + .6 * sin(3 * a + .6) + y * .018)
    const fold = rib * max(0, y / 31) ** 3
    const red = mix(0xb71814, 0xf6491b, .52 + .2 * sin(3 * a) + .2 * rib + .005 * y)
    if (y > 0) red.lerp(next.set(0xa39d26), max(0, 1 - r / 19 - .16 * rib))
    return [y + 1.7 * fold, r * (1 + .004 * rib + .072 * fold), y < -30 && !r ? 0x944927 : red]
  })
  const stalk = grow([[25, 0], [26, 5.5], [29, 4.5], [31, 2.6], [33.2, 2.3], [33.4, 0]], 10,
    (y, r, a) => [y, r, y > 33 ? 0xb8a855 : mix(0x315221, 0x788f36, .55 + .38 * cos(5 * a)), .07 * (y - 27) ** 2])
  return [body, stalk, ...Array.from({ length: 6 }, (_, i) => blade([
    [2, 29, 1.2, 0], [6, 31, 4, .3], [12, 32.8, 3.1, .7], [17, 32, 1.9, 1], [23 + 3 * sin(i * 2), 31 + 2 * sin(i), .1, 4],
  ], i * PI / 3 + .38, 0x315925, 0x819638))]
}
const tomatoFlesh = (x, z) => {
  const r = hypot(x, z), star = cos(5 * atan2(x, z))
  if (r < .008) return 0xf5aa6e
  if (star < .5 && r < .024 - star * .003) return r < .013 ? 0xf09e3a : 0xb82b13
  return 0xee5840
}

function cucumber() {
  const g = grow([
    [-80, 0], [-79, 4], [-77, 8], [-74, 11.2], [-70, 13.4], [-66, 14.7], [-61, 15.9],
    ...Array.from({ length: 24 }, (_, i) => [-56 + i * 5, 16.9 + .82 * sin(i * PI / 23)]),
    [64, 16.1], [69, 15], [73, 13], [76, 10], [78, 7], [79, 3.5], [80, 2.7], [80, 0],
  ], 28, (y, r, a) => {
    const rib = sin(7 * a + sin(a) * .33 + y * .011), stripe = cos(4 * a + .006 * y)
    const bump = sin(9 * a + y * .54) * sin(y * .68 - 2 * a)
    const green = mix(0x184f22, 0x76a643, .33 - .003 * y + .13 * rib + .14 * stripe + .13 * bump)
    green.lerp(next.set(0xc2cd6b), max(0, (-y - 44 + 17 * stripe) / 66))
    const bow = 1.7 * (y / 80) ** 2 - .8
    return [y, r * (1 + .022 * rib + .072 * max(0, bump - .35)), r <= 3 ? 0x7d702e : green, bow]
  })
  return [g.rotateZ(-PI / 2)]
}

function carrot() {
  // Small lateral root scars break up the longer furrows.
  const body = grow([
    [-85, 0], [-84, 1.6], [-80, 3.3], [-72, 5], [-62, 6.1], [-51, 7.6], [-41, 8.2],
    [-34, 8.9], [-32, 8.9], [-31, 9.4], [-22, 10.3], [-12, 11], [-7, 11.6], [-6, 11.2], [-4, 11.8],
    [4, 12.4], [13, 13], [23, 13.8], [25, 13.9], [26, 14.1], [36, 14.6], [46, 15], [55, 15.6],
    [56, 15.5], [58, 15.8], [65, 15.7], [71, 15.3], [77, 14], [81, 11.8], [83, 8], [82, 4], [81, 0],
  ], 20, (y, r, a) => {
    const furrow = cos(7 * a + y * .023), scar = (y === -32 || y === -6 || y === 25 || y === 56) && sin(2 * a + y) > 0
    const skin = mix(0xce4512, 0xff9224, .57 + .14 * furrow + .12 * sin(a + y * .1))
    if (y > 73) skin.lerp(next.set(0x88832d), (y - 73) / 13)
    return [y + .5 * sin(3 * a - y * .09), r * (1 + .013 * furrow) - (scar ? .45 : 0), scar ? 0xb3511a : skin, 3 * (min(0, y) / 85) ** 2]
  })
  const tops = [-1, 0, 1].map(i => grow([[80, 0], [81, 3], [85, 2.4], [101.2 - abs(i) * 4, 1.7], [101.5 - abs(i) * 4, 0]], 7,
    (y, r, a) => [y, r, y > 92 && !r ? 0xc7c665 : mix(0x496627, 0x9ea634, .46 + .39 * sin(3 * a)), (y - 72) * i * .26, i ? 1 : -1.7]))
  return [body, ...tops].map(g => g.rotateZ(-PI / 2))
}

function onion() {
  const bulb = grow([
    [-29, 0], [-28.7, 5], [-28.1, 9], [-27.2, 15], [-25.7, 21], [-23, 26], [-19, 31.5],
    [-15, 34.9], [-11, 36.25], [-7, 37.8], [-3, 38.7], [1, 38.9], [6, 37.2], [11, 34],
    [16, 29.4], [20, 23.5], [23, 17], [25, 11], [27, 7.3], [30, 5.4], [34, 4.7], [33, 2], [32, 0],
  ], 48, (y, r, a) => {
    const vein = cos(13 * a + .3 * sin(3 * a + .19 * y)), fold = cos(6 * a + y * .027)
    const hull = mix(0x91461d, 0xe8ab53, .64 + .27 * vein + .19 * sin(3 * a) + .13 * fold)
    if (y > 21) hull.lerp(next.set(0xf5ce88), .26 + .27 * fold)
    const twist = max(0, (y - 24) / 10)
    return [y + twist * sin(7 * a), r * (1 + .005 * vein - .004 * fold + .14 * twist * fold), y < -28 || !r ? 0x865029 : hull, twist * 2]
  })
  return [bulb]
}

function pepper() {
  // A continuous skin around the four hollow chambers. The ribs run from
  // between the feet into the well under the stem.
  const body = grow([
    [-40, 0], [-42, 6], [-46, 11], [-49, 16], [-49.4, 20], [-48, 24], [-44, 26], [-38, 27],
    [-30, 28], [-22, 28.8], [-14, 30], [-6, 31.3], [2, 32.5], [10, 32.95], [18, 33.85], [25, 33.65],
    [31, 32.4], [36, 29.7], [38.5, 26], [39, 21], [38, 16], [36, 11], [32, 8], [30, 4], [29, 0],
  ], 56, (y, r, a) => {
    const rib = cos(4 * (a - .36) + .16 * sin(2 * a) + .007 * y), valley = ((1 - rib) * .5) ** 3
    const pole = (y / 48) ** 4
    const skin = mix(0x9a0c0e, 0xf13b1c, .6 + .24 * rib - .28 * valley + .14 * sin(a + .07 * y))
    return [y + min(1, r / 13) * (y < 0 ? -1 : 1) * pole * (2.3 * rib - 3.5 * valley),
      r * (1.03 - .048 * cos(a) ** 2 + .044 * rib - (.16 + pole * .12) * valley), skin]
  })
  const stalk = grow([[27, 0], [31, 10], [35, 12], [37, 7], [40, 5], [46, 4], [52, 3.4], [56.5, 3.6], [56.8, 0]], 20,
    (y, r, a) => [y, r * (1 + (r > 7 ? .25 : .08) * cos(5 * a)), y > 56 ? 0xc2b46c : mix(0x385b1e, 0x87a239, .53 + .44 * cos(5 * a)), -5 * (max(0, y - 38) / 19) ** 2])
  return [body, stalk]
}

export const produce = {
  // The first bite reaches below the recessed stem, including its full length.
  semerenko: crop([.077, .072, .077], () => apple(true), appleFlesh, 'fruit', .37),
  aport: crop([.077, .072, .077], () => apple(false), appleFlesh, 'fruit', .37),
  mandarin: crop([.068, .05712, .068], mandarin, citrus(10, .028, 0xffac3e), 'rind'),
  tomato: crop([.074, .06364, .074], tomato, tomatoFlesh, 'wax'),
  lemon: crop([.06, .094, .06], lemon, citrus(9, .024, 0xf7df72), 'rind'),
  cucumber: crop([.16, .036, .036], cucumber, (y, z) => {
    const r = hypot(y, z)
    return r > .014 ? 0x8aba57 : r < .008 + .003 * sin(3 * atan2(y, z)) ? 0xbfce7b : 0xe4efbc
  }, 'fruit'),
  carrot: crop([.17, .036, .036], carrot, (y, z) => hypot(y, z) < .0062 ? 0xffaa4d : 0xee7623),
  onion: crop([.074, .066, .074], onion, (x, z) => cos(hypot(x, z) * 1270) > .59 ? 0xd5c598 : 0xfff7df),
  pepper: crop([.08, .102, .08], pepper, (y, z) => {
    if (abs(z) < .005 && y > .007) return 0xffdda4
    return hypot(y * .66, z) < .025 ? 0x9d2415 : 0xe94826
  }, 'wax'),
}
