import { Color, ShapeUtils, Vector2 } from 'three'
import { paving } from './paving.js'

// Things that stand along the measured streets. Each street has its own `spot`, which turns
// metres along and beside it into a place on the map.
export function roadFurniture({ H, V, frame, rod, cable, solid, plants }, spot) {
  const ground = (s, off) => {
    const [x, z, angle] = spot(s, off)
    return [x, H(x, z), z, angle]
  }

  // Galvanised panels: a square capped post, two rails, a thin middle bar and a cross with
  // a round boss on either side of it.
  function railing({ from, to, off, panel = 2 }) {
    const zinc = 0xa7adac, shade = 0x8e9594
    const count = Math.round((to - from) / panel)
    const stand = (s, h) => { const [x, y, z] = ground(s, off); return V(x, y + h, z) }
    for (let i = 0; i <= count; i++) {
      const s = from + i * panel, post = frame(...ground(s, off))
      post.box(0, .48, 0, .062, 1.08, .062, zinc)
      post.box(0, 1.035, 0, .082, .03, .082, shade)
      if (i === count) break
      const e = s + panel, mid = s + panel / 2
      rod(stand(s, .955), stand(e, .955), .02, zinc)
      rod(stand(s, .16), stand(e, .16), .017, zinc)
      rod(stand(mid, .16), stand(mid, .955), .012, shade)
      for (const [a, b] of [[s + .04, mid], [mid, e - .04]]) {
        rod(stand(a, .17), stand(b, .945), .009, shade)
        rod(stand(b, .17), stand(a, .945), .009, shade)
        const { local } = frame(...ground((a + b) / 2, off))
        rod(local(0, .557, -.017), local(0, .557, .017), .041, zinc)
      }
    }
  }

  // Rubber speed bump: half-metre blocks with yellow tiles on both slopes.
  function speedBump({ s, wide, deep, high }) {
    const [bx, bz, turn] = spot(s, 0), across = frame(bx, 0, bz, turn)
    const hump = (u, v, h) => { const p = across.local(u, 0, v); p.y = H(p.x, p.z) + .088 + h; return p }
    for (let i = 0; i < 11; i++) {
      const l = -wide / 2 + wide * i / 11, r = l + wide / 11 - .012, tone = i % 2 ? 0x2d2d2c : 0x333332
      // Close the rubber blocks down to the asphalt, including the
      // narrow joints where one can see through from the pavement.
      for (const v of [l, r]) {
        const end = [[-deep / 2, -.045], [-deep / 2, 0], [-.14, high],
          [.14, high], [deep / 2, 0], [deep / 2, -.045]].map(([u, y]) => hump(u, v, y))
        solid.face(v === l ? end : end.reverse(), 0x282724, null, [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5])
      }
      for (const side of [-1, 1]) {
        const toe = side * deep / 2
        solid.face([hump(toe, l, -.045), hump(toe, r, -.045), hump(toe, r, 0), hump(toe, l, 0)], tone)
        const slope = [[toe, 0], [side * .14, high]]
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
      for (const v of [l + .07, r - .07]) {
        const head = (u, d) => hump(u, v + d, high + .003)
        solid.face([head(-.022, -.022), head(-.022, .022), head(.022, .022), head(.022, -.022)], 0x67645c)
      }
    }
  }

  // Timber on whitewashed concrete stubs, with a black band above the lime, a long arm over
  // the road and two sagging wires from one pole to the next.
  function timberLamps(lamps, timber) {
    let last
    for (const [s, off, lean] of lamps) {
      const site = frame(...ground(s, off)), { local, box } = site
      rod(local(0, -.3, 0), local(1.2 * lean, 1.18, 0), .152, 0xd9d6cc)
      rod(local(1.15 * lean, 1.14, 0), local(1.3 * lean, 1.28, 0), .155, 0x2e2c2a)
      rod(local(.6 * lean, .6, .1), local(8.1 * lean, 8.05, .02), .108, timber(s, off))
      box(7.2 * lean, 7.22, 0, 1.18, .085, .085, 0x6d655b)
      for (const u of [-.46, .46]) rod(local(7.2 * lean + u, 7.25, 0), local(7.2 * lean + u, 7.43, 0), .034, 0xc9ccc6)
      site.lamp([7.7 * lean, 7.62, -.06], [7.8 * lean, 8.12, -3.05], .92)
      const ends = [-.46, .46].map((u) => local(7.2 * lean + u, 7.44, 0))
      if (last) for (const k of [0, 1]) wire(last[k], ends[k])
      last = ends
    }
  }
  function wire(from, to, sag = .012 * from.distanceTo(to)) {
    let p = from
    for (let i = 1; i <= 8; i++) {
      const q = from.clone().lerp(to, i / 8)
      q.y -= 4 * sag * (i / 8) * (1 - i / 8)
      cable(p, q, 0x34312e)
      p = q
    }
  }

  // A great round willow, leafy to the ground.
  function roundWillow({ s, off, radius, high, stems = 34 }, rand) {
    const [cx, cz] = spot(s, off)
    for (let k = 0; k < stems; k++) {
      const t = 2.4 * k, r = radius * Math.sqrt((k + .5) / stems), x = cx + r * Math.cos(t), z = cz + r * Math.sin(t)
      plants.shrubs.push(x, H(x, z) - .15, z, high * Math.sqrt(1 - (r / (radius * 1.261)) ** 2) * (.92 + .16 * rand()), 5 + 2 * (k % 2), .52 + .12 * rand(), .42 + .3 * rand(), rand())
    }
  }

  // Lime wash up to chest height. The trunk flares at the ground, so the wash does too.
  // A tree of the forest is as thick as its hue says, and its wash lies just over the bark.
  function limeWash(s, off, h, rand, hue) {
    const [x, y, z] = ground(s, off), girth = hue == null ? 1 : 0.97 * (0.82 + 0.36 * hue)
    for (const [a, b, r] of [[-.12, .5, .0232], [.46, 1.22 + .2 * rand(), .0194]])
      rod(V(x, y + a, z), V(x, y + b, z), r * h * girth, 0xdedbd1)
  }

  // A heap of grit on the ground at `site`, `w` by `d` metres and `h` high.
  function heap({ local }, { w, d, h: high }, batch, tones, rand) {
    const sides = 18
    let prev
    for (const [r, h] of [[1.06, -.12], [.94, .1], [.7, .56], [.4, .86], [.15, 1], [0, 1.02]]) {
      const ring = Array.from({ length: sides }, (_, j) => {
        const t = j * 2 * Math.PI / sides, scale = r * (1 + (rand() - .5) * .2)
        return local(w * .5 * scale * Math.cos(t), h * high * (1 + .22 * Math.sin(2 * t + 1)) + r * .05 * rand(), d * .5 * scale * Math.sin(t))
      })
      if (prev) for (let j = 0; j < sides; j++) {
        const k = (j + 1) % sides, tone = tones[Math.floor(3 * rand())]
        if (r) batch.face([prev[j], prev[k], ring[k], ring[j]], tone)
        else batch.face([prev[j], prev[k], ring[j]], tone, null, [0, 1, 2])
      }
      prev = ring
    }
  }

  return { ground, railing, speedBump, timberLamps, wire, roundWillow, limeWash, heap }
}

// Worn white bars across the road: `s` is the middle of the crossing and `long` its depth.
export function zebraBars({ s, long }, half, { spot, solid, H }) {
  const white = new Color(0xd6d3c8)
  for (let off = -half + .5; off < half - .2; off += .86) {
    const bar = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([u, v]) => [...spot(s + u * long / 2, off + v * .2).slice(0, 2), 0, 0])
    paving(solid, bar, .112, white, H)
  }
}
// The paving of a mouth from the road inwards, between its left and its right side as seen when
// turning in.
export function spread(batch, [left, right], lift, tone, { spot, H }) {
  const colour = new Color(tone), at = (p) => { const [x, z] = spot(...p); return [x, z, x / 5.3, z / 5.3] }
  for (let i = 1; i < left.length; i++) paving(batch, [left[i - 1], right[i - 1], right[i], left[i]].map(at), lift, colour, H)
}
// Where a sandy shoulder becomes wider or narrower it does so over some metres. `half` is the
// half width of the road where it has none.
export function tapers(batch, shoulders, half, tone, { spot, H }) {
  const colour = new Color(tone), last = Math.max(...shoulders.map(([, to]) => to))
  for (const [from, to, , far] of shoulders) for (const [s, way] of [[from, -1], [to, 1]]) {
    const side = Math.sign(far), next = shoulders.find(o => o[way < 0 ? 1 : 0] === s && o[3] * side > 0)
    const wide = Math.abs(far), slim = next ? Math.abs(next[3]) : half
    if (s < 1 || s === last || wide - slim < .15) continue
    const end = s + way * Math.max(3, 4.5 * (wide - slim))
    const ring = [[s, slim - .5, .5], [s, wide, 1], [end, slim, 1], [end, slim - .5, .5]].map(([d, off, u]) => [...spot(d, side * off).slice(0, 2), u, d / 5])
    paving(batch, side * way > 0 ? ring : ring.reverse(), .046, colour, H)
  }
}
// A flat irregular blot on the ground: mud, a puddle or bare earth.
export function blot(batch, [s, off, long, wide], lift, tone, { spot, H }) {
  const rim = Array.from({ length: 11 }, (_, k) => {
    const t = k * Math.PI * 2 / 11, r = .9 + .1 * Math.sin(3 * t + s)
    const [x, z] = spot(s + long * r * Math.cos(t), off + wide * r * Math.sin(t))
    return [x, z, x / 5.3, z / 5.3]
  })
  paving(batch, rim, lift, new Color(tone), H)
}
// The stain is still visible when the water draws back. Use the same
// measured centre for both and keep the water just above the mud.
export function rutPool(batch, shape, lift, tone, { spot, H, pools }) {
  blot(batch, shape, lift, tone, { spot, H })
  const [s, off, long, wide] = shape
  pools?.push({ long, wide, lift: lift + .004, spot: (u, v) => spot(s + u, off + v) })
}
// A lot of trodden sand, which thins out over the last half metre.
export function sandLot(batch, ring, lift, sand, H) {
  const { hypot, max } = Math
  const turn = Math.sign(ring.reduce((sum, [x, z], j) => sum + x * ring[(j + 1) % ring.length][1] - ring[(j + 1) % ring.length][0] * z, 0))
  const rim = ring.map(([x, z], j) => {
    const [a, b] = ring.at(j - 1), [c, d] = ring[(j + 1) % ring.length], p = [b - z, x - a], q = [z - d, c - x], k = hypot(...p), l = hypot(...q)
    const nx = -p[0] / k - q[0] / l, nz = -p[1] / k - q[1] / l, n = max(.7, hypot(nx, nz)) / .8
    return [x + turn * nx / n, z + turn * nz / n]
  })
  for (const [j, a] of ring.entries()) {
    const k = (j + 1) % ring.length, long = hypot(ring[k][0] - a[0], ring[k][1] - a[1]) / 6
    paving(batch, [[...a, .12, 0], [...ring[k], .12, long], [...rim[k], -.04, long], [...rim[j], -.04, 0]], lift, sand, H)
  }
  for (const corners of ShapeUtils.triangulateShape(ring.map(p => new Vector2(...p)), []))
    paving(batch, corners.map(i => [...ring[i], .5, ring[i][1] / 6]), lift, sand, H)
}
