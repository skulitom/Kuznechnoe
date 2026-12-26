import * as T from 'three'
import { body, labelled, outlines, packForms } from './classicShelves.js'
import { classics, packs } from './classicRange.js'
import { face } from './classicPrint.js'
import { range } from './marketRange.js'
import { sizes } from './marketShelves.js'
import { wrapper } from './marketPrint.js'
import { bottleShape, bottles, snackShape, sodaIds, sodaOutline } from './marketProducts.js'
import { dishModel, inTins, openTin } from './dishModel.js'
import { food, glasses, plated } from './foodPlan.js'
import { block, foil, gloss, merge, milky, oval, paperBack, part, plain, round, smeared, solid, spare, speckle, swatch } from './foodParts.js'
import { drinkIn, late } from './liquid.js'
import { isSkewer } from './firePlan.js'
import { onSkewer } from './skewerModel.js'
import { lostModels } from './lostModel.js'
import { toyModels } from './toyModel.js'
import { popperModel } from './popperModel.js'
import { popperId } from './popperPlan.js'
import { isRare, rareNumber } from './rarePlan.js'
import { rocketModel } from './rocketModel.js'
import { mushroomModel } from './mushroomModel.js'
import { isMushroom } from './mushroomPlan.js'
import { partModel } from './partModel.js'
import { isPart } from './partPlan.js'
import { deckId, isTape, tapeNumber } from './tapeList.js'
import { deckInHand, tapeInHand } from './tapeModel.js'
import { mapperInHand } from './mapperModel.js'
import { mapperId } from './mapperPlan.js'
import { fishModel } from './fishModel.js'
import { isFish, rodId } from './fishPlan.js'
import { rodModel } from './rodModel.js'

// Food as it is held: the same printed packs as on the shelves at their real
// size, opened, sipped and bitten. The origin is in the grip. Models share
// their geometry and prints between the player and everyone else.
const { PI, sin, cos, sqrt, abs, min, max, floor, sign, hypot } = Math
const paper = {}

