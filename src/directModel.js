import * as T from 'three'
import { merge, part } from './foodParts.js'
import { desk, directPhone } from './powerHousePlan.js'

// Millimetres on the desk, facing the chair. The switchboard has supplied
// the shadow of a chair. There is nothing between the bulb and the paper.
const ivory = 0xe5dabc, brass = 0xb17b33, brown = 0x633d27, green = 0x327962
// A waiting call and an answered one look the same on both ends of the line.
export const lineLight = answered => answered ? 0xffdc82 : 0x66ffbf
const block = (x, y, z, w, h, d, tint) => part(new T.BoxGeometry(w, h, d), tint).translate(x, y, z)
const disc = (x, y, z, radius, depth, color) =>
  part(new T.CylinderGeometry(radius, radius, depth, 22), color).translate(x, y, z)
function tube(coords, r, color) {
  const line = new T.CatmullRomCurve3(coords.map(a => new T.Vector3(...a)))
  return part(new T.TubeGeometry(line, coords.length * 2, r, 8), color)
}

function handset() {
  const pieces = [tube([[-98, 82, 15], [-82, 102, 15], [0, 121, 15], [82, 102, 15], [98, 82, 15]], 14, ivory)]
  for (const side of [-1, 1]) {
    const x = side * 98
    pieces.push(disc(x, 83, 15, 25, 25, ivory), disc(x, 70, 15, 24, 4, 0xb9a98b),
      disc(x, 67, 15, 20, 3, 0x675644))
  }
  return merge(pieces)
}

function shade() {
  const parts = [
    tube([[0, 0, 0], [0, 85, 0], [-16, 122, 11], [-4, 157, 53], [1, 154, 68]], 4, brass),
    part(new T.CylinderGeometry(15, 40, 34, 24), green).translate(1, 133, 68),
    disc(1, 115, 68, 41, 4, brass), disc(1, 112, 68, 38, 3, 0xffed9a),
  ]
  return merge(parts)
}

export function chairShadow() {
  const ink = 0x553720
  const patch = disc(0, 0, 0, 100, 1, 0xffda7c).scale(.83, 1, 1)
  const chair = [
    block(0, 1, -29, 72, 1, 34, ink), block(0, 1, 5, 12, 1, 36, ink),
    block(0, 1, 5, 68, 1, 14, ink), block(0, 1, -17, 9, 1, 21, ink),
    block(0, 1, 32, 9, 1, 44, ink), disc(0, 1, 52, 8, 1, ink),
  ]
  for (let i = 0; i < 5; i++) {
    const a = .22 + i * 2 * Math.PI / 5
    chair.push(block(0, 1, 24, 5, 1, 48, ink).rotateY(a).translate(0, 0, 52),
      disc(47 * Math.sin(a), 1, 52 + 47 * Math.cos(a), 6, 1, ink))
  }
  return merge([patch, merge(chair).scale(1, 1, .82).translate(0, 0, -20)])
}

export function directModel(group) {
  const base = new T.Group()
  base.position.set(desk.x - directPhone.u, desk.top, directPhone.v - desk.d)
  base.rotation.y = Math.PI
  base.scale.setScalar(.001)
  group.add(base)
  function add(name, geometry, lit = false) {
    const paint = new T.MeshBasicMaterial({ vertexColors: true })
    if (lit) paint.userData.cabin = true
    const mesh = new T.Mesh(geometry, paint)
    mesh.name = name
    base.add(mesh)
    return mesh
  }
  const paper = merge([block(0, 6, 222, 172, 1.5, 233, 0xffefc5),
    block(0, 7, 112, 171, 1, 10, green), block(0, 7, 331, 171, 1, 4, brown),
    disc(0, 76, 15, 24, 4, brass), disc(0, 56, 64, 20, 10, brown)])
  add('switchboard blank', paper)
  const light = add('ivory pilot', disc(0, 63, 64, 15, 9, 0xffffff), true)
  const handle = add('direct receiver', handset())
  const lamp = add('cradle light', shade())
  lamp.position.set(0, 77, 15)
  const cast = add('absent chair', chairShadow(), true)
  cast.position.set(0, 8, 220)
  const ease = T.MathUtils.smoothstep
  return s => {
    const call = s.direct, t = call?.up ?? 0
    const v = ease(t, 0, .52)
    handle.position.set(-153 * v, 86 * Math.sin(v * Math.PI) - 62 * v + 6 * (call?.shake ?? 0), 127 * v)
    handle.rotation.y = v * Math.PI / 2
    lamp.visible = t > .41
    lamp.scale.y = ease(t, .41, .73)
    cast.visible = t > .65
    cast.scale.setScalar(ease(t, .65, 1))
    light.material.color.setHex(call ? lineLight(call.answered) : s.feederOn ? 0x55a280 : 0x62493c)
    if (call?.shake) light.material.color.multiplyScalar(1 + .35 * call.shake)
  }
}
