import * as T from 'three'
import { paving } from './paving.js'
import { blot, roadFurniture, rutPool, zebraBars } from './roadFurniture.js'
import { dandelion } from './treePlacement.js'
import { third, village } from './villageHouses.js'
import {
  bays, beds, beltTrees, coop, crossings, east, endTrees, farPlatform, fences, flowers, footing, gateposts, highway, highwayEnd, highwayNorth, highwayWest, houses, lampPoles, lane,
  maples, markers, mouths, narrowVerge, north, notice, onShkolnayaFloor, onShkolnayaPlots, platform, poleRuns, post, roadWidth, shell, shelter, sideRoad, signs, snag, tracks, villageTrack, villageVerge,
  west, yards, yardTrees,
} from './shkolnayaPlan.js'
import { joined, streetLine } from './streetLine.js'

const { PI, abs, cos, floor, hypot, max, min, sin, sqrt } = Math
const same = (line, other) => line.length === other.length && line[0][0] === other[0][0] && line[0][1] === other[0][1]
const crossingWays = [[185, 2718.4], [-868.7, 2734.5]]

// Old grey asphalt with bright edges and red-brown grit beside it. The views of 2025 show no line
// down the middle. Returns true when it has laid this line of the map.
export function shkolnayaRoad(line, w, { strip, asphalt, gravel, roads }) {
  for (const [route, street, gaps] of [[highway, east, mouths.east], [highwayNorth, north, mouths.north], [highwayWest, west, mouths.west], [highwayEnd]]) {
    if (!same(line, route)) continue
    strip(asphalt, line, roadWidth, .087, 0x7b7b7d)
    const edge = (part, side) => strip(roads, part, .11, .122, 0xe4e0d4, 8, side * (roadWidth / 2 - .24))
    if (!street) {
      for (const side of [-1, 1]) edge(line, side)
      return true
    }
    for (const side of [-1, 1]) {
      // Keep the inside edge tucked eight centimetres under the asphalt even at the narrow spots.
      const verge = (start, end, width, points) => strip(gravel, points ?? street.beside(start, end, side * (roadWidth / 2 + width / 2 - .08)), width, .05, 0xb08d7e)
      const sections = [...narrowVerge, ...villageVerge].filter(p => p.line === street && p.side === side).sort((p, q) => p.from - q.from)
      let from = 0
      for (const [a, b] of [...gaps.filter(g => g[2] === side).sort((p, q) => p[0] - q[0]), [street.length, 0]]) {
        if (a - from > 4) {
          let start = from
          for (const p of sections) if (p.from >= start && p.to <= a) {
            if (start < p.from) verge(start, p.from, 1.6)
            verge(p.from, p.to, p.width ?? 1.15, p.points)
            start = p.to
          }
          if (start < a) verge(start, a, 1.6)
          edge(street.beside(from, a, 0), side)
        }
        from = b
      }
    }
    return true
  }
  if (same(line, lane)) {
    strip(gravel, line, 5.6, .07, 0xc7a28f)
    strip(asphalt, [line[0], ...coop.beside(4, 62, .2, 4)], 5.2, .083, 0xa59d94)
    return true
  }
  if (same(line, sideRoad)) { strip(gravel, line, 5, .066, 0xbfa592); return true }
  if (same(line, villageTrack)) { strip(gravel, joined(line, [tracks[2].points[0]]), 3.8, .07, 0xc3a897); return true }
  return crossingWays.some(([x, z]) => line[0][0] === x && line[0][1] === z)
}

