// Gagarina between Yubileynaya and the hospital, from the street views of 29 August 2019.
// Lamps, signs, flower bed, maples and the ends of the centre line are placed from bearings
// in two or three of those views, to about a metre. Tree heights are estimates.
export const gagarina = 'улица Гагарина'
export const lowerWidth = 7
export const half = lowerWidth / 2

const bend = ([, z]) => Math.abs(z + 108.4) < .1
export const forkIndex = (line) => line.findIndex(bend)
export const streetLine = (roads) => roads.find(([line, , , name]) => name === gagarina && line.some(bend))?.[0]

// Points `off` metres to the right of the street at a given z, walking south.
export function streetPoint(line, z, off = 0) {
  let i = 1
  while (i < line.length - 1 && line[i][1] < z) i++
  const [a, b] = [line[i - 1], line[i]], dx = b[0] - a[0], dz = b[1] - a[1]
  const length = Math.hypot(dx, dz), t = (z - a[1]) / dz
  return [a[0] + dx * t - (dz / length) * off, z + (dx / length) * off, Math.atan2(dz, dx)]
}

// Whitewashed maples: beside the hall, along the bank below No. 2, and one by No. 5.
export const maples = [
  [-136.8, -4.6], [-133.9, -4.55], [-126.9, -4.7], [-119.6, -4.6],
  [-29.6, -5.9], [-20.8, -8.4], [-9.7, -8], [2.1, -7.2], [6.8, -7.6], [8.2, -6.9], [18, -8.1],
  [-11.4, 5.4],
]
export const streetTrunks = (line) => maples.map(([z, off]) => streetPoint(line, z, off))

// The lawns on both sides below the fork are mown, so no young pines come up in them.
export const mownLawn = (x, z) => x > 1045 && x < 1101 && z > -176 && z < -96

// One lamp in front of the hall, then two on the side of No. 5. [x, z, across the road]
export const lamps = [[1076.3, -144.9, true], [1050.9, -47.2, false], [1037.4, -5.4, false]]
export const flowerBed = [1083.9, -162.8, 1.65]
export const humpSigns = [[1079.9, -158.3, .37], [1069.8, -161.3, .37 + Math.PI]]
// The braced pole and old foundation on the lawn at the turn, from the spring 2025 view.
export const bracedPole = [[1018.5, 27.1], [1019.9, 28.6]]
export const farPole = [1014.3, 52.2]
export const oldSlab = [1022.8, 24.3]
// The birch and maple behind the pole stand in for the survey's trees among them.
export const turnTrees = [[1010.6, 29.1, 16.6, 0], [1011.9, 32, 17.2, 2]]
export const onTurnLawn = (x, z) => ((x - 1019.5) / 8.5) ** 2 + ((z - 26) / 6) ** 2 < 1
export const childrenSign = [1069, -130.5, .365]
