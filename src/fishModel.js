import * as T from 'three'
import { gloss, plain } from './foodParts.js'
import { fish } from './fishPlan.js'

// The fish as they come out of the water: a body drawn out along the backbone,
// painted scale by scale, and thin fins. The nose is up, the back is on the
// left and the hand goes round it at the origin.
const { sin, cos, min, max, abs, PI, hypot, floor, sqrt } = Math
const mix = (a, b, f) => a + (b - a) * max(0, min(1, f))
const ease = (v, a, b) => {
  const f = max(0, min(1, (v - a) / (b - a)))
  return f * f * (3 - 2 * f)
}
const noise = (a, b) => {
  const s = sin(a * 127.1 + b * 311.7) * 43758.5453
  return s - floor(s)
}
// Along a list of [place, value], in one smooth curve.
const slope = (list, i) => {
  const [a, p] = list[max(0, i - 1)], [b, q] = list[min(list.length - 1, i + 1)]
  return (q - p) / (b - a)
}
const along = (list, u) => {
  let i = 1
  while (i < list.length - 1 && u > list[i][0]) i++
  const [a, p] = list[i - 1], [b, q] = list[i], l = b - a, t = max(0, min(1, (u - a) / l))
  return p + (q - p) * t * t * (3 - 2 * t) + l * t * (1 - t) * (slope(list, i - 1) * (1 - t) - slope(list, i) * t)
}

