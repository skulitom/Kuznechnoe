// The walk used to stay inside one rectangle. Some named streets lie past its edges, where the
// map and the woods go on for some hundred metres. Out there only the ways that lead to
// a street are open, with some room beside them to step in among the trees. East of the big bend
// a whole wood is open, for its rocks.
import { climbWood, inClimbWood } from './climbPlan.js'
import { streetLine } from './streetLine.js'
import { oldWest, trailEnd, westward } from './hikePlan.js'
import { shorePath, streets, woodPath } from './gardenStreetsPlan.js'

export const oldSouth = 1950, oldNorth = -2475, oldEast = 2140
// The terrain ends at 2800 m. Stay a few steps away from it.
export const bounds = { west: trailEnd, east: 2786, north: -2786, south: 2786 }

// [points of the map, half width]. The first point lies inside the old rectangle or on another way.
const southWays = [
  // The highway past the turnings of Shkolnaya and Kooperatsii.
  [[[420.7, 1905], [408.9, 1984.4], [400, 2024.5], [371.9, 2155.2], [349.4, 2253.6], [337.8, 2331], [334.8, 2389.2], [332.1, 2447.8], [330.5, 2465.9], [327.5, 2484.2], [321.9, 2510.5], [318.6, 2521.5], [313, 2538.1], [304.7, 2558.1], [284.4, 2596], [239.5, 2658.5], [210, 2696.2], [194.9, 2712.5], [170.5, 2737.6], [138.7, 2765.8], [93.8, 2796.1]], 30],
  // The sandy track through the pines east of it.
  [[[540.9, 1927.3], [550.9, 1985.2], [548.6, 2003.1], [536.6, 2020.9], [513.6, 2048.8], [472.6, 2111.8], [474.6, 2147.7], [454.6, 2172.7], [447.6, 2226.7], [435.6, 2268.6], [387.6, 2335.6], [368.6, 2353.5], [348.6, 2399.5], [347.5, 2452.2], [334, 2517.2], [320.3, 2562.4], [308.3, 2609.5], [290.9, 2688.2], [278.3, 2724.7], [284.8, 2760.5], [272, 2786]], 14],
  [[[216.9, 2712.3], [235, 2707.5], [295, 2671.6], [333.5, 2664.6], [368.8, 2649.7], [401.3, 2615.1]], 12],
  // Kooperatsii, and the yard of No. 1 on Shkolnaya.
  [[[210, 2696.2], [220.7, 2718.5], [264.6, 2776.2], [282.5, 2800]], 26],
  [[[176, 2720], [150, 2690], [130, 2688]], 34],
  // The side road to the last house of Kooperatsii.
  [[[264.6, 2776.2], [279.9, 2773], [333, 2739.4], [338.5, 2737.4]], 19],
  // The western end of Shkolnaya, and the forest track that leads there from the town.
  [[[-940.5, 2747.1], [-905.5, 2737.9], [-869.1, 2737.9], [-842.9, 2740.7], [-813.9, 2746.4], [-791.3, 2753.4], [-758.7, 2767.6], [-725.8, 2783.6]], 26],
  [[[-811, 2752], [-806, 2786]], 28],
  [[[-813.9, 2746.4], [-803, 2703.1], [-812.2, 2676], [-839, 2649.7], [-894.4, 2614.5], [-977.7, 2579.3], [-1014.9, 2542.1], [-1038.2, 2514.4], [-1054, 2504.9], [-1076.5, 2499.8]], 16],
  [[[-803, 2703.1], [-787, 2650]], 26],
  [[[-1076.5, 2499.8], [-1070.9, 2457], [-1077.3, 2401.5], [-1053.7, 2343.8], [-1046.6, 2299.7], [-1009.8, 2286.6], [-957.1, 2261.3], [-869.2, 2241.6], [-819.1, 2228.1], [-774.5, 2203.2], [-752.3, 2177.1], [-724.1, 2163.4], [-693.2, 2166], [-650.6, 2147.9], [-637.3, 2121.3], [-616.9, 2117.2], [-604.6, 2089.4], [-606.6, 2061.6], [-573.3, 2042.1], [-553, 2011.2], [-538.7, 1995.9], [-540.7, 1963.9], [-537.2, 1931]], 14],
]
// North of the town the road runs on to Almaz, the garden settlement with the four Lines.
const northWays = [
  [[[-738, -2415], [-744.1, -2450], [-753, -2500.4], [-758, -2513], [-765.5, -2528.2], [-782.6, -2553.5], [-795.9, -2572.8], [-800.3, -2579.3], [-813.1, -2601], [-824, -2621.9], [-833.3, -2642.8], [-844.8, -2673.2], [-856.7, -2712], [-857.9, -2727.2], [-858.8, -2744.5], [-857.1, -2776], [-856.7, -2786]], 22],
  // The 1st Line with the yard of No. 161, and the 2nd Line.
  [[[-795.9, -2572.8], [-850.1, -2539.5], [-856, -2512]], 24],
  [[[-833.3, -2642.8], [-911.7, -2594.3]], 25],
  // The wheel track to the blue house and the mown field round it.
  [[[-863.4, -2626.8], [-884.2, -2629.4], [-902.6, -2639.4], [-904, -2668], [-930, -2694]], 22],
  // The 3rd Line, the footpath through the meadow behind it, and the 4th Line.
  [[[-857.9, -2727.2], [-969.6, -2676]], 27],
  [[[-958, -2682], [-976, -2726], [-990, -2768]], 20],
  [[[-944, -2791.2], [-970.5, -2777.6], [-996.9, -2767], [-1011.3, -2761.1]], 24],
  [[[-857.1, -2772], [-944, -2776]], 14],
]
// The garden streets in the south-east. The path along the lake and the one through the wood are estimates.
const { central, beryozovaya, klenovaya, kalinovaya, lesnaya, centralEast, spur } = streets
const eastWays = [
  [shorePath, 9], [[shorePath.at(-1), central[0]], 9], [central, 38], [centralEast, 38], [spur, 16], [beryozovaya, 30], [klenovaya, 34], [kalinovaya, 34], [lesnaya, 30],
  [[[2293, 2712], [2322, 2694], [2350, 2684]], 26], [[[2071, 2716], [2058, 2745], [2048, 2754]], 14], [[[2107, 2762], [2084, 2786]], 12], [woodPath, 9],
]
export const ways = { south: southWays, north: northWays, east: eastWays }
const reach = Object.values(ways).flat().map(([points, half]) => {
  const xs = points.map(p => p[0]), zs = points.map(p => p[1])
  return { ...streetLine(points), half, west: Math.min(...xs) - half, east: Math.max(...xs) + half, north: Math.min(...zs) - half, south: Math.max(...zs) + half }
})
const outward = (x, z) => reach.some(({ along, length, half, west, east, north, south }) => {
  if (x < west || x > east || z < north || z > south) return false
  const [s, off] = along(x, z)
  return Math.abs(off) < half && s > -half && s < length + half
})

