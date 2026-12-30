import * as T from 'three'

// A room can be measured with gaps on the shelves. Keep the original
// bounds available until the stock is back, but collide with the live mesh.
const places = new WeakMap(), prints = new WeakMap()
export const shelfPlaces = mesh => places.get(mesh)
export const shelfIndices = index => prints.get(index) ?? index?.array
export let stockRevision = 0

// Take single instances off the shelf, or put them back where they were.
const nothing = new T.Matrix4().makeScale(0, 0, 0)
export function putAway(meshes) {
  return (parts, gone) => {
    for (const [name, i] of parts) {
      const mesh = meshes.get(name)
      let saved = places.get(mesh)
      if (!mesh || (saved?.has(i) ?? false) === gone) continue
      if (gone) {
        if (!saved) places.set(mesh, saved = new Map())
        if (!mesh.boundingSphere) mesh.computeBoundingSphere()
        const place = new T.Matrix4()
        mesh.getMatrixAt(i, place)
        saved.set(i, place)
        mesh.setMatrixAt(i, nothing)
      } else {
        mesh.setMatrixAt(i, saved.get(i))
        saved.delete(i)
        if (!saved.size) places.delete(mesh)
      }
      mesh.instanceMatrix.needsUpdate = true
      stockRevision++
    }
  }
}

// Several sales may share a single sheet. Keep one complete index while
// any part is missing, including for the finer bounds made on a first hit.
export function putPrintAway(part, gone) {
  const { page, start, end } = part, { index } = page
  if (!index || !!part.gone === gone) return
  if (gone) {
    if (!page.missing) prints.set(index, index.array.slice())
    page.missing = (page.missing ?? 0) + 1
    index.array.fill(0, start, end)
  } else {
    index.array.set(prints.get(index).subarray(start, end), start)
    page.missing--
    if (!page.missing) prints.delete(index)
  }
  part.gone = gone
  index.addUpdateRange(start, end - start)
  index.needsUpdate = true
  stockRevision++
}
