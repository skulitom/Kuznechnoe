// Shapes for bedrock that comes through the soil: long backs smoothed by the ice,
// broken along two sets of joints into sheets and low steps.
const { floor, min, max, hypot, abs, sin, cos, exp } = Math
const clamp = (v) => min(1, max(0, v))
const ease = (v) => (v = clamp(v)) * v * (3 - 2 * v)

const hash = (i, j) => {
  const n = sin(i * 127.1 + j * 311.7 + 4.7) * 43758.5453
  return n - floor(n)
}

// Rows of blocks in a rock mass. `dome` gives the smooth height at a point. The result
// steps between flat-lying sheets where `amount` is 1 and keeps the smooth surface at 0.
// A wide `rim` rounds the steps. A block follows the slope until it is `hold` off its middle.
export function jointed(dome, { angle = 0.3, wide = 1.5, long = 2.5, sheet = 0.22, uneven = 0.07, seam = 0.07, wander = 1, rim = 0.09, hold = 0.35 } = {}) {
  const c = cos(angle), s = sin(angle)
  // Every sample on a block shares its middle, so look the block up after the first one.
  const blocks = new Map()
  // The same few numbers of a row and of a joint are wanted again for every point along it.
  const known = f => {
    const list = new Map()
    return n => {
      let v = list.get(n)
      if (v === undefined) list.set(n, v = f(n))
      return v
    }
  }
  const shiftOf = known(k => hash(k, 7)), open = known(i => hash(i, 57) > 0.12)
  const parted = known(n => hash(3 * floor(n / 65536), n - 65536 * floor(n / 65536) - 32768) > 0.25)
  const tread = (i, j, shift, smooth) => {
    const key = i * 4096 + j
    let block = blocks.get(key)
    if (!block) {
      const a = (i + 0.5) * wide, b = (j + 0.5 - shift) * long
      const middle = dome(a * c - b * s, a * s + b * c)
      // Lay the block on the nearest sheet, tilted a little less than the dome.
      const level = (floor(middle / sheet + 0.6 * hash(i, j)) + 0.4) * sheet
      blocks.set(key, (block = [middle, level, uneven * (hash(j, i + 31) - 0.5)]))
    }
    return block[1] + max(-hold, min(hold, smooth - block[0])) * 0.5 + block[2]
  }
  return (x, z, amount = 1) => {
    const smooth = dome(x, z)
    if (amount <= 0) return smooth
    // The joints wander, so the edges are not ruled lines.
    const p = x * c + z * s, q = z * c - x * s
    const a = (p + wander * (0.16 * sin(q * 0.9) + 0.07 * sin(q * 2.7 + 1))) / wide
    const along = q + wander * (0.13 * sin(p * 1.3 + 2) + 0.05 * sin(p * 3.7))
    const i = floor(a), across = a - i
    let crack = 0
    const row = (k) => {
      const shift = shiftOf(k), b = along / long + shift, j = floor(b), t = b - j
      const near = min(t, 1 - t) * long
      if (k === i) crack = max(crack, parted(k * 65536 + j + (t > 0.5 ? 1 : 0) + 32768) ? exp(-near / 0.07) : 0)
      const here = tread(k, j, shift, smooth)
      if (near > rim) return here
      const next = tread(k, t < 0.5 ? j - 1 : j + 1, shift, smooth)
      return here + (next - here) * (0.5 - 0.5 * ease(near / rim))
    }
    let y = row(i)
    const near = min(across, 1 - across) * wide
    if (near < rim) y += (row(across < 0.5 ? i - 1 : i + 1) - y) * (0.5 - 0.5 * ease(near / rim))
    crack = max(crack, open(i + (across > 0.5 ? 1 : 0)) ? exp(-near / 0.07) : 0)
    return smooth + (y - smooth) * amount - seam * crack * (0.45 + 0.55 * amount)
  }
}

// A flat-lying slab whose outline follows a few straight joints. Returns 1 at the
// outline, 0 in the middle, and Infinity where it is certain to be over `most`.
export function slabOutline(seed, sharp = 8) {
  const sides = 5 + floor(hash(seed, 3) * 2), start = hash(seed, 5) * 6.28
  const planes = Array.from({ length: sides }, (_, i) => {
    const a = start + ((i + 0.6 * (hash(seed, i + 11) - 0.5)) * 6.283) / sides
    return [cos(a), sin(a), 0.86 + 0.2 * hash(seed, i + 23)]
  })
  return (p, q, most = Infinity) => {
    for (let i = 0; i < sides; i++) if ((planes[i][0] * p + planes[i][1] * q) / planes[i][2] > most) return Infinity
    let sum = 0
    for (let i = 0; i < sides; i++) {
      const t = (planes[i][0] * p + planes[i][1] * q) / planes[i][2]
      if (t > 0) sum += t ** sharp
    }
    return sum ** (1 / sharp)
  }
}

// A ridge of rock along a line of [x, z, half-width, rise]. `nose` rounds off the two
// ends. The result is the rise over the ground, below zero away from the rock.
export function rockBack(line, nose = [1.4, 2.5]) {
  const parts = line.slice(1).map((b, i) => {
    const a = line[i]
    return { a, b, dx: b[0] - a[0], dz: b[1] - a[1], length: hypot(b[0] - a[0], b[1] - a[1]) }
  })
  const reach = max(...line.map((p) => p[2])) + max(...nose) + 1
  const xs = line.map((p) => p[0]), zs = line.map((p) => p[1])
  const west = min(...xs) - reach, east = max(...xs) + reach, north = min(...zs) - reach, south = max(...zs) + reach
  const rise = (x, z) => {
    if (x < west || x > east || z < north || z > south) return -1
    // Beyond this there is no rock, so a part that lies further away cannot matter.
    let best = 1.6, result = -1
    const uneven = 1 + 0.13 * sin(x * 0.83 + z * 0.61) + 0.07 * sin(z * 1.9 - x * 0.7)
    for (let i = 0; i < parts.length; i++) {
      const { a, b, dx, dz, length } = parts[i]
      const raw = ((x - a[0]) * dx + (z - a[1]) * dz) / length / length
      const t = clamp(raw)
      const over = raw < 0 && i === 0 ? (-raw * length) / nose[0] : raw > 1 && i === parts.length - 1 ? ((raw - 1) * length) / nose[1] : 0
      const outside = over || raw === t ? 0 : abs(raw - t) * length
      const side = ((x - a[0]) * -dz + (z - a[1]) * dx) / length
      const half = (a[2] + (b[2] - a[2]) * t) * uneven
      if (abs(side) > 1.7 * half || over > 1.7) continue
      const r = hypot(hypot(side, outside) / half, over)
      if (r < best) {
        best = r
        const high = a[3] + (b[3] - a[3]) * t
        result = (high + 0.14) * (1 - r ** 2.6) - 0.14
      }
    }
    return result
  }
  rise.box = [west, north, east, south]
  return rise
}
