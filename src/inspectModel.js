import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { bodyShape, boneNames, hatModel, loft } from './bodyShape.js'
import { torchHand } from './busyModel.js'
import { findsHand } from './carryHand.js'
import { marks } from './claimPlan.js'
import { isCracker } from './crackerPlan.js'
import { fluffLeft, puffs } from './dandelion.js'
import { dialId, seasonContacts } from './dialPlan.js'
import { rodId } from './fishPlan.js'
import { foodModel, foodPhoto, foodPhotos } from './foodModel.js'
import { merge, part, plain } from './foodParts.js'
import { food, fromFire, isFood, left } from './foodPlan.js'
import { isFind } from './foragePlan.js'
import { allGarments, originals, summerTee, trainers } from './garments.js'
import { gestureGlove } from './handModel.js'
import { addCuff, trimColor, woolColor } from './handWool.js'
import { isHat } from './hats.js'
import { helmetGeometry } from './helmet.js'
import { packTag } from './luggageCheck.js'
import { mapperModel, mapperPicture, syncMappers } from './mapperModel.js'
import { mapperId } from './mapperPlan.js'
import { sodaIds } from './marketProducts.js'
import { deckCopy, packModel, receiverSnapshot, strappedReceiver } from './packModel.js'
import { partShape } from './partModel.js'
import { canvasColor } from './partyPlayers.js'
import { heldItem } from './pocket.js'
import { helmets, heldHelmet } from './powerHousePlan.js'
import { liningWire } from './shoes.js'
import { isCan } from './sprayPlan.js'
import { strandKind } from './strandTools.js'
import { deckId } from './tapeList.js'
import { innards } from './tapeModel.js'
import { model } from './thingView.js'
import { watchLights, watchParts } from './watchPlan.js'
import { watchCase } from './wristView.js'
import { story } from './gameMode.js'
import { attachInspectionMark } from './inspectionMarks.js'

// The slot can be a whole family (mushrooms, cassettes, spare parts).
// Keep the exact object in the right hand. The torch is in the other one.
export const inspectedId = s => s.inspectId ?? (s.food || heldItem(s) || (s.flashlight ? 'light' : null))

// Only data the artist needs crosses to the worker. Choosing a packed item
// leaves the actual hands and their active poses untouched.
export function inspectSnapshot(s, bag, id = inspectedId(s)) {
  const snap = { inspectId: id }
  if (id === originals.top.id) snap.jacketSlot = bag?.jacketSlot ?? 0
  if (isFood(id)) {
    snap.food = id
    const portions = bag?.portions?.(id)
    snap.foodLeft = (s.food === id ? s.foodLeft : null) ?? (portions ? left(id, portions) : food(id).portions)
    if (id === rodId) snap.line = { ice: s.line?.ice ?? s.season === 3 }
    if (id === dialId) snap.dial = s.dial ?? bag?.dial ?? 0
    if (id === deckId) snap.player = innards({ tape: 0, on: false, ...s.deck })
    if (fromFire(id)) snap.toasts = { [id]: s.toasts?.[id] ?? bag?.toast?.(id) ?? 0 }
    if (strandKind(id) && s.food === id) {
      if (s.cast) snap.cast = { 4: s.cast[4] }
      if (s.quarryPulse) snap.quarryPulse = true
    }
  } else if (isFind(id)) {
    snap[id] = s[id] ?? 1
    if (id === 'clocks') snap.fluff = s.fluff ?? puffs
    if (id === 'burs') snap.burDry = !!s.burDry
  } else if (id === 'backpack') {
    snap.receiver = receiverSnapshot(s, bag)
    if (story() && bag?.bay) {
      const mark = bag.claim?.mark ?? s.claimMark
      snap.luggageTag = true
      snap.claimMark = marks.includes(mark) ? mark : null
    }
  } else if (id === 'light') {
    snap.lightGrade = s.lightGrade ?? bag?.craftGrade?.(id) ?? 0
    snap.flashCell = story() && bag?.flashCell === true
  } else if (id === 'helmet') snap.helmet = heldHelmet(s) ?? 1
  else if (id === 'lens' && (s.sighted || bag?.fitted?.('lens'))) snap.sighted = true
  else if (id === 'felt') snap.padded = !!(s.padded || bag?.fitted?.('felt'))
  else if (id === 'coat') {
    snap.lined = !!(s.lined || bag?.fitted?.('coat'))
    if (snap.lined) snap.hatchMask = s.hatchMask ?? bag?.hatchMask ?? 0
  } else if (id === 'watch') {
    snap.watch = { time: s.watch?.time ?? new Date().toTimeString().slice(0, 5), day: s.watch?.day ?? 0 }
    if (story() && bag?.linked) snap.watch.imprint = true
    if (story() && bag?.noticedRepeat && bag.watchGrade) {
      snap.watch.grade = bag.watchGrade
      Object.assign(snap.watch, watchLights(s.watch, bag.watchGrade, bag.wornTools?.().watch === 'watch'))
    }
    if (story() && (bag?.threadMask & 3)) snap.watch.thread = bag.threadMask & 3
  }
  return snap
}

