// The old group on the south side of Pionerskaya is visible in the
// August 2013 street views. No. 8 has a recessed entrance court.
export const oldHouses = new Set([183583311, 183583313, 183583307])
export const longHouse = 183583307
// Plaster and slate in the views of August 2019: No. 4 is ochre and peeling, No. 6 pale yellow.
// Fix the existing door colours in entrance order. Changing the number
// of window lights should not change the paint or hinges of the doors.
export const oldFinish = new Map([
  [183583311, { tint: 0xe6bd78, roof: 0x77797a, bare: 0xe2c48e, frames: 0x8d6444, pipe: 0xb9552f, doors: [22] }],
  [longHouse, { tint: 0xf6edd8, roof: 0x874d43, bare: 0xe0d6c6, frames: 0xeee5d8, pipe: 0x564e3d, doors: [23, 22] }],
  [183583313, { tint: 0xf3e4b8, roof: 0x7c7d7c, bare: 0xe6dcc0, frames: 0xc0af99, pipe: 0x8c8268, doors: [23] }],
])
// One plaster wall without the joints of a panel: the texture runs back and forth. Where the
// paint has come off, the paler coat below shows in ragged patches.
export function oldPlaster({ tint, bare }, { L, low, high, local, lime, solid, tiled, openings }) {
  const n = Math.max(1, Math.round(L / 7.4))
  for (let i = 0; i < n; i++) {
    const a = L * i / n, b = L * (i + 1) / n, [s, t] = i % 2 ? [.93, .07] : [.07, .93]
    // Keep the same paint scale and direction on both sides of each cut.
    const U = x => s + (t - s) * (x - a) / (b - a)
    const V = y => .06 + .86 * (y - low) / (high - low)
    tiled.around(a, b, low, high, openings, (l, r, lo, hi) => {
      lime.face([local(l, lo, 0), local(r, lo, 0), local(r, hi, 0), local(l, hi, 0)], tint,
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
