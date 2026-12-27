import * as T from 'three'
import { merge, part, plain } from './foodParts.js'

// The leading edge is at the origin. The rest stays inside the printer
// until it passes through the slot, a few lines at a time.
export function paperShape(kind) {
  const copy = kind === 'printer', folded = kind === 'return', fax = kind === 'slip'
  const sheet = []
  if (folded) {
    // The carbon copy sits a little out of register. On the walker's
    // right a turned corner exposes a narrow brass rim between the sheets.
    const stock = new T.Shape().moveTo(-.024, 0).lineTo(.084, 0).lineTo(.084, .188)
      .lineTo(-.084, .188).lineTo(-.084, .06).closePath()
    const flap = new T.BufferGeometry()
    flap.setAttribute('position', new T.Float32BufferAttribute([
      -.084, .0005, .06, -.024, .0005, 0, -.037, .035, .047,
    ], 3))
    flap.computeVertexNormals()
    sheet.push(
      part(new T.BoxGeometry(.168, .001, .188), 0xa0c9cb).translate(-.012, -.0017, .082),
      part(new T.ShapeGeometry(stock).rotateX(Math.PI / 2), 0xf3dda9).translate(0, .0005, 0),
      part(new T.BoxGeometry(.046, .001, .009), 0xb87730).rotateY(Math.PI / 4).translate(-.061, -.0005, .022),
      part(new T.BoxGeometry(.042, .0004, .003), 0xffe29a).rotateY(Math.PI / 4).translate(-.062, .0001, .021),
      part(flap, (x, y) => y > .01 ? 0xfff8e3 : 0xbf9861))
  } else sheet.push(part(new T.BoxGeometry(.168, .001, .188, 1, 1, fax ? 2 : 1), copy ? 0xc8e4df : fax ? 0xf8eed3 : 0xf3dda9).translate(0, 0, .094))
  if (fax) return faxPrint(sheet)
  function ink(x, z, w, h, color = 0x53423b) {
    sheet.push(part(new T.BoxGeometry(w, .0006, h), color).translate(x, .001, z))
  }
  ink(0, .165, .14, .012, copy ? 0x165977 : 0x9f3925)
  if (copy) ink(.045, .026, .04, .022, 0x9f3925)
  for (let i = 0; i < 7; i++) {
    const w = .13 - .014 * (i % 3)
    ink(.069 - w / 2, .143 - i * .013, w, .003)
  }
  for (let i = 0; i < (folded ? 10 : 18); i++) ink(.002 - .004 * i, .026, .001 + i % 3 * .0008, .022)
  return merge(sheet)
}

// Match the silhouette and stamp colours of the close view. Millimetres
// from the leading edge, with positive x on the reader's left.
function faxPrint(sheet) {
  const ink = 0x304961
  function line(x, z, w, h, color = ink, angle = 0) {
    // Long strokes cross the fold. Give them enough vertices to follow it.
    const strip = new T.PlaneGeometry(w, h, 1, Math.ceil(h / 5)).rotateX(-Math.PI / 2).rotateY(angle)
    sheet.push(part(strip.translate(x, 1, z).scale(.001, .001, .001), color))
  }
  line(0, 94, 168, 2, 0xe3d7bb)
  line(0, 156, 90, 6)
  for (const z of [146, 166]) line(0, z, 126, 2)
  line(40, 174, 40, 3)
  line(-46, 174, 30, 3)
  // Open bin, envelope, wheels and the pencil hanging beside it.
  line(6, 134, 62, 3)
  line(36, 129, 3, 12, ink, -.4)
  line(-26, 129, 3, 12, ink, -.4)
  line(6, 122, 76, 6)
  line(37, 98, 3, 48, ink, .17)
  line(-24, 98, 3, 48, ink, -.15)
  line(6, 74, 56, 3)
  line(-44, 94, 6, 49, 0xd08a1b, .23)
  line(11, 105, 30, 2)
  for (const side of [-1, 1]) {
    line(11 + side * 14, 112, 2, 14)
    line(11 + side * 7, 114, 17, 2, ink, -.55 * side)
    line(6 + side * 20, 69, 8, 7)
    for (let z = 6; z < 188; z += 12) line(side * 79, z, 3, 4)
    const color = side > 0 ? 0x356ba2 : 0xb34734, x = side * 34
    for (const sign of [-1, 1]) {
      line(x + sign * 29, 40, 2, 30, color)
      line(x, 40 + sign * 15, 60, 2, color)
    }
    line(x, 45, 44, 6, color)
    line(x, 34, 34, 3, color)
  }
  return merge(sheet)
}

// In the glove, the ink faces the eye and the thumb rests a little
// below the crease on the right edge. Undo this turn for the pickup.
const grip = new T.Matrix4().makeRotationFromEuler(new T.Euler(Math.PI / 2, 0, Math.PI, 'ZXY')).setPosition(-.056, -.072, 0)
export function paperOrigin(tray, tilt, feed) {
  const pose = new T.Matrix4().makeRotationFromEuler(tilt).setPosition(tray.x, tray.y, tray.z)
    .multiply(new T.Matrix4().makeTranslation(0, 0, -feed)).multiply(grip.clone().invert())
  const { x, y, z, w } = new T.Quaternion().setFromRotationMatrix(pose)
  return { ...new T.Vector3().setFromMatrixPosition(pose), rotation: { x, y, z, w } }
}

export function paperModel() {
  const sheet = paperShape('slip'), { position } = sheet.attributes
  // The unsupported half bends back a little, along the centre of the sheet.
  for (let i = 0; i < position.count; i++) {
    const rise = Math.max(0, position.getZ(i) - .094)
    position.setY(i, position.getY(i) - .16 * rise)
  }
  sheet.computeVertexNormals()
  return new T.Mesh(sheet.applyMatrix4(grip), plain())
}
