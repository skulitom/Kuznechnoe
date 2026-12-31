import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { hatModel, loft } from './bodyShape.js'
import { merge, part, plain } from './foodParts.js'
import { gearShape, packPaint } from './gearModel.js'
import { boot, canvasTrim, gaiter, grip, leather, sole } from './fittingMaterials.js'
import { gearNames } from './apparel.js'
import { allGarments, isJacket, originals, summerTee, trainers } from './garments.js'
import { woolColor, trimColor } from './handWool.js'
import { isHat } from './hats.js'
import { canvasColor, jacketColor } from './partyPlayers.js'

// Folded for carrying. The front faces up, with the collar furthest from
// the wrist. Dimensions here are millimetres, including the hems and zip.
function folded(id, slot) {
  const pieces = []
  const add = (g, colour) => pieces.push(part(g, colour))
  function panel(x, y, z, w, h, d, colour, radius = 0, turn = 0) {
    const shape = radius ? new RoundedBoxGeometry(w, h, d, 1, radius) : new T.BoxGeometry(w, h, d)
    add(shape.rotateY(turn).translate(x, y, z), colour)
  }
  function band(x, y, z, r, h, colour, depth = 1) {
    add(new T.CylinderGeometry(r, r, h, 20).scale(1, 1, depth).translate(x, y, z), colour)
  }
  const ink = 0x1b242d, brass = 0xe9bf82
  const garment = allGarments[id]
  if (garment || id === 'coat') {
    const legs = garment?.slot === 'bottom', tee = id === summerTee.id
    const knit = tee || id === 'stripeKnit' || id === 'teal'
    const dye = garment?.color ?? (legs ? 0x2b3947 : id === 'coat' ? canvasColor : jacketColor(slot))
    const fold = new T.Color(dye).multiplyScalar(.62), soft = id === 'puffer'
    // A darker fold below the front panel leaves a curved seam at the edges.
    panel(0, 17, 3, 254, 34, 224, fold, 16, .035)
    panel(0, 45, 0, 266, 34, 230, dye, 16)
    if (legs) {
      const denim = id === 'jeans'
      panel(0, 62, -89, 256, 12, 37, id === 'starterTrousers' ? 0x79553a : fold, 6)
      band(0, 69, -88, 8, 4, brass)
      panel(0, 62, -26, 9, 5, 90, fold)
      panel(0, 62, 61, 4, 4, 88, ink)
      for (const side of [-1, 1]) {
        panel(75 * side, 67, -89, 14, 8, 43, dye, 3)
        panel(94 * side, 62, -39, 6, 4, 61, denim ? brass : fold, 0, side * .75)
      }
      if (denim) panel(0, 61, 94, 256, 8, 25, 0x87a1bd, 4)
      if (id === 'trousers') for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
        const flower = new T.CircleGeometry(13, 8).setIndex([0, 1, 2, 0, 3, 4, 0, 5, 6, 0, 7, 8])
        add(flower.rotateX(-Math.PI / 2).translate(i * 56 - 90 + row % 2 * 14, 63, row * 48 - 20),
          (row + i) % 2 ? 0xd8d6cf : 0x8f919d)
      }
    } else {
      const hoodie = id === 'hoodieOrange', face = soft ? 86 : 62
      if (soft) for (let i = 0; i < 4; i++) panel(0, 64, i * 56 - 84, 270, 44, 57, dye, 20)
      if (id === 'stripeKnit') for (let i = 0; i < 3; i++)
        panel(0, 60, i * 69 - 69, 250, 5, 31, i % 2 ? 0x8f949c : 0x6d7078, 2)
      if (tee) {
        panel(0, face, -15, 250, 5, 15, summerTee.stripe, 2)
        panel(0, face, 6, 250, 5, 8, summerTee.trim, 2)
      }
      band(0, face, -75, hoodie ? 84 : 63, knit ? 18 : 35, tee ? summerTee.stripe : fold, .59)
      band(0, face + (knit ? 9 : 17), -75, hoodie ? 64 : 48, 2, ink, .53)
      if (!knit) {
        panel(0, face, 32, 12, soft ? 32 : 9, 148, hoodie ? 0x82878e : ink)
        panel(0, face + (soft ? 17 : 5), -22, 9, 5, 23, hoodie ? 0xef7d23 : brass, 2)
      }
      for (const side of [-1, 1]) {
        if (isJacket(id) || soft)
          panel(side * 84, face, 61, 10, soft ? 21 : 7, 64, ink, 3, side * .46)
        if (id === 'teal') {
          panel(34 * side, 62, 13, 11, 4, 103, 0xc2d6cf, 0, side * .79)
          panel(22 * side, 62, 43, 8, 4, 66, 0x254d59, 0, side * .79)
        }
        if (hoodie) {
          panel(52 * side, 64, -5, 5, 6, 94, 0xd3c8ae, 2, side * .09)
          panel(56 * side, 64, 43, 9, 9, 24, 0xef7d23, 3, side * .09)
        }
        if (id === 'coat') {
          panel(79 * side, 62, 24, 70, 9, 73, canvasTrim.pocket, 4)
          panel(79 * side, 67, -2, 73, 8, 24, canvasTrim.flap, 4)
          add(new T.CylinderGeometry(6, 6, 3, 8).translate(79 * side, 72, 0), canvasTrim.leather)
        }
      }
    }
  } else for (const side of [-1, 1]) {
    const x = 59 * side
    if (id === 'hands' || id === 'starterGloves') {
      const dye = id === 'hands' ? leather : woolColor, first = pieces.length
      panel(x, 24, -24, 100, 48, 153, dye, 24)
      add(new T.CapsuleGeometry(19, 57, 4, 10).rotateX(Math.PI / 2).rotateY(-side * .62)
        .translate(x + side * 54, 29, 8), dye)
      panel(x, 26, 71, 105, 52, 58, woolColor, 10)
      for (const z of [59, 79]) panel(x, 26, z, 107, 54, 7, trimColor, 3)
      // Overlap the cuffs so the pair rests together across the palm.
      if (side < 0) for (const g of pieces.slice(first)) g.translate(36, 20, -28)
    } else if (id === 'legs') {
      panel(x, 31, 0, 111, 62, 216, gaiter.cloth, 24)
      panel(x, 62, 0, 16, 5, 174, gaiter.seam)
      for (const z of [-76, 76]) {
        panel(x, 31, z, 114, 66, 22, gaiter.strap, 10)
        panel(x, 66, z, 39, 9, 31, gaiter.buckle, 3)
        panel(x, 71, z, 25, 3, 17, gaiter.tongue)
      }
    } else {
      const low = id === trainers.id, finish = boot[id] ?? boot.studs
      const high = low ? 106 : finish.height, dye = low ? trainers.color : finish.upper
      panel(x, 11, 0, 118, 22, 240, low ? trainers.sole : sole, 10)
      panel(x, 48, 0, 116, 78, 236, dye, 38)
      add(loft([[49, 56, 62], [99, 52, 56], [high, 57, 58]], 16).translate(x, 0, -55), dye)
      band(x, high, -55, 59, 22, low ? dye : finish.rim)
      band(x, high + 11, -55, 44, 2, sole)
      if (id === 'studs') for (const z of [29, 76]) panel(x, 49, z, 121, 87, 22, grip, 10)
      else if (!boot[id]) for (const z of [12, 29, 46]) panel(x, 87, z, 69, 7, 8, low ? trainers.sole : brass, 3)
    }
  }
  return merge(pieces).scale(.001, .001, .001)
}

