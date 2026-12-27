import * as T from 'three'
import { carbonDoors, carbonReady, onCarbonSide } from './carbonDoor.js'
import { carbonStock, impression, timeStamp, tokenPrint } from './deskCarbon.js'
import { merge, part, plain } from './foodParts.js'
import { late } from './liquid.js'

// Millimetres from the centre of the tag, +Z out into the room.
const box = (x, y, z, w, h, d, color) => part(new T.BoxGeometry(w, h, d), color).translate(x, y, z)
const disc = (x, y, z, r, color) => part(new T.CircleGeometry(r, 16), color).translate(x, y, z)
const cord = points => part(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))),
  24, 1.35, 6), 0xc9a372)

// The same pin and paper on each side. The bottom string is tied around
// the cupboard handle upstairs, caught under a rivet of the hasp outside.
function fittings(hall) {
  const pin = 0xb77a36
  return merge([
    box(0, 10, -7, 181, 116, 2, 0x345764),
    part(new T.CylinderGeometry(4, 4, 22, 12).rotateX(Math.PI / 2), pin).translate(0, 86, -5),
    disc(0, 86, 6.2, 7, pin), disc(-1, 87, 6.4, 5, 0xeac472),
    box(0, 86, 6.7, 7, 1.6, .4, 0x71432a),
    cord([[-80, 55, -6], [-5, 88, 0], [0, 91, 0], [5, 88, 0], [80, 55, -6]]),
    cord(hall
      ? [[84, -40, -6], [88, -90, 6], [69, -143, 24], [65, -160, 11], [62, -182, 34],
        [63, -169, 65], [64, -143, 59], [83, -90, 13], [86, -40, -6]]
      : [[84, -40, -6], [86, -88, 17], [87, -105, 50], [87, -147, 52],
        [76, -158, 51], [64, -147, 52], [67, -105, 50], [81, -88, 18], [85, -40, -6]]),
  ])
}

// A narrow print of the OTHER handle. Keep the tilt of the black padlock
// and the pale double trim of the cupboard even at this scale.
function destination(porch) {
  const pieces = [box(0, 0, 0, 150, 44, 1, 0xffedc2)]
  const strip = (x, y, z, w, h, color) => pieces.push(box(x, y, z, w, h, .4, color))
  if (porch) {
    strip(0, 0, .8, 140, 36, 0x733d32)
    strip(27, 0, 1.3, 5, 36, 0x392521)
    strip(47, 0, 1.3, 6, 36, 0x984f3d)
    strip(19, 8, 1.8, 37, 14, 0xab6147)
    for (const x of [6, 32]) pieces.push(disc(x, 8, 2.2, 2.5, 0xe9dac1))
    strip(21, 1, 2.3, 5, 9, 0x292123)
    pieces.push(box(0, 0, 2.8, 20, 15, .5, 0x252122).rotateZ(.28).translate(22, -7, 0))
    pieces.push(disc(22, -6, 3.2, 1.9, 0xd7aa6b))
    strip(22, -9, 3.4, 2, 5, 0xd7aa6b)
  } else {
    strip(0, 0, .8, 140, 36, 0x9a8c76)
    strip(-7, 0, 1.3, 116, 36, 0xe6e3dd)
    for (const x of [-59, 43]) strip(x, 0, 1.8, 8, 36, 0xfffcf5)
    strip(22, 0, 1.8, 10, 27, 0x96999b)
    strip(10, -2, 2.3, 36, 6, 0xb6ada2)
    strip(8, 1, 2.8, 36, 6, 0x615749)
    strip(8, 3, 3.3, 35, 1, 0x988367)
  }
  return merge(pieces)
}

function rubbing() {
  const { picks, number } = tokenPrint()
  const shape = new T.Shape().moveTo(-48, -5).lineTo(-40, -12).lineTo(40, -12).lineTo(48, -5)
    .lineTo(48, 5).lineTo(40, 12).lineTo(-40, 12).lineTo(-48, 5).closePath()
  shape.holes.push(new T.Path().absarc(-39, 0, 3.2, 0, Math.PI * 2))
  return merge([box(0, -2, -.95, 150, 33, .6, 0x345764), part(new T.ShapeGeometry(shape), 0xe9ae53),
    picks.scale(.34, .34, .4).translate(-21, -1, .5), number.translate(16, 0, .5)])
}

function make(scene, mark, drawing) {
  const root = new T.Group()
  root.name = 'door carbon'
  root.scale.setScalar(.001)
  const sides = carbonDoors.map(({ id }) => {
    const mount = new T.Mesh(fittings(id === 'hall'), plain())
    const picture = new T.Mesh(destination(id === 'hall'), plain())
    mount.add(picture)
    root.add(mount)
    return { mount, picture }
  })
  const sheet = new T.Mesh(carbonStock(), plain())
  const received = timeStamp('05:59'), posted = timeStamp('06:01')
  const paint = new T.MeshLambertMaterial({ userData: late })
  const signature = new T.Mesh(impression(mark, drawing), paint)
  const stamp = new T.Mesh(received, paint)
  signature.position.z = stamp.position.z = 1.2
  sheet.add(signature, stamp)
  const brass = new T.Mesh(rubbing(), plain())
  brass.position.set(0, -49, -5.7)
  root.add(sheet, brass)
  scene.add(root)
  return { root, sides, sheet, signature, stamp, paint, received, posted, brass }
}

// There is one local drawing. A friend's light can expose it too, but
// nothing about the drawing itself has to travel over the connection.
export function carbonDoorView(scene, reduced) {
  let paper, lastMark
  return s => {
    const side = s.mode === 'walk' ? carbonDoors.findIndex(door =>
      (s.x - door.at.x) ** 2 + (s.z - door.at.z) ** 2 < 12 ** 2 && onCarbonSide(door, s)) : -1
    if (side < 0 || !carbonReady(s)) {
      if (paper) paper.root.visible = false
      return
    }
    const { at, yaw, id } = carbonDoors[side], mark = s.claimMark
    if (!paper) paper = make(scene, mark, s.pencil)
    else if (lastMark !== mark) {
      paper.signature.geometry.dispose()
      paper.signature.geometry = impression(mark, s.pencil)
    }
    lastMark = mark
    const { root, sides, sheet, stamp, paint, received, posted, brass } = paper
    root.visible = true
    root.position.copy(at)
    root.rotation.y = yaw
    for (let i = 0; i < sides.length; i++) sides[i].mount.visible = i === side
    const lit = s.carbonDoor === id, age = s.carbonTap?.id === id ? s.carbonTap.age : 1
    const hit = t => t > 0 && t < .28 ? Math.sin(t * Math.PI / .28) * (1 - t / .28) : 0
    const knock = reduced ? 0 : hit(age) + .7 * hit(age - .36)
    const reveal = lit && !s.neural && age < 1 && s.carbonTap.pull !== false
      ? reduced ? 1 : T.MathUtils.smoothstep(age, 0, .16) * (1 - T.MathUtils.smoothstep(age, .77, 1)) : 0
    sheet.rotation.x = -.16 * knock
    sheet.position.set(0, 10 + reveal * 11, 9 * knock)
    stamp.geometry = lit ? posted : received
    paint.color.setHex(lit ? 0xaf3024 : 0x294a81)
    paint.emissive.setHex(lit ? 0x5d1305 : 0x08111c).multiplyScalar(1 + knock)
    const { picture } = sides[side]
    picture.visible = lit
    picture.position.set(0, -64 - 21 * reveal, -4.5)
    brass.visible = reveal > 0
  }
}
