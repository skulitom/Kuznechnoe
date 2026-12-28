import * as T from 'three'
import { gloss, merge, part, solid } from './foodParts.js'
import { returnKnot } from './returnKnot.js'
import { blue, red, steel, iron, enamel, brass, copper } from './strandFinish.js'

const { PI, sin, cos } = Math
const tau = 2 * PI, tin = 0xb5b7ac, porcelain = 0xf5edda, rubber = 0x292f2e
const ring = (r, wire, color, n = 24) => part(new T.TorusGeometry(r, wire, 5, n), color)
const band = (y, r, wire, color) => ring(r, wire, color).rotateX(PI / 2).translate(0, y, 0)
const bar = (w, h, d, color) => part(new T.BoxGeometry(w, h, d), color)
const metres = parts => merge(parts).scale(.001, .001, .001)

// A raised shop number on both castings. Part of the handle, so the
// tool on the ground, in the hand and under the lens has the same mark.
function foundryMark() {
  const pieces = [bar(35, 13, 3, brass).translate(0, 130, 22)]
  for (const [x, digit] of [[-12, '7'], [-4, '-'], [4, '2'], [12, '0']]) {
    const glyph = { 7: 'abc', '-': 'g', 2: 'abged', 0: 'abcdef' }[digit]
    for (const segment of glyph) {
      const slot = 'abcdefg'.indexOf(segment)
      const dx = [0, 2.5, 2.5, 0, -2.5, -2.5, 0][slot], dy = [4, 2, -2, -4, -2, 2, 0][slot]
      pieces.push(bar(dx ? 1.35 : 6, dx ? 5 : 1.35, .8, iron).translate(x + dx, 130 + dy, 23.8))
    }
  }
  return pieces
}

// Turned profiles are in millimetres. The grip sits 71 mm into the glove.
function handle(paint, neck) {
  const parts = [
    solid([[0, 0], [0, 16], [3, 20], [9, 21], [14, 18], [104, 18], [114, 22], [122, 22], [124, 0]], rubber, 20),
    solid([[115, 0], [115, 22], [117, 24], [123, 24], [134, 18], [141, 18], [141, 0]], paint, 20),
    band(7, 20, 1.5, brass), band(121, 24, 1.2, enamel),
    solid([[136, 16], [138, 19], [neck, 19], [neck, 0]], enamel, 20),
    band(145, 19, 1.5, steel),
    bar(10, 9, 12, steel).translate(-18, 129, 0),
    ...foundryMark(),
  ]
  for (let i = 0; i < 8; i++)
    parts.push(solid([[0, 18], [1, 19], [10, 19], [11, 18]], i === 1 ? paint : iron, 16).translate(0, 16 + 11 * i, 0))
  return parts
}

// A stamped cheek, three spokes and a crank on the near side.
function winch() {
  const parts = [
    solid([[-21, 0], [-21, 37], [21, 37], [21, 0]], 0x93734f, 24).rotateX(PI / 2),
    solid([[-29, 0], [-29, 12], [29, 12], [29, 0]], brass, 12).rotateX(PI / 2),
    bar(11, 2, 59, iron).rotateZ(.5),
    bar(11, 31, 6, steel).translate(0, -14, 30),
    solid([[30, 0], [30, 4], [35, 7], [48, 7], [50, 5], [50, 0]], enamel, 12).rotateX(PI / 2).translate(0, -28, 0),
  ]
  for (let i = -4; i <= 4; i++) parts.push(ring(37, 2.4, i === 3 ? brass : 0xc0a678).translate(0, 0, 4.7 * i))
  for (const side of [-1, 1]) {
    const cheek = solid([[19, 32], [19, 44], [21, 46], [25, 46], [27, 44], [27, 33], [23, 31], [19, 32]], blue, 24)
    parts.push(cheek.rotateX(side * PI / 2), ring(42, 1.3, tin).translate(0, 0, side * 27),
      ring(14, 3, enamel, 16).translate(0, 0, side * 24))
    for (let i = 0; i < 3; i++) {
      const a = i * tau / 3
      parts.push(bar(11, 25, 5, blue).translate(0, 23, side * 23).rotateZ(a),
        bar(3, 6, 1, enamel).translate(0, 37, side * 27.2).rotateZ(a))
    }
  }
  return metres(parts)
}