// Whether a visitor may stand here, before anything that is built or grows is asked.
export function openGround(x, z) {
  if (x < bounds.west || x > bounds.east || z < bounds.north || z > bounds.south) return false
  if (x < oldWest) return westward(x, z)
  return (x <= oldEast && z >= oldNorth && z <= oldSouth) || inClimbWood(x, z) || outward(x, z)
}

// The outward direction at a contact, including where two ways meet.
export function edgeNormal(x, z) {
  let nx = 0, nz = 0
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16, u = Math.cos(a), v = Math.sin(a)
    if (openGround(x + .2 * u, z + .2 * v)) continue
    nx += u
    nz += v
  }
  const length = Math.hypot(nx, nz)
  if (length > .5) return { nx: nx / length, nz: nz / length }
}

// Outlines of all of it, for the map. They overlap.
export function openOutlines() {
  const lanes = reach.map(({ spot, length, half }) => {
    const steps = Math.ceil(length / 12), left = [], right = []
    for (let i = 0; i <= steps; i++) for (const [side, off] of [[left, -half], [right, half]]) {
      const [x, z] = spot(length * i / steps, off)
      side.push([x, Math.max(bounds.north, Math.min(z, bounds.south))])
    }
    return [...left, ...right.reverse()]
  })
  const { west, north, east, south } = climbWood
  return [[[oldWest, oldNorth], [oldEast, oldNorth], [oldEast, oldSouth], [oldWest, oldSouth]],
    [[west, north], [east, north], [east, south], [west, south]], ...lanes]
}
