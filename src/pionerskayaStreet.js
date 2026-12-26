import { avenueTree } from './avenue.js'
import { addCrown, dandelion } from './treePlacement.js'
import { kerbLayer } from './kerbstones.js'
import { roadFurniture, spread } from './roadFurniture.js'
import { rowan } from './rowan.js'
import {
  pionerskaya, roadWidth, half, streetLength, spot, beside, kerbs, mouthSides, corners, fence, footpath, gravelPath, wornPath, lawnPath, onShortcut,
  bump, lamps, lotLamp, trodden, poplars, trees, thicket, maple, rowans, boulders, sheets, waste, slabs,
} from './pionerskayaPlan.js'

const line = (points) => points.map(([s, off]) => spot(s, off).slice(0, 2))

// The road, its painted line, the dirt beside it and the paths on both sides.
// Returns true when it has laid this line of the map.
export function pionerskayaRoad(points, name, w, { strip, asphalt, roads, footway, H }) {
  // The footpath to the school lies between the fence and the poplars.
  if (w === 1.55 && points[0][0] === 1175.1 && points[0][1] === -341.2) {
    const { from, to, off, wide } = footpath
    strip(roads, beside(from, to + .4, off), wide + .5, .029, 0xaea48e)
    strip(asphalt, beside(from, to, off), wide, .068, 0x8d8a85)
    const gravel = line(gravelPath)
    strip(footway, gravel, 1.9, .058, 0xb9ae9d, 2.6)
    // The mapped path reaches the drive at 138.6 m. The gravel runs out
    // early, with a single tread round the tip of the kerb before the drive.
    const [s, tip] = kerbs[5][0]
    const turn = line([[s - .8, tip - .47], [s + .42, tip - .47]])
    strip(footway, [gravel.at(-1), points[1], ...turn, points[0]], .72, .046, 0xaf9f83, 2.3)
    return true
  }
  if (name !== pionerskaya) return false
  // Bare earth shows only where there is no kerb to hold the lawn back.
  // Narrow footways share a ground layer 32.5 mm up. Leave the earth
  // underneath it where a shortcut crosses a shoulder or runs along it.
  const bare = 0xb3a48a
  strip(roads, beside(0, streetLength, 0), roadWidth + .5, .023, 0xaaa08c)
  // Follow the grass edge past the lamp and tuck it behind the returning
  // kerb. Keep the other edge under the asphalt, even at the widest point.
  const shoulder = (width, edge) => strip(roads, line(edge.map(([s, far]) => [s, far - width / 2])), width, .027, bare)
  shoulder(2.6, [
    [110, 5.6], [114, 5.73], [119, 5.38], [122, 5.52], [125, 5.26], [127.4, 5.57],
    [129.1, 5.39], [130.2, 5.45], [131.7, 5.08], [133, 5.17], [134.6, 4.68], [135.5, 4.35], [137, 4.4],
  ])
  // Across the drive the shortcut leaves the sand, touches it at each
  // light post, then joins it again at the bend. One run avoids the two
  // overlapping seams where the old rectangles changed width.
  shoulder(1.9, [
    [139, 4.85], [142, 4.59], [146, 4.73], [152, 4.54], [157, 4.66], [162, 4.35],
    [166, 4.2], [170, 4.45], [175, 4.18], [181, 4.32], [189, 4.11], [194, 4.31], [199, 4.24],
    [205, 4.55], [209, 4.41], [214, 4.66], [222, 4.36], [229, 4.57], [236, 4.49], [242, 4.7], [250, 4.31],
  ])
  for (const [from, to, off, wide, tone] of [
    [1, 14, -4.9, 4.2, bare], [108.4, 116.4, -3.6, 1.6, bare], [236, 250, -4, 2.4, bare], [248, 262, -3.7, 1.8, 0xada084],
  ]) strip(roads, beside(from, to, off), wide, from >= 236 ? .027 : .054, tone)
  // Cars turn on the bare lot in front of the poplars.
  strip(roads, beside(-4, 13, -7.2), 7.6, .05, 0x9c9182)
  strip(roads, beside(-3, 9.6, -10.4), 2.6, .048, 0xa2977f)
  strip(footway, line(wornPath), .66, .046, 0xaf9f83, 2.3)
  strip(footway, line(lawnPath), .72, .046, 0xaf9f83, 2.3)
  strip(asphalt, beside(0, 258, 0), roadWidth, .087, 0x938e87)
  // It narrows a little where Sadovaya comes in.
  for (const [i, wide] of [6.5, 6.25, 6].entries())
    strip(asphalt, beside(258 + i * 5.2, i === 2 ? streetLength : 263.2 + i * 5.2, 0), wide, .087, 0x938e87)
  // The mouth of Ladozhskaya is paved. The dirt starts behind the kerbs.
  spread(asphalt, mouthSides, .084, 0x938e87, { spot, H })
  for (const sides of corners) spread(asphalt, sides, .06, 0x938e87, { spot, H })
  // Worn paint: unbroken by the school and round the bend, short marks across the drive,
  // then six metres on and two off.
  const paint = (from, to) => strip(roads, beside(from, to, .05), .12, .118, 0xc3bfb4)
  paint(15, 31)
  for (let s = 35; s < 39; s++) paint(s, s + .5)
  for (let s = 43; s < 238; s += 8) if (Math.abs(s + 3 - bump.s) > 3.6) paint(s, s + 6)
  paint(240.5, 270)
  // Cracks sealed with tar.
  for (const [s, off, wander] of [[11.8, 0, .5], [47.6, .2, -.6], [92.3, -.2, .4], [136.2, .1, .8], [171.5, 0, -.5], [203.6, -.1, .7], [229.8, .2, -.4]]) {
    const crack = []
    for (let k = 0; k <= 26; k++) {
      const t = k / 26 - .5
      crack.push(spot(s + wander * t + .06 * Math.sin(1.9 * k + s) + .035 * Math.sin(4.7 * k), off + 5.9 * t).slice(0, 2))
    }
    strip(roads, crack, .03, .1125, 0x4c4742)
  }
  return true
}

