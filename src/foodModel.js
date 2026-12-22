import * as T from 'three'
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { body, labelled, outlines, packForms } from './classicShelves.js'
import { classics, packs } from './classicRange.js'
import { face } from './classicPrint.js'
import { range } from './marketRange.js'
import { sizes } from './marketShelves.js'
import { wrapper } from './marketPrint.js'
import { bottleShape, bottles, snackShape, sodaIds, sodaOutline } from './marketProducts.js'
import { food, glasses } from './foodPlan.js'
import { drinkIn, late } from './liquid.js'

// Food as it is held: the same printed packs as on the shelves at their real
// size, opened, sipped and bitten. The origin is in the grip. Models share
// their geometry and prints between the player and everyone else.
const { PI, sin, cos, sqrt, abs, min, max, floor, sign, hypot } = Math
const paper = {}

let forms, plainPaint, glossPaint, silver, creamPaint, smearPaint, backPaint
const shapes = () => (forms ??= packForms(28, 2))
const plain = () => (plainPaint ??= new T.MeshLambertMaterial({ userData: late, vertexColors: true, side: T.DoubleSide }))
const gloss = () => (glossPaint ??= new T.MeshPhongMaterial({ userData: late, vertexColors: true, shininess: 80, specular: 0x5d6664 }))
const milky = () => (creamPaint ??= new T.MeshLambertMaterial({ userData: late, vertexColors: true, emissive: 0x3c3a34 }))
const smeared = () => (smearPaint ??= new T.MeshLambertMaterial({ userData: late, vertexColors: true, side: T.BackSide, emissive: 0x2a2924 }))
const paperBack = () => (backPaint ??= new T.MeshLambertMaterial({ userData: late, color: 0xe4dfcf, side: T.BackSide }))
const foil = () => (silver ??= new T.MeshLambertMaterial({ userData: late, color: 0xcfd3d6, side: T.BackSide }))
// Photographs of the lemonade and croutons, once the town has loaded them.
let photos = {}
export function foodPhotos(assets) {
  photos = assets
}
function photo(name) {
  if (!photos[name]) return plain()
  return (paper[name] ??= new T.MeshLambertMaterial({ userData: late, map: photos[name], side: T.DoubleSide }))
}

const familyOf = id => Object.keys(classics).find(name => classics[name][id])
function printed(id, tall, draw) {
  if (paper[id]) return paper[id]
  const canvas = document.createElement('canvas'), wide = min(420, 640 / tall)
  canvas.width = Math.round(wide)
  canvas.height = Math.round(wide * tall)
  draw(canvas.getContext('2d'), canvas.width, canvas.height)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return (paper[id] = new T.MeshLambertMaterial({ userData: late, map, side: T.DoubleSide }))
}

// Every part carries plain attributes, so that parts can be merged and cut.
const swatch = new T.Color()
function part(geo, color = 0xffffff, uv) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone()
  if (!g.attributes.normal) g = toCreasedNormals(g, .8)
  const n = g.attributes.position.count
  const colors = new Float32Array(3 * n), { position } = g.attributes
  for (let i = 0; i < n; i++) {
    swatch.set(typeof color === 'function' ? color(position.getX(i), position.getY(i), position.getZ(i)) : color)
    colors.set([swatch.r, swatch.g, swatch.b], 3 * i)
  }
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(2 * n), 2))
  for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(name)) g.deleteAttribute(name)
  return uv ? uv(g) : g
}
// On the shelves nobody sees the back of a pack, where the print is reversed.
function readable(g) {
  const { position: p, uv } = g.attributes, [a, b, c, m] = [0, 0, 0, 0].map(() => new T.Vector3())
  let low = 1, high = 0
  for (let i = 0; i < uv.count; i++) {
    low = min(low, uv.getX(i))
    high = max(high, uv.getX(i))
  }
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i)
    b.fromBufferAttribute(p, i + 1)
    c.fromBufferAttribute(p, i + 2)
    m.copy(a).add(b).add(c).setY(0)
    b.sub(a).cross(c.sub(a)).normalize()
    const u = k => uv.getX(i + k) - uv.getX(i), v = k => uv.getY(i + k) - uv.getY(i)
    const outward = sign(b.dot(m)), printed = u(1) * v(2) - u(2) * v(1)
    if (abs(b.y) < .8 && outward * printed < -1e-9) for (let k = i; k < i + 3; k++) uv.setX(k, low + high - uv.getX(k))
  }
  return g
}
const fit = (geo, [w, h, d], y = 0) => geo.clone().scale(w, h, d).translate(0, y, 0)
const merge = list => list.length > 1 ? mergeGeometries(list) : list[0]

