import { openBin } from './openBin.js'
import { avenueTree } from './avenue.js'
import { dandelion } from './treePlacement.js'
import { kerbLayer } from './kerbstones.js'
import { blot } from './roadFurniture.js'
import { gagarina, lowerWidth, half, forkIndex, streetLine, streetPoint, maples, flowerBed, bracedPole, farPole, oldSlab, turnTrees } from './gagarinaPlan.js'

const driveEdge = -5.62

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
  // Carry the earth under both the hall kerb and the asphalt. The loose
  // outer few centimetres of this strip are lost to the ragged edge.
  strip(roads, beside(-147.4, -111.5, driveEdge + 1.08), 2.6, .052, 0xaea48e)
  strip(asphalt, lower, lowerWidth, .087, 0x808080)
  strip(roads, upper, w + .85, .052, 0xc6bba3)
  // Traffic has widened the climb towards the hospital into the east bank.
  // Only that shoulder spreads. Let grass come in around the stones
  // and the turnout, keeping the opposite verge at its normal width.
  const bank = [[-24, 4.25], [-19, 5.25], [-15, 5.48], [-10, 5.02], [-7, 5.38],
    [-2.4, 4.9], [1, 5.48], [4.9, 5.05], [8, 5.45], [12.6, 4.99],
    [16, 5.35], [19.5, 5.55], [23, 5.16], [28.4, 4.1]]
  strip(roads, bank.map(([z, reach]) => streetPoint(line, z, 1.3 - reach).slice(0, 2)), 2.6, .057, 0xaea48e)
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
  const points = [[1058.6, -147.16], [1062.2, -145.86], [1063.85, -145.2], [1064.57, -144.83], [1065.15, -144.28], [1065.57, -143.6], at(-141.2)]
  for (let z = -138; z < -112; z += 3) points.push(at(z))
  return [...points, at(-111.4), [1052.8, -109.2], [1051.1, -105.6], [1049.35, -102], [1047.6, -98.35]]
}
// The small lawn between Gagarina and the shop in No. 9.
export function lawnKerb(line) {
  const at = (z) => streetPoint(line, z, half + .1).slice(0, 2)
  return [[1068.4, -171.4], [1073.6, -169.5], [1075, -168.4], at(-166.4), at(-162), at(-158), at(-154.4), [1069.6, -153]]
}
// Between the maples and the drive in front of the hall.
export function driveKerb(line) {
  const points = []
  for (let z = -147.6; z < -113; z += 3.4) points.push(streetPoint(line, z, driveEdge).slice(0, 2))
  return points
}

export function gagarinaStreet({ lines, H, V, frame, rod, cable, solid, apron, boulder, strip, roads, plants, roadLookup }) {
  const line = streetLine(lines)
  if (!line) return
  let seed = 61712019
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296

  // Tops go with the paving, which gathers snow. Its concrete is mapped in metres.
  const cover = (points, colour, indices) => apron.face(points, colour, points.flatMap(({ x, z }) => [x / 4.6, z / 4.6]), indices)

  const lay = kerbLayer({ H, V, solid, cover, rand })
  for (const kerb of [lawnKerb(line), streetKerb(line), driveKerb(line)]) lay(kerb)

  const ground = { spot: (z, off) => streetPoint(line, z, off), H }
  for (const [z, off] of maples) {
    // Dark, undisturbed soil at the trunks on the otherwise trodden strip.
    if (z < -110) blot(roads, [z, off, .81, .59], .063, 0x8e7961, ground)
    const [x, v, angle] = streetPoint(line, z, off)
    avenueTree(frame(x, H(x, v), v, angle).local, rand, rod, plants)
  }
  for (const [i, tree] of birches.entries()) plants.trees.push([...tree, i % 2])
  plants.trees.push(...turnTrees)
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
  // Broken concrete that lies along the ground: its outline, thickness, top and sides.
  const slab = ([x, z], turn, rim, h, top, side) => {
    const c = Math.cos(turn), t = Math.sin(turn)
    const at = ([u, v], y) => { const a = x + u * c - v * t, b = z + u * t + v * c; return V(a, H(a, b) + y, b) }
    cover(rim.map((p) => at(p, h)), top, rim.slice(2).flatMap((_, i) => [0, i + 2, i + 1]))
    rim.forEach((p, i) => { const q = rim[(i + 1) % rim.length]; solid.face([at(p, -.08), at(q, -.08), at(q, h), at(p, h)], side) })
  }
  slab([1055.6, -23.8], .62, [[-.62, -.3], [.5, -.33], [.66, .12], [.3, .34], [-.6, .3]], .13, 0xa9a69b, 0x87847a)
  // At the turn the edges of an old foundation still show around a patch of moss.
  slab(oldSlab, 1.12, [[-2.1, -.66], [-.7, -.95], [1.3, -.86], [2.2, -.5], [2.05, .62], [.4, .92], [-1.5, .84]], .1, 0x9d998e, 0x7c786e)
  slab(oldSlab, 1.12, [[-1.5, -.42], [.2, -.7], [1.62, -.4], [1.5, .4], [.1, .66], [-1.2, .5]], .13, 0x7c7436, 0x6a632f)

  // The leaning brace and the wires of the wooden pole at the turn.
  const wood = 0x8d8672
  const foot = ([x, z], y) => V(x, H(x, z) + y, z)
  const [stem, brace] = bracedPole, apex = foot(stem, 8.3), far = foot(farPole, 8.4)
  rod(foot(stem, -.4), foot(stem, 8.7), .115, wood)
  rod(foot(brace, -.4), foot(stem, 7.8), .108, 0x968f7b)
  rod(foot(farPole, -.4), foot(farPole, 8.8), .11, 0x7b7466)
  for (const [from, to, sag] of [[apex, far, .8], [apex, foot([1016.9, 6.25], 5.7), .5]]) {
    let p = from
    for (let i = 1; i <= 10; i++) {
      const q = from.clone().lerp(to, i / 10)
      q.y -= 4 * sag * (i / 10) * (1 - i / 10)
      cable(p, q, 0x34312e)
      p = q
    }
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
  openBin(bin.box, 0, 0, .54, .42, .06, .94, 0x2f7a55, { rim: 0x276648, edge: .07, deep: .3 })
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

// Long grass and dandelions around the pole and the old foundation at the turn.
export function turnLawn({ plants, petals, H, roadLookup }) {
  let seed = 5191
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 1500; i++) {
    // Thick around the pole, thinning out towards the kerbless edges.
    const a = rand() * Math.PI * 2, r = 1.5 * rand() ** .8, x = 1020.4 + 9.2 * r * Math.cos(a), z = 25.2 + 6.6 * r * Math.sin(a)
    if (roadLookup.blocked(x, z, null, .5) || Math.hypot(x - oldSlab[0], z - oldSlab[1]) < 1.25) continue
    const y = H(x, z), patch = Math.sin(x * 1.1 + z * .7) + Math.cos(z * 1.6 - x * .5)
    plants.meadow.push(x, y, z, .12 + .1 * rand() + .03 * patch)
    if (patch + rand() > .9) dandelion(petals, x, y, z, i, .8 + .4 * rand(), -1.2)
  }
}
