import * as T from 'three'
import { paving } from './paving.js'
import { batch } from './shopBatch.js'
import { lamplit } from './roomLamps.js'
import { doorBlocks, leafGroup, pierced, sheets, shopGlass, shopInside } from './shopKit.js'
import {
  angle, barn, board, corner, dome, dugout, farmClearing, ground, hut, labyrinth, logs, long, milka, milkaId, onMilka,
  plankHouse, roadSign, room, shut, sill, steps, stools, tents, terrace, trails, veranda, verandaDoor, wide, windows, yard, yardDoor,
} from './milkaPlan.js'
import { boardTile, crops, milkaFloor, milkaPrint, sand, sandMap, size, stones, stoneTile, timber } from './milkaPrint.js'
import { fitOut } from './milkaStock.js'
import { stall } from './wares.js'
import { onTrim } from './spatialBatches.js'

const { PI, sin, cos, hypot, max, min, round, abs } = Math
const red = 0x7a3f35, bare = 0xa2714a, fresh = 0xd99a55, honey = 0xc78544, white = 0xf3f3ef, granite = 0xf6efe4
const V = (x, y, z) => new T.Vector3(x, y, z)
// The outline of the gambrel gable: how far from the ridge, and how high.
const storey = 3.62, ridge = [0, 7.3], knee = [1.85, 6.35], foot = [3.2, 4.15], eave = [3.95, 3.72]
const slope = [ridge, knee, foot, eave]

// Points on a wall, u to the right as seen from outside and w out from it.
export const wallPoint = (shell, name, u, w = 0) => ({
  front: [u, shell.front - w], right: [shell.right + w, u], back: [-u, shell.back + w], left: [shell.left - w, -u],
})[name]
const turns = { front: 0, right: PI / 2, back: PI, left: -PI / 2 }
const corners = ([l, r, lo, hi]) => [l, lo, r, lo, r, hi, l, hi]
const crop = id => { const [x, y, w, h] = crops[id]; return corners([(x + 1) / size, (x + w - 1) / size, 1 - (y + h - 1) / size, 1 - (y + 1) / size]) }

// Sawn timber: a plank or a beam from one point to another, with its grain
// running along it. Every beam takes one board of the shared picture.
function carpenter(parts) {
  let count = 0
  return function beam(a, b, w, h, color, across) {
    const run = b.clone().sub(a), length = run.length()
    run.normalize()
    const side = across ? across.clone() : abs(run.y) > 0.98 ? V(cos(angle), 0, sin(angle)) : V(run.z, 0, -run.x).normalize()
    const lift = side.clone().cross(run).normalize().multiplyScalar(h / 2)
    side.multiplyScalar(w / 2)
    const p = (end, i, j) => (end ? b : a).clone().addScaledVector(side, i).addScaledVector(lift, j)
    const u = (count++ % 8 + 0.12) / 8, v = (count * 0.37) % 1, uv = [u, v, u + 0.09, v, u + 0.09, v + length / boardTile[1], u, v + length / boardTile[1]]
    for (const s of [-1, 1]) {
      parts.face([p(0, -1, s), p(0, 1, s), p(1, 1, s), p(1, -1, s)], color, uv)
      parts.face([p(0, s, -1), p(0, s, 1), p(1, s, 1), p(1, s, -1)], color, uv)
    }
    for (const e of [0, 1]) parts.face([p(e, -1, -1), p(e, 1, -1), p(e, 1, 1), p(e, -1, 1)], color, [u, v, u + 0.09, v, u + 0.09, v + 0.03, u, v + 0.03])
  }
}