// `back` and `belly` are the outline above and below the middle, `wide` half
// the thickness, all in shares of the length. The body ends where the tail fin
// begins, at `end`. A fin is a list of [along, out] from the outline.
const kinds = {
  pike: {
    end: .87, eye: [.135, .3, .0135], gill: .265, mouth: .105,
    back: [[0, 0], [.004, .0085], [.016, .0135], [.05, .0185], [.1, .028], [.2, .048], [.32, .064], [.6, .066], [.74, .05], [.87, .022]],
    belly: [[0, 0], [.004, .0085], [.016, .0145], [.05, .02], [.1, .03], [.2, .046], [.32, .06], [.6, .062], [.74, .044], [.87, .022]],
    wide: [[0, 0], [.004, .013], [.016, .021], [.05, .026], [.12, .032], [.22, .043], [.4, .05], [.62, .046], [.76, .028], [.87, .011]],
    dorsal: [[[.655, 0], [.685, .062], [.735, .085], [.795, .05], [.79, 0]]], anal: [[.67, 0], [.695, .052], [.745, .075], [.8, .045], [.795, 0]],
    tail: [.13, .098, .055], pelvic: .47, pectoral: .275, fin: [0xa3682f, 0x4e3a1c],
    scales: 71, rows: 14, marks(u, v) {
      // Pale oblong spots in uneven rows, and wavy bars on the head and tail.
      const row = floor(v * 13), cell = u * 31 + .5 * (row % 2) + .3 * noise(row, 4), spot = hypot((cell % 1 - .5) * 1.5, (v * 13 % 1 - .5) * 1.25)
      const spots = v > .16 && v < .72 && u > .27 ? ease(.5 - spot + .16 * noise(floor(cell), row), .06, .2) : u <= .27 && v < .6 ? ease(sin(u * 90 + v * 14) + .4 * sin(v * 31), .5, 1) * .6 : 0
      return .8 * spots
    },
    paint(v) {
      const top = [0x2e391c, 0x606b31, 0x9f9f58, 0xebe5cb], f = v < .3 ? [0, 1, v / .3] : v < .62 ? [1, 2, (v - .3) / .32] : [2, 3, (v - .62) / .16]
      return [top[f[0]], top[f[1]], f[2], 0xd2cc8f, .1]
    },
  },
  perch: {
    end: .83, eye: [.125, .34, .021], gill: .28, mouth: .085,
    back: [[0, 0], [.006, .017], [.02, .029], [.06, .051], [.14, .088], [.3, .132], [.42, .134], [.6, .104], [.74, .056], [.83, .036]],
    belly: [[0, 0], [.006, .014], [.02, .026], [.06, .045], [.14, .073], [.3, .102], [.5, .1], [.62, .078], [.74, .042], [.83, .034]],
    wide: [[0, 0], [.006, .015], [.02, .025], [.06, .038], [.16, .057], [.34, .07], [.55, .058], [.72, .03], [.83, .013]],
    dorsal: [[[.27, 0], [.29, .085], [.35, .118], [.43, .1], [.5, .06], [.55, .012], [.55, 0]], [[.57, 0], [.585, .078], [.62, .083], [.7, .04], [.72, 0]]], anal: [[.6, 0], [.615, .07], [.65, .08], [.7, .045], [.71, 0]],
    tail: [.17, .115, .1], pelvic: .33, pectoral: .29, fin: [0xcf5730, 0xa8402a], spiny: 0x71714e,
    paint(v) {
      const top = [0x36421f, 0x7f8840, 0xc0bb73, 0xf3efdc], f = v < .26 ? [0, 1, v / .26] : v < .55 ? [1, 2, (v - .26) / .29] : [2, 3, (v - .55) / .16]
      return [top[f[0]], top[f[1]], f[2], 0x27331b, .13]
    },
    marks(u, v) {
      const bar = u > .27 ? ease(sin((u - .3) * 2 * PI / .092 + .5 * sin(v * 9)), .25, .8) * (1 - ease(v, .52, .74)) : 0
      return .78 * bar
    },
  },
  roach: {
    end: .81, eye: [.105, .42, .024], gill: .235, mouth: .05, iris: 0xd6442a,
    back: [[0, 0], [.006, .018], [.02, .031], [.06, .05], [.13, .078], [.26, .118], [.4, .138], [.55, .112], [.7, .062], [.81, .038]],
    belly: [[0, 0], [.006, .015], [.02, .026], [.06, .042], [.13, .068], [.26, .1], [.42, .118], [.56, .1], [.7, .055], [.81, .036]],
    wide: [[0, 0], [.006, .014], [.02, .023], [.06, .035], [.16, .052], [.34, .062], [.55, .05], [.7, .028], [.81, .013]],
    dorsal: [[[.4, 0], [.415, .118], [.45, .125], [.52, .055], [.53, 0]]], anal: [[.6, 0], [.615, .075], [.65, .07], [.7, .035], [.705, 0]],
    tail: [.19, .125, .06], pelvic: .42, pectoral: .25, fin: [0xc9653c, 0x9d4a2f],
    paint(v) {
      const top = [0x46565a, 0x93a4a5, 0xd9dedb, 0xf4f3ec], f = v < .22 ? [0, 1, v / .22] : v < .45 ? [1, 2, (v - .22) / .23] : [2, 3, (v - .45) / .3]
      return [top[f[0]], top[f[1]], f[2], 0x3c4a4c, .24]
    },
  },
  bream: {
    scales: 53, rows: 19, end: .82, eye: [.095, .42, .019], gill: .215, mouth: .04, iris: 0xc9b98a,
    back: [[0, 0], [.005, .017], [.02, .031], [.05, .049], [.1, .078], [.2, .143], [.36, .205], [.5, .178], [.66, .095], [.82, .04]],
    belly: [[0, 0], [.005, .014], [.02, .026], [.06, .046], [.14, .085], [.28, .133], [.44, .15], [.58, .122], [.7, .07], [.82, .038]],
    wide: [[0, 0], [.005, .013], [.02, .021], [.06, .031], [.16, .046], [.36, .056], [.55, .044], [.7, .025], [.82, .011]],
    dorsal: [[[.44, 0], [.46, .13], [.49, .135], [.56, .055], [.58, 0]]], anal: [[.55, 0], [.565, .095], [.6, .08], [.7, .042], [.78, .03], [.78, 0]],
    tail: [.18, .15, .045], pelvic: .37, pectoral: .23, fin: [0x5d5648, 0x35322c],
    paint(v) {
      const top = [0x4d4327, 0x8d7440, 0xbda065, 0xe5d9b4], f = v < .22 ? [0, 1, v / .22] : v < .5 ? [1, 2, (v - .22) / .28] : [2, 3, (v - .5) / .3]
      return [top[f[0]], top[f[1]], f[2], 0x4d4327, .26]
    },
  },
  ruffe: {
    end: .82, eye: [.13, .3, .033], gill: .3, mouth: .07, iris: 0x8d7aa0,
    back: [[0, 0], [.006, .02], [.02, .034], [.06, .056], [.13, .085], [.28, .118], [.42, .116], [.6, .088], [.74, .05], [.82, .034]],
    belly: [[0, 0], [.006, .018], [.02, .031], [.06, .05], [.14, .076], [.3, .092], [.5, .086], [.62, .068], [.74, .04], [.82, .032]],
    wide: [[0, 0], [.006, .02], [.02, .033], [.06, .048], [.16, .068], [.32, .074], [.55, .058], [.7, .032], [.82, .014]],
    dorsal: [[[.27, 0], [.29, .08], [.36, .112], [.45, .085], [.53, .05], [.56, .07], [.62, .068], [.71, .025], [.72, 0]]], anal: [[.6, 0], [.615, .07], [.65, .065], [.7, .03], [.7, 0]],
    tail: [.18, .1, .11], pelvic: .33, pectoral: .3, fin: [0xb7a377, 0x7d6c48], spiny: 0x8d8055,
    paint(v) {
      const top = [0x4a4628, 0x837a48, 0xb9ad78, 0xefe8d2], f = v < .24 ? [0, 1, v / .24] : v < .55 ? [1, 2, (v - .24) / .31] : [2, 3, (v - .55) / .16]
      return [top[f[0]], top[f[1]], f[2], 0x3a351f, .12]
    },
    marks(u, v) {
      if (v > .61) return 0
      const row = v * 15, x = 46 * u + .5 * (floor(row) % 2), size = noise(floor(x), floor(row))
      if (size < .7) return 0
      const r = hypot(x % 1 - .5, row % 1 - .5)
      return .84 * (1 - ease(r, .08, .5 * size))
    },
  },
}
export const kindOf = { shchuryonok: 'pike', shchuka: 'pike', okun: 'perch', plotva: 'roach', lesch: 'bream', yorsh: 'ruffe' }

