// The old group on the south side of Pionerskaya is visible in the
// August 2013 street views. No. 8 has a recessed entrance court.
export const oldHouses = new Set([183583311, 183583313, 183583307])
export const longHouse = 183583307
export const panelHouse = 183583308
const angle = Math.atan2(40.3, 106.7)
const c = Math.cos(angle),
  s = Math.sin(angle)
export function onPionerskaya(x, z) {
  if (x < 1018 || x > 1180 || z < -430 || z > -294) return false
  const u = (x - 1047.4) * c + (z + 395.3) * s
  const v = (z + 395.3) * c - (x - 1047.4) * s
  return u > 2 && u < 117 && v < 52 && v > -33
}
export function historicBays({ length: L, doors }, id) {
  if (L < 3) return []
  if (doors.length) {
    const windows = doors.map(({ u }) => ({ u, stair: true }))
    for (const f of doors.length === 2 ? [0.28, 0.43, 0.57, 0.72] : [0.155, 0.314, 0.686, 0.845])
      windows.push({ u: f * L })
    return windows
  }
  if (L > 12 && L < 15)
    return [{ u: L * 0.36 }, { u: L * 0.469, vent: true }, { u: L * 0.531, vent: true }, { u: L * 0.64 }]
  const fractions =
    L > 32
      ? [0.125, 0.213, 0.305, 0.45, 0.55, 0.695, 0.787, 0.875]
      : L > 17
        ? [0.14, 0.33, 0.67, 0.86]
        : [0.33, 0.67]
  return fractions.map((f) => ({
    u: L * f,
    hood: id === longHouse && L > 32 && (f === 0.213 || f === 0.787),
  }))
}

// Arched concrete spandrels over the paired recessed balconies. Each wing
// facing Pionerskaya has two pairs. The center section has one.
export function archedBays({ L, box, face, solid, image, shadow, pitch, n, floor }) {
  const light = 0xd0d0cc,
    grey = 0x82848b
  const count = L > 20 ? 2 : 1,
    width = L / count
  for (let j = 0; j < n; j++) {
    const level = floor + j * pitch
    box(L / 2, level + 0.16, 0.054, L, 0.19, 0.101, grey)
    for (let k = 0; k < count; k++) {
      const mid = width * (k + 0.5)
      for (const dir of [-1, 1]) {
        const center = mid + dir * 1.59
        const sill = level + 0.86
        const open = (j * 3 + k * 2 + dir + Math.floor(j / 3) + count) % 5 === 0
        image(9 + ((j + k) % 6), mid + dir * 4.82, sill, 2.18, 1.56, 0.069)
        shadow(mid + dir * 4.82, sill, 2.25, 0.32)
        box(mid + dir * 4.82, sill - 0.055, 0.081, 2.29, 0.082, 0.19, 0xd8d3c6)
        box(mid + dir * 3.39, level + pitch * 0.5, 0.129, 0.51, pitch, 0.36, grey)
        box(center, level + 1.34, 0.074, 3.09, 2.63, 0.19, 0x464947)
        box(center, level - 0.02, 0.59, 3.22, 0.13, 1.25, 0x938e87)
        const tint = [0xffffff, 0xe7e6e3, 0xc1c0bb, 0xdac9aa, 0xbbc9cb][(j * 2 + k + dir + 1) % 5]
        image(16 + ((j + k) % 4), center, level + 0.79, 3, 1.98, open ? 0.19 : 1.084, tint)
        if (open) {
          box(center, level + 0.94, 1.12, 3.01, 0.195, 0.28, 0x605147)
          for (let m = -3; m <= 3; m++)
            box(center + m * 0.34, level + 1.12, 1.145, 0.29, 0.24, 0.27, m % 2 ? 0x4c5a24 : 0x616727)
        }
        for (let m = 0; m < 12; m++) {
          const curve = (t) => 0.61 * (1 - (t / 6 - 1) ** 2)
          const left = center - 1.59 + m * 0.265,
            right = left + 0.265
          const bottom = level - 0.72
          const arc = face(left, right, bottom, level + 0.85, 1.21)
          arc[0].y += curve(m)
          arc[1].y += curve(m + 1)
          solid.face(arc, light)
          const inner = face(left, right, bottom, level + 0.85, 1.04)
          inner[0].y += curve(m)
          inner[1].y += curve(m + 1)
          solid.face([arc[0], arc[1], inner[1], inner[0]], 0x777879)
        }
        box(center, level + 0.86, 1.19, 3.18, 0.064, 0.18, 0x64615e)
        if (j === n - 1) box(center, level + 2.79, 0.598, 3.19, 0.179, 1.31, light)
      }
      for (const i of [-1, 0, 1]) box(mid + i * 3.138, level + 1.08, 0.598, 0.118, pitch, 1.25, 0xb4b4ac)
    }
  }
}