// Bite or tear away everything beyond an edge, measured along one axis. What
// is left keeps its skin, and the rest is pressed onto the face of the bite.
function cut(geo, { axis, way, share, arcs = 0, flesh = 0xffffff, open = false, teeth = 0, phase = 0 }) {
  const { position: p, normal: n, uv, color } = geo.attributes, count = p.count
  const other = axis === 'x' ? ['y', 'z'] : ['x', 'z'], get = { x: i => p.getX(i), y: i => p.getY(i), z: i => p.getZ(i) }
  const q = i => way * get[axis](i), a = get[other[0]], b = get[other[1]]
  let low = Infinity, high = -Infinity
  for (let i = 0; i < count; i++) {
    low = min(low, q(i))
    high = max(high, q(i))
  }
  // How wide the solid is along its length, so that a bite past the middle
  // stays inside it.
  const bins = 40, boxes = Array.from({ length: bins }, () => [Infinity, -Infinity, Infinity, -Infinity])
  const bin = v => max(0, min(bins - 1, floor((v - low) / (high - low) * bins)))
  for (let i = 0; i < count; i++) {
    const s = boxes[bin(q(i))], u = a(i), v = b(i)
    s[0] = min(s[0], u); s[1] = max(s[1], u); s[2] = min(s[2], v); s[3] = max(s[3], v)
  }
  for (let i = 1; i < bins; i++) if (boxes[i][0] === Infinity) boxes[i] = boxes[i - 1]
  const line = high - share * (high - low)
  const edge = (u, v) => {
    if (!arcs) return line + teeth * (abs((u * 90 + phase) % 1) - .5)
    const t = (u / .034 + phase) % 1, f = t < 0 ? t + 1 : t
    return line - arcs * (sqrt(max(0, 1 - (2 * f - 1) ** 2)) - .55) + .0011 * sin(u * 1300 + 9 * phase) + .12 * arcs * sin(v * 240 + phase)
  }
  const place = new Float32Array(3 * count), gone = new Uint8Array(count), squeeze = (v, from, to) => {
    const half = (from[1] - from[0]) / 2, room = (to[1] - to[0]) / 2
    return half > room ? (to[0] + to[1]) / 2 + (v - (from[0] + from[1]) / 2) * room / half : v
  }
  const put = (i, along, u, v) => {
    const at = { [axis]: way * along, [other[0]]: u, [other[1]]: v }
    place.set([at.x, at.y, at.z], 3 * i)
  }
  for (let i = 0; i < count; i++) {
    let u = a(i), v = b(i)
    const e = edge(u, v)
    if (q(i) <= e) {
      put(i, q(i), u, v)
      continue
    }
    gone[i] = 1
    const from = boxes[bin(q(i))], to = boxes[bin(e)]
    if (!open) {
      u = squeeze(u, from.slice(0, 2), to.slice(0, 2))
      v = squeeze(v, from.slice(2), to.slice(2))
    }
    put(i, min(q(i), edge(u, v)), u, v)
  }
  const skin = { p: [], n: [], t: [], c: [] }, face = { p: [], n: [], t: [], c: [] }
  for (let i = 0; i < count; i += 3) {
    const bitten = gone[i] && gone[i + 1] && gone[i + 2]
    if (bitten && open) continue
    const into = bitten ? face : skin
    for (let k = i; k < i + 3; k++) {
      into.p.push(place[3 * k], place[3 * k + 1], place[3 * k + 2])
      into.t.push(uv.getX(k), uv.getY(k))
      if (!bitten) {
        into.n.push(n.getX(k), n.getY(k), n.getZ(k))
        into.c.push(color.getX(k), color.getY(k), color.getZ(k))
        continue
      }
      const at = { x: place[3 * k], y: place[3 * k + 1], z: place[3 * k + 2] }, u = at[other[0]], v = at[other[1]]
      const du = (edge(u + .0008, v) - edge(u - .0008, v)) / .0016, dv = (edge(u, v + .0008) - edge(u, v - .0008)) / .0016
      const l = hypot(1, du, dv), way3 = { [axis]: way / l, [other[0]]: -du / l, [other[1]]: -dv / l }
      into.n.push(way3.x, way3.y, way3.z)
      swatch.set(typeof flesh === 'function' ? flesh(u, v) : flesh).multiplyScalar(.93 + .07 * sin(u * 2100 + v * 900) * cos(v * 1700 - u * 600))
      into.c.push(swatch.r, swatch.g, swatch.b)
    }
  }
  const build = ({ p, n, t, c }) => {
    if (!p.length) return
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(t, 2))
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3))
    return g
  }
  return { skin: build(skin), face: build(face) }
}

// A block with softened edges and enough points to take a bite out of. The
// relief sinks grooves into the front.
function block(w, h, d, color, { soft = .004, relief, fine = .0042 } = {}) {
  const n = v => max(2, min(56, Math.round(v / fine)))
  const g = new T.BoxGeometry(w, h, d, n(w), n(h), max(2, min(10, n(d)))), { position: p, normal: m } = g.attributes, at = new T.Vector3(), inner = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    at.fromBufferAttribute(p, i)
    inner.set(max(-w / 2 + soft, min(w / 2 - soft, at.x)), max(-h / 2 + soft, min(h / 2 - soft, at.y)), max(-d / 2 + soft, min(d / 2 - soft, at.z)))
    at.sub(inner)
    if (at.lengthSq() > 1e-12) {
      at.normalize()
      m.setXYZ(i, at.x, at.y, at.z)
      at.multiplyScalar(soft)
    }
    at.add(inner)
    if (relief && at.z > 0) at.z -= relief(at.x, at.y)
    p.setXYZ(i, at.x, at.y, at.z)
  }
  if (relief) g.computeVertexNormals()
  return part(g, color)
}
const oval = (x, y, z, w, h, d, color, turn = [0, 0, 0], fine = 1) =>
  part(new T.SphereGeometry(1, 36 * fine, 24 * fine).scale(w, h, d).rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]).translate(x, y, z), color)
const solid = (profile, color, sides = 36) => part(new T.LatheGeometry(profile.map(([y, r]) => new T.Vector2(max(r, 1e-5), y)), sides), color)
const round = (n, r) => Array.from({ length: n + 1 }, (_, i) => r(i / n))
const speckle = (color, other, share = .5) => (x, y, z) => {
  const v = sin(x * 811 + y * 1277 + z * 613) * cos(x * 377 - y * 541 + z * 907)
  return '#' + swatch.set(color).lerp(spare.set(other), v > 1 - 2 * share ? .5 * v : 0).getHexString()
}
const spare = new T.Color()

const chocolate = 0x6b3a20, dark = 0x3a1d12, cream = 0xf6ecd2, curd = 0xf5efdf, wafer = 0xd59b52
const grooves = (w, h, across, down, deep = .0022) => (x, y) => {
  const u = abs(((x / w + .5) * across) % 1 - .5), v = abs(((y / h + .5) * down) % 1 - .5)
  return max(u, v) > .44 ? deep : 0
}

