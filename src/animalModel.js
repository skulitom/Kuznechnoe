import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { indexedNormals } from './meshNormals.js'

// The squirrel, the hedgehog, the hare, the elk and the cow. Each is one skin over a few
// bones, drawn standing on all fours and facing south (+z). Measures in metres.
const { PI, abs, cos, floor, hypot, max, min, sin, sqrt } = Math
const mix = (a, b, t) => a + (b - a) * t
const smooth = t => t * t * (3 - 2 * t)
const clamp01 = t => max(0, min(1, t))
export const grain = (a, b, c = 0) => {
  const v = sin(a * 91.7 + b * 47.3 + c * 23.9) * 43758.5453
  return v - floor(v)
}

// Every animal has the same bones: the spine from the hips to the head, two ears, five in
// the tail and three in each leg. Some have a lower jaw as well.
export const boneNames = ['hips', 'waist', 'chest', 'neck', 'head', 'earL', 'earR', 'tail0', 'tail1', 'tail2', 'tail3', 'tail4',
  ...['frontL', 'frontR', 'hindL', 'hindR'].flatMap(leg => [leg + 0, leg + 1, leg + 2]), 'jaw']
export const boneOf = Object.fromEntries(boneNames.map((name, i) => [name, i]))
export const legNames = ['frontL', 'frontR', 'hindL', 'hindR']

const paint = new T.Color()
const tints = new Map()
function linear(hex) {
  if (!tints.has(hex)) tints.set(hex, paint.set(hex).toArray())
  return tints.get(hex)
}
export function blend(a, b, t) {
  const from = linear(a), to = linear(b), k = clamp01(t)
  paint.r = mix(from[0], to[0], k)
  paint.g = mix(from[1], to[1], k)
  paint.b = mix(from[2], to[2], k)
  return paint.getHex()
}

// How far a point is from the piece between two joints.
function distance(x, y, z, [a, b]) {
  const u = b[0] - a[0], v = b[1] - a[1], w = b[2] - a[2]
  const t = clamp01(((x - a[0]) * u + (y - a[1]) * v + (z - a[2]) * w) / (u * u + v * v + w * w || 1))
  return hypot(a[0] + t * u - x, a[1] + t * v - y, a[2] + t * w - z)
}

