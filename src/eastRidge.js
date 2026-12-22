import { meadowDistance, outlineDistance, pathDistance, trailX } from './ridgeClearings.js'
import { byTracks, workshops } from './railPlots.js'
import { pastCrossingYard } from './crossingYard.js'
import { gradeBank } from './gagarinaFork.js'
import { pastStationGardens } from './stationGardens.js'
import { pastPond, pondBanks } from './forestPondPlan.js'
import { pastFountain } from './fountainPlan.js'
import { pastShops } from './shopApproaches.js'
import { pastFireStation } from './fireStationPlan.js'
import { pastYard } from './tsentralnayaPlan.js'
import { churchOpening, churchGrade } from './churchPlan.js'
import { atGardenTurn, centreGrade, centreMeadow } from './centrePlan.js'
export { pineTrail, trailX } from './ridgeClearings.js'

// The dated extract still calls the elongated clearing south of Novostroyek
// water (way 675332246). Retain its footprint for the dry fill.
// Two small neighbouring water polygons are independent of the old basin.
export function eastMap(data) {
  const lake = data.lakes.find(([, p]) =>
    p.some(([x, z]) => Math.abs(x - 1558.3) < 0.3 && Math.abs(z + 10.8) < 0.3),
  )
  const mapped = data.roads.some(([line]) => highTrack(line))
  if (!lake && mapped) return data
  const corrected = { ...data }
  if (lake) {
    corrected.infill = lake[1]
    corrected.lakes = data.lakes.filter((l) => l !== lake)
  }
  corrected.lakes = pondBanks(corrected.lakes)
  if (!mapped) corrected.roads = [...data.roads, [ridgeTrack, 3.38, true, '', false, null]]
  corrected.roads = corrected.roads.map(pastFountain).map(pastPond).map(pastStationGardens).map(pastShops)
    .map(pastFireStation).map(pastYard).map(pastCrossingYard)
  return corrected
}

export const ledge = [1584, 460]
const brow = 37.2
export const glade = [1601, 42]
// Reconstructed connection to the mapped service road. The location of
// the turnoff by the rock is approximate. Keep it separate in the atlas.
export const turnToRock = [1600, 460]
export const ridgeTrack = [
  [1593.5, 656.2],
  [1593.2, 642.8],
  [1595.2, 626.6],
  [1599.1, 613.4],
  [1605.8, 599.6],
  [1610.7, 584],
  [1612.8, 569.2],
  [1611.2, 557.2],
  [1607.1, 543.7],
  [1603.1, 531.2],
  [1601.6, 516],
  [1602.5, 499.8],
  [1602.1, 486.8],
  [1600.9, 473.4],
  turnToRock,
  [1598.5, 443.2],
  [1596.5, 429.7],
  [1592, 417.2],
  [1586.3, 409.1],
  [1574.2, 399.8],
  [1557, 391.7],
]
export const highTrack = (line) => line[0][0] === 1593.5 && line[0][1] === 656.2
export const bendRoad = (p) => atGardenTurn(p[0])
export const gardenRoad = (p) => p[0][0] === 1312.3 && p[0][1] === 427.2
export const woodlandRoad = (p) =>
  highTrack(p) || bendRoad(p) || gardenRoad(p) || (p[0][0] === 1241.3 && p[0][1] === 151)
const smooth = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t))
const mound = (x, z, a, b, rx, rz) => Math.exp(-(((x - a) / rx) ** 2 + ((z - b) / rz) ** 2))
export function basinDistance(p, x, z) {
  if (!p || x < 1536 || x > 1824 || z < -40 || z > 170) return -32
  return outlineDistance(p, x, z)
}

