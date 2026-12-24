// Spatial lookup shared by grass, kerbs and the on-foot street readout.
export function roadIndex(roads) {
  const cell = (x) => Math.floor(x / 24)
  const grid = new Map()
  for (const [line, width, dirt, name, , stairs] of roads) {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [u, v] = line[i],
        dx = u - x,
        dz = v - z,
        d2 = dx * dx + dz * dz
      if (!d2) continue
      const segment = { line, width, dirt, name, stairs, x, z, dx, dz, d2 }
      const reach = width / 2 + 4
      for (let a = cell(Math.min(x, u) - reach); a <= cell(Math.max(x, u) + reach); a++) {
        for (let b = cell(Math.min(z, v) - reach); b <= cell(Math.max(z, v) + reach); b++) {
          const key = a * 1000 + b
          if (!grid.has(key)) grid.set(key, [])
          grid.get(key).push(segment)
        }
      }
    }
  }
  // The planting asks for hundreds of thousands of spots, so lay the squares out in one table.
  let west = Infinity, east = -Infinity, north = Infinity, south = -Infinity
  for (const key of grid.keys()) {
    const a = Math.round(key / 1000), b = key - a * 1000
    west = Math.min(west, a)
    east = Math.max(east, a)
    north = Math.min(north, b)
    south = Math.max(south, b)
  }
  const deep = south - north + 1, table = grid.size ? new Array((east - west + 1) * deep).fill(undefined) : []
  for (const [key, found] of grid) {
    const a = Math.round(key / 1000)
    table[(a - west) * deep + key - a * 1000 - north] = found
  }
  const at = (x, z) => {
    const a = cell(x), b = cell(z)
    if (a >= west && a <= east && b >= north && b <= south) return table[(a - west) * deep + b - north]
  }
  function distanceSquared(x, z, s) {
    const X = x - s.x,
      Z = z - s.z
    const t = Math.max(0, Math.min(1, (X * s.dx + Z * s.dz) / s.d2))
    return (X - t * s.dx) ** 2 + (Z - t * s.dz) ** 2
  }
  function distance(x, z, s) {
    return Math.sqrt(distanceSquared(x, z, s)) - s.width / 2
  }
  function blocked(x, z, ignore, margin = 0.6) {
    const segments = at(x, z)
    if (!segments) return
    for (const s of segments) {
      if (s.line === ignore) continue
      const reach = s.width / 2 + margin
      if (reach > 0 && distanceSquared(x, z, s) < reach * reach) return true
    }
    return false
  }
  function street(x, z) {
    let best = 3,
      name = ''
    for (const s of at(x, z) || []) {
      if (!s.name || (s.width < 4 && s.name !== 'Зелёная улица')) continue
      const d = distance(x, z, s)
      if (d < best) {
        best = d
        name = s.name
      }
    }
    return name
  }
  function direction(x, z, yaw) {
    let best = 3
    for (const s of at(x, z) || []) {
      const d = distance(x, z, s)
      if (d >= best) continue
      best = d
      yaw = Math.atan2(-s.dx, -s.dz)
    }
    return yaw
  }
  function underfoot(x, z) {
    let widest
    for (const s of at(x, z) || []) {
      if ((!widest || s.width > widest.width) && distance(x, z, s) <= 0) widest = s
    }
    return widest
  }
  // The stretches that pass near a place, or none.
  return { blocked, street, direction, underfoot, near: at }
}
