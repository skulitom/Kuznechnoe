import * as T from 'three'

// What a glove needs to know about the thing in it: how far that reaches at
// each height. Everything is in the glove's own frame, where the palm is on the
// right, the fingers go round the far side and the thumb stays on the near one.
const { hypot, min, max, PI, sin, cos, ceil, atan2 } = Math

// Every corner and triangle that can be seen, in the glove's frame. Fins, cords
// and stalks give way, so they are marked `soft` and left out.
function shell(item, frame) {
  const meshes = []
  const visit = (node, above) => {
    if (!node.visible || node.isSprite || node.userData.soft) return
    node.updateMatrix()
    const here = above.clone().multiply(node.matrix)
    if (node.isMesh && !node.isInstancedMesh) meshes.push([node.geometry, here.elements])
    for (const child of node.children) visit(child, here)
  }
  visit(item, frame.clone().invert())
  const size = pick => meshes.reduce((sum, [g]) => sum + pick(g), 0), count = g => g.attributes.position.count
  const at = new Float32Array(3 * size(count)), index = new Uint32Array(size(g => g.index?.count ?? count(g)))
  let first = 0, next = 0
  for (const [g, m] of meshes) {
    const { array } = g.attributes.position, n = count(g)
    for (let i = 0; i < 3 * n; i += 3) for (let k = 0; k < 3; k++) at[3 * first + i + k] = m[k] * array[i] + m[4 + k] * array[i + 1] + m[8 + k] * array[i + 2] + m[12 + k]
    if (g.index) for (const i of g.index.array) index[next++] = first + i
    else for (let i = 0; i < n; i++) index[next++] = first + i
    first += n
  }
  return { at, index }
}

// The outline of a set of points, counterclockwise from above.
export function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  if (p.length < 3) return p
  const half = list => {
    const h = []
    for (const q of list) {
      while (h.length > 1 && cross(h.at(-2), h.at(-1), q) <= 0) h.pop()
      h.push(q)
    }
    return h.slice(0, -1)
  }
  return [...half(p), ...half(p.reverse())]
}

// The path of a finger laid on that outline: its middle runs `r` away from it.
// It starts at the palm, on the right, and goes `length` round the far side, or
// round the near side for a thumb. It stops short of closing the ring.
export function around(points, r, length, near = false, closes = .78) {
  // The far side has the smaller z, so the outline is mirrored to walk it.
  const ring = hull(near ? points : points.map(([x, z]) => [x, -z])), path = []
  ring.forEach((p, i) => {
    const before = ring.at(i - 1), after = ring[(i + 1) % ring.length]
    const out = (a, b) => atan2(-(b[0] - a[0]), b[1] - a[1])
    let from = out(before, p), to = out(p, after)
    while (to < from) to += 2 * PI
    if (ring.length < 2) to = from + 2 * PI
    const steps = max(1, ceil((to - from) / .3))
    for (let k = 0; k <= steps; k++) {
      const a = from + (to - from) * k / steps
      path.push([p[0] + r * cos(a), p[1] + r * sin(a)])
    }
  })
  // From the point furthest right.
  const first = path.reduce((best, p, i) => p[0] > path[best][0] + 1e-6 ? i : best, 0), loop = [...path.slice(first), ...path.slice(0, first + 1)]
  const steps = loop.slice(1).map((p, i) => hypot(p[0] - loop[i][0], p[1] - loop[i][1])), whole = steps.reduce((a, b) => a + b, 0), goal = min(length, whole * closes), count = 9
  const line = []
  for (let k = 0, i = 0, gone = 0; k <= count; k++) {
    const at = goal * k / count
    while (i < steps.length - 1 && gone + steps[i] < at) gone += steps[i++]
    const f = steps[i] ? (at - gone) / steps[i] : 0, a = loop[i], b = loop[i + 1]
    const x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f
    line.push([x, near ? z : -z])
  }
  return line
}

export function feel(item, frame = new T.Matrix4()) {
  const { at, index } = shell(item, frame), slices = new Map()
  // Where a level plane cuts it, as pairs of ends.
  function slice(y) {
    const key = Math.round(y * 1e5)
    if (slices.has(key)) return slices.get(key)
    const cuts = []
    const cross = (i, k) => {
      const f = (at[i + 1] - y) / (at[i + 1] - at[k + 1])
      return [at[i] + (at[k] - at[i]) * f, at[i + 2] + (at[k + 2] - at[i + 2]) * f]
    }
    for (let i = 0; i < index.length; i += 3) {
      const a = 3 * index[i], b = 3 * index[i + 1], c = 3 * index[i + 2], up = at[a + 1] > y, over = at[b + 1] > y, high = at[c + 1] > y
      if (up === over && over === high) continue
      // One corner is on its own side of the plane.
      cuts.push(up === over ? [cross(a, c), cross(b, c)] : over === high ? [cross(a, b), cross(a, c)] : [cross(a, b), cross(b, c)])
    }
    slices.set(key, cuts)
    return cuts
  }
  // Everything a finger as thick as `r` can touch at this height.
  const band = (y, r) => [y - .6 * r, y, y + .6 * r].flatMap(slice)
  // The furthest that the band reaches towards one side (`way` is 1 for near
  // and -1 for far) between two places from left to right. A finger lies
  // straight over hollows.
  function side(y, r, left, right, way) {
    const points = []
    for (const [p, q] of band(y, r)) {
      const [a, b] = p[0] < q[0] ? [p, q] : [q, p], wide = b[0] - a[0]
      if (b[0] < left || a[0] > right) continue
      if (wide < 1e-7) points.push(a, b)
      else for (const x of [max(left, a[0]), min(right, b[0])]) points.push([x, a[1] + (b[1] - a[1]) * (x - a[0]) / wide])
    }
    if (!points.length) return
    // The outer half of the outline, from left to right.
    const line = []
    for (const p of points.map(([x, z]) => [x, way * z]).sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
      if (line.length && p[0] - line.at(-1)[0] < 1e-7) {
        if (p[1] <= line.at(-1)[1]) continue
        line.pop()
      }
      while (line.length > 1) {
        const [a, b] = line.slice(-2)
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) < 0) break
        line.pop()
      }
      line.push(p)
    }
    const low = line[0][0], high = line.at(-1)[0]
    return Object.assign(x => {
      const to = max(low, min(high, x)), i = max(1, line.findIndex(p => p[0] >= to)), b = line[min(i, line.length - 1)], a = line[min(i, line.length - 1) - 1] ?? b
      return way * (b[0] > a[0] ? a[1] + (b[1] - a[1]) * (to - a[0]) / (b[0] - a[0]) : b[1])
    }, { left: low, right: high })
  }
  // How far right it comes between two heights, for the palm.
  function reach(low, high, deep = Infinity) {
    let x = -Infinity
    for (let i = 0; i <= 8; i++) for (const cut of slice(low + (high - low) * i / 8)) for (const p of cut) if (Math.abs(p[1]) < deep) x = max(x, p[0])
    return x
  }
  return { band, side, reach }
}
