import * as T from 'three'
import { block, gloss, merge, oval, part, plain, solid, speckle } from './foodParts.js'
import { presents } from './presents.js'
import { printedToy } from './toyPrint.js'
import { tools } from './sheet.js'
import { coverPrint, letterPrint } from './presentPrint.js'

// Local Y=0 is the palm. The faces look back at the walker along +Z.
// Only geometry and paint are shared, never the transform in someone's hand.
const { PI, sin, cos } = Math
const dark = 0x32241f, cream = 0xffedcb, gold = 0xf7bb33, scarlet = 0xc93126
const gem = (x, y, z, a, b, d, color, twist = 0, fine = .32) =>
  oval(x, y, z, a, b, d, color, [0, 0, twist], fine)
const hoop = (x, y, z, r, wire, c) =>
  part(new T.TorusGeometry(r, wire, 6, 24).rotateX(PI / 2).translate(x, y, z), c)
const thread = (pts, r, c) =>
  part(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), pts.length * 3, r, 5), c)
const sides = [-1, 1]
function bow(x, y, z, tint, k = 1) {
  return [
    ...sides.map(s => gem(x + s * .012 * k, y, z, .012 * k, .008 * k, .004 * k, tint, s * .24)),
    gem(x, y, z + .003 * k, .005 * k, .006 * k, .004 * k, tint),
  ]
}
// The tied end sits between thumb and forefinger. The thinner rubber at
// the crown picks up more skylight. Fold the thick rim back under the knot.
function balloon({ color }) {
  const shade = new T.Color(color), light = shade.clone().lerp(new T.Color(0xfffaf0), .19)
  const tint = new T.Color()
  const paint = (_, y) => tint.lerpColors(shade, light, Math.max(0, y - .11) * 4.6)
  return merge([
    solid([[-.02, .005], [-.017, .013], [-.012, .01], [-.004, .005], [.006, .005],
      [.019, .011], [.035, .036], [.055, .059], [.083, .082], [.114, .102],
      [.146, .116], [.18, .123], [.209, .122], [.237, .115], [.264, .101],
      [.288, .079], [.305, .052], [.314, .025], [.316, 0]], paint, 28),
    hoop(0, -.017, 0, .012, .002, color),
    gem(0, .002, 0, .012, .008, .009, color, .36),
  ])
}
function bear({ color, accent }) {
  const fur = speckle(color, 0xb5825c, .32)
  const bits = [
    gem(0, .001, 0, .055, .067, .046, fur, 0, .65),
    gem(0, -.003, .019, .039, .048, .032, accent, 0, .56),
    gem(0, .095, .002, .065, .058, .052, fur, 0, .68),
    gem(0, .08, .048, .03, .021, .018, accent, 0, .5),
    gem(0, .087, .066, .009, .006, .004, dark),
    thread([[-.009, .076, .065], [0, .073, .065], [.009, .076, .065]], .0009, dark),
    ...bow(0, .046, .041, scarlet, 1.27),
  ]
  for (const s of sides) {
    bits.push(gem(s * .05, .137, 0, .023, .024, .016, fur),
      gem(s * .05, .137, .011, .014, .015, .007, accent),
      gem(s * .024, .104, .05, .005, .0055, .004, dark),
      gem(s * .024 - .001, .106, .054, .0012, .0012, .0006, cream),
      gem(s * .059, .012, .007, .018, .041, .02, fur, s * .46, .46),
      gem(s * .072, -.015, .018, .013, .014, .012, accent),
      gem(s * .04, -.051, .036, .027, .025, .043, fur, .18 * s, .43),
      gem(s * .04, -.051, .075, .018, .017, .005, accent))
    for (let i = -1; i <= 1; i++)
      bits.push(gem(s * .04 + i * .006, -.043, .08, .0014, .0028, .0007, color))
  }
  return merge(bits)
}

