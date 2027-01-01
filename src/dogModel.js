import { blend, boneOf, both, grain, legNames, limb, ring, sculpture, shaped, skeleton, spineBones } from './animalModel.js'
import { put, smooth, stepping } from './animalPose.js'

// A yard dog of no breed, somewhere between a shepherd and a laika. It is drawn like the wild
// animals: one skin over a few bones, standing and facing south (+z), in metres.
const { PI, abs, cos, floor, hypot, max, min, sin } = Math
const mix = (a, b, t) => a + (b - a) * t
const clamp01 = t => max(0, min(1, t))

const frame = {
  spine: [[.56, -.3], [.575, -.08], [.57, .15], [.62, .29], [.8, .42], [.755, .655]],
  tail: [[.585, -.4], [.545, -.47], [.48, -.52], [.405, -.555], [.33, -.57], [.255, -.565]],
  front: [[.085, .47, .2], [.1, .335, .135], [.092, .125, .17], [.092, .02, .195]],
  hind: [[.085, .5, -.3], [.112, .335, -.2], [.096, .165, -.38], [.096, .02, -.335]],
  ears: [[.052, .872, .425], [.082, .978, .415]],
  jaw: [[.772, .475], [.728, .635]],
}
export const dogRest = skeleton(frame)
// A narrower stride and high, black-backed ears above a long white bib.
// The brush trails almost a body length behind the hips.
export const foxRest = skeleton({ ...frame,
  ears: [[.052, .872, .425], [.095, 1.029, .39]],
  tail: [[.585, -.4], [.516, -.53], [.41, -.68], [.34, -.85], [.31, -1.03], [.36, -1.19]],
})
const russet = { back: 0x9b401a, flank: 0xd76623, under: 0xffedcd, leg: 0x281c18, face: 0xcf561d, nose: 0xd38347, ear: 0x241812, tail: 0x99401b, eye: 0x9c5814, chest: 0xffefd1 }
// `back`, `flank`, `under`, the legs, the face and the muzzle.
export const dogCoats = {
  shepherd: { back: 0x1f1b19, flank: 0x9a6a3d, under: 0xc09a68, leg: 0xa87a48, face: 0x8a5d36, nose: 0x1b1715, ear: 0x2a221d, tail: 0x3a2b20, eye: 0x6b3a14 },
  wolf: { back: 0x4f4c49, flank: 0x827d76, under: 0xcfc9bd, leg: 0xbab2a4, face: 0x77726b, nose: 0x3b3734, ear: 0x3f3b38, tail: 0x5d5853, eye: 0xa5752c },
  black: { back: 0x17161a, flank: 0x1d1b1f, under: 0x2b2724, leg: 0x7d4c28, face: 0x19181b, nose: 0x2a211c, ear: 0x141316, tail: 0x151418, eye: 0x7a4313, tan: 0x9c6231, chest: 0xd9d4c8 },
  red: { back: 0x8a5226, flank: 0xa9672f, under: 0xe6dac3, leg: 0xdccfb6, face: 0xa3622c, nose: 0xe2d6c0, ear: 0x7c4720, tail: 0xb87a42, eye: 0x7b4a1b, chest: 0xeae1cf },
}

