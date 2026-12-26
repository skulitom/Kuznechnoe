import { addCrown } from './treePlacement.js'
import { kerbLayer } from './kerbstones.js'
import { blot, roadFurniture, rutPool, spread } from './roadFurniture.js'
import { appleTree } from './appleTree.js'
import {
  yubileynaya, half, spot, beside, dashes, bumps, kerbs, crossing, islandDeep, gutter, puddles, apron, fence, gate, fenceHigh, hatch,
  larches, limes, appleTrees, trees, triple, roses, rounds, fir, hedges, trodden,
} from './yubileynayaPlan.js'

// Paint, the yard drive of No. 9, bare ground by No. 7 and the gutter by the market. The road
// itself is laid with the others.
export function yubileynayaRoad(name, { strip, asphalt, roads, H, pools }) {
  if (name !== yubileynaya) return
  // No. 7 has a long scalloped apron. Lay one short strip per pair of
  // samples so the triangle fan cannot bridge a scallop or turn inside out
  // where the packed sand tapers down to the verge.
  const ragged = (batch, [from, to, near, far], lift, tone, taper = 0) => {
    const edge = [], outer = [], n = Math.max(5, Math.round((to - from) / 1.3))
    const loose = Math.min(.3, (far - near) / 4)
    for (let k = 0; k <= n; k++) {
      const s = from + (to - from) * k / n
      const scale = taper ? Math.min(1, .06 + Math.min(s - from, to - s) / taper) : 1
      const a = near + loose * (.6 * Math.sin(2.3 * k + from) + (k % n ? 0 : 1))
      const b = far + .2 * loose * Math.sin(1.7 * k + 1)
      edge.push([s, a])
      outer.push([s, a + (b - a) * scale])
    }
    spread(batch, [edge, outer], lift, tone, { spot, H })
  }
  for (const [from, to] of dashes) strip(roads, beside(from, to, .02), .12, .118, 0xcfcbc0)

  // The island is narrow, so the yard drive starts close behind it.
  strip(asphalt, beside(79, 148.6, islandDeep + .95), 1.9, .083, 0x95908a)
  strip(asphalt, beside(82, 134, 12.6), 1.3, .083, 0x95908a)
  // Follow the curved noses of both islands to close the wedges
  // of grass between the rectangular yard drive and its stone returns.
  const [west, east] = kerbs
  const fill = (a, b) => spread(asphalt, [a, b], .085, 0x95908a, { spot, H })
  const turn = end => [[end[0][0], half - .2], ...end, [end.at(-1)[0], islandDeep + .4]]
  const first = turn(west.slice(0, 3))
  fill(first, first.map(([, off]) => [77.1, off]))
  const last = turn(east.slice(-3).reverse())
  fill(last.map(([, off]) => [149.2, off]), last)
  const left = west.slice(-4).reverse()
  const right = [east[0], east[1], [123.74, 6.4], east[2]]
  fill(...[right, left].map(row => [[row[0][0], half - .2], ...row]))

  // The opposite end of the zebra is wider than the angled passage to
  // the kindergarten. The mapped 1.55 m walk continues between the posts.
  const landing = [[crossing, -2.73, 1.74], [120.43, -3.7, 1.37],
    [120, -5.65, .98], [(gate[0] + gate[1]) / 2, -8.1, .92]]
  spread(asphalt, [-1, 1].map(side => landing.map(([s, off, r]) => [s + side * r, off])),
    .053, 0xada89f, { spot, H })
  // Dark repairs broken up along the kerb.
  for (const [from, to, wide] of [[85, 91.6, .9], [92.8, 97.4, .7], [99, 102.6, .55], [107, 112.4, .6]])
    ragged(asphalt, [from, to, half - wide, half - .03], .098, 0x5f5c59)
  for (const at of [[89, 2.2, .9, .3], [94.6, 2.3, .7, .22], [110, 2.3, .8, .2]]) blot(roads, at, .106, 0x6e675d, { spot, H })
  for (const [s, off, long, wander] of [[92.4, -1.6, 7, .5], [95.8, -1.1, 6, -.4], [104.9, .1, .1, .7], [130.6, -.6, 8, .4], [241.2, .3, .1, -.6], [297, .5, 9, .3], [383, -.4, 7, -.5]]) {
    const crack = []
    for (let k = 0; k <= 22; k++) {
      const t = k / 22 - .5, across = long < 1
      crack.push(spot(s + long * t + (across ? wander * t : 0) + .05 * Math.sin(1.9 * k + s), off + (across ? 5.2 * t : wander * Math.sin(2.6 * t)) + .06 * Math.sin(4.1 * k)).slice(0, 2))
    }
    strip(roads, crack, .03, .1125, 0x4c4742)
  }

  // Cars have turned the verge by No. 7 into a yard of packed sand. It thins out at both ends and
  // lies below the footpath and the drive that cross it.
  ragged(roads, [apron.from, apron.to, apron.near, apron.far], .042, 0x968d80, 5)

  // No kerb by the market: gravel up to a worn gutter that holds water.
  ragged(roads, [gutter.from, gutter.to, half - .06, gutter.off + 1.4], .094, 0x9b8f7e, 2.4)
  // Let the channel widen at each low spot. A dark wet rim separates
  // standing water from the drier gravel of the market forecourt.
  const banks = [[], []]
  for (let s = gutter.from + .45; s < gutter.to; s += .68) {
    let centre = gutter.off + .05 * Math.sin(s * .74), radius = .2 + .036 * Math.cos(2.3 * s)
    for (const [at, off, length, wide] of puddles) {
      const weight = Math.max(0, 1 - ((s - at) / (length + .85)) ** 2)
      centre += (off - centre) * weight
      radius += (wide + .14 - radius) * weight
    }
    banks[0].push([s, centre - radius])
    banks[1].push([s, centre + radius])
  }
  spread(roads, banks, .1, 0x5c554c, { spot, H })
  for (const puddle of puddles) rutPool(roads, puddle, .106, 0x565a5b, { spot, H, pools })
  // Soil worn dark under the poplars.
  for (const [s, off, , kind, white] of trees) if (white && kind === 3 && s > 200) blot(roads, [s, off, 2.6, 1.5], .03, 0x71654f, { spot, H })
}

