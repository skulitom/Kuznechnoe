import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { bodyShape, boneInverses, boneNames, browY, eyeSpot, mouthY, restAt } from './bodyShape.js'
import { hatForSlot } from './hats.js'
import { canvasColor } from './partyPlayers.js'

const { max, sin } = Math
// How a face can move. All of them are 0 when it is calm. A smile below 0 is a frown.
export const calm = () => ({ closed: 0, wide: 0, squint: 0, gazeX: 0, gazeY: 0, brow: 0, frown: 0, sad: 0, smile: 0, open: 0, pucker: 0 })

// One skin over the joints of a figure, drawn in one go. Eyes, brows and the mouth are
// moved by joints too.
export function bodyView(root, { hips, chest, head, limbs }, { own = false, hatless = false, coat } = {}) {
  const frames = Object.fromEntries(boneNames.map(name => [name, new T.Matrix4()])), skeleton = new T.Skeleton(boneNames.map(name => ({ matrixWorld: frames[name] })), boneInverses)
  const material = new T.MeshLambertMaterial({ userData: { held: true, unpainted: true }, vertexColors: true, side: T.DoubleSide }), face = calm()
  // You are inside your own head, so it is not drawn.
  const body = new T.SkinnedMesh(new T.BufferGeometry(), own ? [material, material, new T.MeshBasicMaterial({ visible: false })] : material)
  body.name = 'body'
  // The joints are given in the frame of the figure, not of the scene.
  body.bindMode = 'detached'
  body.bind(skeleton, new T.Matrix4())
  body.castShadow = body.receiveShadow = true
  body.matrixAutoUpdate = false
  // Arms, legs and jumps stay well inside this ball, whatever the pose.
  body.boundingSphere = new T.Sphere(new T.Vector3(0, .6, 0), 2.4)
  root.add(body)
  let worn, lastSlot, riding, tone, lastTop, lastBottom, lastCoat, lastShoes, lastSocks, lastBare
  function dress(slot, hat, cycling = false, { top, bottom, canvas, shoes, socks = false, bareHands = false } = {}) {
    const outer = canvas ? canvasColor : coat
    // A custom coat dyes an NPC's matching hat. A player's hat keeps its colour.
    const now = hatless ? null : canvas && hat === undefined ? hatForSlot(slot) : hat
    if (slot === lastSlot && cycling === riding && now === worn && top === lastTop && bottom === lastBottom &&
        outer === lastCoat && shoes === lastShoes && socks === lastSocks && bareHands === lastBare) return tone
    lastShoes = shoes
    lastSocks = socks
    lastBare = bareHands
    lastCoat = outer
    lastTop = top
    lastBottom = bottom
    lastSlot = slot
    riding = cycling
    worn = now
    const made = bodyShape(slot, { own, hat: worn, coat: outer, cycling, top, bottom, shoes, socks, bareHands })
    body.geometry = made.geometry
    return tone = made.tone
  }
  const inverse = new T.Matrix4(), local = new T.Matrix4(), place = new T.Vector3(), turn = new T.Quaternion(), size = new T.Vector3(1, 1, 1), euler = new T.Euler(0, 0, 0, 'YXZ')
  const inFigure = (name, node) => frames[name].multiplyMatrices(inverse, node.matrixWorld)
  const vanish = name => frames[name].makeScale(0, 0, 0).setPosition(place.setFromMatrixPosition(frames[name]))
  function settle() {
    inverse.copy(root.matrixWorld).invert()
    inFigure('hips', hips)
    inFigure('chest', chest)
    inFigure('head', head)
    for (const { side, arm, fore, fist, leg, shin, foot } of limbs) {
      const s = side < 0 ? 'L' : 'R', [a, b, c] = restAt['foot' + s], [d, e, f] = restAt['toe' + s]
      inFigure('arm' + s, arm)
      inFigure('fore' + s, fore)
      inFigure('hand' + s, fist)
      // The plain hand is away while another one holds something.
      if (!arm.visible) for (const name of ['arm', 'fore', 'hand']) vanish(name + s)
      else if (!fist.visible) vanish('hand' + s)
      inFigure('leg' + s, leg)
      inFigure('shin' + s, shin)
      inFigure('foot' + s, foot)
      frames['toe' + s].multiplyMatrices(frames['foot' + s], local.compose(place.set(d - a, e - b, f - c), turn.setFromEuler(euler.set(foot.userData.toe ?? 0, 0, 0)), size.set(1, 1, 1)))
    }
    if (!own) express()
    // The frame of its last pose would hide it.
    body.boundingBox = null
  }
  // Move a part of the face, turned and stretched about the point (x, y) on it.
  const spot = new T.Vector3()
  function feature(name, x, y, dx, dy, dz = 0, roll = 0, wide = 1, tall = 1, yaw = 0, pitch = 0) {
    turn.setFromEuler(euler.set(pitch, yaw, roll))
    size.set(wide, tall, 1)
    spot.set(x, y, 0).multiply(size).applyQuaternion(turn)
    frames[name].multiplyMatrices(frames.head, local.compose(place.set(x + dx - spot.x, y + dy - spot.y, dz), turn, size))
  }
  function express() {
    const { closed, wide, squint, gazeX, gazeY, brow, frown, sad, smile, open, pucker } = face
    // Eyes slide over the face towards what they look at, and close to a line.
    const tall = max(.13, (1 - closed) * (1 - .45 * squint - .3 * max(0, smile - .4)) * (1 + .28 * wide)), glad = max(0, smile)
    const looks = .036 * sin(gazeX), lifts = .026 * sin(gazeY)
    for (const [s, side] of [['L', -1], ['R', 1]]) {
      feature('eye' + s, side * eyeSpot.x, eyeSpot.y, -looks, lifts + .003 * glad, .1 * Math.abs(looks) * (side * -looks > 0 ? 1.6 : -.2), 0, 1 + .1 * wide + .08 * closed, tall)
      feature('brow' + s, side * .047, browY, -.4 * looks - side * .004 * frown, .016 * brow - .011 * frown + .004 * sad - .003 * squint + .3 * lifts, 0, side * (.36 * frown - .42 * sad + .08 * brow))
      feature('corner' + s, side * .031, mouthY, side * (.007 * smile - .017 * pucker - .006 * open), .011 * smile + .004 * open, .004 * Math.abs(smile))
    }
    feature('lipT', 0, mouthY, 0, .002 * pucker + .0045 * open - .003 * glad, -.006 * pucker)
    feature('lipB', 0, mouthY, 0, -.03 * open - .006 * pucker - .003 * glad, -.006 * pucker + .004 * open)
  }
  // Anything may still move a joint before the picture is drawn.
  const { updateMatrixWorld } = body
  body.updateMatrixWorld = function (force) {
    if (root.visible) settle()
    updateMatrixWorld.call(this, force)
  }
  // Leaves only the shadow of your own coat and head.
  function hollow() {
    if (body.material[1] !== material) return
    const shade = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
    body.material = [material, shade, shade]
  }
  // Where something light that drifts down along `way` past the point `from` comes to
  // rest on the clothes, both for a figure that stands straight. The answer is in the
  // frame of the joint that carries that part of them.
  const carriers = new Map([[boneNames.indexOf('head'), head], [boneNames.indexOf('chest'), chest], ...limbs.map(({ side, arm }) => [boneNames.indexOf(side < 0 ? 'armL' : 'armR'), arm])])
  let probe
  function settleOn(from, way) {
    if (!body.geometry.attributes.position) return
    probe ??= { mesh: new T.Mesh(undefined, new T.MeshBasicMaterial({ side: T.DoubleSide })), ray: new T.Raycaster() }
    probe.mesh.geometry = body.geometry
    probe.ray.set(from, way)
    const hits = []
    probe.mesh.raycast(probe.ray, hits)
    const [hit] = hits.sort((a, b) => a.distance - b.distance)
    if (!hit) return
    const { skinIndex, skinWeight } = body.geometry.attributes, a = hit.face.a
    let most = 0
    for (let i = 1; i < 4; i++) if (skinWeight.getComponent(a, i) > skinWeight.getComponent(a, most)) most = i
    const joint = skinIndex.getComponent(a, most), node = carriers.get(joint)
    // Paper can land on a hat, but not on hair, faces or helmets.
    if (!node || (node === head && (hit.point.y < restAt.head[1] + .2 || worn === null))) return
    const out = hit.face.normal.clone()
    if (out.dot(way) > 0) out.negate()
    return { node, point: hit.point.applyMatrix4(boneInverses[joint]), out: out.transformDirection(boneInverses[joint]) }
  }
  return { body, face, material, dress, settle, hollow, settleOn, skeleton, frames }
}

// Everything in a group as one mesh. It keeps its own colours, unless a material is given.
export function fused(group, material) {
  const list = [], back = new T.Matrix4()
  group.updateMatrixWorld(true)
  back.copy(group.matrixWorld).invert()
  group.traverse(o => {
    if (!o.isMesh) return
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    for (const name in g.attributes) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name)
    g.applyMatrix4(o.matrixWorld).applyMatrix4(back)
    if (!material) {
      const { r, g: green, b } = o.material.color, n = g.attributes.position.count
      g.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: n }, () => [r, green, b]).flat(), 3))
    }
    list.push(g)
  })
  group.clear()
  const mesh = new T.Mesh(mergeGeometries(list), material ?? new T.MeshLambertMaterial({ userData: { held: true }, vertexColors: true }))
  mesh.castShadow = mesh.receiveShadow = true
  group.add(mesh)
  return group
}
