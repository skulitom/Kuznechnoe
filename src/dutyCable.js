import * as T from 'three'
import { merge, part, plain } from './foodParts.js'
import { story } from './gameMode.js'
import { angle, entry, inner, level, powerHouse, shell } from './powerHousePlan.js'
import { powerEntry, powerPoint } from './substationPlan.js'
import { brass, enamel, iron } from './strandFinish.js'

const jacket = 0xb34229, green = 0x315850
const box = (x, y, z, w, h, d, colour) => part(new T.BoxGeometry(w, h, d), colour).translate(x, y, z)
const pin = (z, r, h, colour) => part(new T.CylinderGeometry(r, r, h, 8), colour)
  .rotateX(Math.PI / 2).translate(0, 0, z)

// A cream Bakelite handset, as seen on the back of the folded postmark.
function handset() {
  const phone = new T.Shape().moveTo(-146, -42).lineTo(-141, 8)
    .quadraticCurveTo(-135, 61, 0, 57).quadraticCurveTo(135, 61, 141, 8)
    .lineTo(146, -42).lineTo(75, -42).lineTo(68, 4).quadraticCurveTo(0, 22, -68, 4)
    .lineTo(-75, -42).closePath()
  return merge([
    box(0, 0, 17, 454, 232, 34, iron), box(0, 0, 36, 440, 218, 8, enamel),
    box(0, 0, 41, 422, 200, 6, green),
    part(new T.ShapeGeometry(phone, 5), enamel).translate(0, 4, 48),
    ...[-1, 1].flatMap(side => [
      box(side * 111, -44, 47, 78, 13, 7, enamel),
      pin(47, 10, 10, brass).translate(side * 187, 0, 0),
    ]),
  ]).scale(.001, .001, .001)
}

// Furnish the two door heads with the meter, under the house lights.
export function dutyHandsets() {
  const sign = handset().rotateY(Math.PI / 2)
  return merge([inner[0], inner[6]].map(wall =>
    sign.clone().translate(wall.right, wall.top + .22, -(wall.gap[0] + wall.gap[1]) / 2)))
}

function cable(floor) {
  const gate = powerPoint(0, 0), base = floor(...gate) + .065
  const { right } = shell
  const at = (p, y) => new T.Vector3(p[0], y, p[1])
  const fence = (u, h, w) => at(powerPoint(u, w), base + h)
  const end = (d, h, out = .108) => at(powerHouse.point(right + out, d), level + h)
  const front = (x, h, out = .108) => at(powerHouse.point(x, -out), level + h)
  const facing = -angle, side = facing + Math.PI / 2, outside = -powerEntry.angle
  const sign = handset(), insulator = merge([
    pin(.034, .021, .068, iron), pin(.046, .053, .017, enamel),
    pin(.075, .034, .049, enamel), pin(.094, .046, .013, enamel),
  ])
  const parts = []
  function fit(model, p, turn) {
    parts.push(model.clone().rotateY(turn).translate(p.x, p.y, p.z))
  }
  // The call button and the first clip share a post. Keep the cable
  // above the moving gate, then round the covered pair of doors.
  const u = powerEntry.buttonX
  fit(sign, fence(u, 1.97, .087), outside)
  fit(box(0, 0, .05, .443, .22, .1, iron), end(6.15, 1.56, 0), side)
  fit(sign, end(6.15, 1.56, .1), side)
  fit(sign, front(entry.x + 1.21, 1.56, 0), facing)
  const line = [fence(u, 1.62, .152), fence(u, 1.96, .106), fence(u, 1.96, -.161),
    fence(u, 2.38, -.161), fence(u + .15, 2.48, -.161), fence(.75, 2.48, -.161),
    fence(2.56, 2.48, -.161), end(14.04, base + 2.48 - level)]
  function clip(place, t, height, turn) {
    fit(insulator, place(t, height, 0), turn)
    line.push(place(t, height))
  }
  for (const d of [13.4, 11, 8.8, 6.65, 5.64, 4.75]) clip(end, d, 1.56, side)
  line.push(end(4.65, 1.66), end(4.65, 2.85))
  for (const d of [4.52, 3.35, 2.15, .96]) clip(end, d, 2.91, side)
  line.push(end(.81, 2.85), end(.81, 1.68))
  clip(end, .68, 1.56, side)
  line.push(end(.03, 1.56), front(right - .03, 1.56))
  // Drop beneath the two milky panes; the sill projects 155 mm.
  for (const x of [31.12, 28.6, 26, 23.4, 20.8, 18.2, 15.85]) clip(front, x, 1.56, facing)
  line.push(front(15.7, 1.42), front(15.7, .76))
  for (const x of [15.56, 13.05, 10.3]) clip(front, x, .64, facing)
  line.push(front(10.16, .76), front(10.16, 1.42))
  clip(front, 10.03, 1.56, facing)
  line.push(front(9.27, 1.56), front(9.13, 1.56, .023), front(8.91, 1.56, .023))
  const wire = new T.CatmullRomCurve3(line, false, 'centripetal')
  parts.push(part(new T.TubeGeometry(wire, 260, .022, 6), jacket))
  const mesh = new T.Mesh(merge(parts), plain())
  mesh.name = 'duty telephone cable'
  mesh.raycast = () => {}
  return mesh
}

export function dutyCableView(scene, floor) {
  let wire
  return s => {
    const near = s.mode === 'walk' && story() && Math.abs(s.x - 475) < 76 && Math.abs(s.z + 108) < 61
    if (near && !wire) scene.add(wire = cable(floor))
    if (wire) wire.visible = near
  }
}
