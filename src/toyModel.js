import * as T from 'three'
import { printedToy, squaredPaper, discPrint, topPrint, dollFace, soapLabel } from './toyPrint.js'
import { again, swallow } from './foodPlan.js'
import { drinkIn, late } from './liquid.js'
import { block, gloss, merge, oval, part, plain, round, solid } from './foodParts.js'

// Toys from the children's shop and the beach counter, as they are held. The
// origin is in the grip, and -Z points away from whoever holds them.
const { PI, sin, cos } = Math
const ease = T.MathUtils.smoothstep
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
export function discRim(sides = 64) {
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
  }, sides)
}
function tarelka() {
  const group = new T.Group(), r = .115
  const disc = mesh(group, 'disc', discRim, gloss())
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
// The rounded base rolls about the centre used by the landing animation.
export const dollRound = .055
function nevalyashka() {
  const group = new T.Group(), red = 0xce3026, white = 0xffeed2, r = dollRound
  const seam = (radius, wire, y, color) =>
    part(new T.TorusGeometry(radius, wire, 6, 48).rotateX(PI / 2).translate(0, y, 0), color)
  mesh(group, 'doll', () => {
    const parts = [
      oval(0, 0, 0, r, r, r, red), oval(0, r + .029, 0, .037, .037, .037, red),
      seam(r - .0004, .00072, 0, 0xa22625),
      seam(.037, .00057, r + .029, 0xb42922),
      part(new T.TorusGeometry(.027, .0014, 8, 48).translate(0, r + .0285, .0257), 0xed5136),
      seam(.0305, .0038, r - .006, white),
      ...round(17, t => oval(.0305 * cos(2 * PI * t), r - .0062, .0305 * sin(2 * PI * t),
        .006, .0042, .006, white, undefined, .27)).slice(1),
    ]
    for (const s of [-1, 1]) {
      parts.push(oval(s * .054, .021, .004, .0155, .0155, .0155, red, undefined, .6))
      parts.push(oval(s * .005, .038, .042, .006, .0038, .002, 0xf2ac34, [-.66, 0, s * .3], .34))
    }
    for (const y of [.022, -.009]) {
      const tilt = -Math.asin(y / r), z = Math.sqrt(r * r - y * y)
      parts.push(oval(0, y, z - .0005, .0066, .0066, .003, white, [tilt, 0, 0], .46))
      for (const s of [-1, 1]) parts.push(oval(.0017 * s, y, z + .0023, .0007, .0007, .0006, 0x8f4c38, [tilt, 0, 0], .22))
    }
    return merge(parts)
  }, gloss())
  mesh(group, 'cheeks', () => {
    const g = oval(0, 0, 0, .0265, .0265, .016, 0xffffff, undefined, .84)
    const { position: p, uv } = g.attributes
    for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / .053, .5 + p.getY(i) / .053)
    return g.translate(0, r + .0285, .0256)
  }, printedToy(dollFace))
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
// The ridges on the inside of the wand catch a little extra soap.
const ring = .0165, ringUp = .092
function puzyri() {
  const group = new T.Group(), red = 0xe04a32, yellow = 0xf5bd29, blue = 0x208ab1
  mesh(group, 'soap', () => {
    const parts = [
      solid([[-.05, 0], [-.05, .017], [-.052, .02], [-.051, .022], [-.048, .023],
        [.022, .023], [.026, .022], [.033, .0165], [.037, .0165]], blue),
      solid([[.032, .016], [.034, .019], [.043, .019], [.045, .018], [.045, .008],
        [.04, .008]], yellow),
      rod(.0083, .001, 0x963520).translate(0, .041, 0),
    ]
    for (const y of [-.046, -.042, .018, .021])
      parts.push(part(new T.TorusGeometry(.023, .0006, 5, 32), 0x5abdd2).rotateX(PI / 2).translate(0, y, 0))
    for (let j = 0; j < 32; j++) parts.push(part(new T.BoxGeometry(.0016, .008, .0014), 0xffdc62)
      .translate(0, .0387, .019).rotateY(j * PI / 16))
    return merge(parts)
  }, gloss())
  mesh(group, 'soap label', () => solid([[-.038, .02335], [.015, .02335]], 0xffffff, 44).rotateY(PI), printedToy(soapLabel))
  mesh(group, 'wand', () => {
    const parts = [rod(.0022, .036, red, 12).translate(0, .059, 0),
      rod(.0031, .006, red, 16).translate(0, .046, 0),
      part(new T.TorusGeometry(ring, .00225, 8, 40).translate(0, ringUp, 0), red)]
    for (let j = 0; j < 24; j++) parts.push(part(new T.BoxGeometry(.0013, .0023, .002), 0xbf3328)
      .translate(0, ring - .002, 0).rotateZ(j * PI / 12).translate(0, ringUp, 0))
    return merge(parts)
  }, gloss())
  // A thin, iridescent meniscus, pinned to the rim. Only its depth changes
  // with a breath, so each player can blow through their own wand.
  const film = mesh(group, 'film', () => {
    const dome = new T.SphereGeometry(.0149, 32, 10, 0, 2 * PI, 0, PI / 2).rotateX(-PI / 2)
    return part(dome, (x, y, z) => {
      const a = 330 * y + 95 * x - 230 * z
      return new T.Color(.65 + .31 * sin(a), .76 + .23 * sin(a + 2.1), .81 + .18 * sin(a + 4.2))
    })
  }, once('film paint', () => new T.MeshPhongMaterial({ userData: late, vertexColors: true,
    specular: 0xffffff, shininess: 42, transparent: true, opacity: .37, side: T.DoubleSide,
    forceSinglePass: true, depthWrite: false })))
  film.name = 'soap film'
  film.position.y = ringUp
  function animate(age) {
    // The film bows, thins and recovers between clusters of bubbles.
    // Both depth and reflected colours join up across a long breath.
    const blowing = ease(age, .15, swallow.soap) * (1 - ease(age, again.soap.at, 1.11))
    const phase = 2 * PI * T.MathUtils.clamp((age - swallow.soap) / (again.soap.at - swallow.soap), 0, 1)
    const swell = .5 - .5 * cos(phase * 3)
    film.scale.z = .06 + blowing * (.27 + swell * (.8 + .18 * sin(phase)))
    film.rotation.z = blowing * (.34 * sin(phase) - .23 * swell)
  }
  animate(Infinity)
  return { group, hold: ['wrap', .0245], lips: new T.Vector3(0, ringUp, 0), animate, show() {} }
}
// A translucent reservoir clipped between two halves of the green shell.
// The liquid uses the same free surface as the bottles, with the tank on its side.
export const muzzle = [0, .062, -.158]
const nozzle = 0xed6723
function pistolShell(shelf = false) {
  const green = 0x269968, dark = 0x126349, mint = 0x52c58a
  const orange = nozzle, amber = 0xffab3c
  const axial = (profile, color) => solid(profile, color, shelf ? 10 : 28).rotateX(-PI / 2).translate(0, .062, 0)
  const mould = shelf ? (w, h, d, ink, options) => block(w, h, d, ink, { ...options, fine: .02 }) : block
  const parts = [
    mould(.026, .088, .034, green, { soft: .006, fine: .006 }).rotateX(-.16).translate(0, -.008, .008),
    mould(.027, .014, .086, dark, { soft: .006, fine: .006 }).translate(0, .037, -.006),
    mould(.03, .039, .067, green, { soft: .009, fine: .006 }).translate(0, .058, -.073),
    mould(.03, .038, .014, green, { soft: .005 }).translate(0, .058, .038),
    mould(.016, .008, .115, mint, { soft: .003, fine: .008 }).translate(0, .076, -.027),
    mould(.022, .011, .029, green, { soft: .004 }).translate(0, .077, .021),
    // The ribbed fill plug, shoulder and bright stepped nozzle.
    solid([[.081, .011], [.083, .0135], [.089, .0135], [.091, .011], [.091, 0]], orange, shelf ? 10 : 24).translate(0, 0, .022),
    rod(.009, .001, amber, shelf ? 10 : 20).translate(0, .0906, .022),
    axial([[.099, .0145], [.107, .0145], [.11, .012], [.111, .009]], dark),
    axial([[.11, .01], [.113, .011], [.123, .011], [.125, .008], [.137, .0065],
      [.139, .0048], [.155, .0048], [.158, .0038], [.158, .0022], [.152, .0022]], orange),
    axial([[.152, 0], [.153, .0024]], 0x74321c),
    tube([[0, .04, -.06], [0, .012, -.064], [0, .002, -.044], [0, .002, -.006]], .003, dark, shelf ? 4 : 8),
  ]
  for (let j = 0; j < 16; j += shelf ? 2 : 1) parts.push(part(new T.BoxGeometry(.002, .005, .002), amber)
    .translate(0, .086, .013).rotateY(j * PI / 8).translate(0, 0, .022))
  for (const k of [.114, .118, .122, .148, .152]) {
    const radius = k < .14 ? .0116 : .0054
    parts.push(axial([[k - .001, radius - .0008], [k, radius], [k + .001, radius - .0008]], amber))
  }
  // Moulded grip pads, retaining screws and three ribs ahead of the tank.
  for (const s of [-1, 1]) {
    parts.push(mould(.0016, .054, .021, dark, { soft: .001, fine: .006 })
      .rotateX(-.16).translate(s * .0129, -.013, .009))
    for (let j = -3; j <= 3; j++) parts.push(part(new T.BoxGeometry(.001, .0022, .017), green)
      .translate(s * .0137, j * .006, 0).rotateX(-.16).translate(0, -.013, .009))
    for (let j = 0; j < 3; j++) parts.push(part(new T.BoxGeometry(.001, .017, .003), mint)
      .rotateX(-.28).translate(s * .015, .058, -.069 - j * .007))
    for (const [y, z] of [[.057, -.053], [.057, .038]]) {
      parts.push(rod(.003, .001, 0xd7dec8, 10).rotateZ(PI / 2).translate(s * .015, y, z),
        part(new T.BoxGeometry(.0004, .00075, .0042), 0x59635b).rotateX(.6).translate(s * .0155, y, z))
    }
  }
  return merge(parts)
}
const paddle = () => tube([[0, 0, 0], [0, -.012, -.0015], [0, -.021, -.006]], .0037, nozzle)
const pumpAt = [0, .035, -.024]

// The display has the same parts fixed at rest. Bake the colour of the
// water into the moulded reservoir so it needs no liquid simulation.
export function shelfPistol() {
  const tank = solid([[0, .012], [.003, .0155], [.072, .0155], [.075, .012]],
    (x, y, z) => z > .006 ? 0xa1e5ce : z > .004 ? 0x76d5df : 0x159dc0, 14)
  return merge([pistolShell(true), paddle().translate(...pumpAt), tank.rotateX(-PI / 2).translate(0, .058, .033)])
}

function pistolet() {
  const group = new T.Group()
  mesh(group, 'pistol', pistolShell, gloss())
  const trigger = mesh(group, 'pump', paddle, gloss())
  trigger.name = 'trigger'
  trigger.position.set(...pumpAt)
  const tank = drinkIn('water pistol', {
    outline: [[0, .012], [.003, .0155], [.072, .0155], [.075, .012]],
    full: .049, wall: .0012, color: 0x159dc0, opacity: .83,
  })
  tank.group.add(tank.glass(0xa1e5ce, .28))
  tank.group.rotation.x = -PI / 2
  tank.group.position.set(0, .058, .033)
  group.add(tank.group)
  function animate(age) {
    // Take up the slack before the first jet. Keep the same light pressure
    // on the paddle as the spring returns it between successive squirts.
    const contact = ease(age, .025, swallow.squirt) * (1 - ease(age, again.squirt.at, .48))
    const pull = .3 * contact + .7 * ease(age, swallow.squirt, .143) * (1 - ease(age, .228, .35))
    trigger.rotation.x = -.57 * pull
    return pull
  }
  return { group, hold: ['grip'], lips: new T.Vector3(...muzzle), animate, show(left = 1) { tank.set(Math.min(1, left)) } }
}
// A playground ball moulded in two halves. The cream stripe and its
// fine lips follow the rubber instead of sitting on a separate cylinder.
function ball() {
  const group = new T.Group(), radius = .079
  const rubber = once('rubber', () => {
    const width = 512, height = 256, data = new Uint8Array(width * height * 4).fill(255)
    let seed = 721
    const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
    for (let i = 0; i < data.length; i += 4) {
      const x = i / 4 % width, y = Math.floor(i / (4 * width))
      const grain = 6 * cos(PI * x / 2) * cos(PI * y / 2)
      data.fill(228 + 20 * random() + grain, i, i + 3)
    }
    for (let k = 0; k < 140; k++) {
      const x = random() * width, y = random() * height, a = random() * 6.28
      for (let j = 0; j < 11; j++) {
        const ix = (x + j * cos(a)) & 511, iy = (y + j * sin(a)) & 255
        const i = (iy * width + ix) * 4
        if (random() > j / 11) data.fill(132 + 98 * random(), i, i + 3)
      }
    }
    const map = new T.DataTexture(data, width, height)
    map.generateMipmaps = true
    map.magFilter = T.LinearFilter
    map.minFilter = T.LinearMipmapLinearFilter
    map.needsUpdate = true
    return new T.MeshPhongMaterial({ vertexColors: true, map, userData: late, specular: 0x282123, shininess: 21 })
  })
  mesh(group, 'ball', () => {
    const rows = round(16, t => -1.57 + 1.40 * t)
    const red = 0xc73932, stripe = 0xf3dea0
    const ends = rows.map(a => [radius * sin(a), radius * cos(a)])
    const half = [[-.012, .0781], [-.0113, .0786], [-.0106, .0782], [-.0103, .0784], [-.0095, .0786]]
    const lower = [...ends, ...half]
    const profile = [...lower, [0, .079], ...lower.map(([y, r]) => [-y, r]).reverse()]
    const shell = solid(profile, (x, y) => Math.abs(y) < .0105 ? stripe : Math.abs(y) < .011 ? 0x93231b : red, 52)
    const valve = solid([[.0784, .006], [.0794, .0054], [.0797, .0046], [.0794, .0039],
      [.0792, .0022], [.0793, .0014], [.079, .0009], [.079, 0]],
    (x, y, z) => Math.hypot(x, z) < .0015 ? 0x342021 : y > .0794 ? 0x782423 : 0xa32d27, 22)
    return merge([shell.rotateZ(.35), valve.rotateX(.96).rotateY(.66)])
  }, rubber)
  return { group, hold: ['ball', radius], lips: new T.Vector3(0, radius, 0), show() {} }
}

export const toyModels = { myach: ball, samolyotik, tarelka, nevalyashka, yula, puzyri, pistolet }
