import * as T from 'three'
import { coarseIndex } from './cellMeshes.js'

// Some shapes take long to work out, are nothing but numbers, and are not looked at before the walk
// begins. Their meshes join the scene without them. The worker for the ground makes the numbers
// while the page builds the houses, see lateShapes.js, and `settle` hands them to the meshes.
const sizes = { position: 3, normal: 3, uv: 2, color: 3, relief: 1, rock: 4, rockSide: 3, tone: 4 }
const waiting = new Map()

// The program of a mesh depends on the names of its lists, so those are there from the start.
// `ready` is called with the shorter list of faces for a view from afar, if there is one.
export function unshaped(name, lists, material, ready) {
  const mesh = new T.Mesh(new T.BufferGeometry(), material)
  for (const list of lists) mesh.geometry.setAttribute(list, new T.Float32BufferAttribute([], sizes[list]))
  waiting.set(name, { mesh, ready })
  return mesh
}

export function settle(shapes) {
  for (const [name, { mesh: { geometry }, ready }] of waiting) {
    const { index, sparse, ...lists } = shapes[name]
    for (const list in lists) geometry.setAttribute(list, new T.BufferAttribute(lists[list], sizes[list]))
    if (index) geometry.setIndex(new T.BufferAttribute(index, 1))
    ready?.(sparse && new T.BufferAttribute(sparse, 1))
  }
  waiting.clear()
}

// The shapes of small plants and animals come from the worker too, before the page asks for them by name. It works
// out those that are missing.
const made = new Map()
export const bring = shapes => { for (const name in shapes) made.set(name, shapes[name]) }
export function readyMade(name, make) {
  if (!made.has(name)) return make()
  const { index, userData, ...lists } = made.get(name), shape = new T.BufferGeometry(), points = lists.position.length / 3
  // Only the shape holds the numbers from now on, so a phone can let go of them.
  made.delete(name)
  for (const list in lists) shape.setAttribute(list, new T.BufferAttribute(lists[list], lists[list].length / points))
  if (index) shape.setIndex(new T.BufferAttribute(index, 1))
  shape.userData = userData
  return shape
}

// Only the numbers of a shape, which can leave a worker without a copy.
// Build the distant list here too for detailed carvings. Otherwise the
// first turn towards one draws every face while the walk builds the list.
export function numbers(geometry, detail) {
  const { attributes, index } = geometry
  const lists = index ? { index: index.array } : {}
  if (detail) lists.sparse = new index.array.constructor(coarseIndex(geometry, detail))
  for (const name in attributes) lists[name] = attributes[name].array
  return lists
}