export function milkaFarm({ data, frame, H, scene, rod, cable, solid, tops, plants, cover, boulder, surface, season, Batch }) {
  if (!data.buildings.some(([id]) => id === milkaId)) return
  const house = frame(corner[0], ground, corner[1], angle), { local, box } = house
  const at = (x, y, d) => local(x, y, -d)
  const woodwork = new Batch(), rubble = new Batch(), prints = new Batch(), blooms = new Batch(), drift = new Batch(), beam = carpenter(woodwork)
  let seed = 811
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const spot = (x, z, a = 0, y = H(x, z)) => frame(x, y, z, a)
  // A rectangle of boards on a wall, or of stone under it.
  const plank = (shell, name, l, r, lo, hi, color, w = 0, parts = woodwork, [a, b] = boardTile) => {
    const p = (u, y) => { const [x, d] = wallPoint(shell, name, u, w); return at(x, y, d) }
    parts.face([p(l, lo), p(r, lo), p(r, hi), p(l, hi)], color, corners([l / a, r / a, lo / b, hi / b]))
  }
  const wallBox = (shell, name, u, y, w, a, h, l, color) => {
    const [x, d] = wallPoint(shell, name, u, w)
    box(x, y, -d, name === 'front' || name === 'back' ? a : l, h, name === 'front' || name === 'back' ? l : a, color)
  }
  const poster = (shell, name, u, y, w, a, h, id, color = 0xffffff) => {
    const p = (i, j) => { const [x, d] = wallPoint(shell, name, u + i * a / 2, w); return at(x, y + j * h / 2, d) }
    prints.face([p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)], color, crop(id))
  }

  const cafe = { left: 0, right: wide, front: 0, back: long }
  const openings = [...milka.doors.map(({ wall, opening }) => ({ wall, ...opening, sill: 0 })), ...windows]
  function gambrel() {
    const spans = { front: [0, wide], back: [-wide, 0], right: [0, long], left: [-long, 0] }
    for (const [name, [l, r]] of Object.entries(spans)) {
      const gaps = openings.filter(o => o.wall === name).map(o => ({ left: o.left, right: o.right, sill: sill + o.sill, top: sill + o.top }))
      pierced(l, r, sill - 0.06, storey + (name === 'left' || name === 'right' ? 0.38 : 0), gaps, (a, b, lo, hi) => plank(cafe, name, a, b, lo, hi, red))
      plank(cafe, name, l - 0.05, r + 0.05, -1.9, sill - 0.06, granite, 0.05, rubble, stoneTile)
      wallBox(cafe, name, (l + r) / 2, sill - 0.05, 0.03, r - l + 0.12, 0.05, 0.09, 0x5b2a25)
      // Reveals between the boards and the plaster inside.
      for (const g of gaps) for (const [u, v, U, W] of [[g.left, g.sill, g.left, g.top], [g.right, g.sill, g.right, g.top], [g.left, g.top, g.right, g.top], [g.left, g.sill, g.right, g.sill]]) {
        const p = (a, y, w) => { const [x, d] = wallPoint(cafe, name, a, w); return at(x, y, d) }
        solid.face([p(u, v, 0), p(U, W, 0), p(U, W, -0.1), p(u, v, -0.1)], 0xdcdcd6)
      }
    }
    const mid = wide / 2
    for (const [name, d, s] of [['front', 0, 1], ['back', long, -1]]) {
      const level = (y, half, Y, Half) => {
        const p = (x, h) => at(mid + s * x, h, d), k = (x, h) => [x / boardTile[0], h / boardTile[1]]
        woodwork.face([p(-half, y), p(half, y), p(Half, Y), p(-Half, Y)], red, [...k(-half, y), ...k(half, y), ...k(Half, Y), ...k(-Half, Y)])
      }
      level(storey, mid, 4, mid)
      level(4, mid, foot[1], foot[0])
      level(foot[1], foot[0], knee[1], knee[0])
      level(knee[1], knee[0], ridge[1], 0.001)
      wallBox(cafe, name, s * mid, storey, 0.02, wide + 0.04, 0.07, 0.05, white)
    }
    for (const [x, d] of [[0, 0], [wide, 0], [wide, long], [0, long]]) box(x + (x ? 0.012 : -0.012), (sill + storey) / 2, -d + (d ? -0.012 : 0.012), 0.13, storey - sill, 0.13, white)
    // Greenish profiled steel in three pitches to each side.
    const near = -0.42, far = long + 0.42
    for (const s of [-1, 1]) for (let i = 1; i < slope.length; i++) {
      const [a, y] = slope[i], [b, Y] = slope[i - 1], x = mid + s * a, X = mid + s * b
      cover(at(x, y, s > 0 ? near : far), at(x, y, s > 0 ? far : near), at(X, Y, s > 0 ? near : far), 0x2f7a64)
      for (const d of [near, far]) beam(at(x, y - 0.09, d), at(X, Y - 0.09, d), 0.05, 0.2, 0xc6cdc4)
    }
    // Close the exposed underside of the lowest pitch against the side
    // boards. Leave the ends of the rafters visible from the yard.
    for (const s of [-1, 1]) {
      const x = mid + s * eave[0], wall = mid + s * mid
      beam(at(x, eave[1] - 0.085, near), at(x, eave[1] - 0.085, far), 0.045, 0.16, 0xa8b5ac)
      beam(at(wall, 3.898, 0), at(wall, 3.898, long), 0.085, 0.16, 0x502d27)
      for (let j = 0; j <= 10; j++) {
        const d = long * j / 10
        beam(at(wall, 3.93, d), at(x, eave[1] - 0.08, d), 0.066, 0.104, 0x885e43)
      }
    }
    beam(at(mid, ridge[1] + 0.03, near), at(mid, ridge[1] + 0.03, far), 0.3, 0.05, 0x93a39b)
    // The loft window on the road side, still wrapped in polythene.
    box(2.86, 5.1, 0.02, 1.08, 1.26, 0.06, 0x6c6157)
    box(2.86, 5.1, 0.052, 0.92, 1.1, 0.02, 0x59656a)
    // Pin the two ends under battens and fold the film across the opening.
    const pleats = [[2.376, 0.07], [2.59, 0.11], [2.758, 0.074], [2.8, 0.109], [3.094, 0.072], [3.35, 0.07]]
    for (let i = 1; i < pleats.length; i++) {
      const [l, z] = pleats[i - 1], [r, Z] = pleats[i]
      solid.face([at(l, 4.53, -z), at(r, 4.53, -Z), at(r, 5.66, -Z), at(l, 5.66, -z)],
        [0xb9b5ae, 0xa39f99, 0xd1cfc6, 0xc0bab3, 0xada9a4][i - 1])
    }
    for (const y of [4.526, 5.67]) beam(at(2.349, y, -0.087), at(3.372, y, -0.087), 0.084, 0.045, 0xbc9567)
    box(2.86, 5.757, 0.074, 1.3, 0.058, 0.16, 0x8a7a68)
    box(mid, 5.3, -long - 0.03, 0.9, 1.0, 0.06, white)
    box(mid, 5.3, -long - 0.065, 0.74, 0.84, 0.02, 0x46545a)
    // A little cellar window in the granite, then the blue boards.
    box(2.98, -0.34, 0.09, 0.46, 0.52, 0.08, white)
    box(2.98, -0.34, 0.135, 0.3, 0.36, 0.01, 0x39434a)
    poster(cafe, 'front', 4.78, 1.2, 0.075, 1.95, 1.22, 'farm')
    wallBox(cafe, 'front', 4.78, 1.2, 0.05, 1.99, 1.26, 0.04, 0x16223d)
  }

  function porchAndVeranda() {
    const { far } = veranda, left = -veranda.right, right = wide, floor = veranda.top
    // Decking on joists, darker where it is walked on.
    for (let i = 0; i < 17; i++) { const d = long + (i + 0.5) * far / 17; beam(at(left, floor - 0.02, d), at(right, floor - 0.02, d), far / 17 - 0.008, 0.04, i % 3 ? 0x8a6a56 : 0x937260) }
    beam(at(left, floor - 0.12, long + far - 0.03), at(right, floor - 0.12, long + far - 0.03), 0.05, 0.18, honey)
    for (const x of [left, right]) beam(at(x, floor - 0.12, long), at(x, floor - 0.12, long + far), 0.05, 0.18, honey)
    const high = 3.22, low = 2.72, edge = long + far + 0.42, posts = [left + 0.09, 2.52, 4.7, right - 0.09], w = long + far - 0.1
    const roofAt = d => high + (low - high) * (d - long) / (edge - long)
    for (const x of posts) beam(at(x, -0.3, w), at(x, roofAt(w) - 0.2, w), 0.15, 0.15, fresh)
    beam(at(left - 0.35, roofAt(w) - 0.14, w), at(right + 0.35, roofAt(w) - 0.14, w), 0.12, 0.17, fresh)
    for (let i = 0; i < 9; i++) { const x = left - 0.28 + i * (right - left + 0.56) / 8; beam(at(x, high - 0.1, long + 0.02), at(x, low - 0.08, edge - 0.03), 0.06, 0.13, i % 2 ? honey : fresh) }
    for (let i = 0; i < 18; i++) { const d = long + 0.05 + (i + 0.5) * (edge - long - 0.05) / 18; beam(at(left - 0.4, roofAt(d) - 0.02, d), at(right + 0.4, roofAt(d) - 0.02, d), 0.145, 0.02, i % 3 ? 0xc07b3e : 0xb06c33) }
    cover(at(left - 0.42, low + 0.02, edge), at(right + 0.42, low + 0.02, edge), at(left - 0.42, high + 0.02, long), 0x2f7a64)
    const hooks = w + 0.34
    beam(at(left - 0.36, roofAt(hooks) - 0.08, hooks), at(right + 0.36, roofAt(hooks) - 0.08, hooks), 0.067, 0.14, honey)
    // The rail: a shelf wide enough for a plate, over crossed braces.
    const shelf = floor + 1.03
    beam(at(left + 0.02, shelf, w + 0.02), at(right - 0.02, shelf, w + 0.02), 0.3, 0.045, fresh)
    beam(at(left + 0.1, floor + 0.12, w), at(right - 0.1, floor + 0.12, w), 0.05, 0.1, honey)
    for (let i = 1; i < posts.length; i++) {
      const a = posts[i - 1] + 0.08, b = posts[i] - 0.08, m = (a + b) / 2
      beam(at(m, floor + 0.1, w), at(m, shelf - 0.02, w), 0.09, 0.07, fresh)
      for (const [l, r] of [[a, m - 0.05], [m + 0.05, b]]) { beam(at(l, floor + 0.17, w - 0.012), at(r, shelf - 0.05, w - 0.012), 0.035, 0.08, honey); beam(at(l, shelf - 0.05, w + 0.02), at(r, floor + 0.17, w + 0.02), 0.035, 0.08, honey) }
    }
    for (const s of steps) {
      const a = wallPoint(cafe, s.wall, s.left, s.near), b = wallPoint(cafe, s.wall, s.right, s.far), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      const width = abs(b[0] - a[0]), depth = abs(b[1] - a[1])
      if (s.wall === 'right') {
        box(mid[0], s.top - 0.23, -mid[1], width, 0.34, depth, 0x87827b)
        box(mid[0], s.top - 0.03, -mid[1], width + 0.02, 0.06, depth + 0.04, 0xb0aaa0)
      } else {
        // Two tread planks across each side entrance, nailed to sleepers.
        for (const z of [a[1] + 0.09, mid[1], b[1] - 0.09])
          beam(at(mid[0] - width / 2, s.top - 0.16, z), at(mid[0] + width / 2, s.top - 0.16, z), 0.12, 0.22, 0x795437)
        for (const x of [mid[0] - width / 4, mid[0] + width / 4])
          beam(at(x, s.top - 0.025, a[1]), at(x, s.top - 0.025, b[1]), width / 2 - 0.007, 0.05, 0xb2865f)
      }
    }
    // Pennants between the posts, dark blue and tartan by turns.
    for (let i = 1; i < posts.length; i++) {
      const a = posts[i - 1] + 0.1, b = posts[i] - 0.1, n = 8, y = k => roofAt(w) - 0.24 - 0.44 * k * (1 - k)
      for (let k = 0; k < n; k++) {
        const p = (k + 0.1) / n, q = (k + 0.9) / n, m = (p + q) / 2, X = t => a + (b - a) * t, D = w - 0.1
        if (k % 2) prints.face([at(X(m), y(m) - 0.29, D + 0.03 * sin(k * 3)), at(X(m), y(m) - 0.29, D + 0.03 * sin(k * 3)), at(X(q), y(q), D), at(X(p), y(p), D)], 0xffffff, crop('plaid'))
        else solid.face([at(X(m), y(m) - 0.29, D - 0.03 * cos(k * 2)), at(X(m), y(m) - 0.29, D - 0.03 * cos(k * 2)), at(X(q), y(q), D), at(X(p), y(p), D)], 0x27409a)
      }
      for (let k = 0; k < 6; k++) cable(at(a + (b - a) * k / 6, y(k / 6), w - 0.1), at(a + (b - a) * (k + 1) / 6, y((k + 1) / 6), w - 0.1), 0x3a3a3c)
    }
    const tuft = (x, y, d, r, id) => { for (let k = 0; k < 3; k++) { const c = cos(k * PI / 3 + x), s = sin(k * PI / 3 + x), p = (i, j) => at(x + i * r * c, y + j * r, d + i * r * s); blooms.face([p(-1, -0.85), p(1, -0.85), p(1, 1.1), p(-1, 1.1)], 0xffffff, crop(id)) } }
    // Hanging pots of petunias, and geraniums on the rail.
    for (const [i, x] of [1.5, 3.55, 5.9].entries()) {
      const d = hooks, y = 1.98
      rod(at(x, y - 0.11, d), at(x, y + 0.02, d), 0.11, 0xa8452c)
      rod(at(x, y + 0.02, d), at(x, y + 0.06, d), 0.13, 0xb85234)
      for (let k = 0; k < 3; k++) cable(at(x + 0.12 * cos(k * 2.1), y + 0.05, d + 0.12 * sin(k * 2.1)), at(x, roofAt(d) - 0.1, d), 0x4a4038)
      tuft(x, y + 0.13, d, 0.3, i === 1 ? 'geranium' : 'petunia')
    }
    for (const [x, id, c] of [[1.05, 'geranium', 0x6b3426], [1.9, 'petunia', 0x3f4044], [4.2, 'geranium', 0x8a5a34], [6.2, 'geranium', 0x6b3426]]) {
      rod(at(x, shelf + 0.02, w + 0.04), at(x, shelf + 0.17, w + 0.04), 0.08, c)
      tuft(x, shelf + 0.33, w + 0.04, 0.2, id)
    }
    // Folding bar stools with white frames.
    for (const [u, d] of stools) {
      const x = -u, D = long + d - 0.2, p = (a, y, b) => at(x + a, floor + y, D + b)
      beam(p(0, 0.62, -0.17), p(0, 0.62, 0.17), 0.36, 0.022, 0xe9e2d2)
      for (const s of [-0.18, 0.18]) { rod(p(s, 0.02, 0.24), p(s, 1.0, -0.2), 0.012, white); rod(p(s, 0.02, -0.24), p(s, 0.61, 0.16), 0.012, white) }
      beam(p(-0.18, 0.92, -0.17), p(0.18, 0.92, -0.17), 0.02, 0.13, 0xe9e2d2)
      for (const b of [0.18, -0.18]) rod(p(-0.18, 0.18, b), p(0.18, 0.18, b), 0.01, white)
    }
    // The yellow case of the yard door, with a lamp beside it.
    for (const u of [yardDoor.opening.left - 0.06, yardDoor.opening.right + 0.06]) wallBox(cafe, 'right', u, sill + yardDoor.opening.top / 2, 0.02, 0.12, yardDoor.opening.top, 0.05, 0xd6ae45)
    wallBox(cafe, 'right', 5, sill + yardDoor.opening.top + 0.07, 0.02, 1.2, 0.14, 0.05, 0xd6ae45)
    house.lamp([wide + 0.02, sill + 2.32, -5.78], [wide + 0.42, sill + 2.3, -5.78], 0.34)
    house.lamp([2.0, 2.96, -long - 0.02], [2.0, 2.84, -long - 0.42], 0.3)
    for (const u of [verandaDoor.opening.left - 0.05, verandaDoor.opening.right + 0.05]) wallBox(cafe, 'back', u, sill + 1.03, 0.02, 0.1, 2.06, 0.05, white)
    wallBox(cafe, 'back', -4.95, sill + 2.11, 0.02, 1.14, 0.1, 0.05, white)
  }

  // White frames with a row of small panes along the top.
  function pane(shell, name, l, r, lo, hi, deep = -0.06, glass = null, leaves = 2) {
    const mid = (l + r) / 2, m = (lo + hi) / 2, part = (u, y, a, h) => wallBox(shell, name, u, y, deep, a, h, 0.06, white)
    if (glass != null) wallBox(shell, name, mid, m, deep - 0.02, r - l, hi - lo, 0.02, glass)
    for (const y of [lo + 0.035, hi - 0.035]) part(mid, y, r - l, 0.07)
    for (let i = 0; i <= leaves; i++) part(l + (r - l) * i / leaves + (i ? i === leaves ? -0.035 : 0 : 0.035), m, i && i < leaves ? 0.12 : 0.07, hi - lo - 0.02)
    part(mid, hi - 0.34, r - l - 0.1, 0.03)
    for (let i = 0; i < leaves; i++) part(l + (r - l) * (i + 0.5) / leaves, hi - 0.18, 0.026, 0.3)
    for (const u of [l - 0.05, r + 0.05]) wallBox(shell, name, u, m, 0.022, 0.11, hi - lo + 0.2, 0.045, white)
    wallBox(shell, name, mid, hi + 0.055, 0.024, r - l + 0.2, 0.11, 0.05, white)
    wallBox(shell, name, mid, lo - 0.045, 0.06, r - l + 0.26, 0.05, 0.14, white)
  }

  function oldHouse() {
    const h = plankHouse, low = h.eaves + sill, peak = h.ridge + sill, mid = (h.front + h.back) / 2
    for (const [name, l, r] of [['front', h.left, h.right], ['back', -h.right, -h.left], ['right', h.front, h.back], ['left', -h.back, -h.front]]) {
      plank(h, name, l, r, sill - 0.1, sill + 0.86, bare)
      plank(h, name, l, r, sill + 0.86, low, 0xad7a50, 0.012)
      plank(h, name, l - 0.05, r + 0.05, -1.9, sill - 0.1, granite, 0.06, rubble, stoneTile)
      for (const y of [sill - 0.09, sill + 0.87]) wallBox(h, name, (l + r) / 2, y, 0.03, r - l + 0.06, 0.07, 0.06, 0x7d5436)
    }
    for (const [x, s] of [[h.right, 1], [h.left, -1]]) {
      const p = (d, y) => at(x + s * 0.012, y, d), k = (d, y) => [d / boardTile[0], y / boardTile[1]]
      woodwork.face([p(h.front, low), p(h.back, low), p(mid, peak)], 0xad7a50, [...k(h.front, low), ...k(h.back, low), ...k(mid, peak)], [0, 1, 2])
      for (const [a, b] of [[h.front - 0.4, mid], [h.back + 0.4, mid]]) beam(at(x + s * 0.36, low - 0.31, a), at(x + s * 0.36, peak - 0.07, b), 0.04, 0.16, 0x8a6143)
    }
    for (const [x, d] of [[h.left, 0], [h.right, 0], [h.right, h.back], [h.left, h.back]]) box(x, (sill + low) / 2, -d, 0.14, low - sill, 0.14, 0x86593a)
    const drop = (peak - low) * 0.4 / (mid - h.front)
    cover(at(h.left - 0.42, low - drop + 0.06, h.front - 0.4), at(h.right + 0.42, low - drop + 0.06, h.front - 0.4), at(h.left - 0.42, peak + 0.06, mid), 0x7f8484)
    cover(at(h.right + 0.42, low - drop + 0.06, h.back + 0.4), at(h.left - 0.42, low - drop + 0.06, h.back + 0.4), at(h.right + 0.42, peak + 0.06, mid), 0x7f8484)
    const night = 0x3c4b52
    for (const x of [-7.15, -3.95]) pane(h, 'front', x - 0.62, x + 0.62, sill + 0.98, sill + 1.95, 0.03, night)
    for (const x of [3.6, 6.7]) pane(h, 'back', x - 0.55, x + 0.55, sill + 0.98, sill + 1.95, 0.03, night)
    pane(h, 'right', mid - 0.62, mid + 0.62, 3.0, 3.98, 0.035, night)
    wallBox(h, 'right', 1.75, sill + 1.02, 0.03, 0.9, 2.04, 0.06, 0x4a3a30)
    // A brick chimney, with its iron cap.
    box(-5.6, peak + 0.2, -mid - 0.9, 0.5, 1.5, 0.5, 0x9c5a45)
    box(-5.6, peak + 0.99, -mid - 0.9, 0.62, 0.08, 0.62, 0x6b645e)
    // The terrace between the houses stands on split granite, and carries
    // the new frame of a room that is not closed in yet.
    const f = sill - 0.02, r = terrace
    const deck = { left: r.left, right: r.right, front: r.front, back: r.back }
    for (const [name, a, b] of [['front', r.left, r.right], ['back', -r.right, -r.left]]) plank(deck, name, a, b, -1.9, f - 0.14, granite, 0, rubble, stoneTile)
    for (let i = 0; i < 34; i++) { const d = r.front - 0.06 + (i + 0.5) * (r.back - r.front + 0.12) / 34; beam(at(r.left, f - 0.02, d), at(r.right, f - 0.02, d), 0.144, 0.04, i % 4 ? 0xc99a62 : 0xbb8a52) }
    beam(at(r.left, f - 0.1, r.front - 0.06), at(r.right, f - 0.1, r.front - 0.06), 0.06, 0.14, white)
    const X = [r.left + 0.08, -0.98, -0.08]
    for (const d of [r.front + 0.06, 2.7]) {
      for (const x of X) beam(at(x, f, d), at(x, f + 2.35, d), 0.1, 0.1, fresh)
      for (const y of [f + 2.4, f + 0.06]) beam(at(r.left, y, d), at(0, y, d), 0.1, 0.1, fresh)
      beam(at(X[0], f + 1.5, d), at(X[0] + 0.72, f + 2.32, d), 0.05, 0.09, honey)
      beam(at(X[2], f + 0.1, d), at(X[2] - 0.72, f + 1.05, d), 0.05, 0.09, honey)
    }
    for (const x of [X[0], X[2]]) for (const y of [f + 2.4, f + 1.0]) beam(at(x, y, r.front), at(x, y, 2.7), 0.08, 0.09, fresh)
    // The dark door with the porthole, on the café side of the terrace.
    const u = (shut.left + shut.right) / 2
    wallBox(cafe, 'left', u, sill + shut.top / 2, 0.03, shut.right - shut.left, shut.top, 0.06, 0x3a3532)
    for (const k of [-0.5, 0.5]) wallBox(cafe, 'left', u + k, sill + 1.03, 0.03, 0.1, 2.1, 0.07, white)
    wallBox(cafe, 'left', u, sill + 2.1, 0.03, 1.1, 0.1, 0.07, white)
    rod(at(-0.05, sill + 1.5, -u), at(-0.075, sill + 1.5, -u), 0.17, 0x25211f)
    rod(at(-0.06, sill + 1.5, -u), at(-0.085, sill + 1.5, -u), 0.13, 0x9db0b4)
  }

  // Bicycles by the granite, a green tarpaulin, old window frames and the
  // white rope along the front.
  function roadSide() {
    const base = (x, d) => { const p = at(x, 0, d); return H(p.x, p.z) }
    const lay = (x, y, d) => { const p = at(x, 0, d); return V(p.x, H(p.x, p.z) + y, p.z) }
    function bicycle(x, d, color, lean) {
      const y0 = base(x, d) - ground, q = (u, y) => at(x + u, y0 + y, d + lean * y)
      for (const u of [-0.52, 0.52]) {
        for (let k = 0; k < 14; k++) { const a = k * PI / 7, b = (k + 1) * PI / 7; rod(q(u + 0.33 * cos(a), 0.34 + 0.33 * sin(a)), q(u + 0.33 * cos(b), 0.34 + 0.33 * sin(b)), 0.016, 0x1d1d1f) }
        for (let k = 0; k < 5; k++) { const a = k * PI / 5; rod(q(u - 0.32 * cos(a), 0.34 - 0.32 * sin(a)), q(u + 0.32 * cos(a), 0.34 + 0.32 * sin(a)), 0.003, 0xb5b9bb) }
      }
      const tube = (a, b, c = color, r = 0.017) => rod(q(...a), q(...b), r, c)
      tube([-0.06, 0.3], [-0.2, 0.82])
      tube([-0.06, 0.3], [0.38, 0.78])
      tube([-0.17, 0.72], [0.36, 0.84])
      tube([-0.52, 0.34], [-0.06, 0.3], color, 0.012)
      tube([-0.52, 0.34], [-0.17, 0.72], color, 0.012)
      tube([0.52, 0.34], [0.35, 0.95])
      tube([0.35, 0.95], [0.44, 1.0], 0x2a2b2d)
      tube([-0.32, 0.86], [-0.08, 0.86], 0x1d1d1f, 0.035)
      const bar = (s) => at(x + 0.4, y0 + 1.0, d + lean + s)
      rod(bar(-0.27), bar(0.27), 0.013, 0x2a2b2d)
    }
    bicycle(-1.3, -0.55, 0x2f6fae, 0.16)
    bicycle(-0.5, -0.9, 0x7a2f45, 0.14)
    for (const s of [-1, 1]) solid.face([lay(-1.9, 0.02, -0.15), lay(-0.3, 0.02, -0.15), lay(-0.5, 0.5, 0.06 * s + 0.02), lay(-1.7, 0.56, 0.05 * s + 0.02)], s > 0 ? 0x3f8f78 : 0x35806b)
    for (const [x, tilt] of [[-3.1, 0.12], [-2.72, 0.16]]) {
      const p = (u, y) => { const q = at(x + u, 0, -0.32 + tilt * y); return V(q.x, base(x, -0.3) + y, q.z) }
      for (const u of [-0.24, 0, 0.24]) rod(p(u, 0.02), p(u, 1.16), 0.02, white)
      for (const y of [0.03, 0.42, 0.8, 1.15]) rod(p(-0.24, y), p(0.24, y), 0.02, white)
    }
    rod(lay(-2.2, 0.05, -0.4), lay(-2.2, 0.48, -0.4), 0.075, 0xc02a22)
    const line = [[-8.2, -2.1], [-5.6, -2.2], [-3.0, -2.2], [-0.4, -2.3], [2.2, -2.3], [4.8, -2.3], [7.3, -2.2]]
    line.forEach(([x, d], i) => {
      rod(lay(x, -0.1, d), lay(x, 0.62, d), 0.022, 0x8d877c)
      if (i) { const [X, D] = line[i - 1], m = lay((x + X) / 2, 0.46, (d + D) / 2); rod(lay(X, 0.58, D), m, 0.008, 0xf1efe8); rod(m, lay(x, 0.58, d), 0.008, 0xf1efe8) }
    })
    const sign = (place, id, w, h, y, frameColor) => {
      const f = spot(place.x, place.z, place.angle)
      for (const u of [-w / 2 + 0.06, w / 2 - 0.06]) beam(f.local(u, -0.3, 0), f.local(u, y + h / 2 + 0.12, 0), 0.08, 0.08, frameColor)
      f.box(0, y, 0.03, w, h, 0.03, frameColor)
      const p = (i, j) => f.local(i * (w / 2 - 0.02), y + j * (h / 2 - 0.02), 0.05)
      prints.face([p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)], 0xffffff, crop(id))
      f.box(0, y + h / 2 + 0.13, 0.03, w + 0.2, 0.05, 0.24, frameColor)
    }
    sign(board, 'museum', 1.75, 1.15, 1.42, 0x7d5a3e)
    sign(roadSign, 'roadSign', 0.98, 0.58, 1.22, 0x6d4a30)
  }

  function firewood(f, l, rows, across, deep, y = 0) {
    for (let j = 0; j < rows; j++) for (let i = 0; i < across - j % 2; i++) {
      const r = 0.075 + 0.02 * random(), u = -l / 2 + (i + 0.5 + (j % 2) / 2) * l / across, v = y + 0.09 + j * 0.155, k = 0.06 * random()
      rod(f.local(u, v, -deep / 2 + k), f.local(u, v, deep / 2 - k), r, [0x7a5a3c, 0x8a6a48, 0x6d4f36, 0x94724e][(i * 5 + j * 3) % 4])
      for (const s of [-1, 1]) {
        const p = (a, b) => f.local(u + a * r * 0.92, v + b * r * 0.92, s * (deep / 2 - k + 0.004))
        prints.face([p(-0.75, -0.75), p(0.75, -0.75), p(0.75, 0.75), p(-0.75, 0.75)], 0xffffff, crop('log'))
      }
    }
  }

  // The hill: a turf dugout, the dome, tents, a labyrinth and the shed.
  function hillside() {
    {
      const { x, z, r, high, facing } = dugout, base = H(x, z), a0 = facing - PI / 2, n = 22, rings = [0.16, 0.42, 0.66, 0.85, 1]
      const lift = (t, a) => high * (1 - t ** 1.55) * (1 + 0.07 * sin(a * 3 + t * 5)) + 0.05 * sin(a * 7)
      // The turf rises over the lintel where the mouth is.
      const mouth = H(x + r * cos(a0), z + r * sin(a0)) + 1.56, ahead = (a, by) => abs((a - a0 + 3 * PI) % (2 * PI) - PI) < by
      const p = (t, a) => { const X = x + r * t * cos(a), Z = z + r * t * sin(a); return V(X, t === 1 ? H(X, Z) - 0.05 : max(H(X, Z) - 0.02, base + lift(t, a), ahead(a, 0.39) && t < 0.9 ? mouth : 0), Z) }
      const [cx, cy, cw, ch] = crops.turf, uv = v => [(cx + 2 + (cw - 4) * ((v.x - x) / (2 * r) + 0.5)) / size, 1 - (cy + 2 + (ch - 4) * ((v.z - z) / (2 * r) + 0.5)) / size]
      for (let i = 0; i < n; i++) {
        const a = i * 2 * PI / n, b = (i + 1) * 2 * PI / n, front = ahead((a + b) / 2, 0.24)
        for (let j = 1; j < rings.length; j++) {
          if (front && j > 3) continue
          const quad = [p(rings[j], a), p(rings[j], b), p(rings[j - 1], b), p(rings[j - 1], a)]
          prints.face(quad, j === 4 ? 0xcfd6b0 : 0xffffff, quad.flatMap(uv))
          drift.face(quad.map((v, k) => v.clone().setY(v.y + (j === 4 && k < 2 ? 0 : 0.07))), 0xeef3f6, null, [0, 2, 1, 0, 3, 2])
        }
      }
      // The timbered mouth: leaning birch slabs, a sod lintel, and the dark.
      const f = frame(x + (r - 0.62) * cos(a0), H(x + r * cos(a0), z + r * sin(a0)), z + (r - 0.62) * sin(a0), a0 - PI / 2)
      const g = f.local
      solid.face([g(-0.62, -0.25, -0.35), g(0.62, -0.25, -0.35), g(0.5, 1.36, -0.35), g(-0.5, 1.36, -0.35)], 0x14100d)
      for (const s of [-1, 1]) {
        for (let k = 0; k < 3; k++) beam(g(s * (0.68 + k * 0.13), -0.2, 0.32 - k * 0.24), g(s * (0.5 + k * 0.12), 1.4, 0.22 - k * 0.24), 0.17, 0.07, [0xb59a78, 0x8f7354, 0xa58a6a][k])
        solid.face([g(s * 0.62, -0.25, 0.3), g(s * 0.62, -0.25, -0.35), g(s * 0.5, 1.4, -0.35), g(s * 0.5, 1.4, 0.24)], 0x3b2c20)
      }
      for (let k = 0; k < 4; k++) rod(g(-0.95, 1.44 + 0.02 * k, 0.3 - k * 0.17), g(0.95, 1.46 + 0.02 * k, 0.3 - k * 0.17), 0.07, k % 2 ? 0x7d6248 : 0x8f7354)
      for (let k = 0; k < 9; k++) { const u = -0.95 + k * 0.24; plants.meadow.push(...g(u, 1.5, 0.12).toArray(), 0.34 + 0.16 * random()) }
      for (let k = 0; k < 7; k++) { const a = k * 0.9; rod(V(x + 0.45 * cos(a), base + high - 0.12, z + 0.45 * sin(a)), V(x - 0.22 * cos(a), base + high + 0.62 + 0.1 * (k % 3), z - 0.22 * sin(a)), 0.03, k % 2 ? 0x4b3d31 : 0x3a2f27) }
      for (let k = 0; k < 170; k++) {
        const a = random() * 2 * PI, t = 0.2 + 0.8 * Math.sqrt(random())
        if (abs(((a - a0 + 3 * PI) % (2 * PI)) - PI) < 0.34 && t > 0.4) continue
        const q = p(min(t, 0.99), a)
        plants.meadow.push(q.x, q.y - 0.03, q.z, 0.27 + 0.14 * random())
      }
      // Boulders in the yard before it, three with hides thrown over them.
      const hides = [[240.6, 806.6, 0.52, 0.34, 0.42, 0.3, 'fur'], [242.6, 808.2, 0.46, 0.3, 0.38, -0.4, 'hide'], [239.2, 805.4, 0.4, 0.27, 0.34, 1.1, 'fur']]
      for (const [X, Z, w, h, l, a, id] of hides) {
        boulder(X, Z, w * 0.85, h * 0.86, a, 0x8d8a84)
        const q = (i, j) => { const u = i / 3 * (w + 0.2), v = j / 3 * (l + 0.2), px = X + u * cos(a) - v * sin(a), pz = Z + u * sin(a) + v * cos(a), k = hypot(i, j) / 3; return V(px, H(px, pz) + max(0.035, h * 1.02 * Math.sqrt(max(0, 1 - k * k)) + 0.035), pz) }
        const [hx, hy, hw, hh] = crops[id], t = (i, j) => [(hx + 2 + (hw - 4) * (i + 3) / 6) / size, 1 - (hy + 2 + (hh - 4) * (j + 3) / 6) / size]
        for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) prints.face([q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)], 0xffffff, [...t(i, j), ...t(i + 1, j), ...t(i + 1, j + 1), ...t(i, j + 1)])
      }
      for (const [X, Z, w, h, c] of [[239.3, 803.7, 0.34, 0.24, 0x9b958c], [241.6, 805.2, 0.26, 0.17, 0x8a847b], [236.3, 805.9, 0.5, 0.36, 0x948d86], [238.8, 798.4, 0.62, 0.4, 0xa39a90], [237.4, 800.6, 0.8, 0.32, 0x989289], [238.4, 795.8, 0.44, 0.3, 0x8d867d], [236.2, 798.6, 0.5, 0.36, 0xa59b92]]) boulder(X, Z, w, h, X * 3, c)
      const bowl = V(241.5, H(241.5, 806.9), 806.9)
      rod(bowl, bowl.clone().setY(bowl.y + 0.16), 0.2, 0x3a3f2f)
      rod(bowl.clone().setY(bowl.y + 0.16), bowl.clone().setY(bowl.y + 0.17), 0.18, 0xb9b06a)
    }
    {
      // The glass-fronted dome on its round deck.
      const { x, z, r, level } = dome, c = V(x, level, z), look = V(0.62, 0, -0.78)
      const geo = new T.IcosahedronGeometry(r, 2), p = geo.attributes.position, seams = new Set()
      for (let i = 0; i < p.count; i += 3) {
        const pts = [0, 1, 2].map(k => V().fromBufferAttribute(p, i + k)), mid = pts[0].clone().add(pts[1]).add(pts[2]).divideScalar(3)
        if (mid.y < -0.1 * r) continue
        const set = pts.map(q => { const v = q.clone(); if (v.y < 0.02) { v.y = 0; v.setLength(r) } return v.add(c) })
        const out = mid.clone().setY(0).normalize(), clear = out.dot(look) > 0.8 && mid.y < r * 0.62
        solid.face(set, clear ? [0x8fb0c4, 0x9dbccd, 0x86a7bb][i % 3] : [0xf4f5f4, 0xe9ecec, 0xfafaf8, 0xe2e6e7][i / 3 % 4 | 0], null, [0, 1, 2])
        for (let k = 0; k < 3; k++) {
          const a = set[k], b = set[(k + 1) % 3], key = [a, b].map(v => v.toArray().map(n => n.toFixed(2)).join()).sort().join(';')
          if (!seams.has(key)) { seams.add(key); rod(a, b, 0.014, 0xc9cfd1) }
        }
      }
      const n = 16, R = r + 0.35, rim = (k, y) => V(x + R * cos(k * 2 * PI / n), y, z + R * sin(k * 2 * PI / n))
      for (let k = 0; k < n; k++) {
        solid.face([rim(k, level - 0.02), rim(k + 1, level - 0.02), V(x, level - 0.02, z)], 0x8d7a66, null, [0, 1, 2])
        const low = min(H(rim(k).x, rim(k).z), H(rim(k + 1).x, rim(k + 1).z)) - 0.1
        beam(rim(k, level - 0.13), rim(k + 1, level - 0.13), 0.06, 0.2, 0x6f5a48)
        beam(rim(k, low), rim(k, level - 0.1), 0.1, 0.1, 0x5f4c3c)
      }
    }
    {
      // The red shed with a low roof, on timbers.
      const { x, z, wide: w, deep: l, high: h, angle: a, level } = hut, f = frame(x, level, z, a), g = f.local
      const side = (u, v, U, W, color) => { const L = hypot(U - u, W - v) / boardTile[0]; woodwork.face([g(u, 0, v), g(U, 0, W), g(U, h + (W > 0 ? 0.32 : 0), W), g(u, h + (v > 0 ? 0.32 : 0), v)], color, corners([0, L, 0, h / boardTile[1]])) }
      side(-w / 2, l / 2, w / 2, l / 2, 0xb5604a)
      side(w / 2, l / 2, w / 2, -l / 2, 0xa95743)
      side(w / 2, -l / 2, -w / 2, -l / 2, 0xb8624c)
      side(-w / 2, -l / 2, -w / 2, l / 2, 0xa95743)
      cover(g(-w / 2 - 0.3, h - 0.02, -l / 2 - 0.35), g(w / 2 + 0.3, h - 0.02, -l / 2 - 0.35), g(-w / 2 - 0.3, h + 0.38, l / 2 + 0.35), 0x8c9292)
      for (const u of [-w / 2, w / 2]) for (const v of [-l / 2, l / 2]) f.box(u, h / 2 + (v > 0 ? 0.16 : 0), v, 0.12, h + (v > 0 ? 0.32 : 0), 0.12, 0x8f4a3a)
      f.box(1.5, 1.0, l / 2 + 0.02, 0.85, 2.0, 0.05, 0x2c2a2a)
      f.box(-1.2, 1.35, l / 2 + 0.02, 0.62, 0.7, 0.05, white)
      f.box(-1.2, 1.35, l / 2 + 0.05, 0.48, 0.56, 0.02, 0x4a5a62)
      f.box(0, -0.35, 0, w + 0.2, 0.7, l + 0.2, 0x8a7a68)
      f.box(1.5, -0.2, l / 2 + 0.6, 1.3, 0.36, 1.1, 0x9a8064)
    }
    {
      // Two canvas tents on a dark deck, with firewood kept dry below.
      const { x, z, wide: w, deep: l, angle: a, level, pitched } = tents, f = frame(x, level, z, a), g = f.local
      const n = round(l / 0.15)
      for (let i = 0; i < n; i++) { const v = -l / 2 + (i + 0.5) * l / n; beam(g(-w / 2, -0.02, v), g(w / 2, -0.02, v), l / n - 0.008, 0.04, i % 3 ? 0x4b4644 : 0x55504d) }
      for (const v of [-l / 2, l / 2]) beam(g(-w / 2, -0.14, v), g(w / 2, -0.14, v), 0.05, 0.24, 0x35312f)
      for (const u of [-w / 2, w / 2]) beam(g(u, -0.14, -l / 2), g(u, -0.14, l / 2), 0.05, 0.24, 0x35312f)
      for (const u of [-w / 2 + 0.2, -1.5, 1.5, w / 2 - 0.2]) for (const v of [-l / 2 + 0.15, l / 2 - 0.15]) { const p = g(u, 0, v); beam(V(p.x, H(p.x, p.z) - 0.2, p.z), V(p.x, level - 0.1, p.z), 0.14, 0.14, 0x3a3634) }
      for (const { u, w: v, r, h } of pitched) {
        const sides = 12, q = (k, t, bulge = 0) => { const b = k * 2 * PI / sides, R = r * (1 - t) + 0.09 * t + bulge; return g(u + R * cos(b), 0.02 + h * t, v + R * sin(b)) }
        for (let k = 0; k < sides; k++) {
          const uv = crop('canvas'), tone = [0xf6f1e6, 0xe6e0d2, 0xfffaf0, 0xdcd5c6][k % 4]
          for (const [t, s] of [[0, 0.5], [0.5, 0.93]]) prints.face([q(k, t, t ? -0.05 : 0), q(k + 1, t, t ? -0.05 : 0), q(k + 1, s, s < 0.9 ? -0.05 : 0), q(k, s, s < 0.9 ? -0.05 : 0)], tone, uv)
          prints.face([q(k, 0.9, 0.13), q(k + 1, 0.9, 0.13), g(u, h + 0.14, v)], tone, uv.slice(0, 6), [0, 1, 2])
        }
        // The closed flap, laced up the middle, looks down the slope.
        for (let k = 0; k < 9; k++) { const t = 0.08 + k * 0.085, R = r * (1 - t) + 0.09 * t + 0.02; rod(g(u - 0.05, h * t, v + R), g(u + 0.05, h * t + 0.03, v + R), 0.009, 0x8a7a60) }
      }
      for (const [u, v, s] of [[w / 2 - 0.9, l / 2 - 0.8, 1], [0.4, l / 2 - 0.6, 1]]) {
        beam(g(u - 0.45, 0.28, v), g(u + 0.35, 0.26, v), 0.5, 0.04, 0x26262a)
        beam(g(u + 0.35 * s, 0.26, v), g(u + 0.85 * s, 0.72, v), 0.5, 0.04, 0x26262a)
        for (const b of [-0.2, 0.2]) { rod(g(u - 0.4, 0.02, v + b), g(u + 0.1, 0.28, v + b), 0.014, 0x8a8d90); rod(g(u + 0.5, 0.02, v + b), g(u, 0.28, v + b), 0.014, 0x8a8d90) }
      }
      for (const [k, c] of [[0, 0xb8643f], [1, 0xc27348]]) {
        const p = (y) => g(-w / 2 + 0.45 + k * 0.42, y, l / 2 - 0.35 - k * 0.12)
        rod(p(0), p(0.26), 0.12, c)
        for (let i = 0; i < 3; i++) { const o = g(-w / 2 + 0.45 + k * 0.42, 0.42, l / 2 - 0.35 - k * 0.12), s = 0.26, b = i * PI / 3; blooms.face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([m, j]) => V(o.x + m * s * cos(b), o.y + j * s * 0.9, o.z + m * s * sin(b))), 0xffffff, crop(k ? 'geranium' : 'petunia')) }
      }
      const p = g(0.6, 0, l / 2 - 0.55)
      firewood({ local: frame(p.x, 0, p.z, a).on }, 3.2, 3, 15, 0.7, -0.05)
    }
    {
      // One path of field stones that winds in on itself under the pines.
      const { x, z, r } = labyrinth
      for (let ring = 0; ring < 5; ring++) {
        const R = r - 0.12 - ring * 0.74, n = round(2 * PI * R / 0.4), gap = ring % 2 ? 0.4 : 3.5
        for (let i = 0; i < n; i++) {
          const a = i * 2 * PI / n
          if (abs(((a - gap + 3 * PI) % (2 * PI)) - PI) < 0.42 / max(0.7, R) + 0.02) continue
          const X = x + (R + 0.05 * (random() - 0.5)) * cos(a), Z = z + (R + 0.05 * (random() - 0.5)) * sin(a), s = 0.15 + 0.08 * random()
          boulder(X, Z, s, s * 0.72, random() * 6, [0x9a938a, 0x857d74, 0xaaa198, 0x8f7f74][i % 4])
        }
      }
      for (const [X, Z, h, k] of [[250.7, 819.2, 13.5, 1], [243.6, 819.4, 12.1, 1], [252, 812.6, 10.6, 1], [233.6, 791.4, 11.5, 1], [225.2, 795.4, 9.4, 3], [229.5, 818.6, 12.6, 1], [233.2, 817.4, 14, 1], [219.4, 819.6, 12.8, 1], [236.4, 817.6, 11.4, 1], [231.4, 823.4, 13.2, 1], [240.4, 816.4, 9.2, 3]]) plants.trees.push([X, Z, h, k])
    }
    firewood({ local: spot(logs.x, logs.z, logs.angle).on }, logs.long, 6, 19, logs.deep)
    // Charred posts by the track up the hill.
    for (let i = 0; i < 6; i++) { const X = 219.2 + i * 0.9, Z = 802.6 - i * 1.5; rod(V(X, H(X, Z) - 0.2, Z), V(X, H(X, Z) + 0.55 + 0.16 * (i % 3), Z), 0.09, 0x2c2826) }
  }

  // The long building on the slope is known only from above, by its pale
  // roof. It is drawn low, stepping up the hill in five plank bays.
  function stepped() {
    const entry = data.buildings.find(([id]) => id === barn)
    if (!entry) return
    const [a, b, c, d] = entry[1], mixed = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
    const bays = 5
    for (let k = 0; k < bays; k++) {
      const ring = [mixed(d, a, k / bays), mixed(c, b, k / bays), mixed(c, b, (k + 1) / bays), mixed(d, a, (k + 1) / bays)]
      const low = min(...ring.map(p => H(...p))) - 0.4, up = max(...ring.map(p => H(...p))) + 0.95
      // Two bays share the wall of the upper one.
      for (let i = 0; i < 4; i++) {
        if (i === 2 && k < bays - 1) continue
        const p = ring[i], q = ring[(i + 1) % 4], l = hypot(q[0] - p[0], q[1] - p[1])
        woodwork.face([V(p[0], low, p[1]), V(q[0], low, q[1]), V(q[0], up, q[1]), V(p[0], up, p[1])], [0xb09a80, 0xa48e74][k % 2], corners([0, l / boardTile[0], low / boardTile[1], up / boardTile[1]]))
      }
      const eave = (p, y, o = 0.08) => { const m = mixed(ring[0], ring[2], 0.5); return V(p[0] + (p[0] - m[0]) * o, y, p[1] + (p[1] - m[1]) * o) }
      cover(eave(ring[0], up), eave(ring[1], up), eave(ring[3], up + 0.32), k % 2 ? 0x2f6fc0 : 0xf4f8ff)
      if (k === bays - 1) woodwork.face([V(ring[2][0], up, ring[2][1]), V(ring[3][0], up, ring[3][1]), V(ring[3][0], up + 0.3, ring[3][1]), V(ring[2][0], up + 0.3, ring[2][1])], 0x8d745a, corners([0, 6, 0, 0.12]))
    }
  }

  function planting() {
    // Rough grass and fireweed between the paths.
    for (let i = 0; i < 5200; i++) {
      const x = 214 + random() * 50, z = 773 + random() * 58
      if (!farmClearing(x, z) || onMilka(x, z, 0.12)) continue
      const near = hypot(x - 254, z - 797) < 12
      plants.meadow.push(x, H(x, z) - 0.03, z, (near ? 0.16 : 0.26) + 0.36 * random() ** 2)
    }
    const uv = crop('fireweed')
    for (let i = 0; i < 74; i++) {
      const [X, Z, r] = [[232.6, 813.4, 3], [229.4, 811, 2.6], [246.8, 806.2, 1.6], [226, 806.4, 2.2], [235, 802, 1.8]][i % 5]
      const x = X + (random() - 0.5) * 2 * r, z = Z + (random() - 0.5) * 2 * r, a = random() * PI, h = 1.05 + 0.5 * random()
      if (onMilka(x, z, 0.45)) continue
      for (const b of [a, a + PI / 2]) { const p = (s, y) => V(x + s * 0.5 * h * cos(b), H(x, z) - 0.05 + y, z + s * 0.5 * h * sin(b)); blooms.face([p(-1, 0), p(1, 0), p(1, h), p(-1, h)], 0xffffff, uv) }
    }
    for (const [x, d, h, k] of [[-7.6, -1.1, 1.5, 5], [-6.1, -0.9, 1.1, 5], [-8.9, -0.4, 2.0, 5], [7.8, 1.2, 0.8, 5]]) { const p = at(x, 0, d); plants.shrubs.push(p.x, H(p.x, p.z) - 0.05, p.z, h, k, 0.4, 0.6, 0.5) }
  }

  gambrel()
  porchAndVeranda()
  oldHouse()
  for (const { wall, left, right, sill: lo, top } of windows) pane(cafe, wall, left, right, sill + lo, sill + top)
  roadSide()
  hillside()
  stepped()
  planting()

  // Sand, trodden and driven on.
  {
    const parts = new Batch(), white = new T.Color(0xffffff), { west, east, north, south } = sand
    paving(parts, [[west, south, 0, 0], [east, south, 1, 0], [east, north, 1, 1], [west, north, 0, 1]], 0.05, white, H)
    const { material } = parts.finish(scene, sandMap(surface, yard, trails), { transparent: true, alphaTest: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetUnits: -1 })
    material.userData.pavement = true
    material.onBeforeCompile = shader => {
      shader.uniforms.season = season
      shader.fragmentShader = 'uniform vec3 season;\n' + shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.76,.78),season.z*.86);')
    }
  }
  const atlas = milkaPrint(surface)
  for (const [parts, map, options] of [[woodwork, timber(surface)], [rubble, stones(surface)], [prints, atlas, onTrim]]) parts.finish(scene, map, options, true).material.userData.streetObjects = true
  const flowers = blooms.finish(scene, atlas, { alphaTest: 0.42 }, true)
  flowers.material.userData.streetObjects = true
  const snow = drift.finish(scene)
  snow.material.userData.streetObjects = true

  // The room. Its walls are drawn as someone comes near.
  const glass = shopGlass(), shell = { left: 0, right: wide, front: 0, back: long }
  const placed = (name, u, y, w) => { const [x, d] = wallPoint(shell, name, u, w); return [x, y, -d] }
  const { root, update, furnish: rest } = shopInside({ scene, local, angle }, { along: 0, sill, room, doors: milka.doors }, 0x4d4a46, group => furnish(group, surface, glass),
    openings.map(({ wall, left, right, sill: lo, top }) => [...placed(wall, (left + right) / 2, (lo + top) / 2, -0.235), right - left, top - lo, turns[wall]]))
  // The window panes share their glass with the museum cases. Fit
  // their lamps before the first program is linked. Furnishing the
  // room later must not change a shader in the street or the lake.
  const panes = sheets(windows.map(({ wall, left, right, sill: lo, top }) =>
    [...placed(wall, (left + right) / 2, (lo + top) / 2, -0.062), right - left, top - lo, turns[wall]]), glass)
  root.add(lamplit(panes))
  const leaves = milka.doors.map(door => {
    const side = new T.Group()
    side.position.set(...placed(door.wall, 0, 0, 0))
    side.rotation.y = turns[door.wall]
    root.add(side)
    const hinge = leafGroup(side, { x: door.entry.x - door.entry.width / 2, w: door.entry.w })
    hang(hinge, Batch, door.entry, door.wall === 'back' ? 0xe9e1cf : 0xefefea, glass)
    return [door, hinge]
  })
  return Object.assign((eye, state) => {
    for (const [door, hinge] of leaves) hinge.rotation.y = door.rotation(state)
    flowers.visible = season.value.z < 0.5
    snow.visible = !flowers.visible
    update(eye, state)
  }, { furnish: rest })
}

