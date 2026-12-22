// Young grass snakes (уж), about 30 cm long and quite harmless. They keep near
// water: rocky lake shores, streams, ponds and the trails beside them.
import { raining } from './conditions.js'

export const snakeLength = .3

// Open ground a step or two from a trail or a shore, away from houses, main
// roads and the railway. They like to lie in the light, so none is in deep shade
// or behind a trunk or a fern.
export const haunts = [
  [-1862.1, -699.1], [-1838.1, -2395.7], [-1810.1, -1803.6], [-1757.9, -2212.1], [-1744.9, -1509.6],
  [-1639.7, -1761.5], [-1613, -965], [-1609.2, -2118.8], [-1412.7, -2419.8], [-1408.3, -1986.9], [-1228.2, -1905.1],
  [-1106.5, -1497.3], [-1058, -775.5], [-902.4, -1290.3], [-848.1, -1524.5], [-658.2, 731], [-520.6, 382.2],
  [-361.2, -1317.8], [-192, -1230.3], [-31.7, -1288.5], [52.8, -798.4], [67.6, 490],
  [201.7, -172.1], [201.9, 691.2], [324.7, 543], [335, 19.1], [443, -172.4], [502.5, -2289.7], [583.1, -268.7],
  [951.8, -1293.9], [973.7, 470.4], [984.2, 1456.1], [1131, 1594.6], [1228, 553.3], [1257.8, 1732.7], [1300.4, 716.7],
  [1309.6, 1906.7], [1333.1, -2167.8], [1413.1, -1932.3], [1438.7, 821.1], [1513.9, -754.1], [1630.7, -621.7],
  [1786.4, 1909.3], [1857.3, 1061.5], [2025.1, 232.5], [2028.9, 971.4],
]

// Most of them stay hidden. Only this many are out on any one day.
export const perDay = 5
export const dayOf = now => Math.floor(now / 864e5)

// The same small generator everywhere, so friends on one walk meet the same
// snakes in the same places.
export function dice(seed) {
  let a = seed >>> 0
  return () => {
    a = a + 0x6d2b79f5 >>> 0
    let t = Math.imul(a ^ a >>> 15, 1 | a)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}

export function outOn(day) {
  const roll = dice(day * 7919 + 11), ids = haunts.map((_, i) => i)
  for (let i = 0; i < perDay; i++) {
    const j = i + Math.floor(roll() * (ids.length - i))
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }
  return ids.slice(0, perDay).sort((a, b) => a - b)
}

// They sleep through the winter, and at night, and stay under cover in the wet.
export const snakesOut = s => s.season < 3 && s.timeOfDay !== 'night' && s.weather !== 'snow' && !raining(s.weather)