let forms
const shapes = () => (forms ??= packForms(28, 2))
// Photographs of the lemonade and croutons, once the town has loaded them.
let photos = {}
// A piece by itself, such as a cat is given.
export const morsel = id => new T.Mesh(isFish(id) ? crumb.fish ??= oval(0, 0, 0, .023, .009, .012, 0xe3cdb6, undefined, .5) : inTins(id) ? crumb['tinned ' + id] ??= oval(0, 0, 0, .021, .0085, .011, treat[id] ?? 0xb7885c, undefined, .5) : familyMeat.has(id) ? crumb.slice ??= solid([[-.003, 0], [-.003, .021], [.003, .021], [.003, 0]], 0xe79c8d, 20) : piece(id), plain())
const treat = { tushonka: 0x8b5a3c, vetchina: 0xdf8f88, kilka: 0xb8502c, shproty: 0xa9752a }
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
  kozinaki: ([w, h, d]) => ({ skin: block(w * .95, h * .84, d * .62, speckle(0xd9a350, 0xf3e4bd, .42), { soft: .003 }), flesh: (y, z) => sin(y * 900) * cos(z * 800) > .1 ? 0xf0dfb4 : 0xc98a3c }),
  shcherbet: s => ({ ...brick(s, speckle(0xe3c08a, 0xb5713a, .12)), flesh: (y, z) => sin(y * 330) * cos(z * 410) > .66 ? 0xc0854a : 0xe6c592 }),
  tort: ([w, h, d]) => ({ skin: block(w * .95, h * .93, d * .84, (x, y, z) => abs(z) > d * .36 ? 0x5a2f1b : floor((z / d + .5) * 9) % 2 ? 0x6b3a20 : 0xe2b673, { relief: grooves(w, h, 10, 6, .0014) }), flesh: (y, z) => floor((z / d + .5) * 9) % 2 ? 0x6b3a20 : 0xe2b673 }),
  petushok: () => rooster(),
  ledenets: () => ({ skin: merge([oval(0, .03, 0, .0165, .0165, .0165, (x, y, z) => sin(5 * Math.atan2(x, z) + y * 260) > .2 ? 0xf7f1ea : 0xe0457f), part(new T.CylinderGeometry(.0021, .0021, .074, 9).translate(0, -.022, 0), 0xf6f2e6)]), flesh: 0xf28ab0, size: [.018, .108, .018] }),
  // Rye dough pinched up round mashed potato, browned in the oven.
  kalitka: () => ({ skin: merge([
    oval(0, -.003, 0, .07, .0095, .047, speckle(0x8f5a2c, 0x6d4020, .35)), oval(0, .0025, 0, .054, .0098, .034, speckle(0xf4dc9a, 0xc98a36, .3)),
    ...round(33, t => { const a = 2 * PI * t, k = 1 + .035 * sin(16.5 * a); return oval(.0615 * k * cos(a), .0045, .0405 * k * sin(a), .0085, .0072, .0062, t * 33 % 2 < 1 ? 0xa56c36 : 0x87532a, [0, -a, 0], .35) }),
  ]), flesh: (z, y) => y > -.002 && abs(z) < .034 ? 0xfaebbd : 0x9a6a3c, size: [.142, .026, .096] }),
  chernichnik: () => ({ skin: merge([
    solid([[-.013, 0], [-.013, .03], [.011, .0405], [.0125, .038], [.007, .0345], [.007, 0]], speckle(0xd9984a, 0xb8742c, .3)), solid([[.0075, .0345], [.0095, .02], [.01, 0]], 0x3a2458),
    ...round(27, t => { const i = t * 27, a = i * 2.39996, r = .0315 * sqrt((i + .5) / 28); return oval(r * cos(a), .0125 + .0045 * (1 - r / .032), r * sin(a), .0052, .0049, .0052, i % 4 < 1 ? 0x5a63a8 : 0x343a78, undefined, .3) }),
  ]), flesh: (z, y) => y > .004 ? 0x4a2a6e : 0xecc684, size: [.082, .036, .082] }),
  slivochnaya: () => ({ skin: merge([
    oval(0, -.006, 0, .045, .021, .045, speckle(0xc8823a, 0xa9652a, .2)), oval(0, .012, 0, .04, .0115, .04, 0xfdf8ec),
    ...round(9, t => oval(.0335 * cos(2 * PI * t), .012, .0335 * sin(2 * PI * t), .0105, .0095, .0105, 0xfffdf5, undefined, .5)), oval(0, .024, 0, .035, .0125, .035, speckle(0xd6924a, 0xb8742e, .2)),
    ...round(20, t => oval(.027 * cos(20 * t * 2.4) * sqrt(t), .0365 - .009 * t, .027 * sin(20 * t * 2.4) * sqrt(t), .003, .001, .003, 0xffffff, undefined, .2)),
  ]), flesh: (z, y) => y > .005 && y < .018 ? 0xfffdf5 : 0xf3dcab, size: [.092, .064, .092] }),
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
  // Four lobes round a hollow, with a stub of the stalk.
  pepper: () => ({ skin: merge([...[0, 1, 2, 3].map(k => part(solid(round(26, t => [.096 * t - .052, .0285 * sin(PI * min(1, .1 + t * .93)) ** .5 * (.72 + .3 * t)]), 0xffffff, 26).translate(.0125 * cos(k * PI / 2 + .4), 0, .0125 * sin(k * PI / 2 + .4)), speckle(0xc42a1c, 0xe05a34, .16))),
    part(new T.CylinderGeometry(.0032, .0046, .021, 9).rotateZ(.16).translate(0, .046, 0), 0x5f8a3a), oval(0, .0385, 0, .0115, .0035, .0115, 0x6f9a42)]), flesh: (x, z) => hypot(x, z) < .024 ? 0xf3ddb8 : 0xd8402a, size: [.08, .102, .08] }),
  carrot: () => ({ skin: merge([part(solid(round(26, t => [.085 * (2 * t - 1), (.004 + .0135 * t ** .7) * sqrt(max(0, 1 - max(0, t * 1.12 - .12) ** 14)) + .0004 * sin(t * 80)]), 0xffffff, 24).rotateZ(-PI / 2), speckle(0xe5732a, 0xf08c42, .3)),
    ...[-1, 0, 1].map(k => part(new T.CylinderGeometry(.0012, .0022, .019, 6).rotateZ(-PI / 2 + k * .3).translate(.092, k * .003, 0), 0x6d8f3a))]), flesh: (y, z) => hypot(y, z) < .0062 ? 0xf5a24a : 0xec7f2c, size: [.17, .036, .036] }),
  onion: () => ({ skin: solid(round(30, t => [.064 * t - .029, t > .88 ? .0042 + .001 * sin(t * 90) : .0355 * sin(PI * min(1, t * 1.06 + .02)) ** .72 + .0035]), (x, y, z) => cos(9 * Math.atan2(x, z)) > .86 ? 0xa8692a : 0xcb8f43), flesh: (x, z) => sin(hypot(x, z) * 1150) > .55 ? 0xd9cdae : 0xf8f4e4, size: [.074, .066, .074] }),
  kisel: s => brick(s, speckle(0xc8475a, 0xf0d5d3, .35)),
  potato: () => ({ skin: merge([oval(0, 0, 0, .037, .029, .031, speckle(0xb98f5a, 0x8f6a3e, .22)), ...round(6, t => oval(.029 * cos(t * 17), .021 * sin(t * 23), .0225 * sin(t * 17 + 1), .0028, .0016, .0028, 0x7d5a34, undefined, .2))]), size: [.074, .058, .062] }),
  beet: () => ({ skin: merge([solid(round(28, t => [.074 * t - .042, .0012 + .0365 * sin(PI * max(0, t * 1.16 - .16)) ** .62]), speckle(0x6e1f3a, 0x4d1a2b, .3)), ...[-1, 0, 1].map(k => part(new T.CylinderGeometry(.0024, .003, .024, 7).rotateZ(-k * .34).translate(k * .006, .038, 0), k ? 0x8c2a4a : 0x7a9340))]), size: [.075, .08, .075] }),
  cabbage: () => ({ skin: merge([oval(0, 0, 0, .077, .072, .077, (x, y, z) => abs(sin(5 * Math.atan2(x, z) + 9 * y)) < .07 ? 0xe9efcf : 0xb4cb84),
    ...[0, 1, 2].map(i => part(new T.SphereGeometry(.0805, 64, 40, 0, 2.1, .35, 1.75).scale(1, .94, 1).rotateX(.16 * (i - 1)).rotateY(i * 2.1), (x, y, z) => leaf(((Math.atan2(x, z) - 1.05 - i * 2.1 + 15.7) % (2 * PI)) - PI, y, i ? 0x9fbd6a : 0x8fb05c)))]), size: [.158, .148, .158] }),
  myach: () => ({ skin: merge([oval(0, 0, 0, .079, .079, .079, 0xc8403a, undefined, 1.2), part(new T.CylinderGeometry(.0797, .0797, .02, 48, 1, true).rotateZ(.35), 0xf4e3a2)]), size: [.158, .158, .158] }),
  vatrushka: () => ({ skin: merge([oval(0, 0, 0, .071, .021, .071, 0xcf8a3a), oval(0, .012, 0, .05, .013, .05, speckle(0xf8e7b0, 0xe6b45a, .2))]), flesh: (z, y) => y > .006 ? 0xfdf3cf : 0xf0d295, size: [.142, .046, .142] }),
  bulochka: () => ({ skin: merge([...[-1, 0, 1].map(i => oval(i * .034, .002 - abs(i) * .003, 0, .033, .031 - abs(i) * .004, .05, i ? 0xd18c35 : 0xdc9c42)), ...[-2, -1, 0, 1, 2].map(i => oval((i % 2) * .012, .031, i * .013, .003, .0018, .003, 0x33231c))]), flesh: 0xf6e4b8, size: [.134, .062, .1] }),
  pirozhok: () => ({ skin: merge([oval(0, 0, 0, .066, .026, .035, 0xc77c33), ...[-1, 0, 1].map(i => oval(i * .026, .0235 - .003 * abs(i), 0, .0035, .003, .013, 0xe6b877))]), flesh: (z, y) => hypot(z * .8, y) < .015 ? 0x7f8f42 : 0xf1dcae, size: [.132, .052, .07] }),
  sloyka: () => ({ skin: merge([0, 1, 2, 3].map(i => part(block(.128 - i * .008, .009, .098 - i * .007, i % 2 ? 0xc27a35 : 0xe3a550, { soft: .003 }).translate(0, -.015 + i * .0095, 0), i % 2 ? 0xb87030 : 0xe0a04c)).concat(oval(0, .0195, 0, .044, .005, .032, 0x8f2430))), flesh: (z, y) => floor(abs(y * 420)) % 2 ? 0xf5dfaa : 0xd6a058, size: [.128, .045, .098] }),
  cheburek: () => ({ skin: merge([oval(0, 0, 0, .082, .0145, .058, speckle(0xd49a3d, 0xa9651c, .3)), oval(-.005, .004, .004, .056, .0165, .036, 0xdca648)]), flesh: (z, y) => abs(y) < .007 && abs(z) < .038 ? 0x7b4a33 : 0xf0d6a0, size: [.164, .04, .116] }),
  fruktovoe: ([w, h]) => ({ skin: solid([[h * .42, w * .4], [h * .86, w * .445], [h * .95, w * .4], [h * 1.03, w * .3], [h * 1.07, w * .14], [h * 1.08, 0]].flatMap(([y, r], i, all) => i ? round(4, t => [all[i - 1][0] + (y - all[i - 1][0]) * t, all[i - 1][1] + (r - all[i - 1][1]) * t]).slice(1) : [[y, r]]), speckle(0xe4637a, 0xf08c9a)), flesh: 0xee8092 }),
}
// Burnt sugar poured into a flat mould, on a stick.
const rooster = () => {
  const red = (x, y, z) => abs(z) > .0034 ? 0xe0461f : 0xb8240f, thin = (x, y, a, b, turn = 0) => part(oval(0, 0, 0, a, b, .0046, 0xffffff).rotateZ(turn).translate(x, y, 0), red)
  return {
    skin: merge([thin(0, .02, .019, .0145), thin(-.009, .034, .009, .013, .5), thin(-.0125, .0445, .0078, .0074), thin(-.021, .044, .0042, .0022, .2), thin(-.0125, .0525, .0062, .0036), thin(-.0165, .037, .0026, .0042),
      thin(.0175, .031, .0062, .016, -.7), thin(.0225, .024, .0056, .0145, -1.05), thin(.013, .0355, .0056, .0135, -.3), thin(0, .007, .009, .0055),
      part(new T.CylinderGeometry(.0021, .0021, .072, 9).translate(0, -.026, 0), 0xe9d3a4)]),
    flesh: 0xf0653a, size: [.018, .118, .018],
  }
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
  sever: () => wrapped(0x1f4f9a, 0xeaf4fb), lastochka: () => wrapped(0x17315f, 0xf7d24a), burevestnik: () => wrapped(0x1b6a8c, 0xf3ead0), shkolnye: () => wrapped(0x8a2a1c, 0xf0c95a),
  trufel: () => wrapped(0x5a2f78, 0xe9c65c), grilyazh: () => wrapped(0x9a3a1c, 0xe9c65c), gusi: () => wrapped(0xfaf1da, 0xef8a1f), rakovye: () => wrapped(0xe8503a, 0xfdf4ee), kiskis: () => wrapped(0xf2c62c, 0xc8281f),
  kurabye: () => merge([...round(6, t => oval(.0125 * cos(t * 2 * PI), .0125 * sin(t * 2 * PI), 0, .0085, .0085, .0052, t * 6 % 2 < 1 ? 0xe2ab58 : 0xecbd70)), oval(0, 0, .0035, .0058, .0058, .004, 0xb8241c)]),
  ovsyanoe: () => solid([[-.0036, 0], [-.0036, .022], [.0014, .024], [.0046, .017], [.0054, 0]], speckle(0xc28846, 0xe9c68c, .3), 22).rotateX(PI / 2),
  monpanse: () => merge([[0xd8332c, -.009, 0], [0xf2a51e, .008, .004], [0x5fae3c, 0, -.008]].map(([color, x, y]) => oval(x, y, 0, .0082, .0066, .0056, color, undefined, .5))),
  pastila: () => merge([[-.0052, 0xfdf6f0], [.0052, 0xf6b8c8]].map(([z, color]) => block(.017, .044, .0104, color, { soft: .002, fine: .005 }).translate(0, 0, z))),
  artek: () => block(.06, .026, .013, (x, y, z) => abs(z) < .002 || abs(abs(z) - .0052) < .0012 ? 0xc98a4a : 0xe9c07a, { soft: .0012, fine: .004 }),
  solomka: () => merge([-1, 0, 1].map(i => part(new T.CapsuleGeometry(.0021, .086, 4, 8).rotateZ(i * .1).translate(i * .005, 0, i * .002), speckle(0xc98a3c, 0xf3d7a0, .12)))),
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
  askorbinka: () => part(new T.CylinderGeometry(.0095, .0095, .0042, 20).rotateX(PI / 2), 0xfdf6e8),
  polosatik: () => block(.052, .0028, .013, (x, y, z) => abs(sin(z * 620 + x * 24)) > .86 ? 0xa86a1c : 0xe3a53a, { soft: .001, fine: .003 }),
  kalmar: () => merge([-1, 0, 1].map(i => part(new T.CapsuleGeometry(.0021, .042, 4, 7).rotateZ(PI / 2 + i * .2).translate(0, i * .0045, i * .002), speckle(0xf3e3bd, 0xcf9d56, .25)))),
  fistashki: () => merge([oval(0, 0, -.0022, .0068, .0098, .0052, 0xe9d6ab, undefined, .5), oval(0, 0, .0022, .0052, .0086, .0046, 0x93b84c, undefined, .5)]),
  peanuts: () => merge([oval(0, .005, 0, .0062, .0075, .0062, 0xd9ab66, undefined, .5), oval(0, -.006, 0, .0066, .0078, .0066, 0xcf9d56, undefined, .5)]), cheesePuff: () => oval(0, 0, 0, .0115, .0112, .0115, speckle(0xf09a24, 0xffc45c, .4), undefined, .6),
}
// Broken off dry, the way schoolchildren eat them.
const noodles = () => merge([0, 1, 2].flatMap(i => [0, 1, 2, 3].map(k => part(new T.TorusGeometry(.0058, .0013, 5, 12, PI).rotateZ(k % 2 ? PI : 0).translate(.0116 * (k - 1.5), .0046 * (i - 1), .0022 * (i % 2)), 0xecc56a))))
Object.assign(crumbs, {
  rafinad: () => block(.021, .012, .012, 0xfdfdfb, { soft: .0012, fine: .004 }), doshirak: noodles, kurochka: noodles, rollton: noodles, bigbon: noodles,
  sosiski: () => part(new T.CapsuleGeometry(.0095, .062, 6, 14).rotateZ(PI / 2), 0xdc8a78),
  salo: () => block(.052, .0045, .024, (x, y, z) => z < -.0095 ? 0xb98a5a : abs(sin(z * 330 + x * 26)) > .965 ? 0xe39a90 : 0xfbf3ea, { soft: .0012, fine: .004 }),
  seld: () => block(.03, .0125, .024, (x, y, z) => y < -.0035 ? 0x7f8f99 : 0xb57a68, { soft: .004, fine: .004 }),
  skumbria: () => block(.03, .015, .026, (x, y, z) => y < -.0045 ? sin(x * 420) > .2 ? 0x54493a : 0xb58a3e : 0xe0b48a, { soft: .005, fine: .004 }),
})
crumbs.arahis = crumbs.peanuts
const crumb = {}
function piece(id) {
  const key = id.split('-').at(-1)
  return (crumb[key] ??= (crumbs[key] ?? (id.startsWith('chips') || id === 'snack-0' ? () => chip(id === 'chips-bbq' ? 0xd98a35 : 0xf2c14e) : () => crouton(0xa9713a)))())
}

