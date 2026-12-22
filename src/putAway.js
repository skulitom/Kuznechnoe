import * as T from 'three'

// Take single instances off the shelf, or put them back where they were.
const nothing = new T.Matrix4().makeScale(0, 0, 0)
export function putAway(meshes) {
  const places = new Map()
  return (parts, gone) => {
    for (const [name, i] of parts) {
      const mesh = meshes.get(name), key = name + ' ' + i
      if (!mesh) continue
      if (gone && !places.has(key)) {
        const place = new T.Matrix4()
        mesh.getMatrixAt(i, place)
        places.set(key, place)
      }
      mesh.setMatrixAt(i, gone ? nothing : places.get(key))
      mesh.instanceMatrix.needsUpdate = true
    }
  }
}
