import * as T from 'three'
import { gloss, merge, part, solid } from './foodParts.js'
import { flow } from './liquid.js'

const { PI, sin, cos } = Math
const tau = 2 * PI, ink = 0x161630, gold = 0xffb756, ice = 0xfff8dc
const palette = {
  hook: { flash: 0x35fff2, deep: 0x015565, tint: 0x54d3cf },
  wire: { flash: 0xff4384, deep: 0x551b79, tint: 0xab95ff },
}
let light
const luminous = () => (light ??= new T.MeshBasicMaterial({ vertexColors: true }))
const ball = (x, y, z, r, color, n = 10) => part(new T.SphereGeometry(r, n, Math.ceil(n * .65)), color).translate(x, y, z)
const ring = (r, wire, color, n = 32) => part(new T.TorusGeometry(r, wire, 5, n), color)
const band = (y, r, wire, color) => ring(r, wire, color, 24).rotateX(PI / 2).translate(0, y, 0)
const metres = parts => merge(parts).scale(.001, .001, .001)

// A ceramic tooth. The spine and maximum width are in mm. Flatten
// the section into a blade after twisting the streaks of colour around it.
function tooth(path, width, { deep, tint, flash }, tilt = 0, marks) {
  const curve = new T.CatmullRomCurve3(path.map(p => new T.Vector3(...p)))
  const radius = t => .12 + width * Math.pow(sin(PI * t), .66) * (1.3 - t)
  const tube = new T.TubeGeometry(curve, path.length * 5, 1, 14)
  const { position, normal, uv } = tube.attributes, at = new T.Vector3(), n = new T.Vector3()
  const pearl = new T.Color(ice), edge = new T.Color(tint), shade = new T.Color(deep)
  const color = new T.Color(), colors = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  for (let i = 0; i < position.count; i++) {
    const t = uv.getX(i), r = radius(t)
    at.fromBufferAttribute(position, i).addScaledVector(n.fromBufferAttribute(normal, i), r - 1)
    position.setXYZ(i, at.x, at.y, at.z * .7)
    const sheen = .5 + .5 * cos(tau * uv.getY(i) + 4 * t + tilt)
    color.copy(pearl).lerp(edge, .42 + .42 * sin(14 * t + tilt)).lerp(shade, sheen ** 3)
    colors.setXYZ(i, color.r, color.g, color.b)
  }
  tube.setAttribute('color', colors)
  tube.computeVertexNormals()
  if (marks) {
    const points = []
    for (const side of [-1, 1]) {
      const track = []
      for (let i = 0; i <= 16; i++) {
        const t = .24 + .032 * i
        const p = curve.getPointAt(t)
        p.z = side * .7 * radius(t)
        track.push(p)
        if (i % 4 !== 0)
          marks.push(ball(p.x, p.y, p.z + 2.6 * side, i % 4 === 2 ? 2 : 1.4, i % 4 === 2 ? gold : flash, 6).rotateY(tilt))
      }
      points.push(part(new T.TubeGeometry(new T.CatmullRomCurve3(track), 24, 3.2, 6), ink))
    }
    return merge([tube.toNonIndexed(), ...points])
  }
  return tube.toNonIndexed()
}

function grip({ flash, tint, deep }) {
  const body = [
    solid([[0, 0], [0, 16], [3, 20], [18, 22], [50, 17], [97, 19], [122, 24], [138, 17], [154, 0]], ink, 24),
    solid([[6, 19], [10, 23], [16, 24], [22, 21], [23, 19]], tint, 24),
    solid([[114, 19], [118, 24], [133, 35], [147, 37], [151, 36], [143, 28], [139, 0]], (x, y) => y > 135 ? tint : deep, 24),
  ]
  const lights = [band(26, 21, 1.8, flash), band(111, 22, 2, flash), band(153, 36, 1.4, gold), band(147, 21, 2.5, flash)]
  for (let i = 0; i < 7; i++) {
    const y = 36 + i * 10
    body.push(band(y, 18.4 + 1.2 * cos(i), 1.75, i === 5 ? gold : deep))
    lights.push(ball(0, y, 20, i === 5 ? 2.5 : 1.25, flash, 6))
  }
  return [metres(body), metres(lights)]
}