// The jars from the woods and gardens have a paper label from somebody's home.
const homely = { honey: ['МЁД', 0xe39a26, 0xf4efe2, '#8a5312'], jam: ['ВАРЕНЬЕ', 0x8e1f2b, 0xc8a24a, '#8d2036'] }
function homeJar(id) {
  const [title, inside, cover, ink] = homely[id], size = [.092, .134, .092], [w, h, d] = size, form = shapes()
  const skin = printed(id, .32, (c, wide, tall) => {
    c.fillStyle = '#fbf3d9'
    c.fillRect(0, 0, wide, tall)
    c.strokeStyle = c.fillStyle = ink
    c.lineWidth = 4
    c.strokeRect(8, 8, wide - 16, tall - 16)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = `bold ${Math.round(tall * .4)}px Georgia`
    for (const x of [.25, .75]) c.fillText(title, wide * x, tall * .52, wide * .42)
  })
  const lid = part(fit(form.cap, [w * .9, h * .13, d * .9], h * .885), cover)
  return { size, skin, label: readable(part(fit(form.sleeve, [w * 1.012, .046, d * 1.012], h * .22))), solid: part(fit(form.jar, size), inside), lid, shape: 'jar' }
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
  else if (shape === 'jar') cap(h * 1.005, w * .9, h * .1, cover)
  else if (shape === 'glass') cap(h + .001, w * .43, .01, cover)
  return { size: [w, h, d], skin, label: readable(merge(label)), solid: solidParts.length && merge(solidParts), lid: lid.length && merge(lid), shape }
}
// A jar of dip: its label goes round twice, as wide as the picture on the shelf.
function dipJar(id) {
  const [family, key] = id.split('-'), product = range[family][key], size = sizes.jar, [w, h, d] = size, form = shapes()
  const skin = printed(id, .32, (c, wide) => {
    c.scale(wide / 400, wide / 400)
    c.translate(0, -104)
    for (let i = 0; i < 2; i++) {
      c.save()
      c.translate(200 * i, 0)
      c.beginPath()
      c.rect(0, 0, 200, 260)
      c.clip()
      wrapper(c, family, key, product[0], product[1], product[2], product[4])
      c.restore()
    }
  })
  return {
    size, skin, shape: 'jar', label: readable(part(fit(form.sleeve, [w * 1.012, h * .62, d * 1.012], h * .13))), solid: part(fit(form.jar, size), key === 'salsa' ? 0xb8301a : 0xf0c25a),
    lid: part(fit(form.cap, [w * .9, h * .13, d * .9], h * .885), key === 'salsa' ? 0xc3131e : 0x22449b),
  }
}
function marketPack(id) {
  if (id.startsWith('dip-')) return dipJar(id)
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
const packFor = id => homely[id] ? homeJar(id) : familyOf(id) ? classicPack(id) : id.includes('-') && range[id.split('-')[0]] ? marketPack(id) : id.startsWith('snack-') || id === 'korochki' || sodaIds.includes(id) ? photoPack(id) : undefined

// Which way things are held: a bottle or cup in the fist, a bar or a packet
// by its edge, and a warm bun between the thumb and the fingers.
const upright = new Set(['onion', 'lasunka', 'lakomka', 'sovcup', 'stakan', 'fruktovoe', 'semerenko', 'aport', 'mandarin', 'tomato', 'lemon', 'petushok', 'ledenets'])
const flat = new Set(['kalitka', 'chernichnik', 'slivochnaya', 'vatrushka', 'bulochka', 'pirozhok', 'sloyka', 'cheburek'])
const holds = { glass: .4, pet: .33, milk: .36, tin: .5, tub: .45, gable: .42, block: .42, pillow: .42, pyramid: .3, soda: .42 }

// What can be seen through its bottle: the glass, the drink, and how much of
// the light it stops.
export const drinks = {
  buratino: [0xd3dfcb, 0xdd9618, .84], kremsoda: [0xd3dfcb, 0xe3bd55, .72], sayany: [0xcfdcc4, 0xb7a92f, .8], pepsi: [0xd6ddd8, 0x2b1008, .97],
  borjomi: [0x2f8a68, 0x1b6b4c, .72], ess4: [0x2f7548, 0x1c5a34, .74], ess17: [0x2f7548, 0x1c5a34, .74], narzan: [0x34794f, 0x1f5f3b, .74],
  polustrovo: [0xc3dbe2, 0xa9cdd8, .5], istochnik: [0xbad9ea, 0x9ccbe4, .5], nikola: [0xcdb79a, 0x4a220d, .95], ochakovo: [0xcdb79a, 0x522710, .95],
  shipovnik: [0x8a4a1c, 0x8c2412, .95, .3],
  steklo: [0xdde7e5, 0xfaf8ee, 1, .9], kefirchik: [0xdde7e5, 0xf6f5e6, 1, 1],
  dushes: [, 0xcc9a50, .96], baikal: [, 0x1c0c07, 1], tarhun: [, 0x1fa414, .96], chernoburatino: [, 0xcd9a52, .96],
  kruzhka: [0xdcebe9, 0x662a09, .96], soktomat: [0xdcebe9, 0xb5331c, 1, .5], sokyabloko: [0xdcebe9, 0xd9a03a, .86], sokbereza: [0xdcebe9, 0xdfe8dc, .5],
  gazirovka: [0xdcebe9, 0xe07f4e, .74], mors: [0xdcebe9, 0xb0182f, .84], travyanoy: [0xdcebe9, 0xb8791c, .8],
  'home-tea': [0xdcebe9, 0x9c3d0a, .9], 'home-coffee': [0xdcebe9, 0x2c140a, .99], 'home-barley': [0xdcebe9, 0xa06b40, 1, .4], 'home-cocoa': [0xdcebe9, 0x7b4a2e, 1, .6], 'home-kisel': [0xdcebe9, 0xa61f3c, .95, .4],
}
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
  // Tea is served in a glass holder, as on the trains.
  if (id === 'home-tea') group.add(new T.Mesh(crumb.holder ??= holder(r), gloss()))
  group.position.y = -h * .45
  const wide = id === 'home-tea' ? 2 * r + .007 : 2 * r
  return { group, show: drink.set, size: [wide, h, wide], grip: h * .45 }
}

