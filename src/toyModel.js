import * as T from 'three'
import { printedToy, squaredPaper, discPrint, topPrint } from './toyPrint.js'
import { block, gloss, merge, oval, part, plain, round, solid } from './foodParts.js'

// Toys from the children's shop and the beach counter, as they are held. The
// origin is in the grip, and -Z points away from whoever holds them.
const { PI, sin, cos } = Math
const made = {}
const once = (name, make) => made[name] ??= make()
const mesh = (group, name, make, material) => {
  const m = new T.Mesh(once(name, make), material)
  group.add(m)
  return m
}
const tube = (points, radius, color, sides = 8) => part(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), 8 * points.length, radius, sides), color)
const rod = (r, h, color, sides = 20) => part(new T.CylinderGeometry(r, r, h, sides), color)

// A single sheet folded into two dihedral wings, a keel and two tucked
// flaps. The grid follows the paper, including the back of each fold.
function samolyotik() {
  const group = new T.Group()
  mesh(group, 'plane', () => {
    const positions = [], colors = [], uv = []
    function fold(a, b, c, shade) {
      for (const [x, y, z, u = x] of [a, b, c]) {
        positions.push(x, y, z)
        colors.push(shade, shade, shade)
        uv.push(.5 + u / .154, 1 - (z + .125) / .23)
      }
    }
    for (const s of [-1, 1]) {
      const tip = [0, .034, -.125], root = [s * .005, .036, .105]
      const edge = [s * .074, .046, .105], crease = [s * .065, .043, .105]
      const keel = [s * .0005, .002, .105, s * -.029], throat = [s * .0004, 0, .02, s * -.032]
      fold(tip, root, crease, 1)
      fold(tip, crease, edge, .83)
      fold(tip, throat, root, .67)
      fold(throat, keel, root, .71)
      const under = [s * .042, .034, .056, s * .074]
      fold(tip, edge, under, .8)
      fold(tip, under, [s * .005, .031, .066], .66)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.computeVertexNormals()
    return g
  }, printedToy(squaredPaper, true)).position.y = .034
  return { group, hold: ['pinch', .024, .045], lips: new T.Vector3(0, .07, -.05), show() {} }
}

export const discColors = [0xf07f2c, 0xf9c23a]
function tarelka() {
  const group = new T.Group(), r = .115
  const disc = mesh(group, 'disc', () => {
    const [orange, gold] = discColors
    // Shallow moulded grip rings are part of the lip, with a hollow underside.
    const profile = [[.004, 0], [.004, .084], [.001, .097], [-.003, .105], [-.009, .11],
      [-.018, .111], [-.02, .113], [-.0195, .115], [-.016, .1165], [-.009, .116],
      [-.004, .114], [0, .109]]
    for (let i = 0; i < 5; i++) {
      const y = .0016 + i * .0009, a = .103 - i * .004
      profile.push([y, a + .001], [y + .001, a], [y + .0003, a - .001])
    }
    profile.push([.006, .084])
    return solid(profile, (x, y, z) => {
      const a = Math.hypot(x, z)
      if (a > .0985 && a < .1 && y > .002) return gold
      return y < -.005 && a < .113 ? 0xb5461d : orange
    }, 64)
  }, gloss())
  disc.position.set(.03 - r, .006, 0)
  const face = mesh(group, 'swallow', () => {
    const g = solid([[.006, .084], [.0068, .076], [.0075, .044], [.0078, 0]], 0xffffff, 64)
    const { position: p, uv } = g.attributes
    for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / .168, .5 - p.getZ(i) / .168)
    return g
  }, printedToy(discPrint))
  face.position.copy(disc.position)
  return { group, hold: ['plate'], lips: new T.Vector3(.03 - r, .02, 0), show() {} }
}
// The red doll that cannot be laid down.
export const dollRound = .055
function nevalyashka() {
  const group = new T.Group(), red = 0xd6322c, white = 0xf6f1e2, skin = 0xffd9b8, r = dollRound
  mesh(group, 'doll', () => merge([
    oval(0, 0, 0, r, r, r, red), oval(0, r + .029, 0, .037, .037, .037, red),
    // A face in the opening of the hood, with a fringe, eyes, cheeks and a smile.
    oval(0, r + .0285, .0125, .0275, .0275, .0268, skin, undefined, .9), oval(0, r + .0475, .0285, .015, .0065, .0085, 0x6b3a1c, [.5, 0, 0], .5),
    ...[-1, 1].flatMap(s => [
      oval(s * .0098, r + .032, .0378, .0042, .0052, .0018, 0x1a1512, undefined, .4), oval(s * .0088, r + .034, .0395, .0013, .0015, .0008, 0xffffff, undefined, .3),
      oval(s * .0165, r + .0225, .0345, .0052, .0036, .0016, 0xf08a80, [0, s * .45, 0], .4),
      oval(s * (r - .001), .021, .004, .0155, .0155, .0155, red, undefined, .7),
    ]),
    tube([[-.0062, r + .0205, .0378], [0, r + .0178, .0388], [.0062, r + .0205, .0378]], .0011, 0xb3261f, 6),
    // White buttons and a frill between the two balls.
    ...[.022, -.004].map(y => oval(0, y, Math.sqrt(r * r - y * y) - .001, .0066, .0066, .003, white, [-Math.asin(y / r), 0, 0], .5)),
    ...round(17, t => oval(.0305 * cos(2 * PI * t), r - .0062, .0305 * sin(2 * PI * t), .0062, .0042, .0062, white, undefined, .3)),
  ]), gloss())
  return { group, hold: ['wrap', r + .003], lips: new T.Vector3(0, r, 0), show() {} }
}
// A pressed tin humming top with a rolled join, whistling vents and a
// spiral plunger. The whole toy rotates about its steel foot in thingView.
export const topTip = .012
function yula() {
  const group = new T.Group(), steel = 0xb1bdc1, shade = 0x586973
  const tin = mesh(group, 'top', () => {
    const g = solid([[.014, 0], [.014, .009], [.017, .02], [.024, .038], [.034, .0555],
      [.0415, .0665], [.046, .0685], [.049, .0685], [.054, .0655], [.064, .052],
      [.076, .03], [.082, .014], [.083, .009], [.083, 0]], 0xffffff, 64)
    const { position: p, uv } = g.attributes
    for (let i = 0; i < p.count; i++) uv.setY(i, .02 + (p.getY(i) - .014) / .069 * .96)
    return g
  }, printedToy(topPrint))
  const hardware = mesh(group, 'plunger', () => {
    const parts = [
      solid([[0, 0], [.0007, .0024], [.005, .0035], [.011, .004], [.012, .008], [.015, .0095]], steel, 20),
      solid([[.0455, .0683], [.046, .069], [.048, .069], [.049, .0684]], steel, 64),
      solid([[.079, .015], [.082, .014], [.084, .012], [.0845, .009], [.088, .007], [.089, 0]], steel, 32),
      rod(.0034, .042, shade, 16).translate(0, .108, 0),
      solid([[.123, 0], [.123, .005], [.127, .006], [.13, .0115], [.134, .014], [.139, .0135],
        [.142, .011], [.1435, .006], [.1435, 0]], 0xb62824, 28),
      rod(.0035, .001, steel).translate(0, .1434, 0),
    ]
    for (const s of [-1, 1]) {
      const spiral = Array.from({ length: 47 }, (_, i) => {
        const a = i * PI / 6
        return new T.Vector3(s * .0033 * cos(a), .088 + .0008 * i, s * .0033 * sin(a))
      })
      parts.push(part(new T.TubeGeometry(new T.CatmullRomCurve3(spiral), 54, .00085, 5), steel))
    }
    for (let i = 0; i < 6; i++) {
      const a = i * PI / 3
      parts.push(oval(0, .0751, .0315, .007, .0009, .0023, 0x243136, [.5, 0, 0], .32).rotateY(a))
    }
    return merge(parts)
  }, gloss())
  hardware.position.copy(tin.position.set(-.006, -.026, 0))
  return { group, hold: ['plate'], lips: new T.Vector3(-.006, .1, 0), show() {} }
}
// A little bottle of soapy water, and the ring on its stick.
const ring = .0165, ringUp = .092
function puzyri() {
  const group = new T.Group()
  mesh(group, 'soap', () => merge([
    solid([[-.052, 0], [-.052, .021], [-.049, .023], [.026, .023], [.034, .0165], [.0345, .015]], 0x4fb3e0), solid([[-.034, .02345], [.012, .02345]], 0xf6f3e6, 36), solid([[.034, .0172], [.034, .0185], [.044, .0185], [.044, .012], [.036, .012]], 0xf0c23a),
    ...[[-.012, -.004, .0052], [.002, -.014, .0036], [.006, .002, .0028]].map(([x, y, r]) => oval(x, y, .0226, r, r, .0012, 0x4fb3e0, undefined, .4)),
  ]), plain())
  mesh(group, 'wand', () => merge([
    rod(.0022, .042, 0xe8453a, 8).translate(0, .056, 0),
    part(new T.TorusGeometry(ring, .0025, 8, 30).translate(0, ringUp, 0), 0xe8453a),
  ]), gloss())
  // The film of soap across it.
  const film = new T.Mesh(once('film', () => part(new T.CircleGeometry(ring, 24).translate(0, ringUp, 0), 0xcfeaf8)), once('film paint', () => new T.MeshBasicMaterial({ color: 0xcfeaf8, transparent: true, opacity: .2, side: T.DoubleSide, depthWrite: false })))
  group.add(film)
  return { group, hold: ['wrap', .0245], lips: new T.Vector3(0, ringUp, 0), show() {} }
}
// Clear green plastic with the water in the back of it.
export const muzzle = [0, .062, -.158]
function pistolet() {
  const group = new T.Group(), green = 0x3fbf6a, dark = 0x23804a, orange = 0xf07f2c
  mesh(group, 'pistol', () => merge([
    block(.026, .088, .034, green, { soft: .006 }).rotateX(-.16).translate(0, -.008, .008), block(.03, .04, .15, green, { soft: .008 }).translate(0, .058, -.03),
    block(.018, .012, .11, dark, { soft: .004 }).translate(0, .083, -.035), rod(.0085, .04, orange).rotateX(PI / 2).translate(0, .062, -.118), rod(.0045, .022, orange).rotateX(PI / 2).translate(0, .062, -.147),
    tube([[0, .038, -.022], [0, .012, -.03], [0, .004, -.012]], .0032, dark), block(.006, .024, .008, orange, { soft: .002 }).rotateX(.3).translate(0, .026, -.018),
    solid([[0, 0], [0, .0135], [.012, .0135], [.013, 0]], orange, 20).translate(0, .078, .022),
  ]), gloss())
  const water = new T.Mesh(once('tank', () => part(new T.BoxGeometry(.0312, .024, .07).translate(0, .057, -.004), 0x9fe0f2)), once('tank paint', () => new T.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x88a0a8 })))
  group.add(water)
  return { group, hold: ['grip'], lips: new T.Vector3(...muzzle), show() {} }
}
export const toyModels = { samolyotik, tarelka, nevalyashka, yula, puzyri, pistolet }
