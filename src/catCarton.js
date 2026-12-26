import * as T from 'three'
import { pieces } from './pickerModel.js'

// Just off the gravel outside Solnishko. The near end is torn down
// and folded out, so Ryzhik can enter and leave at paw height.
export const carton = { x: 1205.57, z: 84.64, lift: .092 }
export const boxTime = s => s.timeOfDay === 'evening' && s.weather === 'clear' && s.season !== 3

export function leaveCarton(scene, ground) {
  const { x, z, lift } = carton
  const { slab, rod, finish } = pieces()
  const brown = 0xbd894f, inside = 0x93653e, edge = 0xe4b679, print = 0x593521
  slab(inside, 0, -.009, 0, .91, .018, .65)
  slab(brown, .448, .134, 0, .012, .27, .65)
  slab(edge, .511, .307, 0, .15, .008, .64, .52)
  slab(brown, -.532, -.016, 0, .165, .009, .63, .13)
  for (const side of [-1, 1]) {
    const wall = side * .319
    slab(brown, 0, .104, wall, .91, .215, .012)
    slab(edge, 0, .212, wall, .91, .005, .013)
    slab(inside, .22, .156, wall + side * .009, .017, .106, .004)
    slab(0xe9deb7, -.14, .109, wall + side * .008, .24, .093, .002)
    for (const y of [.09, .109, .128]) slab(print, -.165, y, wall + side * .01, .138, .007, .003)
    const arrow = wall + side * .01
    for (const u of [.31, .367]) {
      rod(print, [u, .061, arrow], [u, .137, arrow], .006)
      for (const sign of [-1, 1]) rod(print, [u, .137, arrow], [u + sign * .018, .114, arrow], .005)
    }
    slab(print, .338, .05, arrow, .105, .012, .003)
  }
  const mesh = new T.Mesh(finish(), new T.MeshLambertMaterial({ vertexColors: true }))
  mesh.name = 'discarded grocery carton'
  mesh.receiveShadow = true
  mesh.position.set(x, ground(x, z) + lift, z)
  scene.add(mesh)
  return mesh
}
