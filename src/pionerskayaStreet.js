import { avenueTree } from './avenue.js'
import { addCrown, dandelion } from './treePlacement.js'
import { kerbLayer } from './kerbstones.js'
import {
  pionerskaya, roadWidth, half, streetLength, spot, beside, kerbs, fence, footpath, gravelPath, wornPath, lawnPath,
  bump, lamps, lotLamp, trodden, poplars, trees, thicket, maple, rowans, boulders, sheets, waste, slabs,
} from './pionerskayaPlan.js'

const line = (points) => points.map(([s, off]) => spot(s, off).slice(0, 2))

// The road, its painted line, the dirt beside it and the paths on both sides.
// Returns true when it has laid this line of the map.
export function pionerskayaRoad(points, name, w, { strip, asphalt, roads, footway }) {
  // The footpath to the school lies between the fence and the poplars.
  if (w === 1.55 && points[0][0] === 1175.1 && points[0][1] === -341.2) {
    const { from, to, off, wide } = footpath
    strip(roads, beside(from, to + .4, off), wide + .5, .046, 0xaea48e)
    strip(asphalt, beside(from, to, off), wide, .068, 0x8d8a85)
    strip(footway, line(gravelPath), 1.9, .058, 0xb9ae9d, 2.6)
    return true
  }
  if (name !== pionerskaya) return false
  // Bare earth shows only where there is no kerb to hold the lawn back.
  const bare = 0xb3a48a
  strip(roads, beside(0, streetLength, 0), roadWidth + .5, .05, 0xaaa08c)
  for (const [from, to, off, wide, tone] of [
    [110, 137, 4.1, 2.6, bare], [139, 162, 3.7, 1.9, bare], [160, 206, 3.5, 1.4, 0xada084], [204, 250, 3.7, 1.9, bare],
    [1, 14, -4.9, 4.2, bare], [108.4, 116.4, -3.6, 1.6, bare], [236, 250, -4, 2.4, bare], [248, 262, -3.7, 1.8, 0xada084],
  ]) strip(roads, beside(from, to, off), wide, .054, tone)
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
  strip(asphalt, line([[138.4, -2.6], [138.3, -7], [138, -13.6]]), 6.6, .092, 0x8e8981)
  strip(asphalt, line([[137, -3], [137, -6.4], [137, -9.8]]), 12.7, .086, 0x8e8981)
  strip(asphalt, line([[143, -8.6], [144.2, -6.8], [146.6, -5.1], [150, -4], [154.2, -3.5]]), 2.4, .084, 0x8e8981)
  strip(asphalt, line([[142.6, -5], [146.4, -4.1], [150, -3.7]]), 2.6, .082, 0x8e8981)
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
  const ground = (s, off) => {
    const [x, z, angle] = spot(s, off)
    return [x, H(x, z), z, angle]
  }
  const cover = (points, colour, indices) => apron.face(points, colour, points.flatMap(({ x, z }) => [x / 4.6, z / 4.6]), indices)

  const lay = kerbLayer({ H, V, solid, cover, rand })
  for (const kerb of kerbs) lay(line(kerb))

  // Galvanised panels: a square capped post, two rails, a thin middle bar and a cross with
  // a round boss on either side of it.
  const zinc = 0xa7adac, shade = 0x8e9594
  const count = Math.round((fence.to - fence.from) / fence.panel)
  const stand = (s, h) => { const [x, y, z] = ground(s, fence.off); return V(x, y + h, z) }
  for (let i = 0; i <= count; i++) {
    const s = fence.from + i * fence.panel, post = frame(...ground(s, fence.off))
    post.box(0, .48, 0, .062, 1.08, .062, zinc)
    post.box(0, 1.035, 0, .082, .03, .082, shade)
    if (i === count) break
    const e = s + fence.panel, mid = s + fence.panel / 2
    rod(stand(s, .955), stand(e, .955), .02, zinc)
    rod(stand(s, .16), stand(e, .16), .017, zinc)
    rod(stand(mid, .16), stand(mid, .955), .012, shade)
    for (const [a, b] of [[s + .04, mid], [mid, e - .04]]) {
      rod(stand(a, .17), stand(b, .945), .009, shade)
      rod(stand(b, .17), stand(a, .945), .009, shade)
      const { local } = frame(...ground((a + b) / 2, fence.off))
      rod(local(0, .557, -.017), local(0, .557, .017), .041, zinc)
    }
  }

  // Rubber speed bump: half-metre blocks with yellow tiles on both slopes.
  const [bx, bz, turn] = spot(bump.s, 0), across = frame(bx, 0, bz, turn)
  const hump = (u, v, h) => { const p = across.local(u, 0, v); p.y = H(p.x, p.z) + .088 + h; return p }
  const { wide, deep, high } = bump
  for (let i = 0; i < 11; i++) {
    const l = -wide / 2 + wide * i / 11, r = l + wide / 11 - .012, tone = i % 2 ? 0x2d2d2c : 0x333332
    for (const side of [-1, 1]) {
      const slope = [[side * deep / 2, 0], [side * .14, high]]
      const at = (v, t) => hump(slope[0][0] + (slope[1][0] - slope[0][0]) * t, v, slope[1][1] * t)
      const face = (a, b, from, to, colour, lift = 0) => {
        const points = [at(a, from), at(b, from), at(b, to), at(a, to)]
        for (const p of points) p.y += lift
        solid.face(points, colour)
      }
      face(l, r, 0, 1, tone)
      if ((i + (side > 0)) % 2) face(l + .1, r - .1, .24, .72, 0xc9a640, .006)
      else for (const v of [l + .05, l + .29]) face(v, v + .15, .3, .62, 0x5b594f, .005)
    }
    solid.face([hump(-.14, l, high), hump(-.14, r, high), hump(.14, r, high), hump(.14, l, high)], tone)
  }

  // Tarred timber on whitewashed concrete stubs, with a black band above the lime.
  let last
  for (const [s, off, lean] of lamps) {
    const site = frame(...ground(s, off)), { local, box } = site
    const tarred = off > 5 || s === 11 || s === 250.6 ? 0x57504a : 0x8a6d50
    rod(local(0, -.3, 0), local(1.2 * lean, 1.18, 0), .152, 0xd9d6cc)
    rod(local(1.15 * lean, 1.14, 0), local(1.3 * lean, 1.28, 0), .155, 0x2e2c2a)
    rod(local(.6 * lean, .6, .1), local(8.1 * lean, 8.05, .02), .108, tarred)
    box(7.2 * lean, 7.22, 0, 1.18, .085, .085, 0x6d655b)
    for (const u of [-.46, .46]) rod(local(7.2 * lean + u, 7.25, 0), local(7.2 * lean + u, 7.43, 0), .034, 0xc9ccc6)
    site.lamp([7.7 * lean, 7.62, -.06], [7.8 * lean, 8.12, -3.05], .92)
    const ends = [-.46, .46].map((u) => local(7.2 * lean + u, 7.44, 0))
    if (last) for (const k of [0, 1]) {
      let p = last[k]
      const sag = .012 * last[k].distanceTo(ends[k])
      for (let i = 1; i <= 8; i++) {
        const q = last[k].clone().lerp(ends[k], i / 8)
        q.y -= 4 * sag * (i / 8) * (1 - i / 8)
        cable(p, q, 0x34312e)
        p = q
      }
    }
    last = ends
  }
  {
    const { local, lamp } = frame(...ground(...lotLamp))
    rod(local(0, -.3, 0), local(0, 1.2, 0), .15, 0xd9d6cc)
    rod(local(0, 1, 0), local(0, 8.1, 0), .105, 0x5d564f)
    lamp([0, 7.62, .06], [0, 8.1, 2.4], .92)
  }

  // Lime wash up to chest height. The trunk flares at the ground, so the wash does too.
  const wash = (s, off, h) => {
    const [x, y, z] = ground(s, off)
    for (const [a, b, r] of [[-.12, .5, .0232], [.46, 1.22 + .2 * rand(), .0194]])
      rod(V(x, y + a, z), V(x, y + b, z), r * h, 0xdedbd1)
  }
  const plant = (s, off, h, kind) => { const [x, , z] = ground(s, off); plants.trees.push([x, z, h, kind]) }
  for (const [i, [s, off, h]] of poplars.entries()) {
    plant(s, off, h, i % 4 === 2 ? 2 : 3)
    wash(s, off, h)
  }
  for (const [s, off, h, kind, white] of trees) {
    plant(s, off, h, kind)
    if (white) wash(s, off, h)
  }
  for (const [s, off, h, kind] of thicket) plant(s, off, h, kind)
  avenueTree(frame(...ground(...maple)).local, rand, rod, plants)

  // Two rowans in front of No. 1, bent over the bank and heavy with fruit.
  for (const [s, off, h] of rowans) {
    const { local } = frame(...ground(s, off)), bark = 0x776d60, fork = local(-.12 * h, .4 * h, .03 * h)
    rod(local(.02 * h, -.15, 0), local(-.03 * h, .2 * h, .01 * h), .021 * h, bark)
    rod(local(-.03 * h, .2 * h, .01 * h), fork, .016 * h, bark)
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4 + .5 * rand(), reach = h * (.2 + .13 * rand())
      const tip = local(-.12 * h + Math.cos(a) * reach, h * (.55 + .28 * rand()), Math.sin(a) * reach)
      const root = fork.clone().lerp(local(-.15 * h, .72 * h, 0), rand() * .7)
      rod(root, tip, .0065 * h, bark)
      const crown = h * (.36 + .1 * rand())
      addCrown(plants, tip.x, tip.y - crown * .34, tip.z, crown, 5 + j % 2, .3 + .3 * rand(), .3 + .5 * rand(), rand())
      // Flat bunches of berries hang at the outside of the crown.
      for (let k = 0; k < 6; k++) {
        const t = a + 1.5 * (rand() - .5), far = reach + crown * (.12 + .26 * rand())
        const c = local(-.12 * h + Math.cos(t) * far, h * (.44 + .42 * rand()), Math.sin(t) * far)
        const r = .055 + .04 * rand(), tint = [0xc2321c, 0xb02517, 0xd1482a][k % 3]
        const rim = [0, 1, 2, 3, 4].map((n) => V(c.x + r * Math.cos(n * 1.2566), c.y, c.z + r * Math.sin(n * 1.2566)))
        for (const y of [-.8 * r, .55 * r]) for (let n = 0; n < 5; n++) {
          const p = V(c.x, c.y + y, c.z), q = [rim[n], rim[(n + 1) % 5]]
          berries.face(y < 0 ? [p, ...q] : [p, q[1], q[0]], tint, null, [0, 1, 2])
        }
      }
    }
  }

  for (const [s, off, w, h, turn, tint] of boulders) boulder(...spot(s, off).slice(0, 2), w, h, turn, tint)

  // Broken blocks and slabs: a tilted box each, resting on the ones below.
  const block = ([s, off, l, d, t, turn, tilt, lift], top, side) => {
    const [x, y, z, angle] = ground(s, off), { local } = frame(x, y, z, angle + turn)
    const p = (u, v, w) => local(u * l / 2, lift + (w > 0 ? t : -.12 * t) + tilt * u * l / 2, v * d / 2 * (w > 0 ? .96 : 1))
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
      if (roadLookup.blocked(a, b, null, .34 + .5 * height)) continue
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
  // The great round willow on the corner, five metres across and leafy to the ground.
  for (let k = 0; k < 34; k++) {
    const t = 2.4 * k, r = 2.3 * Math.sqrt((k + .5) / 34), [x, z] = spot(255.2, -10.2), a = x + r * Math.cos(t), b = z + r * Math.sin(t)
    plants.shrubs.push(a, H(a, b) - .15, b, 4.5 * Math.sqrt(1 - (r / 2.9) ** 2) * (.92 + .16 * rand()), 5 + 2 * (k % 2), .52 + .12 * rand(), .42 + .3 * rand(), rand())
  }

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
