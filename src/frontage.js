import * as T from 'three'

// A mapped entrance splits the OSM ring, but it doesn't split the façade.
// Join the straight runs while preserving small returns at projecting stairs.
export function elevations(ring, entries) {
  const loop = ring.map((p, i) => i)
  if (T.ShapeUtils.area(ring.map((p) => new T.Vector2(...p))) > 0) loop.reverse()
  const point = (j) => ring[loop[(j + loop.length) % loop.length]]
  const corners = []
  for (let i = 0; i < loop.length; i++) {
    const [x, z] = point(i)
    const [a, b] = point(i - 1)
    const [c, d] = point(i + 1)
    const angle = Math.atan2(d - z, c - x) - Math.atan2(z - b, x - a)
    if (Math.cos(angle) < 0.977) corners.push(i)
  }
  return corners.map((j, k) => {
    const [x, z] = point(j)
    const end = corners[k + 1] ?? corners[0] + loop.length
    const [a, b] = point(end)
    const length = Math.hypot(a - x, b - z)
    const angle = Math.atan2(b - z, a - x)
    const doors = []
    for (let i = j; i < end; i++) {
      const node = loop[i % loop.length]
      const entry = entries.find(([index]) => index === node)
      if (!entry) continue
      const [u, v] = ring[node]
      const at = (u - x) * Math.cos(angle) + (v - z) * Math.sin(angle)
      doors.push({ u: at, type: entry[1], node })
    }
    return { x, z, length, angle, doors }
  })
}

// Landing heights are shared between the 3D steps and the walking camera.
export function landings() {
  const tiles = new Map()
  const key = (x, z) => Math.floor(x / 12) * 1024 + Math.floor(z / 12)
  function add(p, angle, width, depth, top) {
    const step = { x: p.x, z: p.z, c: Math.cos(angle), s: Math.sin(angle), width, depth, top }
    const r = Math.ceil(Math.hypot(width, depth) / 2)
    for (let x = Math.floor((p.x - r) / 12); x <= Math.floor((p.x + r) / 12); x++)
      for (let z = Math.floor((p.z - r) / 12); z <= Math.floor((p.z + r) / 12); z++) {
        const tile = x * 1024 + z
        if (!tiles.has(tile)) tiles.set(tile, [])
        tiles.get(tile).push(step)
      }
  }
  function height(x, z, ground) {
    const near = tiles.get(key(x, z))
    if (!near) return ground
    for (const step of near) {
      const dx = x - step.x,
        dz = z - step.z
      if (
        Math.abs(dx * step.c + dz * step.s) <= step.width / 2 &&
        Math.abs(dz * step.c - dx * step.s) <= step.depth / 2
      )
        ground = Math.max(ground, step.top)
    }
    return ground
  }
  return { add, height }
}

// Each staircase owns a section halfway to its neighbours. This retains the
// rhythm of the different house series even on the shorter end sections.
export function windowBays(side, { school, panel, id }) {
  const { length: L, doors } = side
  if (L < 2.45) return []
  const stairs = doors.filter((d) => d.type === 'staircase')
  const bays = []
  if (school) {
    const count = L > 12 && L < 15 ? 5 : Math.round(L / 2.85)
    for (let i = 0; i < count; i++) bays.push({ u: (L * (i + 0.5)) / count, wide: true })
  } else if (stairs.length) {
    stairs.forEach(({ u }, j) => {
      bays.push({ u, stair: true })
      for (const dir of [-1, 1]) {
        const next = stairs[j + dir]
        const gap = next ? Math.abs(next.u - u) / 2 : dir > 0 ? L - u : u
        const count = Math.max(0, Math.round((gap - 1.28) / 3.18))
        for (let i = 0; i < count; i++) {
          const offset = 1.28 + ((gap - 1.28) * (i + 0.5)) / count
          bays.push({ u: u + offset * dir, balcony: count > 1 && i === count - 1 })
        }
      }
    })
  } else if (L < 14 && L > 10.6) {
    if (panel) {
      if (id !== 175525466 && id !== 69713250) bays.push({ u: 0.57 * L, wide: true })
    } else if (id === 23155801 || id === 23984021 || id === 23984018 || id === 23984017) {
      for (const portion of [0.25, 0.75]) bays.push({ u: portion * L, wide: true, balcony: true, end: true })
    } else {
      for (const portion of [0.26, 0.74]) bays.push({ u: portion * L })
    }
  } else {
    const count = Math.max(1, Math.round(L / (panel ? 3.17 : 3.05)))
    for (let i = 0; i < count; i++) {
      const loggia = panel && L > 15 && i % 5 === 1 && i + 1 < count
      bays.push({
        u: (L * (i + (loggia ? 1 : 0.5))) / count,
        wide: panel,
        balcony: loggia || (!panel && L > 19 && (i % 6 === 1 || i % 6 === 4)),
        loggia,
      })
      if (loggia) i++
    }
  }
  bays.sort((a, b) => a.u - b.u)
  // At No. 7 the grocer's corner has a plain upper wall. The next
  // balcony pair has the pharmacy entrance under its right-hand bay.
  if (id === 23984021 && stairs.length) {
    for (const b of bays) if (b.u > L - 6) b.balcony = false
    const pharmacy = bays.filter(b => b.balcony).at(-1)
    if (pharmacy) pharmacy.pharmacy = true
  }
  // Over the porch of the children's shop at No. 5 the flats have plain windows.
  if (id === 23984018 && stairs.length) bays[0].balcony = false
  for (const [j, bay] of bays.entries()) {
    if (!bay.balcony) continue
    // Allow for projecting slab edges and the coping on both neighbours.
    const spacing = Math.min(
      bay.u - (bays[j - 1]?.u ?? -Infinity),
      (bays[j + 1]?.u ?? Infinity) - bay.u,
    )
    bay.span = bay.loggia ? 5.58 : Math.min(2.96, spacing - .24, 2 * Math.min(bay.u, L - bay.u) - .16)
  }
  return bays
}
