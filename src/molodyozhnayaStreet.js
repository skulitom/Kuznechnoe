import { movingPart } from './playgroundPlan.js'
import { openBin } from './openBin.js'
import { Color } from 'three'
import { addCrown, dandelion } from './treePlacement.js'
import { kerbLayer } from './kerbstones.js'
import { paving } from './paving.js'
import { blot, roadFurniture, rutPool, spread, zebraBars } from './roadFurniture.js'
import {
  molodyozhnaya, roadWidth, half, streetLength, spot, along, beside, asphaltFrom, puddles, kerbs, schoolMouth, gravelMouth, corner, flush, dirtMouths, pavements, railings, railPanel, zebras,
  bump, lamps, topped, poplars, thicket, willow, hedge, roses, gapPath, wicketPath, playground, apron as gravelApron, patch, mesh, slats, meshHigh,
  bars, pullBars, swing, bin, meadow, trails, trailWidths, trailEdge, rocks, meadowTrees, greenhouse, plotFences, gate, wicket, gateHigh, schoolFence, fenceHigh, driveLamp,
  onMeadow, trodden,
} from './molodyozhnayaPlan.js'

// Map paths that the pavements and the two crossings replace, by their first point.
const replaced = new Set(['986.1,-217.3', '1044.2,-396.7', '1030.3,-340.2', '1041.9,-390.9'])

// The road with its paint, the pavements, the sports ground and the trails over the meadow.
// Returns true when it has laid this line of the map.
export function molodyozhnayaRoad(points, name, w, { strip, asphalt, gravel, roads, footway, H, pools }) {
  if (w === 1.55 && replaced.has(points[0].join())) return true
  if (name !== molodyozhnaya) return false
  // Mud and gravel by No. 8, with two ruts worn below the crown.
  strip(roads, beside(0, asphaltFrom + 1, 0), roadWidth - .3, .05, 0xa3957f)
  for (const off of [-1.05, .95]) strip(roads, beside(0, asphaltFrom, off, 4), .85, .057, 0x8d806c)
  for (const puddle of puddles) {
    blot(roads, puddle, .061, 0x7d725f, { spot, H })
    rutPool(roads, [...puddle.slice(0, 2), ...puddle.slice(2).map(r => .8 * r)], .065, 0x625a4e, { spot, H, pools })
  }

  strip(roads, beside(asphaltFrom, streetLength, 0), roadWidth + .5, .05, 0xaaa08c)
  strip(asphalt, beside(asphaltFrom, streetLength, 0), roadWidth, .087, 0x98938c)
  spread(asphalt, schoolMouth, .084, 0x98938c, { spot, H })
  for (const sides of [corner, ...flush]) spread(asphalt, sides, .06, 0x98938c, { spot, H })
  for (const sides of dirtMouths) spread(gravel, sides, .048, 0xa99c86, { spot, H })
  // At the two dirt drives the stones turn across the pavement. Follow
  // the four returns up to the back edge of the walk, keeping the gravel
  // visible from kerb to kerb. The long straight slabs stop at the turns.
  const returns = [
    [null, kerbs[3].slice(-4)],
    [kerbs[4].slice(0, 4).reverse(), kerbs[4].slice(-4)],
    [kerbs[5].slice(0, 4).reverse(), null],
  ]
  for (const [i, { from, to, off, wide }] of pavements.entries()) {
    const [start, end] = returns[i] ?? []
    const walk = beside(start?.[0][0] ?? from, end?.[0][0] ?? to, off)
    strip(roads, walk, wide + .3, .046, 0xa79d89)
    strip(asphalt, walk, wide, .068, 0x8f8b85)
    for (const row of [start, end]) if (row) {
      const back = off + wide / 2
      const inside = row.filter(([, v]) => v + .075 < back)
      if (row === start) inside.reverse()
      spread(asphalt, [inside.map(([s, v]) => [s, v + .075]), inside.map(([s]) => [s, back])],
        .068, 0x8f8b85, { spot, H })
    }
  }
  // At the upper zebra the painted bars end short of both pavements.
  // Fan out to meet the angled school walk on the Pionerskaya side.
  const { s, long } = zebras[1]
  const south = s - long / 2, north = s + long / 2
  spread(asphalt, [[[north, 2.94], [north + .33, 4.2], [north + .44, 5.17]],
    [[south, 2.94], [south + .54, 4.2], [north - .18, 5.17]]], .062, 0x8f8b85, { spot, H })
  spread(asphalt, [south, north].map(at => [[at, -2.94], [at, -4.5]]), .062, 0x8f8b85, { spot, H })
  strip(footway, wicketPath, .94, .046, 0xa39781, 2.3)

  // Worn white paint: six metres on and two off, short marks before the school crossing.
  const paint = (from, to) => strip(roads, beside(from, to, .05), .12, .118, 0xc3bfb4)
  for (let s = 54; s < 152; s += 8) paint(s, s + 6)
  paint(163.4, 168)
  for (const s of [169.4, 170.9, 172.4, 173.9]) paint(s, s + .5)
  for (let s = 186; s < 214; s += 8) paint(s, s + 6)
  paint(218, 222)
  for (const [s, off, wander] of [[66.5, 0, .5], [83.8, .2, -.6], [111.3, -.1, .7], [134.9, .1, -.5], [148.6, 0, .6], [194.7, .1, -.7], [212.9, 0, .5]]) {
    const crack = []
    for (let k = 0; k <= 24; k++) {
      const t = k / 24 - .5
      crack.push(spot(s + wander * t + .06 * Math.sin(1.9 * k + s) + .035 * Math.sin(4.7 * k), off + 5.4 * t).slice(0, 2))
    }
    strip(roads, crack, .03, .1125, 0x4c4742)
  }

  // Gravel in front of the sports ground, and a bay of old asphalt laid over it.
  strip(roads, gravelApron, 10.4, .05, 0xa89b87)
  spread(roads, gravelMouth, .048, 0xb19c8b, { spot, H })
  // The shortcut through the thorn hedge is a worn footpath. Let the
  // same edge treatment as the meadow tracks feather it into the bank.
  strip(footway, gapPath, 1.1, .046, 0xa39781, 2.4)
  const slab = (ring, lift, tone) => paving(asphalt, ring.map(([x, z]) => [x, z, x / 5.3, z / 5.3]), lift, new Color(tone), H)
  slab(playground, .066, 0xa29e97)
  slab(patch, .074, 0x8c8882)
  for (const [i, trail] of trails.entries()) strip(footway, trail, trailWidths[i], .046, 0xa89a80, 2.4)
  return true
}

