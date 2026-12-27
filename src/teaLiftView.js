import * as T from 'three'
import { timeStamp, tokenPrint } from './deskCarbon.js'
import { gloss, merge, part, plain, solid } from './foodParts.js'
import { story } from './gameMode.js'
import { steamer } from './kitchenSpace.js'
import { brass, iron, steel } from './strandFinish.js'
import { teaLower, teaUpper } from './teaLiftPlan.js'

// Millimetres from the centre of the cup. The green cases and the clock face south.
const { PI, sin, cos } = Math
const milk = 0xfff7dc, blue = 0x254d86, honey = 0xf3bc45, red = 0xbf462a
const wood = 0x9c6b4b, bark = 0x704634, silver = 0xc8d1d8
const box = (x, y, z, w, h, d, color) => part(new T.BoxGeometry(w, h, d), color).translate(x, y, z)
const pin = (x, y, z, r, h, color) =>
  part(new T.CylinderGeometry(r, r, h, 12), color).rotateX(PI / 2).translate(x, y, z)
const band = (h, r, color, width = 2) =>
  solid([[h - width, r - 2], [h - width * .65, r], [h + width * .65, r], [h + width, r - 2]], color)

function stand() {
  const pieces = [
    box(0, -714, 0, 116, 1180, 104, wood), box(0, -1190, 0, 143, 225, 131, iron),
    box(0, -1075, 0, 147, 31, 136, steel), box(0, -1046, 0, 117, 26, 105, honey),
    box(0, -123, 0, 389, 41, 207, bark),
    box(0, -83, -72, 404, 38, 137, wood), box(2, -83, 69, 394, 38, 138, 0xb88356),
    box(0, -131, 135, 227, 99, 16, iron), box(0, -131, 144, 218, 90, 7, brass),
    box(0, -131, 148, 208, 81, 4, blue), box(0, -131, 151, 198, 71, 4, milk),
  ]
  for (const side of [-1, 1]) {
    pieces.push(box(0, 0, 0, 39, 235, 68, wood).rotateZ(-side * .52).translate(side * 91, -228, 0),
      box(154 * side, -94, 0, 33, 64, 284, iron), pin(154 * side, -94, 143, 9, 6, brass),
      pin(87 * side, -131, 153, 5, 5, steel), pin(42 * side, -1096, 68, 8, 6, brass))
    for (const m of [-1, 1]) pieces.push(box(0, 0, 0, 17, 186, 9, steel)
      .rotateZ(-side * .52).translate(side * 91, -228, m * 38))
  }
  for (let i = 1; i < 12; i++)
    pieces.push(box(sin(17 * i) * 49, -686 + 225 * sin(i), 52, 2 + i % 3, 120 + 145 * cos(i) ** 2, 1, bark))
  // The same two punches under every work order.
  const { picks, number } = tokenPrint()
  pieces.push(picks.translate(0, -421, 53), number.translate(0, -462, 53))
  return merge(pieces)
}

function crockery() {
  const handle = new T.CatmullRomCurve3([[45, 30, 0], [75, 32, 0], [88, 12, 0], [77, -21, 0], [46, -31, 0]]
    .map(v => new T.Vector3(...v)))
  const pieces = [
    solid([[-64, 0], [-64, 50], [-52, 89], [-49, 89], [-57, 50], [-57, 0]], milk),
    band(-50, 91, blue, 2.7), band(-52, 75, blue, 1),
    solid([[-57, 0], [-57, 39], [-54, 43], [-46, 46], [51, 49], [51, 46], [27, 45]], milk),
    band(-49, 46, blue, 4), band(-39, 47, blue, 1.4), band(50, 52, blue, 3.6),
    band(39, 49.5, blue), band(31, 49.5, blue, 1),
    part(new T.TubeGeometry(handle, 18, 6, 8), blue),
    solid([[37, 46], [36, 42], [36, 0]], 0x9e430e), band(36, 42, 0xd78d32, 1),
  ]
  const petal = merge([
    box(0, 0, 0, 11, 11, 2, blue).rotateZ(PI / 4).translate(0, -14, 47.5),
    box(0, 0, 0, 6, 6, 2, blue).rotateZ(PI / 4).translate(0, 14, 48.5),
    ...[-1, 1].map(m => box(0, 0, 0, 5, 17, 2, blue).rotateZ(.78 * m).translate(m * 6, 0, 48)),
  ])
  for (let i = 0; i < 12; i++) pieces.push(petal.clone().rotateY(i * PI / 6))
  return merge(pieces)
}

