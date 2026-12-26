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

function wheel() {
  const { turn, rod, slab, finish } = pieces()
  turn(tyre, 0, 0, 0, [[.302, -.014], [.323, -.022], [.345, -.008], [.345, .008],
    [.323, .022], [.302, .014], [.302, -.014]], 1, 40).rotateZ(PI / 2)
  turn(silver, 0, 0, 0, [[.306, .014], [.291, .012], [.291, -.012], [.306, -.014]], 1, 40).rotateZ(PI / 2)
  rod(silver, [-.065, 0, 0], [.065, 0, 0], .022)
  for (let i = 0; i < 16; i++) {
    const a = i * PI / 8
    rod(silver, [i % 2 ? .032 : -.032, 0, 0], [0, .3 * cos(a), .3 * sin(a)], .0023, .0023, 3)
  }
  slab(0xe99e35, 0, .235, .045, .012, .027, .1)
  return finish()
}

function mudguard(parts, tint, z) {
  const arch = []
  for (let i = 0; i <= 9; i++) {
    const a = .07 + i * .29
    arch.push([0, .345 + .373 * sin(a), z + .373 * cos(a)])
  }
  parts.wire(tint, .019, ...arch)
  for (const s of sides) parts.rod(silver, [s * .037, .345, z], [0, .39, z + .37], .004)
}

function frame(tint) {
  const parts = pieces(), { rod, slab, oval, ring } = parts
  const post = [0, .76, .21], head = [0, .8, -.38], low = [0, .68, -.417], hub = spindle.toArray()
  mudguard(parts, tint, .52)
  for (const s of sides) {
    const end = [s * .047, .345, .52]
    rod(tint, end, post, .012)
    rod(tint, end, hub, .014)
    rod(silver, end, [s * .06, .755, .59], .007)
    rod(silver, [0, .8, .222], [s * .055, .755, .352], .006)
    rod(tyre, [.058, .345 + s * .037, .52], [.058, .29 + s * .09, .08], .006)
  }
  rod(tint, post, head, .018)
  rod(tint, hub, low, .022)
  rod(tint, hub, post, .021)
  rod(tint, head, low, .024)
  rod(silver, post, [0, .89, .248], .014)
  rod(steel, [-.04, .307, .134], [.04, .307, .134], .016)
  oval(leather, 0, .89, .233, .092, .038, .122)
  oval(leather, 0, .889, .138, .046, .029, .072)
  slab(silver, 0, .755, .544, .139, .021, .43)
  slab(0xc5372c, 0, .743, .767, .065, .055, .027)
  ring(silver, 0, 0, 0, .09, .009).rotateY(PI / 2).translate(.058, .29, .08)
  return parts.finish()
}

function fork(tint) {
  const parts = pieces(), { rod, oval, wire, turn } = parts
  mudguard(parts, tint, -.52)
  rod(silver, [0, .775, -.388], [0, 1, -.319], .015)
  rod(silver, [0, .81, -.377], [0, .82, -.46], .01)
  rod(steel, [0, .835, -.43], [0, .835, -.5], .022, .052, 16)
  oval(0xffecbf, 0, .835, -.502, .048, .048, .018)
  wire(silver, .014, [-.2, 1.04, -.337], [-.136, 1.024, -.37], [0, 1, -.319],
    [.136, 1.024, -.37], [.2, 1.04, -.337])
  rod(steel, [0, .997, -.319], [0, 1.02, -.319], .026)
  rod(silver, [0, 1.02, -.319], [0, 1.028, -.319], .012, .012, 6)
  for (const s of sides) {
    wire(tint, .014, [.05 * s, .345, -.52], [.04 * s, .645, -.434], [0, .73, -.402])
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
  for (const s of sides) {
    crank.rod(silver, [0, 0, 0], [s * .093, 0, 0], .022)
    crank.rod(silver, [s * .093, 0, 0], [s * .093, s * .16, 0], .015)
    crank.rod(silver, [s * .093, s * .16, 0], [s * .145, s * .16, 0], .01)
    step.slab(0xe99e35, 0, 0, s * .045, .066, .011, .005)
    stand.rod(steel, [s * .03, 0, 0], [s * .13, -.307, 0], .009)
  }
  step.slab(tyre, 0, 0, 0, .097, .024, .091)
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