function hook(colors) {
  const { flash, deep } = colors
  const glints = [ring(44, 1.45, flash).translate(0, 0, 3), ring(44, 1.45, flash).translate(0, 0, -3)]
  const claw = [
    tooth([[0, -86, 0], [-51, -58, 0], [-76, 3, 0], [-56, 62, 0], [-2, 86, 0], [60, 62, 0], [72, 3, 0]], 25, colors, 0, glints),
    tooth([[68, 49, 0], [58, 32, 0], [72, 3, 0]], 12, colors, 1),
    tooth([[-55, -45, 0], [-10, -73, 0], [34, -65, 0], [62, -37, 0]], 16, colors, 3),
    tooth([[12, -65, 0], [43, -46, 0], [43, -23, 0]], 9, colors),
    ring(44, 3.4, deep),
  ]
  for (let i = 0; i < 16; i++) {
    const a = -.18 + i * .235, r = 50 + 2 * sin(i * 2)
    glints.push(ball(r * cos(a), r * sin(a), 0, i % 4 ? 1.45 : 3, i % 4 ? flash : ice, 6))
  }
  return [metres(claw), metres(glints)]
}

function rocket(colors) {
  const { flash, deep, tint } = colors
  const fins = [
    solid([[37, 0], [62, 20], [70, 21], [115, 12], [162, 0]], (x, y, z) => z > 0 && x > 0 ? 0xfffae2 : tint, 7),
    solid([[35, 0], [45, 24], [62, 22], [59, 0]], deep, 7),
  ]
  const glints = [band(66, 26, 1.7, gold), band(77, 22, 1, flash), ball(0, 169, 0, 4, ice)]
  for (const side of [0, PI]) {
    fins.push(
      tooth([[76, -67, 0], [68, -4, 0], [45, 48, 0], [15, 99, 0]], 16, colors, side, glints).rotateY(side),
      tooth([[25, -58, 0], [44, -22, 0], [39, 17, 0]], 10, colors, 1).rotateY(side),
    )
    for (let i = 0; i < 4; i++) glints.push(ball(0, 85 + i * 9, 18 - i * 1.5, 2.7 - i * .4, flash).rotateY(side))
  }
  return [metres(fins), metres(glints)]
}

// One continuous edge makes two laps of the spool before coming back to
// itself. The two moons meet on opposite faces of the same ribbon.
function orbit({ flash }, wire) {
  const path = [], orbit = []
  const point = t => {
    const r = wire ? 98 + 7 * cos(t / 2) : 108
    return new T.Vector3(r * cos(t), (wire ? 14 * sin(t / 2) : 0), r * sin(t))
  }
  for (let i = 0; i < (wire ? 80 : 40); i++) path.push(point(tau * i / 40))
  orbit.push(part(new T.TubeGeometry(new T.CatmullRomCurve3(path, true), path.length, 1.3, 5, true), flash))
  for (const [t, r, color] of [[.8, 6, gold], [4, 4, ice], [6.8, 3, ice]]) {
    const p = point(t)
    orbit.push(ball(p.x, p.y, p.z, r, color))
  }
  return metres(orbit)
}

function pupil({ flash }) {
  const bits = [ball(0, 0, 0, 30, ink, 20)]
  for (const s of [-1, 1]) bits.push(
    ring(22, 3, flash).translate(0, 0, s * 20.5),
    ring(15, 2, gold).translate(0, 0, s * 26),
    ball(-2, 0, s * 30, 5, ice).scale(.65, 1.85, 1),
    ball(6, 3, s * 30, 2, flash),
  )
  return metres(bits)
}

const cache = {}
function shapes(kind) {
  if (cache[kind]) return cache[kind]
  const colors = palette[kind], wire = kind === 'wire'
  return cache[kind] = {
    handle: grip(colors), crown: wire ? rocket(colors) : hook(colors),
    eye: pupil(colors), path: orbit(colors, wire),
  }
}

function shell([body, lights]) {
  const skin = new T.Mesh(body, gloss())
  skin.castShadow = true
  skin.add(new T.Mesh(lights, luminous()))
  return skin
}