// Almost all labels are painted from code. These two photographs and
// the map display live on the page, so send a copy on opening only.
function photoName(id) {
  const label = food(id)?.of ?? id
  if (sodaIds.includes(label)) return 'lemonade'
  if (label === 'korochki') return label
}
export async function inspectionBitmap(s, map) {
  const id = inspectedId(s), photo = photoName(id)
  const image = id === mapperId ? map || mapperPicture() : photo && foodPhoto(photo)
  if (!image?.width || !image.height || !globalThis.createImageBitmap) return null
  try {
    return await createImageBitmap(image)
  } catch { return null }
}

const goods = {}
export function applyInspectionBitmap(s, bitmap) {
  if (!bitmap) return
  try {
    const id = inspectedId(s), photo = photoName(id)
    if (id !== mapperId && !photo) return
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    canvas.getContext('2d').drawImage(bitmap, 0, 0)
    if (id === mapperId) {
      mapperModel()
      syncMappers({ canvas, fresh: true }, 0)
    } else {
      const texture = goods[photo] ??= new T.CanvasTexture(canvas)
      texture.image = canvas
      texture.colorSpace = T.SRGBColorSpace
      texture.anisotropy = 8
      texture.needsUpdate = true
      foodPhotos(goods)
    }
  } finally {
    bitmap.close()
  }
}