// A working model of the winding gear. The load fits on the saucer.
function headframe() {
  const parts = [
    box(0, -58, 0, 103, 12, 75, iron),
    box(0, 232, 0, 107, 17, 39, red), box(0, 243, 0, 112, 6, 43, honey),
    pin(0, 227, 28, 24, 8, iron), pin(0, 227, 34, 19, 7, brass),
    pin(0, 227, 39, 14, 4, red), pin(0, 227, 44, 6, 7, iron),
  ]
  for (const side of [-1, 1]) {
    parts.push(box(44 * side, 87, 0, 9, 284, 20, steel), box(44 * side, -35, 0, 15, 35, 28, red),
      box(44 * side, 88, 10, 5, 241, 3, brass), pin(43 * side, 232, 21, 4, 5, iron))
    for (let i = 0; i < 3; i++) parts.push(box(0, 0, 0, 6, 125, 4, steel)
      .rotateZ(.74 * side).translate(0, -6 + 91 * i, -11))
  }
  return merge(parts).translate(-143, 0, 0)
}

function carriage() {
  const pieces = [box(0, 0, 0, 72, 7, 55, honey), box(0, 65, 0, 70, 5, 52, red)]
  for (const x of [-31, 31]) for (const z of [-23, 23]) pieces.push(box(x, 32, z, 4, 65, 4, iron))
  for (let x = -24; x <= 24; x += 12) pieces.push(box(0, 0, 0, 6, 6, 1, iron).rotateZ(.45).translate(x, 0, 28))
  return merge(pieces)
}

// Under a beam the dial stalls at six. A tiny cup printed in the same
// ink appears at the right, where the last two digits usually end.
function halfwayPlate() {
  const plate = timeStamp('06:00').translate(-19, -6, 0).scale(1.03, 1.03, 1).translate(-24, 0, 0)
  const cup = new T.Shape().moveTo(38, 2).lineTo(67, 2).lineTo(64, -12)
    .quadraticCurveTo(53, -22, 41, -12).closePath()
  const handle = new T.Shape().moveTo(66, 1).bezierCurveTo(83, 4, 80, -12, 63, -12)
    .lineTo(64, -9).bezierCurveTo(76, -9, 78, 0, 66, -2).closePath()
  const strokes = [plate, part(new T.ShapeGeometry(cup)), part(new T.ShapeGeometry(handle)),
    part(new T.PlaneGeometry(36, 3)).translate(53, -21, 0)]
  for (const x of [45, 53, 61]) {
    const curl = new T.Shape().moveTo(x, 5).bezierCurveTo(x + 5, 12, x - 7, 14, x, 22)
      .lineTo(x + 2, 22).bezierCurveTo(x - 2, 14, x + 10, 12, x + 2, 5).closePath()
    strokes.push(part(new T.ShapeGeometry(curl)))
  }
  return merge(strokes).scale(.001, .001, .001)
}