function hook() {
  const shape = new T.Shape()
  shape.moveTo(-12, 9).lineTo(-12, 19)
    .bezierCurveTo(-12, 30, -51, 39, -49, 70)
    .bezierCurveTo(-47, 119, 23, 124, 36, 83)
    .quadraticCurveTo(42, 63, 35, 52).lineTo(29, 61)
    .bezierCurveTo(26, 91, -24, 94, -25, 66)
    .bezierCurveTo(-26, 48, 12, 44, 12, 20).lineTo(12, 9).closePath()
  const casting = new T.ExtrudeGeometry(shape, {
    depth: 14, bevelSize: 2, bevelThickness: 3, bevelSegments: 2, curveSegments: 7,
  }).translate(0, 0, -7)
  return metres([
    part(casting, (x, y, z) => Math.abs(z) > 9 ? steel : x > 30 || y > 100 ? tin : iron),
    solid([[-4, 0], [-4, 12], [3, 19], [16, 19], [19, 16], [19, 0]], blue, 20),
    band(15, 19, 1.6, enamel),
    solid([[-21, 0], [-21, 4], [21, 4], [21, 0]], brass, 8).rotateX(PI / 2).translate(0, 8, 0),
  ])
}

function bobbin() {
  const windings = [[-34, 0], [-34, 38]]
  for (let i = -30; i <= 30; i += 5) windings.push([i - 2, 40], [i, 42], [i + 2, 39])
  windings.push([34, 38], [34, 0])
  const parts = [
    solid(windings, (x, y) => y % 5 === 0 ? 0xd48a54 : 0x803d27, 24),
    band(4, 42, 1.7, copper).rotateZ(.26),
  ]
  for (const side of [-1, 1]) {
    const cheek = solid([[32, 0], [32, 50], [34, 52], [40, 52], [43, 49], [43, 0]], red, 24)
    parts.push(cheek.rotateX(side === 1 ? 0 : PI), band(side * 38, 52, 1.5, enamel))
  }
  return metres(parts)
}

function probe() {
  const ribs = [[4, 0], [4, 20], [14, 20], [20, 15]]
  for (let y = 22; y < 78; y += 14) ribs.push([y, 26], [y + 4, 28], [y + 9, 16], [y + 13, 15])
  ribs.push([83, 12], [94, 12], [94, 0])
  return metres([
    solid(ribs, (x, y) => y < 78 && y % 14 === 8 ? enamel : porcelain, 24),
    solid([[-4, 0], [-4, 17], [2, 24], [10, 24], [13, 22], [13, 0]], red, 18),
    band(10, 24, 1.6, brass),
    solid([[90, 0], [90, 14], [101, 14], [102, 7], [113, 7], [116, 5], [116, 0]], brass, 8),
    band(110, 7, 1.7, copper),
  ])
}

const cache = {}
function shapes(kind) {
  if (cache[kind]) return cache[kind]
  const wire = kind === 'wire', paint = wire ? red : blue
  const body = handle(paint, wire ? 158 : 148), socket = wire ? .256 : .237
  if (wire) {
    body.push(
      solid([[235, 0], [235, 20], [243, 28], [249, 28], [254, 23], [254, 0]], enamel, 20),
      bar(10, 86, 4, brass).translate(-18, 199, 48),
    )
    for (let i = -3; i <= 3; i++)
      body.push(bar(i % 2 ? 4 : 8, 1.8, 1, iron).translate(-17, 199 + i * 9, 50))
  } else {
    const thread = (colour, radius, ...path) => {
      const curve = new T.CatmullRomCurve3(path.map(p => new T.Vector3(...p)))
      body.push(part(new T.TubeGeometry(curve, path.length * 2, radius, 5), colour))
    }
    returnKnot(thread, 0, 221, -36, 1, -1)
    body.push(
      solid([[222, 0], [222, 18], [229, 23], [235, 23], [235, 0]], enamel, 20),
      bar(20, 90, 5, steel).translate(0, 187, -30),
      bar(20, 6, 16, steel).translate(0, 145, -23),
      bar(20, 6, 16, steel).translate(0, 229, -23),
    )
  }
  const head = wire ? probe() : hook()
  head.computeBoundingBox()
  return cache[kind] = {
    socket, head, handle: metres(body), reel: wire ? bobbin() : winch(),
    guide: metres([band(-.5, 23, 2.3, steel), band(-3, 23, 1.5, brass)]),
    pin: metres([bar(28, 5, 7, brass), bar(6, 11, 11, red).translate(-13, 0, 0)]),
  }
}

