import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { pieces } from './pickerModel.js'

const { PI, sin, cos } = Math
const silver = 0xb5b6ad, steel = 0x626666, tyre = 0x282626, leather = 0x4d3025, brass = 0xe6b95e
const sides = [-1, 1], axle = new T.Vector3(0, .345, -.52), spindle = new T.Vector3(0, .29, .08)
const steering = new T.Vector3(0, .455, .14).normalize()
const paint = new T.MeshLambertMaterial({ vertexColors: true, userData: { late: true } })

// In frame coordinates. Both the rider's hands and the fork turn about the
// sloping head tube, so a grip comes up a little as it swings back.
export function cycleGrip(side, steer, out = new T.Vector3()) {
  return out.set(.246 * side, 1.04, -.314).sub(axle).applyAxisAngle(steering, steer).add(axle)
}

export function cyclePedal(side, crank, out = new T.Vector3()) {
  return out.set(.145 * side, .16 * side * cos(crank), -.16 * side * sin(crank)).add(spindle)
}

// Turn a section around the wheel axle. A partial turn makes a rolled
// mudguard with a lip on each edge instead of a round tube.
function rim(parts, color, profile, n, start, arc) {
  const section = profile.map(([r, x]) => new T.Vector2(r, x))
  return parts.add(new T.LatheGeometry(section, n, start, arc).rotateZ(PI / 2), color)
}

function wheel() {
  const parts = pieces(), { rod, slab } = parts
  const rubber = rim(parts, tyre, [[.303, -.014], [.31, -.019], [.325, -.021],
    [.34, -.015], [.345, -.007], [.345, .007], [.34, .015], [.325, .021],
    [.31, .019], [.303, .014]], 40)
  // A faded gum sidewall, with dark rubber around the tread.
  const { color } = rubber.attributes
  const gum = new T.Color(0xab8355)
  for (let i = 0; i < color.count; i++) {
    const row = i % 10
    if (row === 1 || row === 8) color.setXYZ(i, gum.r, gum.g, gum.b)
  }
  rim(parts, silver, [[.304, .014], [.292, .012], [.288, 0], [.292, -.012], [.304, -.014]], 40)
  rod(steel, [-.064, 0, 0], [.064, 0, 0], .012)
  rod(silver, [-.03, 0, 0], [.03, 0, 0], .018)
  for (const s of sides) {
    rod(steel, [.026 * s, 0, 0], [.031 * s, 0, 0], .03, .03, 12)
    rod(silver, [.059 * s, 0, 0], [.068 * s, 0, 0], .015, .013, 6)
  }
  // Alternate the leading and trailing spokes on each hub flange.
  for (let i = 0; i < 24; i++) {
    const a = i * PI / 12, b = a + (i & 2 ? 1 : -1) * PI / 3
    rod(silver, [i % 2 ? .03 : -.03, .024 * cos(b), .024 * sin(b)],
      [0, .293 * cos(a), .293 * sin(a)], .00165, .00165, 3)
  }
  rod(tyre, [0, -.29, .035], [0, -.26, .032], .004, .003, 5)
  slab(steel, 0, .235, .03, .012, .027, .092)
  slab(0xf4a634, 0, .235, .03, .015, .021, .085)
  return parts.finish()
}

function mudguard(parts, tint, z) {
  const front = z < 0, start = front ? -.16 : -.07
  const profile = [[.36, -.029], [.371, -.028], [.378, -.014], [.378, .014],
    [.371, .028], [.36, .029], [.36, .026], [.372, .018], [.372, -.018], [.36, -.026], [.36, -.029]]
  rim(parts, tint, profile, 20, start, (front ? 2.48 : 2.93) - start).translate(0, .345, z)
  for (const s of sides) {
    parts.rod(silver, [s * .045, .345, z], [s * .027, .39, z + .366], .003, .003, 5)
  }
}

function chain(parts) {
  const { rod } = parts
  // The sprocket sits inboard of the stays, on the chainring's plane.
  rod(steel, [.048, .345, .52], [.059, .345, .52], .036, .036, 16)
  for (const s of sides) {
    rod(tyre, [.055, .345 + s * .037, .52], [.055, .29 + s * .094, .08], .0055, .0055, 5)
  }
}

function saddle({ rod, turn, oval }) {
  // Narrow nose, broad sprung rear and a darker rolled edge below the leather.
  const seat = turn(leather, 0, 0, 0, [[0, .068], [.025, .075], [.034, .118],
    [.042, .173], [.081, .229], [.093, .286], [.084, .323], [.062, .338], [0, .345]], .33)
  const { position, color } = seat.attributes
  const hide = new T.Color(0x884931), edge = new T.Color(0x311e19)
  for (let i = 0; i < position.count; i++) {
    const tint = position.getZ(i) < -.001 ? hide : edge
    color.setXYZ(i, tint.r, tint.g, tint.b)
  }
  seat.rotateX(PI / 2).translate(0, .896, 0)
  for (const s of sides) {
    rod(steel, [s * .019, .881, .105], [s * .049, .836, .275], .006, .006, 6)
    rod(steel, [0, .853, .235], [s * .05, .84, .275], .006, .006, 6)
    turn(steel, s * .05, .835, .275, [[.017, 0], [.021, .006], [.014, .011],
      [.021, .017], [.014, .022], [.021, .028], [.018, .042]], 1, 8)
    for (const [x, z] of [[.085, .244], [.092, .286], [.083, .323]]) {
      oval(brass, s * x, .899, z, .004, .004, .004, 0, 6)
    }
  }
}