// The food itself, by id. `size` is taken from the pack when there is one.
const bare = {
  alenka: s => slab(s, 0x7d4627), babaev: s => slab(s, dark), vdohnov: s => slab(s, 0x5a2f1b),
  pryanik: ([w, h, d]) => ({
    skin: block(w * .92, h * .86, d * .72, (x, y, z) => z > d * .33 && abs(sin(x * 95) * cos(y * 95)) > .62 && hypot(x, y) < h * .62 || abs(abs(y) - h * .36) < .0025 && z > 0 ? 0xf3e4cc : 0x9a5a2c, { soft: .009 }),
    flesh: (y, z) => abs(z) < .0035 ? 0x6d2417 : 0xb87a45,
  }),
  halva: ([w, h, d]) => ({ skin: block(w * .94, h * .9, d * .86, speckle(0xc7ad7c, 0xe8d8ae), { soft: .004 }), flesh: 0xd2bb8c }),
  gematogen: ([w, h, d]) => ({ skin: block(w * .95, h * .82, d * .5, 0x4b2115, { relief: grooves(w, h, 6, 1) }), flesh: 0x5c2b1b }),
  tvorog: s => brick(s, curd), massa: s => ({ ...brick(s, speckle(0xf3e6c2, 0x7a4a2a, .06)), flesh: (y, z) => sin(y * 480) * cos(z * 610) > .82 ? 0x5e3520 : 0xf6ebcd }),
  syrok: s => glazed(s, dark), aleksandrov: s => glazed(s, 0x2b130c), druzhba: s => brick(s, 0xf3d57c), volna: s => brick(s, 0xf4dc92),
  rossiysky: s => cheese(s, 0xf0c552), gollandsky: s => cheese(s, 0xf3cd62),
  vafli: ([w, h, d]) => ({ skin: block(w * .95, h * .92, d * .86, (x, y, z) => abs(z) > d * .3 ? 0xd9a562 : 0xfaf5e8, { relief: grooves(w, h, 9, 6, .0016) }), flesh: (y, z) => abs(z) > d * .32 ? 0xd9a562 : 0xfcf8ee }),
  leningrad: ([w, h, d]) => ({ skin: block(w * .95, h * .92, d * .86, 0x4a2516), flesh: (y, z) => abs(z) > d * .37 || abs(y) > h * .41 ? 0x4a2516 : 0xfcf8ee }),
  kopeek: s => brick(s, 0xfaf4e4), lakomka: ([, h]) => ({ skin: solid(round(30, t => [h * .94 * (t - .5), .024 * min(1, 5 * min(t + .02, 1.02 - t)) ** .5 + .0011 * sin(t * 120)]), 0x4a2516), flesh: (x, z) => hypot(x, z) > .0205 ? 0x4a2516 : 0xfcf6ea }),
  lasunka: ([, h]) => cone(h * .94, .032, .024), sovcup: ([, h]) => cone(h, .038, .026), stakan: ([, h]) => cone(h, .038, .026),
  borodinsky: () => tinLoaf(0x4a2a17, 0x33190c, 0x6a4a30, 0xc9a56b), darnitsky: () => tinLoaf(0x96602f, 0x7b461c, 0xb08e63), kirpich: () => tinLoaf(0xe0a350, 0xbd6f25, 0xf6ead0),
  nareznoy: () => ({
    skin: merge([oval(0, 0, 0, .165, .052, .056, 0xd18a3a, undefined, 1.5), ...[-2, -1, 0, 1, 2].map(i => oval(i * .055, .0455 - .0035 * i * i, 0, .011, .008, .036, 0xf3cf8f, [0, .55, 0]))]),
    flesh: 0xfaf1da, size: [.33, .11, .115],
  }),
  semerenko: () => apple(0x8fb544, 0xb9cf62), aport: () => apple(0xb3271f, 0xd9703a),
  mandarin: () => fruit(.034, .84, 0xef8519, 0xf9a83c, 0x4d6b2a), tomato: () => fruit(.037, .86, 0xd0301c, 0xf0876a, 0x3f7a2c),
  lemon: () => ({ skin: solid(round(30, t => [.047 * (2 * t - 1), .0295 * sqrt(max(0, 1 - abs(2 * t - 1) ** 2.4)) + .006 * max(0, 1 - 9 * min(t, 1 - t))]), speckle(0xf0cb2e, 0xf9e06a)), flesh: (x, z) => hypot(x, z) > .024 ? 0xf8efc4 : 0xf6e27a, size: [.06, .094, .06] }),
  cucumber: () => ({ skin: part(solid(round(34, t => [.08 * (2 * t - 1), .0175 * sqrt(max(0, 1 - abs(2 * t - 1) ** 3.4)) + .0008 * sin(t * 90)]), 0xffffff).rotateZ(PI / 2), speckle(0x4a7d33, 0x9dbd63, .3)), flesh: (y, z) => hypot(y, z) > .0145 ? 0x8fb65c : 0xdbe8b0, size: [.16, .036, .036] }),
  vatrushka: () => ({ skin: merge([oval(0, 0, 0, .071, .021, .071, 0xcf8a3a), oval(0, .012, 0, .05, .013, .05, speckle(0xf8e7b0, 0xe6b45a, .2))]), flesh: (z, y) => y > .006 ? 0xfdf3cf : 0xf0d295, size: [.142, .046, .142] }),
  bulochka: () => ({ skin: merge([...[-1, 0, 1].map(i => oval(i * .034, .002 - abs(i) * .003, 0, .033, .031 - abs(i) * .004, .05, i ? 0xd18c35 : 0xdc9c42)), ...[-2, -1, 0, 1, 2].map(i => oval((i % 2) * .012, .031, i * .013, .003, .0018, .003, 0x33231c))]), flesh: 0xf6e4b8, size: [.134, .062, .1] }),
  pirozhok: () => ({ skin: merge([oval(0, 0, 0, .066, .026, .035, 0xc77c33), ...[-1, 0, 1].map(i => oval(i * .026, .0235 - .003 * abs(i), 0, .0035, .003, .013, 0xe6b877))]), flesh: (z, y) => hypot(z * .8, y) < .015 ? 0x7f8f42 : 0xf1dcae, size: [.132, .052, .07] }),
  sloyka: () => ({ skin: merge([0, 1, 2, 3].map(i => part(block(.128 - i * .008, .009, .098 - i * .007, i % 2 ? 0xc27a35 : 0xe3a550, { soft: .003 }).translate(0, -.015 + i * .0095, 0), i % 2 ? 0xb87030 : 0xe0a04c)).concat(oval(0, .0195, 0, .044, .005, .032, 0x8f2430))), flesh: (z, y) => floor(abs(y * 420)) % 2 ? 0xf5dfaa : 0xd6a058, size: [.128, .045, .098] }),
  cheburek: () => ({ skin: merge([oval(0, 0, 0, .082, .0145, .058, speckle(0xd49a3d, 0xa9651c, .3)), oval(-.005, .004, .004, .056, .0165, .036, 0xdca648)]), flesh: (z, y) => abs(y) < .007 && abs(z) < .038 ? 0x7b4a33 : 0xf0d6a0, size: [.164, .04, .116] }),
  fruktovoe: ([w, h]) => ({ skin: solid([[h * .42, w * .4], [h * .86, w * .445], [h * .95, w * .4], [h * 1.03, w * .3], [h * 1.07, w * .14], [h * 1.08, 0]].flatMap(([y, r], i, all) => i ? round(4, t => [all[i - 1][0] + (y - all[i - 1][0]) * t, all[i - 1][1] + (r - all[i - 1][1]) * t]).slice(1) : [[y, r]]), speckle(0xe4637a, 0xf08c9a)), flesh: 0xee8092 }),
}
const slab = ([w, h, d], color) => ({ skin: block(w * .96, h * .93, d * .78, color, { soft: .0025, relief: grooves(w * .96, h * .93, 5, 3) }), flesh: color })
const brick = ([w, h, d], color) => ({ skin: block(w * .95, h * .92, d * .88, color), flesh: typeof color === 'function' ? cream : color })
const glazed = ([w, h, d], color) => ({ skin: block(w * .95, h * .84, d * .84, color, { soft: .006 }), flesh: (y, z) => abs(z) > d * .36 || abs(y) > h * .36 ? color : 0xfbf6e8 })
const cheese = ([w, h, d], color) => ({ skin: block(w * .84, h * .8, d * .84, color, { soft: .003 }), flesh: (y, z) => sin(y * 190 + 1) * sin(z * 260 + y * 70) > .9 ? 0xcf9f35 : color })
const cone = (h, top, bottom) => ({
  skin: solid([
    ...round(18, t => [h * .62 * t - h / 2, bottom + (top - bottom) * t]), [h * .63 - h / 2, top + .003], [h * .68 - h / 2, top + .003], [h * .69 - h / 2, top - .001],
    ...round(12, t => [h * (.69 + .31 * sin(t * PI / 2)) - h / 2, (top - .001) * cos(t * PI / 2) ** .7]),
  ], (x, y, z) => y > h * .185 ? 0xfdf8ec : (floor((Math.atan2(x, z) + 9) * 7) + floor(y * 130)) % 2 ? 0xd39a50 : 0xc38740),
  flesh: (x, z) => hypot(x, z) > top - .003 ? wafer : 0xfffaf0, size: [2 * top + .006, h, 2 * top + .006],
})
const tinLoaf = (side, top, flesh, seeds) => ({
  skin: merge([block(.235, .1, .125, side, { soft: .012, fine: .007 }).translate(0, -.012, 0), oval(0, .034, 0, .121, .036, .066, top, undefined, 1.4),
    ...(seeds ? round(9, t => oval(.17 * (t - .5), .0655 - .06 * (t - .5) ** 2, .022 * sin(t * 40), .004, .0025, .003, seeds, undefined, .3)) : [])]),
  flesh, size: [.24, .13, .13],
})
const apple = (color, blush) => {
  const g = solid(round(30, t => {
    const a = t * PI, r = .0385 * (1 + .07 * cos(a))
    return [-r * cos(a) * .92 - .009 * max(0, 1 - sin(a) * 2.4) * -sign(cos(a)), r * sin(a) ** .92]
  }), (x, y, z) => '#' + swatch.set(color).lerp(spare.set(blush), .5 + .5 * sin(3 * Math.atan2(x, z) + y * 40)).getHexString())
  return { skin: merge([g, part(new T.CylinderGeometry(.0013, .0018, .021, 8).rotateZ(.25).translate(.002, .035, 0), 0x4b3522)]), flesh: 0xfaf3d2, size: [.077, .072, .077] }
}
const fruit = (r, squash, color, flesh, leaf) => ({
  skin: merge([oval(0, 0, 0, r, r * squash, r, speckle(color, 0xffffff, .02)), oval(0, r * squash, 0, r * .2, .0016, r * .2, leaf)]), flesh, size: [2 * r, 2 * r * squash, 2 * r],
})

