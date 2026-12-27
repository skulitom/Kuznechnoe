import * as T from 'three'
import { foldRoom } from './foldRoomPlan.js'
import { part, merge } from './foodParts.js'
import { story } from './gameMode.js'
import { blue, red, steel, iron, enamel, brass, copper } from './strandFinish.js'

const { abs, atan2, sin, PI } = Math
const runs = ['cold', 'heat'].map((what, i) => {
  const sign = i ? 1 : -1, x = sign * 2.25
  const at = { x: foldRoom.x + x, y: foldRoom.y + 1.23, z: foldRoom.z + 2.48 }
  return { what, sign, x, bit: 1 << i, paint: i ? red : blue, at }
})
const threshold = -.2
const on = s => s.foldOn && s.foldOpen

// Two narrow aisles behind the front edge of the console. Each coloured
// sill marks the start of a run. The main switch stays on the safe side.
function aisle(s) {
  if (!on(s) || s.mode !== 'walk' || !story()) return
  const dx = s.x - foldRoom.x, dz = s.z - foldRoom.z
  if (dz > threshold && dz < 2.8 && abs(dx) > 1.3 && abs(dx) < 3.3) return runs[dx > 0 ? 1 : 0]
}

export function hatchClimate(s, feet) {
  if (!(feet >= foldRoom.y - .2 && feet < foldRoom.balcony)) return null
  return aisle(s)?.what ?? null
}

export function hatchTarget(s, walkEye, offBy) {
  const run = aisle(s)
  if (!run || s.hatchMask & run.bit || s.target || s.jump || s.ride || s.swimming || s.climb ||
      s.hold || s.cast || s.wave || s.seat || s.seatMotion || s.onShoulders || s.binoculars) return
  const eye = walkEye(), { what, at } = run
  if (eye <= foldRoom.y || eye >= foldRoom.balcony || s.z >= at.z) return
  const d = Math.hypot(s.x - at.x, eye - at.y, s.z - at.z)
  if (d > 1.95) return
  const off = offBy(at)
  if (off < Math.min(.27, .07 + atan2(.16, d))) return { kind: 'hatch', what, at, off }
}

const charcoal = 0x263738, cream = 0xffefc9, gold = 0xe9ae5d
let cube
const box = (x, y, z, w, h, d, paint, angle = 0) =>
  part(cube ??= new T.BoxGeometry(), paint).scale(w, h, d).rotateZ(angle).translate(x, y, z)
const disc = (x, y, z, r, paint) =>
  part(new T.CircleGeometry(r, 36).rotateY(PI).translate(x, y, z), paint)

// The clock, grating and rails sit against the back wall, clear of the
// walking space down to the closest point a player can stand.
function cabinet({ x, paint }) {
  const pieces = [
    box(0, 1.39, 2.735, 1.23, 1.93, .07, iron),
    box(0, 1.395, 2.657, 1.17, 1.88, .133, paint),
    box(0, 1.87, 2.57, 1.12, .86, .05, enamel),
    disc(0, 1.87, 2.542, .395, steel), disc(0, 1.87, 2.54, .375, brass),
    disc(0, 1.87, 2.538, .355, cream),
    box(0, 1.368, 2.556, .52, .103, .092, brass),
    box(0, 1.368, 2.506, .461, .071, .01, charcoal),
    box(0, .843, 2.567, .99, .615, .059, iron),
    box(0, .84, 2.531, .91, .536, .022, charcoal),
    box(0, .051, threshold, 1.89, .003, .187, steel),
    box(0, .054, threshold, 1.89, .003, .12, paint),
  ]
  for (let i = -6; i <= 6; i++)
    pieces.push(box(.14 * i, .057, threshold, .064, .003, .089, enamel))
  // The four long stops and the little intervening ticks match the hand dial.
  for (let i = -18; i <= 18; i++) {
    const a = i * PI / 30, long = (i + 18) % 12 === 0
    pieces.push(box(0, .29, 2.533, long ? .02 : .008, long ? .071 : i % 3 ? .023 : .043,
      .005, i < -11 ? blue : i > 11 ? red : charcoal).rotateZ(a).translate(0, 1.87, 0))
  }
  for (const side of [-1, 1]) {
    const u = .658 * side
    pieces.push(
      box(u, 1.37, 2.61, .061, 1.94, .07, copper),
      box(u, 1.37, 2.569, .023, 1.94, .025, 0xe6a480),
      box(u, .383, 2.611, .088, .079, .089, steel),
      box(.51 * side, 1.87, 2.544, .034, .773, .027, brass),
    )
    for (const y of [.74, 1.405, 2.18])
      pieces.push(box(u, y, 2.6, .113, .096, .134, steel))
  }
  for (let i = 0; i < 5; i++) pieces.push(box(0, .63 + i * .103, 2.473, .94, .051, .073, steel))
  return merge(pieces).translate(x, 0, 0)
}

