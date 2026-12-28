import * as T from 'three'
import { part, merge } from './foodParts.js'
import { story } from './gameMode.js'
import { clues } from './questTracker.js'
import { benchDrop, dispatchPoint, scalePoint, trail } from './quarryPath.js'
import { brass, enamel, iron, steel } from './strandFinish.js'
import { tareView } from './tareView.js'
import { surveyPlate } from './surveyBox.js'

const { PI, sin, cos, abs, hypot } = Math
const sides = [-1, 1], green = 0x446960, rim = 0x284238, ink = 0x252420, rust = 0x845339
const ivory = 0xfff4d6, gold = 0xefb638, blue = 0x386582, red = 0xb3462b, zinc = 0x96978b
const box = (x, y, z, w, h, d, color) => part(new T.BoxGeometry(w, h, d), color).translate(x, y, z)
const face = (x, y, z, w, h, color, a = 0) => part(new T.PlaneGeometry(w, h), color).rotateZ(a).translate(x, y, z)
const disc = (x, y, z, r, d, color, n = 12) =>
  part(new T.CylinderGeometry(r, r, d, n), color).rotateX(PI / 2).translate(x, y, z)
const line = (x, y, u, v, z, width, color) =>
  face((x + u) / 2, (y + v) / 2, z, hypot(u - x, v - y) + width * .45, width, color, Math.atan2(v - y, u - x))
const ease = T.MathUtils.smoothstep

// Stencilled numbers in a two by four grid. The same paint on both sides
// of a marker lets a returning walker count down towards the road.
const digits = ['0004242000', '031410', '042422020020', '04242000 0222', '040222 2420',
  '240402222000', '240400202202', '042410', '0004242000 0222', '2024040222']
function number(text, x, y, z, h, color = ink) {
  const glyphs = [], unit = h / 4
  for (let i = 0; i < text.length; i++) {
    const px = x + ((i - (text.length - 1) / 2) * 3.5 - 1) * unit
    for (const path of digits[text[i]].split(' ')) {
      for (let j = 2; j < path.length; j += 2) glyphs.push(line(
        px + path[j - 2] * unit, y + (path[j - 1] - 2) * unit,
        px + path[j] * unit, y + (path[j + 1] - 2) * unit, z, unit * .53, color))
    }
  }
  return merge(glyphs)
}

// Surveyed shoulders, downhill in order. Near the first bend the lip
// hides marker 03 on the other side of the track.
const shoulders = [1, -1, -1, 1, 1, -1, 1, 1, -1, 1]
function post(i, floor) {
  const a = trail[i - 1], b = trail[i], c = trail[i + 1]
  const yaw = Math.atan2(a.x - c.x, a.z - c.z), offset = .9 * shoulders[i - 1]
  const x = b.x + offset * cos(yaw), z = b.z - offset * sin(yaw)
  const plate = [
    box(0, -.72, 0, .066, 1.48, .054, steel),
    box(0, -.535, 0, .069, .23, .057, gold),
    box(0, -.535, 0, .07, .063, .058, ink),
    box(0, 0, 0, .348, .418, .072, iron),
  ]
  for (const side of sides) {
    const sign = [face(0, 0, .037, .328, .398, gold),
      number(String(i).padStart(2, '0'), 0, .06, .039, .157)]
    for (const u of sides) sign.push(line(0, .139 * side, .105 * u, .075 * side, .039, .038, ink),
      face(.137 * u, -.167, .039, .019, .019, rust))
    plate.push(merge(sign).rotateY(side < 0 ? 0 : PI))
  }
  return merge(plate).rotateY(yaw).translate(x, floor(x, z) + 1.3, z)
}

function legs(at, floor, dx, depths, top) {
  const parts = []
  for (const side of sides) for (const z of depths) {
    const x = side * dx, foot = floor(at.x + x, at.z + z) - at.y
    parts.push(box(x, (top + foot) / 2, z, .067, top - foot + .12, .067, steel),
      box(x, foot, z, .112, .18, .112, rust), box(x, foot + .105, z, .093, .031, .093, iron))
  }
  return parts
}

