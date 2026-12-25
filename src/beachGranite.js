import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { slabs } from './beachStone.js'

// The stones of the beach in one piece, around the first of them.
export function beachGranite(H) {
  const [ox, oz] = slabs[0].at, oy = H(ox, oz)
  return mergeGeometries(slabs.map((slab, i) => slabGeometry(slab, i, H, ox, oy, oz)))
}

// Split stones are never quite square. Bend a rounded block between the four
// corners, turning its normals with it. Keep the block's own coordinates for
// the grain, shifted so that no two stones share a pattern.
function slabGeometry(slab, index, H, ox, oy, oz) {
  const { at: [x, z], angle, width, depth, tops, height, bent, tint, worn = 0 } = slab
  const sunk = 0.16, body = 1
  const shape = new RoundedBoxGeometry(width, body, depth, 3, worn ? 0.014 : 0.024)
  const p = shape.attributes.position, n = shape.attributes.normal
  // The box only has points around its edges. Hang them from the sloping top
  // or stand them on the buried underside.
  const place = (u, y, v) => {
    const [a, b] = bent(u, v)
    return new T.Vector3(a, y > 0 ? height(u, v) + y - body / 2 : y + body / 2 - sunk, b)
  }
  const middle = Math.max(...tops) / 2 + 0.03
  const rock = [], side = [], tone = [], e = 1e-3
  const normal = new T.Vector3(), up = new T.Vector3(0, 1, 0), turned = new T.Vector3()
  const c = Math.cos(angle), s = Math.sin(angle), base = H(x, z) - oy
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), y = p.getY(i), v = p.getZ(i), q = place(u, y, v)
    // Step inwards to follow the slope of the face at this point.
    const eu = u > 0 ? -e : e, ev = v > 0 ? -e : e
    const du = place(u + eu, y, v).sub(q).divideScalar(eu), dv = place(u, y, v + ev).sub(q).divideScalar(ev)
    normal.set(0, 0, 0).addScaledVector(turned.crossVectors(up, dv), n.getX(i))
      .addScaledVector(turned.crossVectors(dv, du), n.getY(i))
      .addScaledVector(turned.crossVectors(du, up), n.getZ(i)).normalize()
    rock.push(q.x + 3.7 * index, q.y - middle, q.z + 1.9 * index, q.y)
    side.push(normal.x, normal.y, normal.z)
    tone.push(...tint, worn)
    p.setXYZ(i, x - ox + c * q.x - s * q.z, base + q.y, z - oz + s * q.x + c * q.z)
    n.setXYZ(i, c * normal.x - s * normal.z, normal.y, s * normal.x + c * normal.z)
  }
  shape.setAttribute('rock', new T.Float32BufferAttribute(rock, 4))
  shape.setAttribute('rockSide', new T.Float32BufferAttribute(side, 3))
  shape.setAttribute('tone', new T.Float32BufferAttribute(tone, 4))
  return shape
}
