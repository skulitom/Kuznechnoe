import * as T from 'three'
import { block, merge, oval, part, plain, solid } from './foodParts.js'
import { papers, popperBands, popperRadius as r, popperTall as tall, tissue, tissueEdge } from './popperPlan.js'

// A party popper as it is held: a twist of paper on top, the string below the fist.
const { PI, sin, cos } = Math
const foot = -.048, end = -.142
const made = {}
const once = (name, make) => made[name] ??= make()
const leaf = (w, h, color, a, lean, y) => part(new T.PlaneGeometry(w, h, 1, 2).translate(0, h / 2, 0).rotateX(lean).translate(0, y, r - .002).rotateY(a), color)

const tube = () => merge([
  // The card, the bands on it and the dark inside.
  ...popperBands.map(([from, to, color], i) => solid([[foot + from, r], [foot + to, r]], color, 28)),
  solid([[foot, 0], [foot, r]], 0xb9a98a, 28), solid([[foot + tall - .012, 0], [foot + tall - .012, r - .0016], [foot + tall, r - .0016], [foot + tall, r]], 0x6d5a4a, 28),
  // Spots of coloured paper round the cream band.
  ...Array.from({ length: 14 }, (_, i) => {
    const a = i * 2.4, y = foot + .069 + .026 * ((i * .618) % 1)
    return oval((r + .0002) * sin(a), y, (r + .0002) * cos(a), .0031, .0031, .0007, papers[[0, 2, 3, 7, 6, 4][i % 6]], [0, a, 0], .3)
  }),
])
// Thin paper is gathered above the mouth and fans out like the end of a sweet.
function twist() {
  const top = foot + tall - .004, shape = new T.LatheGeometry([[r + .0004, 0], [r + .0004, .005], [.0085, .012], [.0066, .017], [.0125, .024], [.0205, .034]].map(p => new T.Vector2(...p)), 60), p = shape.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), wave = Math.max(0, y - .005) / .029, fold = 1 + .17 * wave * cos(10 * a)
    p.setXYZ(i, x * fold, top + y + .0022 * wave ** 3 * cos(20 * a + 1), z * fold)
  }
  shape.computeVertexNormals()
  return part(shape, (x, y) => y > top + .031 ? tissueEdge : tissue)
}
// The bang tears it open and lays the pieces back over the rim.
const torn = () => merge(Array.from({ length: 13 }, (_, i) => leaf(.0095, .015 + .008 * ((i * .618) % 1), i % 3 ? tissue : tissueEdge, 2 * PI * i / 13, .95 + .45 * sin(i * 5.1), foot + tall - .003)))
const cord = (from, to) => merge([
  part(new T.TubeGeometry(new T.CatmullRomCurve3([[0, from, 0], [.0025, from + (to - from) * .35, .001], [-.002, from + (to - from) * .7, -.001], [0, to, 0]].map(p => new T.Vector3(...p))), 14, .0012, 5), 0xf4efe0),
  // A little card at the end of it, for the finger and thumb.
  block(.013, .009, .0016, 0xd42b36, { soft: .0006 }).translate(0, to, 0),
])

export function popperModel() {
  const group = new T.Group(), add = (name, make) => {
    const mesh = new T.Mesh(once(name, make), plain())
    group.add(mesh)
    return mesh
  }
  add('tube', tube)
  const closed = add('twist', twist), open = add('torn', torn), string = add('string', () => cord(foot, end))
  const show = (left, pulled = false) => {
    const spent = !left || pulled
    closed.visible = string.visible = !spent
    open.visible = spent
  }
  show(1)
  return { group, hold: ['wrap', r + .002], lips: new T.Vector3(0, end, 0), show }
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
export const popperString = () => new T.Mesh(once('loose', () => cord(.078, 0)), plain())