// Cut each garment from the very same rest pose as the player.
// Keep only those triangles, so there is no invisible head above a shoe.
function garment(id, playerSlot = 0) {
  const slot = allGarments[id]?.slot, top = slot === 'top' || id === 'coat'
  const outfit = id === trainers.id ? { shoes: id } : !slot ? { coat: canvasColor } : id === originals[slot].id ? {} : { [slot]: id }
  const { geometry, tone } = bodyShape(playerSlot, { own: true, hatless: true, ...outfit })
  const { index, attributes: { skinIndex, color } } = geometry
  const cloth = new T.BufferGeometry(), vertices = [], swatch = new T.Color()
  function keep(at, materialIndex) {
    // The jacket hem follows the hips and thighs but belongs to the coat group.
    if (materialIndex === 1) return top
    const bone = boneNames[skinIndex.getX(at)]
    if (top) {
      if (id === summerTee.id) return bone === 'chest' ||
        bone.startsWith('arm') && swatch.fromBufferAttribute(color, at).getHex() !== tone
      if (bone.startsWith('fore')) {
        const dye = swatch.fromBufferAttribute(color, at).getHex()
        return dye !== woolColor && dye !== trimColor
      }
      return bone === 'chest' || bone.startsWith('arm')
    }
    const boot = bone.startsWith('shin') && swatch.fromBufferAttribute(color, at).getHex() === 0x6a4a35
    if (slot === 'bottom') return !boot && /^(hips|leg|shin)/.test(bone)
    return boot || /^(toe|foot)/.test(bone)
  }
  for (const { start, count, materialIndex } of geometry.groups) {
    for (let i = start; i < start + count; i += 3) {
      const at = index.getX(i)
      if (keep(at, materialIndex)) vertices.push(at, index.getX(i + 1), index.getX(i + 2))
    }
  }
  for (const name of ['position', 'normal', 'color']) {
    const a = new T.BufferAttribute(new Float32Array(3 * vertices.length), 3)
    vertices.forEach((v, i) => a.copyAt(i, geometry.attributes[name], v))
    cloth.setAttribute(name, a)
  }
  const shoe = { rubber: 0x51654d, felt: 0xc7a078 }[id]
  if (shoe) {
    const paint = new T.Color(shoe), dye = cloth.attributes.color
    for (let i = 0; i < dye.count; i++) {
      if (swatch.fromBufferAttribute(dye, i).getHex() === 0x6a4a35) dye.setXYZ(i, paint.r, paint.g, paint.b)
    }
  }
  return new T.Mesh(cloth, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
}

// A frayed copper thread at either end of a curved wear mark in the canvas.
// The new winding sits between them, under the same two retaining stitches.
function liningPatch({ lined, hatchMask, seasonStitches }) {
  const copper = 0xc06a35, stitch = 0xf2d096
  const pieces = [
    part(new RoundedBoxGeometry(146, 122, 13, 1, 6), 0x665637),
    part(new T.RingGeometry(33, 44, 32).translate(0, 0, 7), 0x423620),
  ]
  for (const sign of [-1, 1]) {
    const x = sign * 57, y = sign * 18
    pieces.push(part(new T.TorusGeometry(6, 2, 6, 12).translate(x, y, 7), 0xc59f54))
    const end = [[57, 18, 6], [54, 16, 14], [46, 16, 13], [37, 12, 11]]
      .map(([a, b, z]) => new T.Vector3(sign * a, sign * b, z))
    pieces.push(part(new T.TubeGeometry(new T.CatmullRomCurve3(end), 10, 2.8, 6), copper))
    for (let i = -4; i <= 4; i++) {
      if (sign > 0 && Math.abs(i) <= 2) continue
      pieces.push(part(new T.BoxGeometry(9, 2, 2).translate(i * 14, sign * 54, 7), stitch))
    }
    const pin = sign < 0 ? (hatchMask & 1) && 0x8ccbdd : (hatchMask & 2) && 0xe8652d
    pieces.push(part(new T.BoxGeometry(7, 21, 4).translate(0, sign * 38, lined ? 15 : 9), pin || stitch))
  }
  // A leaf sewn next to four buttonholes. The active season circuit
  // colours their threads in the same order as the transformer leads.
  const leaf = new T.Shape()
  leaf.moveTo(0, -11).quadraticCurveTo(-13, 0, 0, 11).quadraticCurveTo(13, 0, 0, -11)
  pieces.push(part(new T.ShapeGeometry(leaf).rotateZ(-.7).translate(-53, 34, 7), stitch),
    part(new T.BoxGeometry(1.9, 14, 1.5).rotateZ(-.7).translate(-55, 32, 8), 0x594625))
  for (const [i, dye] of seasonContacts.entries()) {
    const x = (i - 1.5) * 16
    pieces.push(part(new T.BoxGeometry(12, 8, 2).translate(x, 54, 7), lined || seasonStitches ? dye : stitch),
      part(new T.BoxGeometry(5, 2, 2).translate(x, 54, 8), 0x3b301e))
  }
  if (lined) {
    for (const r of [33, 39, 45]) pieces.push(part(new T.TorusGeometry(r, 3, 7, 32).translate(0, 0, 10),
      (x, y) => Math.sin(5 * Math.atan2(y, x)) > .67 ? 0xf5b16b : copper))
  }
  const patch = new T.Mesh(merge(pieces).scale(.001, .001, .001), plain())
  patch.name = lined ? liningWire : 'stitches'
  if (!lined) patch.userData.stitches = { width: .146, height: .122 }
  patch.position.set(0, 1.09, .1435)
  patch.rotation.x = -.03
  return patch
}

// The same two dies as on the machine panels. Only the inspection
// instance gets the marks. The ordinary binoculars share their geometry.
function etchedGlass() {
  const parts = [], frost = 0xffefca
  for (const x of [-33, 33]) {
    const line = (dx, w, h) => parts.push(
      part(new T.PlaneGeometry(w, h).translate(x + dx, 0, 62.19), frost))
    line(0, 18, .7)
    for (const i of [-1, 0, 1]) line(6 * i, .7, i ? 5 : 11)
  }
  const glass = new T.Mesh(merge(parts).scale(.001, .001, .001), plain())
  glass.name = 'etched-glass'
  return glass
}

function paddedSole(x) {
  // Trace the same rounded profile as the walking boot. Put each
  // stitch around the edge instead of piercing the underside.
  const n = 32, shape = loft([[-10, 70, 140], [-6, 76, 148], [7, 76, 148], [11, 72, 144]], n)
  const stitches = [part(shape, 0xa4e9de)]
  for (let i = 0; i < n; i++) {
    const edge = new T.Vector3().fromBufferAttribute(shape.attributes.position, n + i)
    const tip = edge.clone().setY(0).normalize()
    const thread = new T.QuadraticBezierCurve3(
      edge.clone().setY(-9).addScaledVector(tip, -6),
      edge.clone().setY(1).addScaledVector(tip, 11),
      edge.setY(11).addScaledVector(tip, -6))
    stitches.push(part(new T.TubeGeometry(thread, 5, 2.6, 5), 0xfff7da))
  }
  for (let i = 0; i < 3; i++) stitches.push(part(
    new T.BoxGeometry(69, 2, 9).rotateY(i * Math.PI / 3).translate(0, -10, 68), 0x347779))
  const sole = new T.Mesh(merge(stitches).scale(.001, .001, .001), plain())
  sole.name = 'stitched-sole'
  sole.position.set(x, -.006, -.05)
  return sole
}

function clothes(id, s) {
  const group = new T.Group()
  function piece(geometry, x, y, z, color) {
    const part = new T.Mesh(geometry, new T.MeshLambertMaterial({ color, side: T.DoubleSide }))
    part.position.set(x, y, z)
    group.add(part)
    return part
  }
  const block = (x, y, z, w, h, d, color) => piece(new RoundedBoxGeometry(w, h, d, 2, .006), x, y, z, color)
  const band = (x, y, r, h, color) => piece(new T.CylinderGeometry(r, r, h, 24, 1, true), x, y, 0, color)
  if (id === 'hands' || id === 'starterGloves') {
    const dye = id === 'hands' ? 0xdb8840 : woolColor
    const glove = gestureGlove({
      fingers: [[.12, .18, .07, -.06], [.17, .19, .08, .01], [.20, .21, .07, .02], [.23, .24, .10, .06]],
      thumb: [.15, .15, .3, .16, .14],
    })
    for (const side of [-1, 1]) {
      const hand = piece(glove, .09 * side, 0, 0, dye)
      hand.scale.x = side
      addCuff(hand)
    }
    return group
  }
  if (id === 'legs') {
    for (const x of [-.1, .1]) {
      band(x, 0, .089, .215, 0x738665)
      block(x, 0, .089, .016, .21, .006, 0x3b5147)
      for (const y of [-.086, .086]) {
        band(x, y, .092, .021, 0xe3b269)
        block(x, y, .093, .043, .03, .01, 0xb9cccd)
        block(x, y, .099, .028, .017, .004, 0x624731)
      }
    }
    return group.rotateX(.3)
  }
  group.add(garment(id))
  if (id === 'coat') {
    if (story()) group.add(liningPatch(s))
    for (const side of [-1, 1]) {
      block(.09 * side, 1.225, -.128, .104, .095, .022, 0xa98649).rotation.y = -.35 * side
      block(.09 * side, 1.265, -.136, .112, .035, .02, 0xc5a971).rotation.y = -.35 * side
    }
    return group.rotateY(Math.PI)
  }
  for (const x of [-.1, .1]) {
    if (id === 'rubber') {
      band(x, .2, .087, .191, 0x51654d)
      band(x, .286, .091, .025, 0xffca64)
    } else if (id === 'felt') {
      band(x, .202, .085, .054, 0xffedcd)
      if (s.padded) group.add(paddedSole(x))
    } else if (id === 'studs') {
      for (const z of [-.12, .02]) {
        block(x, .012, z, .15, .025, .046, 0xde7339)
        for (const dx of [-.043, .043]) piece(new T.ConeGeometry(.016, .026, 6), x + dx, -.006, z, 0xb9cccd).rotation.z = Math.PI
      }
    }
  }
  return group.rotateX(.28).rotateY(Math.PI - .64)
}

// Fine copper tracks on the bezel run from the solder pads to the date.
function watchContacts(group, { thread, grade = 0 }) {
  const ink = 0xd6a150, pieces = []
  const line = (x, y, w, h) => pieces.push(part(new T.PlaneGeometry(w, h).translate(x, y, 77.05), ink))
  const pad = (x, y) => pieces.push(part(new T.RingGeometry(.65, 1.4, 14).translate(x, y, 77.12), ink))
  if (thread & 1 && grade === 0) {
    for (const x of [-15, 15]) {
      for (const side of [-1, 1]) {
        pad(x + side * 13, -25)
        line(x + side * 10, -25, 4, .65)
        line(x + side * 8, -25, .65, 4)
        line(x, -25 + side * 2, 16.6, .65)
      }
    }
    line(32.8, -25, 6.8, .65)
    line(36.2, -5.25, .65, 40)
    line(35.6, 14.5, 1.6, .65)
  }
  if (thread & 2 && grade < 2) {
    for (const x of [-4, 0, 4]) pad(x, 25)
    line(18, 25, 25, .65)
    line(30.5, 23, .65, 4.6)
  }
  if (!pieces.length) return
  const contacts = new T.Mesh(merge(pieces).scale(.001, .001, .001), plain())
  contacts.name = 'watchContacts'
  contacts.position.copy(group.children[0].position)
  group.add(contacts)
}

// Two resistors cut from the bundle, soldered across the lower bezel.
// Leave the glass and the engraving on the underside clear.
function watchFittings(group, grade) {
  const solder = 0xbfc3bc
  const rod = (x, r, w, color) => part(new T.CylinderGeometry(r, r, w, 12).rotateZ(Math.PI / 2).translate(x, 0, 0), color)
  const pair = [-15, 15].map(x => merge([
    rod(0, .55, 26, solder), rod(0, 2.6, 16, 0xe9bb77),
    rod(-5, 2.7, 1.25, 0x714435), rod(-2, 2.7, 1.25, 0x202326), rod(1, 2.7, 1.25, 0xaf3428), rod(5, 2.7, 1, 0xd9a12b),
    ...[-13, 13].map(end => part(new T.SphereGeometry(1.65, 8, 6).scale(1, 1, 1.5).translate(end, 0, -1), solder)),
  ]).translate(x, -25, 79))
  const resistors = new T.Mesh(merge(pair).scale(.001, .001, .001), plain())
  resistors.name = watchParts[0]
  resistors.position.copy(group.children[0].position)
  group.add(resistors)
  if (grade < 2) return
  const transistor = new T.Mesh(partShape(watchParts[1]), plain())
  transistor.name = watchParts[1]
  transistor.scale.setScalar(.25)
  transistor.rotation.z = Math.PI / 2
  transistor.position.set(0, .025, .0772).add(resistors.position)
  group.add(transistor)
}

// A shallow die mark. One edge of the cut still catches the light.
function makerStamp(body, id) {
  const aerial = id === 'ferrit'
  if (!aerial && id !== deckId) return
  const cut = (y, z, ink) => [
    part(new T.CircleGeometry(.85, 14).translate(-3, y, z), ink),
    ...[2.4, 4.5, 6.6].map(r => part(new T.RingGeometry(r - .34, r + .34, 18, 1, -.8, 1.6).translate(-3, y, z), ink)),
  ]
  const pieces = [
    ...cut(-.24, 0, aerial ? 0xbea674 : 0x817c70),
    ...cut(0, .06, aerial ? 0x493b2a : 0x16171a),
  ]
  if (aerial) {
    // A flattened brass crimp on the bare section between the two coils.
    pieces.push(part(new RoundedBoxGeometry(11, 14, 2, 2, .7).translate(0, 0, -1.08), 0x95794e),
      part(new T.CylinderGeometry(6.7, 6.7, 10, 20).translate(0, 0, -7.55), 0x927549))
  }
  const mark = new T.Mesh(merge(pieces), plain())
  mark.name = 'maker'
  mark.scale.setScalar(aerial ? .0007 : .002)
  mark.rotation.y = Math.PI
  if (aerial) mark.position.set(0, -.006, -.0053)
  else mark.position.set(.065, .048, -.0345)
  body.children[0].add(mark)
}

// A postmark on the lower half of the glass, clear of both the bulb and
// the narrow mouth of the diffuser. Only the inspection copy gets the ink.
function expressStamp(lens) {
  const red = 0xac3424, ink = 0x1d3f4b
  const bolt = new T.Shape([[1.7, 3.25], [-2.1, -.35], [-.35, -.35], [-1.5, -3.25],
    [2.15, .5], [.35, .5]].map(([x, y]) => new T.Vector2(x, y)))
  const pieces = [
    part(new T.RingGeometry(3.75, 4.5, 28).translate(-5.25, 0, 0), red),
    part(new T.ShapeGeometry(bolt).translate(-5.25, 0, 0), red),
    part(new T.PlaneGeometry(9.8, 6.8).translate(5, 0, 0), ink),
    part(new T.PlaneGeometry(8.2, 5.2).translate(5, 0, .05), 0xfff2bf),
    ...[-1, 1].map(side => part(new T.PlaneGeometry(5.6, .85)
      .rotateZ(side * .62).translate(5 + side * 2.1, 1.05, .1), ink)),
  ]
  const stamp = new T.Mesh(merge(pieces).scale(.001, .001, .001), lens.material)
  stamp.name = 'flash-cell'
  stamp.rotation.x = -Math.PI / 2
  stamp.position.set(0, .09, .009)
  lens.add(stamp)
}

function inHand(s, id) {
  if (id === 'watch') {
    const group = new T.Group()
    watchCase(group, document.createElement('canvas'))({ wrist: id, time: '--:--', ...s.watch })
    group.children[0].rotation.z = -1.39
    if (s.watch?.thread) watchContacts(group, s.watch)
    if (s.watch?.grade) watchFittings(group, s.watch.grade)
    return group
  }
  if (isHat(id)) return hatModel(id).rotateX(.24).rotateY(Math.PI - .45)
  if (id === 'helmet') {
    const { color } = helmets[(heldHelmet(s) ?? 1) - 1]
    return new T.Mesh(helmetGeometry(), new T.MeshPhongMaterial({ color, side: T.DoubleSide })).rotateX(.24).rotateY(Math.PI - .45)
  }
  if (id === 'backpack') {
    const pack = packModel(false)
    if (s.receiver) pack.add(strappedReceiver(s.receiver))
    if (story() && s.luggageTag) pack.add(packTag(s.claimMark))
    return pack
  }
  if (allGarments[id]?.slot) return garment(id, s.jacketSlot).rotateX(.1).rotateY(Math.PI - .3)
  if (['coat', 'legs', 'hands', 'starterGloves', 'felt', 'rubber', 'studs', 'starterBoots', trainers.id].includes(id)) return clothes(id, s)
  if (id === 'light') {
    const { item, lens } = torchHand(s.lightGrade).userData
    if (story() && s.flashCell) expressStamp(lens)
    return item.rotateX(.55)
  }
  if (id === deckId) return deckCopy(s.player ?? innards({ tape: 0, on: false, ...s.deck }))
  if (isFood(id)) {
    const { group, show, rod, hold: [grip] } = foodModel(id)
    const { portions, way } = food(id), remaining = s.foodLeft ?? portions
    rod?.winter(s.line?.ice ?? s.season === 3)
    group.userData.setSlots?.(s.dial)
    if (story() && id === dialId) {
      // Centre of the red pushbutton on the instrument, in case coordinates.
      const button = new T.Object3D()
      button.name = 'forecastButton'
      button.userData.inspectFace = { halfWidth: .01, halfHeight: .01, depth: 0 }
      button.position.set(.041, .116, .033)
      group.children[0].add(button)
    }
    group.userData.setActive?.(!!s.cast, s.cast?.[4], true, s.quarryPulse)
    show(remaining, remaining < portions && id !== 'thermos', s.toasts?.[id], false)
    // Show the whole sled or coil, including what trails behind the grip.
    if (['plate', 'cord', 'handle', 'coil'].includes(grip) || id === 'tarelka' || id === 'samolyotik') group.rotateX(.95)
    if (id === 'pistolet' || rod) group.rotateY(1.27)
    if (way === 'rocket') group.rotateY(.36)
    return group
  }
  if (isFind(id)) {
    const { item, show } = findsHand(id).userData, count = s[id] ?? 1
    if (id === 'clocks') show(fluffLeft(s.fluff ?? puffs), count)
    else if (id === 'burs') show(count, s.burDry)
    else show(count)
    return item
  }
  if (id === 'rockets') return model({ k: id }).rotateY(.36)
  if (id === 'lens') {
    const glasses = model({ k: id })
    if (s.sighted) glasses.add(etchedGlass())
    return glasses
  }
  if (isCan(id) || isCracker(id) || ['snowball', 'sparklers'].includes(id)) return model({ k: id })
  return null
}

// These meshes are made for this view, but the town owns their shared
// geometry, labels and paint. Give the second renderer its own copies.
function isolate(body) {
  const copies = new Map(), instances = []
  function copy(source) {
    if (copies.has(source)) return copies.get(source)
    const local = source.isTexture
      ? new source.constructor().copy({ ...source, source: new T.TextureSource(source.image) })
      : source.clone()
    copies.set(source, local)
    if (source.isMaterial) {
      if (source.map) local.map = copy(source.map)
      // Keep the fresh liquid shaders so a partly full drink stays level
      // while the bottle turns. Leave the town's weather and fog outside.
      if (!source.customProgramCacheKey().includes('-weather-')) {
        local.onBeforeCompile = source.onBeforeCompile
        local.customProgramCacheKey = source.customProgramCacheKey
      }
    }
    return local
  }
  function prepare(node) {
    if (node.isMesh) {
      if (node.isInstancedMesh) instances.push(node)
      node.geometry = copy(node.geometry)
      node.material = Array.isArray(node.material) ? node.material.map(copy) : copy(node.material)
    }
    // Hidden lids and spare handfuls would distort the centre of rotation.
    for (const child of [...node.children]) {
      if (child.visible) prepare(child)
      else node.remove(child)
    }
  }
  prepare(body)
  return () => {
    for (const instance of instances) instance.dispose()
    for (const asset of copies.values()) asset.dispose()
    copies.clear()
    instances.length = 0
  }
}

export function inspectModel(s) {
  const id = inspectedId(s), body = id && inHand(s, id)
  if (!body) return null
  if (story()) {
    if (id !== 'watch' || s.watch?.imprint) attachInspectionMark(body, id)
    makerStamp(body, id)
  }
  const root = new T.Group(), release = isolate(body)
  root.name = id
  root.add(body)
  const box = new T.Box3().setFromObject(root, true)
  if (box.isEmpty()) {
    release()
    return null
  }
  body.position.sub(box.getCenter(new T.Vector3()))
  root.updateMatrixWorld(true)
  return {
    root,
    dispose() {
      root.removeFromParent()
      release()
    },
  }
}
