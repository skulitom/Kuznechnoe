import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { roadsterTint } from './anglerPath.js'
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
  wire(tyre, .0035, [0, .81, -.377], [-.017, .825, -.327], [-.014, .811, -.183],
    [-.014, .787, .097], [-.022, .779, .195], [-.065, .741, .285], [-.048, .579, .34])
  for (const [y, z] of [[.811, -.183], [.787, .097]]) {
    rod(steel, [-.014, y, z], [-.014, y, z + .014], .006, .006, 6)
  }
  for (const side of sides) {
    rod(steel, [.022 * side, .579, .34], [.058 * side, .579, .34], .011)
  }
  carrier(parts)
  if (tint === roadsterTint) {
    parts.slab(0xd87423, 0, .839, .53, .34, .174, .327)
    parts.slab(0xf1ae40, 0, .938, .53, .35, .04, .337)
    for (const side of sides) parts.slab(leather, side * .1, .861, .53, .027, .206, .344)
  }
  saddle(parts)
  return parts.finish()
}

function lamp({ rod, turn, oval }) {
  rod(steel, [0, .823, -.374], [0, .826, -.49], .009)
  // Pressed shell, rolled chrome bezel and domed glass.
  turn(steel, 0, 0, 0, [[0, 0], [.026, .009], [.047, .034], [.054, .068], [.054, .083]])
    .rotateX(-PI / 2).translate(0, .858, -.428)
  turn(silver, 0, 0, 0, [[.053, 0], [.057, .003], [.057, .014], [.05, .019], [.046, .017]])
    .rotateX(-PI / 2).translate(0, .858, -.504)
  oval(0xf3dcaa, 0, .858, -.519, .048, .048, .013, 0, 14)
  oval(0xfff5dc, -.014, .875, -.531, .012, .005, .002, .55, 7)
  for (const s of sides) rod(silver, [.032 * s, .842, -.462], [.047 * s, .842, -.462], .007, .007, 6)
}

function bell({ rod, turn, slab }) {
  const x = -.126, z = -.368
  rod(steel, [x, 1.016, z], [x, 1.053, z], .015)
  rod(tyre, [x, 1.049, z], [x, 1.055, z], .033, .033, 16)
  const dome = turn(brass, x, 1.054, z, [[.037, 0], [.038, .004], [.036, .006],
    [.035, .013], [.029, .024], [.018, .031], [.007, .033]], 1, 20)
  // The brass catches a narrow highlight at the turned lip.
  const shades = [0x815021, 0xffdf8c, 0xae702e, 0xc4893b, 0xe6b95e, 0xffe59b, 0xd19a4b].map(c => new T.Color(c))
  const { color } = dome.attributes
  for (let i = 0; i < color.count; i++) shades[i % shades.length].toArray(color.array, i * 3)
  rod(steel, [x, 1.084, z], [x, 1.09, z], .008, .007, 8)
  slab(tyre, x, 1.09, z, .01, .001, .002)
  rod(silver, [x, 1.046, z], [-.158, 1.058, -.317], .005)
  slab(tyre, -.158, 1.058, -.317, .025, .012, .02, -.2)
}

function grips({ rod, wire, turn, oval }, side) {
  const at = t => [side * (.246 + .054 * t), 1.04, -.314 + .027 * t]
  const rubber = [[.021, -.054], [.022, -.05], [.019, -.046]]
  for (let i = -4; i <= 4; i++) rubber.push([.02, .01 * i], [.019, .01 * i + .004])
  rubber.push([.021, .049], [.021, .056])
  const grip = turn(tyre, 0, 0, 0, rubber, 1, 10)
  grip.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0),
    new T.Vector3(side, 0, .5).normalize())).translate(...at(0))
  rod(steel, at(-1.23), at(-.98), .021, .021, 10)
  rod(silver, at(-1.04), at(-.87), .024, .024, 12)
  rod(silver, at(.89), at(.99), .022, .022, 12)
  rod(tyre, at(.99), at(1.07), .021, .017, 12)
  rod(steel, at(1.05), at(1.09), .011, .011, 8)
  // Each lever starts at a pinned perch and ends in a rounded tip.
  const pivot = [.191 * side, 1.025, -.395]
  rod(steel, at(-1.14), pivot, .014, .012)
  rod(silver, [.191 * side, 1.012, -.395], [.191 * side, 1.04, -.395], .008, .008, 6)
  wire(silver, .0065, pivot, [.214 * side, 1.02, -.396], [.26 * side, 1.014, -.373], [.295 * side, 1.01, -.364])
  oval(silver, .295 * side, 1.01, -.364, .01, .009, .009, 0, 7)
  rod(silver, pivot, [.162 * side, 1.019, -.43], .006)
}