export function schoolGrounds({ roads, lookup, H, plants, rod, frame, solid, avenueTree }) {
  let seed = 8612
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { local } = frame(1047.4, 0, -395.3, angle)
  function at(u, w) {
    const p = local(u, 0, w)
    p.y = H(p.x, p.z)
    return p
  }
  // The trunks stand downhill from the footpath. Keep the break
  // between the two houses and the drive opposite it open.
  for (const t of [5, 12, 18, 24, 29, 40, 47, 56, 63, 69, 77, 82, 91, 99, 109, 116]) {
    const p = at(t, 8.4 + random() * 1.9)
    if (lookup.blocked(p.x, p.z, null, 0.27)) continue
    avenueTree(frame(...p, angle).local, random, rod, plants)
  }
  for (const [u, v, h, k] of [
    [13, -6, 10, 3],
    [22, -5, 10, 2],
    [37, -7, 11, 3],
    [42, -7, 9, 2],
    [54, -5, 5.6, 3],
    [61, -7, 4.3, 0],
    [105, -6, 9, 1],
    [74, 18, 14, 2],
    [52, 21, 10, 2],
    [114, 18, 11, 0],
    [31, 43, 9, 2],
    [69, 42, 12, 3],
    [55, -35, 12, 0],
    [83, -36, 12, 2],
  ]) {
    const p = at(u, v)
    if (!lookup.blocked(p.x, p.z, null, 0.41)) plants.trees.push([p.x, p.z, h, k])
  }
  for (let i = 0; i < 255; i++) {
    const u = 3 + random() * 114
    if (Math.abs(u - 34) < 3 || Math.abs(u - 67) < 3 || Math.sin(u * 0.36) < -0.67) continue
    const p = at(u, 10.7 + random() * 3.2)
    plants.shrubs.push(
      p.x,
      p.y - 0.19,
      p.z,
      1.04 + random() * 0.71,
      5 + (i % 3),
      0.25 + random() * 0.43,
      random(),
      random(),
    )
  }
  for (let j = 0; j < 9400; j++) {
    const u = random() * 119
    const v = j % 3 === 1 ? -3.2 - random() * 6.4 : 6.1 + random() * 21
    const p = at(u, v)
    if (lookup.blocked(p.x, p.z, null, 0.15)) continue
    plants.meadow.push(p.x, p.y + 0.016, p.z, 0.157 + random() ** 2 * (v < 0 ? 0.39 : 0.55))
    if (j % 71 === 0) plants.flowers.push(p.x, p.y, p.z, 0.53 + random() * 0.24)
  }
  const [line, width] = roads.find(
    ([p, , , n]) => n === 'Пионерская улица' && p.some(([x, z]) => x === 1077.9 && z === -383.2),
  )
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1],
      [x2, z2] = line[i]
    const length = Math.hypot(x2 - x, z2 - z),
      yaw = Math.atan2(z2 - z, x2 - x)
    const street = frame(x, 0, z, yaw)
    for (let k = 0; k < length; k += 1.15) {
      const len = Math.min(length - k, 1.15)
      const p = street.local(k + len / 2, 0, -Math.sign(x2 - x) * (width / 2 + 0.115))
      if (p.x < 1052 || p.x > 1151 || lookup.blocked(p.x, p.z, line, 0.48)) continue
      // Both ends sit on the bank, even where the grade changes at a grid line.
      const edge = (u, d, h) => {
        const q = street.local(k + u * len, 0, -Math.sign(x2 - x) * (width / 2 + 0.012 + d * 0.216))
        q.y = H(q.x, q.z) + h
        return q
      }
      const top = (u, d) => edge(u, d, 0.182),
        bottom = (u, d) => edge(u, d, -0.053)
      solid.face([top(0, 0), top(1, 0), top(1, 1), top(0, 1)], k % 3 < 1.6 ? 0x998f82 : 0xa09990)
      for (const d of [0, 1]) {
        solid.face([top(0, d), bottom(0, d), bottom(1, d), top(1, d)], 0x847c72)
        solid.face([top(d, 0), top(d, 1), bottom(d, 1), bottom(d, 0)], 0x655e54)
      }
    }
  }
}