// Both are ordinary enamel surveying plates. Look back uphill from
// the scales and the arrow changes direction. The figure does not.
function levelPlate(up) {
  const [m, cm] = benchDrop.split('.')
  const h = up ? .022 : -.022
  return merge([
    face(0, 0, 0, .245, .067, gold),
    face(0, 0, .001, .236, .059, ivory),
    line(-.093, -h, -.093, h, .002, .007, red),
    ...sides.map(side => line(-.093, h, -.093 + side * .016, h * .16, .002, .007, red)),
    number(m, -.034, 0, .002, .041),
    line(.005, -.014, .001, -.026, .002, .006, ink),
    number(cm, .044, 0, .002, .041),
    line(.083, -.019, .083, .007, .002, .0045, ink),
    line(.083, .007, .095, -.008, .002, .0045, ink),
    line(.095, -.008, .107, .007, .002, .0045, ink),
    line(.107, .007, .107, -.019, .002, .0045, ink),
  ])
}

function board(floor) {
  const parts = [
    ...legs(dispatchPoint, floor, .26, [-.144], -.31),
    box(0, 0, -.126, .77, .69, .218, green),
    box(0, .353, -.086, .8, .033, .293, rim),
    box(0, -.335, -.11, .785, .036, .245, rim),
    box(0, -.02, -.012, .70, .43, .021, enamel),
    surveyPlate().translate(0, .26, -.015),
    levelPlate(false).translate(-.183, -.277, .001),
    face(-.149, -.02, .001, .019, .373, steel),
    face(.096, -.021, .001, .44, .006, steel),
  ]
  // Plot the surveyed dogleg north up, with separate bearings to the first
  // pole and to the instrument. The line between those two is a cliff.
  const track = trail.map(p => [-.241 + (p.x - dispatchPoint.x) * .0031, -.168 + (dispatchPoint.z - p.z) * .0021])
  for (const [i, point] of track.entries()) {
    if (i) parts.push(line(...track[i - 1], ...point, .002, .01, rim))
    parts.push(disc(...point, .005, i && i < track.length - 1 ? .0105 : .017, .006, i ? red : green, 8))
  }
  for (const [p, y] of [[trail[1], .085], [scalePoint, -.12]]) {
    const angle = Math.atan2(p.x - dispatchPoint.x, dispatchPoint.z - p.z)
    const bearing = String((360 + Math.round(angle * 180 / PI)) % 360).padStart(3, '0')
    parts.push(number(bearing, .162, y, .003, .088),
      part(new T.RingGeometry(.009, .016, 12), ink).translate(.291, y + .04, .003))
  }
  parts.push(face(-.053, .085, .002, .132, .108, gold), number('01', -.053, .085, .004, .056),
    disc(-.053, -.12, .005, .058, .006, green, 20), line(-.053, -.12, -.023, -.09, .009, .011, ivory))
  for (const side of sides) {
    parts.push(box(side * .378, -.01, -.004, .015, .618, .025, rim))
    for (const y of [-.197, .156]) parts.push(disc(side * .324, y, .004, .011, .01, steel, 6))
  }
  return merge(parts)
}

const channels = [
  { flag: clues.left, x: -.305, color: blue, teeth: [0] },
  { flag: clues.right, x: .305, color: red, teeth: [-.023, .023] },
]
const cut = (x, y) => new T.Shape().moveTo(x - .013, y).lineTo(x, y - .024).lineTo(x + .013, y).closePath()
const extrude = (shape, z, d, color) =>
  part(new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }), color).translate(0, 0, z)

// The front 24 mm of the slab is cut separately. Each V has a matching
// insert so the light can fall into the groove when the punch retracts.
function granite() {
  const lip = new T.Shape().moveTo(-.4, -.205).lineTo(-.4, -.111)
  for (const { x, teeth } of channels) for (const d of teeth)
    lip.lineTo(x + d - .013, -.111).lineTo(x + d, -.135).lineTo(x + d + .013, -.111)
  lip.lineTo(.4, -.111).lineTo(.4, -.205).closePath()
  const stone = 0x777375, parts = [box(0, -.158, -.101, .8, .094, .076, stone),
    extrude(lip, -.063, .024, stone), number('20', -.065, -.16, -.036, .046, ivory),
    face(-.021, -.18, -.036, .008, .008, ivory), number('000', .043, -.16, -.036, .046, ivory)]
  for (const { x, teeth } of channels) for (const d of teeth)
    parts.push(face(x + d, -.123, -.062, .026, .024, 0xcfc1ad))
  for (let i = 1; i <= 68; i++) {
    const x = .383 * sin(i * 12)
    if (abs(x) > .108) parts.push(face(x, -.166 + .033 * sin(i * 29), -.038, .016, .005, i % 3 ? steel : zinc, -.34))
  }
  // The two veins run behind the stamped weight. The same tilt and
  // pigments survive the cuts in the sample and the die on the flywheel.
  for (const [at, colour] of [[-.151, 0xbbe7ef], [-.183, 0xe6a871]]) {
    for (const side of sides) {
      const a = .106 * side, b = .396 * side
      parts.push(line(a, at + a * .032, b, at + b * .032, -.0374, .006, colour))
    }
  }
  return merge(parts)
}

