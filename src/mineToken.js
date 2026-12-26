import * as T from 'three'
import { flatDepth, flatStep, furniture } from './flatPlan.js'
import { gloss, merge, part } from './foodParts.js'
import { story } from './gameMode.js'
import { halfWidth, rise, stairBay, stairLocal, stairPoint } from './stairPlan.js'
import { inStudy } from './television.js'

// In the gap between the white lamp and the plate, just in from the edge.
const across = 4.08, depth = -3.635
const [x, z] = stairPoint(halfWidth + across, -flatDepth - depth)
const floor = stairBay.sill + flatStep * rise
export const mineToken = { x, y: floor + .79, z }
const waiting = s => story() && !s.hasToken && inStudy(s)

export function tokenTarget(s, eye, offBy) {
  if (!waiting(s) || s.target || s.seat || s.ride || s.jump || s.wave || s.swimming ||
    s.onShoulders || s.hold || s.cast || s.binoculars || s.climb) return
  const [u, w] = stairLocal(s.x, s.z), d = -w - flatDepth
  if (d <= furniture.desk[3]) return
  const y = eye(), distance = Math.hypot(s.x - x, y - mineToken.y, s.z - z)
  if (distance > 1.9 || y <= mineToken.y) return
  // From the printer side the chair back can hide the token.
  const [left, back, right, front] = furniture.chair
  const t = ((front + back) / 2 + .225 - depth) / (d - depth)
  const atChair = across + t * (u - halfWidth - across)
  if (t < 1 && Math.abs(atChair - (left + right) / 2) < .235 && mineToken.y + t * (y - mineToken.y) < floor + 1.12) return
  const off = offBy(mineToken)
  if (off < .05 + Math.atan2(.115, distance)) return { kind: 'token', what: mineToken, at: mineToken, off }
}

// Millimetres, face up. The hole goes right through the brass check.
function tokenModel() {
  const blank = new T.Shape()
  blank.moveTo(-46, 27).lineTo(-20, 51).lineTo(20, 51).lineTo(46, 27)
    .lineTo(46, -30).lineTo(25, -51).lineTo(-25, -51).lineTo(-46, -30).closePath()
  const hole = new T.Path()
  hole.absarc(0, 34, 9, 0, Math.PI * 2)
  blank.holes.push(hole)
  const brass = new T.ExtrudeGeometry(blank, { depth: 6, bevelThickness: 1.5, bevelSize: 2, bevelSegments: 1, curveSegments: 8 })
  const bar = (w, h, d, color) => part(new T.BoxGeometry(w, h, d), color)
  const ink = 0x553018
  const tag = [part(brass, (x, y, z) => z < 6 ? 0x935126 : z === 6 ? 0xffe5a5 : 0xe9ae53)]
  for (const side of [-1, 1]) {
    tag.push(bar(6, 54, 1, ink).rotateZ(.89 * side).translate(0, 1, 8),
      bar(26, 10, 1, ink).rotateZ(.89 * side).translate(-21 * side, 18, 8.1))
  }
  // The same shift number as on the punched tag in the inventory.
  for (const line of [
    [[-24, 7], [-16, 7], [-21, -7]], [[-12, 0], [-5, 0]],
    [[0, 7], [8, 7], [8, 0], [0, 0], [0, -7], [8, -7]],
    [[14, 7], [22, 7], [22, -7], [14, -7], [14, 7]],
  ]) for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1], [u, v] = line[i]
    tag.push(bar(Math.hypot(u - a, v - b) + 2, 2.5, 1, ink)
      .rotateZ(Math.atan2(v - b, u - a)).translate((a + u) / 2, (b + v) / 2 - 32, 8))
  }
  // The stamped face is all that shows above the folded time slip.
  const slip = [bar(169, 125, 1, 0xe9dfc6)]
  for (let row = 0; row < 7; row++) {
    const width = row === 0 ? 138 : 114 - (row % 3) * 19
    slip.push(bar(width, row === 0 ? 6 : 2, .4, 0x584d40).translate(width / 2 - 69, 46 - row * 12, .7))
  }
  for (let i = 0; i < 17; i++) slip.push(bar(i % 3 + 1, 17, .4, 0x613528).translate(8 + 4 * i, -38, .7))
  const body = merge([merge(tag).rotateZ(.18).translate(-8, 0, 2), merge(slip).rotateZ(-.17).translate(9, 2, -1)])
  const model = new T.Mesh(body, gloss())
  model.scale.setScalar(.001)
  model.position.set(x, floor + .7805, z)
  model.rotation.set(-Math.PI / 2, Math.PI - stairBay.angle, 0, 'YXZ')
  return model
}

export function tokenView(scene) {
  let model
  return s => {
    const visible = waiting(s)
    if (visible && !model) scene.add(model = tokenModel())
    if (model) model.visible = visible
  }
}
