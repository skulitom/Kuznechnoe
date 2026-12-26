import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { birdIds, birds } from './birdPlan.js'
import { mostSeeds } from './feedPlan.js'
import { outsideView, viewSlope } from './spatialBatches.js'
import { readyMade } from './unshaped.js'

const { PI, abs, cos, floor, hypot, max, min, sin, sqrt } = Math
const mix = (a, b, t) => a + (b - a) * t
const grain = (a, b) => {
  const v = sin(a * 91.7 + b * 47.3) * 43758.5453
  return v - floor(v)
}

// The parts of a bird, told apart in the shader. From 0 to .9 the body, the more the
// nearer to the head. The wings lie folded or are spread, never both.
const folded = 2, spread = 3, leg = 5
const paint = new T.Color()
function finish(position, colour, part, index) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colour.flatMap(c => paint.set(c).toArray()), 3))
  g.setAttribute('part', new T.Float32BufferAttribute(part, 1))
  g.setIndex(index)
  g.computeVertexNormals()
  return g.toNonIndexed()
}

// A smooth body from the tail to the bill. Each ring is [y, z, half width, half height].
// `coat(s, up, side)` gives the colour: s counts the rings, up is 1 on the back.
function trunk(rings, coat, neck, sides = 12) {
  const curve = new T.CatmullRomCurve3(rings.map(([y, z]) => new T.Vector3(0, y, z)), false, 'catmullrom', .5)
  const position = [], colour = [], part = [], index = [], last = rings.length - 1, steps = last * 2
  const at = (k, s) => {
    const i = min(last - 1, floor(s)), t = s - i, e = t * t * (3 - 2 * t)
    return mix(rings[i][k], rings[i + 1][k], e)
  }
  for (let i = 0; i <= steps; i++) {
    const s = i / 2, p = curve.getPoint(s / last), d = curve.getTangent(s / last), w = at(2, s), h = at(3, s)
    for (let j = 0; j < sides; j++) {
      const a = 2 * PI * j / sides, up = cos(a), side = sin(a)
      position.push(side * w, p.y + up * h * d.z, p.z - up * h * d.y)
      colour.push(coat(s, up, abs(side)))
      part.push(.9 * max(0, min(1, (s - neck) / 1.5)))
    }
  }
  for (let i = 0; i < steps; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + (j + 1) % sides
    index.push(a, a + sides, b, b, a + sides, b + sides)
  }
  for (const [first, flip] of [[0, true], [steps * sides, false]]) for (let j = 1; j < sides - 1; j++) index.push(first, ...(flip ? [first + j, first + j + 1] : [first + j + 1, first + j]))
  return finish(position, colour, part, index)
}
function ball([x, y, z], [w, h, l], colour, part = .9, detail = 6) {
  const g = new T.SphereGeometry(1, detail, detail - 1).scale(w, h, l).translate(x, y, z), n = g.attributes.position.count
  return finish([...g.attributes.position.array], Array(n).fill(colour), Array(n).fill(part), [...g.index.array])
}
function rod(a, b, wide, colour, part = 0, end = wide) {
  const from = new T.Vector3(...a), way = new T.Vector3(...b).sub(from), g = new T.CylinderGeometry(end, wide, way.length(), 5, 1)
  g.translate(0, way.length() / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize())).translate(...a)
  const n = g.attributes.position.count
  return finish([...g.attributes.position.array], Array(n).fill(colour), Array(n).fill(part), [...g.index.array])
}
const bill = (y, z, long, wide, high, colour, drop = 0) => {
  const g = new T.ConeGeometry(1, 1, 6).rotateX(PI / 2).translate(0, 0, .5).scale(wide, high, long), p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), p.getY(i) + y - drop * p.getZ(i), p.getZ(i) + z)
  return finish([...p.array], Array(p.count).fill(colour), Array(p.count).fill(.9), [...g.index.array])
}
// A fan of feathers behind the body, thin and a little arched.
function tail(y, z, long, narrow, wide, colour, rise = 0, notch = 0) {
  const position = [], tint = [], index = [], across = 6
  for (let i = 0; i <= across; i++) {
    const u = i / across * 2 - 1
    for (const [t, w] of [[0, narrow], [.55, mix(narrow, wide, .7)], [1, wide]]) {
      position.push(u * w, y + rise * long * t + .25 * w * (1 - u * u), z - long * t * (1 - notch * (t === 1 ? u * u * (notch > 0 ? 1 : -1) : 0)))
      tint.push(colour(t, abs(u)))
    }
  }
  for (let i = 0; i < across; i++) for (let k = 0; k < 2; k++) {
    const a = i * 3 + k
    index.push(a, a + 1, a + 3, a + 3, a + 1, a + 4)
  }
  return finish(position, tint, Array(position.length / 3).fill(0), index)
}
// A shut wing lies along the side and runs to a point over the tail.
function shutWing(side, [x, y, z], long, high, colour, slope = -.1) {
  const position = [], tint = [], index = [], rows = 10, across = 5
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= across; j++) {
    const t = i / rows, v = j / across * 2 - 1, wide = high * sqrt(max(0, min(1, 7 * t) * (1 - t ** 2.2))) + high * .05
    // The bend of the wing is tucked into the feathers of the breast.
    position.push(side * (x * (.72 + .28 * min(1, 3.4 * t)) * (1 - .55 * t * t) * (1 - .32 * v * v - (v > 0 ? .22 * v : 0)) + .004), y + slope * long * t + v * wide, z - long * t)
    tint.push(colour(t, v))
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < across; j++) {
    const a = i * (across + 1) + j, b = a + across + 1
    index.push(...side > 0 ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, a + 1, b, b + 1])
  }
  return finish(position, tint, Array(position.length / 3).fill(folded), index)
}
// A spread wing from above. `half` is its length, `chord` its width at the body. The wrist lies
// at .42 of the way, where the shader bends it.
export const wrist = .42
function openWing(side, [x, y, z], half, chord, { point = .7, fingers = 0, sweep = .2, bow = 0 }, colour) {
  const position = [], tint = [], part = [], index = [], stations = [0, .12, .27, wrist, .56, .7, .83, .93, 1]
  const lead = u => z + chord * (sweep * min(1, u / wrist) - (u > wrist ? (point + bow) * ((u - wrist) / (1 - wrist)) ** 1.5 : 0))
  const wide = u => chord * (u < wrist ? 1 - .1 * u / wrist : (.9 - .84 * ((u - wrist) / (1 - wrist)) ** (fingers ? 3.2 : 1.7)))
  const rows = [0, .16, .5, 1]
  for (const u of stations) for (const v of rows) {
    position.push(side * (x + half * u), y + .02 * half * (1 - v), lead(u) - wide(u) * v)
    tint.push(colour(u, v))
    part.push(side * spread)
  }
  for (let i = 0; i + 1 < stations.length; i++) for (let j = 0; j + 1 < rows.length; j++) {
    const a = i * rows.length + j, b = a + rows.length
    index.push(a, b, a + 1, a + 1, b, b + 1)
  }
  // The longest feathers of a broad wing stand apart like fingers.
  for (let k = 0; k < fingers; k++) {
    const u = .9 + .02 * k, n = position.length / 3, zz = lead(.93) - chord * (.05 + .17 * k), long = half * (.24 - .025 * abs(k - 1.5)), turn = .25 - .26 * k
    for (const [f, w] of [[0, .085], [.7, .07], [1, .02]]) for (const q of [-1, 1]) {
      position.push(side * (x + half * u + long * f * cos(turn)), y, zz + long * f * sin(turn) + q * w * chord)
      tint.push(colour(1, .5))
      part.push(side * spread)
    }
    index.push(n, n + 2, n + 1, n + 1, n + 2, n + 3, n + 2, n + 4, n + 3, n + 3, n + 4, n + 5)
  }
  return finish(position, tint, part, index)
}
function legs(y, z, long, apart, wide, colour, toe) {
  return [-1, 1].flatMap(s => [
    rod([s * apart, y, z], [s * apart, .004, z + long * .06], wide, colour, s * leg),
    ...[-.5, 0, .5].map(a => rod([s * apart, .004, z + long * .06], [s * apart + sin(a) * toe, .003, z + long * .06 + cos(a) * toe], wide * .8, colour, s * leg, wide * .4)),
    rod([s * apart, .004, z + long * .06], [s * apart, .003, z + long * .06 - toe * .6], wide * .8, colour, s * leg, wide * .4),
  ])
}

