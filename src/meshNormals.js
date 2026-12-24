import { BufferAttribute } from 'three'

// These static meshes have tightly packed positions. Accumulate the same
// area-weighted normals as BufferGeometry directly in the destination array.
// Stream tiles keep an existing prefix of undisturbed terrain normals.
export function indexedNormals(geometry, prefix, firstIndex = 0) {
  const p = geometry.attributes.position.array
  const index = geometry.index.array
  const n = new Float32Array(p.length)
  if (prefix) n.set(prefix)
  for (let i = firstIndex; i < index.length; i += 3) {
    const a = 3 * index[i], b = 3 * index[i + 1], c = 3 * index[i + 2]
    const u = p[c] - p[b], v = p[c + 1] - p[b + 1], w = p[c + 2] - p[b + 2]
    const s = p[a] - p[b], t = p[a + 1] - p[b + 1], r = p[a + 2] - p[b + 2]
    const x = v * r - w * t, y = w * s - u * r, z = u * t - v * s
    for (let j = i; j < i + 3; j++) {
      const k = 3 * index[j]
      n[k] += x
      n[k + 1] += y
      n[k + 2] += z
    }
  }
  for (let i = prefix?.length ?? 0; i < n.length; i += 3) {
    const x = n[i], y = n[i + 1], z = n[i + 2]
    const f = 1 / (Math.sqrt(x * x + y * y + z * z) || 1)
    n[i] *= f
    n[i + 1] *= f
    n[i + 2] *= f
  }
  geometry.setAttribute('normal', new BufferAttribute(n, 3))
}

// Paving is cut along the 4 m squares of the ground, so its own faces would shade each square by
// itself. It takes its slope from the squares around it, as the ground does.
export function groundNormals(geometry, { from, to, height }) {
  const p = geometry.attributes.position.array, n = geometry.attributes.normal.array
  for (let i = 3 * from; i < 3 * to; i += 3) {
    const x = p[i], z = p[i + 2], u = height(x - 4, z) - height(x + 4, z), w = height(x, z - 4) - height(x, z + 4)
    // Some faces are wound the other way round, and are lit from behind.
    const f = (n[i + 1] < 0 ? -1 : 1) / Math.sqrt(u * u + w * w + 64)
    n[i] = u * f
    n[i + 1] = 8 * f
    n[i + 2] = w * f
  }
}