// Puts a skin together from its parts. A part goes with one bone, or bends with several.
// An animal is shaped when somebody first comes near it, in the middle of a walk. So the parts
// wait for `finish`, which shapes them with many pauses, and no lists are made for every single one
// of the thousands of corners.
export function sculpture(rest, unit, sameShape) {
  // For another coat on the same body only the colours change. Paint
  // them in the same order that finish would join the parts.
  const colours = sameShape && new Float32Array(3 * sameShape.attributes.position.count)
  let painted = 0
  const parts = [], later = shape => (...what) => void parts.push(() => shape(...what))
  // `held` tells how firmly a corner stays with the first of the bones.
  function* add(position, colour, index, bones, soft = 1, held) {
    const count = position.length / 3
    if (colours) {
      for (let i = 0; i < count; i++) {
        const tint = typeof colour === 'function' ? colour(i, [position[3 * i], position[3 * i + 1], position[3 * i + 2]]) : colour
        colours.set(linear(tint), painted)
        painted += 3
        if (i % 500 === 499) yield
      }
      return
    }
    const g = new T.BufferGeometry(), skinIndex = new Float32Array(4 * count), skinWeight = new Float32Array(4 * count), rgb = new Float32Array(3 * count)
    // The bones that a corner goes with, the closest first, and how strongly each one pulls.
    const ids = [bones].flat().map(name => boneOf[name]), most = min(4, ids.length), near = [...ids], pull = ids.map(() => 1)
    for (let i = 0; i < count; i++) {
      const x = position[3 * i], y = position[3 * i + 1], z = position[3 * i + 2], firm = most > 1 && held ? held(i) : 0
      for (let n = 0; most > 1 && n < ids.length; n++) {
        const w = (distance(x, y, z, rest.pieces[ids[n]]) / unit + .02) ** (-6 * soft)
        let k = n
        for (; k > 0 && pull[k - 1] < w; k--) {
          near[k] = near[k - 1]
          pull[k] = pull[k - 1]
        }
        near[k] = ids[n]
        pull[k] = w
      }
      let sum = 0
      for (let k = 0; k < most; k++) sum += pull[k]
      if (firm) {
        if (near.indexOf(ids[0]) >= most) {
          near[most - 1] = ids[0]
          pull[most - 1] = 0
        }
        let all = 0
        for (let k = 0; k < most; k++) all += pull[k] = pull[k] / sum * (1 - firm) + (near[k] === ids[0] ? firm : 0)
        sum = all
      }
      for (let k = 0; k < most; k++) {
        skinIndex[4 * i + k] = near[k]
        skinWeight[4 * i + k] = pull[k] / sum
      }
      const tint = linear(typeof colour === 'function' ? colour(i, [x, y, z]) : colour)
      for (let k = 0; k < 3; k++) rgb[3 * i + k] = tint[k]
      if (i % 500 === 499) yield
    }
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    g.setAttribute('color', new T.BufferAttribute(rgb, 3))
    g.setAttribute('skinIndex', new T.BufferAttribute(skinIndex, 4))
    g.setAttribute('skinWeight', new T.BufferAttribute(skinWeight, 4))
    g.setIndex(index)
    indexedNormals(g)
    return g
  }
  // A smooth tube through rings [x, y, z, half width, up, down]. `coat(s, up, side, p)` gives the
  // colour: s counts the rings, up is 1 on the back and -1 on the belly.
  function tube(rings, bones, coat, { sides = 16, steps = 3, soft, round = 2, root = 0 } = {}) {
    const curve = new T.CatmullRomCurve3(rings.map(([x, y, z]) => new T.Vector3(x, y, z)), false, 'catmullrom', .5), last = rings.length - 1, rows = last * steps
    const position = [], tint = [], index = [], X = new T.Vector3(), Y = new T.Vector3(), D = new T.Vector3()
    const at = (k, s) => {
      const i = min(last - 1, floor(s)), t = s - i, [a, b, c, d] = [rings[max(0, i - 1)][k], rings[i][k], rings[i + 1][k], rings[min(last, i + 2)][k]]
      // Rounded between the rings, yet never outside them.
      return max(min(b, c), min(max(b, c), .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    }
    for (let i = 0; i <= rows; i++) {
      const s = i / steps, p = curve.getPoint(s / last)
      curve.getTangent(s / last, D)
      X.set(1, 0, 0).addScaledVector(D, -D.x).normalize()
      Y.crossVectors(D, X).normalize()
      const w = at(3, s), high = at(4, s), low = at(5, s)
      for (let j = 0; j < sides; j++) {
        const a = 2 * PI * j / sides, up = cos(a), side = sin(a), u = Math.sign(side) * abs(side) ** (2 / round) * w, v = Math.sign(up) * abs(up) ** (2 / round) * (up > 0 ? high : low)
        const q = [p.x + X.x * u + Y.x * v, p.y + X.y * u + Y.y * v, p.z + X.z * u + Y.z * v]
        position.push(q[0], q[1], q[2])
        tint.push(coat(s, up, side, q))
      }
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < sides; j++) {
      const a = i * sides + j, b = i * sides + (j + 1) % sides
      index.push(a, a + sides, b, b, a + sides, b + sides)
    }
    for (const [first, flip] of [[0, true], [rows * sides, false]]) for (let j = 1; j < sides - 1; j++) index.push(first, ...(flip ? [first + j, first + j + 1] : [first + j + 1, first + j]))
    return add(position, i => tint[i], index, bones, soft, root ? i => clamp01(root - floor(i / sides) / steps) : undefined)
  }
  function ball([x, y, z], [w, h, l], bones, colour, detail = 10, turn = [0, 0, 0]) {
    const g = new T.SphereGeometry(1, detail, Math.ceil(detail * .7)).scale(w, h, l).rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]).translate(x, y, z)
    return add([...g.attributes.position.array], colour, [...g.index.array], bones)
  }
  // Hairs, spines and whiskers: thin blades [root, tip, width, colour at the root, at the tip].
  function blades(rows, bones) {
    const position = [], tint = [], index = [], way = new T.Vector3(), across = new T.Vector3(), up = new T.Vector3()
    for (const [a, b, wide, from, to, out] of rows) {
      const n = position.length / 3
      way.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      if (out) up.set(out[0], out[1], out[2])
      else up.set(0, 1, 0)
      across.crossVectors(way, up).normalize()
      if (!across.lengthSq()) across.set(1, 0, 0)
      const x = across.x * wide, y = across.y * wide, z = across.z * wide, u = mix(a[0], b[0], .55), v = mix(a[1], b[1], .55), w = mix(a[2], b[2], .55), amid = blend(from, to, .6)
      position.push(a[0] - x, a[1] - y, a[2] - z, a[0] + x, a[1] + y, a[2] + z, u - x * .8, v - y * .8, w - z * .8, u + x * .8, v + y * .8, w + z * .8, b[0], b[1], b[2])
      tint.push(from, from, amid, amid, to)
      index.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 2, n + 3, n + 4)
    }
    return add(position, i => tint[i], index, bones)
  }
  function* finish() {
    for (let i = 0; i < parts.length; i++) {
      parts[i] = yield* parts[i]()
      yield
    }
    const whole = colours ? new T.BufferGeometry() : mergeGeometries(parts)
    if (colours) {
      if (painted !== colours.length) throw new Error('The coat does not fit the body')
      whole.setIndex(sameShape.index)
      // After the first draw these attributes are no longer enumerable.
      for (const name of Object.getOwnPropertyNames(sameShape.attributes)) whole.setAttribute(name, sameShape.attributes[name])
      whole.setAttribute('color', new T.BufferAttribute(colours, 3))
    }
    whole.userData.rest = rest
    return whole
  }
  return { add: later(add), tube: later(tube), ball: later(ball), blades: later(blades), finish }
}
// All of it at once.
export function shaped(steps) {
  while (true) {
    const { done, value } = steps.next()
    if (done) return value
  }
}

// `spine` has six joints as [y, z], from the hips to the nose, `tail` six more and each leg
// four: the shoulder or the hip, the elbow or the knee, the wrist or the hock, and the toes.
// `wings` names the bone of the spine that the ears hang from, if they are wings.
export function skeleton({ spine, tail, front, hind, ears, jaw, wings }) {
  const pieces = [], joint = ([y, z]) => [0, y, z], flip = ([x, y, z]) => [-x, y, z]
  for (let i = 0; i < 5; i++) pieces.push([joint(spine[i]), joint(spine[i + 1])])
  pieces.push(ears, ears.map(flip))
  for (let i = 0; i < 5; i++) pieces.push([joint(tail[i]), joint(tail[i + 1])])
  const legs = [front, front.map(flip), hind, hind.map(flip)]
  for (const leg of legs) for (let i = 0; i < 3; i++) pieces.push([leg[i], leg[i + 1]])
  if (jaw) pieces.push(jaw.map(joint))
  return { pieces, legs, spine: spine.map(joint), tail: tail.map(joint), ears: [ears[0], flip(ears[0])], ...(jaw && { jaw: joint(jaw[0]) }), wings }
}
export const spineBones = ['hips', 'waist', 'chest', 'neck', 'head']
export const both = make => [make(1, 'L'), make(-1, 'R')]
export const ring = ([y, z, w, up, down]) => [0, y, z, w, up, down ?? up]