function shell(geometry) {
  const skin = new T.Mesh(geometry, gloss())
  skin.castShadow = true
  return skin
}

export function strandModel(kind) {
  const model = shapes(kind), wire = kind === 'wire'
  const group = new T.Group(), head = shell(model.head), reel = shell(model.reel)
  const guide = shell(model.guide), pin = shell(model.pin)
  guide.userData.strandEye = kind
  head.position.y = guide.position.y = model.socket
  reel.position.y = wire ? .199 : .189
  pin.position.set(-.014, .129, 0)
  group.add(shell(model.handle), reel, guide, pin, head)
  // The geared reel turns with the length of line paid out.
  // A taut line stops it. Pulling the walker toward an anchor winds it
  // back in even while the head stays latched at full extension.
  group.userData.setActive = (cast, eye, reduced, pulse) => {
    head.visible = !cast || cast[3] === 0
    const contact = cast?.[4]
    const length = cast && !reduced ? cast[3] * Math.hypot(cast[0] - eye.x, cast[1] - eye.y, cast[2] - eye.z) : 0
    reel.rotation[wire ? 'y' : 'z'] = length * (wire ? .4 : -.5)
    // A little telltale pops out even when the far end is out of sight.
    pin.position.x = -.014 - (pulse ? .018 : contact >= 0 ? .018 * (reduced ? 1 : sin(PI * contact)) : 0)
  }
  return group
}

export function strandInHand(kind) {
  const group = new T.Group(), tool = strandModel(kind)
  tool.position.y = -.071
  group.add(tool)
  group.userData.setActive = tool.userData.setActive
  return { group, hold: ['wrap'], lips: new T.Vector3(), show() {} }
}

// The hand has already moved but the renderer has not yet propagated its
// matrices. Read the line guide in the current pose, including the wrist.
export function strandMuzzle(camera, kind) {
  if (!kind) return
  let eye
  camera.traverseVisible(o => { if (o.userData.strandEye === kind) eye = o })
  if (!eye) return
  const p = new T.Vector3()
  for (let node = eye; node; node = node.parent)
    p.multiply(node.scale).applyQuaternion(node.quaternion).add(node.position)
  return p
}

// The thread is built one metre long. Stretch it between the two ends,
// leaving the traveller, clasps and the rings at contact at their own size.
function thread(wire) {
  const cord = r => new T.CylinderGeometry(r, r, 1000, 6, 72, true).translate(0, 500, 0)
  const spiral = cord(2.5), { position } = spiral.attributes
  for (let i = 0; i < position.count; i++) {
    const t = position.getY(i) / 1000, a = tau * 6 * t, r = 8 * sin(PI * t)
    position.setX(i, position.getX(i) + r * cos(a))
    position.setZ(i, position.getZ(i) + r * sin(a))
  }
  const line = metres([part(cord(8), wire ? copper : 0xb09d79), part(spiral, wire ? iron : enamel)])
  const clasp = metres([
    solid([[-27, 0], [-27, 15], [-21, 29], [21, 29], [27, 15], [27, 0]], steel, 10),
    band(13, 29, 4, brass), band(-13, 29, 4, brass),
  ])
  const pulse = metres([solid([[-45, 0], [-17, 15], [17, 15], [45, 0]], porcelain, 8), band(0, 16, 3, brass)])
  const ripple = [band(0, 240, 4, enamel), band(0, 160, 3, brass)]
  for (let i = 0; i < 7; i++)
    ripple.push(bar(9, 4, 52, enamel).translate(0, 0, 291).rotateY(i * tau / 7))
  return { line, clasp, pulse, stop: metres(ripple) }
}