function holder(r) {
  const silver = 0xc2c5c8, shade = 0x85898d, band = (low, high, a) => solid([[low, a], [low, a + .0016], [high, a + .0016], [high, a]], silver)
  const at = (a, y, out) => [out * sin(a), y, out * cos(a)], posts = 18, ear = 3.7
  const wire = (radius, ...points) => part(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), 18, radius, 7), silver)
  return merge([
    solid([[-.0008, 0], [-.0008, r * .98], [.002, r + .003], [.006, r + .002]], silver), band(.005, .013, r - .001), band(.052, .06, r + .0004),
    ...Array.from({ length: posts }, (_, i) => wire(.0011, at(i * 2 * PI / posts, .012, r + .0012), at((i + .5) * 2 * PI / posts, .032, r + .0026), at((i + 1) * 2 * PI / posts, .053, r + .0016))),
    ...Array.from({ length: posts }, (_, i) => part(new T.SphereGeometry(.0021, 7, 5).translate(...at((i + .5) * 2 * PI / posts, .032, r + .0034)), shade)),
    wire(.0026, at(ear, .056, r + .001), at(ear, .063, r + .02), at(ear, .045, r + .03), at(ear, .02, r + .021), at(ear, .011, r + .001)),
  ])
}

// `show(left, open)` takes the portions still in this one. `hold` is the way
// that the hand takes it, and for upright things how far they reach towards the
// wrist. The fingers find its outline themselves. `lips` goes to the mouth.
export function foodModel(id) {
  const { way, portions, of, kind } = food(id), group = new T.Group()
  if (of) return emptied(of, kind)
  if (lostModels[id]) return lostModels[id]()
  if (toyModels[id]) return toyModels[id]()
  if (id === popperId) return popperModel()
  if (isRare(id)) return { group: rocketModel(rareNumber(id)), hold: ['skewer'], lips: new T.Vector3(), show() {} }
  if (isMushroom(id)) return mushroomModel(id)
  if (isPart(id)) return partModel(id)
  if (id === deckId) return deckInHand()
  if (id === mapperId) return mapperInHand()
  if (isTape(id)) return tapeInHand(tapeNumber(id))
  if (isFish(id)) return fishModel(id)
  if (id === rodId) {
    const rod = rodModel()
    return { group: rod.group, rod, hold: ['rod'], lips: rod.tip, show() {} }
  }
  if (glasses.has(id)) {
    const { group: glass, show, size: [w, h, d], grip } = glassware(id)
    group.add(glass)
    return { group, hold: ['wrap'], lips: new T.Vector3(0, h - grip, 0), show: left => show(left / portions) }
  }
  if (plated(id)) return dishModel(id, portions)
  if (isSkewer(id)) return { ...onSkewer(id, portions, cut), hold: ['skewer'] }
  const pack = packFor(id), size = pack?.size, content = (way === 'bite' || !pack) && bare[id]?.(size)
  if (way === 'cook' || way === 'play') return takenHome(id, pack, content)
  if (way === 'fold') return exerciseBook(pack)
  if (way === 'bag' && inTins(id)) return tinned(id, pack, portions)
  const [w, h, d] = content?.size ?? size, across = way !== 'drink' && !upright.has(id), plate = flat.has(id), loaf = across && way !== 'bag' && d > .09
  // Bars, packets and loaves hang to the left of the hand, upright things
  // stand in it.
  const right = way === 'bag' ? .03 : .034, offset = across ? [right - w / 2, way === 'bag' ? .015 : plate || loaf ? 0 : -.014, 0] : [0, h * (.5 - (content && !pack ? .12 : holds[pack?.shape] ?? .42)), 0]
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
  const lips = new T.Vector3()
  const hold = ['petushok', 'ledenets'].includes(id) ? ['stem', 'wrap'] : plate ? ['plate'] : loaf ? ['under'] : across ? ['edge'] : ['wrap']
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
    const lid = pack.lid && mesh(packed, pack.lid, plain()), cream = { smetana: 0xfaf6ea, chudo: 0xf2a9b8, rastishka: 0xf3ecc8, yantar: 0xf3dc98, viola: 0xf6e4ac, ikorka: 0xf0b48c }[id]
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
    const made = new T.Group(), share = eaten / portions * (id === 'fruktovoe' ? .8 : id === 'petushok' || id === 'ledenets' ? .42 : .86) + (eaten ? .06 : 0)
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
// What stays in the hand: the same bottle, tin or packet with nothing in it, a
// crumpled wrapper with its print, a core or a strip of peel.
function emptied(id, kind) {
  const show = () => {}, group = new T.Group(), hold = ['cup'], lips = new T.Vector3()
  if (kind === 'tube') {
    const spent = popperModel()
    spent.show(0)
    return { ...spent, show }
  }
  if (kind === 'core') {
    const apple = id === 'aport' ? 0xb3352c : 0x86a83c, flesh = 0xeadfae
    group.add(new T.Mesh(merge([
      solid([[-.03, 0], [-.029, .011], [-.022, .021], [-.018, .019]], apple, 14), solid([[-.018, .019], [-.008, .0105], [.007, .0095], [.016, .018]], flesh, 14),
      solid([[.016, .018], [.022, .021], [.028, .012], [.025, 0]], apple, 14), solid([[.024, .0012], [.043, .0018], [.044, 0]], 0x5a3d26, 6),
      ...[0, 2.2, 4.1].map(a => oval(.0095 * sin(a), -.002, .0095 * cos(a), .0022, .0046, .0014, 0x4a2a17, [0, a, 0], .5)),
    ]).rotateZ(1.2).translate(-.006, -.031, .002), plain()))
    return { group, hold, lips, show }
  }
  if (kind === 'wrapper' || kind === 'peel') {
    const geo = new T.IcosahedronGeometry(kind === 'peel' ? .031 : .028, 3), { position: p } = geo.attributes
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i) * 62, p.getY(i) * 62, p.getZ(i) * 62]
      const fold = .74 + .26 * abs(sin(1.9 * x + 2.3 * z) * cos(2.6 * y - 1.4 * x)) + .1 * sin(4.1 * y + 3.3 * z)
      p.setXYZ(i, p.getX(i) * fold * 1.12, p.getY(i) * fold * (kind === 'peel' ? .45 : .8), p.getZ(i) * fold)
    }
    // It lies in the hollow of the hand.
    geo.translate(0, kind === 'peel' ? -.039 : -.031, 0)
    geo.deleteAttribute('normal')
    geo.computeVertexNormals()
    const paint = packFor(id)?.skin
    group.add(new T.Mesh(paint ? geo : part(geo, (x, y) => id === 'lemon' ? y > 0 ? 0xe9c93a : 0xf4ecc0 : y > 0 ? 0xe8862c : 0xf6dcb0), paint ?? plain()))
    return { group, hold, lips, show }
  }
  const model = foodModel(id)
  model.show(0, true)
  return { ...model, piece: null, show }
}
// A cabbage leaf: a pale rib up the middle, thinner ribs leaving it, and a
// lighter rim.
const tint = new T.Color(), pale = new T.Color(0xe3ebc4)
function leaf(a, y, color) {
  const wide = abs(a), rib = max(0, 1 - wide / (.1 - .5 * y)), side = max(0, 1 - abs(((wide * 1.7 - y * 26 + 20) % 1.15) - .575) / .13) * max(0, 1 - wide * .75)
  return tint.set(color).lerp(pale, min(1, .85 * rib + .5 * side + .3 * max(0, wide - .8))).getHex()
}
// It hangs to the left of the hand, with its cover to the eye.
function exerciseBook({ label, skin, solid: inside, size: [w, h, d] }) {
  const group = new T.Group(), whole = new T.Group(), side = .034 - w / 2
  whole.position.set(side, -.014 - h / 2, 0)
  whole.add(new T.Mesh(label, skin))
  if (inside) whole.add(new T.Mesh(inside, plain()))
  group.add(whole)
  return { group, hold: ['edge'], lips: new T.Vector3(side - w * .2, h / 2 - .03, 0), show() {} }
}
// Something to cook, or a ball. It stays as it was bought.
function takenHome(id, pack, content) {
  const group = new T.Group(), [w, h, d] = content?.size ?? pack.size, whole = new T.Group()
  group.add(whole)
  if (content) {
    whole.add(new T.Mesh(content.skin, id === 'myach' ? gloss() : plain()))
    if (w > .12) return { group, hold: ['ball', min(w, h, d) / 2], lips: new T.Vector3(0, h / 2, 0), show() {} }
    return { group, hold: ['wrap'], lips: new T.Vector3(0, h / 2, 0), show() {} }
  }
  whole.position.y = -h * (holds[pack.shape] ?? .42)
  whole.add(new T.Mesh(pack.label, pack.skin))
  if (pack.solid) whole.add(new T.Mesh(pack.solid, pack.shape === 'tin' ? gloss() : plain()))
  if (pack.lid) whole.add(new T.Mesh(pack.lid, plain()))
  return { group, hold: ['wrap'], lips: new T.Vector3(0, h * .55, 0), show() {} }
}
// A tin or a jar with its lid on, and then open. Flat tins lie on the hand.
function tinned(id, pack, portions) {
  const { shape, size: [w, h, d] } = pack, lying = shape === 'disc', tall = lying ? d : h
  const group = new T.Group(), closed = new T.Group(), inner = new T.Group()
  const { group: open, piece, show } = openTin(id, { r: w * (shape === 'jar' ? .496 : lying ? .492 : .478), h: tall, jar: shape === 'jar', metal: lying ? classics.tins[id]?.[4] ?? 0xc6a14b : 0xc4c7c6 }, portions)
  group.add(inner)
  inner.add(closed, open)
  const label = new T.Mesh(pack.label, pack.skin)
  closed.add(label)
  if (lying) {
    label.rotation.x = -PI / 2
    label.position.set(0, d / 2, h / 2)
    inner.position.set(.034 - w / 2, -d * .6, 0)
  } else {
    // The paper stays on when the lid is off.
    group.add(inner)
    inner.position.y = -h * holds.tin
    inner.add(label)
    if (pack.solid) closed.add(new T.Mesh(pack.solid, gloss()))
    if (pack.lid) closed.add(new T.Mesh(pack.lid, plain()))
  }
  const [x, y] = [inner.position.x, inner.position.y + tall]
  return {
    group, piece, hold: lying ? ['plate'] : ['wrap'], lips: new T.Vector3(x - .008, y + .052, 0),
    show(left, opened) {
      closed.visible = !opened
      open.visible = !!opened
      show(left)
    },
  }
}
// What falls off a bite of something baked, or a glaze.
const crumbly = {
  kalitka: 0x9a6636, chernichnik: 0xd9984a, slivochnaya: 0xd6924a,
  borodinsky: 0x6a4a30, darnitsky: 0xb08e63, kirpich: 0xf0d9a4, nareznoy: 0xf3d79c, bublik: 0xe9bf74, vatrushka: 0xe9b768, bulochka: 0xecc67e, pirozhok: 0xe2ad62,
  sloyka: 0xf1cd84, cheburek: 0xe0a94f, pryanik: 0xb87a45, vafli: 0xe2b673, leningrad: 0x4a2516, lakomka: 0x4a2516, stakan: 0xd39a50, sovcup: 0xd39a50, lasunka: 0xd39a50,
  kozinaki: 0xe9d3a0, shcherbet: 0xe3c08a, tort: 0xe2b673,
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
bare['fire-potato'] = () => ({ skin: oval(0, 0, 0, .037, .029, .031, (x, y, z) => '#' + swatch.set(0x46311f).lerp(spare.set(0x96897b), max(0, sin(x * 118 + 2 * sin(z * 95)) * sin(y * 105 + x * 60 + 1))).multiplyScalar(.72 + .28 * sin(z * 70 + y * 50)).getHexString()), flesh: 0xf2d98a, size: [.074, .058, .062] })
bare.bublik = () => ({ skin: part(new T.TorusGeometry(.05, .0195, 8, 12)), flesh: 0xf8ecd0, size: [.139, .139, .039] })