// A leg through its joints. `thick` has [width, depth] at the shoulder, above and below each
// joint and at the foot.
export function limb(s, rest, name, thick, coat, options) {
  const n = legNames.indexOf(name), [a, b, c, d] = rest.legs[n], along = (p, q, t) => p.map((v, k) => mix(v, q[k], t))
  const spots = [along(a, b, -.3), a, along(a, b, .5), b, along(b, c, .5), along(b, c, .92), along(c, d, .3), along(c, d, .95)]
  // The first ring is hidden inside the body and stays there.
  const rings = spots.map((p, i) => i ? [...p, thick[i - 1][0] * (i > 1 ? 1 : .8), thick[i - 1][1], thick[i - 1][1]] : [...p, thick[0][0] * .2, thick[0][1] * .4, thick[0][1] * .4])
  s.tube(rings, [n < 2 ? 'chest' : 'hips', name + 0, name + 1, name + 2], (t, ...more) => coat(max(0, t - 1), ...more), { sides: 12, steps: 2, root: 2, ...options })
}

const squirrelRest = skeleton({
  spine: [[.069, -.052], [.09, -.018], [.08, .02], [.086, .036], [.0985, .048], [.0915, .1]],
  tail: [[.068, -.078], [.073, -.115], [.079, -.155], [.085, -.195], [.09, -.235], [.093, -.27]],
  front: [[.018, .066, .03], [.024, .042, .015], [.021, .014, .03], [.021, .004, .042]],
  hind: [[.021, .066, -.046], [.034, .045, -.01], [.031, .013, -.058], [.033, .004, -.016]],
  ears: [[.0145, .1175, .056], [.0195, .146, .05]],
})
// In winter it is grey and wears long tufts on its ears.
function squirrel(winter) {
  const rest = squirrelRest, s = sculpture(rest, .06), back = winter ? 0x776a62 : 0x92441c, flank = winter ? 0x8f7d72 : 0xad5a28, white = 0xf1ebdf, tail = winter ? 0x6b5148 : 0x86391a, red = winter ? 0x9c6b4e : 0xb5622d
  const coat = (t, up, side) => t > 11.4 ? 0x4c2c20 : up < -.42 && t > 1.5 ? white : t > 7.4 && up < -.05 ? blend(white, flank, (up + .4) * 2) : up > .5 ? back : flank
  s.tube([
    [.06, -.082, .006, .006], [.062, -.074, .025, .023, .023], [.069, -.054, .0375, .036, .035], [.08, -.03, .0375, .0365, .0385], [.0845, -.008, .034, .033, .037], [.081, .012, .031, .0295, .034],
    [.0815, .027, .028, .0255, .031], [.089, .038, .0255, .023, .026], [.0985, .048, .0265, .024, .0225], [.1025, .062, .027, .023, .0215], [.0995, .0775, .0212, .0175, .0165], [.0935, .09, .0122, .0106, .0106], [.0915, .0975, .0052, .0056, .0054],
  ].map(ring), spineBones, coat, { sides: 20 })
  both((x, k) => {
    limb(s, rest, 'front' + k, [[.012, .015], [.01, .0125], [.0072, .0082], [.0058, .0062], [.0046, .005], [.0052, .0045], [.0045, .0034]], (t, up, side) => t > 4.4 ? red : x * side < -.45 && t < 3 ? white : flank)
    limb(s, rest, 'hind' + k, [[.019, .028], [.0185, .025], [.0125, .015], [.0078, .0095], [.0056, .0068], [.0062, .0045], [.0062, .0034]], (t, up, side) => t > 4.6 ? red : x * side < -.6 && t < 3 ? white : flank)
    // Long toes with claws.
    for (const [leg, toe] of [['front', .012], ['hind', .014]]) {
      const d = rest.legs[legNames.indexOf(leg + k)][3]
      for (let i = -1.5; i <= 1.5; i++) {
        const a = .2 * i, from = [d[0] + .0028 * i, .0045, d[2] - .003], to = [d[0] + .0028 * i + sin(a) * toe, .0025, d[2] - .003 + cos(a) * toe]
        s.tube([[...from, .0019, .0019, .0019], [...to, .0014, .0014, .0014]], leg + k + 2, () => red, { sides: 5, steps: 1 })
        s.blades([[to, [to[0] + sin(a) * .004, .0008, to[2] + cos(a) * .0045], .0007, 0x2b211b, 0x1c1512]], leg + k + 2)
      }
    }
    // An ear like a little spoon, and its tuft.
    const [a, b] = rest.pieces[boneOf['ear' + k]], at = t => a.map((v, i) => mix(v, b[i], t))
    s.tube([[...at(0), .0085, .0042, .0042], [...at(.35), .0108, .0034, .0034], [...at(.72), .0078, .0024, .0024], [...at(1.02), .0014, .001, .001]], 'ear' + k, (t, up) => up < -.3 ? 0xc79a80 : back, { sides: 9, steps: 2 })
    const tuft = winter ? .034 : .015
    s.blades(Array.from({ length: 11 }, (_, i) => {
      const u = grain(i, 3), p = at(.55 + .4 * u), q = (grain(i, 7) - .5) * .5
      return [p, [p[0] + x * .003 + q * tuft * .5, p[1] + tuft * (.65 + .45 * grain(i, 9)), p[2] - tuft * (.12 + .25 * grain(i, 5))], .0011, back, winter ? 0x3b2c27 : 0x5f2a14, [0, 0, 1]]
    }), 'ear' + k)
    s.ball([x * .0244, .106, .0668], [.0034, .0062, .0062], 'head', (_, p) => hypot(p[1] - .106, p[2] - .0668) > .0051 ? 0xe8d9c4 : 0x0d0908, 12, [0, -.24 * x, 0])
    s.ball([x * .0268, .1081, .0688], [.001, .0013, .0013], 'head', 0xffffff, 5)
    s.blades(Array.from({ length: 5 }, (_, i) => [[x * .0085, .0915 - .0012 * (i % 3), .089 - .002 * i], [x * (.034 + .004 * i), .09 + .006 * (i - 2), .084 - .005 * i], .00022, 0x2a1a14, 0x2a1a14]), 'head')
  })
  s.ball([0, .0942, .0998], [.0032, .0025, .0022], 'head', 0x33201b, 7)
  // The tail: a soft core and hair standing out to both sides.
  const bones = ['tail0', 'tail1', 'tail2', 'tail3', 'tail4'], line = rest.tail, core = [.01, .017, .022, .023, .02, .007]
  s.tube([[0, .067, -.07, .008, .008, .008], ...line.map((p, i) => [...p, core[i], core[i] * .62, core[i] * .62])], ['hips', ...bones], (t, up) => blend(tail, back, .25 + .25 * up), { sides: 10, steps: 2 })
  const hair = []
  for (let i = 0; i < 760; i++) {
    const t = (i + grain(i, 1)) / 760 * 4.98, k = min(4, floor(t)), f = t - k, p = [0, 1, 2].map(n => mix(line[k][n], line[k + 1][n], f)), a = 2 * PI * grain(i, 2), r = mix(core[k], core[k + 1], f)
    const flat = [cos(a), .55 * sin(a)], long = mix(.022, .043, smooth(clamp01(t / 1.9))) * (.75 + .5 * grain(i, 4)) * (1 - .25 * clamp01(t - 4))
    const from = [p[0] + flat[0] * r * .7, p[1] + flat[1] * r * .7, p[2]]
    hair.push([from, [from[0] + flat[0] * long * .72, from[1] + flat[1] * long * .8, from[2] - long * .8], .0016, blend(tail, 0x3c1a10, .3 * grain(i, 6)), winter ? 0xb7a89c : blend(0xc26a34, 0xe0a06a, grain(i, 8)), [flat[1], -flat[0], .001]])
  }
  s.blades(hair, bones)
  return s.finish()
}