// Waste blocks tipped with the granite sand, in groups along the old banks. Quarry waste
// filled the pond, so a few pieces should show, but their places and sizes are estimates.
export function fillBlocks(data) {
  if (!data.infill) return []
  let seed = 5881
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const blocks = []
  for (const [x, z, count, size] of [
    [1594, 33, 6, 0.5], [1609, 55, 9, 0.74], [1631, 44, 5, 0.42], [1628, 71, 8, 0.86], [1655, 58, 6, 0.55],
    [1662, 84, 9, 0.8], [1690, 78, 6, 0.62], [1702, 104, 7, 0.9], [1580, 26, 6, 0.68], [1735, 96, 5, 0.7],
  ])
    for (let i = 0; i < count; i++) {
      const a = 6.28 * rand(), d = 0.4 + 4.6 * rand() ** 1.5, u = x + Math.cos(a) * d, v = z + Math.sin(a) * d
      const r = size * (i ? 0.22 + 0.6 * rand() : 1.1)
      const block = { x: u, z: v, r, spin: 6.28 * rand(), flat: 0.4 + 0.4 * rand(), deep: 0.6 + 0.35 * rand(), cut: 0.35 }
      if (basinDistance(data.infill, u, v) > 0 && Math.hypot(u - glade[0], v - glade[1]) > 2.6) blocks.push(block)
    }
  return blocks
}

// The line of the woods runs from (1739.5,226.3) to (1866.4,388.7)
// on the NE side. Approximate the other edges at the foot of the slopes.
export const pineBasin = [
  [1664, 285],
  [1681, 263],
  [1719, 255],
  [1734, 269],
  [1768, 281],
  [1792, 300],
  [1808, 319],
  [1823, 334],
  [1837, 352],
  [1849, 377],
  [1860, 395],
  [1851, 424],
  [1820, 438],
  [1786, 431],
  [1772, 414],
  [1740, 381],
  [1733, 363],
  [1702, 343],
  [1682, 338],
  [1669, 319],
]

export function pineDistance(x, z) {
  if (x < 1657 || x > 1892 || z < 237 || z > 470) return -32
  return outlineDistance(pineBasin, x, z)
}

// The height file has a flat underwater bed. Reconnect it to the bordering
// grades. The low bank, granite crowns and exact levels are reconstructed.
export function eastGrade(raw, data) {
  gradeBank(raw)
  churchGrade(raw)
  centreGrade(raw, data.roads)
  trackGrade(raw)
  railwayGrade(raw)
  const n = Math.sqrt(raw.length),
    s = 5600 / (n - 1)
  for (let z = -32; z <= 160; z += s)
    for (let x = 1544; x <= 1816; x += s) {
      const d = basinDistance(data.infill, x, z)
      if (d < -10) continue
      const i = ((z + 2800) * n + x + 2800) / s
      const sand =
        12.14 +
        0.14 * Math.sin(0.169 * x + 0.033 * z) +
        0.081 * Math.sin(0.29 * z - 0.133 * x) +
        1.22 * mound(x, z, 1599, 43, 9, 6) +
        0.55 * mound(x, z, 1617, 31, 13, 5) +
        1.6 * mound(x, z, 1714, 91, 15, 9) +
        0.78 * mound(x, z, 1645, 105, 11, 8) +
        0.82 * mound(x, z, 1583, 57, 8, 16)
      const h = raw[i] * 0.01
      raw[i] = Math.round(100 * (h + (sand - h) * smooth((d + 10) / 14)))
    }
  // Low spoil along the track. Blend into the measured grade on each
  // side so the visible bank and the walking surface stay in sync.
  for (let z = 232; z <= 364; z += s)
    for (let x = 1792; x <= 1848; x += s) {
      const i = ((z + 2800) * n + x + 2800) / s
      const lane = x - 1808 - 0.2 * (z - 255)
      const bank =
        1.64 * mound(lane, z, 5.6, 260, 3.2, 17) +
        1.03 * mound(lane, z, -4.7, 255, 3.7, 8) +
        1.72 * mound(x, z, 1832, 344, 4.3, 5.8) +
        0.82 * mound(x, z, 1831, 338, 5.6, 7)
      raw[i] += Math.round(bank * 100)
    }
  for (let z = 428; z <= 488; z += s)
    for (let x = 1556; x <= 1612; x += s) {
      const i = ((z + 2800) * n + x + 2800) / s
      const ax = x - 1584,
        az = z - 460
      const radius = Math.hypot(ax * 0.8, az)
      // The survey, trees included, reaches 36.5 m here, so the bare crest is only a little higher.
      const crest =
        brow -
        0.023 * ax * ax -
        0.012 * az * az -
        0.048 * Math.max(0, -ax - 4) ** 2 +
        0.28 * Math.sin(0.36 * az + 0.2 * ax) +
        0.5 * mound(x, z, 1592, 448, 8, 5)
      raw[i] = Math.round(Math.max(raw[i], 100 * (crest - 2.4 * smooth((radius - 10) / 8))))
      // Preserve the drop in front and a smoother walk up from the ruts.
      if (ax > 0 && ax < 16) {
        const rise = brow - 1.35 * (0.72 * smooth(ax / 16) + (0.28 * ax) / 16)
        raw[i] = Math.round(raw[i] + smooth(1 - Math.abs(az) / 7) * (rise * 100 - raw[i]))
      }
    }
}

