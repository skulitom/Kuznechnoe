import * as T from 'three'
import { indexedNormals } from './meshNormals.js'

// Bedrock on a fine grid turned to face its joints, so that a step falls along a row of
// corners. Only the squares near or above the ground are kept. `top(x, z, ground)` is
// the height of the rock and `moss(x, z)` adds growth beyond that in the hollows.
const frame = ({ box, angle = 0, step = 0.125 }) => {
  const [west, north, east, south] = box, c = Math.cos(angle), s = Math.sin(angle)
  const x0 = (west + east) / 2, z0 = (north + south) / 2
  const wide = (Math.abs(c) * (east - west) + Math.abs(s) * (south - north)) / 2
  const deep = (Math.abs(s) * (east - west) + Math.abs(c) * (south - north)) / 2
  const cols = Math.ceil((2 * wide) / step / 4) * 4 + 1, rows = Math.ceil((2 * deep) / step / 4) * 4 + 1
  return { west, north, east, south, c, s, x0, z0, wide, deep, cols, rows, step }
}
const drawn = ({ height, relief, cols }) => (k, n) => {
  const below = k + n * cols
  if (height[k] < -500 || height[k + n] < -500 || height[below] < -500 || height[below + n] < -500) return false
  for (let row = k; row <= below; row += cols) for (let a = row; a <= row + n; a++) if (relief[a] > -0.12) return true
  return false
}
// All that takes long, as plain lists of numbers that a worker can send over.
export function outcropShape(site, H) {
  const { west, north, east, south, c, s, x0, z0, wide, deep, cols, rows, step } = frame(site)
  const { top, moss = () => 0 } = site
  const height = new Float32Array(cols * rows).fill(-1e3), relief = new Float32Array(cols * rows).fill(-1)
  const sample = (i, j) => {
    const u = i * step - wide, v = j * step - deep, x = x0 + c * u - s * v, z = z0 + s * u + c * v, k = j * cols + i
    if (x < west || x > east || z < north || z > south) return -1e3
    const ground = H(x, z), y = top(x, z, ground)
    relief[k] = y - ground
    height[k] = Math.max(y, ground - 0.3)
    return relief[k]
  }
  // Try every fourth point first, then fill in only where rock is close to the surface.
  const wideCols = (cols - 1) / 4 + 1, wideRows = (rows - 1) / 4 + 1, near = new Uint8Array(wideCols * wideRows)
  for (let j = 0; j < wideRows; j++)
    for (let i = 0; i < wideCols; i++)
      if (sample(i * 4, j * 4) > -0.8)
        for (let b = Math.max(0, j - 1); b <= Math.min(wideRows - 1, j + 1); b++)
          for (let a = Math.max(0, i - 1); a <= Math.min(wideCols - 1, i + 1); a++) near[b * wideCols + a] = 1
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++)
      if ((i % 4 || j % 4) && near[Math.round(j / 4) * wideCols + Math.round(i / 4)]) sample(i, j)
  const shown = drawn({ height, relief, cols })
  const lookup = new Int32Array(height.length).fill(-1), corners = []
  const vertex = (k) => (lookup[k] < 0 ? ((lookup[k] = corners.length), corners.push(k), lookup[k]) : lookup[k])
  const faces = (n) => {
    const index = []
    for (let j = 0; j + n < rows; j += n)
      for (let i = 0; i + n < cols; i += n) {
        const k = j * cols + i
        if (!shown(k, n)) continue
        const a = vertex(k), b = vertex(k + n), d = vertex(k + n * cols), e = vertex(k + n * cols + n)
        index.push(a, d, b, b, d, e)
      }
    return index
  }
  const full = faces(1), sparse = faces(4)
  const positions = new Float32Array(corners.length * 3), lay = new Float32Array(corners.length * 3)
  const reach = Math.max(1, Math.round(0.3 / step))
  // Compare each corner with the surface around it to find the cracks and the foot of each step.
  const away = [reach, 0, -reach, 0, 0, reach, 0, -reach]
  for (let n = 0; n < corners.length; n++) {
    const k = corners[n], i = k % cols, j = (k - i) / cols, u = i * step - wide, v = j * step - deep
    const x = x0 + c * u - s * v, z = z0 + s * u + c * v, y = height[k]
    positions[n * 3] = x
    positions[n * 3 + 1] = y
    positions[n * 3 + 2] = z
    let sum = 0, count = 0
    for (let q = 0; q < 8; q += 2) {
      const a = i + away[q], b = j + away[q + 1]
      if (a < 0 || a >= cols || b < 0 || b >= rows) continue
      const other = height[b * cols + a]
      if (other > -500) (sum += other), count++
    }
    lay[n * 3] = relief[k]
    lay[n * 3 + 1] = count ? sum / count - y : 0
    lay[n * 3 + 2] = moss(x, z)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(positions, 3))
  const Index = corners.length > 65535 ? T.Uint32BufferAttribute : T.Uint16BufferAttribute
  geo.setIndex(new Index(full, 1))
  indexedNormals(geo)
  return {
    height, relief, position: positions, lay, normal: geo.attributes.normal.array,
    index: geo.index.array, sparse: new Index(sparse, 1).array,
  }
}
export const outcropBuffers = shape => Object.values(shape).map(list => list.buffer)

