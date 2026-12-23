// The four-metre elevation raster straddles the water polygon. Resolve
// the strip that intersects it at the same half-metre spacing as streams.
// Positive distances run inland. The main beach has a much gentler slope.
const step = 0.5
const fade = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t))
export const atSpillway = (x, z) => Math.hypot(x + 691, z + 1442.4) < 0.1

// Mapped reach 106307829 runs from the bank into culvert 24320494.
// The lengths of the exposed pipe collar and its apron are estimated.
export function culvertInlet(data) {
  const line = data.streams?.find(([p, q]) => p && q && atSpillway(...p))
  const lake = data.lakes?.find(([, ring]) => ring.some((p) => atSpillway(...p)))
  if (!line || !lake) return null
  const [[x, z], [a, b]] = line,
    dir = Math.atan2(b - z, a - x)
  const length = Math.hypot(a - x, b - z) - 1.95
  return { x: x + length * Math.cos(dir), z: z + length * Math.sin(dir), y: lake[0], dir, length }
}

export function ratnoyeEdge(lakes, H, register) {
  const lake = lakes?.find(([, ring]) => ring.some(([x, z]) => atSpillway(x, z)))
  if (!lake) return null
  return lakeEdge(lake, H, register, Infinity, shoreWander)
}

// Small spits and bays along the straight lines of the map, in metres towards the water.
export const shoreWander = (x, z) => 0.52 + 0.27 * Math.sin(0.43 * x + 0.21 * z) + 0.15 * Math.sin(1.07 * x - 0.71 * z + 1) + 0.09 * Math.sin(2.3 * x + 1.9 * z)

export function lakeEdge([level, ring], H, register, southLimit = Infinity, wander = () => 0) {
  const xs = ring.map((p) => p[0]),
    zs = ring.map((p) => p[1])
  const x0 = Math.floor(Math.min(...xs)) - 8,
    z0 = Math.floor(Math.min(...zs)) - 8
  const cols = 1 + (Math.ceil(Math.max(...xs)) + 8 - x0) / step
  const rows = 1 + (Math.ceil(Math.max(...zs)) + 8 - z0) / step
  const offset = new Float32Array(rows * cols),
    wet = new Float32Array(rows * cols)
  // Visit the narrow bounding boxes of individual segments. The scan
  // crossings handle concave corners and coincident segment ends.
  const crossings = Array.from({ length: rows }, () => [])
  const distance = new Float32Array(rows * cols).fill(Infinity)
  const belt = []
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[i],
      [u, v] = ring[(i + 1) % ring.length]
    const dx = u - x,
      dz = v - z,
      len2 = dx * dx + dz * dz
    if (!len2) continue
    const left = Math.floor((Math.min(x, u) - x0 - 5) / step),
      right = Math.ceil((Math.max(x, u) - x0 + 5) / step)
    const first = Math.floor((Math.min(z, v) - z0 - 5) / step),
      last = Math.ceil((Math.max(z, v) - z0 + 5) / step)
    for (let row = first; row <= last; row++) {
      const b = z0 + row * step
      if (b < z !== b < v) crossings[row].push(x + ((b - z) * dx) / dz)
      for (let col = left; col <= right; col++) {
        const a = x0 + col * step - x
        const t = Math.max(0, Math.min(1, (a * dx + (b - z) * dz) / len2))
        const d = (a - t * dx) ** 2 + (b - z - t * dz) ** 2
        const k = row * cols + col
        if (d >= 25 || d >= distance[k]) continue
        if (distance[k] === Infinity) belt.push(k)
        distance[k] = d
      }
    }
  }
  const cells = new Set()
  for (const k of belt) {
    const i = k % cols,
      j = (k - i) / cols
    const x = x0 + i * step,
      z = z0 + j * step
    let inside = false
    for (const cut of crossings[j]) if (x < cut) inside = !inside
    const d = Math.sqrt(distance[k]) * (inside ? -1 : 1)
    if (z > southLimit) continue
    const old = H(x, z)
    const beach = fade((x + 857) / 17) * fade((-766 - x) / 22) * fade((-1480 - z) / 24)
    const slope = 0.195 - 0.155 * beach
    const target = level + slope * (d + wander(x, z)) - 0.008
    const transition = fade((Math.abs(d) - 0.46) / 4.54)
    let y = target + (old - target) * transition
    if (inside) y = Math.min(y, Math.max(level - 0.008, target))
    offset[k] = y - old
    wet[k] = 1 - fade((d - 0.62) / 3.12)
    // A point on a 4 m tile edge is shared by both incident cells.
    for (let a = x % 4 === 0 ? -1 : 0; a <= 0; a++)
      for (let b = z % 4 === 0 ? -1 : 0; b <= 0; b++) {
        const cx = Math.floor((x + 2800) / 4) + a,
          cz = Math.floor((z + 2800) / 4) + b
        const code = cz * 1400 + cx
        if (!cells.has(code)) {
          register(cx, cz)
          cells.add(code)
        }
      }
  }

  function sample(x, z, h) {
    const a = (x - x0) / step,
      b = (z - z0) / step
    if (a < 0 || b < 0 || a >= cols - 1 || b >= rows - 1) return null
    const i = Math.floor(a),
      j = Math.floor(b),
      u = a - i,
      v = b - j
    const k = i + j * cols
    // Use the mesh diagonal, including where 25 cm ditch cells overlap.
    function value(array) {
      return u + v <= 1
        ? array[k] * (1 - u - v) + array[k + 1] * u + array[k + cols] * v
        : array[k + cols + 1] * (u + v - 1) + array[k + 1] * (1 - v) + array[k + cols] * (1 - u)
    }
    const rise = value(offset),
      damp = value(wet)
    return rise || damp ? { y: h + rise, wet: -damp } : null
  }
  function contains(x, z) {
    return x >= x0 && x < x0 + cols * step && z >= z0 && z < z0 + rows * step
  }
  return { level, sample, contains }
}