// Little things taken out of a packet one by one.
const wrapped = (color, second = 0xf6f0de) => merge([block(.036, .017, .014, color, { soft: .005, fine: .006 }), ...[-1, 1].map(k => part(new T.ConeGeometry(.011, .017, 7, 1, true).rotateZ(k * PI / 2).translate(k * .024, 0, 0), second))])
const biscuit = (r, h, color, filling) => merge([-1, 1].map(k => solid([[-.4 * h, 0], [-.4 * h, r], [.4 * h, r], [.4 * h, 0]], color, 22).translate(0, k * h * (filling ? .75 : .2), 0)).concat(filling ? [solid([[-.4 * h, r * .92], [.4 * h, r * .92]], filling, 22)] : []))
const chip = color => {
  const g = new T.SphereGeometry(1, 14, 10).scale(.024, .0018, .017), p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 9 * p.getX(i) ** 2 - 12 * p.getZ(i) ** 2)
  g.computeVertexNormals()
  return part(g, speckle(color, 0xb8741c, .25))
}
const crouton = color => block(.026, .012, .012, speckle(color, 0x5d3414, .3), { soft: .002, fine: .005 })
const crumbs = {
  mishka: () => wrapped(0x3f78a8), shapochka: () => wrapped(0xb8322c), belochka: () => wrapped(0x3f7d4a), karakum: () => wrapped(0xd8a03a, 0x7a3a22), korovka: () => wrapped(0xf0cf5a),
  klyuchik: () => wrapped(0xe0ad38, 0xa8382c), barbaris: () => wrapped(0xc22f3c, 0xf3c9c4),
  sushki: () => part(new T.TorusGeometry(.0145, .0058, 9, 18), 0xd49c4c), ptichka: () => block(.034, .017, .017, 0x40200f, { soft: .003, fine: .006 }),
  zefir: () => merge([oval(0, 0, .006, .021, .018, .013, 0xfdf6f0), oval(0, 0, -.006, .021, .018, .013, 0xf3b6c2)]),
  limon: () => part(new T.CylinderGeometry(.021, .021, .009, 20, 1, false, 0, PI).rotateX(PI / 2), (x, y) => hypot(x, y) > .018 ? 0xe8ba22 : 0xf7dd58),
  kosichka: () => part(new T.CylinderGeometry(.0042, .0036, .062, 9), speckle(0xe8c07a, 0xc78a3c, .3)),
  krab: () => part(new T.CylinderGeometry(.0085, .0085, .066, 14), (x, y, z) => x > .002 ? 0xe2614a : 0xfaf0ea),
  palochki: () => part(new T.CapsuleGeometry(.0078, .034, 5, 12), speckle(0xf3cf5a, 0xfdf0c0, .3)),
  kartofel: () => merge([-1, 0, 1].map(i => part(new T.BoxGeometry(.0026, .046, .0026).rotateZ(i * .22).translate(i * .004, 0, i * .003), 0xe9bf55))),
  semechki: () => merge([-1, 0, 1].map(i => oval(i * .008, .002 * i, .003 * i, .0036, .0068, .0022, 0x2a2523, [0, 0, i * .6], .4))),
  pie: () => biscuit(.032, .013, 0x452015, 0xfaf0e0), banana: () => biscuit(.032, .013, 0xe0b548, 0xfaf0e0), cocoa: () => biscuit(.032, .013, 0x2c130c, 0xfaf0e0),
  oreo: () => biscuit(.022, .0055, 0x1d1416, 0xfaf6ee), oreoMilk: () => biscuit(.022, .0075, 0x1d1416, 0xfaf6ee),
  jubilee: () => block(.05, .034, .007, speckle(0xe0aa55, 0xbd8130), { soft: .002, fine: .006 }), vanilla: () => block(.05, .036, .007, speckle(0xe8bd72, 0xc99243), { soft: .002, fine: .006 }), tea: () => biscuit(.026, .007, speckle(0xe6b565, 0xc2863a)),
  wafers: () => block(.062, .026, .013, (x, y, z) => abs(z) < .002 || abs(abs(z) - .0052) < .0012 ? 0x6b3a20 : 0xe2b673, { soft: .0012, fine: .004 }), chocolate: () => biscuit(.027, .009, speckle(0x5a2f1b, 0x3a1b0f)),
  peanuts: () => merge([oval(0, .005, 0, .0062, .0075, .0062, 0xd9ab66, undefined, .5), oval(0, -.006, 0, .0066, .0078, .0066, 0xcf9d56, undefined, .5)]), cheesePuff: () => oval(0, 0, 0, .0115, .0112, .0115, speckle(0xf09a24, 0xffc45c, .4), undefined, .6),
}
const crumb = {}
function piece(id) {
  const key = id.split('-').at(-1)
  return (crumb[key] ??= (crumbs[key] ?? (id.startsWith('chips') || id === 'snack-0' ? () => chip(id === 'chips-bbq' ? 0xd98a35 : 0xf2c14e) : () => crouton(0xa9713a)))())
}

