import { roadIndex } from './roads.js'
import { site } from './allotmentPlan.js'

// Both August 2013 viewpoints in metres, with yaw and pitch in degrees.
export const bendView = [1939.420265, 60.551062, 335.97, -9.1]
export const climbView = [1910.50828, 249.38034, 82.67, -21.31]

// Only pin the supplied panorama at the matching junction. Once the
// player walks away, use the normal nearest-view search along the road.
export function pondPanorama(x, z) {
  if (Math.hypot(x - bendView[0], z - bendView[1]) < 5) return 'cT3nk_HOIMyQE9Y5Si5BgA'
  if (Math.hypot(x - climbView[0], z - climbView[1]) < 5) return '4izMMPZT-79nfejghxWK1Q'
}

// Follow OSM 39485016 around the bend and continue the gravel finish
// over the visible stretch of 177875026, which has no surface tag.
// Keep the same road count and leave the southern continuation alone.
export const pondRoad = [
  [1807.5, -18.6], [1889, 13.8], [1903, 19.6], [1913.4, 25.4],
  [1921.4, 32.7], [1927, 41.1], [1929.9, 48.9], [1932.7, 56],
  [1934, 63.1], [1934.5, 73], [1934, 102.4], [1929.4, 164.7],
  [1913.9, 252.9], [1913.2, 257.1], [1908.5, 351.8],
]
export const northTrack = [
  [1934, 63.1], [1945, 66.2], [1955.6, 72.9], [1974.5, 80.6],
  [1993, 89], [2006, 94.7], [2027, 109], [2047.7, 125.2],
  [2061, 145], [2082.5, 181.5], [2121.5, 218.3], [2228.8, 250.5],
]
export const southTrack = [
  [1913.9, 252.9], [1921, 251.8], [1928, 250.2], [1937.1, 250.5],
  [1953.2, 244.2], [1970, 239.7], [1987.1, 234], [2006, 231],
  [2028.1, 229.4], [2051.2, 236.3],
]
export function pastPond(road) {
  const [line] = road
  const [x, z] = line[0]
  if (x === 1807.5 && line[1][0] === 1917.2) return [pondRoad, 6.7, true, ...road.slice(3)]
  if (x === 1929.9 && z === 48.9) return [line.slice(6), ...road.slice(1)]
  if (x === 1913.9 && z === 252.9) return [southTrack, 2.75, true, ...road.slice(3)]
  if (x === 2228.8 && line[1][0] === 2121.5) return [northTrack, 3, true, ...road.slice(3)]
  return road
}

// A walking loop between the two mapped turnoffs, with a short spur to
// the water. Paths, plot boundaries and small roofs beneath trees are
// estimates. Keep these separate from the imported building footprints.
export const pondPaths = [
  [[1993, 89], [1991, 101], [1998, 112], [2005, 123], [2008, 136],
    [2007, 151], [2011, 160], [2023, 165], [2032, 176], [2034, 190],
    [2031, 201], [2024, 212], [2026, 222], [2028.1, 229.4]],
  [[2007, 151], [2001, 157], [1991, 161], [1985, 165], [1984, 170]],
  [[2005, 123], [2019, 134], [2032, 136], [2044, 134], [2047.7, 125.2]],
  [[2051.2, 236.3], [2064, 241], [2078, 238], [2090, 228], [2095, 213],
    [2091, 196], [2082.5, 181.5]],
]
export const pondTrails = roadIndex(pondPaths.map(line => [line, 1.46]))
export const findPond = lakes => lakes.find(([, ring]) => ring.some(([x, z]) => x === 1955.7 && z === 165.2))

// The survey has just 24 corners. Round the bank between them and break
// up long straight stretches at the half-metre terrain resolution. Keep
// the first survey point so the pond remains identifiable after refinement.
export function pondBanks(lakes) {
  const pond = findPond(lakes)
  if (!pond || pond[1].length !== 24) return lakes
  const [level, ring, holes] = pond
  const edge = []
  for (const [i, [x, z]] of ring.entries()) {
    const [a, b] = ring[(i + 1) % ring.length]
    const len = Math.hypot(a - x, b - z)
    const steps = Math.ceil(len / 0.52)
    for (let j = 0; j < steps; j++) {
      const u = x + (a - x) * j / steps, v = z + (b - z) * j / steps
      const ripple = 0.21 * Math.sin(1.92 * u + 1.43 * v) + 0.11 * Math.sin(3.4 * v - 2.78 * u)
      edge.push([u + (b - z) * ripple / len, v - (a - x) * ripple / len])
    }
  }
  const bank = edge.map(([x, z], i) => {
    if (!i) return ring[0]
    const [a, b] = edge.at(i - 1), [c, d] = edge[(i + 1) % edge.length]
    return [(2 * x + a + c) / 4, (2 * z + b + d) / 4]
  })
  return lakes.map(lake => lake === pond ? [level, bank, holes] : lake)
}

