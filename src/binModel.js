import { BoxGeometry, CylinderGeometry, Mesh } from 'three'
import { urns } from './bins.js'
import { merge, part, plain, solid } from './foodParts.js'

// A round steel urn that tips on two posts.
export function drawUrns(scene, ground) {
  const green = 0x3f6b57, dark = 0x23272a, steel = 0x474e4c
  const box = (x, y, z, w, h, d, color) => part(new BoxGeometry(w, h, d).translate(x, y, z), color)
  const urn = merge([
    solid([[.1, 0], [.1, .15], [.12, .165], [.56, .19], [.585, .2], [.6, .2], [.6, .184], [.5, .18]], green, 20),
    solid([[.5, .18], [.34, .172], [.33, 0]], dark, 20),
    ...[-1, 1].flatMap(s => [box(.225 * s, .24, 0, .028, .56, .045, steel), box(.225 * s, .012, 0, .05, .024, .34, steel), part(new CylinderGeometry(.018, .018, .05, 8).rotateZ(Math.PI / 2).translate(.205 * s, .43, 0), steel)]),
  ])
  for (const { x, z, a } of urns) {
    const mesh = new Mesh(urn, plain())
    mesh.position.set(x, ground(x, z), z)
    mesh.rotation.y = -a
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
  }
}
