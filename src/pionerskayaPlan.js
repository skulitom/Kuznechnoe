// Pionerskaya Street from the school to the bend at Sadovaya, from the street views of
// 29 August 2019. Positions are [s, off]: metres along the mapped centre line from the school,
// and metres to its right (south) when walking away from the school. They come from bearings
// in one to three of eight views and are good to about a metre. Tree heights are estimates.
export const pionerskaya = 'Пионерская улица'
export const roadWidth = 6.7
export const half = roadWidth / 2

// The same line as in the map, so that this module needs no map data.
export const route = [
  [1047.4, -395.3], [1054.5, -392.2], [1057.8, -390.7], [1077.9, -383.2], [1105.7, -372.9], [1154.1, -355],
  [1177.1, -346.5], [1196.7, -339.2], [1198.4, -338.6], [1278.7, -308.8], [1302.7, -297],
]
const at = [0]
for (let i = 1; i < route.length; i++)
  at.push(at[i - 1] + Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]))
export const streetLength = at.at(-1)

export function spot(s, off = 0) {
  let i = 1
  while (i < route.length - 1 && at[i] < s) i++
  const [a, b] = [route[i - 1], route[i]], length = at[i] - at[i - 1]
  const dx = (b[0] - a[0]) / length, dz = (b[1] - a[1]) / length, d = s - at[i - 1]
  return [a[0] + dx * d - dz * off, a[1] + dz * d + dx * off, Math.atan2(dz, dx)]
}
// The way back: how far along the street a point is, and how far to its right.
export function along(x, z) {
  let best = [0, Infinity]
  for (let i = 1; i < route.length; i++) {
    const [a, b] = [route[i - 1], route[i]], length = at[i] - at[i - 1]
    const dx = (b[0] - a[0]) / length, dz = (b[1] - a[1]) / length
    const d = (x - a[0]) * dx + (z - a[1]) * dz
    const t = Math.max(i === 1 ? -Infinity : 0, Math.min(i === route.length - 1 ? Infinity : length, d))
    const off = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)
    if (off < Math.abs(best[1])) best = [at[i - 1] + t, (z - a[1]) * dx < (x - a[0]) * dz ? -off : off]
  }
  return best
}
// A run of points at one distance from the centre line.
export function beside(from, to, off, step = 5) {
  const points = [], n = Math.max(1, Math.ceil((to - from) / step))
  for (let i = 0; i <= n; i++) points.push(spot(from + (to - from) * i / n, off).slice(0, 2))
  return points
}
const run = (from, to, off, step = 6) => {
  const points = []
  for (let s = from; s < to - 1; s += step) points.push([s, off])
  return [...points, [to, off]]
}

const edge = half + 0.1
// Each kerb turns into the drive or side street at its ends. East of No. 3 there is none.
export const kerbs = [
  [[37.4, -9.2], [37.9, -6.9], [39.2, -5], [41.2, -3.95], ...run(44, 108, -edge)],
  [[116.6, -4.9], [118.2, -3.8], ...run(120.6, 126, -edge), [128.2, -3.9], [129.6, -5.1], [130.4, -6.9], [130.8, -9.2]],
  [[143.4, -9.8], [145.2, -7.7], [148, -6], [151.6, -4.7], [155, -4.1], [156.6, -4.9], [157.1, -6.6], [157.2, -8.6]],
  [[163, -9], [163.2, -6.5], [164.3, -4.6], [166.4, -3.7], ...run(169, 238, -edge)],
  [[5.4, 6.4], [5.9, 4.6], [7.4, 3.6], ...run(10, 109.6, edge)],
  [[133.4, 6.6], [134.4, 8.2], [134.7, 10.6]],
]

// Ladozhskaya opens between the kerbs on both sides of it: where its asphalt starts and ends
// at one distance from the centre line.
export const mouth = (off) => [
  130.7 - 2.6 * Math.max(0, (6.9 + off) / 3) ** 2,
  143.2 + 11 * Math.max(0, (9.8 + off) / 5.7) ** 2.2,
]
// The bare lot in front of the school, where cars turn below the poplars.
export const lot = { from: -4, to: 13, far: -11.1 }
// Nothing grows on the lot or on the mouth of the side street.
export function trodden(x, z) {
  if (x < 1036 || x > 1200 || z < -412 || z > -340) return false
  const [s, off] = along(x, z)
  if (off > -3.2 || off < -12) return false
  if (s > lot.from && s < lot.to && off > lot.far + .5 * Math.sin(s)) return true
  const [from, to] = mouth(off)
  return off > -10.4 && s > from && s < to
}