export const pondHuts = [
  // North shore, two small plots facing the pond.
  [1982, 121, 4.4, 3.4, -0.83], [1988, 116, 3.7, 3.2, 0.74],
  [1987, 139, 6.6, 5.1, 0.68], [1998, 147, 7.6, 2.61, -0.92, true],
  [1995, 135, 5.2, 2.28, -0.86, true], [1977, 141, 6.7, 2.46, -0.87, true],
  [1995, 152, 2.9, 2.26, 0.64],
  // East bank and the opening between the pines.
  [2030, 159, 5.5, 4.1, -0.82], [2041, 171, 7.5, 2.6, -0.85, true],
  [2047, 183, 6.3, 2.55, -0.95, true], [2056, 192, 5.9, 2.57, -0.92, true],
  [2069, 194, 4.6, 3.6, 0.77], [2057, 211, 5.2, 3.7, 0.52],
  // Lower plots either side of the southern path.
  [2018, 220, 5.5, 2.4, -1.15, true], [2042, 220, 6.5, 2.7, -0.99, true],
  [2051, 222, 5.7, 4.08, 0.64], [2059, 235, 3.3, 2.55, 0.5],
  [2064, 251, 6.4, 4.9, 0.56], [2071, 247, 6.8, 2.75, -0.92, true],
  [2091, 265, 6.3, 2.73, -1.04, true], [2022, 269, 6.68, 2.5, -1, true],
  [2032, 273, 6.7, 2.64, -0.91, true], [2053, 272, 4.8, 3.5, 0.61],
].map(([x, z, w, d, a, tunnel = false], i) => ({ ...site(x, z, w, d, a), tunnel, i: i + 116 }))

const borders = [
  [[1970, 133], [1985, 109], [1996, 114], [2003, 125], [2005, 138], [2004, 145]],
  [[2004, 151], [2000, 154]],
  [[1993, 156], [1980, 151], [1970, 141], [1970, 133]],
  [[2020, 143], [2040, 139], [2054, 155], [2051, 161]],
  [[2020, 143], [2017, 159], [2024, 161]],
  [[2030, 166], [2035, 174], [2038, 187], [2051, 202], [2074, 207]],
  [[2063, 170], [2078, 188], [2082, 203]],
  [[2035, 210], [2031, 220], [2032, 227], [2044, 230]],
  [[2055, 230], [2062, 230], [2071, 218]],
  [[2012, 239], [2025, 235], [2038, 238], [2051, 243]],
  [[2056, 246], [2044, 257], [2062, 269], [2085, 278], [2099, 259]],
  [[2012, 239], [2008, 260], [2013, 268], [2040, 286], [2055, 278]],
]
export const pondFences = borders.flatMap((line, i) =>
  line.slice(1).map(([x, z], j) => {
    const [u, v] = line[j]
    return { ...site((x + u) / 2, (z + v) / 2, Math.hypot(x - u, z - v), 0.1, Math.atan2(z - v, x - u)), i: i + 21 }
  }),
)
export const pondBeds = [
  [1979, 131, -0.86, 5], [1996, 126, -0.94, 5], [1986, 149, 0.64, 3],
  [2029, 149, -0.87, 6], [2043, 155, -0.78, 5], [2052, 174, -0.97, 6],
  [2061, 183, -0.9, 4], [2064, 199, 0.69, 3], [2049, 213, -0.9, 6],
  [2036, 219, -1, 3], [2028, 246, -0.93, 6], [2038, 251, -1.02, 5],
  [2020, 257, -1.08, 5], [2043, 269, -0.94, 7], [2075, 258, -0.89, 7],
]
export const pondPoles = [
  [1846, -9.4], [1888, 7.8], [1918.7, 22.1], [1939.5, 51.7], [1940.7, 85.6],
  [1938.2, 125.1], [1935.1, 164.6], [1928.4, 200.8], [1922.8, 231.3],
  [1918.8, 270.2], [1917, 310], [1914.8, 352],
]
export const pondObstacles = [
  ...pondHuts, ...pondPoles.map(([x, z]) => site(x, z, 0.3, 0.3, 0)),
]
export function pondOpening(x, z) {
  if (x < 1805 || x > 2110 || z < -26 || z > 295) return false
  return pondTrails.blocked(x, z, null, 1) || (x < 1940 && Math.abs(z - (x - 1808) * 0.4 + 14) < 11) ||
    (x > 1902 && x < 1975 && z > 16 && z < 82) ||
    (x > 1966 && x < 2010 && z > 105 && z < 163) ||
    (x > 2011 && x < 2054 && z > 126 && z < 164) ||
    (x > 2026 && x < 2085 && z > 161 && z < 212) ||
    (x > 2006 && x < 2102 && z > 209 && z < 287)
}
