import * as T from 'three'

// World coordinates in this survey span less than 60 cells per axis.
export function cellKey(x, z, span) {
  return Math.floor(x / span) * 1000 + Math.floor(z / span)
}

// Keep sparse areas in large batches. Divide the busiest blocks so a street
// behind the viewer can be culled independently of the nearest railing.
export function* propCells(parts, span = 320) {
  const cells = new Map()
  for (const part of parts) {
    const e = part[0].elements
    const key = cellKey(e[12], e[14], span)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(part)
  }
  for (const cell of cells.values()) {
    if (cell.length > 1600 && span > 80) yield* propCells(cell, span / 2)
    else yield cell
  }
}

// Keep the original surfaces and UVs. Tiny cut edges and end caps no
// longer need triangles in the distance. Use the nearest point of the
// whole group, including for the reflected camera and binoculars.
export function edgeDetail(mesh, surface, distance) {
  const geo = mesh.geometry, full = geo.index
  mesh.onBeforeRender = (_, scene, camera) => {
    const near = mesh.boundingSphere.distanceToPoint(camera.position)
    geo.setIndex(near > distance * camera.projectionMatrix.elements[5] ? surface : full)
  }
  mesh.onBeforeShadow = () => geo.setIndex(full)
}

// Billboards are positioned in the vertex shader. Three's default bound would
// enclose only the unit quad at the origin. Use the real bases and leave room
// for the tallest crown to turn, lean and sway, including in the shadow pass.
export function billboardTiles(source, material, span) {
  const { base } = source.attributes
  const cells = new Map()
  for (let i = 0; i < base.count; i++) {
    const key = cellKey(base.getX(i), base.getZ(i), span)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(i)
  }
  const meshes = []
  for (const list of cells.values()) {
    const geo = new T.InstancedBufferGeometry()
    geo.setIndex(source.index)
    for (const [key, attr] of Object.entries(source.attributes)) {
      if (!attr.isInstancedBufferAttribute) {
        geo.setAttribute(key, attr)
        continue
      }
      const size = attr.itemSize
      const values = new attr.array.constructor(list.length * size)
      for (let j = 0; j < list.length; j++) {
        for (let k = 0; k < size; k++) values[j * size + k] = attr.array[list[j] * size + k]
      }
      geo.setAttribute(key, new T.InstancedBufferAttribute(values, size, attr.normalized))
    }
    let height = 0
    for (const i of list) height = Math.max(height, Math.abs(base.getW(i)))
    const bounds = new T.Box3().setFromBufferAttribute(geo.attributes.base)
    geo.boundingSphere = bounds.getBoundingSphere(new T.Sphere())
    geo.boundingSphere.radius += 2 * height
    meshes.push(new T.Mesh(geo, material))
  }
  return meshes
}
