import * as T from 'three'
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

// A page of squared paper: two wings, folded under, and a keel to hold it by.
function samolyotik() {
  const group = new T.Group(), nose = -.125, tail = .105
  mesh(group, 'plane', () => {
    const tris = [], colors = [], paper = new T.Color(0xf4f6f8), fold = new T.Color(0xdfe6ee), line = new T.Color(0xb9cfe6)
    const flat = (a, b, c, color) => { tris.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b) }
    for (const s of [-1, 1]) {
      const tip = [0, .034, nose], inner = [s * .005, .036, tail], outer = [s * .074, .046, tail], mid = [s * .03, .041, -.01]
      flat(tip, inner, mid, paper)
      flat(mid, inner, outer, paper)
      flat(tip, mid, outer, fold)
      flat(tip, [0, 0, .02], inner, fold)
      flat([0, 0, .02], [0, .002, tail], inner, paper)
      // The blue squares, a hair above the paper.
      for (let k = 1; k < 7; k++) {
        const z = nose + (tail - nose) * k / 7, w = .074 * k / 7, y = .034 + .0125 * k / 7 + .0004
        flat([s * .004 * k / 7, y - .0104 * k / 7, z], [s * w, y, z], [s * w, y, z + .0011], line)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(tris, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(tris.length / 3 * 2), 2))
    g.computeVertexNormals()
    return g
  }, plain()).position.y = .034
  return { group, hold: ['grip'], lips: new T.Vector3(0, .07, -.05), show() {} }
}
// An orange disc with rings on it.
export const discColors = [0xf07f2c, 0xf9c23a]
function tarelka() {
  const group = new T.Group(), r = .115
  const disc = mesh(group, 'disc', () => solid([[-.018, r - .004], [-.02, r], [-.008, r + .0015], [0, r - .005], [.004, r * .84], [.0052, r * .8], [.0052, r * .62], [.0066, r * .6], [.0066, r * .3], [.0078, r * .28], [.0078, 0]].flatMap(([y, a], i, all) => i ? [[y, a]] : [all[1], [y, a]]),
    (x, y, z) => { const a = Math.hypot(x, z) / r; return a > .79 && a < .86 || a > .28 && a < .4 ? discColors[1] : discColors[0] }, 48), gloss())
  disc.position.set(.03 - r, .006, 0)
  return { group, hold: ['plate', .006], lips: new T.Vector3(.03 - r, .02, 0), show() {} }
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
  return { group, hold: ['wrap', r + .003, r + .003, 2], lips: new T.Vector3(0, r, 0), show() {} }
}
// A tin top with stripes, standing on its point.
export const topTip = .012
function yula() {
  const group = new T.Group(), paint = [[.02, 0x2f75b8], [.036, 0xf0c23a], [.052, 0xd8443c], [.066, 0xf7f1e0], [.082, 0x4f9a63]]
  mesh(group, 'top', () => merge([
    solid([[0, 0], [.006, .003], [.014, .0045], [.02, .026], [.034, .0555], [.0415, .0665], [.046, .069], [.05, .0685], [.054, .0655], [.064, .052], [.076, .03], [.084, .009], [.088, .006]],
      (x, y, z) => { const a = Math.hypot(x, z), hit = paint.find(([h]) => y <= h) ?? [0, 0x4f9a63]; return y > .034 && y < .0455 && a > .06 && Math.floor(Math.atan2(x, z) * 14 / PI) % 2 ? 0xf7f1e0 : y < .014 ? 0xc3c8cc : hit[1] }, 56),
    rod(.0042, .046, 0xc3c8cc).translate(0, .108, 0), oval(0, .134, 0, .0105, .0095, .0105, 0xd8443c, undefined, .6),
  ]), gloss()).position.set(-.034, .008 - .034, 0)
  return { group, hold: ['plate', .02], lips: new T.Vector3(-.034, .1, 0), show() {} }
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
  return { group, hold: ['wrap', .0245, .0245, 2], lips: new T.Vector3(0, ringUp, 0), show() {} }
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