export const dogGeometry = coat => shaped(dogShape(coat))
export function dogShape(coat = 'shepherd', dog) {
  const fox = coat === 'fox', rest = fox ? foxRest : dogRest
  const s = sculpture(rest, .24, fox ? undefined : dog), c = fox ? russet : dogCoats[coat]
  const fleck = p => .35 * grain(floor(p[0] * 60), floor(p[1] * 60), floor(p[2] * 40))
  const fur = (t, up, side, p) => {
    // The nose, the muzzle, the mask and the neck, from the front to the back.
    if (t > 15.4) return 0x0c0a0a
    if (fox && t > 9.6 && up < -.14) return c.under
    if (t > 12.6) return blend(c.nose, c.face, clamp01((13.6 - t) + .3 * up))
    if (t > 10) return c.tan && up < .2 && abs(side) > .5 ? c.tan : blend(c.face, up > .3 ? c.back : c.under, up > .3 ? .35 * up : clamp01(-up * .9))
    if (up < -.45 && t > 4.2 && t < 9.6 && c.chest) return c.chest
    if (up < -.62) return c.under
    return blend(blend(c.flank, c.back, clamp01((up + .02) * 2.1)), c.under, clamp01(-up * .7) + .3 * fleck(p))
  }
  s.tube([
    [.565, -.435, .03, .03, .04], [.56, -.405, .082, .07, .09], [.553, -.32, .112, .09, .122], [.545, -.19, .1, .09, .118], [.542, -.03, .112, .095, .142], [.54, .1, .122, .102, .17],
    [.555, .2, .117, .115, .172], [.6, .285, .108, .118, .15], [.665, .345, .1, .104, .128], [.735, .385, .089, .088, .104], [.803, .42, .081, .07, .077], [.819, .463, .084, .062, .066],
    [.803, .508, .07, .05, .052], [.78, .55, .045, .034, .026], [.77, .605, .036, .029, .02], [.762, .645, .029, .024, .016], [.757, .662, .013, .012, .008],
  ].map(ring), spineBones, fur, { sides: 22 })
  // The lower jaw, the tongue, and the teeth it shows.
  s.tube([[.765, .455, .04, .012, .03], [.75, .5, .038, .012, .026], [.737, .555, .029, .01, .018], [.731, .605, .023, .009, .014], [.73, .636, .016, .008, .011], [.731, .645, .005, .004, .005]].map(ring), 'jaw', (t, up) => up > .3 ? 0x5e2a2a : blend(c.nose, c.under, clamp01(.8 - .25 * t)), { sides: 12, steps: 2 })
  s.ball([0, .75, .567], [.0185, .005, .055], 'jaw', 0xb95c62, 9, [.06, 0, 0])
  s.ball([0, .754, .55], [.027, .012, .07], 'head', 0x3a1518, 8, [.12, 0, 0])
  both(x => {
    const tooth = (at, tip, w, bone) => s.tube([[...at, w, w, w], [...tip, w * .2, w * .2, w * .2]], bone, () => 0xf0ead8, { sides: 6, steps: 1 })
    tooth([x * .0165, .756, .634], [x * .0165, .732, .638], .0052, 'head')
    tooth([x * .0145, .733, .624], [x * .015, .757, .626], .0046, 'jaw')
    for (let i = 0; i < 4; i++) tooth([x * (.019 + .0022 * i), .757 + .002 * i, .612 - .024 * i], [x * (.0185 + .0022 * i), .744 + .002 * i, .611 - .024 * i], .0052, 'head')
    for (let i = 0; i < 3; i++) tooth([x * (.0165 + .0028 * i), .738 + .003 * i, .6 - .026 * i], [x * (.0165 + .0028 * i), .751 + .003 * i, .6 - .026 * i], .005, 'jaw')
    for (const u of [.004, .011]) { tooth([x * u, .755, .652], [x * u, .745, .653], .003, 'head'); tooth([x * u * .9, .733, .64], [x * u * .9, .742, .641], .0028, 'jaw') }
  })
  s.ball([0, .777, .658], [.0185, .0145, .0135], 'head', 0x0e0c0d, 10)
  both((x, k) => {
    const leg = (from, to) => (t, up, side) => t < from ? blend(c.flank, c.back, .25 + .25 * up) : t < to ? blend(c.flank, c.leg, (t - from) / (to - from)) : c.leg
    limb(s, rest, 'front' + k, [[.05, .085], [.046, .068], [.036, .044], [.03, .034], [.026, .029], [.027, .027], [.032, .026]], leg(1.4, 3))
    limb(s, rest, 'hind' + k, [[.06, .115], [.057, .095], [.042, .058], [.028, .036], [.0245, .031], [.026, .027], [.031, .025]], leg(1.6, 3.2))
    // Paws with four toes and blunt claws.
    for (const name of ['front', 'hind']) {
      const [cx, , cz] = rest.legs[legNames.indexOf(name + k)][3]
      s.ball([cx, .024, cz + .012], [.035, .024, .043], name + k + 2, c.leg, 10)
      for (let i = -1.5; i <= 1.5; i++) {
        const tx = cx + .0165 * i, tz = cz + .05 - .006 * abs(i)
        s.ball([tx, .0165, tz], [.0105, .0155, .019], name + k + 2, c.leg, 7)
        s.tube([[tx, .015, tz + .013, .0036, .0036, .0036], [tx, .007, tz + .028, .0012, .0012, .0012]], name + k + 2, () => 0x1f1a17, { sides: 5, steps: 1 })
      }
    }
    // A pricked ear, dark behind and pale within.
    const [a, b] = rest.pieces[boneOf['ear' + k]], at = t => a.map((v, i) => mix(v, b[i], t))
    const ear = fox ?
      [[...at(-.16), .049, .049, .042], [...at(.16), .047, .036, .026], [...at(.6), .025, .021, .009], [...at(1), .003, .003, .003]] :
      [[...at(-.15), .034, .014, .014], [...at(.2), .036, .009, .01], [...at(.6), .024, .006, .007], [...at(1), .003, .003, .003]]
    s.tube(ear, 'ear' + k, (t, up, side, p) => p[2] > at(t / 3)[2] + .004 ? blend(c.under, 0xb08a78, .5) : c.ear, { sides: 12, steps: 3 })
    s.ball([x * .0505, .829, .507], [.0125, .0135, .0125], 'head', (_, p) => hypot(p[0] - x * .061, p[1] - .829, p[2] - .5145) < .0095 ? 0x080606 : c.eye, 14, [0, .5 * x, 0])
    s.ball([x * .0608, .8345, .5165], [.0021, .0026, .0026], 'head', 0xffffff, 5)
    // The brow over the eye gives it its frown.
    s.tube([[x * .03, .848, .525, .008, .007, .007], [x * .05, .8505, .514, .0095, .0075, .0075], [x * .068, .845, .49, .007, .006, .006]], 'head', () => c.tan ?? blend(c.face, c.back, .45), { sides: 7, steps: 2 })
    s.ball([x * .034, .764, .59], [.0065, .011, .045], 'head', 0x17100f, 7)
  })
  // The tail and its brush.
  const bones = ['tail0', 'tail1', 'tail2', 'tail3', 'tail4'], line = rest.tail
  const core = fox ? [.045, .075, .092, .106, .083, .012] : [.034, .032, .031, .028, .021, .006]
  s.tube([[0, .575, -.36, .03, .03, .03], ...line.map((p, i) => [...p, core[i], core[i], core[i]])], ['hips', ...bones], (t, up) => fox && t > 4.86 ? c.under : blend(c.tail, up > 0 ? c.back : c.under, .35 * abs(up)), { sides: 10, steps: 2 })
  const hair = []
  for (let i = 0; i < 330; i++) {
    const t = (i + grain(i, 1)) / 330 * 4.95, k = min(4, floor(t)), f = t - k, p = [0, 1, 2].map(n => mix(line[k][n], line[k + 1][n], f)), a = 2 * PI * grain(i, 2), r = mix(core[k], core[k + 1], f), way = [0, 1, 2].map(n => line[k + 1][n] - line[k][n]), l = hypot(...way)
    const n = [cos(a), sin(a) * -way[2] / l, sin(a) * way[1] / l], long = .045 + .04 * grain(i, 4), from = p.map((v, j) => v + n[j] * r * .8)
    const tint = fox && t > 3.81 ? c.under : c.tail
    hair.push([from, from.map((v, j) => v + n[j] * long * .45 + way[j] / l * long), .005, blend(tint, tint === c.under ? tint : c.back, .5 * grain(i, 6)), blend(tint, c.under, .25 + .5 * grain(i, 7)), [n[1], -n[0], .01]])
  }
  s.blades(hair, bones)
  // The ruff round the neck and shoulders, and the breeches.
  const ruff = [], hem = [[.6, .285, .108, .118, .15], [.665, .345, .1, .104, .128], [.735, .385, .089, .088, .104]]
  for (let i = 0; i < 560; i++) {
    const t = 1.98 * grain(i, 11), k = floor(t), f = t - k, at = n => mix(hem[k][n], hem[k + 1][n], f), a = 2 * PI * grain(i, 12), up = cos(a), side = sin(a), high = up > 0 ? at(3) : at(4), tilt = .75
    const p = [side * at(2) * .95, at(0) + up * high * .95 * tilt, at(1) - up * high * .95 * .55], out = [side, up * tilt, -up * .55], long = .035 + .035 * grain(i, 13) + (up < -.2 ? .02 : 0)
    const root = c.chest && up < -.45 ? c.chest : up > .1 ? c.back : c.flank
    ruff.push([p, [p[0] + out[0] * long * .5, p[1] + out[1] * long * .4 - long * .55, p[2] + out[2] * long * .4 - long * .6], .0055, root, blend(root, c.under, .15 + .4 * grain(i, 14)), [out[1], -out[0], .01]])
  }
  s.blades(ruff, ['chest', 'neck', 'waist'])
  both((x, k) => s.blades(Array.from({ length: 70 }, (_, i) => {
    const y = mix(.36, .54, grain(i, 21)), p = [x * (.1 + .03 * (grain(i, 22) - .5)), y, -.36 - .06 * grain(i, 23)]
    return [p, [p[0] * 1.02, p[1] - .06 - .03 * grain(i, 24), p[2] - .035], .006, c.flank, blend(c.under, c.flank, .4 * grain(i, 25)), [x, 0, 0]]
  }), ['hips', 'hind' + k + 0]))
  // The hair along the spine, which stands up in anger.
  s.blades(Array.from({ length: 170 }, (_, i) => {
    const z = mix(-.3, .27, grain(i, 31)), x = .06 * (grain(i, 32) - .5), y = .633 + .02 * smooth(clamp01((z + .05) / .3)) - 2 * x * x
    return [[x, y, z], [x * 1.3, y + .006 + .007 * grain(i, 33), z - .05], .005, c.back, blend(c.back, c.flank, .3 * grain(i, 34)), [1, 0, 0]]
  }), ['hips', 'waist', 'chest'])
  // A leather collar.
  if (!fox) s.tube([[.68, .3535, .1015, .104, .1265], [.7, .365, .0985, .1, .1215]].map(ring), ['chest', 'neck'], () => 0x3d2616, { sides: 18, steps: 1 })
  return s.finish()
}