// Printed packs: everything on the shelves with a label, whole or opened.
function classicPack(id) {
  const [, , , name, tint = 0xb9bcba, cover = 0xb9bcba] = classics[familyOf(id)][id], { shape, size: [w, h, d], face: art } = packs[name], form = shapes()
  const skin = printed(id, art[1] / art[0], (c, wide, tall) => face(c, id, familyOf(id), wide, tall))
  const label = [], solidParts = [], lid = [], foot = labelled[shape], add = (list, key, scale, y = 0, color) => list.push(part(fit(form[key], scale, y), color))
  if (foot === undefined) add(label, shape, [w, h, d])
  else {
    const wide = shape === 'tin' ? .985 : 1.012, tall = art[1]
    add(label, 'sleeve', [w * wide, tall, d * wide], foot * h)
    add(solidParts, body[shape], [w, h, d], 0, shape === 'tin' ? 0xc9cbc8 : tint)
  }
  const top = (y, wide, color, list = lid) => add(list, 'top', [wide, .001, wide], y, color), cap = (y, wide, tall, color) => add(lid, 'cap', [wide, tall, wide], y - tall, color)
  if (shape === 'tin') top(h - .003, w * .94, 0xc3c5c1, solidParts)
  else if (shape === 'tub') top(h, w * .985, tint)
  else if (shape === 'milk') cap(h * 1.008, w * .6, h * .045, cover)
  else if (shape === 'pet') cap(h * .996, w * .36, h * .055, cover)
  else if (shape === 'glass') cap(h + .001, w * .43, .01, cover)
  return { size: [w, h, d], skin, label: readable(merge(label)), solid: solidParts.length && merge(solidParts), lid: lid.length && merge(lid), shape }
}
function marketPack(id) {
  const [family, key] = id.split('-'), product = range[family][key], shape = { juice: 'carton', chips: 'bag', sweets: 'box', hanging: 'hook' }[family], size = sizes[shape], [w, h, d] = size
  const skin = printed(id, 1.3, (c, wide) => {
    c.scale(wide / 200, wide / 200)
    wrapper(c, family, key, product[0], product[1], product[2], product[4])
  })
  const boxed = shape === 'carton' || shape === 'box'
  return {
    size, skin, shape: boxed ? 'block' : 'pillow', label: readable(part(fit(shapes()[boxed ? 'block' : 'pillow'], [w, h, d]))),
    lid: shape === 'carton' && part(new T.CylinderGeometry(.0144, .0144, .019, 20).translate(0, h + .008, .008), ['pear', 'village'].includes(key) ? 0x136f34 : 0xf4f0e6),
  }
}
function photoPack(id) {
  const soda = sodaIds.indexOf(id)
  if (soda >= 0) return { size: [.1, .326, .1], skin: photo('lemonade'), label: readable(part(bottleShape(bottles[soda], true), photos.lemonade ? undefined : 0x9dbb6a)), shape: 'soda' }
  if (id === 'korochki') return { size: [.17, .18, .075], skin: photo('korochki'), label: readable(part(snackShape(null), photos.korochki ? undefined : 0xe0a030)), shape: 'pillow' }
  // Plain bags in the colours of the ones on the shelf.
  const [base, band] = [['#b82a34', '#218ab2'], , ['#326954', '#b52530'], ['#e99718', '#164479'], ['#337c99', '#fbc43e']][id.at(-1)]
  const title = ['ЧИПСЫ', '', 'ЧЕСНОК', 'СЫР', 'СМЕТАНА И ЛУК'][id.at(-1)]
  return {
    size: [.17, .18, .075], shape: 'pillow', label: readable(part(snackShape([0, 0, 1, 1]))),
    skin: printed(id, 1.5, (c, w, h) => {
      c.scale(w / 128, w / 128)
      h *= 128 / w
      const rect = (x, y, a, b, color) => { c.fillStyle = color; c.fillRect(x, y, a, b) }
      rect(0, 0, 128, h, base)
      rect(0, 2, 128, 8, band)
      rect(0, h - 10, 128, 8, band)
      c.fillStyle = '#ffffff30'
      for (let j = 0; j < 8; j++) {
        c.beginPath()
        c.arc(10 + 18 * j, 159 + 10 * sin(j), 22, 0, 2 * PI)
        c.fill()
      }
      for (let j = 0; j < 15; j++) {
        c.save()
        c.translate(27 + j * 23 % 77, 112 + j * 19 % 39)
        c.rotate(1.83 * j)
        rect(-12, -6, 24, 12, j % 2 ? '#c98a3f' : '#a9682a')
        c.restore()
      }
      rect(0, 38, 128, 34, band)
      c.fillStyle = 'white'
      c.textAlign = 'center'
      c.font = 'bold 20px Arial'
      c.fillText(title, 64, 62, 116)
    }),
  }
}
const packFor = id => familyOf(id) ? classicPack(id) : id.includes('-') && range[id.split('-')[0]] ? marketPack(id) : id.startsWith('snack-') || id === 'korochki' || sodaIds.includes(id) ? photoPack(id) : undefined

