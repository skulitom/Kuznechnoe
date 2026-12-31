import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { baseColors, baseLayers, garments, jacketIds, summerTee, trainers } from './garments.js'
import { canvasColor, jacketColor, skinColor } from './partyPlayers.js'
import { canvasPockets, elbowPatch } from './canvasTrim.js'
import { canvasTrim } from './fittingMaterials.js'
import { trimColor, woolColor } from './handWool.js'
import { hatColor, hatForSlot } from './hats.js'

const { abs, cos, max, min, PI, sin } = Math
const ramp = (v, a, b) => {
  const t = max(0, min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// The joints of somebody standing straight, in metres above the soles. -Z is ahead and
// side 1 is the right.
export const hipHeight = .929, shoulderX = .205, shoulderY = .499, hipX = .1, upperArm = .299, foreArm = .3, thigh = .425, calf = .395, neckY = .64
// How far the middle of the hand is from the elbow.
export const handDown = .321
export const ankleHeight = hipHeight - thigh - calf
const crown = hipHeight + neckY, sides = [['L', -1], ['R', 1]]
export const restAt = { hips: [0, hipHeight, 0], chest: [0, hipHeight, 0], head: [0, crown, 0], lipT: [0, crown, 0], lipB: [0, crown, 0] }
for (const [s, side] of sides) Object.assign(restAt, {
  ['eye' + s]: [0, crown, 0], ['brow' + s]: [0, crown, 0], ['corner' + s]: [0, crown, 0],
  ['arm' + s]: [side * shoulderX, hipHeight + shoulderY, 0], ['fore' + s]: [side * shoulderX, hipHeight + shoulderY - upperArm, 0], ['hand' + s]: [side * shoulderX, hipHeight + shoulderY - upperArm - handDown, 0],
  ['leg' + s]: [side * hipX, hipHeight, 0], ['shin' + s]: [side * hipX, hipHeight - thigh, 0], ['foot' + s]: [side * hipX, ankleHeight, 0], ['toe' + s]: [side * hipX, .035, -.105],
})
export const boneNames = Object.keys(restAt)
const bone = Object.fromEntries(boneNames.map((name, i) => [name, i]))
export const boneInverses = boneNames.map(name => new T.Matrix4().makeTranslation(...restAt[name].map(v => -v)))

// The head is one large, soft shape, and the face sits on it. Everything of the head is
// measured from the neck.
export const skull = { y: .15, z: -.01, w: .137, h: .16, d: .135 }
const soft = 2.3, chin = y => 1 - .12 * ramp(skull.y - y, .02, .15)
export function faceAt(x, y) {
  const left = 1 - abs(x / (skull.w * chin(y))) ** soft - abs((y - skull.y) / skull.h) ** soft
  return skull.z - skull.d * max(0, left) ** (1 / soft)
}
export const eyeSpot = { x: .046, y: .138 }, browY = .178, mouthY = .064

// The face stays with the player. The hat here is the one they start with.
const looks = [0x5a3a28, 0x8a5a30, 0x33241f, 0xb98545].map((hair, slot) => ({
  skin: skinColor(slot), hair, hat: hatForSlot(slot),
}))
export const lookOf = slot => looks[slot] ?? looks[0]

// Pieces that are bound to joints and painted, to become one mesh.
export function bodyPieces() {
  const list = [], paint = new T.Color()
  let set = 0
  // `to` is a joint, or gives the joints of a point and their shares.
  function add(geometry, colour, to) {
    const g = geometry.index ? geometry : mergeVertices(geometry), n = g.attributes.position.count, p = g.attributes.position
    g.deleteAttribute('uv')
    const colours = new Float32Array(3 * n), joints = new Uint16Array(4 * n), shares = new Float32Array(4 * n)
    const bands = typeof colour === 'function'
    if (!bands) paint.set(colour)
    for (let i = 0; i < n; i++) {
      if (bands) paint.set(colour(i))
      paint.toArray(colours, 3 * i)
      const held = (typeof to === 'string' ? [[to, 1]] : to(p.getX(i), p.getY(i), p.getZ(i))).filter(([, share]) => share > .001), all = held.reduce((sum, [, share]) => sum + share, 0)
      held.forEach(([name, share], k) => {
        joints[4 * i + k] = bone[name]
        shares[4 * i + k] = share / all
      })
    }
    g.setAttribute('color', new T.BufferAttribute(colours, 3))
    g.setAttribute('skinIndex', new T.BufferAttribute(joints, 4))
    g.setAttribute('skinWeight', new T.BufferAttribute(shares, 4))
    ;(list[set] ??= []).push(g)
  }
  // Sets can be drawn with different materials.
  return { add, into: n => { set = n }, done: () => list.length > 1 ? mergeGeometries(list.map(some => mergeGeometries(some)), true) : mergeGeometries(list[0]) }
}
function smooth(geometry) {
  geometry.deleteAttribute('uv')
  geometry.deleteAttribute('normal')
  const g = mergeVertices(geometry, 1e-5)
  g.computeVertexNormals()
  return g
}
// Rings one above the other: [height, half width, half depth ahead, half depth behind].
// Close both ends unless one is buried inside another piece of fabric.
export function loft(rings, columns = 14, power = 2.5, caps) {
  const at = [], index = [], n = rings.length
  for (const [y, w, front, back = front] of rings) for (let i = 0; i < columns; i++) {
    const a = 2 * PI * i / columns, c = cos(a), s = sin(a), k = (abs(c) ** power + abs(s) ** power) ** (-1 / power)
    at.push(w * k * s, y, k * c * (c > 0 ? back : front))
  }
  for (let r = 0; r < n - 1; r++) {
    // Two courses can meet at one height to give a stripe a sharp edge.
    if (rings[r][0] === rings[r + 1][0] && rings[r][1] === rings[r + 1][1]) continue
    for (let i = 0; i < columns; i++) {
      const a = r * columns + i, b = r * columns + (i + 1) % columns
      index.push(a, b, a + columns, b, b + columns, a + columns)
    }
  }
  for (const r of [0, n - 1]) {
    if ((r ? caps?.top : caps?.bottom) === false) continue
    const middle = at.length / 3
    at.push(0, rings[r][0], 0)
    for (let i = 0; i < columns; i++) {
      const a = r * columns + i, b = r * columns + (i + 1) % columns
      index.push(...r ? [a, b, middle] : [b, a, middle])
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(at.length, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(at.length / 3 * 2, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
// A ball that is a little square.
function lump(w, h, d, power = 2.4, across = 14, down = 10) {
  const g = new T.SphereGeometry(1, across, down), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (abs(x) ** power + abs(y) ** power + abs(z) ** power) ** (-1 / power)
    p.setXYZ(i, x * k * w, y * k * h, z * k * d)
  }
  return smooth(g)
}
function each(geometry, change) {
  const p = geometry.attributes.position, v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    change(v.fromBufferAttribute(p, i))
    p.setXYZ(i, v.x, v.y, v.z)
  }
  geometry.computeVertexNormals()
  return geometry
}
// A round limb that gets thinner downwards, with a ball at each end.
function tube(top, bottom, length, columns = 10) {
  const rings = [], round = 3
  for (let i = 0; i <= round; i++) {
    const a = PI / 2 * (1 - i / (round + .35))
    rings.push([top * sin(a), top * cos(a), top * cos(a)])
  }
  for (let i = round; i >= 0; i--) {
    const a = PI / 2 * (1 - i / (round + .35))
    rings.push([-length - bottom * sin(a), bottom * cos(a), bottom * cos(a)])
  }
  return loft(rings.reverse(), columns, 2)
}

// The courses of a knit and the baffles of the padded jacket continue down
// the sleeves. Put the colour changes into the skin itself, without a decal
// or an extra draw call. The last point at either end caps the loft.
function fabric(add, top, dye, joint, move, profile, length, columns) {
  const padded = top === 'puffer', rings = [], colours = []
  function row(y, ink, swell = 0) {
    const [w, d] = profile(y)
    rings.push([y, w + swell, d + swell])
    colours.push(ink)
  }
  const count = Math.round(length / .106)
  for (let i = 0; i < count; i++) {
    const y = length * i / count, step = length / count
    if (padded) {
      row(y, 0x8b1722)
      row(y + .5 * step, dye, .01)
    } else {
      const stripe = i % 2 ? 0x6d7078 : 0x8f949c
      row(y, dye)
      row(y + step / 2, dye)
      row(y + step / 2, stripe)
      row(length * (i + 1) / count, stripe)
    }
  }
  if (padded) row(length, 0x8b1722)
  const last = rings.length * columns
  add(move(loft(rings, columns, columns > 8 ? 2.5 : 2)),
    i => i < last ? colours[Math.floor(i / columns)] : dye, joint)
}

// A sock follows the instep up under the trousers in one piece. The bottom
// rests at y = 0, just where the boot sole would meet the ground.
export function sockShape() {
  return loft([
    [0, .041, .151, .043], [.008, .052, .17, .053], [.028, .057, .18, .06],
    [.048, .055, .172, .059], [.062, .051, .137, .056], [.078, .048, .091, .052],
    [.104, .045, .057, .048], [.142, .046, .046, .047], [.204, .051, .051, .05],
  ], 16, 2.25)
}

const made = new Map()
// The whole figure as one mesh. Your own body has three sets: the limbs, the coat and the
// head. Somebody `hatless` wears something else there.
export function bodyShape(slot = 0, { own = false, hatless = false, hat, coat, cycling = false, top, bottom, shoes, socks = false, bareHands = false } = {}) {
  // A friend's jacket has the same cut as your own, in their colour.
  const swapped = coat == null && jacketIds.includes(top) ? top : undefined
  if (coat != null || top !== summerTee.id && top !== baseLayers.top && garments[top]?.slot !== 'top') top = undefined
  if (bottom !== baseLayers.bottom && garments[bottom]?.slot !== 'bottom') bottom = undefined
  const worn = hatless ? null : hat === undefined ? hatForSlot(slot) : hat
  // The yard keeper's cap still matches his coat. A traded hat keeps its own colour.
  const dye = hat === undefined ? coat : undefined
  const tee = top === summerTee.id, canvasShoes = !socks && shoes === trainers.id
  const key = [slot, own, worn, dye, coat, cycling, top, bottom, canvasShoes, socks, bareHands, swapped].join()
  if (made.has(key)) return made.get(key)
  const { add, into, done } = bodyPieces(), { skin, hair } = lookOf(slot)
  const jacket = new T.Color(coat ?? jacketColor(slot, { top: swapped ?? top })), shade = jacket.clone().multiplyScalar(.62), navy = bottom === baseLayers.bottom ? baseColors.bottom : garments[bottom]?.color ?? 0x2b3947
  const dark = 0x1b242d, boot = 0x6a4a35, sole = 0x2a2522
  // The coat hangs from the shoulders. Its skirt goes with the legs, so that it lies in the
  // lap of somebody who sits.
  const drapes = (x, y, z) => {
    const up = ramp(y - hipHeight, -.05, .11), low = ramp(hipHeight - y, -.07, .1) * (.22 + .62 * max(ramp(-z, -.03, .1), ramp(abs(x), .1, .19))), right = ramp(x, -.15, .15)
    return [['chest', up * (1 - low)], ['hips', (1 - up) * (1 - low)], ['legL', low * (1 - right)], ['legR', low * right]]
  }
  const raise = (g, y = hipHeight, x = 0, z = 0) => g.translate(x, y, z)
  const coatRings = [[-.105, .219, .163], [-.075, .219, .162], [-.045, .218, .16], [-.015, .216, .157], [.015, .213, .154], [.05, .209, .15], [.1, .206, .147], [.2, .2, .144], [.35, .2, .139], [.44, .197, .131], [.5, .18, .117], [.545, .14, .102], [.57, .1, .09]]
  const striped = top === 'stripeKnit', puff = top === 'puffer', hoodie = top === 'hoodieOrange'
  const knit = tee || top === baseLayers.top || striped || top === 'teal'
  function section(y) {
    const i = max(1, coatRings.findIndex(([h]) => h >= y))
    const [a, w, d] = coatRings[i - 1], [b, width, depth] = coatRings[i]
    const t = max(0, min(1, (y - a) / (b - a)))
    return [w + t * (width - w), d + t * (depth - d)]
  }
  if (own) into(1)
  if (tee) {
    // Duplicate the rings at each change of dye to keep the chest bands sharp.
    const rings = coatRings.filter(([y]) => y < .34), colours = rings.map(() => jacket)
    for (const [low, high, ink] of [[.34, .357, summerTee.trim], [.374, .404, summerTee.stripe]]) {
      for (const y of [low, high]) rings.push([y, ...section(y)], [y, ...section(y)])
      colours.push(jacket, ink, ink, jacket)
    }
    rings.push(...coatRings.filter(([y]) => y > .404))
    add(raise(loft(rings, 16)), i => colours[Math.floor(i / 16)] ?? jacket, drapes)
  } else if (striped || puff) {
    fabric(add, top, jacket, drapes, g => raise(g, hipHeight - .083), y => section(y - .083), .65, 12)
  } else add(raise(loft(coatRings, 16)), jacket, drapes)
  if (!tee && top !== baseLayers.top) add(raise(loft([[-.122, .213, .157], [-.115, .228, .172], [-.082, .227, .17], [-.074, .216, .159]], 16)), shade, drapes)
  // Sew the fasteners and pockets to the curved front. The hem and the
  // lower end of the zip follow the hip and thigh weights when sitting.
  function trim(x, y, width, height, colour, angle = 0, lift = .004) {
    const panel = new T.PlaneGeometry(width, height, 1, Math.ceil(height * 24)).rotateZ(angle).translate(x, y, 0)
    add(raise(each(panel, v => {
      const [w, d] = section(v.y)
      v.z = -(d + (puff ? .01 : v.y < -.075 ? .011 : 0)) * (1 - abs(v.x / w) ** 2.5) ** .4 - lift
    })), colour, drapes)
  }
  if (!knit) {
    // A narrow placket bridges the stitched channels without floating
    // clear of them when viewed from the side.
    const zip = new T.BoxGeometry(.02, .666, .021, 1, 12, 1).translate(0, .212, 0)
    add(raise(each(zip, v => { v.z -= section(v.y)[1] + (puff || v.y < -.075 ? .006 : 0) })), hoodie ? 0x82878e : dark, drapes)
  }
  if (coat === canvasColor) {
    canvasPockets((shape, dye) => add(shape, dye, drapes), y => section(y - hipHeight))
    trim(0, .448, .014, .046, canvasTrim.pull, 0, .013)
  } else if (hoodie || puff) {
    const accent = hoodie ? 0xef7d23 : 0xffdf9e
    trim(0, .448, .012, .046, accent, 0, .013)
    for (const side of [-1, 1]) {
      trim(side * .114, .118, .016, .122, 0x15171d, side * .44)
      if (hoodie) {
        trim(side * .055, .44, .007, .173, 0xd3c8ae, side * .09)
        trim(side * .063, .352, .009, .024, accent, side * .09)
      }
    }
    if (hoodie) trim(.096, .36, .036, .068, accent)
  } else if (top === 'teal') {
    // A stylised pair of northern peaks knitted across the chest.
    for (const side of [-1, 1]) {
      trim(side * .041, .347, .014, .118, 0xc2d6cf, side * .79)
      trim(side * .026, .314, .009, .078, 0x254d59, side * .79)
    }
  }
  if (own) into(2)
  if (hoodie) {
    const hood = loft([[.33, .08, .05], [.409, .15, .096], [.53, .18, .115], [.596, .156, .086], [.607, .11, .044]], 12)
    add(raise(hood.translate(0, 0, .086)), jacket, 'chest')
  }
  const collar = knit ? [[.53, .153, .115], [.564, .136, .112], [.585, .115, .101], [.587, .08, .08]] :
    [[.525, .1, .094], [.54, .134, .12], [.575, .142, .127], [.606, .13, .117], [.614, .112, .1], [.59, .08, .08]]
  add(raise(loft(collar, 14, 2.2)), tee ? summerTee.stripe : shade, 'chest')
  into(0)
  add(raise(loft([[-.11, .1, .07], [-.09, .13, .082], [0, .145, .09], [.06, .13, .085]], 12)), navy, 'hips')
  for (const [s, side] of sides) {
    const from = (name, g) => {
      const [x, y, z] = restAt[name + s]
      return g.translate(x, y, z)
    }
    // Leaning over the bars brings the shoulders inside the lens. Keep
    // their shadow with the coat and show the forearms from the elbows.
    if (own && cycling) into(1)
    function sleeve(name, high, low, length) {
      const at = g => from(name, g)
      if (!striped && !puff) return add(at(tube(high, low, length)), jacket, name + s)
      // Round off the top of the shoulder and the elbow. Each sleeve
      // extends under the other so bending the arm never opens a seam.
      const h = length + high + low
      fabric(add, top, jacket, name + s, g => at(g.translate(0, -length - low, 0)), y => {
        const r = low + (high - low) * y / h
        const round = Math.min(1, (.012 + min(y, h - y)) / r)
        const width = r * Math.sqrt(round * (2 - round))
        return [width, width]
      }, h, 8)
    }
    if (tee) {
      const short = loft([[-.175, .082, .081], [-.165, .083, .082], [-.055, .085, .085], [0, .082, .082], [.047, .065, .065], [.064, .035, .035]], 12, 2)
      add(from('arm', short), jacket, 'arm' + s)
      add(from('arm', new T.CylinderGeometry(.084, .083, .013, 12, 1, true).translate(0, -.17, 0)), summerTee.stripe, 'arm' + s)
      add(from('arm', tube(.059, .051, upperArm - .17).translate(0, -.17, 0)), skin, 'arm' + s)
    } else sleeve('arm', .079, .069, upperArm)
    into(0)
    if (tee) add(from('fore', tube(.052, .035, .27)), skin, 'fore' + s)
    else sleeve('fore', .069, .058, .225)
    if (coat === canvasColor) {
      const patch = elbowPatch(side, y => .071 + y * .011 / .225)
      add(from('fore', patch), canvasTrim.leather, 'fore' + s)
    }
    // The cuff and wrist stay on the forearm when a gesture replaces the hand.
    if (!bareHands) {
      add(from('fore', loft([[-.292, .04, .04], [-.286, .055, .055], [-.243, .061, .061], [-.236, .052, .052]], 10, 2)), woolColor, 'fore' + s)
      add(from('fore', new T.CylinderGeometry(.0574, .0565, .006, 10, 1, true).translate(0, -.28, 0)), trimColor, 'fore' + s)
      add(from('fore', new T.CylinderGeometry(.059, .0584, .004, 10, 1, true).translate(0, -.266, 0)), trimColor, 'fore' + s)
    }
    const hand = bareHands ? skin : woolColor
    add(from('fore', lump(.031, .045, .034, 2, 8, 6).translate(0, -.297, 0)), hand, 'fore' + s)
    if (bareHands) {
      add(from('hand', lump(.026, .043, .044, 2.4, 10, 8).translate(0, -.014, 0)), hand, 'hand' + s)
      for (const [z, length] of [[-.03, .03], [-.01, .033], [.01, .031], [.03, .025]]) {
        add(from('hand', lump(.014, length, .011, 2.3, 6, 6).rotateZ(-side * .19).translate(-side * .006, -.055, z)), hand, 'hand' + s)
      }
    } else add(from('hand', lump(.034, .063, .047, 2.3, 10, 8).translate(0, -.029, -.003)), hand, 'hand' + s)
    add(from('hand', lump(.0165, .036, .0175, 2, 8, 6).rotateX(-.55).translate(-side * .012, -.013, -.047)), hand, 'hand' + s)
    // Slimmer where the coat covers them.
    add(from('leg', loft([[-thigh - .05, .045, .045], [-thigh - .035, .068, .068], [-thigh, .084, .084], [-.17, .091, .092], [-.1, .083, .078], [-.03, .068, .06], [.04, .05, .045]], 14)), navy, 'leg' + s)
    const shin = bottom === baseLayers.bottom ? tube(.08, .06, .3) : tube(.084, .073, .3)
    add(from('shin', shin), navy, 'shin' + s)
    if (bottom === 'jeans') {
      // A double topstitch down the outside seam and a turned-up cuff.
      for (const [name, y, length, r, tilt] of [['leg', -.259, .258, .09, .027], ['shin', -.159, .257, .08, .037]]) {
        const line = new T.PlaneGeometry(.008, length).rotateY(side * PI / 2)
        add(from(name, line.rotateZ(-side * tilt).translate(side * r, y, -.005)), 0xe9bf82, name + s)
      }
      add(from('shin', loft([[-.321, .081, .081], [-.281, .082, .082]], 10, 2)), 0x87a1bd, 'shin' + s)
    } else if (bottom === 'trousers') {
      // Offset rows of little four-petal flowers around each leg.
      for (const name of ['leg', 'shin']) for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
        const angle = side * (i + j * .5) * PI * 2 / 3
        const y = name === 'leg' ? -.15 - j * .102 : -.045 - j * .095
        const r = name === 'leg' ? .094 - j * .002 : .085 - j * .003
        const flower = new T.CircleGeometry(.012, 8)
        flower.setIndex([0, 1, 2, 0, 3, 4, 0, 5, 6, 0, 7, 8])
        add(from(name, flower.translate(0, y, r).rotateY(angle)), (i + j) % 2 ? 0xd8d6cf : 0x8f919d, name + s)
      }
    }
    // The toe bends when the heel comes up, even in socks.
    const bends = (x, y, z) => {
      const toe = ramp(-z, .085, .125)
      return [['foot' + s, 1 - toe], ['toe' + s, toe]]
    }
    if (socks) {
      add(sockShape().translate(side * hipX, 0, 0), baseColors.socks, (x, y, z) => {
        if (y < .078) return bends(x, y, z)
        const shin = ramp(y, .078, .142)
        return [['foot' + s, 1 - shin], ['shin' + s, shin]]
      })
      continue
    }
    if (canvasShoes) {
      // The sock stays with the shin. Canvas, laces and sole flex together at the toe.
      add(from('shin', loft([[-.42, .046, .046], [-.38, .052, .052], [-.29, .056, .056]], 12, 2)), baseColors.socks, 'shin' + s)
      const x = side * hipX
      const bottom = loft([[0, .064, .178, .079], [.006, .069, .19, .083], [.026, .07, .191, .084], [.032, .067, .186, .081]], 16, 2.75)
      const canvas = loft([[.029, .067, .186, .08], [.048, .067, .184, .078], [.064, .064, .171, .076], [.084, .061, .107, .074], [.112, .058, .068, .07], [.124, .055, .06, .067]], 16, 2.4)
      add(bottom.translate(x, 0, 0), trainers.sole, bends)
      add(canvas.translate(x, 0, 0), trainers.color, bends)
      for (let i = 0; i < 3; i++) {
        const lace = new T.BoxGeometry(.068, .006, .009).rotateX(.47)
        add(lace.translate(x, .078 + i * .008, -.13 + i * .016), trainers.sole, bends)
      }
      continue
    }
    add(from('shin', loft([[-.43, .06, .06], [-.4, .072, .074], [-.3, .078, .08], [-.285, .07, .072]], 10, 2)), boot, 'shin' + s)
    const flat = g => each(g, v => { v.y = max(v.y, -ankleHeight + .02) })
    add(from('foot', flat(lump(.07, .075, .142, 2.7, 14, 10).translate(0, -.05, -.05))), boot, bends)
    add(from('foot', loft([[-.109, .066, .13], [-.105, .072, .143], [-.088, .073, .146], [-.082, .066, .13]], 14, 2.5).translate(0, 0, -.05)), sole, bends)
  }
  if (own) into(2)
  const onHead = (g, x = 0, y = 0, z = 0) => g.translate(x, crown + y, z)
  const shell = (grow, shape = () => 1, across = 18, down = 14) => each(lump(1, 1, 1, soft, across, down), v => {
    const y = skull.y + v.y * skull.h, k = grow * shape(v)
    v.set(v.x * skull.w * chin(y) * k, y + v.y * skull.h * (k - 1), skull.z + v.z * skull.d * k)
  })
  add(onHead(loft([[-.07, .058, .058], [.03, .062, .062]], 10, 2)), skin, 'head')
  add(onHead(shell(1)), skin, 'head')
  // Hair at the back and the temples. Ahead it is hidden inside the head.
  add(onHead(shell(1, v => .94 + .1 * max(ramp(v.z, -.32, -.12) * ramp(v.y, -.75, -.45), ramp(v.y, .42, .6)))), hair, 'head')
  add(onHead(lump(.02, .021, .022, 2, 10, 8), 0, .102, faceAt(0, .102) - .006), new T.Color(skin).multiplyScalar(.93), 'head')
  for (const [s, side] of sides) {
    add(onHead(lump(.018, .034, .024, 2, 8, 8), side * .135, .118, .004), skin, 'head')
    // Dark eyes and brows are easy to read from far away.
    const face = (g, x, y, out) => each(g, v => { v.z += faceAt(x + v.x, y + v.y) - out }).translate(x, crown + y, 0)
    add(face(lump(.0118, .0185, .006, 2, 10, 8), side * eyeSpot.x, eyeSpot.y, .001), 0x241a18, 'eye' + s)
    add(face(new T.CapsuleGeometry(.0058, .031, 3, 7).rotateZ(PI / 2 - side * .02), side * .047, browY, .003), hair, 'brow' + s)
  }
  // One dark shape is the mouth: a line when it is shut.
  const lips = new T.PlaneGeometry(2, 1, 10, 3)
  each(lips, v => {
    const u = v.x, x = u * .031, y = v.y * .0085 * (1 - .75 * u * u)
    v.set(x, crown + mouthY + y, faceAt(x, mouthY + y) - .0035 - .002 * (1 - u * u))
  })
  add(lips, 0x5d2b26, (x, y) => {
    const u = min(1, abs(x) / .031) ** 2, up = max(0, min(1, (y - crown - mouthY) / .0085 / (1 - .75 * u) + .5))
    return [[x < 0 ? 'cornerL' : 'cornerR', u], ['lipT', (1 - u) * up], ['lipB', (1 - u) * (1 - up)]]
  })
  if (worn) makeHat(worn, (g, colour) => add(onHead(g, 0, 0, skull.z), colour, 'head'), dye)
  const geometry = done()
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, .95, 0), 1.2)
  const result = { geometry, tone: skin }
  made.set(key, result)
  return result
}

function makeHat(id, add, dye = hatColor(id)) {
  const jacket = new T.Color(dye)
  hats[id](add, { jacket, shade: jacket.clone().multiplyScalar(.62), cream: 0xf3dfb6 })
}

// The very same pieces, standing on the ground instead of bound to the head.
export function hatModel(id) {
  const { add, done } = bodyPieces()
  makeHat(id, (g, colour) => add(g, colour, 'head'))
  const geometry = done()
  geometry.deleteAttribute('skinIndex')
  geometry.deleteAttribute('skinWeight')
  geometry.computeBoundingBox()
  geometry.translate(0, -geometry.boundingBox.min.y, 0)
  const mesh = new T.Mesh(geometry, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

// Measured from the neck, around the middle of the head.
const hats = {
  // A knitted hat with a big bobble.
  pompom(add, { jacket, cream }) {
    add(loft([[.215, .13, .13], [.25, .141, .142], [.3, .124, .126], [.34, .084, .086], [.356, .03, .03]], 16, 2.2), jacket)
    add(loft([[.199, .132, .133], [.207, .155, .155], [.25, .157, .157], [.26, .134, .135]], 18, 2.2).rotateX(.05), cream)
    add(lump(.056, .052, .056, 2, 10, 8).translate(0, .392, 0), cream)
  },
  // A fur hat with its flaps tied up over the top.
  ushanka(add, { jacket }) {
    const fur = 0x7a5638, flap = 0x8d6746
    add(loft([[.198, .134, .134], [.207, .166, .165], [.283, .17, .17], [.3, .14, .14]], 18, 2.5).rotateX(.04), fur)
    add(loft([[.28, .138, .138], [.345, .13, .128], [.366, .085, .085]], 16, 2.4), jacket)
    add(lump(.088, .058, .022, 3, 12, 8).rotateX(.08).translate(0, .272, -.166), flap)
    for (const side of [-1, 1]) add(lump(.025, .08, .082, 2.8, 10, 10).rotateZ(side * .12).translate(side * .166, .29, .004), flap)
  },
  // A flat cloth cap with a peak.
  cap(add, { jacket, shade }) {
    add(loft([[.198, .132, .134], [.204, .145, .144], [.25, .148, .148], [.26, .13, .13]], 18, 2.3), shade)
    add(each(lump(.168, .052, .182, 2.3, 18, 8), v => { v.y += .1 * v.z + .02 }).translate(0, .267, -.012), jacket)
    add(each(lump(.105, .011, .08, 2.4, 14, 6), v => { v.y -= 2.4 * v.x * v.x + 2.2 * min(0, v.z) ** 2 }).rotateX(-.14).translate(0, .226, -.166), shade)
    add(lump(.015, .01, .015, 2, 8, 6).translate(0, .341, .006), shade)
  },
  // A soft hat with a brim all round, as worn for picking mushrooms.
  brim(add, { jacket, cream }) {
    add(loft([[.2, .13, .13], [.21, .146, .148], [.28, .143, .145], [.338, .126, .128], [.356, .094, .096]], 18, 2.3), jacket)
    add(loft([[.215, .14, .14], [.219, .151, .153], [.247, .149, .151], [.251, .138, .138]], 18, 2.3), cream)
    add(each(loft([[-.004, .138, .14], [-.044, .223, .228], [-.036, .226, .231], [.01, .138, .14]], 20, 2.1), v => { v.y -= .16 * abs(v.x) ** 1.5 }).translate(0, .228, 0), jacket)
  },
}