const hedgehogRest = skeleton({
  spine: [[.06, -.065], [.068, -.015], [.064, .035], [.056, .06], [.05, .078], [.039, .13]],
  tail: [[.045, -.105], [.043, -.11], [.041, -.114], [.039, -.118], [.037, -.121], [.036, -.124]],
  front: [[.034, .042, .045], [.038, .03, .035], [.037, .014, .046], [.037, .004, .056]],
  hind: [[.036, .042, -.055], [.041, .031, -.04], [.038, .013, -.06], [.039, .004, -.043]],
  ears: [[.021, .067, .083], [.027, .079, .08]],
})
function hedgehog() {
  const rest = hedgehogRest, s = sculpture(rest, .06), fur = 0x8d7457, pale = 0xb59c7b
  const dome = [[.045, -.112, .01, .01, .01], [.05, -.1, .044, .038, .03], [.055, -.068, .066, .058, .036], [.057, -.022, .074, .068, .038], [.056, .022, .068, .062, .037], [.053, .055, .05, .043, .032]]
  s.tube([...dome, [.049, .078, .0335, .03, .025], [.045, .096, .0225, .021, .0185], [.041, .115, .0115, .011, .0105], [.0395, .1275, .0066, .006, .006]].map(ring), spineBones,
    (t, up) => t > 5.3 ? blend(pale, 0x5c4632, clamp01((t - 6.6) / 2) + .15 * up) : up > -.1 ? 0x4a3a2b : fur, { sides: 20 })
  s.ball([0, .0412, .1315], [.0062, .0056, .0056], 'head', 0x17110f, 9)
  s.ball([.0016, .0446, .1345], [.0012, .001, .001], 'head', 0xcfd3d6, 5)
  both((x, k) => {
    limb(s, rest, 'front' + k, [[.012, .013], [.011, .012], [.009, .0095], [.0078, .008], [.007, .0072], [.0072, .006], [.0072, .0045]], () => 0x6c5540)
    limb(s, rest, 'hind' + k, [[.015, .017], [.014, .016], [.0105, .012], [.0085, .009], [.0072, .0076], [.0076, .006], [.0078, .0045]], () => 0x6c5540)
    for (const leg of ['front', 'hind']) {
      const d = rest.legs[legNames.indexOf(leg + k)][3]
      s.blades([-1, 0, 1].map(i => [[d[0] + .0042 * i, .004, d[2] - .002], [d[0] + .0056 * i, .0012, d[2] + .0085], .0016, 0x5d4a39, 0x2a211b]), leg + k + 2)
    }
    s.ball([x * .024, .071, .083], [.0095, .0105, .0036], 'ear' + k, (_, p) => p[2] > .0835 ? 0x7c6353 : 0x9a8063, 9, [0, .5 * x, -.35 * x])
    s.ball([x * .0186, .0545, .1015], [.0028, .0036, .0036], 'head', 0x0c0908, 9)
    s.ball([x * .0205, .0558, .1027], [.0008, .0009, .0009], 'head', 0xffffff, 5)
    // The skirt of coarse hair between the spines and the feet.
    s.blades(Array.from({ length: 70 }, (_, i) => {
      const t = i / 70, z = mix(-.09, .06, t), w = .064 * sqrt(max(.05, 1 - ((z + .018) / .098) ** 2)), p = [x * w, .043 + .01 * grain(i, 3), z]
      return [p, [x * (w + .006 * grain(i, 4)), .017 + .009 * grain(i, 5), z - .006], .0026, fur, pale, [1, 0, 0]]
    }), ['hips', 'waist', 'chest'])
  })
  // The spines: dark at the root, cream in the middle and dark at the tip.
  const position = [], tint = [], index = [], rows = 1150, n = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3()
  const rings = [[0, 1, 0x4b3a2a], [.45, 1, 0xd8c7a6], [.72, .8, 0x57432f]]
  for (let i = 0; i < rows; i++) {
    const t = (i + .5) / rows, z = mix(-.106, .067, t ** .95), a = (i * 2.39996 % (2 * PI)) / (2 * PI) * 3.5 - 1.75
    // One in seven stands on the round of the rump.
    const k = i % 7 ? 1 + 4 * clamp01((z + .1) / .155) : sqrt(grain(i, 8)), j = min(4, floor(k)), f = k - j, at = c => mix(dome[j][c], dome[j + 1][c], f), w = at(2), h = a > -PI / 2 && a < PI / 2 ? at(3) : at(4)
    const p = [sin(a) * w * .97, at(0) + cos(a) * h * .97, i % 7 ? z : at(1)]
    n.set(sin(a) / max(.02, w), cos(a) / max(.02, h), i % 7 ? (z + .02) * 95 * (z > 0 ? 1 : 1.4) : -55 + 30 * k).normalize()
    n.x += .55 * (grain(i, 1) - .5)
    n.z += -.42 + .5 * (grain(i, 2) - .5)
    n.y += .16
    n.normalize()
    u.set(n.y, -n.x, .2).cross(n).normalize()
    v.crossVectors(n, u)
    const long = .021 * (.8 + .4 * grain(i, 3)) * min(1, .55 + 3 * abs(z - .072) * 6), first = position.length / 3, wide = .00125
    for (const [f, r, c] of rings) for (let e = 0; e < 3; e++) {
      const q = e * 2 * PI / 3, C = cos(q), S = sin(q)
      position.push(p[0] + n.x * long * f + (u.x * C + v.x * S) * wide * r, p[1] + n.y * long * f + (u.y * C + v.y * S) * wide * r, p[2] + n.z * long * f + (u.z * C + v.z * S) * wide * r)
      tint.push(c)
    }
    position.push(p[0] + n.x * long, p[1] + n.y * long, p[2] + n.z * long)
    tint.push(0xe6dac0)
    for (let row = 0; row < 2; row++) for (let e = 0; e < 3; e++) {
      const q = first + row * 3 + e, w2 = first + row * 3 + (e + 1) % 3
      index.push(q, w2, q + 3, w2, w2 + 3, q + 3)
    }
    for (let e = 0; e < 3; e++) index.push(first + 6 + e, first + 6 + (e + 1) % 3, first + 9)
  }
  s.add(position, i => tint[i], index, ['hips', 'waist', 'chest'])
  return s.finish()
}

