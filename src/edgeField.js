// Metres to the nearest outline on an even grid, positive inside, so that many points can be asked
// cheaply. Rings inside rings are holes. Beyond `reach` metres the distance stays at `reach`.
export function edgeField(rings, [x0, z0, x1, z1], step, reach) {
  const cols = Math.ceil((x1 - x0) / step) + 1, rows = Math.ceil((z1 - z0) / step) + 1
  const data = new Float32Array(cols * rows).fill(reach * reach), cuts = Array.from({ length: rows }, () => [])
  const col = x => Math.min(cols, Math.max(0, Math.ceil((x - x0) / step)))
  const row = z => Math.min(rows, Math.max(0, Math.ceil((z - z0) / step)))
  for (const ring of rings) for (const [i, [x, z]] of ring.entries()) {
    const [u, v] = ring[(i + 1) % ring.length], dx = u - x, dz = v - z, length2 = dx * dx + dz * dz
    if (!length2) continue
    for (let j = row(Math.min(z, v)); j < rows && z0 + j * step < Math.max(z, v); j++) cuts[j].push(x + (z0 + j * step - z) * dx / dz)
    for (let j = row(Math.min(z, v) - reach); j < row(Math.max(z, v) + reach); j++)
      for (let k = col(Math.min(x, u) - reach); k < col(Math.max(x, u) + reach); k++) {
        const a = x0 + k * step - x, b = z0 + j * step - z, t = Math.max(0, Math.min(1, (a * dx + b * dz) / length2))
        const d = (a - t * dx) ** 2 + (b - t * dz) ** 2
        if (d < data[j * cols + k]) data[j * cols + k] = d
      }
  }
  for (const [j, across] of cuts.entries()) {
    across.sort((a, b) => a - b)
    let cut = 0
    for (let k = 0; k < cols; k++) {
      while (cut < across.length && across[cut] <= x0 + k * step) cut++
      const d = Math.sqrt(data[j * cols + k])
      data[j * cols + k] = cut % 2 ? d : -d
    }
  }
  function at(x, z) {
    const u = Math.max(0, Math.min(cols - 1.001, (x - x0) / step)), v = Math.max(0, Math.min(rows - 1.001, (z - z0) / step))
    const k = Math.floor(u), j = Math.floor(v), a = u - k, b = v - j, i = j * cols + k
    return (data[i] * (1 - a) + data[i + 1] * a) * (1 - b) + (data[i + cols] * (1 - a) + data[i + cols + 1] * a) * b
  }
  return { cols, rows, step, data, at }
}

export function inRing(ring, x, z) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [u, v] = ring[j]
    if (b > z !== v > z && x < (u - a) * (z - b) / (v - b) + a) inside = !inside
  }
  return inside
}
