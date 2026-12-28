import * as T from 'three'
import { part, merge } from './foodParts.js'
import { blue, red, yellow, steel, iron, enamel, brass } from './strandFinish.js'
import { foldRoom, foldInside } from './foldRoomPlan.js'
import { benchPlate } from './benchPlate.js'
import { surveyPlate } from './surveyBox.js'
import { story } from './gameMode.js'
import { scalePoint } from './quarryPath.js'
import { stonesOf, tops } from './summitPlan.js'

const { PI, sin, cos } = Math, tau = PI * 2, sides = [-1, 1]
const ink = 0x242625, concrete = 0xb2aa94, rust = 0x7f5033, green = 0x749184, edge = 0x3e6059
const ivory = 0xf6eed8, nickel = 0xbfc5ba, oak = 0xb67440
const box = (x, y, z, w, h, d, tint, roll = 0) =>
  part(new T.BoxGeometry(w, h, d).rotateZ(roll).translate(x, y, z), tint)
const bead = (x, y, z, r, tint, d = r) =>
  part(new T.SphereGeometry(1, 10, 6).scale(r, r, d).translate(x, y, z), tint)
const hoop = (r, diameter, tint, n = 48) => part(new T.TorusGeometry(r, diameter / 2, 6, n), tint)
const wire = (r, tint, ...path) => part(new T.TubeGeometry(
  new T.CatmullRomCurve3(path.map(p => new T.Vector3(...p))), path.length * 3, r, 6), tint)
function mesh(group, pieces, material, x = 0, y = 0, z = 0) {
  const item = new T.Mesh(merge(pieces), material)
  item.position.set(x, y, z)
  group.add(item)
  return item
}

function cabinet(group, prepare) {
  const outside = new T.MeshLambertMaterial({ vertexColors: true })
  prepare(outside)
  const panels = [
    box(0, 1.52, 2.9, 7, 3.12, .2, concrete),
    box(0, 2.79, -2.9, 2.4, .62, .2, concrete),
    box(0, 3.1, 0, 7.88, .16, 6.88, 0x726c61),
    box(0, 3.17, 0, 7.91, .06, 6.91, steel),
    box(0, 2.545, -3.6, 4, .13, 1.2, steel),
    box(0, .027, -3.27, 2.66, .075, .58, 0x979284),
  ]
  for (let i = -19; i <= 19; i++)
    panels.push(box(i / 10, 2.62, -3.6, .06, .018, 1.18, 0x90948c))
  for (const side of sides) {
    const x = side * 3.4
    panels.push(
      box(x, 1.52, 0, .2, 3.12, 5.61, concrete),
      box(side * 2.35, 1.52, -2.9, 2.3, 3.12, .2, concrete),
      box(side * 3.44, .26, 0, .2, .58, 6.07, 0x78705b),
      box(side * 2.35, .26, -2.95, 2.3, .58, .18, 0x78705b),
      box(side * 1.24, 1.24, -3.02, .11, 2.48, .12, steel),
      box(side * 2.83, 1.95, -3.03, .86, .72, .09, 0x303534),
      box(side * 1.9, 2.55, -3.62, .085, .15, 1.24, rust),
      box(side * 3.32, 1.5, -3.08, .068, 3, .07, steel),
    )
    for (let i = 0; i < 8; i++) panels.push(box(side * 2.83, 1.66 + i * .083, -3.09, .85, .05, .055, 0x656e63))
    for (let i = -2; i <= 2; i++) {
      panels.push(box(side * 3.507, 1.78, i * 1.2, .02, 2.51, .023, 0x716f60))
      panels.push(box(side * 3.37, 1.85 + i * .55, -3.084, .135, .04, .098, rust))
    }
    panels.push(box(side * 1.85, 1.48, -3.03, .32, 1.9, .069, 0x717163))
    panels.push(box(side * 1.85, 1.49, -3.07, .135, 1.78, .03, ink))
  }
  mesh(group, panels, outside)
  const leaves = sides.map(side => {
    const parts = [
      box(side * .6, 1.24, -2.898, 1.196, 2.48, .095, 0x466263),
      box(side * .061, 1.24, -2.954, .1, 2.48, .016, 0x365253),
      box(side * .61, .235, -2.951, 1.16, .28, .012, 0x394c49),
    ]
    for (let i = 0; i < 5; i++) parts.push(box(side * (.2 + .207 * i), 1.385, -2.95, .041, 1.89, .022, 0x5e7470))
    for (const y of [.48, 1.31, 2.27]) parts.push(box(side * .6, y, -2.967, 1.08, .06, .016, 0x375458))
    const leaf = mesh(group, parts, outside)
    if (side === 1) {
      const sign = [
        box(.63, 1.77, -2.98, .42, .46, .02, yellow),
        box(.656, 1.83, -2.996, .044, .181, .009, ink, .45),
        box(.63, 1.775, -2.996, .119, .035, .009, ink, .09),
        box(.602, 1.709, -2.996, .036, .18, .009, ink, .41),
      ]
      mesh(leaf, sign, outside)
    }
    return leaf
  })
  const tumblers = sides.map((side, i) => mesh(group, [
    box(0, 0, 0, .18, .24, .04, i ? red : blue),
    box(0, .05, -.022, .14, .035, .008, enamel),
    bead(0, -.04, -.019, .025, steel),
  ], outside, side * 1.85, .84, -3.11))
  return (slide, s) => {
    for (let i = 0; i < 2; i++) {
      leaves[i].position.x = sides[i] * 1.2 * slide
      tumblers[i].position.y = (i ? s.strandPower : s.strandLatch) ? 2.17 : .84
    }
  }
}

