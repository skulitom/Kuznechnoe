// Maloye Volkovskoye. The main pool is the inner ring of the bog.
// The long, narrow band along its north and east edge is separate water.
// Sample the same OSM polygons as the atlas, including the smaller cuts.
export const bogLevel = 24.15
const west = 1320,
  north = -828,
  size = 448
export const bogLake = ([, ring]) =>
  ring.length > 0 && ring.every(([x, z]) => x > 1355 && x < 1655 && z > -785 && z < -477)
const sat = (t) => Math.min(1, Math.max(0, t))
export const nearBog = (x, z) => x > west && x < west + size - 1 && z > north && z < north + size - 1
export const southShelf = [1587, -531],
  westShelf = [1488, -608]

// Individual foreground trees have solid trunks. The taller pines stand
// back from the water, with an open gap between them on the south lip.
export const bogTrunks = [
  [1585.88, -536.8, 13.8, 0.16],
  [1596.8, -537.2, 7.7, 0.083],
  [1576.1, -532.1, 11, 0.148],
  [1599.1, -524, 14.1, 0.193],
  [1588.3, -523.8, 11.5, 0.13],
  [1482.35, -611.8, 14, 0.16],
  [1494.2, -617, 9, 0.132],
  [1496, -603.6, 15, 0.19],
  [1475.2, -601.1, 9, 0.1],
  [1493, -507, 12.8, 0.133],
  [1499.3, -518, 9.3, 0.128],
  [1371.84, -568.1, 16, 0.22],
  [1368.2, -566.4, 10, 0.129, false],
  [1365.3, -563, 17, 0.19],
  [1375.9, -565, 16, 0.182],
  [1373.1, -561, 13, 0.137],
  [1367.3, -558.8, 12, 0.163, false],
  [1376.6, -573.5, 13, 0.207],
  [1364.3, -576, 16.5, 0.22],
  [1367.7, -571.1, 8, 0.082, false],
  [1373.8, -566.7, 7.7, 0.065, false],
  [1371, -563.6, 9.3, 0.09, false],
]

// Rasterize to a metre grid. Signed distance in the first channel keeps
// the narrow arms intact and lets grass density respond to the waterline.
function paint(mask, component, ring) {
  const edges = ring.map(([x, z], i) => {
    const [a, b] = ring[(i + 1) % ring.length]
    return [x - west, z - north, a - west, b - north]
  })
  const min = Math.max(0, Math.ceil(Math.min(...edges.map((e) => e[1]))))
  const max = Math.min(size - 1, Math.floor(Math.max(...edges.map((e) => e[1]))))
  for (let j = min; j <= max; j++) {
    const cuts = []
    for (const [x, z, a, b] of edges) if (j < z !== j < b) cuts.push(x + ((a - x) * (j - z)) / (b - z))
    cuts.sort((a, b) => a - b)
    for (let k = 0; k + 1 < cuts.length; k += 2)
      for (let i = Math.max(0, Math.ceil(cuts[k])); i < Math.min(size, cuts[k + 1]); i++)
        mask[4 * (j * size + i) + component] = 255
  }
}
function distanceTo(mask, wet) {
  const d = new Float32Array(size * size)
  for (let k = 0; k < d.length; k++) d[k] = (mask[k * 4] === 255) === wet ? 0 : 64
  for (const step of [1, -1]) {
    const row = step * size
    for (
      let k = step === 1 ? size + 1 : d.length - 2 - size;
      k > size && k < d.length - 1 - size;
      k += step
    ) {
      if (!d[k]) continue
      d[k] = Math.min(
        d[k],
        d[k - step] + 1,
        d[k - row] + 1,
        d[k - row - step] + 1.4142,
        d[k - row + step] + 1.4142,
      )
    }
  }
  return d
}
export function bogPlan(data) {
  const mask = new Uint8Array(size * size * 4)
  const water = data.lakes.filter(bogLake)
  for (const [, ring] of water) paint(mask, 0, ring)
  for (const [kind, ring] of data.areas) {
    if (![2, 3, 4].includes(kind) || !ring.some((p) => nearBog(...p))) continue
    paint(mask, kind === 3 ? 1 : kind === 4 ? 2 : 3, ring)
  }
  const dry = distanceTo(mask, false),
    wet = distanceTo(mask, true)
  for (let k = 0; k < dry.length; k++) {
    const d = wet[k] - dry[k]
    mask[4 * k] = Math.max(0, Math.min(255, Math.round(128 + (d - Math.sign(d) * 0.5) * 8)))
  }
  const at = (x, z) => 4 * (Math.round(z - north) * size + Math.round(x - west))
  const shore = (x, z) => (mask[at(x, z)] - 128) / 8
  const peat = (x, z) => mask[at(x, z) + 1] > 0
  const rock = (x, z) => mask[at(x, z) + 2] > 0
  const scrub = (x, z) => mask[at(x, z) + 3] > 0
  // Remove the automatic full-height forest from the floating mat.
  // Keep spruce and birch on the slopes beyond the perimeter channel.
  function opening(x, z) {
    return (
      nearBog(x, z) &&
      (Math.hypot(x - 1371, z + 568) < 11 ||
        peat(x, z) ||
        shore(x, z) < 2.7 ||
        rock(x, z) ||
        Math.hypot(x - 1587, z + 531) < 20 ||
        Math.hypot(x - 1488, z + 608) < 18 ||
        (x > 1386 && x < 1516 && z > -686 && z < -454 && scrub(x, z)))
    )
  }
  function fit(raw) {
    const dim = Math.sqrt(raw.length),
      spacing = 5600 / (dim - 1)
    for (let z = -788; z <= -416; z += spacing)
      for (let x = 1356; x <= 1676; x += spacing) {
        const k = ((z + 2800) * dim + x + 2800) / spacing
        const d = shore(x, z)
        let y = raw[k] * 0.01
        // One level for the pool and surrounding backwaters. Keep a low
        // uneven mat of sedge and moss above the surface between them.
        if (d < 0) y = bogLevel - 0.21
        else {
          const rim = bogLevel + 0.047 + Math.min(d, 6) * 0.025 + 0.034 * Math.sin(0.64 * x + 0.4 * z)
          const f = sat((d - 2) / 8)
          y = peat(x, z) ? rim : rim + (y - rim) * f * f * (3 - 2 * f)
        }
        // Thin granite crowns run out over the descending rock. Their
        // extent and weathering are inferred from the ground views.
        for (const [a, b, r, h] of [
          [1587, -531, 10.7, 30.58],
          [1488, -608, 13, 32.74],
        ]) {
          const t = Math.hypot((x - a) * 0.79, z - b) / r
          if (t < 1 && d > 4) y = Math.max(y, h - 0.37 * t * t - 5.34 * t ** 5 + 0.092 * Math.sin(x + z))
        }
        raw[k] = Math.round(y * 100)
      }
  }
  return { mask, size, fit, shore, rock, scrub, peat, opening, water }
}
