import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { block, gloss, merge, oval, part, plain, solid, speckle } from './foodParts.js'
import { bow, giftShapes } from './giftShapes.js'
import { presents } from './presents.js'
import { printedToy } from './toyPrint.js'
import { tools } from './sheet.js'
import { coverPrint, letterPrint } from './presentPrint.js'

// Local Y=0 is the palm. The faces look back at the walker along +Z.
// Only geometry and paint are shared, never the transform in someone's hand.
const { PI, sin, cos } = Math
const scarlet = 0xc93126
const gem = (x, y, z, a, b, d, color, twist = 0, fine = .32) =>
  oval(x, y, z, a, b, d, color, [0, 0, twist], fine)
const hoop = (x, y, z, r, wire, c, sides = 24) =>
  part(new T.TorusGeometry(r, wire, 6, sides).rotateX(PI / 2).translate(x, y, z), c)
const thread = (pts, r, c) =>
  part(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), pts.length * 3, r, 5), c)
// The tied end sits between thumb and forefinger. The thinner rubber at
// the crown picks up more skylight. Fold the thick rim back under the knot.
function balloon({ color }, shelf = false) {
  const shade = new T.Color(color), cream = new T.Color(0xfffaf0), light = shade.clone().lerp(cream, .19)
  const tint = new T.Color()
  const paint = (x, y, z) => {
    tint.lerpColors(shade, light, Math.max(0, y - .11) * 4.6)
    // The unlit shop batch needs the bright reflection of the window
    // baked into the rubber. In hand the glossy material catches it.
    if (shelf) {
      const gleam = Math.max(0, 1 - ((y - .248) / .046) ** 2 - ((x + .05) / .04) ** 2)
      tint.lerp(cream, (z < 0 ? .64 : .34) * gleam ** 2)
    }
    return tint
  }
  return merge([
    solid([[-.02, .005], [-.017, .013], [-.012, .01], [-.004, .005], [.006, .005],
      [.019, .011], [.035, .036], [.055, .059], [.083, .082], [.114, .102],
      [.146, .116], [.18, .123], [.209, .122], [.237, .115], [.264, .101],
      [.288, .079], [.305, .052], [.314, .025], [.316, 0]], paint, shelf ? 20 : 28),
    hoop(0, -.017, 0, .012, .002, color, shelf ? 12 : 24),
    gem(0, .002, 0, .012, .008, .009, color, .36),
  ])
}
function toy(gift) {
  const bits = []
  giftShapes[gift.kind](gift, {
    speckle,
    gem: (...args) => bits.push(gem(...args)),
    thread: (...args) => bits.push(thread(...args)),
    hoop(x, y, z, r, wire, c, upright) {
      bits.push(upright ? part(new T.TorusGeometry(r, wire, 7, 20).translate(x, y, z), c) : hoop(x, y, z, r, wire, c))
    },
    solid(profile, color, y, twist, sides) {
      const g = solid(profile, color, sides)
      if (y) g.translate(0, y, 0)
      if (twist) g.rotateZ(twist)
      bits.push(g)
    },
    panel(x, y, z, w, h, d, color, twist, options) {
      const g = block(w, h, d, color, options ?? { soft: Math.min(.004, h / 4, d / 4, w / 4), fine: .012 })
      if (twist) g.rotateZ(twist)
      bits.push(g.translate(x, y, z))
    },
    wheel(x, y, z, r, depth, color) {
      bits.push(part(new T.CylinderGeometry(r, r, depth, 20).rotateX(PI / 2).translate(x, y, z), color))
    },
  })
  // Rest the rear axle on the palm so the thumb can curl around the tailgate.
  const model = merge(bits)
  return gift.kind === 'truck' ? model.translate(-.105, 0, .024) : model
}

function flowers({ color }, shelf = false) {
  const bits = [], fine = shelf ? .18 : .32
  // Darker within the bud, lighter at the turned edges of the petals.
  const tint = new T.Color(), rose = new T.Color(color)
  const petals = shelf ? (_, y) => tint.copy(rose).multiplyScalar(.84 + 14 * y) : color
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = .024 * Math.sqrt(i), x = r * cos(a), z = r * sin(a), y = .185 - r * .55
    bits.push(thread([[x * .26, -.087, z * .26], [x * .15, .014, z * .15], [x, y, z]], .0028, 0x3a763e),
      oval(0, 0, 0, .014, .034, .005, 0x478f43, [.72, PI / 2 - a, 0], fine)
        .translate(x * .87, y - .036, z * .87),
      gem(x, y, z, .016, .023, .016, petals, 0, fine))
    for (let p = 0; p < 6; p++) {
      const t = a + p * 2.4, out = .009 + p * .002
      bits.push(oval(0, 0, 0, .0145, .019, .0056, petals, [.26 + p * .075, t, .23], shelf ? .18 : .25)
        .translate(x + out * sin(t), y + .006 - p * .003, z + out * cos(t)))
    }
  }
  bits.push(solid([[-.003, .017], [.036, .028], [.08, .064], [.105, .082]], 0xe2bd82, shelf ? 16 : 36),
    hoop(0, .023, 0, .026, .004, scarlet, shelf ? 16 : 24))
  bow((...args) => bits.push(gem(...args)), 0, .022, .027, scarlet)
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

const build = { balloon, flowers }
const windowStock = new Map()
// The window has one of each colour. Keep their folded paper, bows and
// knots, while sharing the vertices that the close-up models split.
export function floristDisplay(id) {
  if (!windowStock.has(id)) {
    const gift = presents[id], geometry = build[gift.kind](gift, true)
    windowStock.set(id, mergeVertices(geometry.deleteAttribute('uv')))
  }
  return windowStock.get(id)
}

const reach = { balloon: .012, bear: .052, rings: .056, doll: .035, nest: .055, pail: .056, flowers: .019, block: .036 }
const made = new Map()
export function presentModel(id) {
  const gift = presents[id], { kind } = gift
  if (!made.has(id)) {
    const matte = kind === 'bear' || kind === 'flowers'
    made.set(id, gift.letter || gift.title ? printed(gift) : new T.Mesh((build[kind] ?? toy)(gift), matte ? plain() : gloss()))
  }
  const group = new T.Group(), flat = kind === 'truck' || gift.title
  group.add(made.get(id).clone())
  return { group, hold: flat ? ['plate'] : ['wrap', reach[kind]], lips: new T.Vector3(), show() {} }
}