const hareRest = skeleton({
  spine: [[.245, -.13], [.262, -.03], [.232, .085], [.25, .142], [.314, .176], [.292, .286]],
  tail: [[.225, -.215], [.228, -.225], [.231, -.235], [.233, -.245], [.235, -.255], [.236, -.262]],
  front: [[.036, .2, .1], [.047, .135, .062], [.043, .05, .094], [.043, .009, .112]],
  hind: [[.046, .215, -.115], [.07, .148, -.03], [.062, .055, -.18], [.064, .01, -.06]],
  ears: [[.019, .35, .168], [.034, .462, .14]],
})
// The mountain hare turns white in winter, all but the tips of its ears.
function hare(winter) {
  const rest = hareRest, s = sculpture(rest, .16), back = winter ? 0xe9ebec : 0x7a5f44, flank = winter ? 0xf2f3f3 : 0x977a59, white = winter ? 0xf7f8f8 : 0xe7ddcb, face = winter ? 0xeceded : 0x8a6d4e
  const coat = (t, up, side, p) => up < -.55 && t > 1.2 ? white : t > 7.6 ? up < -.35 ? white : blend(face, back, up * .5 + .2 * grain(floor(p[2] * 90), floor(p[1] * 90))) : t < 1.5 && up < .2 ? white
    : blend(up > .35 ? back : flank, winter ? 0xdfe2e4 : 0x4f3b2a, .5 * grain(floor(p[0] * 110), floor(p[1] * 110), floor(p[2] * 80)) * clamp01(.6 + up))
  s.tube([
    [.198, -.232, .014, .014], [.212, -.21, .052, .048, .054], [.23, -.155, .08, .076, .086], [.242, -.08, .083, .08, .089], [.242, .005, .073, .07, .08], [.23, .08, .063, .06, .072], [.238, .13, .051, .049, .06], [.276, .158, .043, .04, .049],
    [.312, .18, .0445, .043, .043], [.322, .209, .0465, .0435, .0445], [.308, .243, .0385, .0345, .036], [.292, .27, .0255, .022, .0245], [.287, .284, .0095, .0105, .011],
  ].map(ring), spineBones, coat, { sides: 20 })
  both((x, k) => {
    limb(s, rest, 'front' + k, [[.028, .038], [.026, .034], [.0185, .022], [.0135, .0155], [.0115, .0125], [.0125, .0125], [.0135, .0105]], (t, up, side) => x * side < -.4 ? white : t > 4 ? blend(flank, white, .3) : flank)
    limb(s, rest, 'hind' + k, [[.04, .075], [.043, .066], [.03, .037], [.018, .0215], [.0135, .016], [.0155, .014], [.017, .0105]], (t, up, side) => x * side < -.55 ? white : t > 4.4 ? blend(flank, white, .35) : flank)
    s.ball([rest.legs[2][3][0] * x, .011, -.05], [.0175, .0105, .026], 'hind' + k + 2, blend(flank, white, .4), 9)
    s.ball([rest.legs[0][3][0] * x, .01, .116], [.014, .01, .018], 'front' + k + 2, blend(flank, white, .4), 9)
    // Ears like long spoons, open to the front and black at the tip.
    const [a, b] = rest.pieces[boneOf['ear' + k]], n = 9, m = 6, position = [], tint = [], index = [], base = new T.Vector3(...a), way = new T.Vector3(...b).sub(base), out = new T.Vector3(x * .55, .1, .84).normalize(), over = new T.Vector3().crossVectors(way, out).normalize()
    out.crossVectors(over, way).normalize()
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const t = i / n, q = (j / m * 2 - 1) * mix(2.2, 1.05, smooth(clamp01(t * 2.4))), w = .0185 * sqrt(max(.004, 1 - (t * 1.02 - .42) ** 2 / .36)) * (t > .97 ? .35 : 1)
      const p = base.clone().addScaledVector(way, t).addScaledVector(over, sin(q) * w).addScaledVector(out, -(cos(q) - .55) * w)
      position.push(p.x, p.y, p.z)
      tint.push(t > .86 ? 0x17120f : abs(q) < .75 ? winter ? 0xe5d3cb : 0xc09a80 : back)
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const p = i * (m + 1) + j
      index.push(p, p + 1, p + m + 1, p + 1, p + m + 2, p + m + 1)
    }
    s.add(position, i => tint[i], index, 'ear' + k)
    s.ball([x * .0432, .33, .2165], [.0062, .0118, .0118], 'head', (_, p) => hypot(p[1] - .33, p[2] - .2165) > .0099 ? 0xdccbb0 : 0x2a1509, 12, [0, -.2 * x, 0])
    s.ball([x * .0478, .3342, .2202], [.0016, .0024, .0024], 'head', 0xffffff, 5)
    s.blades(Array.from({ length: 6 }, (_, i) => [[x * .018, .287 - .002 * (i % 3), .272 - .004 * i], [x * (.066 + .008 * i), .284 + .011 * (i - 2.5), .26 - .01 * i], .0004, 0xefe8dc, 0xefe8dc]), 'head')
  })
  s.ball([0, .2925, .2872], [.0072, .0052, .0045], 'head', winter ? 0xb58d85 : 0x6b4437, 8)
  s.ball([0, .232, -.238], [.021, .024, .026], ['tail0', 'tail1'], (_, p) => p[1] > .247 && !winter ? 0x4b3a2c : 0xf4f1ea, 10)
  return s.finish()
}

