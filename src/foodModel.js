import * as T from 'three'
import { noodleTray } from './chilledPack.js'
import { body, labelled, outlines, packForms } from './classicShelves.js'
import { classics, packs } from './classicRange.js'
import { preserveLabel, preserves, preserveSize } from './forestLabels.js'
import { tools } from './sheet.js'
import { face } from './classicPrint.js'
import { bottles, dipFinish, juiceLid, range, sodaIds } from './marketRange.js'
import { sizes } from './marketShelves.js'
import { wrapper } from './marketPrint.js'
import { bottleShape, snackShape, snackSize, sodaOutline } from './marketProducts.js'
import { snackFace } from './snackPrint.js'
import { piece } from './snackPieces.js'
import { sweets } from './sweetModel.js'
import { produce } from './produceModel.js'
import { bakedGood } from './bakeryModel.js'
import { dishModel, inTins, openTin } from './dishModel.js'
import { fizzy, food, glasses, pinchAt, plated, sealBreak, openTime, softPacket } from './foodPlan.js'
import { foil, gloss, merge, milky, oval, paperBack, part, plain, smeared, solid, swatch } from './foodParts.js'
import { cap, seal, spout, spread, tinLining, tinTop, tubPrint } from './packageDetails.js'
import { frontShare, paperGloss, sidePanel, wrapping } from './packPaper.js'
import { arrange, deliRoll, foldedPack, milkCarton, outside, sweetTin, tabletStrip } from './packetModel.js'
import { scraps } from './foodRemains.js'
import { counterDrinks, glassware } from './glassware.js'
import { drinkIn, late } from './liquid.js'
import { isSkewer } from './firePlan.js'
import { onSkewer } from './skewerModel.js'
import { lostModels } from './lostModel.js'
import { toyModels } from './toyModel.js'
import { presents } from './presents.js'
import { presentModel } from './presentModel.js'
import { exerciseBook } from './exerciseBook.js'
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
import { dialInHand } from './dialModel.js'
import { mapperInHand } from './mapperModel.js'
import { dialId } from './dialPlan.js'
import { strandKind } from './strandTools.js'
import { strandInHand } from './strandModel.js'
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
export const foodPhoto = name => photos[name]?.image
function photo(name) {
  if (!photos[name]) return plain()
  return (paper[name] ??= new T.MeshLambertMaterial({ userData: late, map: photos[name], side: T.DoubleSide }))
}