let glint
function cast(kind, scene) {
  const model = shapes(kind), parts = model.thread ??= thread(kind === 'wire')
  const group = new T.Group(), head = shell(model.head)
  const line = new T.Mesh(parts.line, gloss()), start = shell(parts.clasp), end = shell(parts.clasp)
  glint ??= new T.MeshBasicMaterial({ vertexColors: true })
  const pulse = new T.Mesh(parts.pulse, glint), stop = new T.Mesh(parts.stop, glint)
  group.add(line, start, end, pulse, head, stop)
  scene.add(group)
  return { group, line, start, end, pulse, head, stop, straight: parts.line, lift: new T.Vector3() }
}

// The wire clears the yard by two extra metres at halfway. Bend only a
// private copy, and only when the endpoints or the length paid out change.
const rise = u => 8 * u * (1 - u)
function arch(shot, up, length, progress) {
  const { lift, straight, line } = shot
  line.geometry = shot.curve ??= straight.clone()
  if (shot.length === length && shot.progress === progress && lift.equals(up)) return
  lift.copy(up)
  shot.length = length
  shot.progress = progress
  const source = straight.attributes.position, dest = line.geometry.attributes.position
  const p = new T.Vector3()
  for (let i = 0; i < source.count; i++) {
    p.fromBufferAttribute(source, i)
    const height = rise(progress * p.y)
    p.y *= length
    p.addScaledVector(up, height)
    dest.setXYZ(i, p.x, p.y, p.z)
  }
  dest.needsUpdate = true
  line.geometry.computeBoundingSphere()
}

// World-space endpoints. A fired tool carries its own head out along the
// growing line. A settled wire keeps the two clasps after the head returns.
export function strandView(scene, reduced = false) {
  const pool = { hook: [], wire: [] }, used = { hook: 0, wire: 0 }
  const up = new T.Vector3(0, 1, 0), direction = new T.Vector3()
  const localUp = new T.Vector3(), inverse = new T.Quaternion()
  return (shots, seconds = 0) => {
    const t = reduced ? 0 : seconds
    used.hook = used.wire = 0
    for (const { kind, from, to, progress = 1, wire, arc, edge, edgeProgress = .4 } of shots) {
      direction.subVectors(to, from)
      const distance = direction.length(), u = Math.min(1, progress), length = distance * u
      if (!(length > .001)) continue
      const slot = used[kind]++
      const shot = pool[kind][slot] ??= cast(kind, scene)
      const { group, line, start, end, pulse, head, stop } = shot
      group.visible = true
      group.position.copy(from)
      group.quaternion.setFromUnitVectors(up, direction.normalize())
      const curved = wire || arc
      localUp.set(0, 0, 0)
      if (curved) {
        localUp.copy(up).applyQuaternion(inverse.copy(group.quaternion).invert())
        arch(shot, localUp, length, u)
      } else line.geometry = shot.straight
      line.rotation.y = curved ? 0 : -t * 1.8
      head.visible = !wire
      head.scale.setScalar(Math.min(1.5, length * 3))
      direction.set(0, distance, 0).addScaledVector(localUp, 8 - 16 * u).normalize()
      head.quaternion.setFromUnitVectors(up, direction)
      if (!reduced) head.rotateY(u * tau)
      end.position.set(0, length, 0).addScaledVector(localUp, rise(u))
      head.position.copy(end.position).addScaledVector(direction, -head.scale.y * head.geometry.boundingBox.max.y)
      // Stop the rope at its swivel so the throat of the hook stays open.
      line.scale.y = curved ? 1 : head.position.y
      const at = reduced ? .5 : (t * .6) % 1
      pulse.position.set(0, (curved ? length : line.scale.y) * at, 0).addScaledVector(localUp, rise(u * at))
      pulse.visible = length > .3
      start.visible = !!wire
      end.visible = progress >= 1
      stop.position.copy(end.position)
      stop.visible = !!edge && end.visible
      stop.scale.setScalar(reduced ? 2 : 1 + 3 * edgeProgress)
      stop.rotation.y = reduced ? 0 : -.6 * edgeProgress
    }
    for (const kind of ['hook', 'wire'])
      for (let i = used[kind]; i < pool[kind].length; i++) pool[kind][i].group.visible = false
  }
}