// Measures in lengths of the bird: R the body, r the head, `t` the tail, `b` the bill, `g` the legs
// and n how far the head is raised.
function build({ L, R, wide = 1, r, t, b, g, n = 0, coat, billOf, eye = .16, tailOf, wing, shut, leg: legOf, extra = [] }) {
  const by = g + R, hz = .5 - b - r, hy = by + R * .35 + n, tz = -.5 + t, B = hz - tz
  const rings = [
    [by + .22 * R, tz, .22 * R * wide, .16 * R], [by + .12 * R, tz + .13 * B, .62 * R * wide, .56 * R], [by, tz + .34 * B, .95 * R * wide, .92 * R],
    [by, tz + .58 * B, R * wide, R], [mix(by, hy, .24), tz + .79 * B, .82 * R * wide, .84 * R], [mix(by, hy, .68), hz - r * .85, mix(r, R, .3), mix(r, R, .3)],
    [hy, hz - r * .28, r * .97, r], [hy + .02 * r, hz + r * .45, r * .82, r * .84], [hy - .1 * r, hz + r * .95, r * .32, r * .32],
  ]
  const parts = [trunk(rings, coat, 4.2), ...[-1, 1].map(s => ball([s * r * .8, hy + r * .16, hz + r * .42], [r * eye * .7, r * eye, r * eye], 0x0b0a0a))]
  parts.push(bill(hy - .08 * r, hz + r * .8, b + r * .2, r * billOf.wide, r * billOf.high, billOf.colour, billOf.drop))
  parts.push(tail(by + .22 * R, tz + .06, t + .06, tailOf.narrow ?? .4 * R, tailOf.wide, tailOf.colour, tailOf.rise ?? .06, tailOf.notch ?? 0))
  const shoulder = tz + .8 * B
  for (const s of [-1, 1]) {
    parts.push(shutWing(s, [R * wide * 1.03, by + R * .28, shoulder], shut.long, R * (shut.high ?? .62), shut.colour, shut.slope))
    parts.push(openWing(s, [R * wide * .55, by + R * .5, shoulder - .02], wing.half, wing.chord, wing, wing.colour))
  }
  if (legOf) parts.push(...legs(g + R * .25, tz + .5 * B, g + R * .25, R * .42, legOf.wide, legOf.colour, legOf.toe))
  parts.push(...extra)
  const whole = mergeGeometries(parts).scale(L, L, L)
  whole.userData.hinge = [R * wide * .55 * L, wing.half * wrist * L, (by + R * .5) * L]
  whole.userData.joints = [(g + R * .25) * L, (tz + .5 * B) * L, (by + R * .1) * L, shoulder * L]
  return whole
}
// Two colours in fine flecks.
const flecked = (a, b, share, s, k) => grain(floor(s * 6), floor(k * 9)) < share ? b : a