const familyOf = id => Object.keys(classics).find(name => classics[name][id])
function printed(id, tall, draw, width = 420) {
  if (paper[id]) return paper[id]
  const canvas = document.createElement('canvas'), wide = min(width, 640 / tall)
  canvas.width = Math.round(wide)
  canvas.height = Math.round(wide * tall)
  // Small labels enter WebGL in the first frame an item is held. Paint
  // in memory so the upload never needs a readback of the drawing surface.
  draw(canvas.getContext('2d', { willReadFrequently: true }), canvas.width, canvas.height)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return (paper[id] = new T.MeshPhongMaterial({ userData: late, map, side: T.DoubleSide, specular: 0x222323, shininess: 37 }))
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
function cut(geo, { axis, way, share, arcs = 0, smooth = .0008, flesh = 0xffffff, open = false, teeth = 0, phase = 0 }) {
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
      const du = (edge(u + smooth, v) - edge(u - smooth, v)) / (2 * smooth)
      const dv = (edge(u, v + smooth) - edge(u, v - smooth)) / (2 * smooth)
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

// The food itself, by id. `size` is taken from the pack when there is one.
const bare = {
  ...sweets, ...produce,
}
const crumb = {}

// The jars from the woods and gardens have a paper label from somebody's home.
function homeJar(id) {
  const { filling, lid: cover } = preserves[id], [w, h] = preserveSize, form = shapes()
  const skin = printed(id, .32, (c, w, h) => preserveLabel(tools(c), id, w, h))
  const lid = cap('jar', w * .9, h * .13, h * .885, cover)
  return {
    size: preserveSize, skin, shape: 'jar', lid, solid: part(fit(form.jar, preserveSize), filling),
    label: readable(part(fit(form.sleeve, [w * 1.012, .046, w * 1.012], h * .22))),
  }
}
// Reuse the rigid parts across packs with the same shape and colours.
// The print belongs to each product, and the torn pieces to each copy.
const packShapes = new Map()
function classicPack(id) {
  const [, , , name, tint = 0xb9bcba, cover = 0xb9bcba] = classics[familyOf(id)][id]
  const { shape, face: art } = packs[name]
  const skin = printed(id, art[1] / art[0], (c, wide, tall) => face(c, id, familyOf(id), wide, tall))
  if (shape === 'block') {
    const gloss = paperGloss[wrapping(name, id)]
    skin.specular.setScalar(.006 + gloss * .16)
    skin.shininess = 25 + 92 * gloss
  }
  const key = [name, tint, cover].join()
  if (!packShapes.has(key)) packShapes.set(key, packShape(name, tint, cover))
  return { ...packShapes.get(key), skin }
}
function packShape(name, tint, cover) {
  const { shape, size: [w, h, d], face: art, snap } = packs[name], form = shapes()
  const label = [], solidParts = [], lid = [], foot = snap ? 0 : labelled[shape], add = (list, key, scale, y = 0, color) => list.push(part(fit(form[key], scale, y), color))
  if (shape === 'pillow' || shape === 'block') label.push(foldedPack(shape, [w, h, d]))
  else if (shape === 'gable') label.push(milkCarton([w, h, d], false))
  else if (shape === 'chub') label.push(deliRoll([w, h, d]))
  else if (foot === undefined) add(label, shape, [w, h, d])
  else {
    const wide = shape === 'tin' ? .985 : 1.012, tall = art[1]
    add(label, 'sleeve', [w * wide, tall, d * wide], foot * h)
    if (snap) solidParts.push(solid([[0, 0], [0, w * .48], [.001, w * .501], [.003, w * .501], [.004, w * .49]], tint))
    else add(solidParts, body[shape], [w, h, d], 0, shape === 'tin' ? 0xc9cbc8 : tint)
  }
  if (snap) lid.push(cap('snap', snap.width, snap.height, h - snap.height, cover))
  else if (shape === 'tin') lid.push(tinTop(w, h))
  else if (shape === 'tub') lid.push(seal(w, h))
  else if (shape === 'milk') lid.push(cap(shape, w * .6, h * .045, h * .963, cover))
  else if (shape === 'pet') lid.push(cap(shape, w * .36, h * .055, h * .941, cover))
  else if (shape === 'jar') lid.push(cap(shape, w * .9, h * .1, h * .905, cover))
  else if (shape === 'glass') lid.push(cap(shape, w * .43, .01, h - .009, cover))
  return { size: [w, h, d], label: readable(merge(label)), solid: solidParts.length && merge(solidParts), lid: lid.length && merge(lid), shape }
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
    size, skin, shape: 'jar', label: readable(part(fit(form.sleeve, [w * 1.012, h * .62, d * 1.012], h * .13))), solid: part(fit(form.jar, size), dipFinish[key].filling),
    lid: cap('jar', w * .9, h * .13, h * .885, dipFinish[key].lid),
  }
}
function marketPack(id) {
  if (id.startsWith('dip-')) return dipJar(id)
  const [family, key] = id.split('-'), product = range[family][key], shape = { juice: 'carton', chips: 'bag', sweets: 'box', hanging: 'hook' }[family], size = sizes[shape], [w, h, d] = size
  const boxed = shape === 'carton' || shape === 'box', share = boxed ? frontShare : 1
  const skin = printed(id, (shape === 'box' ? h / w : 1.3) * share, (c, wide, tall) => {
    c.save()
    c.scale(wide * share / 200, tall / 260)
    wrapper(c, family, key, product[0], product[1], product[2], product[4])
    c.restore()
    if (boxed) {
      c.translate(wide * share, 0)
      c.scale(wide * (1 - share) / 200, tall / 260)
      sidePanel(c)
    }
  }, boxed ? 512 : 420)
  return {
    size, skin, shape: boxed ? 'block' : 'pillow',
    label: boxed ? foldedPack('carton', size) : readable(foldedPack('pillow', size)),
    solid: shape === 'carton' && spout(h),
    lid: shape === 'carton' && cap('juice', .0288, .014, h + .0035, juiceLid(key)).clone().translate(0, 0, .008),
  }
}
// All copies of a lemonade have the same ridges, UVs and cut at the cap.
// The level, bubbles and tilt of the liquid still belong to each drink.
const sodaLabels = []
function photoPack(id) {
  const soda = sodaIds.indexOf(id)
  if (soda >= 0) {
    const printed = !!photos.lemonade
    if (sodaLabels[soda]?.printed !== printed) {
      const label = readable(part(bottleShape(bottles[soda], true), printed ? undefined : 0x9dbb6a))
      const opened = cut(label, { axis: 'y', way: 1, share: .045, teeth: 0, open: true }).skin
      sodaLabels[soda] = { label, opened, printed }
    }
    const { label, opened } = sodaLabels[soda]
    return { size: [.1, .326, .1], skin: photo('lemonade'), label, opened, shape: 'soda' }
  }
  if (id === 'korochki') return { size: snackSize, skin: photo('korochki'), label: readable(part(snackShape(null), photos.korochki ? undefined : 0xe0a030)), shape: 'pillow' }
  const v = Number(id.at(-1))
  return {
    size: snackSize, shape: 'pillow', label: readable(foldedPack('pillow', snackSize)),
    skin: printed(id, 1.08, (c, w, h) => snackFace(c, v, w, h)),
  }
}
const packFor = id => preserves[id] ? homeJar(id) : familyOf(id) ? classicPack(id) : id.includes('-') && range[id.split('-')[0]] ? marketPack(id) : id.startsWith('snack-') || id === 'korochki' || sodaIds.includes(id) ? photoPack(id) : undefined

// Which way things are held: a bottle or cup in the fist, a bar or a packet
// by its edge, and a warm bun between the thumb and the fingers.
const upright = new Set(['onion', 'lasunka', 'lakomka', 'sovcup', 'stakan', 'fruktovoe', 'semerenko', 'aport', 'mandarin', 'tomato', 'lemon', 'petushok', 'ledenets'])
const flat = new Set(['kalitka', 'chernichnik', 'home-pie', 'slivochnaya', 'vatrushka', 'bulochka', 'pirozhok', 'sloyka', 'cheburek'])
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
  ...counterDrinks,
  'home-tea': [0xdcebe9, 0x9c3d0a, .9], 'home-coffee': [0xdcebe9, 0x2c140a, .99], 'home-barley': [0xdcebe9, 0xa06b40, 1, .4], 'home-cocoa': [0xdcebe9, 0x7b4a2e, 1, .6], 'home-kisel': [0xdcebe9, 0xa61f3c, .95, .4],
}
const fullTo = { glass: .865, pet: .9, milk: .9, soda: .774 }
function drinkFor(id, shape, [w, h]) {
  const [, color, opacity, film] = drinks[id], outline = shape === 'soda' ? sodaOutline.map(([y, r]) => [y * h, r]) : outlines[shape].map(([y, r]) => [y * h, r * w])
  return drinkIn(shape, { outline, brim: shape === 'soda' ? h * .95 : h, full: h * fullTo[shape], color, opacity, film, fizzy: fizzy.has(id) })
}
// A paper label is as wide as its print, so it leaves the back of the bottle
// to be seen through. It is turned a little to show the drink beside it.
const bottleLabels = {}
function paperLabel(name) {
  if (bottleLabels[name]) return bottleLabels[name]
  const { shape, size: [w, h], face: [wide, tall] } = packs[name], r = w * .506
  return (bottleLabels[name] = part(new T.CylinderGeometry(r, r, tall, 20, 1, true, -wide / w, 2 * wide / w).translate(0, labelled[shape] * h + tall / 2, 0).rotateY(.36)))
}