// Which way things are held: a bottle or cup in the fist, a bar or a packet
// by its edge, and a warm bun between the thumb and the fingers.
const upright = new Set(['lasunka', 'lakomka', 'sovcup', 'stakan', 'fruktovoe', 'semerenko', 'aport', 'mandarin', 'tomato', 'lemon'])
const flat = new Set(['vatrushka', 'bulochka', 'pirozhok', 'sloyka', 'cheburek'])
const holds = { glass: .4, pet: .33, milk: .36, tin: .5, tub: .45, gable: .42, block: .42, pillow: .42, pyramid: .3, soda: .42 }

// What can be seen through its bottle: the glass, the drink, and how much of
// the light it stops.
const drinks = {
  buratino: [0xd3dfcb, 0xdd9618, .84], kremsoda: [0xd3dfcb, 0xe3bd55, .72], sayany: [0xcfdcc4, 0xb7a92f, .8], pepsi: [0xd6ddd8, 0x2b1008, .97],
  borjomi: [0x2f8a68, 0x1b6b4c, .72], ess4: [0x2f7548, 0x1c5a34, .74], ess17: [0x2f7548, 0x1c5a34, .74], narzan: [0x34794f, 0x1f5f3b, .74],
  polustrovo: [0xc3dbe2, 0xa9cdd8, .5], istochnik: [0xbad9ea, 0x9ccbe4, .5], nikola: [0xcdb79a, 0x4a220d, .95], ochakovo: [0xcdb79a, 0x522710, .95],
  steklo: [0xdde7e5, 0xfaf8ee, 1, .9], kefirchik: [0xdde7e5, 0xf6f5e6, 1, 1],
  dushes: [, 0xcc9a50, .96], baikal: [, 0x1c0c07, 1], tarhun: [, 0x1fa414, .96], chernoburatino: [, 0xcd9a52, .96],
  kruzhka: [0xdcebe9, 0x662a09, .96], soktomat: [0xdcebe9, 0xb5331c, 1, .5], sokyabloko: [0xdcebe9, 0xd9a03a, .86], sokbereza: [0xdcebe9, 0xdfe8dc, .5],
  gazirovka: [0xdcebe9, 0xe07f4e, .74],
}
// The mitten keeps clear of glass, or it would show on the inside.
const roomy = .005
const fullTo = { glass: .865, pet: .9, milk: .9, soda: .774 }
function drinkFor(id, shape, [w, h]) {
  const [, color, opacity, film] = drinks[id], outline = shape === 'soda' ? sodaOutline.map(([y, r]) => [y * h, r]) : outlines[shape].map(([y, r]) => [y * h, r * w])
  return drinkIn(shape, { outline, brim: shape === 'soda' ? h * .95 : h, full: h * fullTo[shape], color, opacity, film })
}
// A paper label is as wide as its print, so it leaves the back of the bottle
// to be seen through. It is turned a little to show the drink beside it.
function paperLabel(name) {
  const { shape, size: [w, h], face: [wide, tall] } = packs[name], r = w * .506
  return part(new T.CylinderGeometry(r, r, tall, 20, 1, true, -wide / w, 2 * wide / w).translate(0, labelled[shape] * h + tall / 2, 0).rotateY(.36))
}

