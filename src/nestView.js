import * as T from 'three'

const { cos, sin, PI } = Math

// One small batch of tapered sticks for the fork, woven bowl and loose twigs.
// Only the last twig moves while the magpie carries it.
export function nestView(scene) {
  const mesh = new T.InstancedMesh(new T.CylinderGeometry(.55, 1, 1, 5), new T.MeshLambertMaterial(), 100)
  mesh.name = 'magpie nest'
  mesh.frustumCulled = false
  scene.add(mesh)
  const up = new T.Vector3(0, 1, 0), piece = new T.Object3D(), dir = new T.Vector3(), colour = new T.Color()
  const browns = [0x593924, 0x996e44, 0x684426, 0x896036, 0xba8a56]
  function stick(x, y, z, u, v, w, radius, tint) {
    dir.set(u - x, v - y, w - z)
    piece.position.set((x + u) / 2, (y + v) / 2, (z + w) / 2)
    piece.scale.set(radius, dir.length(), radius)
    piece.quaternion.setFromUnitVectors(up, dir.normalize())
    piece.updateMatrix()
    mesh.setMatrixAt(mesh.count, piece.matrix)
    mesh.setColorAt(mesh.count++, colour.set(tint))
  }
  function twig(x, y, z, angle, tilt = 0) {
    const dx = cos(angle), dz = -sin(angle), h = .18 * tilt
    stick(x - dx * .27, y - h, z - dz * .27, x + dx * .21, y + h, z + dz * .21, .011, 0xab7948)
    stick(x - dx * .1, y - .4 * h, z - dz * .1, x - dx * .2 + .09 * dz, y + .045 - h, z - dz * .2 - .09 * dx, .007, 0x936238)
  }
  let last, count, held, fixed
  return nest => {
    mesh.visible = !!nest
    if (!nest) return
    const { x, y, z, trunk, yaw, sticks, carrier, built } = nest
    if (last !== nest || count !== built || held !== carrier) {
      last = nest
      count = built
      held = carrier
      mesh.count = 0
      for (const side of [-1, 1]) {
        const a = yaw + side * .7
        stick(trunk.x, y - .48, trunk.z, x + .32 * sin(a), y + .02, z + .32 * cos(a), .051, 0x553923)
      }
      for (let i = 0; i < 22 + 13 * built; i++) {
        const a = i * 2.4, layer = i / 75, r = .075 + .17 * layer
        const u = x + r * sin(a), v = y - .14 + .19 * layer, w = z + r * cos(a)
        const dx = .19 * cos(a), dz = -.19 * sin(a), dy = .032 * sin(i * 1.7)
        stick(u - dx, v - dy, w - dz, u + dx, v + dy, w + dz, .012, browns[i % browns.length])
      }
      for (let i = built + (carrier ? 1 : 0); i < sticks.length; i++) {
        const p = sticks[i]
        twig(p.x, p.y + .012, p.z, p.angle)
      }
      fixed = mesh.count
      mesh.instanceColor.needsUpdate = true
    } else if (!carrier) return
    mesh.count = fixed
    if (carrier) {
      const b = carrier, pitch = b.pitch + (b.lean ?? 0), forward = b.size * (.21 * cos(pitch) - .105 * sin(pitch))
      const rise = b.size * (.085 + .105 * cos(pitch) + .21 * sin(pitch))
      twig(b.x + forward * sin(b.yaw), b.y + rise, b.z + forward * cos(b.yaw), b.yaw, b.roll)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}