// Keep the cap geometry in the pack's coordinates. Its centre is both the
// pivot while the fingers turn it and the point they take away with them.
function bottleCap(shape, lid, base, height) {
  // On the tall lemonade bottles the red cap is part of the photograph.
  const geometry = shape === 'soda' ? cap('pet', .0296, .045 * height, .955 * height, 0xc0291f)
    : ['pet', 'milk', 'glass', 'block'].includes(shape) && lid?.geometry
  if (!geometry) return
  if (!geometry.boundingBox) geometry.computeBoundingBox()
  const centre = geometry.boundingBox.getCenter(new T.Vector3())
  const at = centre.clone()
  at.y += base
  return { geometry, centre, at, lid, foil: shape === 'milk', round: shape !== 'block' }
}

// `show(left, open)` takes the portions still in this one. `hold` is the way
// that the hand takes it, and for upright things how far they reach towards the
// wrist. The fingers find its outline themselves. `lips` goes to the mouth.
export function foodModel(id) {
  const { way, portions, of, kind } = food(id), group = new T.Group()
  if (of) return emptied(of, kind)
  if (lostModels[id]) return lostModels[id]()
  if (toyModels[id]) return toyModels[id]()
  if (presents[id]) return presentModel(id)
  if (id === popperId) return popperModel()
  if (isRare(id)) return { group: rocketModel(rareNumber(id)), hold: ['skewer'], lips: new T.Vector3(), show() {} }
  if (isMushroom(id)) return mushroomModel(id)
  if (isPart(id)) return partModel(id)
  if (id === deckId) return deckInHand()
  if (id === mapperId) return mapperInHand()
  if (id === dialId) return dialInHand()
  if (strandKind(id)) return strandInHand(strandKind(id))
  if (isTape(id)) return tapeInHand(tapeNumber(id))
  if (isFish(id)) return fishModel(id)
  if (id === rodId) {
    const rod = rodModel()
    return { group: rod.group, rod, hold: ['rod'], lips: rod.tip, show() {} }
  }
  if (glasses.has(id)) {
    const { group: glass, show, h, grip } = glassware(id, drinks[id])
    group.add(glass)
    return { group, hold: ['wrap'], lips: new T.Vector3(0, h - grip, 0), show: left => show(left / portions) }
  }
  if (way === 'fold') return exerciseBook()
  if (plated(id)) return dishModel(id, portions)
  if (isSkewer(id)) return { ...onSkewer(id, portions, cut), hold: ['skewer'] }
  const pack = packFor(id), size = pack?.size, content = (way === 'bite' || !pack) && (bakedGood(id) ?? bare[id]?.(size))
  if (way === 'cook' || way === 'play') return takenHome(id, pack, content)
  if (way === 'bag' && inTins(id)) return tinned(id, pack, portions)
  const [w, h, d] = content?.size ?? size, across = way !== 'drink' && !upright.has(id), plate = flat.has(id), loaf = across && way !== 'bag' && d > .09
  // Bars, packets and loaves hang to the left of the hand, upright things
  // stand in it.
  const right = way === 'bag' ? .03 : .034, offset = across ? [right - w / 2, way === 'bag' ? .015 : plate || loaf ? 0 : -.014, 0] : [0, h * (.5 - (content && !pack ? .12 : holds[pack?.shape] ?? .42)), 0]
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
    const lid = pack.lid && mesh(packed, pack.lid, gloss()), cream = { sgush: 0xf9e2ac, varenka: 0xbd6627, kakao: 0x763718, smetana: 0xfaf6ea, chudo: 0xf2a9b8, rastishka: 0xf3ecc8, yantar: 0xf3dc98, viola: 0xf6e4ac, ikorka: 0xf0b48c }[id]
    if (shape === 'tub') mesh(lid, tubPrint(w, h), pack.skin)
    let opened, inside
    if (cream) {
      // A spoonful lower each time, with some of it left on the wall.
      inside = new T.Group()
      inside.add(new T.Mesh(spread(cream), milky()))
      if (shape === 'tin') mesh(inside, tinLining(w, h), gloss())
      else mesh(inside, part(pack.label.clone(), cream), smeared()).scale.set(.985, 1, .985)
      packed.add(inside)
    }
    if (shape === 'gable') opened = mesh(packed, readable(milkCarton(size, true)), skin)
    if (shape === 'soda' || shape === 'pillow' || shape === 'pyramid') {
      // The red cap is part of the photograph, and a soft pack has a corner to tear.
      opened = mesh(packed, pack.opened ?? cut(pack.label, { axis: 'y', way: 1, share: .05, teeth: .003, open: true }).skin, skin)
    }
    if (shape === 'soda') whole.renderOrder = opened.renderOrder = 3
    const closure = bottleCap(shape, lid, offset[1] - h / 2, h)
    const rim = new T.Vector3(shape === 'gable' ? -.41 * w : 0, h / 2 + offset[1], shape === 'block' ? .008 : 0)
    if (shape === 'block') rim.y += .013
    if (shape === 'soda') rim.y -= .045 * h
    lips.copy(closure?.at ?? rim)
    return {
      group, hold, lips, closure, show(left, open, froth) {
        lips.copy(!open && closure ? closure.at : rim)
        seen?.set(left / portions, froth)
        if (lid) lid.visible = !open
        if (inside) {
          const [layer] = inside.children, up = .08 + .84 * left / portions
          inside.visible = open
          layer.position.y = h * up
          layer.scale.x = layer.scale.z = w * (shape === 'tin' ? .92 : (.82 + .13 * up) * .985)
          layer.visible = left > 0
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
    const skinOnly = new T.Group()
    torn.add(skinOnly)
    if (id === 'askorbinka') {
      const back = mesh(skinOnly, pack.label, pack.skin)
      back.scale.z = .5
      back.position.z = -d / 4
      mesh(skinOnly, tabletStrip(size, portions), gloss())
    } else if (pack.shape === 'disc') mesh(skinOnly, sweetTin(), gloss())
    else {
      const skin = pack.shape === 'tray' ? fit(noodleTray(4, true), size)
        : cut(pack.label, { axis: 'y', way: 1, share: boxed ? .02 : .1, teeth: boxed ? 0 : .004, open: true }).skin
      mesh(skinOnly, skin, outside(pack.skin))
      mesh(skinOnly, skin, foil())
    }
    packed.add(torn)
    const snack = piece(id)
    if (!snack.boundingBox) snack.computeBoundingBox()
    const edge = (snack.boundingBox.max.x - snack.boundingBox.min.x) * .31
    const bits = Array.from({ length: portions }, (_, i) => {
      const m = mesh(torn, snack, plain())
      arrange(m, i, portions, size, pack.shape, id)
      return m
    })
    lips.set(offset[0], offset[1] + h * .45, 0)
    // A foil packet gives under the hand. Keep the grip still as the free
    // end draws in, leaving the sweets inside undisturbed.
    let previous = 0
    function squeeze(age) {
      const t = age < 0 ? age + openTime - sealBreak : age - pinchAt
      const pressure = T.MathUtils.smoothstep(t, -.12, 0) * (1 - T.MathUtils.smoothstep(t, 0, .17))
      if (pressure === previous) return
      previous = pressure
      whole.scale.set(1 - .052 * pressure, 1 - .035 * pressure, 1 + .16 * pressure)
      whole.position.set(-offset[0] * (1 - whole.scale.x), (h / 2 - offset[1]) * (1 - whole.scale.y), 0)
      skinOnly.scale.copy(whole.scale)
      skinOnly.position.copy(whole.position)
    }
    return {
      group, hold, lips, animate: softPacket(id) ? squeeze : undefined, piece: () => new T.Mesh(snack, plain()),
      // Sample the actual sweet, right down to the last one. Long pieces
      // are pinched near the end sticking out of the pack.
      pick(index, at, offset) {
        const bit = bits[index]
        if (!bit) return
        const deep = pack.shape !== 'disc' && bit.position.y < h * .82
        if (id === 'askorbinka') offset.set(0, 0, 0)
        else if (deep) offset.set(0, bit.position.y - h * .82, 0)
        else offset.set(edge, 0, 0).applyQuaternion(bit.quaternion)
        at.copy(bit.position).add(packed.position).add(inner.position).sub(offset)
        return bit
      },
      show(left, open) {
        whole.visible = !open
        torn.visible = open
        bits.forEach((bit, i) => { bit.visible = i < left })
      },
    }
  }

  // Something to bite: a printed pack first, then the food coming out of it.
  const paperCup = id === 'fruktovoe'
  const sleeve = pack && !paperCup && !['lakomka', 'lasunka', 'sovcup', 'stakan', 'pryanik', 'rossiysky', 'gollandsky'].includes(id) && !familyMeat.has(id)
  const { skin: core, flesh, material } = content ?? { skin: part(pack.label.clone().translate(0, -h / 2, 0)), flesh: speckle2(id) }
  const axis = across ? 'x' : 'y', direction = across ? -1 : 1, stages = new Map(), length = across ? w : h
  const whole = pack && mesh(packed, pack.label, pack.skin), lid = pack?.lid && mesh(packed, pack.lid, gloss()), bites = new T.Group()
  if (paperCup) {
    mesh(lid, tubPrint(w, h), pack.skin)
    mesh(packed, content.lining, plain())
  }
  inner.add(bites)
  function stage(eaten) {
    if (stages.has(eaten)) return stages.get(eaten)
    const made = new T.Group(), share = eaten / portions * (paperCup ? .8 : id === 'petushok' || id === 'ledenets' ? .42 : .86) + (eaten ? .06 : 0)
    const slice = () => cut(core, { axis, way: direction, share: max(share, content?.firstBite ?? 0), arcs: min(.012, length * .1), phase: eaten * .37, smooth: familyMeat.has(id) ? .004 : content?.smooth, flesh })
    const { skin, face } = content?.stage ? content.stage(eaten, share, slice) : eaten ? slice() : { skin: core }
    if (skin) mesh(made, skin, content ? material ?? plain() : pack.skin)
    if (face) mesh(made, face, content?.faceMaterial ?? plain())
    if (sleeve) {
      const torn = cut(pack.label, { axis, way: direction, share: min(.8, share + .32), teeth: .005, phase: eaten * .3, open: true }).skin
      for (const material of [outside(pack.skin), foil()]) mesh(made, torn, material).position.y = -h / 2
    }
    bites.add(made)
    stages.set(eaten, made)
    made.userData.end = length * (.5 - share)
    return made
  }
  const crossed = across ? 0 : offset[0]
  return {
    group, hold, lips, crumb: crumbly[id], show(left, open) {
      const eaten = max(0, portions - left), out = open || !pack, now = out && (!paperCup || left > 0) && stage(eaten)
      for (const made of stages.values()) made.visible = made === now
      if (whole) whole.visible = !out || paperCup
      if (lid) lid.visible = !out
      const end = now ? now.userData.end : length / 2
      // When only the paper rim is left above the ice, tip the near edge to
      // the mouth instead of pushing the cup through the cheek.
      if (paperCup) lips.set(0, offset[1] + h * (eaten ? .5 : .56), eaten ? .4 * w : 0)
      else if (across) lips.set(offset[0] - end, offset[1], 0)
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
  if (kind === 'core' || kind === 'wrapper' || kind === 'peel') {
    group.add(scraps(id, kind, kind === 'wrapper' ? packFor(id).skin : null))
    return { group, hold, lips, show }
  }
  const model = foodModel(id)
  model.show(0, true)
  return { ...model, piece: null, show }
}
// Something to cook, or a ball. It stays as it was bought.
function takenHome(id, pack, content) {
  const group = new T.Group(), [w, h, d] = content?.size ?? pack.size, whole = new T.Group()
  group.add(whole)
  if (content) {
    whole.add(new T.Mesh(content.skin, content.material ?? plain()))
    if (w > .12) return { group, hold: ['ball', min(w, h, d) / 2], lips: new T.Vector3(0, h / 2, 0), show() {} }
    return { group, hold: ['wrap'], lips: new T.Vector3(0, h / 2, 0), show() {} }
  }
  whole.position.y = -h * (holds[pack.shape] ?? .42)
  whole.add(new T.Mesh(pack.label, pack.skin))
  if (pack.solid) whole.add(new T.Mesh(pack.solid, pack.shape === 'tin' ? gloss() : plain()))
  if (pack.lid) whole.add(new T.Mesh(pack.lid, gloss()))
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
    if (pack.lid) closed.add(new T.Mesh(pack.lid, gloss()))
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
