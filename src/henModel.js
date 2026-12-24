import { blend, both, grain, ring, sculpture, shaped, skeleton, spineBones } from './animalModel.js'
import { put, smooth, stepping } from './animalPose.js'

// Hens, their rooster and their chicks. Drawn like the wild animals, with the bones of the ears
// carrying the wings. Facing south (+z), in metres.
const { PI, abs, cos, floor, hypot, max, min, sin } = Math
const mix = (a, b, t) => a + (b - a) * t
const clamp01 = t => max(0, min(1, t))

export const henRest = skeleton({
  spine: [[.25, -.06], [.25, .01], [.285, .075], [.34, .112], [.395, .135], [.388, .2]],
  tail: [[.3, -.13], [.335, -.168], [.365, -.2], [.392, -.225], [.415, -.243], [.435, -.255]],
  front: [[.02, .22, .05], [.02, .2, .04], [.02, .18, .05], [.02, .16, .05]],
  hind: [[.042, .2, -.005], [.052, .145, .035], [.044, .09, -.022], [.044, .01, .002]],
  ears: [[.066, .285, .05], [.074, .255, -.12]],
  jaw: [[.386, .162], [.38, .195]],
  wings: 1,
})
// `body` and its `edge` (the rim of each feather), the neck, the tail and the wing tips.
export const henCoats = {
  white: { body: 0xf1ede2, edge: 0xe9e4d8, neck: 0xf4f1e8, tail: 0xeeeade, tip: 0xe5dfd0 },
  brown: { body: 0x9c5a2c, edge: 0xc08149, neck: 0xb3682f, tail: 0x5a321c, tip: 0x7a431f },
  black: { body: 0x1d1c22, edge: 0x34343f, neck: 0x23222a, tail: 0x16161c, tip: 0x1a1a20 },
  speckled: { body: 0x85827f, edge: 0xd8d5cd, neck: 0xa8a49e, tail: 0x6a6763, tip: 0x75726f, bars: true },
  // The roosters: hackles and saddle in one colour, the breast and the sickles in another.
  'rooster red': { body: 0x7c3014, edge: 0x9c4a1d, neck: 0xd98a2b, tail: 0x12231f, tip: 0x5a2612, breast: 0x201713, rooster: true },
  'rooster white': { body: 0xf0ecdf, edge: 0xe8e2d2, neck: 0xf3e6bd, tail: 0xefeadb, tip: 0xe6dfcd, rooster: true },
  'rooster dark': { body: 0x3a1d16, edge: 0x5a2a1a, neck: 0xc9a04a, tail: 0x131c26, tip: 0x241612, breast: 0x15131a, rooster: true },
  chick: { body: 0xf3cf55, edge: 0xf8df86, neck: 0xf5d566, tail: 0xe9bf45, tip: 0xe6bb49, chick: true },
}

