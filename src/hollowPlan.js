import { outlineDistance } from './outline.js'

// The pine hollow below the church ridge, read from a vertical satellite view at 0.29 m a
// pixel. The quarry road and the foot of the slope in the survey put that view 12 m too far
// west, so everything here is moved back by that much. Widths are good to about half a metre.
// The young pines, stones and plants between these lines are estimates.
export const pineBasin = [
  [1731.4, 247.5], [1750.1, 248.6], [1764.6, 256.1], [1772.6, 269.7], [1781.9, 284.1],
  [1790.5, 289], [1806.4, 307.2], [1820.8, 321.6], [1833.8, 329.4], [1841, 337.5],
  [1844.8, 350.5], [1851.1, 363.5], [1845.3, 373.6], [1836.7, 380.8], [1826.6, 375],
  [1819.4, 383.7], [1813.6, 401], [1810.7, 416.8], [1796.3, 418.3], [1780.4, 411.1],
  [1771.8, 414.8], [1764.6, 406.7], [1753, 395.2], [1738.6, 386.5], [1727.1, 375],
  [1715.5, 360.6], [1704, 349], [1689.6, 337.5], [1679.5, 328.8], [1670.8, 317.3],
  [1669.4, 307.2], [1675.1, 294.2], [1679.5, 282.7], [1692.4, 268.3], [1706.9, 264.8],
  [1717, 271.7], [1719.8, 284.1], [1723.6, 291.3], [1728.5, 279.8], [1727.1, 265.4],
]

// A second, lower opening behind a belt of trees. Its even dull green looks like sedge.
export const sedgeHollow = [
  [1773.2, 421.3], [1786.9, 419], [1809.7, 427.2], [1832.5, 435], [1846.2, 425.9], [1869, 421.7],
  [1888.2, 428.1], [1878.2, 439.5], [1853.1, 442.7], [1834.8, 453.2], [1814.3, 439.5], [1791.4, 433.6],
]

// Bare granite sand where cars turn and park beside the ring.
export const parking = [
  [1782.5, 295.7], [1786.2, 292.2], [1790, 293.4], [1791.4, 298.6], [1796.3, 302.9], [1802.1, 308.6],
  [1809.3, 315.9], [1816.5, 323.1], [1822.3, 329.4], [1829.5, 331.2], [1835.2, 333.2], [1832.4, 336.9],
  [1826.6, 337.5], [1820.8, 334], [1810.7, 331.2], [1802.1, 329.4], [1793.4, 328.3], [1785.3, 327.7],
  [1783.9, 321.6], [1784.5, 311.5],
]

const west = [1753, 294.2], ringTop = [1764.6, 318.7]
export const fork = [1770.9, 328.8]
const south = [1786.2, 350.5], yard = [1784.5, 315.9], exit = [1826.6, 336.9], bend = [1831.5, 343.3]
// Each line starts on one before it. The first joins the old bank trail to the sand.
// A width of 0 marks the way across the sand, which has no edges of its own.
export const hollowTracks = (bankTrail) => [
  [1.2, [bankTrail, bend]],
  [2.4, [bend, exit, [1823, 332.6]]],
  [0, [[1823, 332.6], [1811, 327], [1798, 323.4], yard]],
  [2.4, [bend, [1835.8, 349], [1835.5, 356.3], [1834.4, 363.5], [1833.8, 372.1]]],
  [2.6, [yard, [1783.9, 321.6], [1780.4, 326.5], [1775.5, 328.6], fork]],
  [2.6, [yard, [1783, 310.1], [1779.9, 305.8], [1775.5, 303.7], [1770.9, 304], [1766.9, 306.9], [1764.9, 312.1], ringTop]],
  [3.1, [fork, [1766.9, 323.9], ringTop, [1764, 314.4], [1761.7, 308.6], [1758.2, 302.3], [1754.5, 295.7], west]],
  [3.1, [
    west, [1751.9, 287.9], [1748.7, 279.8], [1744.9, 273.5], [1740, 265.4], [1736.3, 257.3], [1732.8, 249.5],
    [1734.3, 244.2], [1737.2, 235], [1745.8, 226.9], [1755.9, 223.4], [1767.5, 218.2], [1773.8, 209.6],
    [1771.8, 199.5], [1764.6, 188.8],
  ]],
  [3, [fork, [1773.2, 334], [1776.1, 338.9], [1780.4, 345.6], south, [1792, 354.2], [1797.7, 356.5]]],
  [1.9, [south, [1793.4, 363.5], [1791.1, 370.7], [1790.5, 377.9], [1792, 383.7], [1794.3, 388.6], [1798.6, 394.3], [1803.5, 401], [1807.8, 408.2], [1812.2, 416]]],
  [1.7, [
    west, [1746.7, 296], [1740.9, 298.3], [1734.3, 301.1], [1724.8, 308.1], [1718.4, 312.1],
    [1711.2, 316.7], [1704, 321.6], [1697.6, 326], [1693.9, 331.2], [1691, 336.6],
  ]],
  [1.1, [[1748.7, 279.8], [1764.6, 284.1], [1774.7, 292.2], [1783, 299.5], yard]],
  [1.8, [[1774.7, 292.2], [1780.4, 285], [1775.5, 278.4], [1771.8, 274], [1776.1, 268.3], [1781.9, 263.9], [1787.1, 259], [1789.1, 253.3]]],
]