const one = new T.Color(), two = new T.Color()
const held = .34
// Fold the pattern at the belly. The two sides meet on the back, so even a
// fish as thin as a pike gets a continuous row of spots. Make it once per kind.
function skin(k) {
  const w = 320, h = 128, pixels = new Uint8ClampedArray(w * h * 4)
  const { rows = 16, scales = 48 } = k
  const base = new T.Color(), marks = new T.Color(), cool = new T.Color(0x87a7a8).convertLinearToSRGB()
  for (let j = 0; j < h; j++) {
    const v = j / (h - 1), [a, b, share, mark, shine] = k.paint(v)
    base.set(a).lerp(two.set(b), min(1, share)).convertLinearToSRGB()
    marks.set(mark).convertLinearToSRGB()
    const edge = k.gill - .3 * (v - .42) ** 2
    const cheek = ease(v, .13, .26) * (1 - ease(v, .77, .92))
    for (let i = 0; i < w; i++) {
      const u = i * k.end / (w - 1), n = noise(i, j) - .5
      // A little waviness breaks up the edge of the bars and spots.
      const much = k.marks?.(u + .002 * sin(v * 61 + u * 26), v + .006 * sin(u * 77)) ?? 0
      one.copy(base).lerp(marks, much)
      let light = 1 + .11 * n
      if (u > edge) {
        // A dark crescent where each scale overlaps its neighbour, then a
        // sliver of reflected light. Fewer scales show on the underside.
        const y = v * rows + .51 * sin((u - .14) * 7) + .1 * sin(u * 21)
        const row = floor(y), across = y - row - .5
        const x = u * scales + .5 * (row & 1) + .09 * noise(row, 3) + .9 * across * across
        const d = x - floor(x), fleck = noise(floor(x), row) - .5
        const scale = .61 * fleck - .65 * ease(d, .66, .98) + .86 * (1 - ease(d, .04, .37))
        light += (shine + .12) * scale * (1 - .72 * ease(v, .54, .86))
        const seam = abs(v - .47 - .025 * sin(8 * u))
        if (seam < .012) light *= 1 - .36 * (1 - seam / .012) * (.65 + .35 * sin(2 * PI * x))
      } else {
        const mouth = u / k.mouth
        if (mouth < 1) {
          const gap = abs(v - .53 - .15 * mouth + .05 * mouth * mouth)
          light *= 1 - .84 * (1 - ease(gap, .008, .024))
          if (hypot((mouth - .56) * .38, v - .36) < .02) light *= .27
        }
        // The inner curve of the gill plate catches a cooler reflection.
        const arc = u - edge + .038 + .017 * cos(8 * v)
        if (abs(arc) < .014) one.lerp(cool, .23 * cheek * (1 - abs(arc) / .014))
      }
      const gill = u - edge
      if (abs(gill) < .02) {
        light *= 1 - .76 * cheek * (1 - ease(abs(gill), .0015, .006))
        light += .38 * cheek * (1 - ease(abs(gill + .008), 0, .008))
      }
      if (u < .012) light *= .74
      one.multiplyScalar(sqrt(max(0, light)))
      const at = (j * w + i) * 4
      pixels[at] = one.r * 255
      pixels[at + 1] = one.g * 255
      pixels[at + 2] = one.b * 255
      pixels[at + 3] = 255
    }
  }
  const map = new T.DataTexture(new Uint8Array(pixels.buffer), w, h)
  map.colorSpace = T.SRGBColorSpace
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  const paint = gloss().clone()
  paint.map = map
  paint.vertexColors = false
  return paint
}
function bodyOf(k, rows, sides, roasted = false) {
  const at = [], colors = [], index = [], uv = []
  for (let i = 0; i <= rows; i++) {
    // Closer together over the head.
    const f = i / rows, u = k.end * (f * .55 + .45 * f * f), top = along(k.back, u), low = along(k.belly, u), wide = along(k.wide, u)
    for (let j = 0; j <= sides; j++) {
      const a = 2 * PI * j / sides, c = cos(a), s = sin(a), side = a > PI ? 2 * PI - a : a
      // Fuller than an ellipse in the middle of the side.
      at.push(-(c > 0 ? top : low) * Math.sign(c) * abs(c) ** .92, held - u, wide * Math.sign(s) * abs(s) ** .8)
      uv.push(roasted ? 0 : u / k.end, roasted ? 0 : side / PI)
      if (roasted) {
        const scale = u > k.gill ? abs(sin(u * 170 + (floor(side * 9) % 2) * PI / 2)) * abs(sin(side * 9 * PI / 2 + .2)) - .4 : -.15
        const [from, to, share, mark, shine] = k.paint(side / PI), much = k.marks(u, side / PI)
        one.set(from).lerp(two.set(to), max(0, min(1, share))).lerp(two.set(mark), max(0, min(1, much)))
        one.multiplyScalar(1 + shine * scale * 1.6 + .07 * (noise(i, side * 7) - .5))
        // The edge of the gill cover, and the line of the mouth.
        const edge = k.gill - .05 * (side / PI - .42) ** 2 * 6
        one.multiplyScalar(1 - .42 * ease(.006 - abs(u - edge), 0, .005) * ease(side, .35, .7) * (1 - ease(side, 2.5, 2.9)))
        if (u < k.mouth) one.multiplyScalar(1 - .6 * ease(.16 - abs(side - 1.75 - .3 * u / k.mouth), 0, .12))
        if (u < .012) one.multiplyScalar(.7)
        colors.push(one.r, one.g, one.b)
      }
      if (i && j < sides) {
        const n = i * (sides + 1) + j, m = n - sides - 1
        index.push(m, m + 1, n, m + 1, n + 1, n)
      }
    }
  }
  const body = new T.BufferGeometry()
  body.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  if (roasted) body.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  body.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  body.setIndex(index)
  body.computeVertexNormals()
  if (body.index.count && body.attributes.normal.getZ(Math.round(rows / 2) * (sides + 1) + 10) < 0) {
    for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]
    body.setIndex(index)
    body.computeVertexNormals()
  }
  // The two edges of the seam along the back are one place.
  const { normal } = body.attributes
  for (let i = 0; i <= rows; i++) {
    const a = i * (sides + 1), b = a + sides, x = normal.getX(a) + normal.getX(b), y = normal.getY(a) + normal.getY(b), l = hypot(x, y) || 1
    for (const n of [a, b]) normal.setXYZ(n, x / l, y / l, 0)
  }
  return body
}
const made = {}
function shape(name) {
  if (made[name]) return made[name]
  const k = kinds[name], body = bodyOf(k, name === 'pike' ? 116 : 78, 36), fins = { at: [], colors: [], normals: [], index: [] }
  // A fan of thin rays from a root line to an edge. Between the rays it is paler.
  function fin(roots, tips, normal, dark = k.fin[1], light = k.fin[0]) {
    const first = fins.at.length / 3, n = roots.length
    roots.forEach((r, i) => {
      const tip = tips[i], web = i % 2, tone = .85 + .28 * noise(i, n)
      // Rays fan out from a darker base. The membrane between them thins out
      // before the last few millimetres, leaving a narrow, darker edge.
      for (const [j, t] of [0, .51, .9, 1].entries()) {
        const x = mix(r[0], tip[0], t), y = mix(r[1], tip[1], t), z = mix(r[2] ?? 0, tip[2] ?? 0, t)
        fins.at.push(-x, held - y, z)
        fins.normals.push(normal[0] + .15 * web, .12 * sin(i * 1.4), normal[2])
        const spot = j === 1 && (k === kinds.pike || k === kinds.ruffe) && noise(i * .19, n) > .69
        one.set(dark).lerp(two.set(light), j === 3 ? .38 : sqrt(t))
        one.multiplyScalar(tone * (spot ? .45 : web ? .74 : 1.18))
        fins.colors.push(one.r, one.g, one.b)
        if (i < n - 1 && j < 3) {
          const a = first + 4 * i + j
          fins.index.push(a, a + 1, a + 4, a + 1, a + 5, a + 4)
        }
      }
    })
  }
  const upright = (points, line, way, dark, light) => {
    const from = points[0][0], to = points.at(-1)[0], roots = [], tips = [], n = Math.round((to - from) * 130) * 2 + 9
    for (let i = 0; i < n; i++) {
      const u = mix(from, to, i / (n - 1)), out = along(line, u)
      let j = 1
      while (j < points.length - 1 && u > points[j][0]) j++
      const [a, p] = points[j - 1], [b, q] = points[j], h = mix(p, q, b === a ? 1 : (u - a) / (b - a)) * (i % 2 ? k.spiny && way > 0 ? .93 : .977 : 1)
      roots.push([way * (out - .006), u])
      // The rays lean back.
      tips.push([way * (out + h), u + .35 * h])
    }
    fin(roots, tips, [0, 0, 1], dark, light)
  }
  k.dorsal.forEach((points, i) => upright(points, k.back, 1, k.spiny && !i ? k.spiny : k.fin[1], k.spiny && !i ? 0xa9a67c : k.spiny ? 0xb9b27c : k.fin[0]))
  upright(k.anal, k.belly, -1)
  // The tail: two lobes and a notch.
  const [long, tall, notch] = k.tail, root = along(k.back, k.end), roots = [], tips = []
  for (let i = 0; i <= 34; i++) {
    const v = i / 17 - 1
    roots.push([root * .95 * v, k.end - .012])
    tips.push([tall * v, k.end + notch + (long - notch) * abs(v) ** 1.35 - (abs(v) > .93 ? .012 : 0)])
  }
  fin(roots, tips, [0, 0, 1])
  // A pair under the belly and a pair behind the gills.
  for (const side of [-1, 1]) for (const [u, high, size, out] of [[k.pelvic, -.86, .085, .35], [k.pectoral, -.42, .08, .55]]) {
    const low = along(k.belly, u), wide = along(k.wide, u) * (high < -.8 ? .45 : .93), a = [], b = []
    for (let i = 0; i <= 10; i++) {
      const f = i / 10
      a.push([low * high - .003 * f, u + .02 * f, side * wide])
      b.push([low * high - size * (.35 + .5 * sin(2.2 * f)) * (high < -.8 ? 1 : .6), u + size * (1.15 - .75 * f), side * (wide + size * out)])
    }
    fin(a, b, [-.5, 0, side * .85])
  }
  const thin = new T.BufferGeometry()
  thin.setAttribute('position', new T.Float32BufferAttribute(fins.at, 3))
  thin.setAttribute('normal', new T.Float32BufferAttribute(fins.normals, 3))
  thin.setAttribute('color', new T.Float32BufferAttribute(fins.colors, 3))
  thin.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(fins.at.length / 3 * 2), 2))
  thin.setIndex(fins.index)

  // A low clear dome over a round pupil, with spokes in the iris and
  // a dark outer rim. Each ring has the same colour on both sides.
  const [u, high, r] = k.eye, eyes = new T.BufferGeometry(), places = [], turns = [], shades = [], links = []
  const seat = along(k.wide, u) * (1 - high * high) ** .4, iris = k.iris ?? 0xd9b04c
  const rings = [[0, .45, 0x090e12], [.49, .38, 0x091012], [.53, .36, 0xe8d48c], [.6, .33, iris],
    [.8, .25, iris], [.9, .18, 0xb1a475], [.95, .13, 0x30281d], [1.1, -.16, 0x423f35], [1, -.36, 0x181816]]
  const steps = 21
  for (const side of [-1, 1]) {
    const first = places.length / 3
    for (const [j, [d, depth, color]] of rings.entries()) {
      for (let i = 0; i < steps; i++) {
        const a = 2 * PI * i / steps, x = cos(a) * d, y = sin(a) * d * side
        places.push(-along(k.back, u) * high + x * r, held - u + y * r, side * (seat + r * (depth + .19 * x - .2 * y)))
        turns.push(x * .84 - .19, y * .84 + .2, side * (1 - .7 * d * d))
        one.set(color).multiplyScalar(j === 4 || j === 3 ? .46 + .94 * noise(i, j) : 1)
        if (j === 1 && i === (side < 0 ? 13 : 8)) one.lerp(two.set(0xe6eff3), .5)
        shades.push(one.r, one.g, one.b)
        if (!j) continue
        const prev = first + (j - 1) * steps, m = prev + i, n = prev + (i + 1) % steps
        links.push(m, m + steps, n + steps)
        if (j > 1) links.push(m, n + steps, n)
      }
    }
  }
  eyes.setAttribute('position', new T.Float32BufferAttribute(places, 3))
  eyes.setAttribute('normal', new T.Float32BufferAttribute(turns, 3))
  eyes.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  eyes.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(places.length / 3 * 2), 2))
  eyes.setIndex(links)
  return made[name] = { body, skin: skin(k), thin, eyes, half: [along(k.back, held), along(k.belly, held), along(k.wide, held)] }
}