export function molodyozhnayaStreet({ H, V, frame, rod, cable, solid, apron, boulder, plants, petals, berries, roadLookup }) {
  let seed = 175525469
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { ground, railing, speedBump, timberLamps, wire, roundWillow, limeWash } = roadFurniture({ H, V, frame, rod, cable, solid, plants }, spot)
  const cover = (points, colour, indices) => apron.face(points, colour, points.flatMap(({ x, z }) => [x / 4.6, z / 4.6]), indices)
  // Lower the stones into the asphalt at the crossing, with a short
  // transition at each end. The posts and railings keep their full height.
  const grade = (x, z) => {
    const { s, long } = zebras[1]
    const distance = Math.abs(along(x, z)[0] - s)
    return H(x, z) - .108 * Math.max(0, Math.min(1, (long / 2 + .64 - distance) / .98))
  }
  const lay = kerbLayer({ H: grade, V, solid, cover, rand })
  for (const kerb of kerbs) lay(kerb.map(([s, off]) => spot(s, off).slice(0, 2)))
  for (const rail of railings) railing({ ...rail, panel: railPanel })
  speedBump(bump)
  for (const zebra of zebras) zebraBars(zebra, half, { spot, solid, H })
  timberLamps(lamps, () => 0x5b5149)
  {
    const [x, z, yaw] = driveLamp, { local, lamp } = frame(x, H(x, z), z, yaw)
    rod(local(0, -.3, 0), local(0, 1.1, 0), .13, 0xcfccc2)
    rod(local(0, .9, 0), local(0, 7.4, 0), .1, 0x5d564f)
    lamp([0, 7, .06], [0, 7.5, 1.6], .8)
  }

  const plant = (s, off, h, kind) => { const [x, , z] = ground(s, off); plants.trees.push([x, z, h, kind]) }
  // Poplars cut back to stubs. Thick knuckles sprout a brush of thin shoots each summer.
  for (const [s, off, h, r, white] of topped) {
    const { local } = frame(...ground(s, off)), bark = 0x877e71, lean = .5 * (rand() - .5)
    const fork = local(lean, .72 * h, .3 * lean)
    rod(local(0, -.3, 0), local(.45 * lean, .36 * h, 0), r, bark)
    rod(local(.45 * lean, .35 * h, 0), fork, .94 * r, bark)
    if (white) limeWash(s, off, r / .0232, rand)
    const stubs = 3 + Math.floor(2 * rand())
    for (let j = 0; j < stubs; j++) {
      const a = j * 2.4 + rand(), reach = .5 + .55 * rand(), rise = h * (.88 + .12 * rand())
      const tip = local(lean + Math.cos(a) * reach, rise, .3 * lean + Math.sin(a) * reach)
      rod(fork, tip, .55 * r, bark)
      rod(tip.clone().add(V(0, -.16, 0)), tip.clone().add(V(0, .12, 0)), .74 * r, 0x6e665b)
      for (let k = 0; k < 6; k++) {
        const t = a + k * 1.05, out = .16 + .3 * rand()
        rod(tip, tip.clone().add(V(Math.cos(t) * out, .55 + .6 * rand(), Math.sin(t) * out)), .013, 0x645a4c)
      }
      if (j % 2 === 0) {
        const size = 1 + .4 * rand()
        addCrown(plants, tip.x, tip.y - .25, tip.z, size, 5 + 2 * (j % 4 === 0), .2 + .3 * rand(), .3 + .4 * rand(), rand(), .25 / size)
      }
    }
  }
  for (const [s, off, h, kind] of [...poplars, ...thicket]) plant(s, off, h, kind)
  for (const [x, z, h, kind] of meadowTrees) plants.trees.push([x, z, h, kind])
  roundWillow({ ...willow, stems: 28 }, rand)

  const bush = (s, off, h, kind) => {
    const [x, y, z] = ground(s, off)
    if (!trodden(x, z)) plants.shrubs.push(x, y - .12, z, h, kind, .1 + .6 * rand(), .3 + .65 * rand(), rand())
  }
  // Alder and bird cherry grown together into a wall by No. 6.
  for (let s = hedge.from; s < hedge.to; s += .78) for (const row of [-.5, .5])
    bush(s + .5 * rand(), hedge.off + row * hedge.deep * (.8 + .4 * rand()), hedge.high * (.8 + .3 * rand()), 5 + Math.floor(3 * rand()))
  // Dog rose: low rounded bushes with pink flowers and the first hips.
  for (let s = roses.from; s < roses.to; s += .62) {
    const swell = .88 + .14 * Math.sin(s * .9) + .08 * Math.sin(s * 2.3), away = Math.min(1, (roses.to - s) / 3 + .55)
    for (const row of [-.5, 0, .5]) bush(s + .4 * rand(), roses.off + row * roses.deep, roses.high * swell * away * (row ? .92 : 1.08), row ? 6 : 5)
    for (let k = 0; k < 9; k++) {
      const t = rand() * Math.PI, u = s + rand() * .62, out = Math.cos(t) * roses.deep * .78
      const [x, y, z, angle] = ground(u, roses.off + out)
      const { local } = frame(x, y + roses.high * swell * away * (.2 + .46 * Math.sin(t)), z, angle), side = Math.sign(out), size = .03 + .014 * rand()
      if (k < 5) {
        const tilt = .4 + .5 * rand(), at = (a) => local(Math.cos(a) * size, Math.sin(a) * size * tilt, side * (.03 + Math.sin(a) * size * -.6))
        petals.face([local(0, 0, side * .012), ...[0, 1, 2, 3, 4].map((n) => at(n * 1.2566))], [0xdd7ba8, 0xd0608f, 0xe79cbd][k % 3], null, [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 1])
      } else {
        const r = .012, rim = [0, 1, 2, 3].map((n) => local(r * Math.cos(n * 1.571), -.044, r * Math.sin(n * 1.571)))
        for (const v of [-.06, -.026]) for (let n = 0; n < 4; n++) berries.face([local(0, v, 0), rim[n], rim[(n + 1) % 4]], [0xc33a1e, 0xb42a18][k % 2], null, [0, 1, 2])
      }
    }
  }
  // Lilac and young maple under the walls of Nos. 7, 5, 3 and 4, and suckers in the thicket.
  for (const [s, off, h, n, spread] of [
    [59.6, 7.4, 2.4, 9, 1.6], [66, 7.3, 1.9, 5, 1.1], [77.4, 7.2, 2.6, 7, 1.3], [84.2, 7.4, 2, 5, 1], [106.8, 7.4, 2.7, 8, 1.4], [116.8, 7.1, 2.3, 7, 1.3], [126, 7.4, 2.9, 7, 1.3],
    [149.6, 7.2, 2.4, 7, 1.3], [156.4, 7.4, 2.8, 7, 1.2], [167.8, 7.6, 2.2, 6, 1.1], [190.4, 7.6, 1.6, 5, .9], [201, 7.2, 1.9, 5, 1],
    [150.6, -7.2, 2.6, 7, 1.5], [156, -9, 3.1, 8, 1.8], [161.6, -8, 3.3, 8, 1.8], [166.6, -9, 3, 8, 1.8], [170.4, -11, 2.7, 7, 1.6],
    [186.6, -10.6, 1.7, 5, 1.2], [197, -9.6, 1.4, 5, 1],
  ]) {
    const [x, z] = spot(s, off)
    for (let k = 0; k < n; k++) {
      const r = spread * Math.sqrt(rand()), t = 2.4 * k + rand(), a = x + r * Math.cos(t), b = z + r * Math.sin(t), height = h * (1.05 - .5 * r / spread + .3 * (rand() - .5))
      if (roadLookup.blocked(a, b, null, .3 + .3 * height) || trodden(a, b)) continue
      plants.shrubs.push(a, H(a, b) - .12, b, height, [5, 6, 7][k % 3], .1 + .6 * rand(), .3 + .65 * rand(), rand())
    }
  }

  for (const [x, z, w, h, turn, tint] of rocks) boulder(x, z, w, h, turn, tint)

  // Steel frames on the sports ground.
  const post = (site, u, h, r, tone) => rod(site.local(u, -.2, 0), site.local(u, h, 0), r, tone)
  {
    const pull = frame(bars[0], H(bars[0], bars[1]), bars[1], bars[2]), blue = 0x3e6a93
    for (const u of [-1.9, 0, 1.9]) post(pull, u, 2.35, .045, blue)
    for (const { from, to, height } of pullBars.rails)
      rod(pull.local(from, height, 0), pull.local(to, height, 0), .024, blue)
    const hang = frame(swing[0], H(swing[0], swing[1]), swing[1], swing[2]), green = 0x4a6f52
    for (const u of [-1.6, 1.6]) for (const w of [-.75, .75]) rod(hang.local(u, -.15, w), hang.local(u, 2.4, 0), .035, green)
    rod(hang.local(-1.6, 2.4, 0), hang.local(1.6, 2.4, 0), .038, green)
    movingPart(hang, 'street', [0, 2.4, 0], [1, 0, 0], () => {
      for (const u of [-.32, .32]) rod(hang.local(u, 2.4, 0), hang.local(u, .5, .05), .012, 0x6d6f6c)
      hang.box(0, .48, .05, .72, .045, .24, 0x7a6247)
    })
    openBin(frame(bin[0], H(...bin), bin[1], .35).box, 0, 0, .74, .74, -.04, .68, 0x9b978d, { thin: .07, edge: .05, deep: .3 })
  }

  // Weathered boards on the west side of the sports ground, with gaps between them.
  const at = ([x, z], h) => V(x, H(x, z) + h, z)
  const between = ([a, b], [c, d], t) => [a + (c - a) * t, b + (d - b) * t]
  const bays = Math.round(Math.hypot(slats[1][0] - slats[0][0], slats[1][1] - slats[0][1]) / 2.5)
  for (let i = 0; i <= bays; i++) {
    const p = between(...slats, i / bays)
    rod(at(p, -.2), at(p, 2.5), .05, 0x3b3833)
    if (i === bays) break
    const q = between(...slats, (i + 1) / bays)
    for (let k = 0; k < 9; k++) solid.face([at(p, .16 + .26 * k), at(q, .16 + .26 * k), at(q, .33 + .26 * k), at(p, .33 + .26 * k)], [0x4a443c, 0x534c43, 0x443f39][(i + 2 * k) % 3])
  }

  // Both ends of the gap have a square post. The rails on the garden
  // side follow the bank and stop with the boards at the footpath.
  for (const fence of plotFences) for (let i = 1; i < fence.length; i++) {
    const a = fence[i - 1], b = fence[i], angle = Math.atan2(b[1] - a[1], b[0] - a[0])
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]), spans = Math.ceil(length / 2.4)
    const { on, laid } = frame(a[0], H(...a), a[1], angle)
    for (let k = 0; k <= spans; k++) {
      const u = k * length / spans
      if (k || i === 1) laid(u, .74, 0, .11, 1.78, .11, 0x605547)
      if (k < spans) for (const h of [.34, 1.17])
        laid(u + length / (2 * spans), h, -.04, length / spans, .09, .05, 0x736654)
    }
    const n = Math.round(length / .16)
    for (let k = 0; k < n; k++) {
      const p = length * k / n, q = length * (k + .94) / n, high = 1.42 + .13 * rand()
      solid.face([on(p, -.05, 0), on(q, -.05, 0), on(q, high, 0), on(p, high - .018, 0)], [0x8b8274, 0x7b7266, 0x968c7d, 0x70675c][Math.floor(4 * rand())])
    }
  }
  {
    const [x, z, a] = greenhouse, { local, box } = frame(x, H(x, z), z, a), pane = 0xcfd9d3, rib = 0x8f9893
    for (const w of [-1.3, 1.3]) solid.face([local(-2, -.2, w), local(2, -.2, w), local(2, 1.6, w), local(-2, 1.6, w)], pane)
    for (const u of [-2, 2]) solid.face([local(u, -.2, -1.3), local(u, -.2, 1.3), local(u, 1.6, 1.3), local(u, 2.35, 0), local(u, 1.6, -1.3)], pane, null, [0, 1, 2, 0, 2, 3, 0, 3, 4])
    for (const w of [-1.4, 1.4]) solid.face([local(-2.05, 1.56, w), local(2.05, 1.56, w), local(2.05, 2.36, 0), local(-2.05, 2.36, 0)], 0xdde4df)
    for (const u of [-2, -1, 0, 1, 2]) for (const w of [-1.32, 1.32]) {
      rod(local(u, -.1, w), local(u, 1.6, w), .022, rib)
      rod(local(u, 1.6, w), local(u, 2.38, 0), .022, rib)
    }
    box(2.03, .85, 0, .05, 1.7, .74, 0xb6c0ba)
  }
  {
    const [x, y, z] = ground(...lamps.at(-1))
    wire(V(x, y + 7.4, z), at(driveLamp, 7.2))
  }

  // Long grass where nobody mows: the meadow, the ditch by the kerb and the bank by the school.
  const tuft = (x, z, h) => plants.meadow.push(x, H(x, z) + .012, z, h)
  const clear = (x, z, r) => !roadLookup.blocked(x, z, null, r) && !trodden(x, z)
  const xs = meadow.map(([x]) => x), zs = meadow.map(([, z]) => z), [x0, z0] = [Math.min(...xs), Math.min(...zs)], [x1, z1] = [Math.max(...xs), Math.max(...zs)]
  for (let i = 0; i < 9600; i++) {
    const x = x0 + (x1 - x0) * rand(), z = z0 + (z1 - z0) * rand()
    if (!onMeadow(x, z) || !clear(x, z, .2)) continue
    const wave = Math.sin(x * .23 + 1.7 * Math.sin(z * .11)) + Math.cos(z * .31 - x * .07)
    // At the fork both arms wear the grass down. The long stems and
    // flowers start a few steps farther up the bank.
    const edge = trailEdge(x, z)
    tuft(x, z, Math.min(.09 + .85 * edge, Math.max(.2, Math.min(.78, .42 + .11 * wave + .2 * (rand() - .4)))))
    if (edge < .32) continue
    if (wave > .7 && i % 7 === 0) dandelion(petals, x, H(x, z) + .16, z, i, .9 + .5 * rand())
    else if (i % 31 === 0) plants.flowers.push(x, H(x, z), z, .5 + .25 * rand())
  }
  for (let i = 0; i < 2700; i++) {
    const south = i % 3 === 0, s = south ? 141 + 31 * rand() : i % 3 === 1 ? 185 + 38 * rand() : 56 + 74 * rand()
    const off = -(south ? 3.4 + 5 * rand() : i % 3 === 1 ? 5.3 + 6 * rand() : 3.4 + 4.6 * rand()), [x, z] = spot(s, off)
    if (clear(x, z, .12)) tuft(x, z, south ? .3 + .24 * rand() : .16 + .16 * rand())
  }
  // Mown lawn under the windows, with clover and a few late dandelions.
  for (let i = 0; i < 3600; i++) {
    const s = 56 + 168 * rand(), off = 5 + 3.2 * rand(), [x, z] = spot(s, off)
    if ((s > 92 && s < 101) || (s > 135.6 && s < 142) || (s > 176 && s < 187) || !clear(x, z, .15)) continue
    plants.grass.push(x, H(x, z) + .012, z, .1 + .09 * rand())
    if (i % 41 === 0) dandelion(petals, x, H(x, z), z, i, .8)
  }
  // Beyond the mown meadow a few pockets of grass shelter at the foot
  // of the granite and against the boards on either side of the gap.
  for (const [a, b, span] of [
    [952, -302.1, .68], [949.5, -299, .94], [947.4, -301.2, .84], [946.1, -298.7, .72],
    [944.3, -300.5, .86], [943.7, -298.1, .57], [942, -297.3, .76], [941.3, -299.6, .48],
  ]) for (let k = 0; k < 36; k++) {
    const t = rand() * 2 * Math.PI, r = span * Math.sqrt(rand())
    const x = a + Math.cos(t) * r, z = b + Math.sin(t) * r
    if (trailEdge(x, z) < .17 || rocks.some(([u, v, w]) => Math.hypot(x - u, z - v) < .5 * w)) continue
    const h = .12 + (.14 + .12 * rand()) * (1 - r / span)
    tuft(x, z, h)
    if (k % 4 === 0) plants.grass.push(x, H(x, z), z, h)
    if (k === 1 && trailEdge(x, z) > .38) dandelion(petals, x, H(x, z), z, a, .8)
  }
}