function carrier({ rod, slab, wire }) {
  // Tubular rack with a sprung parcel clip and a recessed rear reflector.
  for (const s of sides) {
    const x = s * .066
    rod(silver, [x, .345, .52], [x, .755, .646], .006, .006, 6)
    rod(silver, [x, .345, .52], [x, .755, .436], .006, .006, 6)
    rod(steel, [0, .788, .218], [x, .755, .36], .006)
    rod(silver, [x, .755, .34], [x, .755, .764], .008)
    rod(steel, [s * .042, .755, .734], [s * .042, .717, .77], .006)
  }
  for (const z of [.344, .45, .584, .688, .76]) {
    rod(silver, [-.067, .755, z], [.067, .755, z], .006, .006, 6)
  }
  wire(steel, .005, [-.042, .754, .45], [-.042, .77, .486], [-.042, .77, .668],
    [-.035, .794, .72], [.035, .794, .72], [.042, .77, .668], [.042, .77, .486], [.042, .754, .45])
  slab(steel, 0, .721, .773, .099, .054, .02)
  slab(0x8c1616, 0, .721, .786, .089, .044, .012)
  slab(0xf03821, 0, .727, .794, .079, .022, .005)
}

function bands(parts, from, to, radius) {
  const at = t => from.map((v, i) => v + (to[i] - v) * t)
  for (const [a, b, color] of [[.12, .134, brass], [.15, .22, 0xedd6a0], [.236, .245, brass]]) {
    parts.rod(color, at(b), at(a), radius)
  }
}

function frame(tint) {
  const parts = pieces(), { rod, wire } = parts
  const post = [0, .76, .21], head = [0, .813, -.376], low = [0, .775, -.388], hub = spindle.toArray()
  mudguard(parts, tint, .52)
  chain(parts)
  for (const s of sides) {
    const end = [s * .064, .345, .52]
    wire(tint, .009, end, [s * .045, .665, .287], post)
    wire(tint, .011, end, [s * .045, .305, .14], [s * .03, .29, .08])
  }
  rod(tint, post, head, .018)
  wire(tint, .02, hub, [0, .58, -.16], low)
  rod(tint, hub, post, .021)
  rod(tint, head, low, .024)
  rod(silver, post, [0, .855, .237], .014)
  rod(steel, [-.04, .307, .134], [.04, .307, .134], .016)
  rod(steel, [-.046, .29, .08], [.046, .29, .08], .029)
  rod(steel, [0, .753, .208], [0, .786, .217], .024)
  rod(silver, [0, .785, .217], [0, .794, .219], .022)
  // Bridges fasten the guard to the stays on either side of the tyre.
  rod(tint, [-.045, .648, .295], [.045, .648, .295], .008)
  rod(tint, [0, .399, .11], [0, .436, .157], .009)
  bands(parts, head, post, .019)
  bands(parts, post, hub, .022)
  carrier(parts)
  saddle(parts)
  return parts.finish()
}

function fork(tint) {
  const parts = pieces(), { rod, oval, wire, turn } = parts
  mudguard(parts, tint, -.52)
  rod(steel, [0, .736, -.399], [0, .775, -.388], .025)
  rod(tint, [-.04, .739, -.399], [.04, .739, -.399], .016)
  rod(silver, [0, .775, -.388], [0, 1, -.319], .015)
  rod(silver, [0, .81, -.377], [0, .82, -.46], .01)
  rod(steel, [0, .835, -.43], [0, .835, -.5], .022, .052, 16)
  oval(0xffecbf, 0, .835, -.502, .048, .048, .018)
  wire(silver, .014, [-.2, 1.04, -.337], [-.136, 1.024, -.37], [0, 1, -.319],
    [.136, 1.024, -.37], [.2, 1.04, -.337])
  rod(steel, [0, .997, -.319], [0, 1.02, -.319], .026)
  rod(silver, [0, 1.02, -.319], [0, 1.028, -.319], .012, .012, 6)
  for (const s of sides) {
    wire(tint, .013, [.05 * s, .345, -.52], [.046 * s, .48, -.48], [.042 * s, .739, -.399])
    rod(steel, [.03 * s, .639, -.452], [.054 * s, .639, -.452], .014)
    // Swept grips, lock rings and the short brake lever just ahead of each hand.
    const at = t => [s * (.246 + .054 * t), 1.04, -.314 + .027 * t]
    rod(tyre, at(-1), at(1), .021, .021, 12)
    rod(silver, at(-1.18), at(-1), .022)
    rod(steel, at(.94), at(1.06), .022)
    for (const t of [-.87, .78]) rod(0x454340, at(t), at(t + .08), .022)
    rod(steel, at(-1.1), [.194 * s, 1.018, -.396], .012)
    wire(silver, .007, [.19 * s, 1.018, -.389], [.231 * s, 1.013, -.383], [.285 * s, 1.007, -.354])
    wire(tyre, .004, [.194 * s, 1.018, -.396], [.095 * s, .992, -.513],
      [-.074 * s, .865, -.526], [-.046 * s, .746, -.44], [-.042 * s, .639, -.452])
  }
  // Thumb bell on the left, with its steel clapper and a brass dome.
  rod(steel, [-.131, 1.02, -.37], [-.131, 1.058, -.37], .018)
  turn(brass, -.131, 1.054, -.37, [[.037, 0], [.036, .009], [.031, .023], [.018, .032], [0, .034]])
  rod(silver, [-.131, 1.046, -.37], [-.16, 1.063, -.327], .005)
  oval(tyre, -.16, 1.063, -.327, .012, .008, .014)
  return parts.finish().translate(0, -axle.y, -axle.z)
}

