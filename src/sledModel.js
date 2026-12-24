import * as T from 'three'
import { block, merge, part, plain, speckle } from './foodParts.js'
import { sledHigh, sledLong, sledWide } from './sledPlan.js'

// The sled that every yard had: bright slats screwed onto a frame of bent steel
// tube, with flat runners. It stands on the origin with its nose to -Z.

const blue = 0x3f6fa8, steel = 0x9aa4ab, screw = 0x6b7074
const slats = [0xc8403a, 0xe8b53a, 0x4f9a63, 0xc8403a]
const tube = (points, r, color, bends = 28, sides = 7) => part(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'catmullrom', .4), bends, r, sides), color)
// Where the rope is tied, on the bar between the two horns.
export const knots = [-1, 1].map(s => new T.Vector3(s * .115, .2, -.455))

let whole
export function sledModel() {
  if (whole) return new T.Mesh(whole, plain())
  const w = sledWide / 2 - .02, end = sledLong / 2, list = []
  for (const s of [-1, 1]) {
    // Each runner bends up in front and comes back under the seat.
    list.push(tube([[s * w, .022, end - .02], [s * w, .022, .2], [s * w, .022, -.1], [s * w, .022, -.29], [s * w, .05, -.4], [s * w, .12, -.452], [s * w, .19, -.45], [s * w, .222, -.39], [s * w, .222, -.3]], .0105, blue, 40))
    list.push(part(new T.BoxGeometry(.021, .012, .74).translate(s * w, .006, .07), steel))
    // Two hoops carry the slats.
    for (const z of [-.19, .27]) list.push(tube([[s * w, .024, z + .05], [s * w, .12, z + .035], [s * w, .205, z], [s * w * .8, .222, z], [0, .222, z]], .0085, blue, 16))
  }
  list.push(tube([[-w, .2, -.455], [0, .2, -.462], [w, .2, -.455]], .0085, blue, 8))
  slats.forEach((color, i) => {
    const x = (i - 1.5) * (sledWide / 4)
    list.push(block(sledWide / 4 - .013, .017, sledLong - .13, speckle(color, 0xf0e4cc, .02), { soft: .005, fine: .045 }).translate(x, sledHigh - .009, .035))
    for (const z of [-.19, .27]) list.push(part(new T.CylinderGeometry(.0062, .0062, .003, 8).translate(x, sledHigh + .001, z), screw))
  })
  whole = merge(list)
  whole.computeBoundingSphere()
  whole.computeBoundingBox()
  return new T.Mesh(whole, plain())
}

// The end of the rope in the fist: a loop, and the part that goes back to the sled.
let loop
export const cordColor = 0xb9a27c
export function cordModel() {
  loop ??= merge([
    tube([[0, .035, 0], [.012, .075, -.012], [.004, .1, -.03], [-.016, .08, -.026], [-.008, .035, -.004]], .0052, cordColor, 24, 6),
    tube([[0, .04, 0], [0, 0, 0], [0, -.05, .004], [.006, -.13, .05], [.012, -.22, .16], [.02, -.32, .34], [.03, -.42, .6]], .0052, cordColor, 24, 6),
  ])
  return new T.Mesh(loop, plain())
}