// The tubes under the ceiling are always on when the doors are open.
// Bake this small room's light into the paint so the yard needs no new light.
function lit(group, pieces, paint, x = 0, y = 0, z = 0) {
  const item = mesh(group, pieces, paint, x, y, z)
  const { color, normal, position } = item.geometry.attributes
  for (let i = 0; i < color.count; i++) {
    const up = normal.getY(i), front = -normal.getZ(i), left = normal.getX(i)
    const light = .61 + .32 * up + .31 * front + .14 * left
    const shade = light * (.57 + .43 * Math.min(1, (position.getY(i) + y) / 1.5))
    color.setXYZ(i, shade * color.getX(i), shade * color.getY(i), shade * color.getZ(i) * .95)
  }
  return item
}

function walls(parts) {
  parts.push(
    box(0, .028, 0, 6.6, .042, 5.62, 0x858176),
    box(0, 1.52, 2.799, 6.61, 3.03, .02, enamel),
    box(0, 3.016, 0, 6.62, .02, 5.62, concrete),
    box(0, 2.75, -2.795, 2.4, .54, .02, enamel),
    box(0, .052, -.4, 2.56, .013, 1.7, iron),
    box(0, 2.964, -.68, 1.62, .09, .35, nickel),
  )
  for (let i = -15; i <= 15; i++) parts.push(box(.079 * i, .061, -.4, .021, .006, 1.57, steel))
  for (const side of sides) {
    parts.push(
      box(3.298 * side, 1.52, 0, .02, 3.03, 5.6, enamel),
      box(2.25 * side, 1.52, -2.795, 2.1, 3.03, .02, enamel),
      box(3.27 * side, .704, 0, .04, 1.36, 5.6, green),
      box(2.25 * side, .704, -2.77, 2.1, 1.36, .04, green),
      box(1.65 * side, .704, 2.77, 3.3, 1.36, .04, green),
      box(3.24 * side, 1.37, 0, .03, .044, 5.6, edge),
      box(1.65 * side, 1.37, 2.74, 3.3, .044, .04, edge),
      box(3.236 * side, .115, 0, .03, .16, 5.6, steel),
      box(3.207 * side, 2.25, .5, .108, .31, .28, steel),
      box(3.147 * side, 2.25, .5, .024, .24, .21, green),
    )
    for (const r of [0, .081]) {
      parts.push(wire(.022, steel, [side * 3.21, .11, .45 + r], [side * 3.21, 2.24, .45 + r],
        [side * 3.21, 2.72, .45 + r], [side * 2.99, 2.94, .45 + r], [side * 1.42, 2.94, .45 + r],
        [side * .91, 2.85, .56 + r], [side * .91, 2.59, .74 + r]))
    }
    for (let i = -2; i <= 2; i++) {
      parts.push(box(side * 3.216, 1.34 + .51 * i, .486, .076, .038, .18, nickel))
    }
  }
}

// The dial and the two small fan scales share the same enamel face.
function gauge(x) {
  const pieces = [
    box(0, .057, 0, .412, .31, .052, ink),
    box(0, .057, -.028, .374, .265, .014, ivory),
    part(new T.TorusGeometry(.205, .003, 4, 20, 1.86), ink).rotateZ(PI / 2 - .93).translate(0, -.058, -.037),
    bead(0, -.058, -.045, .026, ink, .009),
  ]
  for (let j = -8; j <= 8; j++) {
    const a = j * .116
    pieces.push(box(0, .186, -.037, .006, j % 4 ? .016 : .032, .004, j > 5 ? red : ink)
      .rotateZ(a).translate(0, -.058, 0))
  }
  return merge(pieces).translate(x, 2.071, .598)
}