function make(scene, reduced) {
  const root = new T.Group()
  root.name = 'tea lift'
  scene.add(root)
  const mesh = (name, shape, material = plain()) => {
    const m = new T.Mesh(shape.scale(.001, .001, .001), material)
    m.name = name
    root.add(m)
    return m
  }
  mesh('stand', merge([stand(), headframe()]))
  mesh('enamel cup', crockery(), gloss())
  const spoon = mesh('spoon', merge([
    box(0, 39, 0, 7, 91, 3, silver),
    part(new T.SphereGeometry(1, 10, 6), silver).scale(8, 18, 2.5).translate(0, 83, 0),
    box(0, 53, 1.5, 2, 55, 1, steel),
  ]), gloss())
  spoon.position.set(.015, .028, -.006)
  const label = value => timeStamp(value).translate(-19, -6, 0).scale(.0015, .0015, .001)
  const cold = label('05:59'), hot = label('06:01')
  const stamp = new T.Mesh(cold, new T.MeshLambertMaterial())
  stamp.name = 'time plate'
  stamp.position.set(0, -.131, .155)
  root.add(stamp)
  const badge = mesh('spoon token', merge([pin(0, 0, 0, 31, 5, brass), pin(0, 0, 3, 27, 2, honey),
    tokenPrint().picks.scale(.73, .73, 1).translate(0, 0, 4.5)]))
  badge.position.set(.047, .125, -.015)
  const cage = mesh('sugar cage', carriage())
  const wire = mesh('cable', box(0, .5, 0, 3, 1, 3, iron))
  const cube = mesh('sugar', box(0, 0, 0, 28, 28, 28, 0xfff9ef))
  const steam = steamer(root, reduced, 1)
  return { root, spoon, badge, cold, halfway: halfwayPlate(), hot, stamp, steam, cage, wire, cube }
}

const puffs = [{ from: [0, .046, 0], strong: 1.25, wide: .95 }]
export function teaLiftView(scene, reduced) {
  // The posts are a hundred and fifty metres apart. Only one can be in view.
  let model, previous, since, from = 0, t = 0
  return (s, time = 0) => {
    const at = s.z < (teaLower.z + teaUpper.z) / 2 ? teaLower : teaUpper
    const near = story() && s.mode === 'walk' && (s.x - at.x) ** 2 + (s.z - at.z) ** 2 < 54 ** 2
    if (!near) {
      if (model) model.root.visible = false
      return
    }
    const { root, spoon, badge, cold, halfway, hot, stamp, steam, cage, wire, cube } = model ??= make(scene, reduced)
    const lower = at === teaLower
    const arrival = lower ? 0 : s.teaLiftArrival || 0
    const warm = !!s.teaLiftWarm || arrival > 0
    const level = warm ? 1 : s.teaLiftLit ? .5 : 0
    const knock = s.teaLiftSite === (lower ? 'lower' : 'upper') ? s.teaLiftKnock || 0 : 0
    root.visible = true
    root.position.copy(at)
    stamp.geometry = warm ? hot : level ? halfway : cold
    stamp.material.color.setHex(warm ? 0xb43221 : level ? 0x9a550b : blue)
    spoon.rotation.z = -.35 + (reduced ? 0 : .46 * knock * sin(38 * knock))
    badge.visible = lower && warm && knock > 0 && !s.neural
    if (level !== previous) {
      from = t
      since = time
      previous = level
    }
    const lift = reduced || arrival ? 1 : T.MathUtils.smoothstep(time - since, 0, .62)
    t = from + (level - from) * lift
    const y = -.048 + .174 * t
    cage.position.set(-.143, y, .019)
    wire.position.set(-.143, y + .065, .019)
    wire.scale.y = 1000 * (.227 - wire.position.y)
    // The load floats free of the floor until the passenger arrives.
    const hover = reduced ? .019 : .019 + .004 * cos(3 * time)
    const drop = arrival ? (reduced ? 1 : T.MathUtils.smoothstep(3 - arrival, 0, .65)) : 0
    cube.position.set(-.143, y + .018 + Math.max(0, t * 2 - 1) * hover * (1 - drop), .019)
    cube.rotation.y = .13 + t * .61 * (1 - drop)
    if (warm || model.steaming) steam(warm ? puffs : [], time)
    model.steaming = warm
  }
}