function casework(floor) {
  const parts = [
    ...legs(scalePoint, floor, .444, [-.114, -.438], -.402),
    box(0, -.355, -.263, 1.04, .209, .49, green), box(0, -.233, -.26, 1.08, .047, .52, iron),
    box(0, -.208, -.102, .89, .006, .185, brass), granite(),
    box(0, -.075, -.434, 1.02, .34, .148, rim),
    box(0, .209, -.255, 1.046, .31, .482, green),
    box(0, .372, -.26, 1.08, .022, .52, steel),
    box(0, .385, -.207, .30, .012, .06, ink),
    surveyPlate().translate(0, -.35, -.016),
    levelPlate(true).translate(-.303, .325, -.012),
    box(0, .146, -.046, .319, .407, .074, rim),
    box(0, .316, -.002, .241, .023, .024, brass),
    disc(0, .125, -.012, .151, .036, iron, 36), disc(0, .125, .01, .139, .016, brass, 36),
    disc(0, .125, .019, .131, .008, ivory, 36), disc(0, .125, .032, .016, .018, iron),
    number('20', -.018, .061, .025, .034),
    face(.022, .061, .025, .004, .023, ink), line(.022, .061, .035, .072, .025, .004, ink),
    line(.022, .061, .035, .05, .025, .004, ink), line(.042, .072, .055, .072, .025, .004, ink),
    face(.042, .061, .025, .004, .023, ink),
  ]
  for (let k = -12; k <= 12; k++) {
    const major = abs(k) % 8 === 4
    parts.push(face(0, major ? .102 : .11, .025, major ? .006 : .003, major ? .028 : .014,
      k === 12 ? red : ink).rotateZ(k * .093).translate(0, .125, 0))
  }
  for (const { x, teeth, color } of channels) {
    const side = Math.sign(x)
    parts.push(box(.485 * side, -.076, -.237, .07, .272, .298, steel),
      box(.485 * side, -.076, -.082, .045, .272, .015, zinc),
      box(x, .19, -.006, .205, .188, .028, enamel), face(x, .19, .01, .185, .168, color),
      disc(.466 * side, .193, 0, .021, .042, brass, 6))
    for (const y of [-.42, -.289, .089, .324]) parts.push(disc(.486 * side, y, -.013, .011, .018, steel, 6))
    for (const y of [.11, .27]) for (const d of [-.081, .081]) parts.push(disc(x + d, y, .012, .006, .005, zinc, 6))
    for (const d of teeth) parts.push(face(x + d * 1.5, .19, .012, .027, .101, ivory))
    for (let j = 0; j < 5; j++) parts.push(box(.37 * side, -.305 - .026 * j, -.012, .18, .011, .018, iron))
  }
  return merge(parts)
}

function trace(left, right) {
  const paper = [box(0, .112, 0, .246, .224, .002, ivory)]
  for (let i = 1; i < 10; i++) paper.push(face(0, i * .022, .0015, .222, .002, 0xcaba9d))
  for (const [i, active] of [left, right].entries()) {
    if (!active) continue
    const { color, teeth } = channels[i], x = i ? .056 : -.056
    paper.push(number(i ? '40' : '20', x, .052, .002, .038, color))
    for (const d of teeth) {
      const u = x + d
      paper.push(line(u - .022, .175, u, .104, .002, .009, color),
        line(u, .104, u + .022, .175, .002, .009, color))
    }
  }
  return merge(paper)
}

function station(scene, at) {
  const group = new T.Group()
  group.position.copy(at)
  group.rotation.y = at.yaw
  scene.add(group)
  return group
}

