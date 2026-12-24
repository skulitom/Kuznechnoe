import * as T from 'three'
import { most } from './looseRock.js'

// Stones that have come off a wall. All of them are one broken lump, turned and coloured in many ways.
const { abs, cos, floor, min, sin } = Math
const shades = [0xa79a93, 0x8d8580, 0xc3a99d, 0xb08f84, 0x77716e].map(hex => new T.Color(hex))
function lump() {
  const shape = new T.IcosahedronGeometry(1, 0), { position } = shape.attributes, corners = new Map()
  for (let i = 0; i < position.count; i++) {
    const at = [position.getX(i), position.getY(i), position.getZ(i)], key = at.map(d => d.toFixed(3)).join()
    // Every corner moves as one, or the faces would come apart.
    if (!corners.has(key)) corners.set(key, .72 + .42 * abs(sin(12.9 * corners.size + 1)))
    const far = corners.get(key)
    position.setXYZ(i, 1.15 * far * at[0], .7 * far * at[1], far * at[2])
  }
  shape.computeVertexNormals()
  return shape
}

export function looseRockView(scene) {
  const mesh = new T.InstancedMesh(lump(), new T.MeshLambertMaterial(), most)
  mesh.name = 'looseRock'
  mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(3 * most), 3)
  mesh.frustumCulled = mesh.visible = false
  scene.add(mesh)
  const at = new T.Matrix4(), turn = new T.Quaternion(), axis = new T.Vector3(), place = new T.Vector3(), size = new T.Vector3()
  return (stones = []) => {
    mesh.visible = stones.length > 0
    if (!mesh.visible) return
    mesh.count = stones.length
    stones.forEach(({ x, y, z, size: r, turn: angle, shade, rest }, i) => {
      axis.set(sin(40 * shade), .4, cos(40 * shade)).normalize()
      // Whatever has lain there for a while goes out of sight among the others.
      mesh.setMatrixAt(i, at.compose(place.set(x, y, z), turn.setFromAxisAngle(axis, angle), size.setScalar(rest ? r * min(1, rest) : r)))
      mesh.setColorAt(i, shades[floor(shades.length * shade)])
    })
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
  }
}