export const henGeometry = coat => shaped(henShape(coat))
export function henShape(coat = 'brown') {
  const rest = henRest, s = sculpture(rest, .1), c = henCoats[coat], { rooster, chick, bars } = c, flesh = 0xc02a22, horn = chick ? 0xd9a066 : 0xc9a254, shank = chick ? 0xd8974a : 0xc99a3a
  const barred = (z, y) => bars && sin(150 * z + 70 * y) > .1
  const fur = (t, up, side, p) => t > 6.4 ? c.neck : c.breast && up < .05 && t > 2.4 ? c.breast : barred(p[2], p[1]) ? c.edge : blend(c.body, c.edge, .55 * grain(floor(p[0] * 90), floor(p[1] * 90), floor(p[2] * 70)))
  s.tube((chick ? [
    [.225, -.12, .02, .02], [.22, -.1, .06, .055, .06], [.215, -.05, .098, .09, .095], [.22, .01, .1, .095, .095], [.245, .05, .09, .085, .09], [.29, .075, .078, .08, .08],
    [.335, .092, .07, .072, .072], [.368, .112, .067, .064, .062], [.387, .137, .059, .052, .05], [.391, .16, .041, .035, .034], [.39, .176, .012, .01, .01],
  ] : [
    [.297, -.158, .018, .018, .03], [.28, -.135, .046, .034, .062], [.258, -.09, .077, .056, .09], [.243, -.03, .09, .067, .098], [.242, .03, .087, .073, .094], [.258, .075, .07, .067, .08],
    [.292, .1, .049, .05, .058], [.33, .115, .034, .036, .038], [.364, .125, .0265, .027, .027], [.393, .137, .0245, .0225, .0225], [.398, .156, .0195, .0175, .0175], [.393, .17, .0115, .0105, .0105],
  ]).map(ring), spineBones, fur, { sides: 18 })
  const trunk = [[-.158, .297, .018, .018], [-.135, .28, .046, .034], [-.09, .258, .077, .056], [-.03, .243, .09, .067], [.03, .242, .087, .073], [.075, .258, .07, .067]]
  // A point on the skin of the body, `off` above it and `turn` round from the back.
  const onSkin = (x, z, turn, off) => {
    if (chick) return [x * sin(turn) * (.1 * (1 - ((z + .01) / .19) ** 2) ** .5 + off), .22 + cos(turn) * (.09 + off), z]
    const k = max(0, min(4, trunk.findIndex(r => r[0] > z) - 1)), [a, b] = [trunk[k], trunk[k + 1]], t = clamp01((z - a[0]) / (b[0] - a[0])), at = i => mix(a[i], b[i], t)
    return [x * sin(turn) * (max(.036, at(2)) + off), at(1) + cos(turn) * (max(.03, at(3)) + off), z]
  }
  // The bill.
  const k = chick ? 1.35 : 1
  s.tube([[0, .398, .162, .0095 * k, .0085 * k, .004], [0, .394, .181, .007 * k, .007 * k, .003], [0, .3865, .199, .0015, .002, .002]], 'head', () => horn, { sides: 8, steps: 2 })
  s.tube([[0, .388, .162, .008 * k, .003, .005], [0, .3855, .179, .0058 * k, .002, .004], [0, .3835, .192, .0014, .001, .0015]], 'jaw', () => blend(horn, 0x7a5a30, .25), { sides: 8, steps: 1 })
  both(x => {
    const eye = chick ? [.05, .4, .148, .011] : [.0195, .4035, .1535, .0062]
    s.ball([x * eye[0], eye[1], eye[2]], [eye[3] * .7, eye[3], eye[3]], 'head', chick ? 0x0d0a08 : (_, p) => hypot(p[1] - eye[1], p[2] - eye[2]) < .0034 ? 0x0c0806 : 0xd9822c, 12, [0, -.15 * x, 0])
    s.ball([x * (eye[0] + eye[3] * .68), eye[1] + .002, eye[2] + .002], [.0009, .0012, .0012], 'head', 0xffffff, 5)
    if (chick) return
    // Red skin round the eye, an ear lobe and the wattles.
    s.ball([x * .0178, .4, .153], [.004, .0115, .0125], 'head', flesh, 9)
    s.ball([x * .0205, .389, .139], [.0035, .0068, .0055], 'head', coat.includes('white') ? 0xf0e9dc : 0xc8362a, 8)
    const long = rooster ? .03 : .014
    s.ball([x * .0085, .383 - long * .72, .163], [.003, long, .0115 + long * .16], 'head', flesh, 9, [.12, .1 * x, 0])
  })
  // The comb: a plate of flesh with points, taller on the rooster.
  if (!chick) {
    const high = rooster ? .044 : .017, points = rooster ? 6 : 5, from = .112, to = .178, n = 26, position = [], index = []
    for (let i = 0; i <= n; i++) {
      const t = i / n, z = mix(to, from, t), foot = .4 + .021 * sin(PI * clamp01(1.08 - t * .92)) - .004, saw = abs(((t * points) % 1) - .5) * 2, top = foot + high * (.42 + .58 * (1 - saw)) * sin(PI * (.1 + .84 * t)) ** .6
      for (const w of [-1, 1]) position.push(w * .0042, foot, z, w * .0016, top, z - high * .16)
    }
    for (let i = 0; i < n; i++) { const a = 4 * i, b = a + 4; index.push(a, b, a + 1, a + 1, b, b + 1, a + 2, a + 3, b + 2, a + 3, b + 3, b + 2, a + 1, b + 1, a + 3, a + 3, b + 1, b + 3) }
    s.add(position, (_, p) => blend(0x9c1d18, 0xd63b2e, clamp01((p[1] - .405) / high)), index, 'head')
  }
  // Bare shanks with three toes before and one behind.
  both((x, side) => {
    const [a, b, d, e] = rest.legs[side === 'L' ? 2 : 3], thigh = c.breast ?? c.body, along = (p, q, t) => p.map((v, i) => mix(v, q[i], t))
    s.tube([[...along(a, b, -.2), .03, .036, .036], [...along(a, b, .5), .03, .034, .034], [...b, .024, .028, .028], [...along(b, d, .55), .015, .017, .017], [...along(b, d, 1), .0075, .008, .008]], ['hind' + side + 0, 'hind' + side + 1], () => thigh, { sides: 10, steps: 2 })
    s.tube([[...along(b, d, .9), .0068, .007, .007], [...d, .0072, .0078, .0078], [...along(d, e, .5), .0058, .006, .006], [...e, .0065, .0065, .006]], ['hind' + side + 1, 'hind' + side + 2], () => shank, { sides: 8, steps: 2 })
    for (const [turn, long] of [[-.55, .042], [0, .05], [.55, .042], [PI, .024]]) {
      const tip = [e[0] + sin(turn) * long, .004, e[2] + cos(turn) * long]
      s.tube([[e[0], .009, e[2], .0052, .0052, .0052], [...along([e[0], .0065, e[2]], tip, .6), .0044, .0044, .0044], [...tip, .003, .003, .003]], 'hind' + side + 2, () => shank, { sides: 6, steps: 1 })
      s.tube([[...tip, .0024, .0024, .0024], [tip[0] + sin(turn) * .009, .0015, tip[2] + cos(turn) * .009, .0006, .0006, .0006]], 'hind' + side + 2, () => 0x4a3a28, { sides: 5, steps: 1 })
    }
    if (rooster) s.tube([[d[0] - x * .003, .045, -.018, .0036, .0036, .0036], [d[0] - x * .011, .047, -.038, .0009, .0009, .0009]], 'hind' + side + 2, () => 0xb9a27a, { sides: 6, steps: 1 })
  })
  // The wings, a shield of feathers over each side.
  both((x, side) => {
    const [px, py, pz] = rest.ears[side === 'L' ? 0 : 1], long = chick ? .1 : .2, rows = 11, across = 6, position = [], index = [], tint = []
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= across; j++) {
      // Rounded at the shoulder, and drawn out to a tip over the tail.
      const t = i / rows, v = j / across, wide = min(1, .35 + 3.2 * t) * (1 - t ** 2.6) + .07, z = pz - long * t - .02 * v * (1 - t), [a, y, b] = onSkin(x, z, 1.12 - .1 * t + (v - .42) * 1.25 * wide, .005 + .007 * sin(PI * v) + .012 * t * t)
      position.push(a, y, b)
      const row = t > .55 ? c.tip : c.body
      tint.push(barred(pz - long * t, y) ? c.edge : blend(row, c.edge, .5 * grain(floor(t * 9), floor(v * 5)) + (j % 2 ? .12 : 0)))
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < across; j++) { const a = i * (across + 1) + j, b = a + across + 1; index.push(...x > 0 ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, a + 1, b, b + 1]) }
    s.add(position, i => tint[i], index, 'ear' + side)
    if (chick) return
    // The long feathers along its lower edge.
    s.blades(Array.from({ length: 13 }, (_, i) => {
      const t = .3 + .05 * i, wide = (1 - t ** 2.6) + .07, from = onSkin(x, pz - long * t + .035, 1.12 - .1 * t + .5 * wide, .008 + .008 * t), to = onSkin(x, pz - long * t - .04, 1.12 - .1 * t + .56 * wide, .011 + .01 * t)
      return [from, to, .0085, c.tip, blend(c.tip, c.edge, .5), [.4 * x, -.9, 0]]
    }), 'ear' + side)
  })
  if (chick) {
    s.blades(Array.from({ length: 420 }, (_, i) => {
      const a = 2 * PI * grain(i, 1), z = mix(-.12, .09, grain(i, 2)), r = .096 * (1 - ((z + .01) / .16) ** 2) ** .5, p = [cos(a) * r, .22 + sin(a) * r * .93, z]
      return [p, [p[0] * 1.14, p[1] + sin(a) * .014 + .002, p[2] - .016], .0035, c.body, c.edge, [-sin(a), cos(a), 0]]
    }), ['hips', 'waist', 'chest'])
    return s.finish()
  }
  // Small feathers that break the outline of the back and the breast.
  const scales = [], rows = [[.28, -.135, .046, .034, .062], [.258, -.09, .077, .056, .09], [.243, -.03, .09, .067, .098], [.242, .03, .087, .073, .094], [.258, .075, .07, .067, .08], [.292, .1, .049, .05, .058]]
  for (let i = 0; i < 520; i++) {
    const t = 4.98 * grain(i, 1), k = floor(t), f = t - k, at = n => mix(rows[k][n], rows[k + 1][n], f), a = 2 * PI * grain(i, 2), up = cos(a), out = sin(a), high = up > 0 ? at(3) : at(4)
    const p = [out * at(2), at(0) + up * high, at(1)], colour = c.breast && up < .05 && t > 1.6 ? c.breast : c.body, long = .02 + .012 * grain(i, 3)
    scales.push([p, [p[0] + out * .0045, p[1] + up * .0045 - .004, p[2] - long], .0062, colour, barred(p[2], p[1]) || i % 3 ? blend(colour, c.edge, .7) : colour, [up, -out, 0]])
  }
  s.blades(scales, ['hips', 'waist', 'chest'])
  // Hackles hang down the neck, long and golden on a rooster.
  const hackles = [], neck = [[.292, .1, .049, .05], [.33, .115, .034, .036], [.364, .125, .0265, .027], [.39, .134, .024, .0225]]
  for (let i = 0; i < (rooster ? 330 : 190); i++) {
    const t = 2.98 * grain(i, 5), k = floor(t), f = t - k, at = n => mix(neck[k][n], neck[k + 1][n], f), a = 2 * PI * grain(i, 6), up = cos(a), out = sin(a), long = (rooster ? .05 : .027) * (.75 + .5 * grain(i, 7))
    const p = [out * at(2), at(0) + up * at(3) * .35, at(1) - up * at(3) * .94]
    hackles.push([p, [p[0] * (rooster ? 1.5 : 1.3), p[1] - long * .92, p[2] - up * long * .42 - .006], rooster ? .0042 : .0046, c.neck, rooster ? blend(c.neck, c.body, .45 * grain(i, 8)) : blend(c.neck, c.edge, .6), [up, -.35 * out, .94 * out]])
  }
  s.blades(hackles, ['chest', 'neck', 'head'])
  // The tail: a steep fan, and on a rooster sickles that arch over it.
  const bones = ['tail0', 'tail1', 'tail2'], fan = []
  for (let i = 0; i < 14; i++) {
    const u = i / 13 * 2 - 1, long = (rooster ? .13 : .115) * (1 - .16 * u * u), low = .3 - .012 * abs(u)
    for (const [off, k] of [[0, 1], [.006, .82]]) fan.push([[u * .012, low - off, -.125], [u * .052, low + long * k * (.86 - .32 * abs(u)), -.13 - long * k * (.7 + .1 * abs(u))], .0125, c.tail, i % 3 ? c.tail : blend(c.tail, c.edge, .4), [0, .6, -.8]])
  }
  s.blades(fan, bones)
  if (rooster) {
    for (let i = 0; i < 11; i++) {
      const u = (i - 5) / 5, long = 1 - .34 * abs(u) - .12 * (i % 2), wide = .0095, sheen = blend(c.tail, coat === 'rooster white' ? 0xd8cfb8 : 0x1f6a55, .25 + .35 * grain(i, 9))
      s.tube(Array.from({ length: 8 }, (_, j) => {
        const t = j / 7, a = 2.35 * t * long
        return [u * (.012 + .03 * t), .3 + .125 * long * sin(a) + .05 * t, -.128 - .125 * long * (1 - cos(a)) - .055 * t, wide * (t > .9 ? .3 : 1 - .25 * t), .0016, .0016]
      }), ['tail0', 'tail1', 'tail2', 'tail3'], () => sheen, { sides: 6, steps: 2 })
    }
    // Saddle feathers fall on both sides of the tail.
    both(x => s.blades(Array.from({ length: 80 }, (_, i) => {
      const z = mix(-.135, -.075, grain(i, 41)), turn = mix(.15, .95, grain(i, 42))
      return [onSkin(x, z, turn, .003), onSkin(x, z - .03 - .02 * grain(i, 43), turn + .5, .008), .0036, c.neck, blend(c.neck, c.body, .5 * grain(i, 44)), [0, .2, 1]]
    }), 'hips'))
  }
  return s.finish()
}

