import * as T from 'three'
import { roadFurniture } from './roadFurniture.js'
import { dandelion } from './treePlacement.js'
import { wornTar } from './southRoadPlan.js'
import { onCorner } from './tsentralnayaPlan.js'
import {
  beds, blocks, bushes, canopy, climbers, dirtLane, fences, frames, fridge, heaps, homes, kerbs, lanes, manholes, middleStreet, onMiddleFloor, onMiddlePlots, pads, pavedLane, pillars, planks,
  sheds, sign, slabs, street, tarpaulins, thicket, trees, tunnels, tyres, unfinished, wickets, wings,
} from './tsentralnayaHomesPlan.js'
import { village } from './villageHouses.js'

const { PI, abs, atan2, cos, floor, hypot, max, sin, sqrt } = Math
const same = (line, other) => line.length === other.length && line[0][0] === other[0][0] && line[0][1] === other[0][1]

// Worn smooth asphalt about four metres wide, with sandy margins where cars pass each other.
const sand = new T.Color(1.6, 1.74, 1.66), dust = new T.Color(1.06, 1.16, 1.36)
export function middleRoad(line, { strip, northRoad, gravel }) {
  if (same(line, pavedLane)) {
    strip(gravel, line, 4.7, .06, sand, 5.2)
    strip(northRoad, line, 3.7, .08, wornTar, 6.4)
    return true
  }
  if (same(line, dirtLane)) { strip(gravel, line, 4.3, .066, dust, 5.2); return true }
  return false
}
// The street itself, up to the place where the gravel road takes over.
export function middlePaving(line, { strip, northRoad, gravel }) {
  if (!same(line.slice(0, 2), middleStreet.slice(0, 2))) return false
  strip(gravel, line, 5.7, .062, sand, 5.2)
  strip(northRoad, line, 4.4, .086, wornTar, 6.4)
  return true
}