function truck({ color }) {
  const bits = []
  function panel(x, y, z, w, h, d, paint) {
    bits.push(block(w, h, d, paint, { soft: Math.min(.004, h / 4, d / 4, w / 4), fine: .012 }).translate(x, y, z))
  }
  panel(0, .022, 0, .253, .017, .079, 0x353843)
  panel(-.091, .044, 0, .068, .034, .083, color)
  panel(-.09, .078, 0, .061, .038, .077, 0x96c3cb)
  panel(-.09, .098, 0, .072, .011, .086, color)
  panel(-.127, .036, 0, .039, .028, .079, color)
  panel(-.148, .035, 0, .003, .013, .043, 0x62656a)
  panel(-.145, .02, 0, .015, .012, .09, 0xbac7ca)
  panel(.038, .036, 0, .171, .013, .09, gold)
  for (const s of sides) {
    for (const x of [-.118, -.063]) panel(x, .075, s * .038, .007, .04, .007, color)
    panel(-.147, .037, s * .031, .005, .012, .011, cream)
    panel(.038, .06, s * .045, .17, .046, .007, gold)
    for (let i = 0; i < 5; i++) panel(-.033 + i * .035, .059, s * .049, .004, .039, .003, 0xe09b27)
    panel(.038 + s * .083, .06, 0, .007, .046, .089, gold)
    for (const x of [-.1, .025, .091]) {
      const wheel = (z, r, depth, paint) => part(new T.CylinderGeometry(r, r, depth, 20)
        .rotateX(PI / 2).translate(x, .012, s * z), paint)
      bits.push(wheel(.045, .023, .016, 0x25252a), wheel(.054, .012, .003, cream), wheel(.056, .005, .003, 0x586272))
    }
  }
  // Rest the rear axle on the palm so the thumb can curl around the tailgate.
  return merge(bits).translate(-.105, 0, .024)
}

function rings() {
  const bits = [solid([[-.079, 0], [-.079, .06], [-.072, .064], [-.062, .062], [-.062, 0]], 0x9b562d)]
  for (const [i, c] of [scarlet, 0xf28025, gold, 0x459863, 0x3274c4, 0x794c9f].entries()) {
    const y = -.047 + i * .029, r = .061 - i * .0065
    bits.push(solid([[-.014, .008], [-.014, r - .01], [-.011, r - .003], [-.006, r],
      [.005, r], [.012, r - .004], [.014, r - .01], [.014, .008]], c).translate(0, y, 0))
  }
  bits.push(gem(0, .13, 0, .021, .022, .021, scarlet, 0, .55))
  return merge(bits)
}

function doll({ kind, color, accent }) {
  const nest = kind === 'nest', skin = 0xffd5a4, y = nest ? .067 : .085, face = nest ? .031 : .036
  const bits = []
  if (nest) {
    bits.push(solid([[-.08, 0], [-.08, .032], [-.064, .045], [-.04, .054], [-.012, .058], [.012, .053],
      [.034, .039], [.05, .041], [.074, .039], [.092, .029], [.102, .015], [.105, 0]], color),
    hoop(0, -.01, 0, .0576, .0013, 0x812421), hoop(0, -.067, 0, .043, .0018, gold),
    gem(0, .061, .03, .03, .034, .014, gold), gem(0, -.026, .039, .035, .036, .02, cream, 0, .6))
    for (const [x, h, r] of [[0, -.015, .01], [-.014, -.036, .006], [.014, -.036, .006]]) {
      const z = x ? .058 : .059
      for (let i = 0; i < 5; i++)
        bits.push(gem(x + r * sin(i * 1.257), h + r * cos(i * 1.257), z, r * .56, r * .65, .0018, 0xe53a4d))
      bits.push(gem(x, h, z + .001, r * .52, r * .52, .002, gold))
    }
  } else {
    bits.push(solid([[-.059, 0], [-.059, .055], [-.056, .057], [-.01, .033], [.023, .028],
      [.04, .033], [.047, 0]], color), hoop(0, -.05, 0, .055, .0025, cream),
    gem(0, y + .009, -.009, .042, .045, .037, accent), ...bow(0, .035, .032, cream, .77))
    for (const s of sides) bits.push(
      gem(s * .017, -.074, 0, .011, .026, .011, skin),
      gem(s * .017, -.097, .004, .014, .01, .02, dark),
      gem(s * .039, .006, .005, .009, .035, .011, skin, s * .29),
      gem(s * .034, .027, .004, .015, .016, .015, color),
      gem(s * .044, y + .002, 0, .014, .032, .016, accent, s * .18),
      ...bow(s * .043, y + .021, .009, color, .64))
  }
  const z = nest ? .047 : .039
  bits.push(gem(0, y - .006, face - (nest ? 0 : .031), nest ? .024 : .036, nest ? .027 : .04, nest ? .017 : .035, skin, 0, .6))
  for (const s of sides) bits.push(
    gem(.01 * s, y - .003, z - .001, .0025, .0032, .002, dark),
    gem(.014 * s, y - .01, z - .002, .0045, .003, .0015, 0xe98375),
    gem(.01 * s, y + .014, z - .006, .014, .006, .0045, accent ?? dark, -.48 * s))
  bits.push(thread([[-.005, y - .015, z], [0, y - .017, z], [.005, y - .015, z]], .001, scarlet))
  return merge(bits)
}

