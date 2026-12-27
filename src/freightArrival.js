import * as T from 'three'
import { lidMounts } from './binLids.js'
import { carbonInk } from './carbonInk.js'
import { merge, part, plain } from './foodParts.js'
import { story } from './gameMode.js'

// Millimetres. The bottom of the box sits flat on the hinge cover.
const box = (x, y, z, w, h, d, colour) => part(new T.BoxGeometry(w, h, d), colour).translate(x, y, z)
const ink = 0x263c4a, red = 0x9c3926, tape = 0xfff0bd
function parcel() {
  const pieces = [
    box(0, 1, 0, 52, 2, 40, 0x705240),
    box(0, 16, 19, 52, 28, 2, 0xdcad6d),
    box(0, 16, -19, 52, 28, 2, 0xbd804c),
    box(-17, 15, 20, 6, 30, 1, tape),
    box(-2, 12, 20, 19, 17, 1, tape),
    carbonInk('moon').scale(.24, .24, .6).translate(-2, 12, 21),
    box(0, 36, 0, 33, 5, 32, 0x98b9a3),
    box(0, 32, 0, 31, 3, 29, ink),
    box(0, 57, -13, 34, 32, 5, 0x628d87),
    box(0, 66, -10, 32, 3, 1.5, tape),
    box(0, 39, 5, 24, 1.6, 5, red).rotateY(.18),
  ]
  for (const side of [-1, 1]) {
    pieces.push(
      box(25 * side, 16, 0, 2, 28, 36, 0xc88f57),
      box(0, 0, 0, 7, 1.6, 36, 0xefd094).rotateZ(.62 * side).translate(28 * side, 32, 0),
      box(0, 0, 0, 50, 1.6, 7, 0xf8da98).rotateX(.58 * side).translate(0, 28.5, 22 * side),
      box(13 * side, 17, 12, 3, 30, 3, ink),
      box(13 * side, 36, -13, 3, 68, 3, ink),
      box(5 * side, 53, -10, 2, 13, 1.5, 0x305457))
  }
  // Punched luggage tag and the little red return arrow.
  const tag = merge([
    box(0, 0, 0, 14, 19, 1.5, 0xf4c75a),
    part(new T.CircleGeometry(1.6, 8), ink).translate(0, 6, 1),
    box(0, -2, 1, 10, 2, 1, red),
    ...[-1, 1].map(dir => box(0, 0, 0, 6, 2, 1, red).rotateZ(dir * .72).translate(-3, -2 + dir * 2, 1)),
  ])
  pieces.push(box(17, 23, 21, 1.2, 11, 1.2, ink), tag.rotateZ(-.24).translate(15.5, 13, 22))
  return merge(pieces).scale(.001, .001, .001)
}

export function freightArrivalView(scene, reduced) {
  let last, mount, item, start
  return (s, time) => {
    const next = s.passenger, fresh = next !== last
    if (fresh) {
      last = next
      mount = next?.id === 'freight' && lidMounts(scene)?.find(lid => lid.key === next.source)
      start = time
    }
    if (!fresh && !mount) return
    const age = Math.max(0, time - start)
    if (!mount || !story() || s.mode !== 'walk' || next.left <= 0 || age >= 3 ||
        (s.x - mount.x) ** 2 + (s.z - mount.z) ** 2 > 8 ** 2) {
      item?.removeFromParent()
      mount = null
      return
    }
    if (fresh) {
      if (!item) {
        item = new T.Mesh(parcel(), plain())
        item.name = 'freight arrival'
        item.raycast = () => {}
      }
      // The right end leaves the raised reply and pencil unobstructed.
      item.position.set(.092, .0165, .006).applyMatrix4(mount.pose)
      item.quaternion.setFromRotationMatrix(mount.pose)
      if (!item.parent) scene.add(item)
    }
    if (reduced) return
    const size = 1 - T.MathUtils.smoothstep(age, 2.3, 3)
    const spring = 1 - .16 * Math.cos(18 * age) * Math.exp(-6 * age)
    item.scale.set(size, size * spring, size)
  }
}
