// The old group on the south side of Pionerskaya is visible in the
// August 2013 street views. No. 8 has a recessed entrance court.
export const oldHouses = new Set([183583311, 183583313, 183583307])
export const longHouse = 183583307
// Plaster and slate in the views of August 2019: No. 4 is ochre and peeling, No. 6 pale yellow.
export const oldFinish = new Map([
  [183583311, { tint: 0xe6bd78, roof: 0x77797a, bare: 0xe2c48e, frames: 0x8d6444, pipe: 0xb9552f }],
  [longHouse, { tint: 0xf6edd8, roof: 0x874d43, bare: 0xe0d6c6, frames: 0xeee5d8, pipe: 0x564e3d }],
  [183583313, { tint: 0xf3e4b8, roof: 0x7c7d7c, bare: 0xe6dcc0, frames: 0xc0af99, pipe: 0x8c8268 }],
])
// One plaster wall without the joints of a panel: the texture runs back and forth. Where the
// paint has come off, the paler coat below shows in ragged patches.
export function oldPlaster({ tint, bare }, { L, low, high, local, concrete, solid, tiled, openings }) {
  const n = Math.max(1, Math.round(L / 7.4))
  for (let i = 0; i < n; i++) {
    const a = L * i / n, b = L * (i + 1) / n, [s, t] = i % 2 ? [.93, .07] : [.07, .93]
    // Keep the same paint scale and direction on both sides of each cut.
    const U = x => s + (t - s) * (x - a) / (b - a)
    const V = y => .06 + .86 * (y - low) / (high - low)
    tiled.around(a, b, low, high, openings, (l, r, lo, hi) => {
      concrete.face([local(l, lo, 0), local(r, lo, 0), local(r, hi, 0), local(l, hi, 0)], tint,
        [U(l), V(lo), U(r), V(lo), U(r), V(hi), U(l), V(hi)])
    })
  }
  let seed = Math.round(L * 1000)
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < L * 1.3; i++) {
    const foot = i % 3 > 0, w = .12 + .7 * rand() ** 2.4, h = .1 + .5 * rand() ** 2.4
    const u = w + (L - 2 * w) * rand(), y = foot ? low + h * (.5 + .7 * rand()) : low + .8 + (high - low - 1.6) * rand()
    if (openings.some(o => u + w > o.left && u - w < o.right && y + h > o.sill && y - h < o.head)) continue
    const rim = Array.from({ length: 9 }, (_, k) => {
      const t = k * Math.PI * 2 / 9, r = .62 + .38 * rand()
      return local(u + w * r * Math.cos(t), Math.max(low + .01, y + h * r * Math.sin(t)), .007)
    })
    solid.face(rim, bare, null, [1, 2, 3, 4, 5, 6, 7].flatMap((k) => [0, k, k + 1]))
  }
}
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

// Low timber casements and the little paired upper lights at the ends.
// The landing is between storeys. Its sill must clear the pipe at 3.45 m.
export function historicWall(data) {
  const { id, side, box, local, eaves, rod, shadow, tiled, floor, pitch } = data
  const finish = oldFinish.get(id), L = side.length
  const glaze = tiled.plasterWindows(data), openings = []
  box(L / 2, eaves - .28, .09, L, .145, .19, 0xe0d9c7)
  box(L / 2, eaves - .44, .07, L, .052, .144, 0x8b8474)
  if (L > 10) rod(local(0, 3.45, .106), local(L, 3.45, .106), .022, finish.pipe)

  for (const { u, stair, vent, hood } of historicBays(side, id)) {
    for (let n = stair ? 1 : 0; n < 2; n++) {
      const sill = stair ? 3.64 : floor + n * pitch + (vent ? 1.75 : .84)
      const w = vent ? .48 : stair ? 1.19 : 1.42, h = vent ? .68 : stair ? 1.25 : 1.69
      const left = u - w / 2, right = u + w / 2, head = sill + h
      const opening = { u, n, left, right, sill, head, single: vent, stair }
      openings.push(opening)
      glaze(opening, sill)
      const paint = finish.frames
      const posts = [left + .024, right - .024]
      if (!vent) posts.push(stair ? left + w * .32 : u)
      for (const x of posts) box(x, sill + h / 2, -.084, .061, h, .078, paint)
      for (const y of [sill + .028, head - .028])
        box(u, y, -.078, w, .059, .09, paint)
      box(u, sill - .035, .041, w + (vent ? .08 : .19), .07, .33, 0xc5bfb2)

      if (hood && !n) {
        shadow(u, 3.68, 3.73, 1.16)
        box(u, 3.72, .683, 3.29, .147, 1.42, 0x79524a)
        box(u, 3.59, .67, 3.1, .173, 1.34, 0xb8ae9e)
        for (const sign of [-1, 1])
          rod(local(u + sign * 1.16, 2.82, .075), local(u + sign * 1.16, 3.56, 1.18), .112, 0xb5b0a2)
      }
    }
  }
  oldPlaster(finish, { ...data, L, low: floor + .025, high: eaves, openings })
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

export function schoolGrounds({ lookup, H, plants, frame }) {
  let seed = 8612
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { local } = frame(1047.4, 0, -395.3, angle)
  function at(u, w) {
    const p = local(u, 0, w)
    p.y = H(p.x, p.z)
    return p
  }
  for (const [u, v, h, k] of [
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
  // The street plants its own edges. This fills the lawns in front of the old houses.
  for (let j = 0; j < 5200; j++) {
    const u = random() * 119, v = 13 + random() * 14
    const p = at(u, v)
    if (lookup.blocked(p.x, p.z, null, 0.15)) continue
    plants.meadow.push(p.x, p.y + 0.016, p.z, 0.157 + random() ** 2 * 0.4)
    if (j % 71 === 0) plants.flowers.push(p.x, p.y, p.z, 0.53 + random() * 0.24)
  }
}
