import * as T from 'three'
import { merge, part, plain } from './foodParts.js'
import { paperCut, paperStock, printerSheet } from './paperStock.js'
import { inkSheet } from './paperPrint.js'

export { paperCut }

// The printer's leading edge is at z = 0. In the hand, the same sheet
// stands upright with its right edge just past the thumb.
function grip(id) {
  const [w, h] = paperStock(id)
  const right = w === 168 ? 28 : 23
  const below = id === 'reply' ? 96 : w === 168 ? 72 : paperCut(id) === 'strip' ? 28 : h * .36
  return new T.Matrix4().makeRotationFromEuler(new T.Euler(Math.PI / 2, 0, Math.PI, 'ZXY'))
    .setPosition((right - w / 2) / 1000, -below / 1000, 0)
}

export function paperOrigin(tray, tilt, feed, id = 'fax') {
  const pose = new T.Matrix4().makeRotationFromEuler(tilt).setPosition(tray.x, tray.y, tray.z)
    .multiply(new T.Matrix4().makeTranslation(0, 0, -feed)).multiply(grip(id).invert())
  const { x, y, z, w } = new T.Quaternion().setFromRotationMatrix(pose)
  return { ...new T.Vector3().setFromMatrixPosition(pose), rotation: { x, y, z, w } }
}

// Non-printing surfaces sample a white swatch outside the artwork. That
// keeps the cut edge, backing sheet and fold in the same draw as the ink.
function unprinted(shape, colour) {
  const geometry = part(shape, colour)
  geometry.attributes.uv.array.fill(0)
  return geometry
}

function foldedReply() {
  const stock = new T.Shape().moveTo(-.024, 0).lineTo(.084, 0).lineTo(.084, .188)
    .lineTo(-.084, .188).lineTo(-.084, .06).closePath()
  const front = part(new T.ShapeGeometry(stock).rotateX(Math.PI / 2)).translate(0, .0005, 0)
  const { position, uv } = front.attributes
  for (let i = 0; i < position.count; i++) uv.setXY(i, .5 - position.getX(i) / .168, position.getZ(i) / .188)
  const flap = new T.BufferGeometry()
  flap.setAttribute('position', new T.Float32BufferAttribute([
    -.084, .0005, .06, -.024, .0005, 0, -.037, .035, .047,
  ], 3))
  flap.computeVertexNormals()
  return merge([
    unprinted(new T.BoxGeometry(.168, .001, .188), 0xa0c9cb).translate(-.012, -.0017, .082),
    front,
    unprinted(new T.BoxGeometry(.046, .001, .009), 0xb87730).rotateY(Math.PI / 4).translate(-.061, -.0005, .022),
    unprinted(new T.BoxGeometry(.042, .0004, .003), 0xffe29a).rotateY(Math.PI / 4).translate(-.062, .0001, .021),
    unprinted(flap, (x, y) => y > .01 ? 0xfff8e3 : 0xbf9861),
  ])
}

export function paperShape(page) {
  const id = printerSheet(page), cut = paperCut(id)
  if (id === 'reply') return foldedReply()
  const [w, h, colour] = paperStock(id)
  const thick = cut === 'envelope' || cut === 'tag' ? 1.6 : .7
  const stock = new T.BoxGeometry(w, h, thick, 12, 12)
  stock.clearGroups()
  const { position, normal, uv } = stock.attributes
  const tint = new T.Color(colour), colors = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i)
    const side = Math.sign(x), edge = Math.abs(x)
    // Clipped label shoulders, punched ticket ends and a torn selvage.
    if (cut === 'tag' && y > h / 2 - 16)
      position.setX(i, x - side * Math.max(0, edge + y - (w + h) / 2 + 16))
    if (cut === 'ticket' && edge === w / 2 && !y) position.setX(i, x - side * 6)
    if (cut === 'strip' && x === -w / 2) position.setX(i, x + 1.2 + 1.2 * Math.cos(y * 4))
    if (cut === 'receipt' && y === -h / 2) position.setY(i, y + (Math.round(12 * x / w) & 1) * 2)
    if (normal.getZ(i) > 0) colors.fill(1, i * 3, i * 3 + 3)
    else {
      uv.setXY(i, 0, 0)
      tint.toArray(colors, i * 3)
    }
  }
  stock.setAttribute('color', new T.BufferAttribute(colors, 3))
  return stock.translate(0, h / 2, 0).scale(.001, .001, .001).rotateZ(Math.PI).rotateX(-Math.PI / 2)
}

// One reusable canvas per fitted grip. A new strip can share its glove
// with the previous one while keeping its own printing.
export function printSheet(mesh, id, s, tray = false) {
  if (!mesh.material.map) {
    const map = new T.CanvasTexture(document.createElement('canvas'))
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    mesh.material = new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide, userData: { late: true } })
  }
  const { map } = mesh.material
  // The printer reuses its mesh for different dimensions. Release the
  // previous GPU storage before changing the size of that texture.
  if (tray && mesh.userData.paper && paperCut(mesh.userData.paper) !== paperCut(id)) map.dispose()
  inkSheet(map.image, id, s, tray)
  map.needsUpdate = true
  mesh.userData.paper = id
  mesh.userData.mark = s.claimMark
  if (id === 'fax') mesh.userData.pinnedDate = s.pinnedDate
}

// Keep the pinch area still. The free edge bows as it clears the roller,
// then yields a little to the weight of the page.
function bend(sheet, id) {
  const { position } = sheet.attributes
  const [width, height] = paperStock(id), cut = paperCut(id)
  const stiff = cut === 'ticket' || cut === 'tag' || cut === 'envelope'
  const depth = new Float32Array(position.count), curl = new Float32Array(position.count)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) * 1000, y = position.getY(i) * 1000
    const top = Math.max(0, y - 18) / height, left = Math.max(0, -x - 36) / width
    depth[i] = position.getZ(i)
    curl[i] = (stiff ? .22 : 1) * (.013 * left ** 2 - .042 * top ** 2 - .011 * top * left)
  }
  let last
  return amount => {
    // Breathing can move the corner by less than a pixel for many frames.
    amount = Math.round(amount * 64) / 64
    if (amount === last) return
    last = amount
    for (let i = 0; i < position.count; i++) position.setZ(i, depth[i] + curl[i] * amount)
    position.needsUpdate = true
    sheet.computeVertexNormals()
  }
}

export function paperModel(id = 'fax', s = {}) {
  const sheet = paperShape(id).applyMatrix4(grip(id))
  const mesh = new T.Mesh(sheet, plain())
  printSheet(mesh, id, s)
  if (id !== 'reply') {
    mesh.userData.bend = bend(sheet, id)
    mesh.userData.bend(1)
  }
  return mesh
}