const shapes = {
  sparrow: () => build({
    L: .15, R: .19, r: .118, t: .3, b: .075, g: .12, n: .06,
    coat: (s, up, side) => s > 5.3 ? up > .55 ? 0x7d756c : up < -.35 && s > 5.6 ? 0x1e1a18 : up < .35 && s > 6.4 ? 0x2a211d : side > .6 && up > .2 ? 0x74401f : 0xd6d0c4
      : s > 4.2 && up < -.2 ? side < .5 ? 0x1e1a18 : 0xb9b0a4 : up > .25 ? flecked(0x96633b, 0x3c281b, .4, s, up) : 0xb6ada1,
    billOf: { wide: .42, high: .42, colour: 0x2b2726 }, tailOf: { wide: .055, colour: () => 0x4d382a, notch: .1 },
    wing: { half: .72, chord: .34, point: .62, colour: (u, v) => u > .4 || v > .5 ? 0x4b382b : v > .16 ? 0xd9cfbd : 0x7a4526 },
    shut: { long: .52, colour: (t, v) => t > .28 && t < .36 ? 0xe2dacb : t > .5 ? 0x45332a : v > .3 ? 0x8a5630 : 0x6e4227 }, leg: { wide: .008, colour: 0x9c7a62, toe: .08 },
  }),
  tit: () => build({
    L: .145, R: .185, r: .125, t: .34, b: .06, g: .12, n: .05,
    coat: (s, up, side) => s > 5.2 ? side > .62 && up < .45 && up > -.6 && s < 7.4 ? 0xf4f4ef : 0x14161c : up < 0 && side < .3 ? 0x15171c : up > .4 ? 0x7f8d4b : 0xe2c93c,
    billOf: { wide: .22, high: .24, colour: 0x1c1c1f }, tailOf: { wide: .05, colour: () => 0x4b5b6b },
    wing: { half: .72, chord: .34, point: .5, colour: (u, v) => v < .3 && u < .5 ? 0x7e93a6 : v < .5 && u < .5 ? 0xe9edee : 0x4f6072 },
    shut: { long: .5, colour: (t, v) => t > .24 && t < .33 ? 0xeef1f1 : t > .33 ? 0x55677a : 0x8396a3 }, leg: { wide: .008, colour: 0x5d6b78, toe: .08 },
  }),
  bullfinch: () => build({
    L: .165, R: .215, r: .13, t: .32, b: .06, g: .1, n: .04,
    coat: (s, up, side) => s > 5.6 ? up > .1 || s > 7 ? 0x101116 : side > .5 ? 0xd8563f : 0x101116 : s < 1.4 ? 0xf0efec : up > .42 ? 0x8d96a3 : 0xd6533c,
    billOf: { wide: .4, high: .46, colour: 0x16161a, drop: .2 }, tailOf: { wide: .055, colour: () => 0x14151c },
    wing: { half: .72, chord: .35, point: .55, colour: (u, v) => v > .3 && v < .6 && u < .55 ? 0xd9dcdf : 0x16181f },
    shut: { long: .5, colour: (t, v) => t > .3 && t < .4 ? 0xe4e6e8 : t < .3 ? 0x7e8795 : 0x15161d }, leg: { wide: .008, colour: 0x5a4238, toe: .08 },
  }),
  wagtail: () => build({
    L: .185, R: .125, r: .085, t: .48, b: .07, g: .13, n: .05,
    coat: (s, up, side) => s > 5.4 ? up > .5 && s < 6.6 ? 0x15161a : up < -.45 && s < 7 ? 0x17181c : 0xf4f5f4 : s > 4 && up < .1 ? 0x17181c : up > .3 ? 0x949da6 : 0xf0f1f0,
    billOf: { wide: .18, high: .2, colour: 0x1a1a1c }, tailOf: { wide: .035, narrow: .03, colour: (t, u) => u > .7 ? 0xf2f3f3 : 0x17181b, rise: .02 },
    wing: { half: .62, chord: .24, point: .6, colour: (u, v) => v < .35 ? 0x8e979f : v < .55 ? 0xe8ebec : 0x3a3f45 },
    shut: { long: .4, colour: (t, v) => t > .28 && t < .37 || t > .5 && v < -.3 ? 0xe9ebec : t > .37 ? 0x474c52 : 0x8e979f }, leg: { wide: .007, colour: 0x24211f, toe: .075 },
  }),
  pigeon: () => build({
    L: .33, R: .165, r: .073, t: .28, b: .065, g: .11, n: .13,
    coat: (s, up, side) => s > 5.6 ? 0x5b6675 : s > 4.1 ? up < 0 || side > .6 ? flecked(0x4f7a69, 0x6d5179, .5, s, up) : 0x5d6877 : s < 1 ? 0xaab2bc : 0x939dab,
    billOf: { wide: .26, high: .28, colour: 0x3b3634, drop: .15 }, tailOf: { wide: .085, colour: t => t > .8 ? 0x3a3f49 : 0x8993a1 },
    wing: { half: .92, chord: .4, point: .75, colour: (u, v) => v > .75 && u < .7 || u > .82 ? 0x434852 : v > .3 && v < .6 && u < .5 ? 0x4a4f59 : 0xa6afbb },
    shut: { long: .58, colour: (t, v) => t > .48 && t < .55 || t > .63 && t < .7 || t > .84 ? 0x33373f : 0xa3acb8 }, leg: { wide: .012, colour: 0xb0483c, toe: .075 },
  }),
  crow: () => build({
    L: .47, R: .15, r: .078, t: .32, b: .11, g: .16, n: .1,
    coat: (s, up, side) => s > 5 || s > 3.9 && up < -.1 && side < .75 ? 0x15161a : s < .7 ? 0x1b1c20 : flecked(0x98948f, 0x88857f, .4, s, up),
    billOf: { wide: .34, high: .42, colour: 0x101013, drop: .12 }, tailOf: { wide: .085, colour: () => 0x17181c },
    wing: { half: .95, chord: .42, point: .5, fingers: 4, colour: () => 0x17181d },
    shut: { long: .58, colour: (t, v) => grain(floor(t * 9), floor(v * 4)) < .4 ? 0x1f2026 : 0x15161a }, leg: { wide: .013, colour: 0x141416, toe: .085 },
  }),
  magpie: () => build({
    L: .45, R: .115, r: .07, t: .5, b: .07, g: .13, n: .08,
    coat: (s, up) => s > 1.2 && s < 3.9 && up < .12 ? 0xf6f6f3 : 0x111218,
    billOf: { wide: .3, high: .36, colour: 0x0f0f12, drop: .12 }, tailOf: { wide: .05, narrow: .035, colour: t => t > .9 ? 0x2b2350 : 0x15493f, rise: .05, notch: .35 },
    wing: { half: .56, chord: .3, point: .35, fingers: 3, colour: (u, v) => u > .55 && v < .9 && u < 1 ? 0xf0f1f0 : u < .2 && v < .4 ? 0xf4f4f2 : 0x1b3560 },
    shut: { long: .42, colour: (t, v) => t < .34 && v > -.2 ? 0xf5f5f2 : t > .4 ? 0x214a86 : 0x14151b }, leg: { wide: .011, colour: 0x141416, toe: .075 },
  }),
  gull: () => build({
    L: .39, R: .13, r: .072, t: .27, b: .09, g: .05, n: .09,
    coat: (s, up) => s > 5.7 ? 0x3d2821 : up > .5 && s > 1.4 && s < 4 ? 0xb8c0c9 : 0xf6f7f6,
    billOf: { wide: .22, high: .28, colour: 0x7f1f1a, drop: .1 }, tailOf: { wide: .08, colour: () => 0xf6f7f6 },
    wing: { half: 1.3, chord: .36, point: .95, sweep: .35, colour: (u, v) => u > .93 || u > .55 && v > .9 ? 0x1e1f22 : v < .17 && u > .4 ? 0xfafbfa : 0xb7bfc8 },
    shut: { long: .66, colour: t => t > .84 ? 0x1d1e21 : 0xb7bfc8 }, leg: null,
  }),
  swift: () => build({
    L: .17, R: .12, r: .1, t: .27, b: .02, g: 0, n: -.02,
    coat: (s, up) => s > 6.4 && up < -.3 ? 0x6c625a : 0x2d2622,
    billOf: { wide: .2, high: .2, colour: 0x141211 }, tailOf: { wide: .07, colour: () => 0x282220, notch: -.55 },
    wing: { half: 1.16, chord: .27, point: 1.5, sweep: .1, bow: .35, colour: () => 0x2a2421 }, shut: { long: .7, colour: () => 0x2a2421 }, leg: null,
  }),
  drake: () => build({
    L: .56, R: .148, wide: 1.12, r: .072, t: .17, b: .1, g: -.09, n: .17, eye: .12,
    coat: (s, up, side) => s > 5.05 ? 0x17533a : s > 4.75 ? 0xf3f3ef : s > 3.7 ? 0x5e3322 : s < .9 ? 0x16171a : up > .5 ? 0x8b8478 : flecked(0xc3c3bf, 0xaeaeaa, .5, s, up),
    billOf: { wide: .56, high: .3, colour: 0xc9b542, drop: .22 }, tailOf: { wide: .07, colour: (t, u) => u < .3 && t < .8 ? 0x17181b : 0xe6e4de, rise: .25 },
    wing: { half: .8, chord: .28, point: .75, sweep: .3, colour: (u, v) => v > .8 && u < .42 ? 0x2c50a8 : v > .45 && v < .6 && u < .42 ? 0xf0f0ee : 0x877f76 },
    shut: { long: .5, high: .5, slope: -.02, colour: (t, v) => t > .58 && t < .7 && v < .2 ? 0x2c50a8 : t > .7 ? 0x4c443d : 0x9b968d }, leg: null,
  }),
  duck: () => build({
    L: .53, R: .148, wide: 1.12, r: .07, t: .17, b: .1, g: -.09, n: .16, eye: .13,
    coat: (s, up, side) => s > 5.1 ? up > .6 || side > .7 && up > .05 && up < .4 ? 0x4b3826 : 0xc0a377 : flecked(0xa98558, 0x4d3825, .45, s, up),
    billOf: { wide: .56, high: .3, colour: 0xb9743a, drop: .22 }, tailOf: { wide: .07, colour: () => 0xb79a70, rise: .18 },
    wing: { half: .8, chord: .28, point: .75, sweep: .3, colour: (u, v) => v > .8 && u < .42 ? 0x2c50a8 : v > .45 && v < .6 && u < .42 ? 0xf0f0ee : 0x7c6549 },
    shut: { long: .5, high: .5, slope: -.02, colour: (t, v) => t > .58 && t < .7 && v < .2 ? 0x2c50a8 : flecked(0x9b7a50, 0x47331f, .5, t * 2, v) }, leg: null,
  }),
  duckling: () => build({
    L: .17, R: .185, wide: 1.05, r: .135, t: .09, b: .1, g: -.09, n: .13, eye: .15,
    coat: (s, up, side) => s > 5.2 ? up > .62 || side > .75 && up > .05 && up < .32 ? 0x6b542a : 0xf6d95a : up > .5 ? 0x7c6433 : 0xeecb55,
    billOf: { wide: .4, high: .26, colour: 0x4b4540, drop: .2 }, tailOf: { wide: .06, colour: () => 0x5e4a26, rise: .3 },
    wing: { half: .12, chord: .1, colour: () => 0x5e4a26 }, shut: { long: .26, high: .4, colour: () => 0xb99a48 }, leg: null,
  }),
  swan() {
    const white = 0xf7f7f3, rings = [
      [.12, -.62, .03, .03], [.12, -.5, .14, .1], [.1, -.22, .2, .17], [.1, .05, .2, .18], [.16, .24, .13, .13], [.3, .33, .062, .062], [.5, .29, .044, .044],
      [.7, .25, .04, .04], [.86, .3, .046, .044], [.89, .38, .05, .048], [.865, .45, .034, .032], [.85, .5, .022, .018],
    ]
    const parts = [trunk(rings, (s, up) => s > 10.2 ? 0xe9bd35 : s < 3.4 && up > .3 ? 0xf0f0ec : white, 4), bill(.85, .48, .11, .024, .018, 0x17171a, .2), tail(.13, -.56, .2, .06, .1, () => white, .25)]
    for (const s of [-1, 1]) parts.push(shutWing(s, [.2, .2, .16], .8, .13, (t, v) => grain(floor(t * 8), floor(v * 3)) < .35 ? 0xeaeae5 : white, .02), ball([s * .042, .9, .4], [.006, .008, .008], 0x0c0b0b))
    const whole = mergeGeometries(parts)
    whole.userData.hinge = [.1, .4, .2]
    whole.userData.joints = [0, 0, .2, .3]
    return whole
  },
  crane() {
    const grey = 0x9ba3a9, dark = 0x2b2c30, rings = [
      [.72, -.34, .03, .03], [.7, -.24, .1, .09], [.66, -.06, .125, .12], [.67, .1, .115, .115], [.74, .2, .07, .075], [.86, .24, .038, .038], [1.0, .25, .03, .03], [1.1, .29, .034, .034], [1.12, .34, .032, .03], [1.11, .375, .014, .013],
    ]
    const parts = [
      trunk(rings, (s, up, side) => s > 8.4 ? 0x1c1c1f : s > 7 && up > .75 ? 0xa8372c : s > 5 ? side > .72 && up < .5 ? 0xe9eae7 : dark : grey, 4), bill(1.11, .365, .12, .011, .013, 0x6d6a58),
      // The long inner feathers of the wings hang over the tail.
      tail(.74, -.2, .34, .08, .13, t => t > .5 ? 0x3d4045 : 0x7f878d, -.55), tail(.7, -.24, .3, .06, .1, t => t > .6 ? 0x34373c : grey, -.75),
      ...legs(.6, -.02, .6, .05, .0085, 0x2c2825, .075),
    ]
    for (const s of [-1, 1]) parts.push(shutWing(s, [.125, .7, .14], .5, .1, (t, v) => t > .75 ? 0x4b4f54 : grey, -.02), ball([s * .03, 1.125, .335], [.004, .006, .006], 0xa8402e))
    const whole = mergeGeometries(parts)
    whole.userData.hinge = [.08, .4, .7]
    whole.userData.joints = [.6, -.02, .76, .2]
    return whole
  },
  // On the wing it stretches out its neck and trails its legs.
  craneFlying() {
    const grey = 0x9ba3a9, dark = 0x2b2c30, y = .66, rings = [
      [y, -.36, .02, .02], [y, -.24, .09, .075], [y, -.04, .12, .11], [y, .14, .1, .1], [y + .01, .3, .045, .045], [y, .5, .03, .03], [y, .66, .03, .03], [y + .01, .73, .034, .034], [y, .79, .016, .015],
    ]
    const parts = [trunk(rings, (s, up, side) => s > 4.4 ? side > .72 && s > 5 ? 0xe9eae7 : dark : grey, 9), bill(y, .77, .12, .011, .013, 0x6d6a58), tail(y, -.3, .2, .05, .1, t => t > .6 ? 0x34373c : grey)]
    for (const s of [-1, 1]) {
      parts.push(openWing(s, [.07, y + .05, .12], .98, .36, { point: .35, fingers: 5, sweep: .18 }, (u, v) => u > .6 || v > .72 ? dark : grey))
      parts.push(rod([s * .04, y - .03, -.2], [s * .035, y - .02, -.92], .01, 0x2c2825), rod([s * .035, y - .02, -.92], [s * .035, y - .03, -1.02], .012, 0x2c2825, 0, .004))
    }
    const whole = mergeGeometries(parts)
    whole.userData.hinge = [.07, .98 * wrist, y + .05]
    return whole
  },
}
export const birdShapes = Object.keys(shapes)
export const birdGeometry = id => shapes[id]()