// Keep younger forest on the shoulder of the exposed rock. The upper
// crowns dip below the sightline to the real 3D drum of St George's.
export function ridgeHeight(x, z, h, H) {
  if (x > 1584 && x < 1910 && z > 190 && z < 700) {
    // Low regrowth along the upper lip and on the next rocky rise.
    const shoulder = Math.hypot((x - 1727) / 126, (z - 422) / 67)
    const rise = Math.hypot((x - 1636) / 45, (z - 611) / 59)
    const weight = smooth((1.14 - Math.min(shoulder, rise)) / 0.46)
    const cap = 3.2 + 1.3 * Math.sin(x * 0.41 + z * 0.35)
    return h + (Math.min(h, cap) - h) * weight
  }
  if (x < 1216 || x > 1584 || z < 370 || z > 520) return h
  // Two adjoining shelves overlook the same dome. Retain the tall trees
  // on either side, letting the skyline close back in past the hollow.
  const west = (1565 - x) / 360
  const offset = Math.abs(z - (416 + 10 * west))
  const gap = smooth((28 + 22 * west - offset) / 17) * smooth((x - 1216) / 21)
  if (gap) {
    const top = 33.55 + 6.5 * west + 0.85 * Math.sin(0.31 * x - 0.89 * z)
    h += (Math.min(h, Math.max(1.4, top - H(x, z))) - h) * gap
  }
  const t = (1584 - x) / 379
  const lateral = Math.abs(z - (460 - 34 * t))
  const blend = smooth((32 + 49 * t - lateral) / 23) * smooth((x - 1216) / 21)
  if (!blend) return h
  const cap = 37.5 + 2.65 * t - H(x, z) + 1.12 * Math.sin(0.47 * x + z * 0.93)
  return h + (Math.min(h, Math.max(1.9, cap)) - h) * blend
}

// A break in the taller trees on the sunny side of the two-track.
// Shorter stems still cast broken shadows right across the verge.
export function lowCanopy(x, z) {
  if (x < 1577 || x > 1605 || z < 458 || z > 512) return false
  const along = z + 0.53 * (x - 1601) + 1.3 * Math.sin(x * 0.61)
  return (along > 475 && along < 495) || (x > 1589 && along > 465 && along < 469)
}

export function rimGap(x, z) {
  return z > 422 && z < 471 && Math.abs(x - 1793 + (466 - z) * 0.116) < 4 + (466 - z) * 0.31
}

export function ridgeOpening(data, roads, x, z) {
  if (x > 1520 && x < 1880 && z > 220 && z < 650) {
    if (pineDistance(x, z) > -5 || rimGap(x, z)) return true
    if (meadowDistance(x, z) > -2.5 || pathDistance(x, z) < 3.7) return true
    if (z > 232 && z <= 346 && Math.abs(x - trailX(z)) < 8) return true
    if (Math.hypot((x - 1732) / 92, (z - 429) / 52) < 1) return true
    if (Math.hypot(x - 1564, z - 416) < 16 || Math.hypot(x - 1631, z - 592) < 20) return true
  }
  if (lowCanopy(x, z)) return true
  if (churchOpening(x, z) || centreMeadow(x, z)) return true
  if (
    x > 1540 &&
    x < 1624 &&
    z > 380 &&
    z < 663 &&
    (roads.blocked(x, z, null, 3.35) || (x >= 1583 && x <= 1600 && Math.abs(z - 460) < 2.6))
  )
    return true
  if (x < 1140 || x > 1822 || z < -34 || z > 515) return false
  if (basinDistance(data.infill, x, z) > -1.5 || Math.hypot(x - 1584, (z - 460) * 0.86) < 16) return true
  if (x > 1140 && x < 1390 && z > 158 && z < 495 && roads.blocked(x, z, null, 3.4)) return true
  return false
}

