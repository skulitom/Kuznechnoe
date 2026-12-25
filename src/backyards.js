import * as T from 'three'
import { bowl, gateOf, gateWide, henYards, pen, penHigh, runFence, runHigh, troddenEarth, trough, watchdogs } from './backyardPlan.js'

// The coops, runs and kennels, and the gaps in the garage doors.
const { PI, abs, cos, hypot, max, min, round, sin } = Math

export function backyards({ H, V, frame, rod, cable, solid, strip, footway, garageBatches }) {
  const { boards, cover, metal } = garageBatches
  let seed = 7717
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const tone = (hex, k) => new T.Color(hex).multiplyScalar(k)
  const quad = ({ local }, l, r, lo, hi, w) => [local(l, lo, w), local(r, lo, w), local(r, hi, w), local(l, hi, w)]
  // Upright planks, each a little different, over a wall `long` wide that may be higher at one end.
  function planks(f, long, lo, left, right, tint, w = 0) {
    const n = max(2, round(long / .15))
    for (let i = 0; i < n; i++) {
      const l = -long / 2 + long * i / n + .004, r = -long / 2 + long * (i + 1) / n - .004, top = u => left + (right - left) * (u / long + .5), x = rand(), foot = lo - .03 * rand()
      boards.face([f.local(l, foot, w), f.local(r, foot, w), f.local(r, top(r), w), f.local(l, top(l), w)], tone(tint, 1.35 + .5 * rand()), [x, 0, x + .06, 0, x + .06, (right - lo) / 3, x, (left - lo) / 3])
    }
    // Dark gaps between them.
    solid.face([f.local(-long / 2, lo, w - .012), f.local(long / 2, lo, w - .012), f.local(long / 2, right, w - .012), f.local(-long / 2, left, w - .012)], 0x241d17)
  }
  const side = (f, base, a, u, v, turn) => { const p = f.local(u, 0, v); return frame(p.x, base, p.z, a + turn) }

  // ----- Wire net on posts -----
  function net(points, high, { pole = 0x6d6253, rail = true } = {}) {
    for (let i = 1; i < points.length; i++) {
      const [[x, z], [X, Z]] = [points[i - 1], points[i]], run = hypot(X - x, Z - z), n = max(1, round(run / 2))
      const p = (u, up) => { const k = u / run, a = x + (X - x) * k, b = z + (Z - z) * k; return V(a, H(a, b) + up, b) }
      for (let j = 0; j <= n; j++) {
        const u = run * j / n, lean = .05 * (rand() - .5)
        rod(p(u, -.2), p(u, high + .06 + .08 * rand()).add(V(lean, 0, lean)), .04, tone(pole, .85 + .3 * rand()))
        if (rail && j < n) rod(p(u, high - .03), p(run * (j + 1) / n, high - .03), .022, tone(pole, .95))
      }
      // The net leans both ways between the ground and the rail.
      const gap = .11
      for (let u = -high; u < run; u += gap) for (const k of [0, 1]) {
        const from = max(0, -u), to = min(high, run - u)
        if (to - from < .03) continue
        const at = t => { const w = u + t; return p(k ? run - w : w, .02 + t * (high - .05) / high) }
        cable(at(from), at(to), 0x868d8c)
      }
      for (const up of [.02, high - .03]) cable(p(0, up), p(run, up), 0x7d8484)
    }
  }

  // ----- The coop on its short legs, with a ladder to the hatch -----
  function coop({ coop: s, id }, k) {
    const { x, z, a, ring } = s, ground = ring.map(p => H(...p)), base = (max(...ground) + min(...ground)) / 2, f = frame(x, base, z, a)
    const [l, r, floor, front, back] = [2.1 / 2, 1.45 / 2, .46, 1.72, 1.4], tint = [0x8c7a63, 0x7b6a58, 0x9a8a72, 0x75614f, 0x8f7e6a][k], trim = [0x5e5243, 0x6f8a86, 0x54493d, 0x7d8d6b, 0x5a4e42][k]
    for (const u of [-1, 1]) for (const v of [-1, 1]) rod(f.local(u * (l - .06), -.3, v * (r - .06)), f.local(u * (l - .06), floor + .05, v * (r - .06)), .055, 0x5b4f41)
    f.box(0, floor, 0, 2 * l, .07, 2 * r, 0x6b5d4c)
    const ends = [[side(f, base, a, 0, r, 0), 2 * l, front, front], [side(f, base, a, 0, -r, PI), 2 * l, back, back], [side(f, base, a, -l, 0, PI / 2), 2 * r, back, front], [side(f, base, a, l, 0, -PI / 2), 2 * r, front, back]]
    for (const [g, long, p, q] of ends) planks(g, long, floor, p, q, tint)
    for (const u of [-1, 1]) for (const [v, high] of [[r, front], [-r, back]]) f.box(u * l, (floor + high) / 2, v, .08, high - floor, .08, trim)
    // The hatch stands open, with its board drawn up.
    const g = ends[0][0], hatch = -.5
    solid.face(quad(g, hatch - .17, hatch + .17, floor + .05, floor + .5, .012), 0x0d0a08)
    for (const u of [-.2, .2]) g.box(hatch + u, floor + .5, .03, .05, 1, .05, trim)
    g.box(hatch, floor + .74, .03, .35, .44, .025, tone(tint, .9))
    rod(g.local(hatch, floor + .96, .04), g.local(hatch, front - .04, .05), .008, 0xb9b0a0)
    // A window with wire over it.
    const [u0, u1, v0, v1] = [.22, .74, floor + .5, floor + .94]
    solid.face(quad(g, u0, u1, v0, v1, .012), 0x1b2023)
    for (const [u, v, wide, high] of [[(u0 + u1) / 2, v0, u1 - u0 + .1, .05], [(u0 + u1) / 2, v1, u1 - u0 + .1, .05], [u0, (v0 + v1) / 2, .05, v1 - v0], [u1, (v0 + v1) / 2, .05, v1 - v0], [(u0 + u1) / 2, (v0 + v1) / 2, .03, v1 - v0]]) g.box(u, v, .025, wide, high, .035, 0xc9c4b6)
    for (let i = 1; i < 9; i++) cable(g.local(u0 + (u1 - u0) * i / 9, v0, .04), g.local(u0 + (u1 - u0) * i / 9, v1, .04), 0x8c9291)
    // The door for people is in the end wall.
    const e = ends[3][0]
    for (const u of [-.3, .3]) e.box(u, floor + .55, .02, .05, 1.02, .04, trim)
    e.box(0, floor + 1.05, .02, .65, .05, .04, trim)
    for (const v of [.25, .85]) e.box(-.12, floor + v, .035, .38, .045, .02, 0x3b3833)
    e.box(.2, floor + .55, .05, .09, .11, .04, 0x6b665c)
    // The ladder, a board with slats across.
    const top = g.local(hatch, floor + .04, .03), q = g.local(hatch, 0, .92), foot = V(q.x, H(q.x, q.z) + .02, q.z), across = g.local(hatch + .14, 0, 0).sub(g.local(hatch, 0, 0))
    boards.face([foot.clone().sub(across), foot.clone().add(across), top.clone().add(across), top.clone().sub(across)], tone(0x9b8a70, 1.6), [0, 0, .1, 0, .1, .4, 0, .4])
    for (let i = 1; i < 7; i++) { const m = foot.clone().lerp(top, i / 7).add(V(0, .015, 0)); rod(m.clone().sub(across), m.clone().add(across), .013, 0x6d5f4d) }
    // The roof falls to the back.
    const over = .2, high = v => front + (front - back) / (2 * r) * (v - r) + .05, on = (u, v, d = 0) => f.local(u, high(v) - d, v)
    cover(on(-l - over, -r - over), on(l + over, -r - over), on(-l - over, r + over), [0x8d918d, 0x7a5a4c, 0x9aa09b, 0x6f746f, 0x8a8077][k])
    solid.face([on(-l - over, -r - over, .05), on(l + over, -r - over, .05), on(l + over, r + over, .05), on(-l - over, r + over, .05)], 0x453b31)
    f.box(0, high(r + over) - .03, r + over, 2 * (l + over), .09, .03, trim)
    // Straw has come out with the hens.
    for (let i = 0; i < 90; i++) {
      const t = 2 * PI * rand(), d = 1.1 * rand() ** .7, c = g.local(hatch + d * cos(t), 0, .75 + .8 * d * sin(t)), w = 2 * PI * rand(), long = .05 + .09 * rand(), y = (u, v) => H(u, v) + .008 + .015 * rand(), [X, Z] = [c.x + long * cos(w), c.z + long * sin(w)]
      rod(V(c.x, y(c.x, c.z) + .035, c.z), V(X, y(X, Z) + .035, Z), .004, [0xc9b36f, 0xb8a05c, 0xd8c587][i % 3])
    }
    return id
  }
  function furnish(y) {
    const { run, a } = y, put = ([x, z], turn = 0) => frame(x, H(x, z) + .03, z, a + turn)
    // A trough knocked together from three boards, an enamel bowl of water and a perch.
    const t = put(trough(y), .2)
    t.box(0, .05, 0, 1.1, .025, .15, 0x7d6c56)
    for (const v of [-.085, .085]) t.box(0, .1, v, 1.14, .12, .022, 0x8b7a62)
    for (const u of [-.56, .56]) t.box(u, .1, 0, .025, .14, .2, 0x6f604d)
    t.box(0, .078, 0, 1.06, .03, .13, 0xc4a55c)
    const b = put(bowl(y))
    rod(b.local(0, 0, 0), b.local(0, .075, 0), .17, 0xe4e6e2)
    rod(b.local(0, .066, 0), b.local(0, .082, 0), .176, 0x2f4d86)
    rod(b.local(0, .07, 0), b.local(0, .085, 0), .155, 0x5f7376)
    if (!y.w) return
    const p = put(run.point(.2 * y.w, -.18 * y.d), .5)
    for (const u of [-.65, .65]) rod(p.local(u, -.2, 0), p.local(u, .46, 0), .03, 0x6d5f4d)
    rod(p.local(-.78, .47, 0), p.local(.78, .47, 0), .026, 0x85745c)
  }
  function gate(y) {
    const { hinge, at } = gateOf(y), a = Math.atan2(at[1] - hinge[1], at[0] - hinge[0]) + 1.95, g = frame(hinge[0], H(...hinge), hinge[1], a), w = gateWide - .1, p = (u, v) => g.local(u, v, 0), q = p(w, 0), drop = H(q.x, q.z) - H(...hinge) + .05
    const lift = max(.06, drop)
    for (const [c, d] of [[[0, lift], [w, lift]], [[0, lift + 1.05], [w, lift + 1.05]], [[0, lift], [0, lift + 1.05]], [[w, lift], [w, lift + 1.05]], [[0, lift], [w, lift + 1.05]]]) rod(p(...c), p(...d), .024, 0x7a6d5b)
    for (let u = -1.05; u < w; u += .11) for (const k of [0, 1]) {
      const from = max(0, -u), to = min(1.05, w - u)
      if (to - from > .03) cable(p(k ? w - u - from : u + from, lift + from), p(k ? w - u - to : u + to, lift + to), 0x868d8c)
    }
  }

  // ----- A kennel -----
  function kennel({ kennel: s, ring, home }, k) {
    const { x, z, a } = s, ground = s.ring.map(p => H(...p)), base = max(...ground) - .02, f = frame(x, base, z, a), [l, r, eave, ridge] = [.48, .6, .7, 1.04]
    const tint = [0x86705a, 0x9a8a70, 0x6f7f78, 0x8a5f48, 0x7c6c5a][k % 5], trim = 0x574b3e, front = side(f, base, a, 0, r, 0)
    const deep = base - Math.min(...ground) + .15
    f.box(0, .025 - deep / 2, 0, 2 * l + .08, deep + .05, 2 * r + .08, 0x5d5143)
    planks(front, 2 * l, .04, eave, eave, tint)
    planks(side(f, base, a, 0, -r, PI), 2 * l, .04, eave, eave, tint)
    planks(side(f, base, a, -l, 0, PI / 2), 2 * r, .04, eave, eave, tint)
    planks(side(f, base, a, l, 0, -PI / 2), 2 * r, .04, eave, eave, tint)
    for (const v of [-r, r]) boards.face([f.local(-l, eave, v), f.local(l, eave, v), f.local(0, ridge, v)], tone(tint, 1.6), [0, 0, .4, 0, .2, .12], [0, 1, 2])
    // The way in is round at the top and polished by the dog's sides.
    const arch = grow => [[-.2, .06], [.2, .06], ...Array.from({ length: 9 }, (_, i) => [.2 * cos(PI * i / 8), .4 + .2 * sin(PI * i / 8)])].map(([u, v]) => [u * grow, .06 + (v - .06) * grow])
    const fan = points => Array.from({ length: points.length - 2 }, (_, i) => [0, i + 1, i + 2]).flat()
    for (const [grow, w, hex] of [[1.16, .008, 0x5b4632], [1, .014, 0x0b0908]]) { const points = arch(grow); solid.face(points.map(([u, v]) => front.local(u, v, w)), hex, null, fan(points)) }
    for (const u of [-l, l]) for (const v of [-r, r]) f.box(u, eave / 2, v, .06, eave, .06, trim)
    const roof = [0x5b5d5a, 0x6e4a3d, 0x7d8480][k % 3], out = .13
    for (const h of [-1, 1]) {
      const on = (u, v, d = 0) => f.local(h * u * (l + out), ridge + .03 - (ridge - eave) * u * (l + out) / l - d, v)
      metal.face([on(0, -r - out), on(0, r + out), on(1, r + out), on(1, -r - out)], tone(roof, 1.3), [.1, 0, .6, 0, .6, .4, .1, .4])
      solid.face([on(0, -r - out, .03), on(0, r + out, .03), on(1, r + out, .03), on(1, -r - out, .03)], 0x3d342b)
      for (const v of [-r - out, r + out]) rod(on(0, v, .02), on(1, v, .02), .022, trim)
    }
    rod(f.local(0, ridge + .04, -r - out), f.local(0, ridge + .04, r + out), .025, tone(roof, .9))
    // An old saucepan for its dinner, and a bone.
    const [hx, hz] = home, near = frame(hx, H(hx, hz) + .03, hz, a), p = near.local(-.75, 0, .25)
    rod(V(p.x, p.y, p.z), V(p.x, p.y + .09, p.z), .13, 0x9ea3a4)
    rod(V(p.x, p.y + .08, p.z), V(p.x, p.y + .094, p.z), .115, 0x4a3b2d)
    rod(near.local(-.86, .06, .2), near.local(-1.04, .07, .14), .014, 0x8b8f8f)
    const c = near.local(-.45, .02, .75), e = near.local(-.27, .02, .84)
    rod(c, e, .015, 0xe6dfca)
    for (const q of [c, e]) rod(q.clone().add(V(-.022, 0, .014)), q.clone().add(V(.022, 0, -.014)), .019, 0xe6dfca)
    if (!ring) return
    const y = H(...ring)
    rod(V(ring[0], y - .2, ring[1]), V(ring[0], y + .2, ring[1]), .028, 0x5a4a3c)
    rod(V(ring[0], y + .17, ring[1]), V(ring[0], y + .215, ring[1]), .045, 0x4c423a)
  }

  // ----- A garage door with its corner torn open -----
  function gap({ hole: [x, z], door: [dx, dz], wide, a }) {
    const c = cos(a), s = sin(a), sill = max(...[-.5, 0, .5].map(t => H(dx + c * t * wide, dz + s * t * wide))) + .062, f = frame(x, sill, z, a)
    const edge = [[-.27, .02], [.26, .02], [.3, .14], [.24, .26], [.27, .37], [.1, .43], [-.06, .39], [-.2, .42], [-.26, .28], [-.22, .16]]
    const fan = Array.from({ length: edge.length - 2 }, (_, i) => [0, i + 1, i + 2]).flat()
    solid.face(edge.map(([u, v]) => f.local(u * 1.09, .02 + (v - .02) * 1.07, .142)), 0x5d3826, null, fan)
    solid.face(edge.map(([u, v]) => f.local(u, v, .147)), 0x070605, null, fan)
    // The sheet is bent outwards round it.
    for (const [i, j, up, out] of [[2, 3, .02, .1], [4, 5, .1, .09], [6, 7, .11, .07], [8, 9, .02, .08]]) {
      const [[u, v], [q, w]] = [edge[i], edge[j]], m = [(u + q) / 2 * 1.16, (v + w) / 2 + up * .7]
      solid.face([f.local(u, v, .148), f.local(q, w, .148), f.local(m[0], m[1], .14 + out)], i % 4 ? 0x7d5038 : 0x8c8a84, null, [0, 1, 2])
    }
    // It has scratched the paint off as well.
    for (let i = 0; i < 26; i++) { const u = -.36 + .72 * rand(), v = .44 + .16 * rand(), long = .03 + .1 * rand(), lean = .05 * (rand() - .5); rod(f.local(u, v, .087), f.local(u + lean, v + long, .087), .0016 + .0012 * rand(), 0x8a857c) }
  }

  henYards.forEach((y, k) => {
    coop(y, k)
    furnish(y)
    for (const line of runFence(y)) net(line, runHigh)
    if (y.w) gate(y)
  })
  watchdogs.forEach((d, k) => {
    if (d.kennel) kennel(d, k)
    if (d.kind === 'run') for (const line of [pen(d)]) net(line, penHigh, { pole: 0x6f6a5f })
    if (d.kind === 'hole') gap(d)
  })
  for (const [points, width] of troddenEarth) strip(footway, points, width, .046, 0xb09a7c, 3)
}
