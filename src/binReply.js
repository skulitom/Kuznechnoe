import * as T from 'three'
import { lidMounts } from './binLids.js'
import { carbonInk } from './carbonInk.js'
import { marks } from './claimPlan.js'
import { merge, part, plain } from './foodParts.js'
import { story } from './gameMode.js'

// Millimetres from the little hinge. Both sides take a carbon impression.
function ticket(mark, parcel, chair = false) {
  const stock = new T.Shape().moveTo(-95, 0).lineTo(95, 0).lineTo(95, 101)
    .lineTo(77, 119).lineTo(-95, 119).closePath()
  for (const x of [-82, 82]) for (let j = 0; j < 5; j++)
    stock.holes.push(new T.Path().absarc(x, 18 + j * 18, 3.6, 0, Math.PI * 2))
  const parts = [part(new T.ExtrudeGeometry(stock, { depth: 1.7, bevelEnabled: false, curveSegments: 4 }), chair ? 0xc0e0df : 0xffedc2)]
  const blue = 0x304775, red = 0xab3c29
  for (const [side, z] of [[1, 2.1], [-1, -.4]]) {
    const line = (x, y, w, h, color, relief = 0) =>
      parts.push(part(new T.BoxGeometry(w, h, .5), color).translate(side * x, y, z + side * relief))
    line(0, 108, 132, 7, parcel ? red : blue)
    line(0, 15, 132, 2, blue)
    if (marks.includes(mark)) parts.push(carbonInk(mark).scale(1.2 * side, 1.2, 1).translate(-33 * side, 62, z))
    if (chair) {
      line(18, 62, 6, 62, blue)
      line(36, 82, 36, 20, 0xa8723c)
      line(36, 82, 36, 4, red, .4)
      line(39, 54, 50, 9, blue)
      line(59, 41, 6, 23, blue)
      line(19, 28, 23, 4, red)
      line(58, 28, 23, 4, red)
    } else if (parcel) {
      line(37, 58, 52, 43, 0xb8733e)
      line(37, 79, 57, 9, 0xe2ab62, .24)
      line(37, 56, 53, 5, red, .35)
      line(37, 60, 6, 48, red, .55)
    } else {
      for (let i = 0; i < 3; i++) line(33 - i * 3, 84 - 10 * i, 58 - i * 6, 3, blue)
      for (let i = 0; i < 11; i++) line(6 + i * 5, 42, 1.5 + i % 3, 19, red)
    }
  }
  return merge(parts).scale(.001, .001, .001).translate(-.009, .014, -.012)
}

// The paper travels with the actual cover, including the raised railway
// platform. Copies are local to a walker, just like the contents of the bin.
export function binReplyView(scene, reduced) {
  const copies = [], tilt = new T.Matrix4()
  let shape, fare, lastMark, lastParcel, from, x, z, animated, boarding
  return s => {
    const active = s.mode === 'walk' && story()
    const source = active && s.replyFrom, ride = active && s.benchFare === 'held'
    if (!source && !ride) {
      if (from || boarding) for (const copy of copies) copy.visible = false
      from = boarding = undefined
      return
    }
    const parcel = s.claimStage !== 'posted', mark = s.claimMark
    const moving = !reduced && !!s.knock
    if (!moving && !animated && source === from && ride === boarding && parcel === lastParcel && mark === lastMark &&
        Math.abs(x - s.x) < 2 && Math.abs(z - s.z) < 2) return
    x = s.x
    z = s.z
    boarding = ride
    from = source
    if (lastMark !== mark || lastParcel !== parcel) {
      shape?.dispose()
      fare?.dispose()
      shape = fare = undefined
      lastMark = mark
      lastParcel = parcel
    }
    animated = moving
    const age = moving ? s.knock.age : 1
    const lift = T.MathUtils.smoothstep(age, .12, .32) * .44 + T.MathUtils.smoothstep(age, .34, .62) * .56
    tilt.makeRotationX(-1.49 + lift * 1.14 + .2 * Math.sin(age * 33) * lift * (1 - age))
    let n = 0
    for (const mount of lidMounts(scene) ?? []) {
      if ((x - mount.x) ** 2 + (z - mount.z) ** 2 > 18 ** 2) continue
      // A delivery takes precedence on its own lid. The other lids still
      // show the ticket, including the bin that sent the parcel.
      const delivery = source && mount.key !== source
      if (!delivery && !ride) continue
      const paper = delivery ? (shape ??= ticket(mark, parcel)) : (fare ??= ticket(mark, false, true))
      if (!copies[n]) {
        const sheet = new T.Mesh(paper, plain())
        sheet.name = 'bin reply'
        sheet.matrixAutoUpdate = false
        copies.push(sheet)
        scene.add(sheet)
      }
      const copy = copies[n++]
      copy.geometry = paper
      copy.visible = true
      copy.matrix.multiplyMatrices(mount.pose, tilt)
      copy.matrixWorldNeedsUpdate = true
    }
    for (; n < copies.length; n++) copies[n].visible = false
  }
}