// Solitary trees large enough to block the player on the ledge.
export const eastPines = [
  [1578.4, 463.4, 4.75, 0.073],
  [1578.1, 454.8, 5.5, 0.086],
  [1577.7, 451.6, 6.84, 0.092],
  [1570.6, 463.6, 6.1, 0.109],
  [1579.3, 470.6, 8.7, 0.105],
  [1580, 472.9, 6.7, 0.1],
  [1583.4, 449.7, 6.03, 0.098],
  [1594.3, 446.8, 6.38, 0.112],
  [1590.7, 443.7, 8.57, 0.128],
]

// Four-metre terrain cells smear the railway cutting into the timber
// house and carry the crest behind the workshops across the loading doors.
// Estimate the floor from the lane and the adjoining apron in each case.
// Blend the two workshops as a single yard, leaving the track bed untouched.
function railwayGrade(raw) {
  const n = Math.sqrt(raw.length), step = 5600 / (n - 1)
  function level(plots, elevation, feather) {
    const corners = plots.flatMap(site => site.ring)
    const low = axis => Math.floor((2800 + Math.min(...corners.map(p => p[axis])) - feather - 4) / step)
    const high = axis => Math.ceil((2800 + Math.max(...corners.map(p => p[axis])) + feather + 4) / step)
    const maxI = high(0), maxJ = high(1)
    for (let j = low(1); j <= maxJ; j++) {
      for (let i = low(0); i <= maxI; i++) {
        const x = i * step - 2800, z = j * step - 2800
        let distance = Infinity
        for (const site of plots) {
          const c = Math.cos(site.a), s = Math.sin(site.a)
          const u = Math.abs((x - site.x) * c + (z - site.z) * s) - site.w / 2
          const v = Math.abs((z - site.z) * c - (x - site.x) * s) - site.d / 2
          distance = Math.min(distance, Math.hypot(Math.max(0, u), Math.max(0, v)))
        }
        const blend = smooth(1 - (distance - 2.7) / feather)
        const k = j * n + i
        raw[k] = Math.round(raw[k] + blend * (100 * elevation - raw[k]))
      }
    }
  }
  level([byTracks[0]], 11.08, 7)
  level(workshops, 22.76, 15)
}

// Ease the crossfall where the track climbs the shoulder. Sample centres
// before changing the shared elevation grid to avoid order-dependent heights.
function trackGrade(raw) {
  const n = Math.sqrt(raw.length),
    s = 5600 / (n - 1)
  const index = (x, z) => ((z + 2800) / s) * n + (x + 2800) / s
  const height = (x, z) => {
    const a = Math.floor(x / s) * s,
      b = Math.floor(z / s) * s,
      i = index(a, b)
    const u = (x - a) / s,
      v = (z - b) / s
    return (1 - v) * ((1 - u) * raw[i] + u * raw[i + 1]) + v * ((1 - u) * raw[i + n] + u * raw[i + n + 1])
  }
  const curve = ridgeTrack.map(([x, z]) => height(x, z))
  const profile = curve.map((y, i) =>
    i === 0 || i === curve.length - 1 ? y : 0.58 * y + 0.21 * (curve[i - 1] + curve[i + 1]),
  )
  for (let x = 1544; x <= 1624; x += s)
    for (let z = 380; z <= 656; z += s) {
      let nearest = 9,
        h
      for (let j = 1; j < ridgeTrack.length; j++) {
        const [a, b] = ridgeTrack[j - 1],
          [u, v] = ridgeTrack[j]
        const dx = u - a,
          dz = v - b
        const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
        const d = Math.hypot(x - (a + t * dx), z - (b + t * dz))
        if (d >= nearest) continue
        nearest = d
        h = (1 - t) * profile[j - 1] + t * profile[j]
      }
      if (h === undefined) continue
      const i = index(x, z)
      const blend = smooth((9 - nearest) / 5) * smooth((656 - z) / 12) * smooth((z - 389) / 9)
      raw[i] = Math.round(raw[i] + blend * (h - raw[i]))
    }
}