function fittings() {
  const crank = pieces(), step = pieces(), stand = pieces()
  // Chainring and spider turn with the crank, independent of the wheels.
  rim(crank, steel, [[.096, -.004], [.096, .004], [.076, .004], [.076, -.004], [.096, -.004]], 24).translate(.055, 0, 0)
  for (let i = 0; i < 5; i++) {
    const a = 2 * PI * i / 5, y = .082 * cos(a), z = .082 * sin(a)
    crank.rod(silver, [.061, 0, 0], [.061, y, z], .013, .008, 5)
    crank.rod(brass, [.066, y, z], [.072, y, z], .005, .005, 6)
  }
  for (const s of sides) {
    crank.rod(silver, [0, 0, 0], [s * .093, 0, 0], .022)
    crank.rod(silver, [s * .093, 0, 0], [s * .093, s * .16, 0], .015)
    crank.rod(silver, [s * .093, s * .16, 0], [s * .145, s * .16, 0], .01)
    step.slab(silver, s * .044, 0, 0, .01, .023, .093)
    step.slab(tyre, 0, 0, s * .036, .086, .024, .022)
    step.slab(0xe99e35, 0, 0, s * .047, .066, .011, .005)
    stand.rod(steel, [s * .03, 0, 0], [s * .13, -.298, 0], .009)
    stand.slab(tyre, s * .13, -.299, 0, .028, .016, .043)
  }
  step.rod(steel, [-.046, 0, 0], [.046, 0, 0], .01)
  return { wheel: wheel(), crank: crank.finish(), pedal: step.finish(), stand: stand.finish() }
}

const enamels = new Map()
let shared

export function cycleModel(scene, tint) {
  shared ??= fittings()
  if (!enamels.has(tint)) enamels.set(tint, { frame: frame(tint), fork: fork(tint) })
  const parts = enamels.get(tint), bike = new T.Group()
  function mount(name, shape, parent = bike) {
    const mesh = new T.Mesh(shape, paint)
    mesh.name = name
    mesh.receiveShadow = mesh.castShadow = true
    parent.add(mesh)
    return mesh
  }
  mount('Frame', parts.frame)
  const bars = mount('Fork', parts.fork), front = mount('Front wheel', shared.wheel, bars)
  const rear = mount('Rear wheel', shared.wheel), crank = mount('Crank', shared.crank)
  const stand = mount('Stand', shared.stand), pedals = sides.map(s => mount(s < 0 ? 'Left pedal' : 'Right pedal', shared.pedal))
  bars.position.copy(axle)
  rear.position.set(0, axle.y, -axle.z)
  crank.position.copy(spindle)
  stand.position.set(0, .307, .134)
  bike.visible = false
  bike.pose = p => {
    bike.position.set(p.x, p.y, p.z)
    bike.rotation.set(p.pitch ?? 0, p.yaw, p.lean ?? 0, 'YXZ')
    bars.quaternion.setFromAxisAngle(steering, p.steer ?? 0)
    front.rotation.x = rear.rotation.x = -(p.wheel ?? 0)
    crank.rotation.x = -(p.crank ?? 0)
    stand.rotation.x = p.parked ? 0 : -PI / 2
    for (let i = 0; i < 2; i++) cyclePedal(sides[i], p.crank ?? 0, pedals[i].position)
    return bike
  }
  scene.add(bike)
  return bike
}

// Parked shop bikes face +X along the railing. Keep each a single draw
// until somebody borrows it, using the same fittings as the moving one.
export function bicycle(tint) {
  const bike = cycleModel(new T.Group(), tint).pose({ x: 0, y: 0, z: 0, yaw: -PI / 2 })
  bike.updateMatrixWorld()
  const parts = []
  bike.traverse(m => {
    if (m.isMesh) parts.push(m.geometry.clone().applyMatrix4(m.matrixWorld))
  })
  return mergeGeometries(parts)
}