export function pionerskayaStreet({ H, V, frame, rod, cable, solid, apron, boulder, plants, petals, berries, roadLookup }) {
  let seed = 183583308
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { ground, railing, speedBump, timberLamps, roundWillow, limeWash } = roadFurniture({ H, V, frame, rod, cable, solid, plants }, spot)
  const cover = (points, colour, indices) => apron.face(points, colour, points.flatMap(({ x, z }) => [x / 4.6, z / 4.6]), indices)

  const lay = kerbLayer({ H, V, solid, cover, rand })
  for (const kerb of kerbs) lay(line(kerb))

  railing(fence)
  speedBump(bump)
  timberLamps(lamps, (s, off) => off > 5 || s === 11 || s === 250.6 ? 0x57504a : 0x8a6d50)
  {
    const { local, lamp } = frame(...ground(...lotLamp))
    rod(local(0, -.3, 0), local(0, 1.2, 0), .15, 0xd9d6cc)
    rod(local(0, 1, 0), local(0, 8.1, 0), .105, 0x5d564f)
    lamp([0, 7.62, .06], [0, 8.1, 2.4], .92)
  }

  const plant = (s, off, h, kind, hue) => { const [x, , z] = ground(s, off); plants.trees.push([x, z, h, kind, 0, undefined, undefined, hue]) }
  const washed = (s, off, h, kind) => {
    const hue = Math.abs(s * 0.37) % 1
    plant(s, off, h, kind, hue)
    limeWash(s, off, h, rand, hue)
  }
  for (const [i, [s, off, h]] of poplars.entries()) washed(s, off, h, i % 4 === 2 ? 2 : 3)
  for (const [s, off, h, kind, white] of trees) {
    if (white) washed(s, off, h, kind)
    else plant(s, off, h, kind)
  }
  for (const [s, off, h, kind] of thicket) plant(s, off, h, kind)
  avenueTree(frame(...ground(...maple)).local, rand, rod, plants)

  // Two rowans in front of No. 1, bent over the bank and heavy with fruit.
  for (const [s, off, h] of rowans) rowan(frame(...ground(s, off)), h, rand, { V, rod, plants, berries })

  for (const [s, off, w, h, turn, tint] of boulders) boulder(...spot(s, off).slice(0, 2), w, h, turn, tint)

  // Broken blocks and slabs: a tilted box each, resting on the ones below.
  const block = ([s, off, l, d, t, turn, tilt, lift], top, side) => {
    const [x, y, z, angle] = ground(s, off), { on } = frame(x, y, z, angle + turn)
    const p = (u, v, w) => on(u * l / 2, lift + (w > 0 ? t : -.12 * t) + tilt * u * l / 2, v * d / 2 * (w > 0 ? .96 : 1))
    cover([p(-1, -1, 1), p(-1, 1, 1), p(1, 1, 1), p(1, -1, 1)], top)
    for (const [[a, b], [c, e]] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]])
      solid.face([p(a, b, -1), p(c, e, -1), p(c, e, 1), p(a, b, 1)], side)
  }
  for (const [i, piece] of waste.entries()) block(piece, 0xb2aea3, [0x8c887d, 0x979287][i % 2])
  for (const piece of slabs) block(piece, 0x8a8781, 0x5d5a55)

  // Corrugated sheets that lean every which way. The last one is a pale flat panel.
  const steel = [0xb3b9b9, 0xa7aeaf, 0xbcc1bf, 0x9ea5a6]
  for (let s = sheets.from, i = 0; s < sheets.to - .2; i++) {
    const w = Math.min(1.16, sheets.to - s), flat = i === 0
    const tilt = .16 * (rand() - .35), slip = .11 * rand(), top = sheets.high - .22 * rand()
    const n = flat ? 1 : 10, at = (k, high) => {
      const [x, y, z, angle] = ground(s + w * k / n + (high ? slip : 0), sheets.off)
      return frame(x, y, z, angle).local(0, high ? top : .04, (flat ? 0 : (k % 2 - .5) * .042) + (high ? tilt : 0))
    }
    for (let k = 0; k < n; k++) solid.face([at(k, 0), at(k + 1, 0), at(k + 1, 1), at(k, 1)], flat ? 0xd6d6cf : steel[(i + k % 2) % 4])
    if (i % 2 === 0) {
      const { local } = frame(...ground(s, sheets.off))
      rod(local(0, -.2, -.09), local(slip, 1.96, -.06 + tilt), .042, 0x6e5d4f)
    }
    s += w * .97
  }
  for (const h of [.5, 1.52]) rod(...[sheets.from, sheets.to].map((s) => frame(...ground(s, sheets.off)).local(0, h, -.07)), .025, 0x73604f)

  // Bushes and long grass. Heights stay below the first-floor windows by the walls.
  const clump = (s, off, h, n, spread, kinds = [5, 6, 7]) => {
    const [x, z] = spot(s, off)
    for (let k = 0; k < n; k++) {
      const r = spread * Math.sqrt(rand()), t = 2.4 * k + rand(), a = x + r * Math.cos(t), b = z + r * Math.sin(t)
      const height = h * (1.05 - .5 * (r / spread) + .34 * (rand() - .5))
      if (roadLookup.blocked(a, b, null, .34 + .5 * height) || onShortcut(a, b, .5 * height)) continue
      plants.shrubs.push(a, H(a, b) - .12, b, height, kinds[k % kinds.length], .1 + .62 * rand(), .3 + .68 * rand(), rand())
    }
  }
  // Lilac, cherry and dog rose along the bank of No. 1.
  for (const [s, off, h, spread] of [
    [21, -8.4, 2.9, 2.2], [27.4, -8.8, 2.5, 1.9], [44, -8.6, 2.9, 1.8], [49, -8.2, 3.4, 2], [53.6, -8.9, 3, 1.7], [64.4, -8.7, 3.1, 2.1],
    [69.4, -7.9, 3.5, 2.1], [75, -8.6, 2.9, 2], [80.4, -8, 2.7, 1.8], [86, -8.5, 3.2, 2.1], [92.4, -8.1, 2.7, 1.9], [98.6, -8.6, 2.5, 1.7],
  ]) clump(s, off - .7, h * .92, 6, spread)
  // Below the walls of No. 3, and at the ends of the block.
  for (const [s, off, h, spread] of [[172.6, -8.9, 2.6, 1.7], [178.6, -9.6, 2.3, 1.7], [184, -9.9, 2, 1.4], [161, 9.2, 2.5, 2], [163.6, -7.3, 2.2, 1.3], [222, -8.4, 1.5, .8], [229, -9.8, 1.4, 1]])
    clump(s, off, h, 8, spread)
  // The undergrowth of the thicket hides its stems from the road.
  for (let s = 145; s < 231; s += 2.6) clump(s, 9 + .9 * Math.sin(s), 3.1 + .9 * Math.sin(1.7 * s), 4, 1.7, [4, 5, 7])
  clump(134.4, 13.6, 1.5, 8, 1.5)
  for (const [s, off, h] of [[238.8, 9.6, 3.4], [241.4, 8.6, 2.7], [246, 10.4, 3.1], [253.4, 9.2, 3.2], [259.6, 9, 2.9], [266, 8.6, 2.8]]) clump(s, off, h, 8, 1.8)
  // The great round willow on the corner is five metres across.
  roundWillow({ s: 255.2, off: -10.2, radius: 2.3, high: 4.5 }, rand)

  // Grass: long on the banks, short and full of clover where people walk.
  for (let i = 0; i < 9200; i++) {
    const s = 1 + rand() * 266, north = i % 5 < 3, off = north ? -3.75 - 9.6 * rand() : 7.1 + 6.4 * rand() ** 1.4
    const [x, z] = spot(s, off)
    if (roadLookup.blocked(x, z, null, .16) || trodden(x, z)) continue
    if (north && s > sheets.from - 1 && s < sheets.to && off > sheets.off - .4) continue
    const patch = Math.sin(s * .71 + off) + Math.cos(s * .23 - 1.3 * off), bank = north && s > 40 && s < 108
    const h = bank ? .19 + .15 * rand() + .05 * patch : .115 + .09 * rand() + .035 * patch, y = H(x, z)
    plants.meadow.push(x, y + .012, z, Math.max(.1, Math.min(.41, h)))
    if (patch > .9 && i % 9 === 0) dandelion(petals, x, y, z, i, .8 + .4 * rand())
    else if (i % 83 === 0) plants.flowers.push(x, y, z, .4 + .2 * rand())
  }
}
