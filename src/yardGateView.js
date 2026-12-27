import * as T from 'three'
import { merge, part } from './foodParts.js'
import { yardGate } from './yardGate.js'

const gates = new WeakMap()

// Reuse the adjacent fence's chain-link texture. The leaf and both levers
// share a hinge frame with the collision segment in yardGate.js.
export function drawYardGate(scene, terrain, chain) {
  const { hx, hz, width: w, bottom, top, latch, grip } = yardGate
  const green = 0x436057, rust = 0x714934, steel = 0x636260, black = 0x282a29
  const mid = (bottom + top) / 2, height = top - bottom
  const box = (x, y, z, a, b, d, color, angle = 0) =>
    part(new T.BoxGeometry(a, b, d).rotateZ(angle).translate(x, y, z), color)
  const frame = []
  for (const x of [.03, w - .03]) frame.push(box(x, mid, 0, .06, height, .056, green))
  for (const y of [bottom + .029, top - .029]) frame.push(box(w / 2, y, 0, w - .12, .058, .056, green))
  const dx = w - .12, dy = height - .116
  frame.push(box(w / 2, mid, .021, Math.hypot(dx, dy), .045, .027, green, Math.atan2(dy, dx)))
  for (const y of [bottom + .17, top - .17]) {
    frame.push(part(new T.CylinderGeometry(.032, .032, .18, 10).translate(0, y, 0), rust))
    frame.push(box(.119, y + .033, .035, .238, .076, .012, steel))
    for (const x of [.056, .19]) frame.push(box(x, y + .033, .046, .018, .018, .012, black))
  }
  frame.push(box(w - .124, grip, 0, .16, .204, .068, green))
  const handles = [box(0, 0, 0, .027, .027, .19, steel)]
  for (const side of [-1, 1]) {
    frame.push(box(latch, grip, side * .04, .075, .154, .01, rust))
    handles.push(box(-.069, 0, side * .095, .172, .029, .028, black))
  }
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  const leaf = new T.Mesh(merge(frame), material)
  leaf.position.set(hx, yardGate.level(terrain), hz)
  leaf.name = 'Novostroyek yard gate'
  leaf.receiveShadow = leaf.castShadow = true
  const wire = new T.PlaneGeometry(dx, dy)
  const uv = wire.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * dx / 1.03, uv.getY(i) * dy / .924)
  const mesh = new T.Mesh(wire, new T.MeshLambertMaterial({
    color: 0x514d42, map: chain, alphaTest: .24, side: T.DoubleSide, userData: { net: true },
  }))
  mesh.position.set(w / 2, mid, 0)
  mesh.receiveShadow = true
  const lever = new T.Mesh(merge(handles), material)
  lever.position.set(latch, grip, 0)
  leaf.add(mesh, lever)
  scene.add(leaf)
  gates.set(scene, { leaf, lever })
  updateYardGate(scene, {})
  return leaf
}

export function updateYardGate(scene, s) {
  const gate = gates.get(scene)
  if (!gate) return
  gate.leaf.rotation.y = -yardGate.rotation(s)
  const t = Math.min(1, (s.yardGateSwing || 0) / .24)
  gate.lever.rotation.z = .38 * Math.sin(Math.PI * t)
}