const elkRest = skeleton({
  spine: [[1.5, -.66], [1.46, -.2], [1.56, .32], [1.6, .64], [1.9, 1], [1.56, 1.66]],
  tail: [[1.47, -.9], [1.44, -.94], [1.41, -.965], [1.38, -.98], [1.35, -.99], [1.33, -.995]],
  front: [[.17, 1.25, .42], [.215, .99, .29], [.17, .54, .37], [.17, .035, .39]],
  hind: [[.18, 1.34, -.62], [.235, .97, -.33], [.185, .62, -.81], [.185, .035, -.71]],
  ears: [[.1, 1.985, 1], [.27, 2.08, .92]],
})
// Broad like open hands, with fingers round the edge.
function antler(s, x) {
  const outline = [[0, -.028], [.2, -.05], [.36, -.14], [.44, -.31], [.475, -.33], [.485, -.16], [.6, -.25], [.72, -.36], [.75, -.345], [.68, -.14], [.86, -.19], [.985, -.24], [1.0, -.21], [.86, -.03], [1.0, .0], [1.06, .035], [.9, .1], [.93, .25], [.9, .29], [.76, .15], [.6, .16], [.42, .1], [.2, .03], [0, .028]]
  const shape = new T.Shape(outline.map(([a, b]) => new T.Vector2(a, b))), flat = new T.ShapeGeometry(shape), n = outline.length, position = [], index = []
  const place = (u, v, side) => {
    const thick = .016 * (1 - .55 * u)
    return [x * (.07 + .6 * u - .3 * side * thick), 1.985 + .3 * u + .16 * u * u + side * thick, 1 - .06 * u - .92 * v]
  }
  for (const side of [1, -1]) for (const [u, v] of outline) position.push(...place(u, v, side))
  for (let i = 0; i < flat.index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => flat.index.array[i + k])
    index.push(...(x > 0 ? [a, b, c, n + a, n + c, n + b] : [a, c, b, n + a, n + b, n + c]))
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    index.push(i, n + i, j, j, n + i, n + j)
  }
  s.add(position, (_, p) => blend(0x7c654a, 0xcdb894, clamp01((abs(p[0]) - .3) * 2.2)), index, 'head')
  s.tube([[x * .055, 1.96, 1.01, .03, .03, .03], [x * .12, 2.0, 1, .024, .024, .024], [x * .2, 2.02, .99, .023, .023, .023]], 'head', () => 0x7c654a, { sides: 8, steps: 1 })
}
function elk(bull) {
  const rest = elkRest, s = sculpture(rest, .7), dark = 0x4b3928, brown = 0x65503b, grey = 0xb5aa9a
  const coat = (t, up, side, p) => t > 13.4 ? blend(0x7d6d5c, 0x9c8f7e, -up) : t > 10 ? blend(brown, 0x755f49, clamp01((t - 10) / 3)) : up > .5 ? blend(brown, 0x7d6750, .5 * grain(floor(p[2] * 14), floor(p[0] * 20))) : up < -.72 ? 0x6a5846 : dark
  s.tube([
    [1.4, -.95, .08, .08, .1], [1.38, -.88, .2, .19, .25], [1.37, -.7, .28, .23, .34], [1.355, -.38, .31, .25, .37], [1.35, -.03, .33, .28, .42], [1.38, .26, .31, .36, .45], [1.45, .48, .26, .385, .46], [1.53, .68, .2, .3, .4], [1.66, .84, .16, .22, .31], [1.79, .97, .14, .17, .24],
    [1.875, 1.08, .135, .135, .18], [1.83, 1.22, .125, .115, .165], [1.745, 1.36, .1, .09, .14], [1.655, 1.49, .098, .085, .13], [1.57, 1.6, .112, .092, .13], [1.5, 1.68, .1, .074, .1], [1.46, 1.72, .06, .038, .05],
  ].map(ring), spineBones, coat, { sides: 22 })
  const leg = (from, to) => t => t < from ? dark : t < to ? blend(dark, grey, (t - from) / (to - from)) : grey
  both((x, k) => {
    limb(s, rest, 'front' + k, [[.095, .19], [.095, .155], [.07, .095], [.052, .06], [.052, .056], [.034, .037], [.04, .042]], leg(1.7, 2.8))
    limb(s, rest, 'hind' + k, [[.1, .25], [.115, .21], [.085, .12], [.055, .068], [.048, .062], [.036, .04], [.04, .042]], leg(1.6, 2.6))
    for (const name of ['front', 'hind']) {
      const [cx, , cz] = rest.legs[legNames.indexOf(name + k)][3]
      for (const o of [-1, 1]) s.tube([[cx + o * .023, .1, cz + .01, .024, .03, .03], [cx + o * .027, .045, cz + .045, .027, .042, .042], [cx + o * .028, .003, cz + .06, .029, .054, .054]], name + k + 2, () => 0x1c1613, { sides: 8, steps: 1 })
    }
    const [a, b] = rest.pieces[boneOf['ear' + k]], at = t => a.map((v, i) => mix(v, b[i], t))
    s.tube([[...at(0), .03, .03, .03], [...at(.35), .03, .055, .05], [...at(.7), .024, .05, .045], [...at(1.08), .008, .01, .01]], 'ear' + k, (t, up, side, p) => p[2] > at(t / 3)[2] + .012 ? 0xa7988a : 0x4a3a2c, { sides: 10, steps: 2 })
    s.ball([x * .121, 1.89, 1.19], [.018, .026, .026], 'head', 0x0e0907, 10)
    s.ball([x * .135, 1.899, 1.2], [.004, .006, .006], 'head', 0xe8eef2, 5)
    s.ball([x * .08, 1.545, 1.71], [.02, .03, .018], 'head', 0x1f1713, 8, [.6, .5 * x, 0])
    if (bull) antler(s, x)
  })
  // The beard that hangs from the throat.
  s.tube([[0, 1.62, .99, .05, .06, .06], [0, 1.47, 1.02, .035, .05, .05], [0, 1.33, 1.03, .025, .035, .035], [0, 1.2, 1.03, .006, .01, .01]], ['neck', 'head'], () => 0x2b2018, { sides: 8, steps: 2 })
  s.tube([[0, 1.48, -.89, .035, .03, .03], [0, 1.41, -.97, .035, .025, .025], [0, 1.33, -.995, .008, .01, .01]], ['tail0', 'tail1'], () => 0x54453a, { sides: 8, steps: 1 })
  // Rough hair over the shoulders.
  s.blades(Array.from({ length: 170 }, (_, i) => {
    const z = mix(.12, .92, grain(i, 1)), y = 1.68 + .155 * smooth(clamp01((z - .1) / .36)) + .1 * clamp01((z - .68) * 4), x = (grain(i, 2) - .5) * .16
    return [[x, y - .035, z], [x * 1.3, y + .04 + .03 * grain(i, 3), z - .09], .007, dark, 0x77624c, [1, 0, 0]]
  }), ['waist', 'chest', 'neck'])
  return s.finish()
}