// One shared mesh geometry per cut and dye. Tilt the peaks towards the eye.
// The thumb sits at the right edge, as it does when carrying a large loaf.
const geometry = new Map()
// A helmet has its number in place of a slot.
export const apparelKey = (id, slot = 0) => id === originals.top.id || id === 'helmet' ? id + slot : id
// These would hide the view at their full size.
const small = { helmet: .72, backpack: .45 }
const isGear = id => Object.hasOwn(gearNames, id)
export function apparelGeometry(id, slot, { whole, plainCanvas = true } = {}) {
  const key = [apparelKey(id, slot), whole, plainCanvas].join()
  let shape = geometry.get(key)
  if (!shape) {
    shape = isHat(id) ? hatModel(id).geometry.rotateY(2.26) : isGear(id) ? gearShape(id, slot, plainCanvas) : folded(id, slot)
    const size = whole ? 1 : isHat(id) ? .79 : small[id] ?? 1
    if (size !== 1) shape.scale(size, size, size)
    shape.computeBoundingBox()
    geometry.set(key, shape)
  }
  return shape
}

// `whole` is for lying about. The hand carries some things smaller.
export function apparelModel(id, slot, whole) {
  const shape = apparelGeometry(id, slot, { whole, plainCanvas: false })
  const item = new T.Mesh(shape, id === 'backpack' ? packPaint() : plain())
  item.position.set(.032 - shape.boundingBox.max.x, -.035, 0)
  item.name = id
  return item
}