function housing(parts) {
  parts.push(
    box(0, .147, 1.58, 2.44, .19, 2.32, iron),
    box(0, 1.44, 1.87, 2.42, 2.44, 1.74, green),
    box(0, .812, .739, 2.42, 1.19, .602, green),
    benchPlate('felt').rotateY(PI).translate(.951, 1.174, .388),
    surveyPlate().scale(1.57, 1.57, 1).rotateY(PI).translate(-.71, 1.174, .387),
    box(0, 1.174, .431, 2.43, .408, .062, edge),
    box(0, 2.638, 1.587, 2.44, .11, 2.256, edge),
    box(0, 1.98, .956, 1.2, 1.18, .11, iron),
    hoop(.549, .022, brass).translate(0, 1.98, .89),
    hoop(.338, .009, brass).translate(0, 1.98, .89),
    part(new T.CircleGeometry(.338, 42), green).rotateX(PI).translate(0, 1.98, .894),
    box(0, 1.18, .397, .416, .34, .024, enamel),
    hoop(.128, .023, brass).translate(0, 1.18, .38),
    bead(0, 1.18, .372, .118, ink, .044),
  )
  for (const y of [.951, 1.385, 2.59]) {
    parts.push(box(0, y, .408, 2.44, .046, .051, nickel), box(0, y - .029, .419, 2.43, .012, .04, iron))
  }
  for (const side of sides) {
    const x = side * .891
    parts.push(
      box(.9 * side, 1.978, .831, .61, 1.18, .388, enamel),
      gauge(x),
      box(x, 2.39, .624, .264, .086, .038, steel),
      box(x, 2.39, .599, .218, .059, .018, ivory),
      box(x, 2.39, .588, .121, .012, .009, iron),
      box(.6 * side, .58, .427, 1.16, .648, .035, edge),
      box(.6 * side, .58, .404, 1.114, .601, .03, green),
      box(.117 * side, .625, .377, .034, .183, .058, nickel),
      box(1.207 * side, 1.972, .83, .02, 1.24, .46, steel),
    )
    for (let i = 0; i < 5; i++) {
      parts.push(box(side * .643, .418 + i * .057, .384, .65, .023, .019, edge))
    }
    for (let j = 0; j < 3; j++) {
      const at = x + .122 * (j - 1)
      parts.push(
        bead(at, 1.699, .624, .041, iron, .033),
        box(at, 1.7, .58, .022, .066, .049, nickel, j === 1 ? -.32 : .1),
        bead(at, 1.833, .62, .022, j ? brass : red),
      )
    }
    if (side > 0) for (let j = 0; j < 3; j++) {
      const length = .48 - .081 * j
      parts.push(box(side * (.271 + length / 2), 1.23 - j * .058, .388, length, .024, .025, nickel))
    }
  }
}

function clockLeaf(side) {
  const start = -side * PI / 2
  const plate = [
    box(.292 * side, 0, 0, .582, 1.146, .055, enamel),
    part(new T.CircleGeometry(.509, 32, start, PI), ivory).rotateX(PI).translate(0, 0, -.032),
    part(new T.TorusGeometry(.52, .035, 8, 32, PI), edge).rotateZ(start).translate(0, 0, -.033),
    part(new T.TorusGeometry(.495, .009, 6, 32, PI), brass).rotateZ(start).translate(0, 0, -.059),
  ]
  for (let i = 0; i <= 30; i++) {
    const major = i % 5 === 0
    const split = i === 0 || i === 30
    const a = -side * i * tau / 60
    plate.push(box(split ? .007 * side * cos(a) : 0, major ? .406 : .438, -.038,
      major && !split ? .029 : .011, major ? .089 : .025, .009, i === 0 ? red : ink).rotateZ(a))
  }
  const long = side < 0
  plate.push(
    box(0, long ? .198 : .138, -.05, long ? .017 : .032, long ? .407 : .277, .015, long ? red : ink)
      .rotateZ(long ? tau / 3 : -tau * 7 / 18),
    part(new T.CircleGeometry(.035, 12, start, PI), brass).rotateX(PI).translate(0, 0, -.061),
  )
  for (const y of [-.494, .494]) plate.push(bead(.516 * side, y, -.025, .018, steel, .012))
  return plate
}