// Mesh fences and gates, drawn with the nets of the school stadium.
export function molodyozhnayaFences({ H, V, rod, net }) {
  const at = ([x, z], h) => V(x, H(x, z) + h, z)
  const run = (path, high, gap, tones, squares) => {
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1], path[i]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(long / gap))
      const point = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
      for (let k = 0; k < n; k++) {
        const p = point(k / n), q = point((k + 1) / n), w = long / n
        rod(at(p, -.25), at(p, high + .06), .036, tones[0])
        for (const h of [.1, high]) rod(at(p, h), at(q, h), .015, tones[0])
        net.face([at(p, .1), at(q, .1), at(q, high), at(p, high)], tones[1], [0, 0, w * squares, 0, w * squares, high * squares, 0, high * squares])
      }
      if (i === path.length - 1) rod(at(b, -.25), at(b, high + .06), .036, tones[0])
    }
  }
  for (const path of mesh) run(path, meshHigh, 2.5, [0x2d3a33, 0x35443b], 7)
  for (const path of schoolFence) run(path, fenceHigh, 2.5, [0x3f6b50, 0x62876f], 8)

  // Thin upright bars in a frame. The wicket has been left open.
  const green = 0x3f6b50
  const leaf = (a, b, high) => {
    const p = (t, h) => at([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], h), n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .15)
    for (const h of [.1, 1.05, high - .08]) rod(p(0, h), p(1, h), .02, green)
    for (let i = 0; i <= n; i++) rod(p(i / n, .1), p(i / n, high - (i % n ? 0 : .06)), i % n ? .009 : .022, green)
  }
  const [l, r] = gate, mid = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2]
  leaf([l[0] + .03, l[1] - .08], [mid[0] - .01, mid[1] + .03], gateHigh)
  leaf([mid[0] + .01, mid[1] - .03], [r[0] - .03, r[1] + .08], gateHigh)
  leaf([wicket[0][0] - .06, wicket[0][1]], [wicket[0][0] - 1.06, wicket[0][1] + .34], fenceHigh)
  for (const post of [l, r, wicket[1]]) rod(at(post, -.3), at(post, gateHigh + .12), .055, 0x37604a)
}