export function shkolnayaStreet(kit) {
  const { H, V, frame, rod, cable, solid, tops, strip, gravel, asphalt, roads, plants, petals, garageBatches, roadLookup, boulder } = kit
  let seed = 60911
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { stone, at, quad, house, fence, bed, finish } = village(kit, rand), { metal } = garageBatches
  const { wire } = roadFurniture({ H, V, frame, rod, cable, solid, plants }, east.spot)

  let hut
  for (const h of houses) {
    // The two sheds below the western gardens stand across a slope. Their doors start
    // at the ground on that side, well below the floor level at the uphill corner.
    if (h.id === 4 || h.id === 7) {
      const side = h.id === 4 ? 'left' : 'front'
      const built = house({ ...h, [side]: [] })
      shedDoors(h, side, built.sides[side][0])
      if (h.id === 7) roofPatches(h, frame(h.x, built.base, h.z, h.a))
    } else {
      const built = house(h)
      if (h.id === 1) hut = [h, built.sides.front[0]]
    }
  }
  porchOfHut(...hut)

  // The open porch of the low log hut, seen from the bus stop. Keep the hewn beam
  // under the falling roof, and the feet of the two posts on the sloping ground.
  function porchOfHut({ w, d, eave, rise, trim, front }, { local, on, box }) {
    const out = .32, beam = eave - rise * (out + .065) / (d / 2) - .07
    box(0, beam - .055, out, w + .14, .11, .13, trim)
    for (const k of [-1, 1]) {
      const u = k * (w / 2 - .08), y = beam - .11
      rod(on(u, -.08, out), local(u, y, out), .065, 0x7d6549)
      rod(local(u, y - .39, out), local(u - k * .38, y, out), .045, trim)
      box(u, y - .035, out, .21, .07, .155, 0x826e55)
    }
    // A single worn tread under the low door.
    const [[door, width, sill]] = front, tread = sill - .18
    box(door, tread - .22, .21, width + .22, .39, .37, 0x706251)
    box(door, tread, .21, width + .26, .055, .39, 0x96846a)

    // Stack the split logs on two bearers inside the porch, clear of the opening.
    const wood = [0xb89c70, 0x8f7450, 0xa88b60], left = -w / 2 + .44
    for (const v of [.17, .33]) rod(on(left - .08, .045, v), on(left + 1.66, .045, v), .057, trim)
    for (let row = 0; row < 5; row++) for (let i = 0; i < 9; i++) {
      const u = left + i * .187 + .0935 * (row % 2), y = .193 + .162 * row
      rod(on(u, y, .365 + .03 * sin(4 * i + row)), on(u, y, .10), .094, wood[floor(3 * rand())])
    }
  }

  // The grey-green pair under the brown gable and the two dark plank openings in
  // the black shed. Sill levels, timber frames and ironwork are estimates.
  function shedDoors(h, side, f) {
    for (const [u, width, bottom, top, kind] of h[side]) {
      const green = kind === 'green', paired = !green && width > 1.2
      const l = u - width / 2, r = u + width / 2, height = top - bottom
      const ground = [l, r].map(x => f.on(x, 0, .18).y - f.local(x, 0, 0).y)
      const sill = max(...ground) + .13, head = sill + height, foot = min(...ground) - .16
      f.box(u, (sill + foot) / 2 - .025, .15, width + .22, sill - foot - .05, .32, 0x716758)
      f.box(u, sill - .036, .16, width + .24, .072, .35, 0x93806b)
      for (const x of [l - .05, r + .05]) f.box(x, (sill + head) / 2, .075, .10, height, .16, h.trim)
      f.box(u, head + .06, .08, width + .25, .12, .17, h.trim)
      f.box(u, head + .13, .12, width + .34, .025, .245, green ? 0x666963 : 0x78533d)
      const paint = new T.Color(green ? 0x8a9a8e : 0x493c31).multiplyScalar(1.6)
      garageBatches.boards.face(quad(f, l, r, sill, head, .09), paint, [0, 0, width / 2.35, 0, width / 2.35, height / 3, 0, height / 3])
      const iron = green ? 0x494d48 : 0x352f29
      if (paired) f.box(u, (sill + head) / 2, .112, .064, height, .05, 0x655342)
      for (const k of paired ? [-1, 1] : [green && u > 0 ? 1 : -1]) {
        const hinge = u + k * width / 2, reach = paired ? .28 : width * .38
        for (const y of [sill + .29, head - .29]) {
          f.box(hinge - k * reach / 2, y, .108, reach, .054, .04, iron)
          rod(f.local(hinge, y - .071, .151), f.local(hinge, y + .071, .151), .025, iron)
        }
      }
      const catchX = paired ? u : u + (green && u > 0 ? -.4 : .4) * width
      f.box(catchX, sill + .89, .119, .26, .053, .062, iron)
      f.box(catchX + .05, sill + .86, .168, .055, .13, .04, 0x837465)
    }
  }

  // Short replacement sheets on the rusty roof below the garden. Fold the edges
  // down over the crests of the old corrugations, following the original pitch.
  function roofPatches({ eave, rise, d }, f) {
    const pitch = rise / (d / 2), scale = hypot(1, pitch)
    for (const [side, l, r, low, high, tint] of [[1, -2.55, -1.52, 2.04, .71, 0x89614b], [1, .38, 1.52, 1.85, .16, 0x9b8875], [-1, 1.41, 2.35, 2, .54, 0x804d35]]) {
      const sheet = lift => [[l, low], [r, low], [r, high], [l, high]].map(([u, v]) =>
        f.local(u, eave + rise - pitch * v + lift / scale, side * (v + lift * pitch / scale)))
      const lip = sheet(.055), hem = sheet(.006)
      metal.face(side > 0 ? lip : [lip[1], lip[0], lip[3], lip[2]], tint, [0, 0, 1, 0, 1, 1, 0, 1])
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        solid.face([lip[i], lip[j], hem[j], hem[i]], 0x62483b)
      }
    }
  }

  // ----- The unfinished house of pale blocks -----
  {
    const base = min(...shell.parts.flatMap(p => p.ring.map(q => H(...q)))) - .3, top = min(...shell.parts[0].ring.map(q => H(...q))) + shell.high
    for (const [n, { x, z, w, d, a }] of shell.parts.entries()) {
      const f = frame(x, 0, z, a), high = v => top + shell.fall * (.5 - v / d) - n * .5
      for (const [u, v, turn, long] of [[0, d / 2, 0, w], [0, -d / 2, PI, w], [-w / 2, 0, PI / 2, d], [w / 2, 0, -PI / 2, d]]) {
        const p = f.local(u, 0, v), s = frame(p.x, 0, p.z, a + turn)
        const rise = m => high(turn === 0 ? d / 2 : turn === PI ? -d / 2 : turn > 0 ? m : -m)
        // One unglazed opening in the eastern end in May 2025. Keep the block
        // courses level across it and return their cut ends into the reveal.
        const open = !n && turn === -PI / 2, left = -2.2, right = -1, sill = top - 1.75, head = top - .65
        const row = y => (y - sill) / 2.4
        for (let start = -long / 2; start < long / 2 - .01; start += 2.4) {
          const stop = min(long / 2, start + 2.4), cuts = [start, ...open ? [left, right].filter(m => m > start && m < stop) : [], stop]
          const across = m => (.004 + .992 * (m - start) / 2.4) / 3
          for (let i = 1; i < cuts.length; i++) {
            const l = cuts[i - 1], r = cuts[i], gap = open && l >= left && r <= right
            const span = (lo, a, b) => stone.face([s.local(l, lo, 0), s.local(r, lo, 0), s.local(r, b, 0), s.local(l, a, 0)], 0xffffff,
              [across(l), row(lo), across(r), row(lo), across(r), row(b), across(l), row(a)])
            if (gap) span(base, sill, sill)
            span(gap ? head : base, rise(l), rise(r))
          }
        }
        if (open) {
          // A block's thickness and the depth of the shadow inside are estimates.
          const lip = quad(s, left, right, sill, head), inner = quad(s, left, right, sill, head, -.3)
          const shadow = quad(s, left - .9, right + .9, base, top + .08, -1.6)
          for (let i = 0; i < 4; i++) {
            const j = (i + 1) % 4
            if (i % 2) stone.face([lip[i], inner[i], inner[j], lip[j]], 0xb1aca4, third(0, 0, .125, row(lip[i].y), row(lip[j].y)))
            else if (!i) solid.face([lip[i], lip[j], inner[j], inner[i]], 0xbeb9ad)
            solid.face([inner[i], inner[j], shadow[j], shadow[i]], 0x393833)
          }
          solid.face(shadow, 0x25282a)
          s.box((left + right) / 2, head + .1, -.14, right - left + .4, .2, .32, 0xa6a59f)
        }
      }
      const on = (u, v) => f.local(u * (w / 2 + .35), high(v * (d / 2 + .35)) + .08, v * (d / 2 + .35))
      garageBatches.cover(on(-1, 1), on(1, 1), on(-1, -1), 0x4a4a4c)
      const rim = [on(-1, 1), on(1, 1), on(1, -1), on(-1, -1)], below = rim.map(p => p.clone().setY(p.y - .1))
      solid.face(below, 0x5d5245)
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        solid.face([rim[i], rim[j], below[j], below[i]], 0x756c60)
      }
    }
    for (let i = 0; i < 26; i++) { const u = 3 * rand(), v = 3 * rand(), p = shell.parts[1].point(-4.6 + u, -3 + v); boulder(p[0], p[1], .3 + .2 * rand(), .2, 6 * rand(), 0xaaa9a2) }
  }

  for (const f of fences) fence(f)
  for (const [x, z] of gateposts) {
    const g = at(x, z, .14), y = 1.28
    for (const [u, v, turn] of [[0, .26, 0], [0, -.26, PI], [-.26, 0, PI / 2], [.26, 0, -PI / 2]]) { const c = g.local(u, 0, v); stone.face(quad(frame(c.x, c.y, c.z, .14 + turn), -.26, .26, -.3, y), 0xffffff, third(1, 0, .4, 0, .9)) }
    const rim = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => g.local(.34 * u, y, .34 * v)), peak = g.local(0, y + .26, 0)
    g.box(0, y, 0, .68, .05, .68, 0x8c5646)
    for (let c = 0; c < 4; c++) tops.face([rim[c], rim[(c + 1) % 4], peak], 0x9a5d4c, null, [0, 1, 2])
  }

  // ----- The bus stop, the bins and the low log footing -----
  for (const s of [platform, farPlatform]) {
    // The slab and its kerb follow the slope of the road.
    const { local } = at(s.x, s.z, s.a), half = s.d / 2
    const spot = (u, v, up) => { const p = local(u, 0, v); p.y = H(p.x, p.z) + up; return p }
    const wall = (u, v, a, b, low, high, colour) => solid.face([spot(u, v, low), spot(a, b, low), spot(a, b, high), spot(u, v, high)], colour)
    for (let u = -s.w / 2; u < s.w / 2 - .01; u += 1) {
      const r = u + 1
      tops.face([spot(u, half, .2), spot(r, half, .2), spot(r, -half, .2), spot(u, -half, .2)], 0x77767a)
      tops.face([spot(u, half + .16, .23), spot(r, half + .16, .23), spot(r, half, .23), spot(u, half, .23)], 0xb3aea4)
      wall(u, half + .16, r, half + .16, -.1, .23, r % 2 ? 0xa39e95 : 0x9c978e)
      wall(r, half, u, half, .19, .23, 0xa39e95)
      wall(r, -half, u, -half, -.1, .2, 0x6c6a69)
    }
    for (const k of [-1, 1]) {
      const u = k * s.w / 2
      wall(u, k * half, u, -k * half, -.1, .2, 0x6c6a69); wall(u, k > 0 ? half + .16 : half, u, k > 0 ? half : half + .16, -.1, .23, 0xa39e95)
    }
  }
  for (const s of [platform, farPlatform]) {
    const p = at(s.x, s.z, s.a).local(s.sign[0], 0, s.sign[1]), { box, local } = at(p.x, p.z, s.a + PI / 2)
    rod(local(0, -.2, 0), local(0, 3.5, 0), .038, 0x9aa1a5)
    box(0, 2.95, 0, .36, 1.08, .1, 0x9ca3a6)
    for (const k of [-1, 1]) {
      box(0, 2.95, k * .052, .32, 1.03, .006, 0x1f5fb4)
      box(0, 2.97, k * .056, .26, .38, .006, 0xf2f3f0)
      box(0, 3, k * .06, .19, .15, .006, 0x17191b)
      for (const v of [-.06, .06]) box(v, 2.915, k * .06, .04, .04, .006, 0x17191b)
      box(0, 3.02, k * .064, .15, .05, .004, 0xdfe6ea)
    }
  }
  {
    const { box, local } = at(shelter.x, shelter.z, shelter.a), { w, d } = shelter, green = 0x3f7a4c
    box(0, -.02, 0, w + .5, .26, d + .8, 0x9d988c)
    for (const u of [-w / 2, 0, w / 2]) for (const v of [-d / 2, d / 2]) rod(local(u, 0, v), local(u, 2 + .12 * (v < 0), v), .035, 0x3a5f45)
    for (const [p, q] of [[[-w / 2, -d / 2], [w / 2, -d / 2]], [[-w / 2, -d / 2], [-w / 2, d / 2]], [[w / 2, -d / 2], [w / 2, d / 2]]]) metal.face([local(p[0], .15, p[1]), local(q[0], .15, q[1]), local(q[0], 1.7, q[1]), local(p[0], 1.7, p[1])], green, [0, 0, 1.6, 0, 1.6, 1, 0, 1])
    garageBatches.cover(local(-w / 2 - .2, 1.96, d / 2 + .25), local(w / 2 + .2, 1.96, d / 2 + .25), local(-w / 2 - .2, 2.16, -d / 2 - .2), green)
    for (const u of [-1.2, .1, 1.4]) { box(u, .72, .05, 1.1, 1.05, .95, 0x4b8a58); box(u, 1.27, .05, 1.16, .07, 1.02, 0x2f5c3b); for (const v of [-.42, .42]) box(u + v, .16, .35, .1, .16, .1, 0x222422) }
  }
  {
    const { local } = at(footing.x, footing.z, footing.a), { w, d } = footing
    for (const y of [.12, .34]) {
      for (const v of [-1, 1]) rod(local(-w / 2 - .2, y, v * d / 2), local(w / 2 + .2, y, v * d / 2), .11, 0x9d8662)
      for (const u of [-1, 0, 1]) rod(local(u * w / 2, y + .1, -d / 2 - .2), local(u * w / 2, y + .1, d / 2 + .2), .11, 0x8f7955)
    }
  }

  // ----- Poles and wires -----
  const lit = new Set(lampPoles.map(([i, run]) => run + ':' + i))
  poleRuns.forEach((run, n) => {
    let last
    run.forEach(([x, z], i) => {
      const [a, b] = run[i + 1] ?? run[i - 1], turn = Math.atan2(b - z, a - x), pole = at(x, z, turn), high = 8.2 + .5 * sin(2.1 * i + n), lean = .14 * sin(3 * i + n), wood = [0x8f8168, 0x7f7565, 0x9a8a6b][(i + n) % 3]
      rod(pole.local(0, -.3, 0), pole.local(.1 * lean, 1.5, 0), .15, 0xb7b3a8)
      rod(pole.local(.03, .7, .1), pole.local(lean, high, 0), .11, wood)
      pole.box(lean, high - .4, 0, .09, .09, 1.2, 0x5f574d)
      const ends = [-.5, .5].map(v => { rod(pole.local(lean, high - .36, v), pole.local(lean, high - .18, v), .035, 0xc9ccc6); return pole.local(lean, high - .17, v) })
      if (last) { const flip = last[0].distanceTo(ends[0]) > last[0].distanceTo(ends[1]); wire(last[0], ends[+flip]); wire(last[1], ends[+!flip]) }
      last = ends
      if (lit.has(n + ':' + i)) { const side = n === 0 || n === 2 ? (n ? -1 : 1) : 1; pole.lamp([lean, high - 1, side * .1], [lean, high - .55, side * 2], .86) }
    })
  })
  {
    const { box } = at(...post, .6)
    box(0, 1.8, 0, .2, 4.2, .18, 0xa8a59c)
    const drop = (from, x, z, up) => wire(V(from[0], H(...from) + 7.9, from[1]), V(x, H(x, z) + up, z))
    drop(poleRuns[0][3], 186.4, 2694, 3.4); drop(poleRuns[3][3], -789.6, 2645.4, 3.2); drop(poleRuns[2][3], -808, 2784.4, 3)
  }
  {
    const { box } = at(notice.x, notice.z, notice.a)
    for (let i = 0; i < 8; i++) box(0, .1 + .24 * i, 0, .06, .24, .06, i % 2 ? 0xe9e8e1 : 0x25272a)
    box(0, 2.05, .04, .84, .56, .02, 0xe6e7e4)
    for (let i = 0; i < 6; i++) box(.02 * sin(5 * i), 2.24 - .075 * i, .052, .5 + .16 * abs(sin(3.1 * i + 1)), .022, .004, 0x6d747c)
  }
  for (const [x, z] of markers) { const { box } = at(x, z, .3); box(0, .35, 0, .11, 1.1, .07, 0xe9e8e1); box(0, .74, 0, .115, .16, .075, 0x2a2a2a); box(0, .74, .04, .05, .09, .01, 0xb8372c) }
  // The round plate that forbids overtaking hangs under the crossing sign, or alone.
  for (const [x, z, a, kind] of signs) if (kind === 'pass' || kind === 'crossing' && x > 0) {
    const { local } = at(x, z, a), high = kind === 'pass' ? 2.5 : 2.02
    if (kind === 'pass') rod(local(0, -.2, 0), local(0, 2.86, 0), .038, 0x9aa1a5)
    const disc = (r, depth, colour, u = 0, y = high) => solid.face(Array.from({ length: 20 }, (_, i) => local(u + r * cos(i * PI / 10), y + r * sin(i * PI / 10), depth)), colour, null, Array.from({ length: 18 }, (_, i) => [0, i + 1, i + 2]).flat())
    disc(.34, .07, 0xb93329); disc(.275, .074, 0xf0efe9)
    for (const [u, colour] of [[-.12, 0xb93329], [.12, 0x1c1d1e]]) solid.face([[-.08, -.06], [.08, -.06], [.08, .02], [.05, .08], [-.05, .08], [-.08, .02]].map(([p, q]) => local(u + p, high + q, .078)), colour, null, [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5])
  }

  {
    plants.posts?.push(snag.x, H(snag.x, snag.z) + snag.high, snag.z, .36)
    const { local } = at(snag.x, snag.z), bark = [0x6d5a4c, 0x7d6250, 0x8a6348], high = snag.high
    const bend = y => [.16 * sin(.5 * y), .1 * sin(.7 * y + 1)]
    for (let y = -.3; y < high; y += 1.1) { const t = min(high, y + 1.14), [u, v] = bend(y), [p, q] = bend(t); rod(local(u, y, v), local(p, t, q), .36 - .012 * y, bark[floor(y / 2.6) % 3] ?? bark[0]) }
    for (let i = 0; i < 9; i++) {
      const y = 3.1 + .48 * i, t = 2.4 * i, [u, v] = bend(y), long = 2.4 + 1.8 * abs(sin(2.3 * i)), way = [cos(t), sin(t)]
      let from = local(u, y, v)
      for (let k = 1; k <= 4; k++) { const to = local(u + way[0] * long * k / 4, y + .5 * sin(.9 * k) - .1 * k, v + way[1] * long * k / 4 + .12 * sin(3 * k + i)); rod(from, to, .1 - .019 * k, k < 3 ? 0xa46a45 : 0x93684c); from = to }
    }
  }

  // ----- Ground -----
  for (const { points, width, tone: tint } of yards) strip(gravel, points, width, .045, tint)
  for (const { points, width, tone: tint } of tracks) strip(gravel, points, width, .08, tint)
  for (const { line, s, long } of crossings) zebraBars({ s, long }, roadWidth / 2, { spot: line.spot, solid, H })
  for (const { line, s, side, long } of bays) {
    strip(gravel, line.beside(s - long / 2 - 5, s + long / 2 + 5, side * 4.4), 1.8, .05, 0xa58d80)
    const at = (u, v) => line.spot(s + u, side * v).slice(0, 2)
    for (let i = 0; i < 10; i++) {
      const [a, b] = [-long / 2 + long * i / 10, -long / 2 + long * (i + 1) / 10]
      paving(asphalt, (side > 0 ? [[a, 3.4], [a, i ? 6.2 : 4], [b, i < 9 ? 6.2 : 4], [b, 3.4]] : [[a, 3.4], [b, 3.4], [b, i < 9 ? 6.2 : 4], [a, i ? 6.2 : 4]]).map(([u, v]) => at(u, v)).map(([x, z]) => [x, z, x / 5.3, z / 5.3]), .094, new T.Color(0x747477).multiplyScalar(.96 + .08 * (i % 2)), H)
    }
    // The zigzag that keeps the bay free for the bus.
    const marks = Array.from({ length: 7 }, (_, i) => [-7.2 + 2.4 * i, i % 2 ? 5.7 : 4])
    for (const [p, q] of [...marks.slice(1).map((q, i) => [marks[i], q]), [[-7.2, 5.7], [7.2, 5.7]]]) {
      const run = hypot(q[0] - p[0], q[1] - p[1]), u = -(q[1] - p[1]) / run * .05, v = (q[0] - p[0]) / run * .05
      const quad = [[p[0] + u, p[1] + v], [q[0] + u, q[1] + v], [q[0] - u, q[1] - v], [p[0] - u, p[1] - v]]
      paving(roads, (side > 0 ? quad.reverse() : quad).map(([a, b]) => [...at(a, b), 0, 0]), .108, new T.Color(0xc79a34), H)
    }
  }
  // Mended patches in the asphalt.
  const patches = [[east, 88, -1.6, 2.4, 1], [east, 141, 1.4, 3.4, .8], [east, 158, -1.9, 1.7, .9], [east, 176, 1.8, 2.2, 1.2], [east, 232, -.6, 4.2, .7], [east, 268, 2, 2, .9], [west, 88, 1.7, 2.6, .9], [west, 112, -1.4, 3.6, .8], [west, 158, 1.5, 1.8, 1.1], [north, 40, -1.7, 3, .9], [north, 118, 1.6, 4.4, .8], [north, 214, -1.2, 2.4, 1.1], [north, 330, 1.8, 3.2, .9], [north, 452, -1.6, 2.8, 1]]
  for (const [line, s, off, long, wide] of patches) {
    const corners = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([u, v]) => { const [x, z] = line.spot(s + u * long, off + v * wide); return [x, z, x / 5.3, z / 5.3] })
    paving(asphalt, corners, .104, new T.Color(0x5e5c5a), H)
  }
  // Puddles in the ruts, each inside a rim of wet mud.
  for (const [line, s, off, long, wide] of [[tracks[0].points, 11, .75, 1.2, .3], [tracks[0].points, 13.4, -.75, .8, .24], [villageTrack, 31.4, .75, 1, .28], [lane, 100, -.75, 1.1, .3]]) {
    const { spot } = streetLine(line)
    blot(roads, [s, off, 1.2 * long, 1.35 * wide], .092, 0x84735f, { spot, H })
    rutPool(roads, [s, off, long, wide], .096, 0x5f574e, { spot, H, pools: kit.pools })
  }

  // ----- Gardens -----
  for (const b of beds) bed(b)
  {
    // Orange tulips inside a ring of stones on the lawn.
    const { x, z, r } = flowers
    for (let i = 0; i < 18; i++) boulder(x + r * cos(i * PI / 9), z + r * sin(i * PI / 9), .2 + .1 * rand(), .16 + .06 * rand(), 6 * rand(), [0xb3aca0, 0x9c948a, 0xc1b5a8][i % 3])
    for (let i = 0; i < 60; i++) {
      const u = x + .86 * r * sqrt((i + .5) / 60) * cos(2.4 * i), v = z + .86 * r * sqrt((i + .5) / 60) * sin(2.4 * i), y = H(u, v), up = .3 + .12 * rand(), s = .05
      petals.face([V(u - .007, y, v), V(u + .007, y, v), V(u, y + up, v)], 0x5d7a35, null, [0, 1, 2])
      for (const t of [0, 1.57]) petals.face([V(u - s * cos(t), y + up + .06, v - s * sin(t)), V(u, y + up - .02, v), V(u + s * cos(t), y + up + .06, v + s * sin(t)), V(u, y + up + .08, v)], [0xe2572a, 0xd9402a, 0xe88432][i % 3])
    }
    // Stones along the drive.
    const [a, b, c] = [[-810.4, 2758.4], [-806, 2767.4], [-802, 2773.4]]
    for (let i = 0; i < 46; i++) { const t = i / 23, [p, q] = t < 1 ? [a, b] : [b, c], k = t % 1; boulder(p[0] + (q[0] - p[0]) * k + 1.9 + .3 * rand(), p[1] + (q[1] - p[1]) * k - .5 + .3 * rand(), .2 + .16 * rand(), .16 + .1 * rand(), 6 * rand(), [0xaaa39a, 0x958f87, 0xb9aa9e][i % 3]) }
  }
  for (const [x, z, h, k] of [...maples, ...yardTrees, ...endTrees]) plants.trees.push([x, z, h, k])
  for (const tree of beltTrees) if (!onShkolnayaPlots(tree[0], tree[1]) && !onShkolnayaFloor(tree[0], tree[1], 1.4) && !roadLookup.blocked(tree[0], tree[1], null, 1.5)) plants.trees.push(tree)
  for (const [x, z, h] of maples) { const y = H(x, z); rod(V(x, y - .1, z), V(x, y + 1.15 + .15 * sin(x), z), .0235 * h, 0xdedbd1) }
  const free = (x, z, margin) => !roadLookup.blocked(x, z, null, margin) && !onShkolnayaFloor(x, z, margin)
  const bush = (x, z, h) => { if (free(x, z, .3 + .5 * h)) plants.shrubs.push(x, H(x, z) - .05 - .1 * h, z, h, 4 + floor(4 * rand()), rand(), rand(), rand()) }
  for (const [x, z, rx, rz, n, high] of [
    [200, 2700, 4, 3, 16, 2.4], [148, 2741, 7, 3, 26, 2.6], [141, 2731, 4, 4, 14, 2.4], [168, 2726, 4, 5, 20, 2.6], [191, 2690, 3, 7, 16, 1.6], [272, 2764, 5, 4, 20, 2.6], [262, 2750, 5, 3, 16, 1.8], [234, 2762, 3, 7, 18, 1.8], [247, 2784, 8, 4, 26, 2.2],
    [-820, 2763, 3, 4, 14, 2.6], [-801, 2766, 4, 4, 14, 1.8], [-826, 2738, 8, 3, 32, 2.8], [-798, 2740, 8, 4, 26, 2.2], [-795, 2652, 7, 1.4, 12, 1.1], [-774, 2645, 2, 7, 14, 1.8], [-808, 2650, 5, 7, 24, 2.4], [-776, 2792, 5, 5, 16, 2], [-826, 2796, 7, 3, 22, 2.4],
  ]) for (let i = 0; i < n; i++) { const t = 2.4 * i, q = sqrt((i + .5) / n); bush(x + rx * q * cos(t), z + rz * q * sin(t), high * (.45 + .55 * rand())) }
  // Mown and trodden grass in the yards, longer along the fences, with dandelions.
  for (const [x0, x1, z0, z1, n, flowersIn] of [[120, 206, 2656, 2748, 6200, 420], [206, 284, 2690, 2796, 5200, 380], [-836, -768, 2750, 2798, 4600, 900], [-822, -750, 2624, 2742, 6400, 620]]) for (let i = 0; i < n + flowersIn; i++) {
    const x = x0 + (x1 - x0) * rand(), z = z0 + (z1 - z0) * rand(), size = rand(), patch = sin(.23 * x + 1.2 * sin(.11 * z)) + cos(.19 * z)
    if (!free(x, z, .2)) continue
    if (i < n) plants.meadow.push(x, H(x, z) - .03, z, .1 + .13 * size + .07 * max(0, patch))
    else if (patch > -.4) dandelion(petals, x, H(x, z), z, i, .9 + .4 * size)
  }

  finish('shkolnaya')
}