export function yubileynayaStreet({ H, V, frame, rod, cable, solid, apron: slab, plants, petals, orchard, needles, roadLookup }) {
  let seed = 29081967
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { ground, speedBump, limeWash } = roadFurniture({ H, V, frame, rod, cable, solid, plants }, spot)
  const lay = kerbLayer({ H, V, solid, rand, cover: (points, colour) => slab.face(points, colour, points.flatMap(({ x, z }) => [x / 4.6, z / 4.6])) })
  for (const kerb of kerbs) lay(kerb.map(([s, off]) => spot(s, off).slice(0, 2)))
  for (const bump of bumps) speedBump(bump)

  for (const [s, off, h, kind, white] of trees) {
    const [x, , z] = ground(s, off)
    const hue = white ? Math.abs(s * 0.37) % 1 : undefined
    plants.trees.push([x, z, h, kind, 0, undefined, undefined, hue])
    if (white) limeWash(s, off, h, rand, hue)
  }
  for (const [s, off, h] of appleTrees) appleTree(frame(...ground(s, off)), h, Math.min(.55 * h, -off - 3.8), { plants, ...orchard })
  // The street used to draw 224 numbers for each of these. What is planted after them stays where it was.
  for (let i = 224 * appleTrees.length; i--;) rand()

  // Larches: a straight stem with whorls of thin boughs that hang, turn up at the tip and
  // carry soft tufts of needles. The needles turn gold in autumn and are gone in winter.
  for (const [s, off, h] of larches) {
    const { local } = frame(...ground(s, off)), bark = 0x5d5248, greens = [0x6a8640, 0x7a9449, 0x5a7834, 0x869d55]
    limeWash(s, off, 9.6, rand)
    rod(local(0, 1.1, 0), local(.05, .5 * h, .03), .15, bark)
    rod(local(.05, .49 * h, .03), local(.02, .97 * h, 0), .085, bark)
    for (let j = 0; j < 74; j++) {
      const t = j / 74, a = j * 2.4 + .4 * rand(), y = h * (.2 + .77 * t), reach = .45 + 2.7 * (1 - t) ** .8 * (.75 + .4 * rand())
      const c = Math.cos(a), d = Math.sin(a), at = (k, drop = .34 * k - .2 * k * k, w = 0) => local(c * reach * k - d * w, y - drop * reach, d * reach * k + c * w)
      rod(at(0), at(.6), .02, bark)
      rod(at(.6), at(1), .011, bark)
      const n = Math.round(24 + 24 * reach), thin = .034 / reach
      for (let k = 0; k < n; k++) {
        const u = .1 + .92 * (k + rand()) / n, side = k % 2 ? 1 : -1, drop = .34 * u - .2 * u * u
        // Slim needles in turn to the side and hanging below the bough.
        const out = k % 3 ? .12 + .3 * rand() : .08 * rand(), hang = k % 3 ? .02 + .12 * rand() : .2 + .3 * rand()
        needles.face([at(u - thin, drop), at(u + thin, drop), at(u + .1 * rand(), drop + hang / reach, side * out)], greens[(j + 3 * k) % 4], null, [0, 1, 2])
      }
    }
  }
  // Old limes keep a dense cone of leaves down to head height.
  for (const [s, off, h, wide] of limes) {
    const { local } = frame(...ground(s, off)), bark = 0x575048
    rod(local(0, -.3, 0), local(.05, .36 * h, .03), .21, bark)
    rod(local(.05, .35 * h, .03), local(-.06, .66 * h, .04), .135, bark)
    rod(local(-.06, .65 * h, .04), local(.04, .9 * h, 0), .06, bark)
    for (let j = 0; j < 26; j++) {
      const t = j / 26, a = j * 2.4 + .4 * rand(), y = h * (.2 + .7 * t), reach = .5 + wide * (1 - t) ** .75 * (.8 + .3 * rand()), size = .9 + reach * .86
      const p = local(Math.cos(a) * reach * .8, y - .12 * reach, Math.sin(a) * reach * .8)
      const root = local(0, Math.max(1.9, y - .42 * reach - .3), 0), fork = root.clone().lerp(p, .55)
      rod(root, fork, .03 + .04 * (1 - t), bark)
      rod(fork, p.clone().add(V(0, .12 * reach, 0)), .024 + .016 * (1 - t), bark)
      for (const side of [-1, 1]) {
        const b = a + side * (.5 + .3 * rand()), out = reach * (.75 + .3 * rand())
        rod(fork, local(Math.cos(b) * out, y + reach * (.1 + .3 * rand()), Math.sin(b) * out), .02, bark)
      }
      addCrown(plants, p.x, p.y - .3 * size, p.z, size, 5 + 2 * (j % 2), .16 + .2 * rand(), .35 + .4 * rand(), rand(), .3 + .12 * reach / size)
    }
  }

  // Three stems from one foot, washed with lime up to the fork.
  {
    const [s, off, h] = triple, { local } = frame(...ground(s, off)), bark = 0x57504a
    for (const [a, lean] of [[.4, .62], [2.7, .5], [4.6, .34]]) {
      const at = (y, k) => local(.12 * Math.cos(a) + lean * k * Math.cos(a), y, .12 * Math.sin(a) + lean * k * Math.sin(a))
      rod(at(-.2, 0), at(.75, .5), .13, 0xdedbd1)
      rod(at(.7, .48), at(.52 * h, 1.4), .085, bark)
      rod(at(.51 * h, 1.4), at(.8 * h, 2.5), .055, bark)
      for (let j = 0; j < 5; j++) {
        const y = h * (.44 + .1 * j), t = a + 2.1 * (rand() - .5), out = 1.2 + rand(), p = at(y, 1.6).add(V(Math.cos(t) * out, 0, Math.sin(t) * out))
        rod(at(y - .5, 1.3), p, .025, bark)
        const size = 2.7 + .9 * rand()
        addCrown(plants, p.x, p.y - .9, p.z, size, 5 + 2 * (j % 2), .3 + .3 * rand(), .3 + .4 * rand(), rand(), .9 / size)
      }
    }
  }

  const bush = (s, off, h, kind, hue = .1 + .6 * rand()) => {
    const [x, y, z] = ground(s, off)
    if (!trodden(x, z) && !roadLookup.blocked(x, z, null, .25)) plants.shrubs.push(x, y - .12, z, h, kind, hue, .3 + .6 * rand(), rand())
  }
  for (const { 0: from, 1: to, 2: off, 3: deep, 4: high } of hedges)
    for (let s = from; s < to; s += .92) for (const row of [-.5, .5])
      bush(s + .6 * rand(), off + row * deep * (.7 + .5 * rand()), high * (.72 + .42 * rand()), 5 + Math.floor(3 * rand()))
  // Rounded bushes, close enough together to read as one.
  for (const [s, off, radius, high] of [roses, ...rounds]) for (let k = 0; k < 16; k++) {
    const r = radius * Math.sqrt((k + .5) / 16)
    bush(s + r * Math.cos(2.4 * k), off + r * Math.sin(2.4 * k), high * Math.sqrt(1 - (r / (radius * 1.25)) ** 2) * (.92 + .16 * rand()), 5 + 2 * (k % 2), .35 + .15 * rand())
  }
  // Pink flowers of the dog rose at the tip of the island.
  for (let k = 0; k < 26; k++) {
    const [s, off, radius, high] = roses, t = 2.4 * k, up = .22 + .62 * rand(), out = radius * 1.08 * Math.sqrt(1 - (up / 1.12) ** 2), size = .034 + .014 * rand()
    const [x, y, z] = ground(s + out * Math.cos(t), off + out * Math.sin(t)), angle = spot(s, off)[2] + t
    const c = [Math.cos(angle), Math.sin(angle)], at = (u, v, w) => V(x + c[0] * w - c[1] * u, y + high * up + v, z + c[1] * w + c[0] * u)
    petals.face([at(0, 0, .012), ...[0, 1, 2, 3, 4].map((n) => at(Math.cos(n * 1.2566) * size, Math.sin(n * 1.2566) * size, .035))],
      [0xdd7ba8, 0xd0608f, 0xc94f86][k % 3], null, [0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 1, 5])
  }
  {
    const [x, , z] = ground(fir[0], fir[1])
    plants.trees.push([x, z, fir[2], -2])
  }
  // Suckers round the feet of the poplars.
  for (const [s, off, , kind, white] of trees) if (white && kind === 3 && s > 200) for (let k = 0; k < 6; k++) {
    const t = 1.05 * k + rand(), r = .5 + .9 * rand()
    bush(s + r * Math.cos(t), off + r * Math.sin(t), .7 + 1.1 * rand(), 5 + 2 * (k % 2), .5 + .2 * rand())
  }
  // The first leaves of autumn collect along the kerb.
  for (let k = 0; k < 190; k++) {
    const s = 85 + 32 * rand() ** 1.3, off = k % 4 ? half - .02 - .5 * rand() ** 2 : half + .6 + 3 * rand()
    const [x, z] = spot(s, off), a = 6.28 * rand(), size = .026 + .022 * rand(), lift = off < half ? .122 : .04
    petals.face([0, 1, 2, 3].map((n) => { const u = x + size * Math.cos(a + n * 1.571), w = z + size * (n % 2 ? .55 : 1) * Math.sin(a + n * 1.571); return V(u, H(u, w) + lift + .012 * (n % 2), w) }),
      [0xc79a3f, 0xa87434, 0xd0ac4c, 0x8a6238][k % 4], null, [0, 2, 1, 0, 3, 2])
  }

  // Concrete ring round a hatch, painted in upright stripes, with an iron lid.
  {
    const [s, off, r, high] = hatch, { local } = frame(...ground(s, off)), n = 28
    const at = (k, d, y) => local(Math.cos(k * 2 * Math.PI / n) * d, y, Math.sin(k * 2 * Math.PI / n) * d)
    for (let k = 0; k < n; k++) {
      solid.face([at(k + 1, r, -.3), at(k, r, -.3), at(k, r, high), at(k + 1, r, high)], k % 2 ? 0xb8452f : 0xd3a83f)
      solid.face([at(k + 1, r, high), at(k, r, high), at(k, r - .16, high), at(k + 1, r - .16, high)], 0x9c968a)
      solid.face([at(k + 1, r - .16, high), at(k, r - .16, high), at(k, r - .16, high - .12), at(k + 1, r - .16, high - .12)], 0x6f6a61)
      solid.face([at(k + 1, r - .16, high - .1), at(k, r - .16, high - .1), local(0, high - .09, 0)], 0x55534f, null, [0, 1, 2])
    }
  }
}

