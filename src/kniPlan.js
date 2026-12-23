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
    [-25.3, -229.1],
    [-23, -234.2],
    [-14.8, -240.9],
    [7.7, -213.3],
    [-8.4, -200.2],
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

// Trees around the pine crossroads: x, z, height, trunk radius, form (see oldTrees.js).
// Bearings follow the panorama of January 2017, distances and heights are estimates.
export const highwayTrees = [
  [-187.66, -302.51, 13.2, 0.19, { stems: 2 }],
  [...cornerPoint(4.54, -38.09), 10.9, 0.163],
  [-191.87, -309.32, 14.2, 0.206, { stems: 2 }],
  [-195.26, -314.26, 12.0, 0.178],
  [-197.92, -319.11, 14.9, 0.2, { stems: 2 }],
  [-201.34, -324.64, 12.4, 0.15],
  // The pine at the corner of the fence, and three together across the lane.
  [...cornerPoint(8.25, -7.35), 20.4, 0.3, { kind: 'pine', clear: 0.55, spread: 0.17 }],
  [...cornerPoint(27.2, -7.1), 19.2, 0.2, { kind: 'pine', clear: 0.4, spread: 0.18 }],
  [...cornerPoint(28.8, -8.6), 20.6, 0.21, { kind: 'pine', clear: 0.44, spread: 0.17 }],
  [...cornerPoint(30.3, -7.3), 18.4, 0.18, { kind: 'pine', clear: 0.38, spread: 0.18 }],
  // Cut back to stubs by the bend, with a leaning maple behind it.
  [...cornerPoint(5.4, 5.45), 9.6, 0.27, { kind: 'pruned', lean: [0.25, 0.1], stubs: [[2, 0.15, 0.42], [5, 3.4, 0.5], [6, 0.7, 0.62]] }],
  [-214.83, -346.88, 12.4, 0.17, { lean: [4.4, -0.6], clear: 0.42, spread: 0.6 }],
  [-218.54, -352.47, 14.1, 0.176, { stems: 3 }],
  [-222.38, -358.68, 11.4, 0.164, { stems: 2 }],
  [...cornerPoint(-8.31, -37.81), 14.43, 0.22],
  [...cornerPoint(-9.16, -25.43), 13.6, 0.24, { clear: 0.24, spread: 0.7 }],
  // A crooked young tree beside the concrete ring.
  [...cornerPoint(-9.3, -14.2), 3.3, 0.05, { lime: 0, clear: 0.34, spread: 0.7 }],
  // Four old stems from one root in front of the hedge.
  [...cornerPoint(-9.15, -5.05), 15.4, 0.245, { stems: 4, clear: 0.25, lime: 1.05 }],
  // By No. 11: a stout maple with one limb reaching out over the drive.
  [...cornerPoint(-8.34, 7.34), 13.4, 0.36, { clear: 0.3, spread: 0.72, arm: [0.95, 3.4, 0.62, 7.4] }],
  [...cornerPoint(5.9, -10.7), 13.8, 0.27, { stems: 3, clear: 0.3 }],
  [...cornerPoint(4.52, -15.61), 14.26, 0.17, { stems: 2 }],
  // The lane opens between two low forks and ends in a grove at No. 5.
  [...cornerPoint(-49.4, 2.87), 14.8, 0.23],
  [...cornerPoint(-43.5, 10.2), 9.1, 0.165],
  [...cornerPoint(-49, 9), 9.6, 0.14],
  [...cornerPoint(-54, 14), 11.4, 0.19],
  [...cornerPoint(-60, -6), 9, 0.16],
  [...cornerPoint(-11.6, 9.34), 8.4, 0.09, { lime: 0, clear: 0.2 }],
  [...cornerPoint(-38, 5.2), 6.5, 0.105],
  [...cornerPoint(-48, 4.9), 7.9, 0.13],
  [...cornerPoint(-57, 6.1), 7, 0.095],
  // Along the wall of No. 11 towards the station.
  [...cornerPoint(-7.2, 21.5), 12.6, 0.17, { stems: 2 }],
  [...cornerPoint(-7.6, 30.4), 13.4, 0.18],
  [...cornerPoint(-7.1, 39.2), 12.2, 0.16, { stems: 2 }],
  [...cornerPoint(5.6, 28.4), 12.8, 0.17],
]