// Where the chain is hooked to the collar, before the bones move it.
export const collar = [0, .59, .43]

// `lie`, `sit`, `rear` (up on its hind legs), `low` (the head down, stalking), `bark` and `snarl`
// go from 0 to 1. So does `wags`.
const feet = []
export function dogPose(b, rest) {
  const { go, phase, gait, look, tip, time, seed, lie = 0, sit = 0, rear = 0, low = 0, bark = 0, snarl = 0, wags = 0, alert = 0, eat = 0, pant = 0, doze = 0 } = b
  const wave = 2 * PI * phase, fast = gait === 'bound' ? go : 0, trot = gait === 'trot' ? go : 0, still = 1 - go
  stepping(rest, 'dog', gait || 'walk', phase, go, feet)
  const flex = fast * sin(wave + .4), breath = .5 + .5 * sin((pant > .3 ? 13 : 1.7) * time + seed), l = smooth(lie), s = smooth(sit) * (1 - l), r = smooth(rear)
  for (const n of [0, 1]) {
    const x = n ? -1 : 1
    put(feet[n], x * .1, .022, .5, 0, l)
    put(feet[n + 2], x * .14, .022, -.13, 0, l)
    put(feet[n], x * .085, .02, .16, 0, s)
    put(feet[n + 2], x * .125, .02, -.16, 0, s)
    // Up against the chain it paws the air.
    put(feet[n], x * .095, .78 + .05 * sin(9 * time + 2.4 * n), .33 + .06 * cos(9 * time + 2.4 * n), -.9, r)
    put(feet[n + 2], x * .12, .02, -.26, 0, r)
    // Braced for the next bark.
    put(feet[n], x * .125, .02, .24, 0, still * (1 - l) * (1 - s) * (1 - r) * max(low, .7 * snarl))
  }
  const curl = b.curl ?? 0, thrust = bark, neck = mix(.1 * alert - .62 * low - 1.18 * eat - .1 * trot, -.12 - .5 * doze, l) - .2 * r
  return {
    lift: -.375 * l - .15 * s + .03 * r - .05 * low * still * (1 - l) + fast * (.09 * max(0, sin(wave - .7)) - .05) + (.012 * go + .018 * trot) * sin(2 * wave) + .012 * thrust * still, shift: -.03 * s + .035 * thrust - .05 * r,
    bend: [mix(mix(-.02, .62, s), .02, l) - .42 * flex + .92 * r - .07 * low - .16 * eat, mix(0, .1, s) + .7 * flex + .06 * r, -.1 * flex - .12 * eat + .04 * breath * pant, neck + .3 * thrust - .28 * s - .2 * fast, mix(-.06, -.12 + .1 * doze, l) + .5 * low + .16 * thrust + .5 * eat - .32 * s - .5 * r + .26 * fast + .2 * eat * sin(8 * time) + tip],
    yaw: [.03 * go * sin(wave) + .05 * wags * sin(11 * time) - .27 * curl, .3 * curl, .35 * curl - .03 * go * sin(wave), .5 * look, .5 * look], roll: .1 * b.cock || 0,
    // Forward when it listens, flat in anger or when it is pleased.
    ears: [-.75 * max(snarl, .6 * wags, fast) + .05 * sin(2.3 * time + seed) ** 7, -.75 * max(snarl, .6 * wags, fast) + .05 * sin(1.9 * time + seed + 1) ** 7], fan: [.15 + .35 * max(snarl, .7 * wags) + .2 * doze, .15 + .35 * max(snarl, .7 * wags) + .2 * doze],
    // Hanging, stiff and high, or streaming behind.
    tail: [0, .1, .2, .25, .3].map((v, i) => -mix(mix(v * .2, .95 + .28 * i, clamp01(max(.8 * snarl, .75 * wags, .5 * alert, .45 * trot))), .55 + .12 * i, max(l * .9, fast))), wag: wags * .55 * sin(11 * time) + .12 * snarl * sin(5 * time) + .06 * alert * sin(2 * time) - .64 * curl,
    jaw: .62 * thrust + .17 * max(snarl, pant * (.8 + .4 * breath)) + eat * .16 * (1 + sin(8 * time)) - .11, feet,
  }
}

export function foxPose(state, rest) {
  const p = dogPose(state, rest)
  const sway = sin(state.time * 3.2)
  p.tail = p.tail.map((_, i) => -.13 * state.go + .047 * sin(state.time * 3 - i * .65))
  p.jaw = -.13
  p.wag = .085 * sway - state.look * .16
  return p
}