// Low galvanised panels between the kerb and the footpath to the school.
export const fence = { from: 8, to: 110, off: 3.86, panel: 2, high: 1.02 }
export const footpath = { from: 5.5, to: 111, off: 5.25, wide: 3.3 }
// From the end of the asphalt it goes on as gravel and runs out into the shoulder.
export const gravelPath = [[110.6, 5.3], [114.6, 5.2], [119, 4.9], [123.6, 4.6], [128, 4.7]]
// Feet have worn another line through the grass on the way to the bend. It passes the lamps
// on the side of the road.
export const wornPath = [[142, 5.2], [152, 4.9], [163, 4.7], [170, 4.1], [177, 4.6], [189, 5.1], [199, 4.7], [205, 4.2], [214, 4.8], [226, 4.5], [236, 4.1]]
// And one that leaves the road past No. 3 for the houses behind it.
export const lawnPath = [[250, -4.4], [245, -6.1], [240, -8.4], [235, -11.6], [232, -14.4]]

export const bump = { s: 64, wide: 5.4, deep: 0.9, high: 0.058 }

// Tarred poles on concrete stubs with a long arm over the road. The third one leans.
export const lamps = [
  [11, 4.35, 0], [62, 4.35, 0.01], [98.4, 4.35, -0.075], [127.4, 5.95, 0.012], [170, 4.9, -0.02], [205, 5, 0.014], [250.6, 4.5, 0],
]
// Another lights the lot in front of the school from its far side, seen in spring 2025 too.
export const lotLamp = [18.6, -11.9]

// The way each sign faces, then its plates with their heights and widths.
export const signs = [
  { s: 13.4, off: -5.9, faces: 'east', top: 2.95, plates: [['cushion', 2.6, 0.72]] },
  { s: 64.6, off: 4.3, faces: 'west', top: 2.95, plates: [['cushion', 2.6, 0.72]] },
  { s: 64.3, off: -5.4, faces: 'east', top: 2.95, plates: [['cushion', 2.6, 0.72]] },
  { s: 104.4, off: 4.5, faces: 'west', top: 3.2, plates: [['priority', 2.86, 0.86]] },
  { s: 106.4, off: -5.7, faces: 'east', top: 3.96, plates: [['children', 3.52, 0.9], ['near200', 2.86, 0.72], ['forty', 2.34, 0.62]] },
  { s: 120.6, off: -6, faces: 'east', top: 3.3, plates: [['advance', 2.98, 0.9], ['near150', 2.36, 0.72]] },
  { s: 150.6, off: -6.3, faces: 'east', top: 3.96, plates: [['priority', 3.62, 0.86], ['children', 2.72, 0.94]] },
  { s: 248.6, off: 4.3, faces: 'west', top: 3.7, plates: [['priority', 3.36, 0.86], ['junction', 2.56, 0.78]] },
]

// Poplars with whitewashed feet behind the footpath, tallest across from the end of No. 1.
export const poplars = [
  [13, 9.6, 14.6], [20.5, 8.9, 16.4], [29.6, 8.3, 13.8], [33.6, 7.9, 16.8], [41, 9.4, 15.2], [48, 9, 16.2], [55.4, 9.8, 14.8],
  [63.6, 9.1, 17.6], [68.4, 9.8, 16.1], [76.9, 9.3, 17.1],
  [97.4, 10.6, 17.7], [100.6, 8.9, 18.9], [103.4, 10.8, 16.6], [107.4, 9.3, 17.8], [110.6, 10.2, 18.3], [115, 10.1, 17], [119, 11.6, 15.7],
  [128.3, 13.2, 15.8], [128.95, 13.5, 16.9], [131, 32, 17.6], [143.4, 34, 17.9],
]
// The rest: [s, off, height, kind, whitewashed]. A dense lime by the drive of No. 1 and a round
// maple below the end of No. 3 stand out in the views.
export const trees = [
  [38.6, -6.4, 13.3, 3, true], [25, -14.4, 14.6, 1], [124, -12, 14.2, 3],
  [165.4, -7.9, 13.2, 3], [167.8, -8.6, 9.4, 3],
  [86, 10.5, 4.4, 2], [90.2, 9.9, 3.9, 2], [93.6, 10.8, 4.8, 2], [81.6, 12, 4.1, 2], [72.6, 11.4, 5.2, 2],
  [236.4, 10.6, 9.4, 2], [243, 11.4, 9.9, 0], [246.6, 13.4, 8.6, 0], [222.6, 8.1, 3.8, 2], [231.8, 9.3, 5.6, 3],
  [262, 9.6, 13.1, 3], [257.6, 12.8, 12.2, 2], [268, 10.4, 11.4, 3],
]
export const maple = [233.8, -8.5]
export const rowans = [[59.4, -6.4, 5.3], [57.1, -8.5, 3.6]]
export const boulders = [
  [81.4, 9.1, 2.15, 1.22, 0.5, 0x9d9a94], [82.9, 9.9, 0.8, 0.5, 1.9, 0x8f8b85], [235.6, -7, 0.72, 0.52, 0.8, 0xb48476],
]
// Old corrugated sheets on a bent frame in front of the school's lot.
export const sheets = { from: 13.4, to: 25.2, off: -6.7, high: 2.05 }
// Concrete waste left at the mouth of the dirt drive, and slabs of old asphalt by the path:
// [s, off, length, depth, thickness, turn, tilt, lift].
export const waste = [
  [109.2, -7.9, 2.4, 0.9, 0.34, 0.3, 0.05, 0.12], [110.4, -7, 1.7, 0.8, 0.3, 1.1, -0.12, 0.1], [109.5, -8.2, 1.9, 1, 0.22, 0.75, 0.1, 0.44],
  [111.1, -8.6, 1.2, 0.6, 0.42, 2.2, 0.06, 0.1], [108, -7.2, 0.9, 0.6, 0.36, 0.2, -0.05, 0.08],
]
export const slabs = [
  [123.4, 7.6, 2.3, 1.1, 0.2, 0.2, 0.17, 0.2], [121.7, 7.9, 1.5, 0.9, 0.18, 0.9, -0.14, 0.16], [124.9, 7.4, 1.1, 0.8, 0.16, 2.4, 0.1, 0.12],
]

