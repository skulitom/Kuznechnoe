// Project roof triangles onto the ground once. Walking, jumping and
// reaching all query the same planes, including both sides of a ridge.
export function roofField(terrain) {
  const grid = new Map()
  const cell = n => Math.floor(n / 8)
  const key = (x, z) => x * 1024 + z
  function triangle([x, y, z], [x1, y1, z1], [x2, y2, z2], solid, lift, enabled) {
    const a = x1 - x, b = z1 - z, c = x2 - x, d = z2 - z
    const det = a * d - b * c
    // The snow material is also on rail caps, signs and picnic tables.
    if (Math.abs(det) < 0.02 || !Number.isFinite(det)) return
    const dy = y1 - y, dv = y2 - y
    if (Math.hypot(dy * d - dv * b, dv * a - dy * c) > Math.abs(det) * 1.15) return
    if (terrain && (y + y1 + y2) / 3 < terrain((x + x1 + x2) / 3, (z + z1 + z2) / 3) + 1.54) return
    const plane = { x, z, y: y + lift, dy, dv, ux: d / det, uz: -c / det, vx: -b / det, vz: a / det, solid, enabled }
    for (let i = cell(Math.min(x, x1, x2)); i <= cell(Math.max(x, x1, x2)); i++) {
      for (let j = cell(Math.min(z, z1, z2)); j <= cell(Math.max(z, z1, z2)); j++) {
        const bin = key(i, j)
        if (!grid.has(bin)) grid.set(bin, [])
        grid.get(bin).push(plane)
      }
    }
  }
  function face(points, indices = [0, 1, 2, 0, 2, 3], solid = true, lift = 0, enabled) {
    for (let k = 0; k < indices.length; k += 3)
      triangle(points[indices[k]], points[indices[k + 1]], points[indices[k + 2]], solid, lift, enabled)
  }
  function sheet(a, b, c) {
    // Stand on the crests of the corrugations, without bobbing on every wave.
    face([a, b, b.clone().add(c).sub(a), c], undefined, true, 0.042)
  }
  function awning(local, u, y, w, width, depth) {
    const p = (i, j) => local(u + width * i / 2, y, w + depth * j / 2)
    face([p(-1,-1), p(1,-1), p(1,1), p(-1,1)], undefined, false)
  }
  // `below` leaves out whatever is higher, such as the roof over a balcony.
  function height(x, z, solidOnly = false, below = Infinity) {
    let top = -Infinity
    const bin = grid.get(key(cell(x), cell(z)))
    if (!bin) return top
    for (const p of bin) {
      if ((solidOnly && !p.solid) || (p.enabled && !p.enabled())) continue
      const dx = x - p.x, dz = z - p.z
      const u = dx * p.ux + dz * p.uz, v = dx * p.vx + dz * p.vz
      if (u >= -1e-7 && v >= -1e-7 && u + v <= 1.0000001) {
        const y = p.y + u * p.dy + v * p.dv
        if (y <= below && y > top) top = y
      }
    }
    return top
  }
  // The lowest floor, eave or canopy that is higher than y.
  function above(x, z, y) {
    let low = Infinity
    const bin = grid.get(key(cell(x), cell(z)))
    if (!bin) return low
    for (const p of bin) {
      if (p.enabled && !p.enabled()) continue
      const dx = x - p.x, dz = z - p.z
      const u = dx * p.ux + dz * p.uz, v = dx * p.vx + dz * p.vz
      if (u >= -1e-7 && v >= -1e-7 && u + v <= 1.0000001) {
        const h = p.y + u * p.dy + v * p.dv
        if (h > y && h < low) low = h
      }
    }
    return low
  }
  return { face, sheet, awning, height, above }
}

export const handReach = 2.16

// Check a handhold at the lip and enough space for both feet beyond it.
// Distance and height are measured from the player's centre and soles.
export function findGrip(roof, x, z, dx, dz, feet, freePeak, clear) {
  const handHeight = feet + handReach
  const at = (d, side = 0) => roof.height(x + dx * d - dz * side, z + dz * d + dx * side, false, handHeight + 0.55)
  const over = (d, y) => roof.above(x + dx * d, z + dz * d, y)
  if (over(0, feet + 0.04) <= handHeight) return // Already underneath an overhang.
  for (let i = 1; i <= 16; i++) {
    const distance = i * 0.05
    const lip = at(distance)
    if (lip <= freePeak + 0.02) continue
    if (lip > handHeight || Math.abs(at(distance - 0.05) - lip) < 0.1) return
    // Prefer a full stride. A shallow canopy or an angled approach can
    // leave less space before a wall, but still enough for both feet.
    for (const steps of [10, 6]) {
      const end = distance + steps * 0.05
      const top = at(end)
      if (Math.abs(top - lip) > 0.55 ||
          Math.abs(at(end, -0.16) - top) > 0.22 || Math.abs(at(end, 0.16) - top) > 0.22) continue
      // Don't climb through intervening walls, over water, or onto a spike.
      const clearance = Math.max(lip, top) + 0.1
      let blocked = false
      for (let j = 1; j <= i + steps; j++) {
        const d = j * 0.05
        if (over(d, clearance) < clearance + 1.2 || !clear(x + dx * d, z + dz * d, clearance)) {
          blocked = true
          break
        }
      }
      if (!blocked) return { x, z, feet, dx: dx * end, dz: dz * end, top, clearance, time: 0,
        duration: 0.36 + 0.16 * (clearance - feet), lip: { far: distance, y: lip } }
    }
  }
}

function ease(t) {
  t = Math.max(0, Math.min(1, t))
  return t * t * (3 - 2 * t)
}

// Lift before crossing the edge, then ease the feet down onto the roof.
export function pullUp(grip, dt) {
  grip.time += dt
  const t = grip.time / grip.duration
  // Over something thin there is nowhere to stand. The legs swing across, and the body hangs from
  // the hands on the far side.
  if (grip.across) {
    const over = ease((t - 0.42) / 0.36)
    return { x: grip.x + grip.dx * over, z: grip.z + grip.dz * over, done: t >= 1,
      y: grip.feet + (grip.clearance - grip.feet) * ease(t / 0.52) + (grip.top - grip.clearance) * ease((t - 0.66) / 0.34) }
  }
  const across = ease((t - 0.61) / 0.39)
  const y = grip.feet + (grip.clearance - grip.feet) * ease(t / 0.61)
    + (grip.top - grip.clearance) * ease((t - 0.88) / 0.12)
  return { x: grip.x + grip.dx * across, z: grip.z + grip.dz * across, y, done: t >= 1 }
}