// A belt of birch, aspen and pine divides the west meadow from the main track.
export const belt = [
  [1717.8, 268.3], [1734.3, 267.7], [1738, 284.1], [1742.1, 294.2], [1731.4, 299.4], [1725.9, 305.8],
  [1727.1, 312.1], [1738, 305.8], [1742.6, 317.3], [1750.1, 328.8], [1757.1, 338.9], [1750.1, 344.7],
  [1738.6, 344.7], [1730.5, 338.9], [1725.9, 327.4], [1721.9, 317.3], [1724.2, 305.8], [1720.7, 284.1],
]

// Low birch and willow have closed over the ground between the ring and the south-east track.
export const thicket = [
  [1777.5, 330.3], [1793.4, 330.6], [1810.7, 334], [1825.2, 340.4], [1832.4, 346.2], [1832.4, 357.7],
  [1819.4, 366.4], [1805, 357.7], [1790.5, 350.5], [1780.4, 340.4],
]

// Groups of taller trees that stand in the open: x, z and radius.
export const clumps = [
  [1708.9, 278.4, 4], [1695.9, 289.9, 4.9], [1689, 313.8, 4.6], [1717, 324.5, 6.6],
  [1771.8, 310.1, 3.4], [1777.5, 320.2, 2.6], [1754.5, 338.9, 4], [1816.5, 344.7, 8.1],
]

// Two pale cars stand on the sand in the view from above. Their makes and exact angles are guesses.
export const hollowCars = [
  [1790.6, 311.4, -0.62, 0xcfd0cb, 'wagon'],
  [1794.4, 315.3, -0.74, 0x9ea3a6, 'car'],
]

// Boulders the ice left on the floor, and blocks that rolled to the foot of the scarp. They
// lie deep in the sand. The view from above shows no single stone, so all are estimates.
export function hollowBlocks(clear) {
  let seed = 61927
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const blocks = []
  const add = (x, z, r) => {
    const block = { x, z, r, spin: 6.283 * rand(), flat: 0.45 + 0.35 * rand(), deep: 0.68 + 0.28 * rand(), cut: 0 }
    if (clear(x, z, r)) blocks.push(block)
  }
  const toe = pineBasin.slice(20, 31)
  for (let i = 1; i < toe.length; i++) {
    const [a, b] = toe[i - 1], [c, d] = toe[i], l = Math.hypot(c - a, d - b), n = Math.round(l / 1.9)
    for (let j = 0; j < n; j++) {
      const t = (j + rand()) / n, off = 2.5 - 12 * rand() ** 1.3, r = 0.3 + 1.7 * rand() ** 2.3
      add(a + (c - a) * t + ((d - b) / l) * off, b + (d - b) * t - ((c - a) / l) * off, r)
    }
  }
  for (const [x, z, reach] of clumps)
    for (let i = 0; i < 3; i++) {
      const a = 6.283 * rand(), d = reach * (0.5 + 0.7 * rand())
      add(x + d * Math.cos(a), z + d * Math.sin(a), 0.2 + 0.72 * rand() ** 1.7)
    }
  // A few big erratics, each with smaller stones that split from it or gathered round it.
  for (let i = 0; i < 26; i++) {
    const x = 1669 + 180 * rand(), z = 248 + 170 * rand(), r = 0.75 + 1.25 * rand() ** 1.5
    if (outlineDistance(pineBasin, x, z) < 1) continue
    add(x, z, r)
    for (let j = 0; j < 4; j++) {
      const a = 6.283 * rand(), d = r * (1.1 + 1.6 * rand())
      add(x + d * Math.cos(a), z + d * Math.sin(a), 0.2 + 0.42 * r * rand())
    }
  }
  return blocks
}
