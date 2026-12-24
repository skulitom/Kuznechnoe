import * as T from 'three'

// Trunks and branches of trees that one can walk up to. Each is one skin from
// end to end. Its pieces share their rings, so that no joint shows in the
// outline, in the colour or in the light.
const { sin, cos, PI, max, min, round } = Math

// Points in between on a smooth curve that passes through all the given ones.
export function bent(points, parts) {
  if (parts < 2 || points.length < 3) return points.map((p, i) => [p, i])
  const curve = new T.CatmullRomCurve3(points, false, 'centripetal'), n = points.length - 1
  return Array.from({ length: n * parts + 1 }, (_, k) => [k % parts ? curve.getPoint(k / (n * parts)) : points[k / parts], k / parts])
}

export function smoothWood() {
  const position = [], normal = [], color = [], uv = [], index = []
  const along = new T.Vector3(), side = new T.Vector3(), across = new T.Vector3(), out = new T.Vector3(), tint = new T.Color(), other = new T.Color()
  // `radii` and `colours` belong to the points. `parts` is how many pieces the
  // way between two points is cut into, for a smoother bend.
  function stem(points, radii, colours, { parts = 1, sides = max(4, min(14, round(4 + 45 * radii[0]))) } = {}) {
    const rings = bent(points, parts), last = rings.length - 1, first = position.length / 3
    const value = (list, t) => { const i = min(points.length - 2, Math.floor(t)); return list[i] + (list[i + 1] - list[i]) * (t - i) }
    // The bark meets itself behind the stem when a whole number of sheets goes round.
    // Stretched along the stem, its grain turns into furrows.
    const sheets = max(1, round(8 * radii[0]))
    let far = 0
    side.set(1, 0, 0)
    for (let i = 0; i <= last; i++) {
      const [p, t] = rings[i], a = max(0, i - 1), b = min(last, i + 1), gap = rings[a][0].distanceTo(rings[b][0])
      along.subVectors(rings[b][0], rings[a][0]).normalize()
      // Carry the last ring's direction on, so that the skin never twists.
      side.addScaledVector(along, -side.dot(along))
      if (side.lengthSq() < 1e-4) side.set(0, 0, 1).addScaledVector(along, -along.z)
      side.normalize()
      across.crossVectors(along, side)
      const r = value(radii, t), slope = (value(radii, rings[a][1]) - value(radii, rings[b][1])) / gap, k = min(points.length - 2, Math.floor(t))
      tint.set(colours[k] ?? colours.at(-1)).lerp(other.set(colours[k + 1] ?? colours.at(-1)), t - k)
      if (i) far += p.distanceTo(rings[i - 1][0])
      for (let s = 0; s <= sides; s++) {
        const turn = 2 * PI * s / sides
        out.copy(side).multiplyScalar(cos(turn)).addScaledVector(across, sin(turn))
        position.push(p.x + r * out.x, p.y + r * out.y, p.z + r * out.z)
        out.addScaledVector(along, slope).normalize()
        normal.push(out.x, out.y, out.z)
        color.push(tint.r, tint.g, tint.b)
        uv.push(sheets * s / sides, far * .16)
        if (i && s) { const q = first + i * (sides + 1) + s, o = q - sides - 1; index.push(o - 1, o, q - 1, o, q, q - 1) }
      }
    }
  }
  function finish(scene, material) {
    const geometry = new T.BufferGeometry()
    for (const [name, list, size] of [['position', position, 3], ['normal', normal, 3], ['color', color, 3], ['uv', uv, 2]]) geometry.setAttribute(name, new T.Float32BufferAttribute(list, size))
    geometry.setIndex(index)
    const mesh = new T.Mesh(geometry, material)
    mesh.receiveShadow = mesh.castShadow = true
    scene.add(mesh)
    return mesh
  }
  return { stem, finish }
}