// The walking height uses the same corners as the triangles.
export function outcropLevel(site, { height, relief }) {
  const { west, north, east, south, c, s, x0, z0, wide, deep, cols, rows, step } = frame(site)
  const shown = drawn({ height, relief, cols })
  return (x, z, base) => {
    if (x < west || x > east || z < north || z > south) return base
    const dx = x - x0, dz = z - z0
    const a = (dx * c + dz * s + wide) / step, b = (dz * c - dx * s + deep) / step
    const i = Math.floor(a), j = Math.floor(b)
    if (i < 0 || j < 0 || i >= cols - 1 || j >= rows - 1) return base
    const k = j * cols + i, u = a - i, v = b - j
    if (!shown(k, 1)) return base
    const y = u + v <= 1
      ? height[k] * (1 - u - v) + height[k + 1] * u + height[k + cols] * v
      : height[k + cols + 1] * (u + v - 1) + height[k + 1] * (1 - v) + height[k + cols] * (1 - u)
    return Math.max(base, y)
  }
}

// The height on several pieces of rock that lie together. Most questions are about places far from all of them.
export function outcrops(sites, levels) {
  const side = k => sites.map(({ box }) => box[k])
  const west = Math.min(...side(0)), north = Math.min(...side(1)), east = Math.max(...side(2)), south = Math.max(...side(3))
  const together = (x, z, y) => {
    if (x < west || x > east || z < north || z > south) return y
    for (const level of levels) y = level(x, z, y)
    return y
  }
  // For hands and boots.
  together.faces = (...box) => { for (const level of levels) level.faces(...box) }
  return together
}

// And so do the hands, see climb.js: every triangle that reaches into a box.
export function outcropFaces(site, { height, relief }) {
  const { west, north, east, south, c, s, x0, z0, wide, deep, cols, rows, step } = frame(site)
  const shown = drawn({ height, relief, cols })
  return (left, low, back, right, high, front, add) => {
    if (left > east || right < west || back > south || front < north) return
    let i0 = Infinity, i1 = -Infinity, j0 = Infinity, j1 = -Infinity
    for (const x of [left - x0, right - x0]) for (const z of [back - z0, front - z0]) {
      const a = (x * c + z * s + wide) / step, b = (z * c - x * s + deep) / step
      i0 = Math.min(i0, a)
      i1 = Math.max(i1, a)
      j0 = Math.min(j0, b)
      j1 = Math.max(j1, b)
    }
    const at = (i, j) => {
      const u = i * step - wide, v = j * step - deep
      return [x0 + c * u - s * v, height[j * cols + i], z0 + s * u + c * v]
    }
    for (let j = Math.max(0, Math.floor(j0)); j <= Math.min(rows - 2, Math.floor(j1)); j++) for (let i = Math.max(0, Math.floor(i0)); i <= Math.min(cols - 2, Math.floor(i1)); i++) {
      const k = j * cols + i, p = height[k], q = height[k + 1], r = height[k + cols], t = height[k + cols + 1]
      if (Math.min(p, q, r, t) > high || Math.max(p, q, r, t) < low || !shown(k, 1)) continue
      const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1)
      add(...a, ...d, ...b, 1)
      add(...b, ...d, ...e, 1)
    }
  }
}

export function outcropSurface(site, H, shape) {
  shape ??= outcropShape(site, H)
  const geo = new T.BufferGeometry()
  for (const name of ['position', 'lay', 'normal']) geo.setAttribute(name, new T.BufferAttribute(shape[name], 3))
  geo.setIndex(new T.BufferAttribute(shape.index, 1))
  const level = outcropLevel(site, shape)
  level.faces = outcropFaces(site, shape)
  return { geo, level, sparse: new T.BufferAttribute(shape.sparse, 1) }
}