// `peck`, `scratch`, `flap`, `crow`, `ruffle` and `roost` go from 0 to 1.
const feet = []
export function henPose(b, rest) {
  const { go, phase, gait, look, tip, time, seed, peck = 0, scratch = 0, flap = 0, crow = 0, sit = 0, alert = 0, gape = 0, low = 0 } = b
  const wave = 2 * PI * phase, run = gait === 'trot' ? go : 0, still = 1 - go
  stepping(rest, 'hen', gait === 'trot' ? 'trot' : 'walk', phase, go, feet)
  // The hind feet are the only ones. A step throws the head forward, and then the body catches up.
  const nod = go * (1 - .6 * run) * sin(2 * wave + 1.1), kick = sin(9.5 * time + seed), beat = sin(30 * time + seed), dip = smooth(peck), c = smooth(crow), down = smooth(sit)
  for (const n of [2, 3]) {
    const x = n === 3 ? -1 : 1, mine = (kick > 0) === (n === 2)
    put(feet[n], x * .05, .01 + (mine ? .03 * abs(kick) : 0), mine ? -.075 * abs(kick) : .03, mine ? .5 : 0, scratch * still)
    put(feet[n], x * .042, .008, .02, 0, down)
  }
  const jab = dip * (.5 + .5 * sin(15 * time + seed))
  return {
    lift: -.125 * down - .012 * dip + .008 * go * sin(2 * wave) + .012 * flap * beat + .012 * c, shift: .012 * dip,
    bend: [-.66 * dip + .5 * c - .16 * run - .12 * scratch * still + .1 * low * 0 - .05 * low, -.06 * dip + .05 * c, -.62 * dip + .24 * c + .16 * nod + .18 * alert - .2 * run - .5 * low, -.6 * dip - .18 * jab + .1 * c - .24 * nod - .12 * down + .1 * alert, 1.12 * dip + .3 * jab - .62 * c + .1 * nod + .24 * run + .5 * low + tip],
    yaw: [.05 * go * sin(wave), 0, .2 * look, .45 * look, .5 * look], roll: b.cock ?? 0,
    // The wings beat, or droop a little in the heat of a chase.
    ears: [-.1 * flap, -.1 * flap], fan: [.02 + 1.25 * flap, .02 + 1.25 * flap], rise: [.03 + .16 * run + flap * (1.25 + .75 * beat), .03 + .16 * run + flap * (1.25 + .75 * beat)],
    tail: [0, .02, .04, .05, .06].map(v => v + .06 * go * sin(wave) - .35 * c * v * 8 + .3 * dip * .2 - .16 * down), wag: .08 * sin(1.3 * time + seed) ** 5, jaw: .55 * gape, feet,
  }
}
