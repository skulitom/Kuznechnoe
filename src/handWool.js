import { CylinderGeometry, Mesh, MeshLambertMaterial } from 'three'

// Both the close-up glove and the walker's vertex-coloured hands wear this wool.
export const woolColor = 0x334b64, trimColor = 0xffbf54
export const wool = new MeshLambertMaterial({ userData: { held: true }, color: woolColor })
export const trim = new MeshLambertMaterial({ userData: { held: true }, color: trimColor })

// The same knitted cuff on every sleeve. The wrist is at the origin
// and the sleeve runs down -Y. All three bands share their geometry
// across both arms, held items and gestures.
let bands
export function cuffBands() {
  return bands ??= [
    [-.019, new CylinderGeometry(.044, .057, .067, 24), wool],
    [-.015, new CylinderGeometry(.052, .053, .006, 24), trim],
    [-.028, new CylinderGeometry(.054, .055, .004, 24), trim],
  ]
}
export function addCuff(parent) {
  for (const [y, geometry, material] of cuffBands()) {
    const mesh = new Mesh(geometry, material)
    mesh.position.y = y
    parent.add(mesh)
  }
}