function pail({ color }) {
  const bucket = solid([[-.068, 0], [-.068, .043], [-.061, .046], [.056, .061], [.058, .065],
    [.066, .065], [.066, .058], [-.059, .043], [-.059, 0]], color)
  const handle = Array.from({ length: 11 }, (_, i) => [.065 * cos(i * PI / 10), .04 + .039 * sin(i * PI / 10), -.054 * sin(i * PI / 10)])
  return merge([bucket, thread(handle, .0034, cream), hoop(0, .045, 0, .06, .002, cream),
    ...sides.map(s => gem(s * .062, .04, 0, .005, .008, .008, gold)),
    solid([[-.025, 0], [-.025, .005], [.137, .005], [.137, 0]], gold, 12).rotateZ(-.21),
    part(new T.TorusGeometry(.017, .0035, 7, 20).translate(.032, .146, 0), gold),
    block(.048, .062, .006, gold, { soft: .002, fine: .008 }).rotateZ(-.21).translate(-.007, -.018, 0)])
}

function flowers({ color }) {
  const bits = []
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = .024 * Math.sqrt(i), x = r * cos(a), z = r * sin(a), y = .185 - r * .55
    bits.push(thread([[x * .26, -.087, z * .26], [x * .15, .014, z * .15], [x, y, z]], .0028, 0x3a763e),
      oval(0, 0, 0, .014, .034, .005, 0x478f43, [.72, PI / 2 - a, 0], .32)
        .translate(x * .87, y - .036, z * .87),
      gem(x, y, z, .016, .023, .016, color))
    for (let p = 0; p < 6; p++) {
      const t = a + p * 2.4, out = .009 + p * .002
      bits.push(oval(0, 0, 0, .0145, .019, .0056, color, [.26 + p * .075, t, .23], .25)
        .translate(x + out * sin(t), y + .006 - p * .003, z + out * cos(t)))
    }
  }
  bits.push(solid([[-.003, .017], [.036, .028], [.08, .064], [.105, .082]], 0xe2bd82),
    hoop(0, .023, 0, .026, .004, scarlet), ...bow(0, .022, .027, scarlet))
  return merge(bits)
}

// Keep the sides, page edges and binding on a white strip of the same
// print. One draw also covers all six faces of the rounded letter blocks.
function printed(gift) {
  const { kind, color } = gift, cube = kind === 'block', book = kind === 'book'
  const material = printedToy(g => {
    const t = tools(g)
    if (cube) {
      g.scale(3, 3)
      letterPrint(t, gift)
    } else {
      t.rect(0, 0, 360, 256, '#fff')
      g.scale(2, 2)
      coverPrint(t, gift)
    }
  }, true, cube ? [144, 144] : [360, 256])
  if (cube) return new T.Mesh(block(.072, .072, .072, 0xffffff, { fine: .009 }), material)

  const bits = [], top = book ? .014 : .045
  function board(x, y, w, h, d, paint) {
    const geo = block(w, h, d, paint, { soft: Math.min(.002, h * .4), fine: .01 })
    const uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, .5, .03)
    bits.push(geo.translate(x, y, 0))
  }
  if (book) {
    board(0, -.009, .2, .004, .134, color)
    board(0, .0015, .195, .017, .128, 0xfceac6)
    for (let i = 0; i < 3; i++) board(0, -.005 + .005 * i, .1955, .0007, .1285, 0xc7a982)
    board(0, .012, .2, .004, .134, color)
    board(-.099, .0015, .008, .025, .134, color)
  } else {
    board(0, .002, .196, .026, .13, 0xe4c99c)
    board(0, .03, .2, .03, .134, color)
    board(0, -.008, .197, .005, .131, color)
  }
  const lid = part(new T.PlaneGeometry(.194, .128)).rotateX(-PI / 2).translate(0, top + .00025, 0)
  const side = part(new T.PlaneGeometry(.171, book ? .014 : .023)).translate(0, book ? .0015 : .03, book ? .0645 : .06725)
  for (const [geo, y, h] of [[lid, 0, 120], [side, 10, 31]]) {
    const uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (y + (1 - uv.getY(i)) * h) / 128)
    bits.push(geo)
  }
  return new T.Mesh(merge(bits).translate(-.078, 0, 0), material)
}

const build = { balloon, bear, truck, rings, doll, nest: doll, pail, flowers }
const reach = { balloon: .012, bear: .052, rings: .056, doll: .035, nest: .055, pail: .056, flowers: .019, block: .036 }
const made = new Map()
export function presentModel(id) {
  const gift = presents[id], { kind } = gift
  if (!made.has(id)) {
    const matte = kind === 'bear' || kind === 'flowers'
    made.set(id, gift.letter || gift.title ? printed(gift) : new T.Mesh(build[kind](gift), matte ? plain() : gloss()))
  }
  const group = new T.Group(), flat = kind === 'truck' || gift.title
  group.add(made.get(id).clone())
  return { group, hold: flat ? ['plate'] : ['wrap', reach[kind]], lips: new T.Vector3(), show() {} }
}
