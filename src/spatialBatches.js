import * as T from 'three'

// World coordinates in this survey span less than 60 cells per axis.
export function cellKey(x, z, span) {
  return Math.floor(x / span) * 1000 + Math.floor(z / span)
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
