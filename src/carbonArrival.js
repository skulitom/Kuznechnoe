import * as T from 'three'
import { merge, part, plain } from './foodParts.js'
import { story } from './gameMode.js'

// Millimetres. The middle panel is twice the width of either folding wing.
const ink = 0x203c6b
const stroke = (x, y, u, v, width, colour, depth = .45) =>
  part(new T.PlaneGeometry(Math.hypot(u - x, v - y), width), colour)
    .rotateZ(Math.atan2(v - y, u - x)).translate((x + u) / 2, (y + v) / 2, depth)

function panel(parts) {
  const mesh = new T.Mesh(merge(parts), plain())
  mesh.raycast = () => {}
  return mesh
}

function wing(side, paper, rule, clip) {
  const edge = new T.Shape().moveTo(0, -46).lineTo(side * 42, -46).lineTo(side * 42, 46).lineTo(0, 46).closePath()
  for (let y = -36; y <= 36; y += 12) edge.holes.push(new T.Path().absarc(side * 37, y, 2.7, 0, Math.PI * 2, true))
  const parts = [
    part(new T.ShapeGeometry(edge, 5), paper),
    stroke(side * 31, -46, side * 31, 46, .9, rule),
    stroke(0, -27, side * 30, -30, 1.8, rule),
    stroke(0, 17, side * 30, 21, 1.8, rule),
  ]
  if (side < 0) {
    // The headframe from the map, with the skip hanging from its jib.
    for (const [x, y, u, v] of [[-28, -19, -22, 18], [-9, -19, -16, 18], [-25, 8, -11, -16],
      [-14, 8, -26, -16], [-26, -18, -10, -18], [-27, 17, -3, 17], [-4, 17, -4, 3]])
      parts.push(stroke(x, y, u, v, 2.6, ink, .85))
    parts.push(stroke(-8, 1, 0, 1, 8, ink, .85))
    if (clip) {
      const wire = [[-11, 30, -5], [-11, 45, -5], [-11, 48, -2], [-11, 45, 2],
        [-11, 30, 2], [-15, 27, 2], [-19, 30, 2], [-19, 43, 2], [-16, 44, 2], [-15, 33, 2]]
      parts.push(part(new T.TubeGeometry(new T.CatmullRomCurve3(wire.map(v => new T.Vector3(...v))), 30, 1.45, 6), 0xd5843c))
    }
  } else {
    const pine = new T.Shape().moveTo(15, 17).lineTo(5, 0).lineTo(10, 0).lineTo(2, -13)
      .lineTo(28, -13).lineTo(20, 0).lineTo(25, 0).closePath()
    parts.push(part(new T.ShapeGeometry(pine), ink).translate(0, 0, .85), stroke(15, -13, 15, -21, 4, ink))
  }
  const mesh = panel(parts)
  mesh.position.x = side * 42
  return mesh
}

function sheet(original) {
  const paper = original ? 0xffedbf : 0x93bbdc, rule = original ? 0xbf9463 : 0x526fa3
  const pin = new T.Shape().moveTo(0, -18).bezierCurveTo(-4, -10, -17, 2, -17, 12)
    .absarc(0, 12, 17, Math.PI, 0, true).bezierCurveTo(17, 2, 4, -10, 0, -18)
  pin.holes.push(new T.Path().absarc(0, 12, 6, 0, 2 * Math.PI))
  const face = panel([
    part(new T.PlaneGeometry(84, 92), paper),
    ...[-1, 1].flatMap(side => [
      stroke(side * 41, -46, side * 41, 46, 1, rule),
      stroke(side * 42, -27, 0, -32, 1.8, rule),
      stroke(side * 42, 17, side * 21, 20, 1.8, rule),
      stroke(side * 42, -9, side * 19, -6, 2.4, rule),
      stroke(side * 19, -6, side * 10, 6, 2.4, rule),
    ]),
    part(new T.RingGeometry(11, 15, 24), ink).scale(1, .3, 1).translate(0, -20, .7),
    part(new T.ShapeGeometry(pin), ink).translate(0, 0, .9),
  ])
  const left = wing(-1, paper, rule, original), right = wing(1, paper, rule, false)
  face.add(left, right)
  return { face, left, right }
}

export function carbonArrivalView(scene, camera, reduced) {
  let last, root, sheets, start
  return (s, time) => {
    const ride = s.passenger, fresh = ride !== last
    if (!fresh && !root?.parent) return
    if (fresh) {
      last = ride
      start = time
    }
    if (ride?.id !== 'carbon' || !story() || s.mode !== 'walk' || s.target || !(ride.left > 0) ||
        !Number.isFinite(ride.yaw) || !(Math.hypot(s.x - ride.x, s.z - ride.z) < .18) || time - start >= 1.95) {
      root?.removeFromParent()
      return
    }
    if (fresh) {
      if (!root) {
        root = new T.Group()
        root.name = 'carbon arrival'
        sheets = [sheet(true), sheet(false)]
        root.add(sheets[0].face, sheets[1].face)
      }
      const lens = Math.tan(camera.fov * Math.PI / 360)
      const size = Math.min(1, lens * 1.4, lens * camera.aspect * 1.86)
      root.scale.setScalar(.001 * size)
      root.rotation.y = ride.yaw
      root.position.set(ride.x, camera.position.y - .126 * size, ride.z)
      root.translateZ(-.46)
      if (!root.parent) scene.add(root)
    }
    // The copy slides down out of the clip. Its outer edge bows away
    // first, then the two creases close in succession on each sheet.
    const age = reduced ? 1 : Math.max(0, time - start)
    const ease = (a, b) => T.MathUtils.smoothstep(age, a, b)
    const slide = ease(.04, .35), split = ease(.23, .88), fan = slide * (1 - split)
    for (let i = 0; i < 2; i++) {
      const { face, left, right } = sheets[i], side = i ? 1 : -1
      const delay = .09 * i, fold = ease(1.11 + delay, 1.58 + delay), drop = ease(1.47 + delay, 1.86 + delay)
      face.position.set(side * (5 + 91 * split), -side * (3 + 16 * fan) - 63 * drop, -side * (1.8 + 9 * fan + 13 * split) - 28 * drop)
      face.rotation.set(.16 + .26 * fold + .95 * drop, .11 * side * split, -side * (.05 + .1 * split))
      left.rotation.y = -2.98 * fold
      right.rotation.y = side * .68 * fan + 2.98 * ease(1.22 + delay, 1.67 + delay)
      face.scale.setScalar(1 - drop)
    }
  }
}
