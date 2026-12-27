import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { fingers } from './handShape.js'

// The pointer clips to the straight index finger. Its axis follows the
// pointing glove's +Y, with the switch above the back of the finger.
const mounts = new Map()
const finish = new T.MeshLambertMaterial({ vertexColors: true, userData: { held: true } })
function housing(focused) {
  const parts = []
  const paint = (shape, hex) => {
    const color = new T.Color(hex)
    const rgb = new T.BufferAttribute(new Float32Array(shape.attributes.position.count * 3), 3)
    for (let j = 0; j < rgb.count; j++) rgb.setXYZ(j, color.r, color.g, color.b)
    parts.push(shape.setAttribute('color', rgb))
  }
  const black = 0x28313b, brass = 0xeda54d, red = 0xc52726, steel = 0xb5c1c8
  const barrel = (from, to, radius, color, end = radius) =>
    paint(new T.CylinderGeometry(end, radius, to - from, 18).translate(0, (from + to) / 2, .025), color)
  const tab = (y, z, w, h, d, color) => paint(new T.BoxGeometry(w, h, d).translate(0, y, z), color)
  for (const y of [.113, .15]) {
    paint(new T.CylinderGeometry(.0152, .0152, .009, 18, 1, true).translate(0, y, 0), black)
    tab(y, .0145, .013, .009, .006, black)
  }
  barrel(.095, .102, .009, black, .011)
  barrel(.102, .105, .011, brass)
  barrel(.105, .176, .0105, red)
  for (let i = 0; i < 4; i++) barrel(.112 + i * .004, .113 + i * .004, .0108, 0x891e22)
  tab(.144, .035, .010, .021, .003, black)
  tab(.148, .037, .007, .009, .003, brass)
  barrel(.176, .181, .011, brass)
  barrel(.181, .2, .011, black)
  if (focused) {
    barrel(.2, .208, .011, 0x258788, .014)
    barrel(.208, .226, .014, 0x206268)
    barrel(.217, .22, .0145, brass)
    tab(.119, .036, .005, .026, .002, steel)
    tab(.108, .034, .005, .004, .005, steel)
  }
  const nose = focused ? .226 : .2
  barrel(nose, nose + .003, focused ? .014 : .011, steel)
  barrel(nose + .003, nose + .004, .008, black)
  barrel(nose + .004, nose + .005, .0045, 0xff573b)
  return mergeGeometries(parts).translate(fingers[0].at[0], 0, 0)
}

export function laserMount(hand, grade) {
  let mount = hand.userData.laser
  if (grade !== 1 && grade !== 2) {
    if (mount) mount.visible = false
    return
  }
  if (!mounts.has(grade)) mounts.set(grade, housing(grade === 2))
  if (!mount) {
    mount = hand.userData.laser = new T.Mesh(mounts.get(grade), finish)
    hand.add(mount)
  }
  mount.geometry = mounts.get(grade)
  mount.visible = true
}
