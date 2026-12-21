import { cornerPoint } from './crossroads.js'

// Western Priozerskoye. Coordinates in town metres, angles in the x,z plane.
// OSM platform 250158580 and street furniture at the junction opposite Vulkan.
// The platform has a shelter, bench and bin. Dimensions are estimates.
export const kniStop = [-56.7, -118.1, -2.344]
export const shelterPad = { width: 5.32, depth: 2.26, rise: 0.177 }

// The turning bay is split at the stop in the road network. Draw it as
// one continuous strip so both halves share the same tangent at the seam.
export function kniLoop(roads) {
  const joint = ([x, z]) => x === -52.2 && z === -122.4
  const entry = roads.find(([line, w]) => w === 4 && joint(line.at(-1)))?.[0]
  const exit = roads.find(([line, w]) => w === 4 && joint(line[0]))?.[0]
  if (entry && exit) return { entry, exit, line: [...entry, ...exit.slice(1)] }
}
export const notice = [-142.8, -252.2, 0.014]
export const seats = [
  [-147.9, -251.5, -0.12],
  [-137.9, -251.6, 0.12],
  [-81.6, -249.7, 3.32],
]
export const litterBins = [
  [-150.9, -250.7, -0.17],
  [-135.2, -251.3, 0.08],
  [-83.4, -250.2, 3.32],
  [-54.23, -116.21, kniStop[2]],
]

// The camera at No. 14 looks at a light saloon on the lawn. Another
// is backed towards the camera across the gravel in front of No. 18.
// Other cars approximate the parking pattern, not a specific date.
export const kniCars = [
  [-82.33, -190.55, -0.601, 0xd9dad3, 'car'],
  [-119.31, -236.48, -2.43, 0x293549, 'car'],
  [-95.07, -201.16, -0.736, 0x9e9a8b, 'wagon'],
  [-95.05, -206.12, 2.41, 0x484853, 'car'],
  [-161.9, -226.61, 1.978, 0x862e26, 'hatch'],
  [-256.61, -299.96, 1.235, 0x60656b, 'suv'],
  // Opposite sides of the gravel spur at No. 5, looking south.
  [-298.16, -350.47, -0.56, 0x414454, 'suv'],
  [-299.43, -356.21, 2.62, 0xb8babd, 'suv'],
  // Under the lean-to to the left of the stairs at No. 23.
  [-82.65, -153.76, 2.334, 0x313941, 'car'],
]

// Mapped fence lines 1304723644, 1304723645 and 1304723651. Private
// gates are modelled closed. Both the posts and spans follow the grade.
const fences = [
  [
    [-140.3, -186],
    [-124.3, -202.8],
    [-121, -199.6, 1],
    [-116.4, -195.2, 1],
    [-109, -188.2, 1],
    [-103.9, -182.4, 1],
    [-100, -177.9],
    [-96.7, -174.1, 1, 'wall'],
    [-91.9, -168.8, 1, 'wall'],
    [-88.93, -165.48, 1, 'drive'],
    [-86.03, -162.24, 1, 'wall'],
    [-80.8, -156.4, 1, 'wall'],
    [-77.4, -152.5, 1],
    [-75.2, -150],
    [-89.2, -135.3],
  ],
  [
    [-100, -177.9],
    [-114.1, -163.2],
  ],
  [
    [-23.4, -226.2],
    [-19.2, -229.6],
    [-23, -234.2],
    [-14.8, -240.9],
    [7.7, -213.3],
    [-19.7, -191.1],
  ],
]
export function gardenSpans(emit) {
  for (const chain of fences) {
    for (let j = 1; j < chain.length; j++) {
      const [x, z, g, frontage] = chain[j - 1],
        [a, b, h] = chain[j]
      const len = Math.hypot(a - x, b - z)
      const angle = Math.atan2(b - z, a - x)
      const gate = frontage ? frontage === 'drive' : !!(g && h && len < 6)
      const n = frontage === 'drive' ? 2 : Math.max(1, Math.round(len / 2.6))
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n
        emit([x + t * (a - x), z + t * (b - z), angle], len / n, gate, frontage)
      }
    }
  }
}