// Fruit trees, birches and a few pines behind the board fences, no whitewash.
const yard = { lime: 0, clear: 0.2, spread: 0.75 }, slim = { kind: 'pine', clear: 0.44, spread: 0.13 }
export const yardTrees = [
  [10.6, -13.6, 6.6, 0.075, yard], [13.6, -11.2, 5.2, 0.065, yard], [15.6, -16.4, 7.2, 0.08, yard], [19.2, -12.4, 5.6, 0.065, yard],
  [11.8, -20.2, 7.4, 0.085, yard], [17.2, -21.4, 6.2, 0.07, yard], [23.6, -14.6, 6.8, 0.075, yard], [9.4, -26.6, 8.2, 0.09, yard],
  [13.2, -30.4, 7, 0.08, yard], [21.4, -14.2, 8.6, 0.12, { kind: 'pine', clear: 0.12, spread: 0.23 }],
  [8.4, -30.6, 17.4, 0.2, slim], [9.2, -33.4, 16.6, 0.19, slim], [8.1, -37.2, 18, 0.2, slim],
  [14.8, 11.6, 4.6, 0.06, yard], [19.6, 9.4, 4.2, 0.055, yard],
].map(([u, w, ...tree]) => [...cornerPoint(u, w), ...tree])

// Clipped hedges, in the frame of the crossing. The one by No. 3 turns the corner
// well back from the road, the other runs below the windows of No. 11.
export const hedges = [
  { path: [[-7.6, -11.2], [-9.4, -8.6], [-11.2, -5.4], [-12.6, -3.6], [-15.2, -2.9]], h: 1.5, rows: 3 },
  { path: [[-8.9, -23.4], [-9.1, -19]], h: 0.9, rows: 2 },
  { path: [[-6.9, 12.5], [-7.4, 24], [-7.6, 40]], h: 1.15, rows: 3 },
  { path: [[-15.56, 7.8], [-15.4, 10.5]], h: 0.8, rows: 1 },
  { path: [[-23.6, 8.4], [-23.4, 10.3]], h: 0.85, rows: 1 },
  { path: [[-41, 5], [-41, 14]], h: 1.8, rows: 2 },
  { path: [[-45.3, 8.95], [-45.3, 15]], h: 2.1, rows: 2 },
  { path: [[-48.7, 3.8], [-48.7, 11.8]], h: 1.9, rows: 2 },
]
// A lamp on a leaning wooden pole behind the hedge, and a nesting box on a pole
// inside the garden. Both show in the same panorama.
export const hedgeLamp = [...cornerPoint(-11.4, -10.6), 9.8]
export const nestPole = [...cornerPoint(9.4, -11.6), 10.6]
// Where the ditch in front of No. 3 enters its pipe, and a concrete well ring.
export const wellRing = cornerPoint(-9.9, -12.6)
export const culvert = [...cornerPoint(-4.6, -27.5), 0.53]
export const ditch = [[-4.75, -27], [-5.1, -20], [-5.6, -14], [-6.4, -9.6], [-7.6, -6.4]].map((p) => cornerPoint(...p))

export function kniObstacles(at) {
  for (const [x, z, , r, form] of highwayTrees) {
    const wide = r * (form?.stems > 1 ? 3.6 : 2)
    at([x, z])(0, 0, wide, wide)
  }
  for (const [x, z, , r] of yardTrees) at([x, z])(0, 0, r * 2, r * 2)
  for (const [x, z] of [hedgeLamp, nestPole]) at([x, z])(0, 0, 0.3, 0.3)
  at(wellRing)(0, 0, 1.02, 1.02, 0.46)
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