export function quarryWorks(scene, floor, reduced, prepare) {
  let material, tare, upper, lower, latch, dial, roll, chart, previous, feed
  const poles = [], presses = []
  function mesh(group, name, shape) {
    if (!material) {
      material = new T.MeshLambertMaterial({ vertexColors: true })
      prepare(material)
    }
    const item = new T.Mesh(shape, material)
    item.name = name
    group.add(item)
    return item
  }
  function assemble() {
    lower = station(scene, scalePoint)
    mesh(lower, 'scale', casework(floor))
    dial = mesh(lower, 'pointer', box(0, .041, 0, .007, .14, .005, red))
    dial.position.set(0, .125, .029)
    for (const { flag, x, color, teeth } of channels) {
      const head = mesh(lower, 'punch', merge([
        box(0, .109, -.105, .053, .206, .083, zinc),
        box(0, .014, -.094, .139, .028, .145, iron),
        box(0, .014, -.018, .128, .019, .009, color),
        ...teeth.map(d => extrude(cut(d, 0), -.063, .024, brass)),
      ]))
      head.position.x = x
      const fill = mesh(lower, 'insert', merge(teeth.map(d => extrude(cut(x + d, -.111), -.063, .024, 0x777375))))
      presses.push({ head, fill, flag, since: -Infinity })
    }
  }
  function weigh(bits, time, close) {
    const marks = bits & (clues.left | clues.right), printed = !!(bits & clues.developed)
    let weight = 0
    for (const p of presses) {
      const active = !printed && !!(marks & p.flag)
      if (!reduced && active && previous != null && !(previous & p.flag)) p.since = time
      const t = time - p.since
      p.head.position.y = active ? -.111 * ease(t, 0, .31) + .084 * ease(t, .51, .94) : 0
      p.fill.visible = !active || t < .31
      if (active) weight += (p.flag === clues.left ? 1 : 2) * ease(t, .31, .75)
    }
    dial.rotation.z = (weight * 8 - 12) * .093
    if (printed && chart !== marks) {
      roll?.removeFromParent()
      roll?.geometry.dispose()
      roll = mesh(lower, 'trace', trace(marks & clues.left, marks & clues.right))
      roll.rotation.x = .095
      chart = marks
    }
    if (!printed) feed = undefined
    if (roll) roll.visible = printed
    if (printed) {
      // Leave the leading edge out until someone comes within earshot.
      if (reduced || bits & clues.weighed) feed = -Infinity
      else if (close) feed ??= time
      const t = feed == null ? 0 : T.MathUtils.clamp((time - feed) * 4.6, 0, 4)
      roll.position.set(0, .385, -.207)
      roll.translateY(.045 * (Math.floor(t) + ease(t % 1, 0, .8) - 4))
    }
    previous = bits
  }
  return (s, time) => {
    const walking = story() && s.mode === 'walk'
    const near = (p, radius) => walking && (s.x - p.x) ** 2 + (s.z - p.z) ** 2 < radius ** 2
    const bits = s.discoveries ?? 0
    if (near(dispatchPoint, 90)) {
      if (!upper) {
        upper = station(scene, dispatchPoint)
        mesh(upper, 'dispatch', board(floor))
        latch = mesh(upper, 'latch', merge([box(.045, 0, 0, .13, .026, .026, gold), disc(0, 0, .014, .019, .012, iron)]))
        latch.position.set(.206, -.278, .018)
      }
      upper.visible = true
      latch.rotation.z = bits & clues.dispatch ? PI : 0
    } else if (upper) upper.visible = false
    for (let i = 1; i < trail.length - 1; i++) {
      const visible = near(trail[i], 74)
      if (visible && !poles[i]) poles[i] = mesh(scene, 'bench ' + i, post(i, floor))
      if (poles[i]) poles[i].visible = visible
    }
    if (near(scalePoint, 90)) {
      if (!lower) assemble()
      lower.visible = true
      // Let the operator see the stroke after putting the form away.
      const defer = s.worksOpen && previous != null && !(bits & clues.developed)
      weigh(defer ? previous : bits, time, near(scalePoint, 5))
    } else if (lower) lower.visible = false
    const close = near(scalePoint, 36)
    if (close && !tare) tare = tareView(scene, floor, { mesh, box, face, line, disc, number })
    tare?.(close, s.tare, reduced)
  }
}
