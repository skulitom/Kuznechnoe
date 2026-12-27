import * as T from 'three'
import { carbonInk } from './carbonInk.js'
import { marks } from './claimPlan.js'
import { gloss, merge, part } from './foodParts.js'

// Millimetres, face up. The inset border follows the rounded corners.
function outline(inset) {
  const x = 40 - inset, y = 51 - inset
  return new T.Shape().moveTo(-28, y).lineTo(28, y).quadraticCurveTo(x, y, x, 39)
    .lineTo(x, -39).quadraticCurveTo(x, -y, 28, -y).lineTo(-28, -y)
    .quadraticCurveTo(-x, -y, -x, -39).lineTo(-x, 39).quadraticCurveTo(-x, y, -28, y)
}

export function luggageCheck(mark) {
  const blank = outline(0), edge = outline(4), ink = 0x623d1c
  blank.holes.push(new T.Path().absarc(0, 35, 6.5, 0, Math.PI * 2))
  edge.holes.push(outline(5.2))
  const body = new T.ExtrudeGeometry(blank, { depth: 3, bevelThickness: .8, bevelSize: 1, bevelSegments: 1, curveSegments: 6 })
  const bits = [
    part(body, (x, y, z) => z < 0 ? 0x6e421f : z <= 3 ? 0xa26d39 : x - y * .2 < 0 ? 0xffdf8e : 0xd5a250),
    part(new T.ShapeGeometry(edge, 6).translate(0, 0, 4), 0x98642e),
    part(new T.RingGeometry(7.5, 9, 20).translate(0, 35, 4), ink),
  ]
  function stroke(points, width = 2.6) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1], [u, v] = points[i]
      bits.push(part(new T.BoxGeometry(Math.hypot(u - x, v - y) + width, width, .6), ink)
        .rotateZ(Math.atan2(v - y, u - x)).translate((x + u) / 2, (y + v) / 2, 4.2))
    }
  }
  stroke([[-23, -27], [-14, -27], [-20, -40]])
  stroke([[-10, -33], [-5, -33]])
  stroke([[0, -27], [8, -27], [8, -33], [0, -33], [0, -40], [8, -40]])
  stroke([[14, -27], [22, -27], [22, -40], [14, -40], [14, -27]])
  if (marks.includes(mark)) bits.push(carbonInk(mark).scale(.74, .74, 1).translate(0, 0, 4.2))
  else {
    stroke([[-18, -13], [-18, 13], [-2, -13], [-2, 13]], 4)
    stroke([[6, -4], [18, -4]])
    bits.push(part(new T.RingGeometry(4.5, 7.5, 16).translate(12, 7, 4.2), ink))
  }
  return merge(bits).scale(.001, .001, .001)
}

// Riveted through the eyelet to the right strap, above both the buckle
// and the receiver. Keep the same slight tilt as the weight pulls down.
export function packTag(mark) {
  const tag = new T.Mesh(luggageCheck(mark), gloss())
  tag.name = 'luggageTag'
  tag.rotation.z = -.09
  tag.position.set(.096, .455, .333)
  const rivet = merge([
    part(new T.CylinderGeometry(.005, .005, .017, 16).rotateX(Math.PI / 2).translate(0, .035, -.003), 0x8c612e),
    part(new T.SphereGeometry(.008, 16, 10).scale(1, 1, .39).translate(0, .035, .005), 0xd4aa66),
  ])
  tag.add(new T.Mesh(rivet, gloss()))
  return tag
}

// Project the stamped face, not the strap behind it. Use percentages so
// CSS can follow the frame even when the worker caps the bitmap size.
export function tagRect(tag, camera) {
  if (!tag) return null
  const facing = new T.Vector3(0, 0, 1).transformDirection(tag.matrixWorld).transformDirection(camera.matrixWorldInverse)
  if (facing.z < .8) return null
  const bounds = new T.Box2(), corner = new T.Vector3()
  for (const x of [-.04, .04]) for (const y of [-.051, .051]) {
    corner.set(x, y, .004).applyMatrix4(tag.matrixWorld).project(camera)
    if (Math.abs(corner.x) > 1 || Math.abs(corner.y) > 1 || Math.abs(corner.z) > 1) return null
    bounds.expandByPoint(corner)
  }
  const { min, max } = bounds
  return { left: (1 + min.x) * 50, top: (1 - max.y) * 50, width: (max.x - min.x) * 50, height: (max.y - min.y) * 50 }
}