function fork(tint) {
  const parts = pieces(), { rod, wire } = parts
  mudguard(parts, tint, -.52)
  rod(steel, [0, .736, -.399], [0, .775, -.388], .025)
  rod(tint, [-.04, .739, -.399], [.04, .739, -.399], .016)
  rod(silver, [0, .775, -.388], [0, 1, -.319], .015)
  rod(steel, [0, .812, -.374], [0, .844, -.366], .024)
  rod(silver, [0, .838, -.368], [0, .85, -.365], .026)
  lamp(parts)
  wire(silver, .014, [-.2, 1.04, -.337], [-.136, 1.024, -.37], [0, 1, -.319],
    [.136, 1.024, -.37], [.2, 1.04, -.337])
  // Clamp and recessed hex bolt on the stem.
  rod(steel, [0, .97, -.328], [0, 1, -.319], .018, .024)
  rod(steel, [-.024, 1, -.319], [.024, 1, -.319], .022, .022, 12)
  rod(silver, [0, 1.015, -.319], [0, 1.024, -.319], .016, .014, 12)
  rod(steel, [0, 1.024, -.319], [0, 1.028, -.319], .009, .009, 6)
  rod(tyre, [0, 1.028, -.319], [0, 1.029, -.319], .005, .005, 6)
  for (const s of sides) {
    rod(silver, [.022 * s, 1, -.319], [.032 * s, 1, -.319], .024, .022, 12)
    wire(tint, .013, [.05 * s, .345, -.52], [.046 * s, .48, -.48], [.042 * s, .739, -.399])
    rod(steel, [.036 * s, .639, -.5], [.046 * s, .639, -.43], .008)
    rod(tyre, [.021 * s, .641, -.498], [.04 * s, .641, -.498], .008)
    grips(parts, s)
  }
  wire(tyre, .0035, [-.162, 1.019, -.43], [-.103, .984, -.5],
    [-.081, .912, -.524], [-.067, .796, -.504], [-.043, .639, -.46])
  // The rear brake housing returns to the steering axis at the headset.
  wire(tyre, .0035, [.162, 1.019, -.43], [.108, .999, -.472],
    [.03, .969, -.471], [-.064, .917, -.441], [-.061, .846, -.395], [0, .81, -.377])
  bell(parts)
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

// Build each shape once. A negative red channel marks just the enamel
// on the templates. All three finishes share positions, normals and indices.
const primer = new T.Color(-1, 0, 0)
const enamels = new Map()
let shared, parked

function enamel(shape, tint) {
  const { position, normal, color } = shape.attributes
  const coat = new T.Color(tint)
  const colors = new T.Uint16BufferAttribute(color.count * 3, 3, true)
  for (let i = 0; i < color.count; i++) {
    if (color.getX(i) < 0) colors.setXYZ(i, coat.r, coat.g, coat.b)
    else colors.setXYZ(i, color.getX(i), color.getY(i), color.getZ(i))
  }
  return new T.BufferGeometry().setIndex(shape.index).setAttribute('position', position)
    .setAttribute('normal', normal).setAttribute('color', colors)
}

export function cycleModel(scene, tint) {
  if (!shared) {
    shared = fittings()
    enamels.set(primer, { frame: frame(primer), fork: fork(primer) })
  }
  if (!enamels.has(tint)) {
    const base = enamels.get(primer)
    enamels.set(tint, { frame: tint === roadsterTint ? frame(tint) : enamel(base.frame, tint), fork: enamel(base.fork, tint) })
  }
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
function rackShape() {
  const bike = cycleModel(new T.Group(), primer).pose({ x: 0, y: 0, z: 0, yaw: -PI / 2 })
  bike.updateMatrixWorld()
  const parts = []
  bike.traverse(m => {
    if (m.isMesh) parts.push(m.geometry.clone().applyMatrix4(m.matrixWorld))
  })
  return mergeGeometries(parts)
}

export function bicycle(tint) {
  return enamel(parked ??= rackShape(), tint)
}