// A panelled leaf with four small panes in its upper half.
function hang(hinge, Batch, { width, height }, color, glass) {
  const { parts, block } = doorBlocks(Batch), w = width - 0.012, tall = height
  for (const x of [0.06, w - 0.06]) block(x, 0.01 + tall / 2, 0, 0.12, tall, 0.056, color)
  for (const [y, h] of [[0.09, 0.16], [0.62, 0.1], [1.16, 0.12], [tall - 0.05, 0.12]]) block(w / 2, y, 0, w - 0.22, h, 0.056, color)
  block(w / 2, 0.6, 0, 0.09, 1.0, 0.054, color)
  block(w / 2, 0.62, 0, w - 0.22, 0.98, 0.022, 0xd9d8d0)
  block(w / 2, 1.58, 0, 0.026, 0.74, 0.03, color)
  block(w / 2, 1.62, 0, w - 0.22, 0.026, 0.03, color)
  for (const s of [-1, 1]) {
    block(w - 0.07, 1.04, s * 0.045, 0.025, 0.09, 0.03, 0x9a9da0)
    block(w - 0.11, 1.05, s * 0.07, 0.12, 0.02, 0.02, 0xb9bdbf)
  }
  parts.finish(hinge, null, {}, true).material.userData.streetObjects = true
  const pane = new T.Mesh(new T.PlaneGeometry(w - 0.22, 0.74), glass)
  pane.position.set(w / 2, 1.58, 0)
  hinge.add(pane)
}
export function* furnish(group, surface, glass) {
  const parts = batch(group, { sides: 14, ball: [12, 8] })
  yield* fitOut({ ...parts, print: milkaPrint(surface, parts), shop: stall(group, 2.3) }, milkaFloor(surface), glass)
  yield* parts.steps()
}