function chair() {
  const parts = [
    box(0, 0, 0, .305, .044, .298, oak),
    box(0, -.032, 0, .286, .033, .276, rust),
    box(0, .247, .14, .314, .142, .04, oak),
  ]
  for (const side of sides) {
    parts.push(
      box(.118 * side, .02, .123, .033, .541, .03, rust),
      box(.126 * side, -.135, -.12, .03, .249, .03, rust, side * .081),
      box(.121 * side, -.11, 0, .022, .023, .235, rust),
      bead(.118 * side, .243, .117, .011, brass),
    )
  }
  return merge(parts)
}

function ticket() {
  const card = new T.Shape()
  card.moveTo(-.115, -.064).lineTo(.037, -.064).lineTo(.046, -.054).lineTo(.055, -.064)
    .lineTo(.115, -.064).lineTo(.115, .064).lineTo(.055, .064).lineTo(.046, .054)
    .lineTo(.037, .064).lineTo(-.115, .064).closePath()
  const punch = new T.Path()
  punch.absarc(.08, 0, .016, 0, tau, true)
  card.holes.push(punch)
  const slip = [
    part(new T.ExtrudeGeometry(card, { depth: .003, bevelEnabled: false, curveSegments: 6 }), ivory),
    box(-.039, .039, .004, .123, .018, .001, red),
    box(-.056, .009, .004, .087, .008, .001, ink),
    box(-.068, -.008, .004, .063, .005, .001, ink),
  ]
  for (let i = 0; i < 12; i++) slip.push(box(-.095 + .01 * i, -.038, .004, .006, .01, .001, blue))
  return merge(slip).rotateX(-PI / 2).rotateY(.18).translate(0, .023, -.01)
}

// A short free fall and one rebound, in metres above the resting height.
function drop(t) {
  const g = 9.81, fall = .18, rebound = fall * .36
  if (t < fall) return g * (fall * fall - t * t) / 2
  const up = t - fall
  return Math.max(0, g * up * (rebound - up / 2))
}

export function arrivalView(scene, floor, reduced, prepare) {
  let last, item, top, start, rest, end, facing
  return (s, time) => {
    const next = s.passenger, fresh = next !== last
    if (fresh) {
      last = next
      top = next?.id === 'bench' ? scalePoint : next && tops.find(t => t.id === next.id)
    }
    if (!top && !fresh) return
    if (!top || !story() || s.mode !== 'walk' || !Number.isFinite(next.yaw) ||
      (s.x - top.x) ** 2 + (s.z - top.z) ** 2 > 8 ** 2 || !fresh && time - start >= 3) {
      item?.removeFromParent()
      top = null
      return
    }
    if (fresh) {
      const bench = top === scalePoint
      // On the left of the receipt slot, just above the steel lid.
      const { height, tin } = bench ? { height: .383, tin: { x: -.29, y: .32, z: -.24 } } : stonesOf(tops.indexOf(top))
      const base = bench ? top.y : floor(top.x, top.z)
      rest = base + height + (bench ? .004 : .045)
      end = base + tin.y
      start = time
      facing = next.yaw + PI + .28
      if (!item) {
        const paint = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x170c04 })
        prepare(paint)
        item = new T.Mesh(merge([chair(), ticket()]).translate(0, .261, 0), paint)
        item.raycast = () => {}
      }
      if (!item.parent) scene.add(item)
      item.position.set(top.x + tin.x, rest, top.z + tin.z)
      item.rotation.set(0, facing, 0, 'YXZ')
      item.scale.setScalar(.59)
    }
    if (reduced) return
    const age = Math.max(0, time - start), fall = Math.max(0, age - .18)
    const shrink = T.MathUtils.smoothstep(age, 1.95, 3)
    const sink = Math.max(0, (age - 2.66) / .34)
    item.position.y = rest + drop(fall) + (end - rest) * sink * sink
    item.rotation.y = facing - .28 * shrink
    item.rotation.z = .085 * cos(fall * 12) * Math.exp(-fall * 4.5)
    item.scale.setScalar(.59 * (1 - shrink))
  }
}

function figure() {
  const parts = [
    bead(0, .158, 0, .094, 0xe7b589),
    bead(0, .215, .016, .103, edge),
    box(0, .204, -.059, .18, .026, .137, iron),
    box(0, -.038, 0, .227, .241, .138, blue),
    box(0, -.031, -.071, .018, .203, .015, brass),
  ]
  for (const side of sides) {
    parts.push(
      box(side * .064, -.265, 0, .077, .242, .083, iron, .067 * side),
      box(side * .074, -.396, -.02, .097, .067, .149, ink),
      box(side * .15, .121, 0, .062, .295, .078, blue, -.31 * side),
      bead(side * .193, .279, 0, .042, 0xe7b589), bead(side * .04, .154, -.088, .014, ink),
    )
  }
  return parts
}