function glassware(id) {
  const mug = id === 'kruzhka', [tint, color, opacity, film] = drinks[id]
  const r = mug ? .041 : .034, h = mug ? .125 : .115, group = new T.Group(), top = [[h, r], [h + .001, r - .002], [h, r - .003]]
  const drink = drinkIn(mug ? 'mug' : 'tumbler', { outline: [[.0098, r * .83], [h, r - .0008]], full: h - (mug ? .006 : .014), color, opacity, film, foam: mug ? .012 : 0 })
  const wall = new T.LatheGeometry([[.001, r * .8], [.004, r * .92], ...top, [.012, r * .86], [.012, 0]].map(([y, a]) => new T.Vector2(a, y)), 36)
  group.add(drink.group, drink.glass(tint, .2, wall))
  group.position.y = -h * .45
  return { group, show: drink.set, size: [2 * r, h, 2 * r], grip: h * .45 }
}

// `show(left, open)` takes the portions still in this one. `hold` tells the
// hand how to close round it, and `lips` is the point that goes to the mouth.
export function foodModel(id) {
  const { way, portions } = food(id), group = new T.Group()
  if (glasses.has(id)) {
    const { group: glass, show, size: [w, h, d], grip } = glassware(id)
    group.add(glass)
    return { group, hold: ['wrap', w / 2 + roomy, d / 2 + roomy, 2], lips: new T.Vector3(0, h - grip, 0), show: left => show(left / portions) }
  }
  const pack = packFor(id), size = pack?.size, content = way === 'bite' && bare[id]?.(size)
  const [w, h, d] = content?.size ?? size, across = way !== 'drink' && !upright.has(id), plate = flat.has(id)
  // Bars, packets and loaves hang to the left of the hand, upright things
  // stand in it.
  const right = way === 'bag' ? .03 : .034, offset = across ? [right - w / 2, way === 'bag' ? .015 : plate ? 0 : -.014, 0] : [0, h * (.5 - (content && !pack ? .12 : holds[pack?.shape] ?? .42)), 0]
  if (id === 'fruktovoe') offset[1] = h * .05
  const inner = new T.Group()
  inner.position.set(...offset)
  group.add(inner)
  // Packs stand on their base, and food is built round its middle.
  const packed = new T.Group()
  packed.position.y = pack ? -h / 2 : 0
  inner.add(packed)
  const mesh = (parent, geo, material) => {
    const m = new T.Mesh(geo, material)
    parent.add(m)
    return m
  }
  const lips = new T.Vector3(), gap = drinks[id] ? roomy : 0
  const hold = plate ? ['plate', h / 2] : across ? ['edge', min(way === 'bag' ? .03 : .066, d / 2)] : ['wrap', min(w / 2, .05) + gap, min(d / 2, .05) + gap, ['block', 'gable', 'pillow', 'pyramid'].includes(pack?.shape) ? 6 : 2]
  if (id === 'treugolnik') hold.splice(1, 2, .046, .042)
  if (way === 'drink') {
    const { shape } = pack, seen = drinks[id] && drinkFor(id, shape, size), glued = shape === 'glass' || shape === 'milk'
    let skin = pack.skin
    if (seen) {
      packed.add(seen.group)
      if (shape === 'soda') {
        // The label, the cap and the lemonade are one photograph.
        if (skin.map) skin = seen.photograph(skin.map, [h * .144, h * .438, h * .774, h * .932])
      } else packed.add(seen.glass(drinks[id][0]))
    }
    const paper = glued ? paperLabel(shape) : pack.label, whole = mesh(packed, paper, skin)
    if (seen && shape !== 'soda') mesh(packed, paper, paperBack()).scale.set(.994, 1, .994)
    else if (pack.solid) mesh(packed, pack.solid, shape === 'tin' ? gloss() : plain())
    const lid = pack.lid && mesh(packed, pack.lid, plain()), cream = { smetana: 0xfaf6ea, chudo: 0xf2a9b8, rastishka: 0xf3ecc8, yantar: 0xf3dc98, viola: 0xf6e4ac }[id]
    let opened, inside
    if (cream) {
      // A spoonful lower each time, with some of it left on the wall.
      inside = new T.Group()
      inside.add(new T.Mesh(part(fit(shapes().top, [1, .001, 1]), cream), milky()))
      mesh(inside, part(pack.label.clone(), cream), smeared()).scale.set(.985, 1, .985)
      packed.add(inside)
    }
    if (shape === 'soda' || shape === 'pillow') {
      // The red cap is part of the photograph, and a soft pack has a corner to tear.
      opened = mesh(packed, cut(pack.label, { axis: 'y', way: 1, share: shape === 'soda' ? .045 : .05, teeth: shape === 'soda' ? 0 : .003, open: true }).skin, skin)
    }
    if (shape === 'soda') whole.renderOrder = opened.renderOrder = 3
    lips.set(0, h - h / 2 + offset[1], shape === 'gable' ? .02 : 0)
    return {
      group, hold, lips, show(left, open) {
        seen?.set(left / portions)
        if (lid) lid.visible = !open
        if (inside) {
          const [layer] = inside.children, up = .08 + .84 * left / portions
          inside.visible = open
          layer.position.y = h * up
          layer.scale.x = layer.scale.z = w * (.82 + .13 * up) * .985
        }
        if (opened) {
          opened.visible = open
          whole.visible = !open
        }
      },
    }
  }
  if (way === 'bag') {
    const whole = mesh(packed, pack.label, pack.skin), torn = new T.Group(), boxed = pack.shape === 'block' || pack.shape === 'disc'
    if (pack.shape !== 'disc') {
      const { skin } = cut(pack.label, { axis: 'y', way: 1, share: boxed ? .02 : .1, teeth: boxed ? 0 : .004, open: true })
      mesh(torn, skin, pack.skin)
      mesh(torn, skin, foil())
    }
    packed.add(torn)
    const bits = Array.from({ length: portions }, (_, i) => {
      const m = mesh(torn, piece(id), plain())
      m.position.set(w * .3 * (((i * 2) % portions) / (portions - 1) * 2 - 1) * .8, h * (boxed ? .95 : .87) + .008 * (i % 3), boxed ? d * .12 * (i % 2 ? 1 : -1) : -d * (.12 + .05 * (i % 2 ? 1 : -1)))
      m.rotation.set(1.3 * i, .8 * i, 2.1 * i)
      return m
    })
    lips.set(offset[0], offset[1] + h * .45, 0)
    return {
      group, hold, lips, piece: () => new T.Mesh(piece(id), plain()), show(left, open) {
        whole.visible = !open || pack.shape === 'disc'
        torn.visible = open && pack.shape !== 'disc'
        bits.forEach((bit, i) => { bit.visible = i < left - 1 })
      },
    }
  }

  // Something to bite: a printed pack first, then the food coming out of it.
  const sleeve = pack && !['sovcup', 'stakan', 'pryanik', 'rossiysky', 'gollandsky'].includes(id) && id !== 'fruktovoe' && !familyMeat.has(id)
  const { skin: core, flesh } = content ?? { skin: part(pack.label.clone().translate(0, -h / 2, 0)), flesh: speckle2(id) }
  const axis = across ? 'x' : 'y', direction = across ? -1 : 1, stages = new Map(), length = across ? w : h
  const whole = pack && mesh(packed, pack.label, pack.skin), lid = pack?.lid && mesh(packed, pack.lid, plain()), bites = new T.Group()
  if (id === 'fruktovoe') whole.visible = true
  inner.add(bites)
  function stage(eaten) {
    if (stages.has(eaten)) return stages.get(eaten)
    const made = new T.Group(), share = eaten / portions * (id === 'fruktovoe' ? .8 : .86) + (eaten ? .06 : 0)
    if (id === 'bublik') ringPart(made, share)
    else {
      const { skin, face } = eaten ? cut(core, { axis, way: direction, share, arcs: min(.012, length * .1), phase: eaten * .37, flesh }) : { skin: core }
      if (skin) mesh(made, skin, content ? plain() : pack.skin)
      if (face) mesh(made, face, plain())
    }
    if (sleeve) {
      const torn = cut(pack.label, { axis, way: direction, share: min(.8, share + .32), teeth: .005, phase: eaten * .3, open: true }).skin
      for (const material of [pack.skin, foil()]) mesh(made, torn, material).position.y = -h / 2
    }
    bites.add(made)
    stages.set(eaten, made)
    made.userData.end = length * (.5 - share)
    return made
  }
  const crossed = across ? 0 : offset[0]
  return {
    group, hold, lips, crumb: crumbly[id], show(left, open) {
      const eaten = max(0, portions - left), out = open || !pack, now = out && stage(eaten)
      for (const made of stages.values()) made.visible = made === now
      if (whole) whole.visible = !out || id === 'fruktovoe'
      if (lid) lid.visible = !out
      const end = now ? now.userData.end : length / 2
      if (across) lips.set(offset[0] - end, offset[1], 0)
      else lips.set(crossed, offset[1] + end, 0)
    },
  }
}
// What falls off a bite of something baked, or a glaze.
const crumbly = {
  borodinsky: 0x6a4a30, darnitsky: 0xb08e63, kirpich: 0xf0d9a4, nareznoy: 0xf3d79c, bublik: 0xe9bf74, vatrushka: 0xe9b768, bulochka: 0xecc67e, pirozhok: 0xe2ad62,
  sloyka: 0xf1cd84, cheburek: 0xe0a94f, pryanik: 0xb87a45, vafli: 0xe2b673, leningrad: 0x4a2516, lakomka: 0x4a2516, stakan: 0xd39a50, sovcup: 0xd39a50, lasunka: 0xd39a50,
  halva: 0xdcc694, alenka: 0x7d4627, babaev: 0x3a1d12, vdohnov: 0x5a2f1b, syrok: 0x3a1d12, aleksandrov: 0x2b130c,
}
const familyMeat = new Set(['doktor', 'lyubit', 'molochnaya', 'servelat'])
const speckle2 = id => (y, z) => {
  const fat = sin(y * 620 + z * 180) * cos(z * 710 - y * 240)
  return hypot(y, z) > .0345 ? 0xe9b9a2 : id === 'servelat' ? fat > .35 ? 0xe8c4b2 : 0x8e3a30 : id === 'lyubit' && fat > .62 ? 0xf8e9dc : 0xe79c8d
}
// A bublik is a ring, so it is eaten round from the left.
function ringPart(into, share) {
  const start = PI * share * 1.05, arc = 2 * (PI - start), R = .05, r = .0195
  into.add(new T.Mesh(part(new T.TorusGeometry(R, r, 14, 60, arc).rotateZ(-arc / 2), speckle(0xc87c30, 0x8d4c18, .3)), plain()))
  into.add(new T.Mesh(merge(round(26, t => {
    const a = arc * (t - .5), b = .5 + .8 * sin(t * 70)
    return oval((R + r * cos(b)) * cos(a), (R + r * cos(b)) * sin(a), r * sin(b), .0022, .0022, .0014, 0x26221f, undefined, .2)
  })), plain()))
  if (share) for (const k of [-1, 1]) into.add(new T.Mesh(oval(R * cos(k * arc / 2), R * sin(k * arc / 2), 0, r * .97, r * .97, r * .97, 0xf8ecd0, undefined, .6), plain()))
}
bare.bublik = () => ({ skin: part(new T.TorusGeometry(.05, .0195, 8, 12)), flesh: 0xf8ecd0, size: [.139, .139, .039] })