// Old willows and alders close the south side between the side road and the bend.
export const thicket = []
{
  let seed = 29082019
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let s = 145; s < 230; s += 3.1 + 1.3 * rand())
    for (const off of [9.4, 13.2]) {
      const t = s + 2.4 * (rand() - 0.5), o = off + 1.8 * rand()
      thicket.push([t, o, (off > 12 ? 8.1 : 6.3) + 2.6 * rand(), rand() < 0.3 ? 2 : 3])
    }
}

export const trunks = [
  ...poplars.map(([s, off, h]) => [s, off, 0.0185 * h]),
  ...[...trees, ...thicket].filter(([, , h]) => h > 5).map(([s, off, h]) => [s, off, Math.max(0.1, 0.017 * h)]),
  [...maple, 0.2], ...rowans.map(([s, off]) => [s, off, 0.12]),
]

// Everything that stands beside the street is placed here, so the surveyed crowns are left out.
export function onStreet(x, z) {
  if (x < 1040 || x > 1312 || z < -416 || z > -276) return false
  const [s, off] = along(x, z)
  return s > 0 && s < streetLength && off > -14.6 && off < (s > 120 ? 16.5 : 15)
}
// The lawns are mown, so no young pines come up in them.
export const streetLawn = (x, z) => {
  if (x < 1040 || x > 1312 || z < -416 || z > -276) return false
  const [s, off] = along(x, z)
  return s > 2 && s < 262 && off > -16 && off < 18
}

const box = (s, off, length, depth, turn = 0) => {
  const [x, z, angle] = spot(s, off), c = Math.cos(angle + turn), t = Math.sin(angle + turn)
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + (u * length * c - v * depth * t) / 2, z + (u * length * t + v * depth * c) / 2])
}
export function streetObstacles() {
  const list = []
  for (const [s, off, r] of trunks) list.push({ ring: box(s, off, 1.7 * r, 1.7 * r) })
  for (const [s, off] of [...lamps, lotLamp]) list.push({ ring: box(s, off, 0.27, 0.27) })
  for (const [s, off, w, h, turn] of boulders) list.push({ ring: box(s, off, w * 0.82, w * 0.6, turn), height: h * 0.8 })
  for (const [s, off, l, d, t, turn, , lift] of [...waste, ...slabs]) list.push({ ring: box(s, off, l, d, turn), height: t + lift })
  const { from, to, off, high } = fence, n = 6
  for (let i = 0; i < n; i++) {
    const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n
    list.push({ ring: [spot(a, off - 0.05), spot(b, off - 0.05), spot(b, off + 0.05), spot(a, off + 0.05)].map((p) => p.slice(0, 2)), height: high })
  }
  list.push({ ring: [[sheets.from, -0.12], [sheets.to, -0.12], [sheets.to, 0.12], [sheets.from, 0.12]]
    .map(([s, d]) => spot(s, sheets.off + d).slice(0, 2)), height: sheets.high })
  return list
}