export function tsentralnayaHomes(kit) {
  const { H, V, frame, rod, cable, solid, tops, strip, gravel, plants, petals, roadLookup, garageBatches } = kit
  let seed = 73529
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { coat, mason, at, tone, quad, wall, house, lean, fence, bed, finish } = village(kit, rand)
  const { wire } = roadFurniture({ H, V, frame, rod, cable, solid, plants }, street.spot)
  const { boards } = garageBatches
  const built = Object.fromEntries(Object.entries(homes).map(([name, h]) => [name, house(h)]))
  for (const wing of wings) lean(built[wing.of], wing)
  // The little green porch on the brick end of No. 7. Keep the hardware
  // on the boarded leaf and the weather rails clear of the glazing.
  {
    const { from, to, out, front, trim } = wings.find(w => w.of === 'seven' && w.side === 'right')
    const [{ box }] = built.seven.sides.right
    for (const [offset, width, sill, head, kind] of front) {
      const u = (from + to) / 2 + offset
      box(u, head + .104, out + .084, width + .29, .052, .196, 0x556255)
      if (kind === 'green') {
        for (const y of [sill + .32, head - .32]) {
          box(u, y, out + .077, width - .025, .122, .046, trim)
          box(u - width / 2, y, out + .092, .044, .155, .087, 0x3c403b)
          box(u - width / 2 + .118, y, out + .106, .235, .045, .022, 0x51544e)
        }
        box(u, sill - .016, out + .11, width + .16, .041, .203, 0x84786c)
      } else {
        for (const side of [-1, 1]) box(u + side * width / 2, (sill + head) / 2, out + .06, .078, head - sill + .19, .078, trim)
        box(u, sill - .063, out + .14, width + .26, .054, .119, 0x9a9a92)
      }
    }
  }
  for (const s of sheds) house(s)
  for (const f of fences) fence(f)
  for (const b of beds) bed(b)

  // ----- Block garages with flat felt roofs -----
  for (const { ring, x, z, w, d, a, high, tint, roof, doors } of blocks) {
    const ground = ring.map(p => H(...p)), base = max(...ground) + .02, low = Math.min(...ground), f = frame(x, base, z, a)
    const face = (u, v, turn, level = base) => { const p = f.local(u, 0, v); return frame(p.x, level, p.z, a + turn) }
    for (const [g, long] of [[face(0, d / 2, 0), w], [face(0, -d / 2, PI), w], [face(-w / 2, 0, PI / 2), d], [face(w / 2, 0, -PI / 2), d]]) {
      const from = low - base - .3
      coat.face([g.local(-long / 2, from, 0), g.local(long / 2, from, 0), g.local(long / 2, high, 0), g.local(-long / 2, high, 0)], tint, mason('brick', [[-long / 2, from], [long / 2, from], [long / 2, high], [-long / 2, high]], from))
    }
    tops.face([[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([u, v]) => f.local(u * (w / 2 + .3), high + .19, v * (d / 2 + .3))), roof)
    f.box(0, high + .09, 0, w + .6, .18, d + .6, 0x4b4641)
    // Felt laps run front to back. The narrow folded lip lies over the slab edge.
    const rolls = Math.round((w + .6) / .94)
    for (let i = 1; i < rolls; i++) {
      const u = (w + .6) * (i / rolls - .5)
      solid.face([[-.015, 1], [.015, 1], [.015, -1], [-.015, -1]].map(([du, k]) => f.local(u + du, high + .203, k * (d / 2 + .3))), tone(roof, .65))
    }
    for (const k of [-1, 1]) f.box(0, high + .155, k * (d / 2 + .30), w + .62, .08, .025, 0x645e55)
    for (const [u, wide, tall, colour] of doors) {
      // The uphill corner can be a metre above the gates. Set each pair on
      // its own sill at the high jamb and carry the concrete down to the lane.
      const half = wide / 2, foot = i => {
        const p = f.local(u + i * half, 0, d / 2 + .1)
        return H(p.x, p.z)
      }
      const heights = [-1, -.5, 0, .5, 1].map(foot), level = max(...heights) + .04
      const g = face(u, d / 2 + .03, 0, level), drop = level - Math.min(...heights) + .16
      g.box(0, -drop / 2, .035, wide + .21, drop, .18, 0x918a7f)
      g.box(0, tall + .12, -.035, wide + .42, .16, .16, 0xaaa699)
      g.box(0, tall / 2, 0, wide + .16, tall + .1, .07, 0x4c453c)
      // Two plank leaves with separate battens and ironwork. Fittings are estimates.
      for (const k of [-1, 1]) {
        const [l, r] = k < 0 ? [-half, -.014] : [.014, half], span = Math.round((r - l) / .145) / 16, start = k < 0 ? 0 : .5
        boards.face(quad(g, l, r, .02, tall, .05), tone(colour, 1.6), [start, 0, start + span, 0, start + span, .84, start, .84])
        for (const y of [.35, tall - .35]) {
          g.box((l + r) / 2, y, .064, r - l - .04, .09, .04, 0x5b5148)
          g.box(k * (half - .14), y, .09, .32, .055, .018, 0x3f3a36)
          const pin = dy => g.local(k * (half + .02), y + dy, .09)
          rod(pin(-.082), pin(.082), .026, 0x55473e)
        }
        g.box(k * .085, .94, .065, .13, .13, .03, 0x493e36)
        g.box(k * .052, .94, .103, .024, .056, .06, 0x322f2b)
      }
      g.box(0, .9, .137, .115, .113, .048, 0x564d43)
    }
  }

  // ----- The unfinished garage: poured walls with the marks of the boards, rusty frames, planks on end -----
  {
    const { ring, x, z, w, d, a, high } = unfinished, base = max(H(...ring[1]), H(...ring[2])) + .02, { local, box, laid } = frame(x, base, z, a)
    const grey = [0xb7ac97, 0xaea38f, 0xc0b5a1], cast = grey.map(c => tone(c, 1.9).multiply(new T.Color(.98, .97, 1.3)))
    // Each lift of concrete is one board high, and shows the grain of the boards.
    const pour = (l, r, v, deep, top) => {
      box((l + r) / 2, top / 2 - .25, v, r - l - .02, top + .5, deep - .02, grey[floor(3 * abs(l)) % 3])
      for (const e of [-1, 1]) {
        const g = [[l, v + e * (deep / 2 + .012)], [r, v + e * (deep / 2 + .012)]], h = [[l - .012, v - deep / 2], [l - .012, v + deep / 2]], m = [[r + .012, v + deep / 2], [r + .012, v - deep / 2]]
        const side = ([[u, w], [U, W]]) => { const long = hypot(U - u, W - w), n = max(1, Math.round((top + .5) / .32)); for (let k = 0; k < n; k++) { const lo = -.5 + (top + .5) * k / n, hi = -.5 + (top + .5) * (k + 1) / n, s = .17 * ((k * 5 + floor(7 * abs(u + w))) % 6); boards.face([local(u, lo, w), local(U, lo, W), local(U, hi, W), local(u, hi, w)], cast[(k + floor(3 * abs(u))) % 3], [s, 0, s, long / 3, s + .13, long / 3, s + .13, 0]) } }
        side(e > 0 ? g : g.reverse()); side(e > 0 ? h : m)
      }
    }
    pour(-w / 2, -w / 2 + .9, d / 2 - .2, .4, 2.05); pour(-1.55, .5, d / 2 - .2, .4, 2.45); pour(w / 2 - 1.15, w / 2, d / 2 - .2, .4, 2.3)
    pour(-w / 2, w / 2, -d / 2 + .15, .3, 1.45)
    for (const k of [-1, 1]) for (let v = -d / 2 + .5; v < d / 2 - .5; v += .7) pour(k * (w / 2 - .15) - .15, k * (w / 2 - .15) + .15, v + .35, .7, 1.5 + (v > 0 ? .3 : 0))
    // White blocks on the back wall, not yet plastered.
    for (let row = 0; row < 2; row++) for (let u = -w / 2 + .32 + .15 * row; u < w / 2 - .3; u += .62) if (row === 0 || rand() < .6) box(u, 1.6 + .3 * row, -d / 2 + .15, .59, .28, .29, [0xcfccc3, 0xc3c0b6, 0xd8d5cd][floor(3 * rand())])
    const rust = 0x6f3f2b
    for (const [l, r, top] of [[-w / 2 + .95, -1.6, 2.65], [.55, w / 2 - 1.2, 3.1]]) {
      for (const u of [l, r]) box(u, top / 2 - .1, d / 2 + .04, .12, top + .2, .12, rust)
      box((l + r) / 2, top, d / 2 + .04, r - l + .12, .12, .12, rust)
      box((l + r) / 2, .02, d / 2 + .04, r - l, .08, .1, rust)
    }
    // Planks and props that held the moulds.
    for (let i = 0; i < 26; i++) {
      const back = i < 12, u = back ? -w / 2 + .5 + (w - 1) * i / 11 : (i % 2 ? -1 : 1) * (i < 19 ? w / 2 - .55 - .2 * rand() : 1.5 + .5 * rand()), v = back ? -d / 2 + .42 : d / 2 - .55 - (i < 19 ? 4.6 : .3) * rand(), top = 2.5 + 1 * rand(), lean = .12 * (rand() - .5)
      rod(local(u, -.1, v), local(u + lean, top, v + lean), .05, [0x8f897d, 0x7f786c, 0x9a9488][i % 3])
    }
    for (const [y, v] of [[1.72, -d / 2 + .5], [1.3, 0]]) rod(local(-w / 2 + .3, y, v), local(w / 2 - .3, y, v), .055, 0x86807a)
    // Broken blocks and a few pallets on the floor.
    for (let i = 0; i < 34; i++) { const u = (rand() - .5) * (w - 1.6), v = (rand() - .5) * (d - 2); laid(u, .05 * rand(), v, .2 + .3 * rand(), .16, .18 + .2 * rand(), [0x9b978e, 0xaaa69c, 0x87837a][i % 3]) }
    for (let i = 0; i < 4; i++) {
      for (let k = 0; k < 6; k++) laid(2.2 + .05 * i, .16 + .15 * i, -1 + .2 * k, 1.2, .03, .13, 0x8a8172)
      for (const k of [-.5, .5]) laid(2.2 + .05 * i + k, .085 + .15 * i, -.5, .1, .12, 1.13, 0x776e60)
    }
  }

  // ----- Heaps of sand and gravel -----
  for (const [x, z, long, wide, high, kind] of heaps) {
    const colour = kind === 'sand' ? new T.Color(.62, .52, .4) : new T.Color(.42, .47, .53)
    const f = at(x, z, street.spot(314)[2]), n = 14, rows = [[1.1, -.06], [.86, .22], [.6, .56], [.34, .84], [.07, 1]]
    const p = (j, i) => { const [k, y] = rows[j], t = 2 * PI * i / n, bump = 1 + .1 * sin(3 * t + 4 * j + x) + .06 * sin(5 * t), q = f.local(long * k * bump * cos(t), 0, wide * k * bump * sin(t)); return V(q.x, H(q.x, q.z) + high * y * (1 + .08 * sin(2 * t + j)), q.z) }
    for (let j = 1; j < rows.length; j++) for (let i = 0; i < n; i++) { const four = [p(j - 1, i + 1), p(j - 1, i), p(j, i), p(j, i + 1)]; gravel.face(four, colour.clone().multiplyScalar(.95 + .04 * ((3 * i + 5 * j) % 4)), four.flatMap(q => [q.x / 3.4, q.z / 3.4])) }
    for (let i = 0; i < 20; i++) { const t = 7 * rand(), k = 1 + .3 * rand(), q = f.local(long * k * cos(t), 0, wide * k * sin(t)); if (free(q.x, q.z, .1)) plants.meadow.push(q.x, H(q.x, q.z) - .03, q.z, .18 + .2 * rand()) }
  }

  // ----- Plastic on hoops, a low white frame, and the slate canopy of No. 7 -----
  for (const { x, z, w, d, a, high } of tunnels) {
    const { local, on } = at(x, z, a), n = 7, bows = 7, arch = k => { const t = PI * k / n; return [-d / 2 * cos(t), -.15 + (high + .15) * sin(t) ** .7] }
    const p = (u, k) => { const [v, y] = arch(k); return (k % n ? local : on)(u, y, v) }
    for (let i = 0; i <= bows; i++) for (let k = 0; k < n; k++) {
      const u = -w / 2 + w * i / bows
      rod(p(u, k), p(u, k + 1), .02, 0x9a9d98)
      if (i < bows) tops.face([p(u, k), p(u, k + 1), p(u + w / bows, k + 1), p(u + w / bows, k)].reverse(), [0xd3dcd8, 0xc6d1ce, 0xdbe2dd][(i + 2 * k) % 3])
    }
    for (const k of [-1, 1]) {
      const rim = Array.from({ length: n + 1 }, (_, i) => p(k * w / 2, k > 0 ? n - i : i))
      solid.face(rim, 0xcbd4d0, null, Array.from({ length: n - 1 }, (_, i) => [0, i + 1, i + 2]).flat())
      solid.face([[-.42, .02], [.42, .02], [.42, 1.65], [-.42, 1.65]].map(([v, y]) => (y < 1 ? on : local)(k * (w / 2 + .03), y, -k * v)), 0x9aa5a2)
    }
  }
  for (const { x, z, w, d, a, high } of frames) {
    const { local, on, box } = at(x, z, a)
    for (const u of [-w / 2, -w / 6, w / 6, w / 2]) for (const v of [-d / 2, d / 2]) rod(on(u, -.1, v), local(u, high, v), .03, 0xe6e4db)
    for (const y of [.12, high]) { for (const v of [-d / 2, d / 2]) rod(local(-w / 2, y, v), local(w / 2, y, v), .03, 0xe6e4db); for (const u of [-w / 2, w / 2]) rod(local(u, y, -d / 2), local(u, y, d / 2), .03, 0xe6e4db) }
    box(0, high * .275 - .15, 0, w - .1, high * .55 + .3, d - .1, 0x6f6a58)
  }
  {
    const { w, d, a, high, low, x, z } = canopy
    // The ground falls nearly half a metre across the six posts. Keep the
    // opening at full height at its uphill corner and bury each foot.
    const datum = max(...canopy.ring.map(p => H(...p))) + .114
    const { local, box, on: ground } = frame(x, datum, z, a)
    const on = (u, v, y) => local(u * (w / 2 + .15), y, v * (d / 2 + .2))
    for (const [v, y] of [[-1, high], [1, low]]) {
      box(0, y - .052, v * d / 2, w + .19, .123, .102, 0x70543d)
      box(0, y, v * (d / 2 + .202), w + .32, .101, .053, 0x81766c)
      for (const u of [-w / 2, 0, w / 2]) {
        rod(ground(u, -.12, v * d / 2), local(u, y, v * d / 2), .06, 0x6a5c4c)
        if (v === -1 && u) rod(local(u, y - .63, -d / 2), local(u * .76, y - .064, -d / 2), .046, 0x7b5e40)
      }
    }
    garageBatches.cover(on(-1, 1, low + .05), on(1, 1, low + .05), on(-1, -1, high + .05), tone(0xa9a69e, 1.9))
    solid.face([on(-1, 1, low), on(1, 1, low), on(1, -1, high), on(-1, -1, high)], 0x4e443a)
    // The short stack rests on runners. A half-log offset cradles each
    // row in the one below, leaving the front of the shelter open.
    const wood = -w / 2 + .46, bed = H(...canopy.point(wood, -d / 2 + .72)) - datum + .107
    for (const v of [.34, .72]) box(wood + .91, bed - .15, v - d / 2, 2.12, .3, .112, 0x624831)
    for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) {
      const u = wood + .214 * i + .107 * (row % 2), y = bed + .106 + .185 * row
      rod(local(u, y, -d / 2 + .225), local(u, y, -d / 2 + .846 + .041 * sin(i * 3 + row)), .107, [0x8b7655, 0x77583a, 0xa98a5e][floor(3 * rand())])
    }
  }

  // ----- Gates, kerbs and small things -----
  for (const [x, z] of pillars) {
    const { box, local } = at(x, z, lanes.paved.spot(26)[2])
    for (let row = 0; row < 5; row++) for (let i = 0; i < 2; i++) box((i - .5) * .27 + (row % 2 ? .02 : -.02), .12 + .27 * row, 0, .26, .26, .52 + .03 * (row % 2), [0x9a9189, 0xb0a398, 0x857f79, 0xa3968c][floor(4 * rand())])
    const cap = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => local(.34 * u, 1.36, .34 * v)), peak = local(0, 1.6, 0)
    box(0, 1.33, 0, .68, .07, .68, 0xb5b2aa)
    for (let i = 0; i < 4; i++) tops.face([cap[(i + 1) % 4], cap[i], peak], 0xa9a69e, null, [0, 1, 2])
  }
  for (const { p: [x, z], a, wide, high, tone: tint, roof } of wickets) {
    const g = at(x, z, a), { box, local } = g
    for (const k of [-1, 1]) box(k * (wide / 2 + .04), high / 2, 0, .09, high + .1, .09, 0x5d574d)
    boards.face(quad(g, -wide / 2, wide / 2, .06, high - .04, 0), tone(tint, 1.6), [0, 0, wide / 2.35, 0, wide / 2.35, high / 3, 0, high / 3])
    for (const v of [-.03, .03]) for (const y of [.35, high - .3]) box(0, y, v, wide - .04, .08, .03, tone(tint, .8))
    if (!roof) continue
    for (const k of [-1, 1]) rod(local(k * (wide / 2 + .04), high, 0), local(k * (wide / 2 + .04), high + .42, 0), .045, 0x5d574d)
    for (const k of [-1, 1]) garageBatches.cover(local(-k * (wide / 2 + .35), high + .22, k * .62), local(k * (wide / 2 + .35), high + .22, k * .62), local(-k * (wide / 2 + .35), high + .58, 0), tone(0x8d979c, 1.9))
  }
  for (const [[x, z], [X, Z]] of kerbs) {
    const long = hypot(X - x, Z - z), n = Math.round(long / 1.8), a = atan2(Z - z, X - x)
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, u = x + (X - x) * t, v = z + (Z - z) * t; frame(u, H(u, v), v, a + .01 * (rand() - .5)).box(0, .04, 0, long / n - .03, .34, .2, [0xaaa69b, 0x9d998e, 0xb4b0a5][i % 3]) }
  }
  for (const [x, z] of tyres) for (const y of [.11, .33]) {
    const { local } = at(x + .02 * y, z), n = 12
    for (let i = 0; i < n; i++) { const [p, q] = [i, i + 1].map(k => local(.27 * cos(2 * PI * k / n), y, .27 * sin(2 * PI * k / n))); rod(p, q, .1, [0x2a2a2b, 0x323233][i % 2]) }
  }
  for (const [x, z] of manholes) { const { local } = at(x, z); rod(local(0, -.3, 0), local(0, .16, 0), .52, 0xa19d93); rod(local(0, .16, 0), local(0, .2, 0), .36, 0x5d574f) }
  for (const [x, z, a, long, wide] of slabs) at(x, z, a).box(0, .05, 0, long, .16, wide, 0xaca89d)
  for (const [x, z, r, high] of tarpaulins) {
    const f = at(x, z, r), n = 16, wave = Array.from({ length: 200 }, rand), p = (k, i, y) => { const t = 2 * PI * i / n, j = i % n + n * floor(9 * k), long = r * k * (.8 + .4 * wave[j % 200]), q = f.local(long * cos(t), 0, .7 * long * sin(t)); return V(q.x, H(q.x, q.z) + high * y * (.45 + 1.1 * wave[(j + 41) % 200]), q.z) }
    for (const [k, y, l, Y] of [[1, .02, .86, .42], [.86, .42, .62, .66], [.62, .66, .36, .7], [.36, .7, .03, .82]]) for (let i = 0; i < n; i++) tops.face([p(k, i + 1, y), p(k, i, y), p(l, i, Y), p(l, i + 1, Y)], [0xdcdcd6, 0xcfd0cb, 0xe6e6e1, 0xc4c5c0][(3 * i + floor(9 * k)) % 4])
  }
  for (const [x, z, a, long] of planks) { const { box } = at(x, z, a); for (let i = 0; i < 7; i++) box(.3 * (rand() - .5), .06 + .06 * (i % 3), -.36 + .12 * i, long * (.8 + .3 * rand()), .05, .13, [0x8d877b, 0x7d766a, 0x9b9589][i % 3]) }
  { const [x, z] = fridge, { box } = at(x, z, homes.seven.a); box(0, .72, 0, .6, 1.42, .58, 0xe4e4de); box(-.31, .72, .05, .02, .3, .03, 0x9a9a95) }
  { const [x, z] = sign, { box, local } = at(x, z, street.spot(311)[2] - PI / 2); rod(local(0, 0, 0), local(0, 1, 0), .025, 0x8c6a56); box(0, .98, .03, .3, .22, .02, 0xd9d6cc) }

  // ----- Wires from the poles down to the gables -----
  for (const [[x, z], name, k] of [[[-97.2, -358], 'seven', 1], [[-97.2, -358], 'fiveNorth', -1], [[-117.4, -384.2], 'seven', -1], [[-117.4, -384.2], 'fourteen', -1], [[-121.6, -412.6], 'nineSouth', 1], [[-97.2, -358], 'ten', -1]]) {
    const h = homes[name], [u, v] = h.point(k * (h.w / 2 + .1), 0)
    wire(V(x, H(x, z) + 7, z), V(u, built[name].base + h.eave + h.rise * .7, v))
  }

  // ----- Ground, trees and grass -----
  for (const { points, width } of pads) strip(gravel, points, width, .056, sand)
  for (const tree of [...trees, ...thicket]) plants.trees.push(tree)
  function free(x, z, margin) { return !roadLookup.blocked(x, z, null, margin) && !onMiddleFloor(x, z, margin) }
  for (const [x, z, h] of bushes) if (free(x, z, .2 + .3 * h)) plants.shrubs.push(x, H(x, z) - .05 - .08 * h, z, h, 4 + floor(4 * rand()), rand(), rand(), rand())
  for (const [x, z, h] of climbers) plants.shrubs.push(x, H(x, z) - .1, z, h, 5, rand(), rand(), rand())
  const tuft = (x, z, i, tall = 0) => {
    if (!onMiddlePlots(x, z) || !free(x, z, .12)) return
    const size = rand(), kind = rand(), patch = sin(.19 * x + 1.3 * sin(.11 * z)) + cos(.16 * z + 1)
    if (kind > .985) dandelion(petals, x, H(x, z), z, i, .9 + .4 * size)
    else if (kind > .965 && patch > .2) plants.flowers.push(x, H(x, z) - .03, z, .4 + .4 * size)
    else plants.meadow.push(x, H(x, z) - .03, z, .12 + .18 * size + .14 * max(0, patch) * size + tall)
  }
  const { length } = street
  for (let i = 0; i < 4400; i++) { const [x, z] = street.spot(187 + 160 * rand(), -36 + 69 * rand()); tuft(x, z, i) }
  // The verges are cut once or twice a summer. By September the grass there is knee high.
  for (let s = 100, i = 0; s < Math.min(length, 347); s += .055) {
    const k = i++ % 2 ? 1 : -1, off = k * (2.75 + 3.6 * rand() ** 1.4), [x, z] = street.spot(s, off)
    if (s > 187) tuft(x, z, i, .12)
    else if (!onCorner(x, z, .15) && free(x, z, .1)) plants.meadow.push(x, H(x, z) - .03, z, .14 + .3 * rand())
  }
  for (const [name, from, to] of [['paved', 3, 58], ['dirt', 4, 66]]) for (let s = from, i = 0; s < to; s += .075) { const [x, z] = lanes[name].spot(s, (i++ % 2 ? 1 : -1) * (2.2 + 2.2 * rand())); tuft(x, z, i, .08) }
  finish('tsentralnaya homes')
}