function chamber(root) {
  const group = new T.Group(), paint = new T.MeshBasicMaterial({ vertexColors: true })
  const parts = []
  walls(parts)
  housing(parts)
  lit(group, parts, paint)
  mesh(group, sides.map(side => box(0, 2.885, -.68 + side * .087, 1.49, .083, .065, ivory)), paint)
  const handle = lit(group, [
    box(0, 0, 0, .189, .072, .052, red),
    box(.065, 0, -.028, .038, .014, .005, ivory),
  ], paint, 0, 1.18, .351)
  const hands = sides.map(side => lit(group, [box(0, .085, 0, .009, .18, .005, red)], paint, side * .891, 2.013, .555))
  const leaves = sides.map(side => lit(group, clockLeaf(side), paint, 0, 1.98, .48))
  const seat = chair(), arc = []
  for (let i = 0; i < 12; i++) {
    arc.push(seat.clone().scale(.307, .307, .307).rotateY(.68).rotateX(.22)
      .translate(0, .442, 0).rotateZ(i * tau / 12))
  }
  const hours = lit(group, arc, paint, 0, 1.98, .751)
  const man = lit(group, figure(), paint, 0, 1.936, .671)
  man.scale.setScalar(.563)
  const hat = lit(group, [seat.scale(.79, .79, .79).rotateZ(PI)], paint, 0, 0, .671)
  root.add(group)
  return (visible, t, b, recording, pulse) => {
    group.visible = visible
    if (!visible) return
    hands[0].rotation.z = pulse ? .85 : recording ? -.22 : .29
    hands[1].rotation.z = pulse ? .85 : recording ? -.22 : -.63
    handle.rotation.z = .25 * PI * (2 * b - 1)
    for (let i = 0; i < 2; i++) leaves[i].position.x = sides[i] * .594 * b
    hours.visible = man.visible = hat.visible = b > 0
    // A tooth on the escapement advances in the last tenth of a second.
    const tick = Math.max(0, (t % 1 - .9) * 10)
    hours.rotation.z = (recording ? tau : -tau) / 24 * (Math.floor(t) + tick * tick * (3 - 2 * tick))
    man.rotation.y = .22 * sin(t * .79)
    hat.rotation.y = man.rotation.y + .32
    hat.position.y = 2.133 + .124 * (1 - b)
  }
}

export function foldRoomView(scene, reduced, prepare) {
  let root, draw, inside
  return (s, time) => {
    const d = (s.x - foldRoom.x) ** 2 + (s.z - foldRoom.z) ** 2
    const near = story() && s.mode === 'walk' && d < 155 ** 2
    if (root) root.visible = near
    if (!near) return
    if (!root) {
      root = new T.Group()
      root.position.set(foldRoom.x, foldRoom.y, foldRoom.z)
      draw = cabinet(root, prepare)
      scene.add(root)
    }
    const slide = s.foldSlide ?? Number(!!s.foldOpen)
    draw(slide, s)
    const visible = d < 52 ** 2 && (slide > 0 || foldInside(s.x, s.z))
    if (visible && !inside) inside = chamber(root)
    inside?.(visible, reduced ? 0 : time, s.foldBloom ?? Number(!!s.foldOn), s.surveyOn, s.quarryPulse)
  }
}

// Seat the prop just on the near side of the impact. It never touches the
// physics of a shot or extends the path that can be reeled in.
export function chairView(scene, reduced) {
  const pool = []
  let shape, paint, count = 0
  return (shots, seconds = 0) => {
    let used = 0
    for (const { from, to, kind, edge, progress = 1, edgeProgress = .4 } of shots) {
      if (!edge || progress < 1 || !story()) continue
      if (!shape) {
        shape = chair()
        paint = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x271909 })
      }
      const item = pool[used++] ??= mesh(scene, [shape], paint)
      const side = kind === 'hook' ? -1 : 1
      const a = Math.atan2(from.x - to.x, from.z - to.z)
      const t = reduced ? 1 : Math.min(1, edgeProgress * 3.5)
      const swing = reduced ? 0 : .13 * sin(seconds * 6) * (1 - edgeProgress)
      const offset = side * (.28 + .22 * t)
      item.visible = true
      item.position.set(to.x + offset * cos(a) + .44 * sin(a), to.y + .1 + .06 * sin(t * PI),
        to.z - offset * sin(a) + .44 * cos(a))
      item.rotation.set(.24, a + PI + .61 * side, side * (PI * (.5 + .5 * t) + swing), 'YXZ')
      item.scale.setScalar(.95 * (.4 + .6 * t))
    }
    for (let i = used; i < count; i++) pool[i].visible = false
    count = used
  }
}
