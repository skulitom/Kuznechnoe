import * as T from 'three'
import { flakeShape, paperPaint } from './popperModel.js'

// Confetti that has come down on somebody's hat and shoulders. It drops off by
// itself after a minute or so, and at once in the water.
const most = 14, size = .0125
let shape, paint
const nothing = new T.Matrix4().makeScale(0, 0, 0)
export function confettiDots() {
  const sets = new Map(), matrix = new T.Matrix4(), turn = new T.Quaternion(), ahead = new T.Vector3(0, 0, 1), tint = new T.Color(), scale = new T.Vector3().setScalar(size)
  // A place on the clothes and the way out of them, both in the frame of a joint.
  function add({ node, point, out }, color) {
    let set = sets.get(node)
    if (!set) {
      const mesh = new T.InstancedMesh(shape ??= flakeShape(), paint ??= paperPaint(), most)
      mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(3 * most), 3)
      mesh.frustumCulled = false
      for (let i = 0; i < most; i++) mesh.setMatrixAt(i, nothing)
      node.add(mesh)
      sets.set(node, set = { mesh, next: 0, left: new Array(most).fill(0) })
    }
    const i = set.next++ % most
    matrix.compose(point.addScaledVector(out, .0025), turn.setFromUnitVectors(ahead, out), scale)
    set.mesh.setMatrixAt(i, matrix)
    set.mesh.setColorAt(i, tint.setHex(color))
    set.mesh.instanceMatrix.needsUpdate = set.mesh.instanceColor.needsUpdate = set.mesh.visible = true
    set.left[i] = 45 + 40 * Math.random()
  }
  function step(dt, wet) {
    for (const { mesh, left } of sets.values()) {
      if (!mesh.visible) continue
      left.forEach((now, i) => {
        if (now <= 0) return
        left[i] = wet ? 0 : now - dt
        if (left[i] > 0) return
        mesh.setMatrixAt(i, nothing)
        mesh.instanceMatrix.needsUpdate = true
      })
      mesh.visible = left.some(now => now > 0)
    }
  }
  return { add, step }
}
