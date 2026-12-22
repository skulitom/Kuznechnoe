import { avenueTree } from './avenue.js'
import { gagarina, lowerWidth, half, forkIndex, streetLine, streetPoint, maples, flowerBed } from './gagarinaPlan.js'

// The road itself. Beside No. 7 a kerb holds back the lawn. Across from it the maples in front
// of the hall stand in bare earth. Above the fork there are no kerbs, only worn dirt shoulders.
// Returns true when it has laid this line.
export function gagarinaRoad(line, name, w, { strip, asphalt, roads }) {
  const fork = forkIndex(line)
  if (name !== gagarina || fork < 1) return false
  const lower = line.slice(0, fork + 1), upper = line.slice(fork)
  const beside = (from, to, off, step = 4) => {
    const points = []
    for (let z = from; z < to; z += step) points.push(streetPoint(line, z, off).slice(0, 2))
    return [...points, streetPoint(line, to, off).slice(0, 2)]
  }
  strip(roads, beside(-147.4, -111.5, -half - .55), 2.6, .052, 0xaea48e)
  strip(asphalt, lower, lowerWidth, .087, 0x808080)
  strip(roads, upper, w + .85, .052, 0xc6bba3)
  // Traffic has widened the climb towards the hospital into the east bank.
  strip(roads, beside(-24, 28.4, -1.05), 9.1, .057, 0xaea48e)
  strip(asphalt, upper, w, .087, 0x808080)
  // The centre line runs unbroken past the hall, then in long dashes to Yubileynaya.
  for (const [from, to] of [[-131, -110.2], [-139.6, -133.2], [-147.9, -141.7], [-156.1, -150.1], [-164.4, -158.5], [-172, -166.7]])
    strip(roads, beside(from, to, .06), .12, .118, 0xbdb9ae)
  return true
}

// Young birches in front of the end wall of the hall's south wing, and an old clump by the lamp.
const birches = [
  [1067.4, -89.7, 14.8], [1069.9, -88.4, 13.4], [1072.4, -87.7, 15.9], [1075.4, -86.4, 14.3], [1078, -85.6, 15.4], [1080.6, -84.3, 13.8], [1083.3, -83.5, 15.1],
  [1048.9, -44.4, 16.2], [1050, -43.3, 15.1], [1048.2, -42.7, 13.7],
]
// Field stones lying in the grass at the foot of the bank: offset, width, height and turn.
const stones = [[-10.4, -5.4, .34, .27, 1.3], [-9.6, -5.9, .22, .2, .2], [-2.4, -5.2, .41, .29, .4], [4.9, -5.4, .3, .26, 2.1], [12.6, -5.3, .46, .33, 2.6], [13.3, -5.8, .2, .19, 1]]

// The kerb turns out of No. 7's drive, follows the street and turns off again at the fork.
export function streetKerb(line) {
  const at = (z) => streetPoint(line, z, half + .1).slice(0, 2)
  const points = [[1058.6, -147.16], [1062.2, -145.86], [1064.5, -144.62], [1065.7, -143.1], at(-141.2)]
  for (let z = -138; z < -112; z += 3) points.push(at(z))
  return [...points, at(-111.4), [1053.12, -108.9], [1052.2, -105.9], [1050.7, -102.6], [1048.2, -98.5]]
}
// The small lawn between Gagarina and the shop in No. 9.
export function lawnKerb(line) {
  const at = (z) => streetPoint(line, z, half + .1).slice(0, 2)
  return [[1068.4, -171.4], [1073.6, -169.5], [1075, -168.4], at(-166.4), at(-162), at(-158), at(-154.4), [1069.6, -153]]
}
// Between the maples and the drive in front of the hall.
export function driveKerb(line) {
  const points = []
  for (let z = -147.6; z < -113; z += 3.4) points.push(streetPoint(line, z, -5.62).slice(0, 2))
  return points
}