// `joints` are the height and depth of the hip and of the base of the neck.
function feathers([x, w, y], joints = [0, 0, 0, 0]) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  material.userData.unpainted = true
  material.customProgramCacheKey = () => 'bird'
  material.onBeforeCompile = shader => {
    shader.uniforms.hinge = { value: new T.Vector3(x, w, y) }
    shader.uniforms.joints = { value: new T.Vector4(...joints) }
    shader.vertexShader = `
      attribute float part;
      attribute vec4 pose;
      attribute vec4 look;
      uniform vec3 hinge;
      uniform vec4 joints;
      varying float vTone;
      vec2 nod(vec2 p,float a){return vec2(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a));}
    ` + shader.vertexShader.replace('#include <beginnormal_vertex>', `
        #include <beginnormal_vertex>
        float kind=abs(part), way=sign(part);
        float up=pose.x, outer=pose.x*1.3-.1;
        if(kind>2.5&&kind<4.){
          float bend=abs(position.x)-hinge.x>hinge.y?outer:up;
          objectNormal=normalize(vec3(-way*sin(bend),cos(bend),0.));
        }
        float neck=kind<1.?kind/.9:0.;
        float bow=look.w*neck, glance=look.y*neck;
        if(glance!=0.){
          objectNormal.yz=nod(objectNormal.yz,bow);
          objectNormal.zx=nod(objectNormal.zx,glance);
          objectNormal.yz=nod(objectNormal.yz,-look.z);
        }else if(kind<4.)objectNormal.yz=nod(objectNormal.yz,bow-look.z);`)
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vTone=look.x;
        if(kind<1.){
          transformed.z+=kind*pose.z;
          transformed.yz=joints.zw+nod(transformed.yz-joints.zw,bow);
          if(glance!=0.){
            // Clear the shoulder on the way round to the folded wing.
            vec2 pivot=vec2(joints.w,0.);
            transformed.zx=pivot+nod(transformed.zx-pivot,glance);
            transformed.xy+=hinge.x*vec2(.32*sin(.65*glance),.46*(1.-cos(glance)));
          }
        }
        else if(kind<2.5)transformed=mix(transformed,vec3(0.,hinge.z,0.),step(.3,pose.y));
        else if(kind<4.){
          float reach=max(0.,abs(position.x)-hinge.x), near=min(reach,hinge.y), far=reach-near;
          vec3 wide=vec3(way*(min(abs(position.x),hinge.x)+near*cos(up)+far*cos(outer)),position.y+near*sin(up)+far*sin(outer),position.z);
          // As they open, the wings unfold from the body.
          transformed=mix(vec3(way*hinge.x,hinge.z,position.z*.4),wide,smoothstep(.05,1.,pose.y));
          if(pose.y<.05)transformed=vec3(0.,hinge.z,0.);
        }
        else {
          transformed.yz=joints.xy+nod(transformed.yz-joints.xy,way*(pose.w-1.)*2.);
          transformed=mix(vec3(0.,hinge.z,0.),transformed,step(.3,pose.w));
        }
        // The body leans at the hip and the feet stay where they are.
        if(kind<4.)transformed.yz=joints.xy+nod(transformed.yz-joints.xy,-look.z);`)
    shader.fragmentShader = 'varying float vTone;\n' + shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= vTone;')
  }
  return material
}

const most = { pigeon: 56, swan: 4, crane: 4, craneFlying: 34, gull: 24, swift: 24, drake: 24, duck: 24, duckling: 30 }
// A disc or a pair of ripples that fades towards its edge.
function faint(position, alpha, index) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(position.map((_, i) => i % 3 === 1 ? 1 : 0), 3))
  g.setAttribute('color', new T.Float32BufferAttribute(alpha.flatMap(a => [1, 1, 1, a]), 4))
  g.setIndex(index)
  return g
}
export function disc() {
  const position = [0, 0, 0], alpha = [1], index = []
  for (let i = 0; i < 12; i++) {
    position.push(cos(i * PI / 6), 0, sin(i * PI / 6))
    alpha.push(0)
    index.push(0, 1 + (i + 1) % 12, 1 + i)
  }
  return faint(position, alpha, index)
}
function ripples() {
  const position = [], alpha = [], index = []
  for (const s of [-1, 1]) for (const [start, power] of [[0, 1], [-.55, .55]]) {
    const k = position.length / 3
    for (let i = 0; i <= 6; i++) {
      const t = i / 6
      for (const w of [0, 1, 2]) {
        position.push(s * (.16 + .62 * t + (w - 1) * (.035 + .05 * t)), 0, start - 1.7 * t)
        alpha.push(w === 1 ? power * (1 - t) ** 1.4 * min(1, 5 * t + .3) : 0)
      }
      if (i) for (const w of [0, 1]) {
        const a = k + (i - 1) * 3 + w
        index.push(a, a + 1, a + 3, a + 3, a + 1, a + 4)
      }
    }
  }
  return faint(position, alpha, index)
}

// A sunflower seed lying flat: dark, with a pale stripe along each side of the ridge.
function kernel() {
  const position = [], colour = [], dark = [.05, .045, .045], pale = [.85, .81, .72]
  const ring = [[0, -.5], [.17, -.18], [.24, .14], [.15, .4], [0, .5], [-.15, .4], [-.24, .14], [-.17, -.18]]
  ring.forEach(([x, z], i) => {
    const [u, w] = ring[(i + 1) % ring.length], shade = i % 4 === 1 || i % 4 === 2 ? pale : dark, rim = i % 4 === 2 ? pale : dark
    for (const s of [.45, 0]) {
      const a = [x, 0, z], b = [u, 0, w], c = [x * s, .16 * (1 - s) + .05, z * (s ? .8 : .3)], d = [u * s, .16 * (1 - s) + .05, w * (s ? .8 : .3)]
      if (s) position.push(...a, ...c, ...b, ...b, ...c, ...d)
      else position.push(x * .45, .138, z * .8, 0, .18, 0, u * .45, .138, w * .8)
      for (let k = 0; k < (s ? 6 : 3); k++) colour.push(...s ? rim : shade)
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  g.computeVertexNormals()
  return g
}

export function birdView(scene) {
  const group = new T.Group()
  group.name = 'birds'
  scene.add(group)
  function batch(geometry, material, count, posed) {
    const mesh = new T.InstancedMesh(geometry, material, count)
    mesh.count = 0
    mesh.visible = mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    if (posed) {
      mesh.pose = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage)
      mesh.look = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage)
      geometry.setAttribute('pose', mesh.pose)
      geometry.setAttribute('look', mesh.look)
    }
    group.add(mesh)
    return mesh
  }
  const meshes = {}
  for (const id of birdShapes) {
    const geometry = readyMade(id, () => birdGeometry(id))
    meshes[id] = batch(geometry, feathers(geometry.userData.hinge, geometry.userData.joints), most[id] ?? 30, true)
  }
  const flat = more => new T.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, ...more })
  const shadows = batch(disc(), flat({ color: 0x000000, opacity: .42 }), 70), wakes = batch(ripples(), flat({ color: 0xdfe8ee, opacity: .34 }), 50)
  const bits = batch(new T.IcosahedronGeometry(1, 0).scale(1, .6, .8), new T.MeshLambertMaterial({ color: 0xe0c491 }), 20)
  const seeds = batch(kernel(), new T.MeshLambertMaterial({ vertexColors: true }), mostSeeds)
  const all = [...Object.values(meshes), shadows, wakes, bits, seeds]

  const matrix = new T.Matrix4(), turn = new T.Quaternion(), tilt = new T.Euler(0, 0, 0, 'YXZ'), at = new T.Vector3(), size = new T.Vector3(), forward = new T.Vector3()
  function put(mesh) {
    if (mesh.count === mesh.instanceMatrix.count) return false
    mesh.setMatrixAt(mesh.count++, matrix)
    return true
  }
  return (list, scraps, camera, grain = []) => {
    const eye = camera.position, slope = list.length || grain.length ? viewSlope(camera, forward) : 0
    for (const mesh of all) mesh.count = 0
    for (const b of list) {
      if (outsideView(b.x - eye.x, b.z - eye.z, forward, slope, b.high ? 3 : 1.6)) continue
      const id = b.kind === 'crane' && b.open > .3 ? 'craneFlying' : b.kind, mesh = meshes[id], d = hypot(b.x - eye.x, b.y - eye.y, b.z - eye.z)
      // Small ones are drawn a little larger from afar, or they would vanish.
      const s = b.size * (birds[b.kind].length < .4 ? 1 + min(.45, max(0, d - 12) * .012) : 1)
      matrix.compose(at.set(b.x, b.y, b.z), turn.setFromEuler(tilt.set(-b.pitch, b.yaw, b.roll)), size.setScalar(s))
      if (put(mesh)) {
        mesh.pose.setXYZW(mesh.count - 1, b.flap, b.open, b.head * .075 * birds[b.kind].length, b.legs && 1 + .3 * sin(2 * PI * (b.stepping ?? 0)))
        mesh.look.setXYZW(mesh.count - 1, b.tone, b.glance ?? 0, b.lean ?? 0, b.bow ?? 0)
      }
      const { length } = birds[b.kind]
      if (d < 30 && (b.mode === 'stand' || b.mode === 'fly' && b.legs)) {
        matrix.compose(at.set(b.x, (b.floor ?? b.y) + .012, b.z), turn.setFromEuler(tilt.set(0, b.yaw, 0)), size.set(length * .3, 1, length * .46))
        put(shadows)
      }
      if (b.mode === 'swim' && b.speed > .12) {
        const long = length * (.5 + 1.1 * min(1, b.speed / .6))
        matrix.compose(at.set(b.x, b.y + .012, b.z), turn.setFromEuler(tilt.set(0, b.yaw, 0)), size.set(long * .8, 1, long * 1.3))
        put(wakes)
      }
    }
    for (const c of scraps) {
      matrix.compose(at.set(c.x, c.y, c.z), turn.setFromEuler(tilt.set(c.seed, 9 * c.seed, 0)), size.setScalar(.008 + .006 * c.seed))
      put(bits)
    }
    // From further off nobody could tell a seed from the ground.
    for (const c of grain) {
      const d = c.wait > 0 ? Infinity : hypot(c.x - eye.x, c.y - eye.y, c.z - eye.z)
      if (d > 14 || outsideView(c.x - eye.x, c.z - eye.z, forward, slope, .5)) continue
      const spin = c.fall > 0 ? 9 * c.fall : 0
      matrix.compose(at.set(c.x, c.y, c.z), turn.setFromEuler(tilt.set(spin, 2 * PI * c.turn, spin)), size.setScalar(.016 + min(.014, .0026 * d)))
      put(seeds)
    }
    for (const mesh of all) {
      mesh.visible = mesh.count > 0
      if (!mesh.visible) continue
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.pose) mesh.pose.needsUpdate = mesh.look.needsUpdate = true
    }
  }
}
export { birdIds }
