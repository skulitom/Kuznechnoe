import * as T from 'three'
import { carbonStock, impression, timeStamp } from './deskCarbon.js'
import { merge, part, plain } from './foodParts.js'
import { story } from './gameMode.js'
import { replyPoint } from './roomReply.js'
import { stairBay } from './stairPlan.js'
import { inStudy } from './television.js'

const facing = Math.PI - stairBay.angle
const block = (x, y, z, w, h, d, color) => part(new T.BoxGeometry(w, h, d), color).translate(x, y, z)
const disc = (r, tint) => part(new T.CircleGeometry(r, 18), tint)
const ink = 0x25507c

function clip() {
  const card = merge([
    carbonStock(), part(timeStamp('05:58'), ink).translate(-37, -1, 1.5),
    disc(15, 0xb83321).translate(45, 9, 1.8),
    part(new T.RingGeometry(10, 11.8, 20), 0xffdda2).translate(45, 9, 2),
    block(0, 48, 3, 36, 18, 5, 0x20383a), block(0, 60, -39, 28, 4, 89, 0x21393a),
    block(0, 43, -84, 28, 38, 4, 0x20383a), block(0, 86, 2, 26, 3, 3, 0xb2b9b9),
    ...[-1, 1].map(s => block(12 * s, 70, 2, 3, 31, 3, 0xb2b9b9)),
  ])
  const mesh = new T.Mesh(card, plain())
  mesh.name = 'chair reply'
  mesh.rotation.set(-.04, facing, -.06, 'YXZ')
  mesh.scale.setScalar(.001)
  return mesh
}

// The town receives the one thing that actually came off the press.
// The tea stain or the toe prints are ink on the back of the card.
export function roomReplyView(scene) {
  let card, letter, mark
  return s => {
    const reply = s.roomPrint
    const here = !!reply && story() && inStudy(s)
    if (card) card.visible = here
    if (!here) return
    if (!card) scene.add(card = clip())
    card.position.copy(replyPoint(s))
    if (letter !== reply.line) {
      if (mark) {
        card.remove(mark)
        mark.geometry.dispose()
      }
      letter = reply.line
      mark = new T.Mesh(part(impression(null, letter), ink), plain())
      mark.position.z = 1
      card.add(mark)
    }
  }
}
