import * as T from 'three'
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { late } from './liquid.js'

// The materials and the simple solids that food, crockery and pots are made of.
const { max, min, sin, cos } = Math
let plainPaint, glossPaint, silver, creamPaint, smearPaint, backPaint
export const plain = () => (plainPaint ??= new T.MeshLambertMaterial({ userData: late, vertexColors: true, side: T.DoubleSide }))
export const gloss = () => (glossPaint ??= new T.MeshPhongMaterial({ userData: late, vertexColors: true, shininess: 80, specular: 0x5d6664 }))
export const milky = () => (creamPaint ??= new T.MeshLambertMaterial({ userData: late, vertexColors: true, emissive: 0x3c3a34 }))
export const smeared = () => (smearPaint ??= new T.MeshLambertMaterial({ userData: late, vertexColors: true, side: T.BackSide, emissive: 0x2a2924 }))
export const paperBack = () => (backPaint ??= new T.MeshLambertMaterial({ userData: late, color: 0xe4dfcf, side: T.BackSide }))
export const foil = () => (silver ??= new T.MeshLambertMaterial({ userData: late, color: 0xcfd3d6, side: T.BackSide }))

// Every part carries plain attributes, so that parts can be merged and cut.
export const swatch = new T.Color()
export function part(geo, color = 0xffffff, uv) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone()
  if (!g.attributes.normal) g = toCreasedNormals(g, .8)
  const n = g.attributes.position.count
  const colors = new Float32Array(3 * n), { position } = g.attributes
  for (let i = 0; i < n; i++) {
    swatch.set(typeof color === 'function' ? color(position.getX(i), position.getY(i), position.getZ(i)) : color)
    colors.set([swatch.r, swatch.g, swatch.b], 3 * i)
  }
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(2 * n), 2))
  for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(name)) g.deleteAttribute(name)
  return uv ? uv(g) : g
}
export const merge = list => list.length > 1 ? mergeGeometries(list) : list[0]

// A block with softened edges and enough points to take a bite out of. The
// relief sinks grooves into the front.
export function block(w, h, d, color, { soft = .004, relief, fine = .0042 } = {}) {
  const n = v => max(2, min(56, Math.round(v / fine)))
  const g = new T.BoxGeometry(w, h, d, n(w), n(h), max(2, min(10, n(d)))), { position: p, normal: m } = g.attributes, at = new T.Vector3(), inner = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    at.fromBufferAttribute(p, i)
    inner.set(max(-w / 2 + soft, min(w / 2 - soft, at.x)), max(-h / 2 + soft, min(h / 2 - soft, at.y)), max(-d / 2 + soft, min(d / 2 - soft, at.z)))
    at.sub(inner)
    if (at.lengthSq() > 1e-12) {
      at.normalize()
      m.setXYZ(i, at.x, at.y, at.z)
      at.multiplyScalar(soft)
    }
    at.add(inner)
    if (relief && at.z > 0) at.z -= relief(at.x, at.y)
    p.setXYZ(i, at.x, at.y, at.z)
  }
  if (relief) g.computeVertexNormals()
  return part(g, color)
}
export const oval = (x, y, z, w, h, d, color, turn = [0, 0, 0], fine = 1) =>
  part(new T.SphereGeometry(1, 36 * fine, 24 * fine).scale(w, h, d).rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]).translate(x, y, z), color)
export const solid = (profile, color, sides = 36) => part(new T.LatheGeometry(profile.map(([y, r]) => new T.Vector2(max(r, 1e-5), y)), sides), color)
export const round = (n, r) => Array.from({ length: n + 1 }, (_, i) => r(i / n))
export const speckle = (color, other, share = .5) => (x, y, z) => {
  const v = sin(x * 811 + y * 1277 + z * 613) * cos(x * 377 - y * 541 + z * 907)
  return '#' + swatch.set(color).lerp(spare.set(other), v > 1 - 2 * share ? .5 * v : 0).getHexString()
}
export const spare = new T.Color()
