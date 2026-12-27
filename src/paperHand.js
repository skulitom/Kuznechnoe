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

// Papers of the same cut share a fitted glove, even when their writing differs.
const cuts = {
  fax: 'slip', envelope: 'envelope', duplicate: 'carbon', reply: 'return',
  earnings: 'receipt', mail: 'envelope', receipt: 'receipt', postmarks: 'stamps',
  freight: 'tag', railTicket: 'ticket', luggageTag: 'tag', summitCopy: 'carbon',
  summitPass: 'stamps', workOrder: 'order', rubbing: 'strip', benchTicket: 'ticket',
  meterStrip: 'strip', waybill: 'printer', counterfoil: 'ticket', carbonCopy: 'carbon',
  coupons: 'tag', impressions: 'stamps', calendarLeaf: 'calendar',
}
export const paperCut = id => cuts[id] ?? (id.startsWith('strip') ? 'strip' : 'note')

// Millimetres in the reader's plane, with the right edge just beyond the
// thumb. Merge the ink into the stock so each design draws just once.
function smallPaper(cut) {
  const navy = 0x214364, red = 0xa03828, cream = 0xffefcb
  const [w, h, colour] = {
    envelope: [156, 96, 0xefd7ad], ticket: [144, 80, 0xf4cd89],
    strip: [114, 48, 0xf8ebc4], tag: [76, 126, 0xeabc62],
    calendar: [127, 154, 0xfff2dc], receipt: [100, 168, cream],
    carbon: [148, 103, 0xbcdeda], stamps: [132, 155, 0xd8e8df],
    note: [132, 138, 0xf5ebc7], order: [143, 165, 0xd2dfb4],
  }[cut]
  const parts = [part(new T.BoxGeometry(w, h, 1), colour)]
  const line = (x, y, width, height, ink = navy, angle = 0) =>
    parts.push(part(new T.PlaneGeometry(width, height).rotateZ(angle).translate(x, y, .85), ink))
  const seal = (x, y, radius, ink) =>
    parts.push(part(new T.RingGeometry(radius - 3, radius, 16).translate(x, y, 1), ink))
  if (cut === 'envelope') {
    for (const side of [-1, 1]) line(38 * side, 17, 97, 2, 0xa78356, side * .65)
    seal(0, -10, 14, red)
    line(0, -10, 12, 4, red)
  } else if (cut === 'ticket' || cut === 'strip') {
    line(-9, h / 2 - 10, w - 38, 5, red)
    for (let i = 0; i < 8; i++) line(w / 2 - 18, h * (i - 3.5) / 8, 2, 3)
    if (cut === 'ticket') {
      for (const x of [-48, -4, 7]) seal(x, 1, 5, navy)
      line(-14, -22, 68, 4)
    } else for (let i = 0; i < 7; i++) line(-45 + i * 10, -4, 6, 11)
  } else if (cut === 'calendar') {
    line(0, 56, w, 25, red)
    for (const x of [-40, 40]) seal(x, 57, 6, cream)
    line(-23, -5, 8, 58, red)
    line(-29, 18, 19, 7, red, .5)
    line(25, -5, 8, 58, red)
    line(13, -15, 42, 7, red)
    line(4, 3, 40, 7, red, 1.1)
  } else if (cut === 'tag') {
    seal(0, 43, 10, 0x8f562c)
    line(0, 12, 60, 4, red)
    seal(0, -17, 19, navy)
  } else if (cut === 'stamps') {
    for (const side of [-1, 1]) {
      const ink = side > 0 ? navy : red
      seal(-22, 32 * side, 23, ink)
      for (const y of [-9, 0, 9]) line(23, 32 * side + y, 60, 3, ink, side * .1)
    }
  } else {
    line(0, h / 2 - 16, w - 25, 7, cut === 'order' ? 0x27634b : navy)
    for (let i = 0; i < (cut === 'carbon' ? 3 : 6); i++)
      line(-5 * (i % 3), h / 2 - 34 - i * 12, w - 30 - 10 * (i % 3), 3)
    if (cut === 'note') line(-8, -38, 73, 4, navy, .45)
    else seal(-w / 2 + 28, 24 - h / 2, 15, red)
  }
  return merge(parts).translate(23 - w / 2, cut === 'strip' ? -4 : h * .14, 0).scale(.001, .001, .001)
}

export function paperModel(id = 'fax') {
  const cut = paperCut(id)
  if (!['slip', 'return', 'printer'].includes(cut)) return new T.Mesh(smallPaper(cut), plain())
  const sheet = paperShape(cut), { position } = sheet.attributes
  // The unsupported half bends back a little, along the centre of the sheet.
  if (cut === 'slip') for (let i = 0; i < position.count; i++) {
    const rise = Math.max(0, position.getZ(i) - .094)
    position.setY(i, position.getY(i) - .16 * rise)
  }
  sheet.computeVertexNormals()
  return new T.Mesh(sheet.applyMatrix4(grip), plain())
}
