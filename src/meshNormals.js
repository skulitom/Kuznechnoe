import { BufferAttribute } from 'three'

// Each face adds its area-weighted normal to its three corners, as in BufferGeometry, but
// directly in the destination array.
export function addNormals(p, index, n, firstIndex = 0) {
  for (let i = firstIndex; i < index.length; i += 3) {
    const a = 3 * index[i], b = 3 * index[i + 1], c = 3 * index[i + 2]
    const px = p[b], py = p[b + 1], pz = p[b + 2]
    const u = p[c] - px, v = p[c + 1] - py, w = p[c + 2] - pz
    const s = p[a] - px, t = p[a + 1] - py, r = p[a + 2] - pz
    const x = v * r - w * t, y = w * s - u * r, z = u * t - v * s
    n[a] += x
    n[a + 1] += y
    n[a + 2] += z
    n[b] += x
    n[b + 1] += y
    n[b + 2] += z
    n[c] += x
    n[c + 1] += y
    n[c + 2] += z
  }
}

export function normalize(n, first = 0) {
  for (let i = first; i < n.length; i += 3) {
    const x = n[i], y = n[i + 1], z = n[i + 2]
    const f = 1 / (Math.sqrt(x * x + y * y + z * z) || 1)
    n[i] = x * f
    n[i + 1] = y * f
    n[i + 2] = z * f
  }
}

// These static meshes have tightly packed positions.
// Stream tiles keep an existing prefix of undisturbed terrain normals.
export function indexedNormals(geometry, prefix, firstIndex) {
  const p = geometry.attributes.position.array, n = new Float32Array(p.length)
  if (prefix) n.set(prefix)
  addNormals(p, geometry.index.array, n, firstIndex)
  normalize(n, prefix?.length)
  geometry.setAttribute('normal', new BufferAttribute(n, 3))
}