function running({ x, sign }) {
  const pieces = []
  for (let i = 0; i < 5; i++) {
    const y = .677 + i * .103
    pieces.push(box(0, y, 2.5, .894, .058, .052, sign < 0 ? 0x8ccbdd : 0xe8652d),
      box(0, y, 2.468, .8, .021, .02, sign < 0 ? 0xdeffff : 0xffcc67))
  }
  if (sign < 0) {
    for (let i = 0; i < 3; i++)
      pieces.push(box(0, 1.714, 2.525, .016, .16, .008, blue, i * PI / 3))
    pieces.push(box(0, .564, 2.45, 1.03, .054, .066, 0xddf2ee))
    for (let i = -6; i <= 6; i++) {
      const h = .085 + .193 * sin(i * 11 + .3) ** 2
      pieces.push(part(new T.ConeGeometry(.036, h, 5).rotateX(PI)
        .translate(.077 * i, .56 - h / 2, 2.453), i % 2 ? 0xc8e8fa : 0x9dd6e6))
    }
  } else {
    // Three heat waves etched into the enamel, visible when the bars heat up.
    for (const side of [-1, 0, 1]) for (let i = 0; i < 3; i++)
      pieces.push(box(side * .068, 1.67 + .044 * i, 2.525, .013, .057, .008, red, i === 1 ? -.5 : .5))
  }
  return merge(pieces).translate(x, 0, 0)
}

function coupon({ paint }) {
  const shape = new T.Shape()
  shape.moveTo(-.169, .17).lineTo(.169, .17).lineTo(.169, -.077)
    .lineTo(.141, -.105).lineTo(-.141, -.105).lineTo(-.169, -.077).closePath()
  const hole = new T.Path()
  hole.absarc(.119, -.051, .017, 0, PI * 2, true)
  shape.holes.push(hole)
  const pieces = [
    part(new T.ExtrudeGeometry(shape, { depth: .01, bevelEnabled: false, curveSegments: 5 }), gold),
    box(0, .091, -.001, .338, .022, .004, paint),
    box(-.108, -.061, -.002, .079, .013, .005, copper),
  ]
  // Three turns between two retaining stitches, like the jacket lining.
  for (const r of [.043, .055, .067])
    pieces.push(part(new T.RingGeometry(r - .004, r + .004, 24).rotateY(PI).translate(0, 0, -.004), 0x833822))
  for (const side of [-1, 1]) pieces.push(box(0, side * .055, -.006, .012, .035, .003, cream))
  return merge(pieces).rotateX(.35)
}

// Same baked lighting as the clock cabinet, including when the yard is dark.
function mesh(root, shape, material) {
  const { color, normal } = shape.attributes
  for (let i = 0; i < color.count; i++) {
    const light = .64 + .32 * normal.getY(i) - .33 * normal.getZ(i) + .11 * normal.getX(i)
    color.setXYZ(i, color.getX(i) * light, color.getY(i) * light, color.getZ(i) * light)
  }
  const item = new T.Mesh(shape, material)
  root.add(item)
  return item
}

export function hatchView(scene, reduced) {
  let root, vents, stations
  return (s, time = 0) => {
    const near = story() && s.mode === 'walk' && (s.foldSlide > 0 || s.foldOpen) &&
      (s.x - foldRoom.x) ** 2 + (s.z - foldRoom.z) ** 2 < 24 ** 2
    if (root) root.visible = near
    if (!near) return
    if (!root) {
      root = new T.Group()
      root.position.copy(foldRoom)
      scene.add(root)
      const mat = new T.MeshBasicMaterial({ vertexColors: true })
      mesh(root, merge(runs.map(cabinet)), mat)
      vents = mesh(root, merge(runs.map(running)), mat)
      const hand = merge([box(0, .119, 0, .022, .329, .016, iron), disc(0, 0, -.012, .044, brass)])
      stations = runs.map(run => {
        const needle = mesh(root, hand.clone(), mat)
        needle.position.set(run.x, 1.87, 2.497)
        const ticket = mesh(root, coupon(run), mat)
        ticket.position.copy(run.at).sub(root.position)
        return { needle, ticket, ...run }
      })
    }
    vents.visible = !!on(s)
    for (const { bit, sign, needle, ticket } of stations) {
      ticket.visible = vents.visible && !(s.hatchMask & bit)
      needle.rotation.z = vents.visible ? sign * (1.62 + (reduced ? 0 : .036 * sin(8 * time + sign))) : 0
    }
  }
}