// A small one for the campfire, cleaned and without its fins, with its middle
// at the origin and three cuts across each side.
export function roastBody(long) {
  const body = bodyOf(kinds.perch, 38, 22, true).toNonIndexed(), { position: p, color: c } = body.attributes
  body.translate(0, .5 * kinds.perch.end - held, 0)
  for (let i = 0; i < p.count; i++) {
    if ([-.12, .02, .16].some(y => abs(p.getY(i) + p.getX(i) * .5 - y) < .014) && abs(p.getZ(i)) > .03) c.setXYZ(i, .82, .66, .52)
    else c.setXYZ(i, c.getX(i) * .9, c.getY(i) * .86, c.getZ(i) * .8)
  }
  return body.scale(long, long, long)
}

// Wet, so it shines a little. `hold` is how thick it is on the side of the wrist.
export function fishModel(id) {
  const { long } = fish[id], { body, skin, thin, eyes, half } = shape(kindOf[id]), group = new T.Group(), whole = new T.Group()
  whole.add(new T.Mesh(body, skin), new T.Mesh(thin, plain()), new T.Mesh(eyes, gloss()))
  // Fins fold away under the fingers.
  whole.children[1].userData.soft = true
  whole.scale.setScalar(long)
  // The middle of the body is in the middle of the hand.
  const [back, belly, wide] = half.map(v => v * long)
  whole.position.x = (back - belly) / 2
  // A small one is held further back, or the mitten would hide all of it.
  const nose = max(.088, held * long)
  whole.position.y = nose - held * long
  group.add(whole)
  return { group, hold: ['fish', max(.012, wide)], lips: new T.Vector3(0, nose, 0), show() {} }
}