const cowRest = skeleton({
  spine: [[1.24, -.78], [1.18, -.2], [1.2, .4], [1.18, .76], [1.36, 1.08], [1.04, 1.52]],
  tail: [[1.27, -1.03], [1.1, -1.1], [.93, -1.105], [.78, -1.1], [.63, -1.095], [.47, -1.09]],
  front: [[.17, .98, .5], [.21, .74, .4], [.165, .39, .46], [.165, .03, .48]],
  hind: [[.19, 1.06, -.74], [.24, .75, -.5], [.18, .47, -.9], [.18, .03, -.79]],
  ears: [[.105, 1.4, 1.06], [.27, 1.385, 1.03]],
})
function cow() {
  const rest = cowRest, s = sculpture(rest, .7), hide = 0xffffff, pink = 0xd9a091
  // White here takes the colours of each cow in the shader, anything else stays.
  s.tube([
    [1.18, -1.03, .09, .07, .14], [1.13, -.965, .22, .16, .32], [1.06, -.76, .29, .235, .36], [.985, -.4, .325, .26, .41], [.95, -.02, .35, .28, .44], [.965, .32, .315, .285, .43], [1.02, .58, .235, .255, .41], [1.1, .8, .16, .185, .34], [1.22, .96, .125, .14, .25],
    [1.335, 1.1, .115, .1, .16], [1.315, 1.215, .118, .095, .135], [1.235, 1.33, .096, .078, .105], [1.145, 1.44, .083, .066, .085], [1.075, 1.525, .088, .06, .07], [1.035, 1.565, .055, .038, .042],
  ].map(ring), spineBones, t => t > 13.1 ? 0xb98c7f : hide, { sides: 24, round: 2.25 })
  both((x, k) => {
    limb(s, rest, 'front' + k, [[.085, .165], [.088, .14], [.066, .085], [.05, .056], [.05, .054], [.036, .039], [.045, .048]], () => hide)
    limb(s, rest, 'hind' + k, [[.095, .25], [.115, .215], [.085, .12], [.055, .068], [.048, .064], [.038, .042], [.045, .048]], () => hide)
    for (const name of ['front', 'hind']) {
      const [cx, , cz] = rest.legs[legNames.indexOf(name + k)][3]
      for (const o of [-1, 1]) s.tube([[cx + o * .025, .09, cz + .008, .026, .036, .036], [cx + o * .028, .045, cz + .03, .029, .047, .047], [cx + o * .029, .003, cz + .042, .031, .055, .055]], name + k + 2, () => 0x3a2e27, { sides: 8, steps: 1 })
    }
    const [a, b] = rest.pieces[boneOf['ear' + k]], at = t => a.map((v, i) => mix(v, b[i], t))
    s.tube([[...at(0), .02, .024, .024], [...at(.35), .018, .05, .05], [...at(.75), .014, .042, .046], [...at(1.05), .005, .008, .01]], 'ear' + k, (t, up, side, p) => p[2] > at(t / 3)[2] + .006 ? 0xc99c8c : hide, { sides: 10, steps: 2 })
    s.ball([x * .108, 1.335, 1.245], [.016, .025, .025], 'head', 0x0d0908, 10)
    s.ball([x * .121, 1.344, 1.256], [.004, .006, .006], 'head', 0xf2f5f7, 5)
    s.ball([x * .052, 1.062, 1.567], [.016, .02, .014], 'head', 0x3b2621, 8, [.5, .5 * x, 0])
    // Short horns that turn forward.
    s.tube([[x * .07, 1.425, 1.055, .021, .021, .021], [x * .15, 1.465, 1.05, .017, .017, .017], [x * .2, 1.52, 1.085, .011, .011, .011], [x * .205, 1.57, 1.12, .003, .003, .003]], 'head', t => blend(0xd8cbb0, 0x4a4038, clamp01(t - 1.6)), { sides: 8, steps: 2 })
    for (const z of [-.5, -.63]) s.tube([[x * .06, .56, z, .016, .016, .016], [x * .066, .48, z, .012, .012, .012]], 'hips', () => pink, { sides: 7, steps: 1 })
  })
  s.ball([0, .645, -.56], [.135, .105, .165], 'hips', pink, 14)
  const line = rest.tail
  s.tube([[0, 1.29, -.96, .035, .035, .035], ...line.map((p, i) => [...p, mix(.024, .013, i / 5), mix(.024, .013, i / 5), mix(.024, .013, i / 5)])], ['hips', 'tail0', 'tail1', 'tail2', 'tail3', 'tail4'], () => hide, { sides: 8, steps: 2 })
  s.blades(Array.from({ length: 60 }, (_, i) => {
    const a = 2 * PI * grain(i, 1), r = .02 + .03 * grain(i, 2), y = .56 - .1 * grain(i, 3)
    return [[cos(a) * .012, y, -1.093 + sin(a) * .012], [cos(a) * r, y - .2 - .08 * grain(i, 4), -1.093 + sin(a) * r], .008, 0xe9e4d8, 0xcfc6b4, [cos(a), 0, sin(a)]]
  }), 'tail4')
  return s.finish()
}
// The herd's bell hangs from a strap round the first cow's neck.
export function cowBell() {
  const strap = new T.TorusGeometry(.205, .012, 5, 22).scale(.78, 1.12, 1).rotateX(-.85).translate(0, 1.15, .915), bell = new T.CylinderGeometry(.036, .058, .11, 4, 1).rotateY(PI / 4).translate(0, .885, 1.075)
  const tint = (g, hex) => g.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => linear(hex)).flat(), 3))
  return mergeGeometries([tint(strap, 0x4a3323), tint(bell, 0x8a744a)])
}

export const animalShapes = { squirrel, hedgehog, hare, elk, cow }
export const animalGeometry = (kind, variant) => shaped(animalShapes[kind](variant))
export const restOf = { squirrel: squirrelRest, hedgehog: hedgehogRest, hare: hareRest, elk: elkRest, cow: cowRest }