export function gagarinaStreet({ lines, H, V, frame, rod, solid, boulder, strip, roads, plants, roadLookup }) {
  const line = streetLine(lines)
  if (!line) return
  let seed = 61712019
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296

  // Metre stones that follow the slope, with a lighter worn top. Some have settled.
  let laid = 0
  for (const kerb of [lawnKerb(line), streetKerb(line), driveKerb(line)]) for (let i = 1; i < kerb.length; i++) {
    const [x, z] = kerb[i - 1], dx = kerb[i][0] - x, dz = kerb[i][1] - z, length = Math.hypot(dx, dz)
    const n = Math.max(1, Math.round(length)), u = -dz / length * .075, v = dx / length * .075
    for (let j = 0; j < n; j++) {
      const top = rand() < .16 ? .2 : .235, ends = [j / n, (j + 1) / n - .012 / length]
      const at = (k, side, h) => {
        const a = x + dx * ends[k], b = z + dz * ends[k]
        return V(a + side * u, H(a, b) + h, b + side * v)
      }
      const side = [0x98948a, 0x8f8b81, 0xa19c91][laid++ % 3]
      solid.face([at(0, 1, top), at(1, 1, top), at(1, -1, top), at(0, -1, top)], 0xb0aca1)
      solid.face([at(0, 1, -.06), at(1, 1, -.06), at(1, 1, top), at(0, 1, top)], side)
      solid.face([at(1, -1, -.06), at(0, -1, -.06), at(0, -1, top), at(1, -1, top)], side)
    }
  }

  for (const [z, off] of maples) {
    const [x, v, angle] = streetPoint(line, z, off)
    avenueTree(frame(x, H(x, v), v, angle).local, rand, rod, plants)
  }
  for (const [i, tree] of birches.entries()) plants.trees.push([...tree, i % 2])
  // The broad dark lime beside the balconies of No. 5.
  plants.trees.push([1037.6, -53.6, 13.4, 3])

  // Lilac and bird cherry: one big clump under the balconies of No. 7, a thicket round the
  // lamp by No. 5 and leafy suckers below the first maple on the bank.
  const clump = (x, z, h, n, spread) => {
    for (let k = 0; k < n; k++) {
      const r = spread * Math.sqrt(rand()), t = 2.4 * k + rand(), a = x + r * Math.cos(t), b = z + r * Math.sin(t)
      const height = h * (1.05 - .45 * (r / spread) + .2 * (rand() - .5))
      if (roadLookup.blocked(a, b, null, .34 + .74 * height)) continue
      plants.shrubs.push(a, H(a, b) - .12, b, height, 5 + (k % 3), .28 + .3 * rand(), .3 + .5 * rand(), rand())
    }
  }
  clump(1050.6, -118.8, 4.2, 9, 2.6)
  clump(1052.3, -123.6, 2.6, 6, 1.9)
  for (const [z, off, h] of [[-4.6, 7.1, 3.9], [.9, 7.3, 3.4], [7.4, 7.6, 2.8], [-36.4, -8.8, 2.7], [-30.8, -8.1, 3.3], [-25.9, -9.1, 2.9], [-12, -12.6, 3.1], [.4, -12.8, 2.8]])
    clump(...streetPoint(line, z, off).slice(0, 2), h, 7, 2.1)

  for (const [z, off, w, h, turn] of stones) boulder(...streetPoint(line, z, off).slice(0, 2), w, h, turn, 0xa59f98)
  // A broken concrete slab has slid down the grass below the first maple.
  {
    const [x, z] = [1055.6, -23.8], c = Math.cos(.62), t = Math.sin(.62)
    const at = (u, v, h) => { const a = x + u * c - v * t, b = z + u * t + v * c; return V(a, H(a, b) + h, b) }
    const rim = [[-.62, -.3], [.5, -.33], [.66, .12], [.3, .34], [-.6, .3]]
    solid.face(rim.map(([u, v]) => at(u, v, .13)), 0xa9a69b, null, [0, 2, 1, 0, 3, 2, 0, 4, 3])
    rim.forEach((p, i) => { const q = rim[(i + 1) % 5]; solid.face([at(...p, -.08), at(...q, -.08), at(...q, .13), at(...p, .13)], 0x87847a) })
  }

  // Field stones round the flower bed on the hall lawn. The square's garden plants it.
  const [bx, bz, r] = flowerBed
  for (let i = 0; i < 14; i++) {
    const a = i * Math.PI / 7 + .16 * rand()
    boulder(bx + r * Math.cos(a), bz + r * Math.sin(a), .29 + .11 * rand(), .3 + .12 * rand(), 3 * rand(), [0xb3ada5, 0x99938c, 0xa89a90][i % 3])
  }

  // The green litter bin at the edge of the drive.
  const [ux, uz, turn] = streetPoint(line, -138.7, -6)
  const bin = frame(ux, H(ux, uz), uz, turn)
  bin.box(0, .47, 0, .52, .82, .4, 0x2f7a55)
  bin.box(0, .91, 0, .57, .07, .45, 0x276648)
  for (const s of [-1, 1]) bin.box(s * .23, .05, 0, .05, .12, .34, 0x3b3f3e)

  // Fine cracks across the climb, filled with tar.
  for (const [z, off, wander] of [[-139.4, -.3, -.4], [-34.6, 0, .5], [-24.4, .3, -.3], [-23.7, -.5, .3], [3.6, 0, -.6]]) {
    const points = []
    for (let k = 0; k <= 26; k++) {
      const s = k / 26 - .5, wave = .06 * Math.sin(1.9 * k + z) + .035 * Math.sin(4.7 * k)
      points.push(streetPoint(line, z + wander * s + wave, off + 4.6 * s).slice(0, 2))
    }
    strip(roads, points, .03, .1125, 0x4c4742)
  }
}