// Low green mesh round the kindergarten yard. Its gate stands open.
export function yubileynayaFence({ H, V, rod, net }) {
  const post = 0x2f6b4a, wire = 0x5f7d6a
  const at = ([s, off], h) => { const [x, z] = spot(s, off); return V(x, H(x, z) + h, z) }
  for (const path of fence) for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(long / 2.5)), w = long / n
    const point = (k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]
    for (let k = 0; k <= n; k++) {
      const p = point(k)
      rod(at(p, -.25), at(p, fenceHigh + .05), .034, post)
      if (k === n) break
      const q = point(k + 1)
      for (const h of [.12, fenceHigh]) rod(at(p, h), at(q, h), .014, post)
      net.face([at(p, .12), at(q, .12), at(q, fenceHigh), at(p, fenceHigh)], wire, [0, 0, 8 * w, 0, 8 * w, 8 * fenceHigh, 0, 8 * fenceHigh])
    }
  }
  // Two leaves swung back into the yard.
  for (const [s, side] of [[gate[0], -1], [gate[1], 1]]) {
    const hinge = [s, -8.1], tip = [s + side * .22, -9.15], high = 1.5
    rod(at(hinge, -.3), at(hinge, 1.95), .05, post)
    for (const h of [.14, high]) rod(at(hinge, h), at(tip, h), .02, post)
    rod(at(tip, .14), at(tip, high), .02, post)
    net.face([at(hinge, .14), at(tip, .14), at(tip, high), at(hinge, high)], wire, [0, 0, 8.6, 0, 8.6, 11, 0, 11])
  }
}