export function strandModel(kind) {
  const { handle, crown, eye, path } = shapes(kind), wire = kind === 'wire'
  const group = new T.Group(), head = shell(crown)
  const core = new T.Mesh(eye, luminous()), moons = new T.Mesh(path, luminous())
  core.userData.strandEye = kind
  group.add(shell(handle), head, core, moons)
  let active = false
  group.userData.tick = (seconds, reduced = false) => {
    const t = reduced ? 0 : seconds
    head.position.y = (wire ? .227 : .235) + .004 * sin(t * 2)
    head.rotation.y = .12 * sin(t)
    core.position.y = moons.position.y = head.position.y
    core.rotation.set(.16 * sin(.84 * t), -.24 + .32 * sin(t * .83), .18 * sin(t * 1.6))
    moons.rotation.set(.27 + .15 * sin(t), t * (active ? 2.2 : .65), wire ? .27 : -.49, 'ZXY')
  }
  group.userData.setActive = (away, contact, reduced) => {
    // Close to the surface the ripple itself can fall behind the eye.
    const swell = contact >= 0 ? reduced ? .45 : Math.sin(PI * contact) : 0
    moons.scale.setScalar(1 + .56 * swell)
    active = away
    head.visible = !away
    core.scale.setScalar(away ? .6 : 1)
  }
  group.userData.tick(0)
  return group
}

export function strandInHand(kind) {
  const group = new T.Group(), tool = strandModel(kind)
  tool.position.y = -.071
  group.add(tool)
  group.userData.tick = tool.userData.tick
  group.userData.setActive = tool.userData.setActive
  return { group, hold: ['wrap'], lips: new T.Vector3(), show() {}, animate: () => group.userData.tick(flow.time, flow.still) }
}

// The hand has already moved but the renderer has not yet propagated its
// matrices. Read the visible eye in the current pose, including the wrist.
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
function thread({ flash }) {
  const cord = r => new T.CylinderGeometry(r, r, 1000, 6, 72, true).translate(0, 500, 0)
  const spiral = cord(5), { position } = spiral.attributes
  for (let i = 0; i < position.count; i++) {
    const t = position.getY(i) / 1000, a = tau * 6 * t, r = 32 * sin(PI * t)
    position.setX(i, position.getX(i) + r * cos(a))
    position.setZ(i, position.getZ(i) + r * sin(a))
  }
  const line = metres([part(cord(11), flash), part(spiral, ice)])
  const clasp = metres([ball(0, 0, 0, 42, ice), band(0, 72, 9, flash), band(0, 101, 4, gold)])
  const pulse = metres([ball(0, 0, 0, 30, ice).scale(1, 3, 1), band(-58, 41, 4, gold), band(-90, 58, 3, flash)])
  // An iris dilates in the plane of impact, with seven detached eyelashes.
  const lashes = [band(0, 240, 6, flash), band(0, 160, 4, ice)]
  for (let i = 0; i < 7; i++) {
    const turn = i * tau / 7
    lashes.push(
      part(new T.ConeGeometry(24, 94, 3), gold).rotateX(PI / 2).translate(0, 0, 308).rotateY(turn),
      ball(0, 0, 199, 11, flash, 6).rotateY(turn - .15),
    )
  }
  return { line, clasp, pulse, stop: metres(lashes) }
}

function cast(kind, scene) {
  const model = shapes(kind), parts = model.thread ??= thread(palette[kind])
  const group = new T.Group(), head = shell(model.crown)
  const lit = geometry => new T.Mesh(geometry, luminous())
  const line = lit(parts.line), start = lit(parts.clasp), end = lit(parts.clasp)
  const pulse = lit(parts.pulse), stop = lit(parts.stop)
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

// World-space endpoints. A fired tool carries its own crown out along the
// growing line. A settled wire keeps the two clasps after the crown returns.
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
      line.scale.y = curved ? 1 : length
      line.rotation.y = curved ? 0 : -t * 1.8
      const at = u * (reduced ? .5 : (t * .6) % 1)
      pulse.position.set(0, distance * at, 0).addScaledVector(localUp, rise(at))
      pulse.visible = length > .3
      head.visible = !wire
      head.scale.setScalar(Math.min(1.5, length * 3))
      direction.set(0, distance, 0).addScaledVector(localUp, 8 - 16 * u).normalize()
      head.quaternion.setFromUnitVectors(up, direction)
      if (!reduced) head.rotateY(u * tau)
      end.position.set(0, length, 0).addScaledVector(localUp, rise(u))
      head.position.copy(end.position).addScaledVector(direction, -head.scale.y * (kind === 'wire' ? .173 : .101))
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