// Estimated planting line along the fence. Leave a break at the side road.
export const highwayTrees = [
  [-187.66, -302.51, 13.2, 0.215],
  [...cornerPoint(4.54, -38.09), 10.9, 0.163],
  [-191.87, -309.32, 14.2, 0.206],
  [-195.26, -314.26, 12.0, 0.178],
  [-197.92, -319.11, 14.9, 0.222],
  [-201.34, -324.64, 9.66, 0.14],
  [...cornerPoint(5.26, -6.11), 17.8, 0.29, true],
  [...cornerPoint(5.4, 5.45), 12.6, 0.325, false, true],
  [-214.83, -346.88, 11.8, 0.15],
  [-218.54, -352.47, 14.1, 0.176],
  [-222.38, -358.68, 11.4, 0.164],
  [...cornerPoint(-8.31, -37.81), 14.43, 0.22],
  [...cornerPoint(-9.16, -25.43), 13.12, 0.16],
  [...cornerPoint(-7.24, -13.72), 10.81, 0.13],
  [...cornerPoint(-6.24, -4.17), 13.62, 0.14, false, false, 3],
  [...cornerPoint(-8.34, 7.34), 12.06, 0.21, false, false, 2],
  [...cornerPoint(25.28, -5.62), 16.9, 0.29, true],
  [...cornerPoint(5.01, -8.89), 12.1, 0.18],
  [...cornerPoint(4.52, -15.61), 14.26, 0.134],
  // The lane opens between two low forks and ends in a grove at No. 5.
  [...cornerPoint(-49.4, 2.87), 14.8, 0.23],
  [...cornerPoint(-43.5, 10.2), 9.1, 0.165],
  [...cornerPoint(-49, 9), 9.6, 0.14],
  [...cornerPoint(-54, 14), 11.4, 0.19],
  [...cornerPoint(-60, -6), 9, 0.16],
  [...cornerPoint(-11.6, 9.34), 10.24, 0.15],
  [...cornerPoint(-38, 5.2), 6.5, 0.105],
  [...cornerPoint(-48, 4.9), 7.9, 0.13],
  [...cornerPoint(-10, -5.4), 7, 0.11],
  [...cornerPoint(-57, 6.1), 7, 0.095],
  [...cornerPoint(-12.5, -10.2), 9.46, 0.13],
]

export function kniObstacles(at) {
  for (const [x, z, , r] of highwayTrees) at([x, z])(0, 0, r * 2, r * 2)
  for (const [x, z] of [...kniTrees, ...brickLaneTrees, [-94.25, -170.8]]) at([x, z])(0, 0, 0.224, 0.224)
  const stop = at(kniStop)
  stop(0, -0.856, 4.76, 0.112)
  for (const side of [-1, 1]) stop(side * 2.34, -0.092, 0.105, 1.67)
  stop(0, -0.45, 3.8, 0.5)

  at(notice)(0, 0, 2.56, 0.14)
  for (const pos of litterBins) at(pos)(0, 0, 0.47, 0.43, 0.85)
  gardenSpans((pos, len, gate, frontage) => at(pos)(0, 0, len + 0.042, 0.089, frontage ? 1.44 : gate ? 1.38 : 1.32))
}

export function kniClearing(x, z) {
  if (x < -173 || x > -17 || z < -260 || z > -94) return false
  if (Math.abs(x + 55) < 11 && Math.abs(z + 122) < 10) return true
  if (Math.abs(x + 143) < 12 && Math.abs(z + 248) < 7.6) return true
  // Parking by the row of short façades.
  return Math.abs(x - z - 107) < 8.9 && x + z < -273 && x + z > -371
}

export const kniTrees = [
  [-57.82, -113.61, 11.3, 2],
  [-65.9, -129.5, 13, 1],
  [-53.8, -110.6, 9.81, 0],
  [-132.3, -258.4, 13, 1],
  [-146.91, -257.3, 16, 2],
  [-152, -256.6, 13.3, 0],
  [-74.25, -180.61, 13.8, 1],
  [-79.41, -200.48, 12.65, 0],
  [-98.8, -232.21, 15.82, 2],
  [-95.1, -240.38, 11.92, 0],
  [-122.7, -198.7, 11.15, 1],
  [-79.8, -151.33, 13, 3],
  [-99.63, -169.55, 12.15, 1],
  [-213.29, -267.6, 14.1, 3],
  [-220, -279.35, 12, 0],
  [-232.2, -281.24, 14, 1],
  [-198.7, -245.64, 14, 2],
  [-205.3, -245.7, 10, 0],
  [-219.61, -247.98, 12, 2],
  // Birch and alder on the cut bank behind the shelter.
  [-56.72, -113.03, 8.3, 1],
  [-59.75, -115.6, 11.8, 2],
  [-62.05, -117.56, 8.9, 0],
  [-63.46, -121.83, 12.3, 1],
  [-64.13, -113.22, 10.6, 3],
  [-65.42, -119.8, 9.6, 2],
]

export const brickLaneTrees = [
  [-74.4, -204.69, 13, 2],
  [-60, -209.42, 14, 1],
  [-57.2, -180, 13, 0],
  [-95, -236, 14, 2],
  [-90.82, -245.64, 12, 3],
  [-127.3, -245.91, 15, 1],
  [-103.4, -235.15, 8.1, 3],
  [-68, -169, 13, 2],
  [-116.9, -211.8, 11, 3],
  [-103.3, -176.6, 14, 0],
]
