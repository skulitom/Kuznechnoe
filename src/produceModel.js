import * as T from 'three'
import { merge, part } from './foodParts.js'
import { late } from './liquid.js'

// Profile rings are [height, radius] in mm, running from blossom to stem.
// Join the seam and poles for smooth normals. Unwrap after splitting the
// triangles for the cutter so the texture wraps at the seam.
const { PI, sin, cos, abs, max, min, hypot, atan2 } = Math
const tint = new T.Color(), next = new T.Color()
const mix = (a, b, t) => tint.set(a).lerp(next.set(b), max(0, min(1, t)))
function growFull(profile, sides, shape) {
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
// Fine root markings and leaf veins stay attached to the surface.
function vegetablePaint(kind) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas'), cabbage = kind === 'leaf'
  canvas.width = cabbage ? 256 : 384
  canvas.height = cabbage ? 256 : 192
  const c = canvas.getContext('2d')
  if (cabbage) leafPaint(c)
  else rootPaint(c, kind === 'coal', kind === 'beet')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  if (!cabbage) map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return map
}
let rindMap, skinMap
const finishes = {}
function finish(kind) {
  if (['leaf', 'earth', 'beet', 'coal'].includes(kind)) return finishes[kind] ??= new T.MeshLambertMaterial({
    userData: late, side: T.DoubleSide, vertexColors: true, map: vegetablePaint(kind),
  })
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

function apple(green, grow = growFull) {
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
function calyx(height, size, green, grow = growFull) {
  return grow([[-5, 0], [-3, .6], [0, 1], [.75, .62], [1, .36], [2.4, .29], [2.6, .25], [2.6, 0]], 20,
    (y, r, a) => [height + y, size * r * (1 + .21 * r * cos(5 * a)), y >= 2.6 ? 0xb99353 : mix(0x4f4620, green, .57 + .32 * cos(5 * a))])
}

function mandarin(grow = growFull) {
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
  return [body, calyx(27.5, 5, 0x758633, grow)]
}

function lemon(grow = growFull) {
  return [grow([
    [-47, 0], [-46.7, 3], [-45.5, 5], [-42.3, 6.3], [-40, 8], [-37, 14], [-33, 19],
    [-28, 23], [-22, 26], [-16, 28.05], [-12, 28.8], [-7, 29.2], [0, 29.5], [8, 29], [15, 27.8],
    [22, 25.5], [29, 21.7], [34, 17], [38, 11], [41, 7], [43, 5], [44.7, 4], [45, 0],
  ], 40, (y, r, a) => {
    const rind = mix(0xe5a610, 0xffe354, .64 + .17 * sin(a + y * .039) + .11 * cos(4 * a))
    rind.lerp(next.set(0x9ca62b), max(0, (y - 22) / 30))
    return [y, r * (1 + .008 * cos(5 * a + .25 * sin(a))), y < -46.9 ? 0x995329 : rind, 1.6 * (y / 47) ** 3]
  }), calyx(44.4, 3.5, 0x927b29, grow)]
}

const citrus = (n, radius, pulp) => (x, z) => {
  const r = hypot(x, z)
  return r < .003 || r > radius || cos(n * atan2(x, z) - .15) > .91 ? 0xffebbd : pulp
}

function tomato(grow = growFull) {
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

function cucumber(grow = growFull) {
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

function carrot(grow = growFull) {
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

function onion(grow = growFull) {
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

function pepper(grow = growFull) {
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


// Roots are trimmed in the shop. Their eyes, scars and flakes are too
// small to model individually, so bake these into the shared skin.
const fleck = i => {
  const n = sin(318.51 * i + .78) * 48317
  return n - Math.floor(n)
}
function spot(c, x, y, w, h, a, tone) {
  c.fillStyle = tone
  c.beginPath()
  c.ellipse(x, y, w, h, a, 0, PI * 2)
  c.fill()
}
function rootPaint(c, roast, beet) {
  c.fillStyle = roast ? '#593922' : '#fff'
  c.fillRect(0, 0, 384, 192)
  if (roast) {
    // Coal, russet peel and powdery grey ash have different grain sizes.
    // Fade the marks before the UVs converge at the two poles.
    const image = c.createImageData(384, 192)
    if (image) {
      for (let y = 0; y < 192; y++) for (let x = 0; x < 384; x++) {
        const a = x * 2 * PI / 384, i = y * 384 + x, grain = fleck(i) - .5
        const f = sin(14 * a + .43 * y - 3 * cos(6 * a - y * .16)) * sin(.6 * y + 37 * a)
        const fold = sin(a * 5 + y * .11 + 1.2 * sin(a * 8) + f * .32)
        const ash = max(0, .61 * sin(.12 * y - 2 * fold - sin(7 * a)) + .36 * f + .5 * grain)
        const fade = min(1, max(0, (y - 28) / 25), (192 - y) / 24)
        const peel = (30 * fold + 14 * f) * fade
        const soot = 96 * ash * fade + 36 * grain
        image.data.set([60 + peel + soot, 39 + .52 * peel + soot, 25 + .23 * peel + soot, 255], 4 * i)
      }
      c.putImageData(image, 0, 0)
    }
  }
  for (let i = 0; i < 1550; i++) {
    const x = fleck(i) * 384, y = 38 + fleck(i + 38) * 134, r = .25 + fleck(i + 102) ** 4 * 3
    spot(c, x, y, r, r * .66, i, roast ? '#1c14124d' : '#5d3b242e')
  }
  if (beet) {
    for (let i = 0; i < 92; i++) {
      const x = fleck(i + 51) * 384, y = 18 + fleck(i + 101) * 151, len = 2 + fleck(i) * 17
      spot(c, x, y, len, 1, sin(i) * .13, '#31171a5a')
      spot(c, x, y + 1.5, len * .75, 1.1, sin(i) * .13, '#dcb99785')
    }
  } else if (roast) {
    // Split blisters with a narrow burnt edge around the exposed flesh.
    for (let i = 0; i < 24; i++) {
      const x = i ? 8 + 286 * fleck(i + 2) : 3, y = i ? 51 + 109 * fleck(i + 78) : 81
      const scale = i ? .31 + fleck(i + 1) ** 3 : 1.25
      for (const [w, tone] of [[5, '#211711'], [3, '#ae682d'], [1.4, '#fcd782']]) {
        c.beginPath()
        c.moveTo(x, y)
        for (const side of [-1, 1]) for (let j = 0; j <= 16; j++) {
          const k = side < 0 ? j : 16 - j, t = k / 16, span = side * w * sin(PI * t) * (.4 + fleck(i * 30 + k))
          c.lineTo(x + 63 * t * scale, y + (span + sin(k * .57 + i) * 2.3 + t * 18 * sin(i)) * scale)
        }
        c.fillStyle = tone
        c.fill()
      }
    }
  } else for (let i = 0; i < 23; i++) {
    const x = 12 + 360 * fleck(i + 48), y = 45 + 109 * fleck(i), r = 1.3 + fleck(i + 3) * 3.5
    spot(c, x, y - 1, r * 1.35, r * .95, i, '#a8794385')
    spot(c, x, y, r, r * .61, i, '#643a1caa')
    spot(c, x + 1, y + 1, r * .81, r * .43, i, '#cfaa7c')
  }
}

function tuber(roast = false, grow = growFull) {
  const body = grow([
    [-29, 0], [-28.3, 6], [-27, 11], [-25, 15], [-22, 19], [-18, 23], [-14, 26], [-10, 28.6],
    [-6, 30], [-3, 30.5], [0, 30.7], [4, 30.6], [8, 29.8], [12, 28.3], [16, 26.3], [20, 23],
    [23, 19], [25.5, 15], [27.7, 10], [28.5, 6], [29, 0],
  ], 40, (y, r, a) => {
    const x = r * sin(a), z = r * cos(a)
    const patch = sin(.14 * x + 1.1 * sin(.14 * z + .03 * y)) * sin(.18 * y + .14 * x + .91 * cos(.15 * z))
    const pit = sin(11 * a + y * .39) * sin(3 * a - y * .79)
    const bend = .019 * cos(3 * a + .059 * y) + .014 * sin(5 * a - y * .03)
    const skin = roast ? mix(0x8d775e, 0xfff7e6, .58 + .41 * patch + .23 * pit)
      : mix(0x9d6936, 0xe7be81, .6 + .17 * patch + .13 * sin(2 * a + .3) + .13 * pit)
    if (roast) skin.lerp(next.set(0xb9ae9f), max(0, patch + .23 * sin(11 * a) - .45))
    return [y, r * (1 + bend - .043 * max(0, pit - .35)), skin, y * .08, .8 * sin(y * .12)]
  })
  return [body.scale(1.194, 1, 1)]
}
const roastFlesh = (y, z) => {
  const r = hypot(y * 1.07, z)
  return r > .028 ? 0xba7b36 : mix(0xf6d777, 0xffedb2, .55 + .27 * sin(y * 509) * cos(z * 728))
}

function beetroot(grow = growFull) {
  const bulb = grow([
    [-42, 0], [-41, 1.4], [-36, 2], [-30, 3.4], [-27, 5.5], [-24, 10], [-21, 15], [-17, 21],
    [-13, 26], [-8, 31], [-3, 34.5], [2, 36.5], [6, 37.4], [10, 37.2], [14, 36.1], [18, 34],
    [22, 30.7], [25, 27], [27, 23], [28.5, 18], [29, 15], [28, 11], [27.7, 8], [27, 0],
  ], 36, (y, r, a) => {
    const grain = sin(8 * a - y * .032), ring = sin(y * .92 + 1.6 * sin(4 * a))
    const hull = mix(0x431427, 0x9a3147, .4 + .11 * grain + .19 * sin(3 * a + y * .105))
    hull.lerp(next.set(0x8c6546), max(0, .06 - .007 * y + .16 * ring + .14 * grain))
    return [y, r * (1 + .017 * grain + .009 * ring), hull, y < -20 ? -.019 * (y + 20) ** 2 : 0]
  })
  const crown = [-1, 0, 1].map(i => grow([[25, 0], [26, 5], [30, 4.2], [34, 3.4], [49 - 4 * abs(i), 2.7], [50 - 4 * abs(i), 2.3], [50 - 4 * abs(i), 0]], 10,
    (y, r, a) => {
      const stem = mix(i ? 0x741e38 : 0x657122, i ? 0xcf4860 : 0x9b913d, .46 + .39 * sin(4 * a))
      return [y + (y > 42 && i ? i * (.9 + .28 * r * cos(a)) : 0), r, y > 45 - abs(i) * 3 && r <= 2.3 ? 0xf0c58b : stem, i * (.28 * (y - 27) + 5) + .015 * (y - 38) ** 2, i ? 2 : -4]
    }))
  for (const stem of crown) stem.attributes.uv.array.fill(.98)
  return [bulb, ...crown]
}

function leafPaint(c) {
  c.fillStyle = '#a1c77c'
  c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 340; i++) {
    spot(c, fleck(i) * 256, fleck(i + 577) * 256, 4 + 14 * fleck(i + 13), 8, i, i % 2 ? '#b6e07729' : '#2e601015')
  }
  // The veins taper and branch towards the leaf edge.
  function vein(x, y, u, v, width, bend) {
    for (const [dy, tone] of [[1.7, '#42743445'], [0, '#f0f2cae6']]) {
      c.beginPath()
      c.moveTo(x, y + dy - width)
      c.quadraticCurveTo(.58 * x + .42 * u, (y + v) * .5 - width * .62 + bend + dy, u, v + dy)
      c.quadraticCurveTo(.58 * x + .42 * u, (y + v) * .5 + width * .62 + bend + dy, x, y + dy + width)
      c.fillStyle = tone
      c.fill()
    }
  }
  for (const k of [-1, 1]) for (let i = 0; i < 7; i++) {
    const x = 128, y = 234 - i * 29 + 8 * k, u = x + k * (123 - i * 4), v = y - 59 - 12 * sin(i * 1.7 + k)
    vein(x, y, u, v, 3.8 - .35 * i, 12)
    for (let j = 1; j <= 3; j++) {
      const t = j / 5 + .051 * sin(i + 7 * j), a = x + (u - x) * t * (.84 + .16 * t), b = y + (v - y) * t + 24 * t * (1 - t)
      vein(a, b, a + k * (20 + 15 * sin(i + j)), b - 22 - 7 * cos(j - i), .98, -5)
      vein(a, b, a + k * (31 - 7 * cos(i + j)), b + 7 * sin(i * 3), .72, 4)
    }
  }
  c.fillStyle = '#f6f5cd'
  c.beginPath()
  c.moveTo(110, 256)
  c.quadraticCurveTo(125, 150, 128, 8)
  c.quadraticCurveTo(132, 171, 147, 256)
  c.fill()
}

function cabbage(grow = growFull) {
  const heart = grow([[-72, 0], [-71, 17], [-67, 29], [-57, 44], [-32, 63], [0, 70], [33, 63], [53, 46], [69, 27], [73, 13], [74.6, 0]], 28,
    (y, r, a) => [y, r, mix(0xb2c872, 0xf8f7c3, .51 + .28 * sin(3 * a + y * .18))])
  const { uv: heartUV, position } = heart.attributes
  for (let i = 0; i < heartUV.count; i++) {
    if (position.getY(i) > 32) heartUV.setXY(i, .43 + position.getX(i) / 104, .54 + position.getZ(i) / 99)
    else heartUV.setXY(i, .5, .15)
  }
  // Three outer leaves wrap over four tighter leaves. Their margins curl
  // away from the head, with each petiole tucked into the cut stem.
  const leaves = Array.from({ length: 7 }, (_, i) => {
    const outer = i >= 4, offset = outer ? (i - 4) * 2 * PI / 3 + .19 : i * PI / 2 + .75
    const g = new T.PlaneGeometry(2, 2, grow === growFull ? 22 : 6, grow === growFull ? 21 : 5), { position: p, uv } = g.attributes
    for (let j = 0; j < p.count; j++) {
      const t = uv.getY(j), s = 2 * uv.getX(j) - 1, edge = abs(s) ** 5 + t ** 9
      const fold = .45 * sin(13 * s + 11 * t + i) + .55 * cos(8 * s - t * 21 + 3 * i)
      const tip = (outer ? 1.03 : 1.32) + .14 * sin(i * 1.84) - .43 * s ** 4 + edge * .041 * fold
      const latitude = -1.39 + t * (1.39 + tip)
      const a = offset + s * (.44 + .67 * sin(t * 2.35)) + .32 * t + .11 * sin(6 * t + i) + .06 * fold * edge
      const rib = max(0, 1 - 8 * abs(s)) * (1 - t)
      const curl = 2.1 * edge * (1 + fold) + 1.8 * rib + .58 * sin(8 * s + t * 14) + .7 * s
      const r = (outer ? 79 : 74) + curl - 7 * (1 - t) ** 7
      p.setXYZ(j, r * cos(latitude) * sin(a), .934 * r * sin(latitude), 1.021 * r * cos(latitude) * cos(a))
    }
    g.computeVertexNormals()
    const leaf = part(g, (x, y, z) => {
      const light = .39 + .15 * sin(.09 * x + .1 * z) + .18 * cos(.07 * y + .14 * z) + .2 * fleck(i)
      return mix(outer ? 0x77a982 : 0xcada91, 0xfff7d0, light + .25 * max(0, -y / 72))
    })
    return leaf
  })
  return [heart, ...leaves]
}

// Crates use the same profiles, skin colours and trimmings. Sample fewer
// rings around the body and fewer sides on the little stalks.
function growSmall(profile, sides, shape) {
  const steps = sides <= 20 ? 4 : 9
  const rings = profile.length <= steps + 1 ? profile :
    Array.from({ length: steps + 1 }, (_, i) => profile[Math.round(i * (profile.length - 1) / steps)])
  return growFull(rings, sides <= 20 ? 6 : 12, shape)
}

const varieties = {
  aport: grow => apple(false, grow), semerenko: grow => apple(true, grow),
  potato: grow => tuber(false, grow), beet: beetroot, cabbage, onion, carrot,
  cucumber, tomato, mandarin, lemon, pepper,
}

export function shelfCrop(id) {
  return merge(varieties[id](growSmall))
}

export const produce = {
  potato: crop([.074, .058, .062], varieties.potato, null, 'earth'),
  beet: crop([.075, .08, .075], varieties.beet, null, 'beet'),
  cabbage: crop([.158, .148, .158], varieties.cabbage, null, 'leaf'),
  'fire-potato': crop([.074, .058, .062], () => tuber(true), roastFlesh, 'coal'),
  // The first bite reaches below the recessed stem, including its full length.
  semerenko: crop([.077, .072, .077], varieties.semerenko, appleFlesh, 'fruit', .37),
  aport: crop([.077, .072, .077], varieties.aport, appleFlesh, 'fruit', .37),
  mandarin: crop([.068, .05712, .068], varieties.mandarin, citrus(10, .028, 0xffac3e), 'rind'),
  tomato: crop([.074, .06364, .074], varieties.tomato, tomatoFlesh, 'wax'),
  lemon: crop([.06, .094, .06], varieties.lemon, citrus(9, .024, 0xf7df72), 'rind'),
  cucumber: crop([.16, .036, .036], varieties.cucumber, (y, z) => {
    const r = hypot(y, z)
    return r > .014 ? 0x8aba57 : r < .008 + .003 * sin(3 * atan2(y, z)) ? 0xbfce7b : 0xe4efbc
  }, 'fruit'),
  carrot: crop([.17, .036, .036], varieties.carrot, (y, z) => hypot(y, z) < .0062 ? 0xffaa4d : 0xee7623),
  onion: crop([.074, .066, .074], varieties.onion, (x, z) => cos(hypot(x, z) * 1270) > .59 ? 0xd5c598 : 0xfff7df),
  pepper: crop([.08, .102, .08], varieties.pepper, (y, z) => {
    if (abs(z) < .005 && y > .007) return 0xffdda4
    return hypot(y * .66, z) < .025 ? 0x9d2415 : 0xe94826
  }, 'wax'),
}
