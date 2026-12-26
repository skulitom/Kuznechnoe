import * as T from 'three'
import { block, merge, oval, part, plain, solid } from './foodParts.js'
import { popperPrint } from './popperPrint.js'
import { swallow } from './foodPlan.js'
import { popperRadius as r, popperTall as tall, tissue, tissueEdge } from './popperPlan.js'

// A party popper as it is held: a twist of paper on top, the string below the fist.
const { PI, sin, cos } = Math
const foot = -.048, end = -.142
const made = {}
const once = (name, make) => made[name] ??= make()
const rim = foot + tall
function tube() {
  const side = solid([[foot, r], [rim, r]], 0xffffff, 48)
  const uv = side.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, (16 + uv.getY(i) * 512) / 528)
  // Rotate the seam away from the middle of the print.
  side.rotateY(-PI / 2)
  const ends = merge([
    solid([[foot + .0012, .0015], [foot + .0012, r - .001], [foot, r], [foot + .001, r + .0002], [foot + .002, r]], 0xcdb994, 32),
    solid([[rim - .024, 0], [rim - .024, r - .0015], [rim, r - .0015]], 0x765439, 32),
    solid([[rim, r - .0015], [rim, r], [rim - .001, r + .0002]], 0xffdca0, 32),
    solid([[foot + .0012, .004], [foot, .0036], [foot, .0017], [foot + .0012, .0017]], 0xad712c, 16),
  ])
  const plainUV = ends.attributes.uv
  for (let i = 0; i < plainUV.count; i++) plainUV.setXY(i, .5, 8 / 528)
  return merge([side, ends])
}
// Thin paper is gathered above the mouth and fans out like the end of a sweet.
function twist() {
  const top = foot + tall - .004, shape = new T.LatheGeometry([[r + .0004, 0], [r + .0004, .005], [.0085, .012], [.0066, .017], [.0125, .024], [.0205, .034]].map(p => new T.Vector2(...p)), 60), p = shape.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), wave = Math.max(0, y - .005) / .029, fold = 1 + .17 * wave * cos(10 * a)
    p.setXYZ(i, x * fold, top + y + .0022 * wave ** 3 * cos(20 * a + 1), z * fold)
  }
  shape.computeVertexNormals()
  const blue = new T.Color(tissue), tint = new T.Color()
  return part(shape, (x, y, z) => {
    const a = Math.atan2(x, z), fold = cos(10 * a)
    if (y > top + .031) return tissueEdge
    return tint.copy(blue).multiplyScalar(.76 + .27 * fold + .14 * sin(20 * a)).getHex()
  })
}
// The bang tears it open and lays the pieces back over the rim.
function torn() {
  // Split the tissue along its folds. Leave an uneven edge and a little
  // ridge down each scrap of paper where the pleat used to be.
  return merge(Array.from({ length: 13 }, (_, i) => {
    const h = .015 + .008 * ((i * .618) % 1)
    const leaf = new T.PlaneGeometry(.0095, h, 2, 3), p = leaf.attributes.position
    for (let k = 0; k < p.count; k++) {
      const f = .5 + p.getY(k) / h
      p.setY(k, h * f - (k === 1 ? .0035 : 0))
      p.setZ(k, k % 3 === 1 ? .0015 * (1 - f) : 0)
    }
    leaf.computeVertexNormals()
    return part(leaf, (x, y) => y > h * .8 ? tissueEdge : i % 3 ? tissue : 0x5ca1e0)
      .rotateX(.95 + .45 * sin(i * 5.1)).translate(0, 0, r - .002).rotateY(2 * PI * i / 13)
  }))
}
const cord = (from, to) => merge([
  part(new T.TubeGeometry(new T.CatmullRomCurve3([[0, from, 0], [.0025, from + (to - from) * .35, .001], [-.002, from + (to - from) * .7, -.001], [0, to, 0]].map(p => new T.Vector3(...p))), 14, .0012, 5), 0xf4efe0),
  // A little card at the end of it, for the finger and thumb.
  block(.013, .009, .0016, 0xd42b36, { soft: .0006 }).translate(0, to, 0),
  oval(0, to + .001, 0, .0023, .0023, .0013, 0xf8c854, undefined, .24),
  oval(0, to + .001, 0, .0012, .0012, .0015, 0x96202a, undefined, .24),
])

export function popperModel() {
  const group = new T.Group(), add = (name, make, material = plain()) => {
    const mesh = new T.Mesh(once(name, make), material)
    mesh.name = name
    group.add(mesh)
    return mesh
  }
  add('tube', tube, popperPrint())
  const closed = add('twist', twist), open = add('torn', torn), string = add('string', () => cord(0, end - foot))
  string.position.y = foot
  open.position.y = rim - .003
  const lips = new T.Vector3(0, end, 0)
  function animate(age) {
    // Pull the tab out to the left. Keep the fingers on the actual end.
    const dt = age - swallow.pop
    const pull = T.MathUtils.smoothstep(dt, -.12, 0) * (1 - T.MathUtils.smoothstep(dt, .22, .64))
    string.rotation.z = -.38 * pull
    string.scale.y = 1 + .16 * pull
    lips.set(0, (end - foot) * string.scale.y, 0).applyQuaternion(string.quaternion).add(string.position)
    // The scraps spring back about the rim after the paper bursts.
    open.scale.y = dt > 0 && dt < .45 ? 1 + 1.35 * cos(26 * dt) * (1 - dt / .45) ** 3 : 1
  }
  const show = (left, pulled = false) => {
    const spent = !left || pulled
    closed.visible = string.visible = !spent
    open.visible = spent
  }
  show(1)
  return { group, hold: ['wrap', r + .002], lips, show, animate }
}
// Thin paper lets the light through, so neither side of it is ever dark.
export function paperPaint(more) {
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide, ...more })
  material.userData.unpainted = true
  material.customProgramCacheKey = () => 'thin-paper'
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal = normalize(normal * .5 + (viewMatrix * vec4(0., 1., 0., 0.)).xyz);`)
  }
  return material
}
// One piece of confetti, as it comes out of a hole punch.
export const flakeShape = () => new T.CircleGeometry(1, 10)
// The string once it is out, from the finger and thumb up.
export const popperString = () => new T.Mesh(once('loose', () => cord(0, end - foot).translate(0, foot - end, 0)), plain())
