import { clamp } from './scenery.js'
import { bark, cord, iron, natural, quarried, turf } from './cragField.js'
import { rungs } from './ladders.js'

// Climbing with hands and feet. Nothing here knows about cliffs, boulders or balconies. It gets
// the faces that are drawn near the climber and looks for places to hold and edges to get up on.
// Hands go up a tree, a rope or the iron of a tower. A wall of rock or bricks is not climbed: there
// they only pull the body up on an edge within reach, if it has room to stand.
const { abs, atan, atan2, ceil, cos, exp, floor: whole, hypot, max, min, round, sin, sqrt, tan } = Math
const ease = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

// What the climber sees of the wall in front: columns as wide as a hand and rows of 5 cm, from
// below the boots to as high as an arm reaches. Each cell says how far out the wall stands there.
const columns = 21, rows = 74, across = 0.1, up = 0.05, left = -1, low = -0.7
const column = u => round((u - left) / across), row = v => round((v - low) / up)
const none = -Infinity

// How well a sole or a palm holds where there is no edge at all. The granite of Kuznechnoe is coarse,
// with crystals as big as a fingernail. Fresh faces in the quarry are smoother, and anything built has none.
const rough = { [natural]: 0.3, [quarried]: 0.18, [turf]: 0.45, [bark]: 0.34 }
// Below this there is nothing to hold.
export const least = 0.12
// What hands can hold on to for longer than a pull-up. A rope has knots of its own.
const handy = kind => kind === bark || kind === iron

// `ropes(x, y, z, add)` gives the knots of every rope around a body whose soles are at y.
export function wallView(faces, ropes) {
  const depth = new Float32Array(columns * rows), kinds = new Uint8Array(columns * rows), grip = new Float32Array(columns * rows)
  let soup = new Float32Array(10 * 512), count = 0, judged = true
  const knots = [], knot = (x, y, z) => knots.push({ x, y, z, u: 0, v: y - at.y, w: 0 })
  // Where the view was taken from and which way the wall faces, as a level direction. `tx, tz`
  // runs along the wall to the climber's right.
  const at = { x: NaN, y: 0, z: 0, nx: 0, nz: 1, tx: 1, tz: 0 }
  function add(ax, ay, az, bx, by, bz, cx, cy, cz, kind = 0) {
    if (10 * (count + 1) > soup.length) {
      const more = new Float32Array(2 * soup.length)
      more.set(soup)
      soup = more
    }
    const o = 10 * count++
    soup[o] = ax - at.x; soup[o + 1] = ay - at.y; soup[o + 2] = az - at.z
    soup[o + 3] = bx - at.x; soup[o + 4] = by - at.y; soup[o + 5] = bz - at.z
    soup[o + 6] = cx - at.x; soup[o + 7] = cy - at.y; soup[o + 8] = cz - at.z
    soup[o + 9] = kind
  }
  // The faces around a body, for looks from up to `rise` higher. Each of those begins with the same ones.
  function around(x, y, z, rise) {
    const list = []
    faces(x - 1.7, y + low, z - 1.7, x + 1.7, y + low + rows * up + rise, z + 1.7, (...face) => list.push(face))
    return list
  }
  // Take in everything around a body whose soles are at y, or what `around` has collected before.
  function gather(x, y, z, known) {
    at.x = x
    at.y = y
    at.z = z
    count = knots.length = 0
    if (known) for (const face of known) add(...face)
    else faces(x - 1.7, y + low, z - 1.7, x + 1.7, y + low + rows * up, z + 1.7, add)
    ropes?.(x, y, z, knot)
  }
  // Look at it along the wall's own direction. What stands further out than `front` is something else.
  function draw(nx, nz, front) {
    const l = hypot(nx, nz) || 1
    nx = at.nx = nx / l
    nz = at.nz = nz / l
    const tx = at.tx = nz, tz = at.tz = -nx
    for (const k of knots) {
      k.u = (k.x - at.x) * tx + (k.z - at.z) * tz
      k.w = (k.x - at.x) * nx + (k.z - at.z) * nz
    }
    depth.fill(none)
    for (let o = 0; o < 10 * count; o += 10) {
      const u0 = soup[o] * tx + soup[o + 2] * tz, v0 = soup[o + 1], w0 = soup[o] * nx + soup[o + 2] * nz
      const u1 = soup[o + 3] * tx + soup[o + 5] * tz - u0, v1 = soup[o + 4] - v0, w1 = soup[o + 3] * nx + soup[o + 5] * nz - w0
      const u2 = soup[o + 6] * tx + soup[o + 8] * tz - u0, v2 = soup[o + 7] - v0, w2 = soup[o + 6] * nx + soup[o + 8] * nz - w0
      // Faces that look away are the back of something.
      const area = u1 * v2 - u2 * v1
      if (area < 1e-7) continue
      const from = max(0, ceil((u0 + min(0, u1, u2) - left) / across)), to = min(columns - 1, whole((u0 + max(0, u1, u2) - left) / across))
      const under = max(0, ceil((v0 + min(0, v1, v2) - low) / up)), over = min(rows - 1, whole((v0 + max(0, v1, v2) - low) / up))
      for (let c = from; c <= to; c++) {
        const u = left + c * across - u0
        for (let r = under; r <= over; r++) {
          const v = low + r * up - v0, a = (u * v2 - u2 * v) / area, b = (u1 * v - u * v1) / area
          if (a < -1e-6 || b < -1e-6 || a + b > 1.000001) continue
          const w = w0 + a * w1 + b * w2, k = c * rows + r
          if (w > depth[k] && w <= front) {
            depth[k] = w
            kinds[k] = soup[o + 9]
          }
        }
      }
    }
    judged = false
  }
  // How well each place holds. Fingers pull on whatever steps back as it goes up. The side of a
  // crack or a corner holds less, and bare rock depends on its grain.
  function judge() {
    judged = true
    for (let c = 0, k = 0; c < columns; c++) for (let r = 0; r < rows; r++, k++) {
      const w = depth[k]
      if (w === none) {
        grip[k] = 0
        continue
      }
      const above = r + 2 < rows ? max(depth[k + 1], depth[k + 2]) : w
      const step = above === none ? 0.3 : w - above
      let side = 0
      if (c) side = depth[k - rows] === none ? 0.2 : abs(w - depth[k - rows])
      if (c < columns - 1) side = max(side, depth[k + rows] === none ? 0.2 : abs(w - depth[k + rows]))
      // The grain is not the same everywhere, but it stays with the rock.
      const u = left + c * across, X = at.x + at.tx * u + at.nx * w, Y = at.y + low + r * up, Z = at.z + at.tz * u + at.nz * w
      const bare = (rough[kinds[k]] ?? 0) * (1 + 0.45 * sin(X * 7.1 + Y * 3.3) * sin(Z * 6.7 - Y * 4.9))
      grip[k] = max(bare, ease(0.015, 0.1, step), 0.6 * ease(0.06, 0.16, side))
    }
  }
  return {
    at, depth, kinds, knots, around, gather, draw,
    // Only worked out for a look that ends with a hand on the wall.
    get grip() {
      if (!judged) judge()
      return grip
    },
    // Where a rope passes a height, between the knots above and below.
    ropeAt(v) {
      let above, below
      for (const k of knots) {
        if (k.v >= v && !(above?.v <= k.v)) above = k
        if (k.v <= v && !(below?.v >= k.v)) below = k
      }
      if (!above || !below) return above ?? below
      const f = above.v - below.v > 1e-6 ? (v - below.v) / (above.v - below.v) : 0
      return { u: below.u + (above.u - below.u) * f, w: below.w + (above.w - below.w) * f, v }
    },
    // What the wall is made of at one point, if there is any near it.
    made(u, v) {
      const r = row(v)
      for (const c of [column(u), column(u - across), column(u + across)])
        if (r >= 0 && r < rows && c >= 0 && c < columns && depth[c * rows + r] !== none) return kinds[c * rows + r]
    },
    out(u, v) {
      const c = column(u), r = row(v)
      return c < 0 || r < 0 || c >= columns || r >= rows ? none : depth[c * rows + r]
    },
    // How far out an upright body has to stand, so that nothing between two heights is inside it.
    clear(u, from, to, radius) {
      let need = none
      const last = min(rows - 1, row(to))
      for (let c = max(0, ceil((u - radius - left) / across)); c <= min(columns - 1, whole((u + radius - left) / across)); c++) {
        const d = left + c * across - u, more = sqrt(max(0, radius * radius - d * d))
        for (let r = max(0, row(from)); r <= last; r++) need = max(need, depth[c * rows + r] + more)
      }
      return need
    },
    // How much of the wall sticks out further than a body that is w away from it, in cells.
    over(u, from, to, radius, w) {
      let found = 0
      const last = min(rows - 1, row(to))
      for (let c = max(0, ceil((u - radius - left) / across)); c <= min(columns - 1, whole((u + radius - left) / across)); c++) {
        const d = left + c * across - u, more = sqrt(max(0, radius * radius - d * d))
        for (let r = max(0, row(from)); r <= last; r++) found += depth[c * rows + r] + more > w
      }
      return found
    },
    // How far out the wall is on average between two heights, and how much of it there is. What
    // lies more than `thick` behind its front is only seen through a lattice, like the other side
    // of a tower.
    mean(u, half, from, to, thick = Infinity) {
      const first = max(0, column(u - half)), last = min(columns - 1, column(u + half)), bottom = max(0, row(from)), top = min(rows - 1, row(to))
      let sum = 0, found = 0, all = 0, front = none
      if (thick < Infinity) for (let c = first; c <= last; c++) for (let r = bottom; r <= top; r++) front = max(front, depth[c * rows + r])
      for (let c = first; c <= last; c++)
        for (let r = bottom; r <= top; r++, all++) if (depth[c * rows + r] !== none && depth[c * rows + r] >= front - thick) {
          sum += depth[c * rows + r]
          found++
        }
      return { out: found ? sum / found : none, share: all ? found / all : 0 }
    },
    // How far out the bars of a lattice are, if both hands find some at about every other height
    // between two. There may be nothing but air in the middle.
    bars(from, to, thick) {
      const bottom = max(0, row(from)), top = min(rows - 1, row(to)), l = column(-0.55), r = column(0.55)
      let sum = 0, found = 0, front = none
      for (let c = l; c <= r; c++) for (let k = c * rows + bottom; k <= c * rows + top; k++) front = max(front, depth[k])
      for (const [first, last] of [[l, column(-0.1)], [column(0.1), r]]) {
        let levels = 0
        for (let i = bottom; i <= top; i++) {
          const before = found
          for (let c = first; c <= last; c++) if (depth[c * rows + i] !== none && depth[c * rows + i] >= front - thick) {
            sum += depth[c * rows + i]
            found++
          }
          if (found > before) levels++
        }
        if (levels < 0.4 * (top - bottom + 1)) return none
      }
      return sum / found
    },
    // How far the wall turns to the right of the way it is looked at. Past an outer corner it
    // counts as falling back, so that the body goes round it.
    turned(u, from, to) {
      const first = max(0, column(u - 0.4)), last = min(columns - 1, column(u + 0.4))
      let top = 0, bottom = 0
      for (let r = max(0, row(from)); r <= min(rows - 1, row(to)); r += 2) {
        let nearest = none, furthest = Infinity
        for (let c = first; c <= last; c++) if (depth[c * rows + r] !== none) {
          nearest = max(nearest, depth[c * rows + r])
          furthest = min(furthest, depth[c * rows + r])
        }
        if (nearest === none) continue
        const lost = max(furthest - 0.35, nearest - 0.7)
        // Gaps between the bars of a lattice say nothing about where it turns.
        let from = first, to = last
        while (depth[from * rows + r] < nearest - 0.7) from++
        while (depth[to * rows + r] < nearest - 0.7) to--
        let n = 0, d = 0, w = 0, dd = 0, dw = 0
        for (let c = first; c <= last; c++) {
          if (c > from && c < to && depth[c * rows + r] < nearest - 0.7) continue
          const a = left + c * across - u, b = max(depth[c * rows + r], lost)
          n++
          d += a
          w += b
          dd += a * a
          dw += a * b
        }
        top += dw - d * w / n
        bottom += dd - d * d / n
      }
      return bottom ? -atan(top / bottom) : 0
    },
    // Exactly how far out the wall is at one point. The cells above are too coarse for a fingertip.
    exact(u, v, front) {
      const { nx, nz, tx, tz } = at
      let out = none
      for (let o = 0; o < 10 * count; o += 10) {
        const v0 = soup[o + 1], v1 = soup[o + 4], v2 = soup[o + 7]
        if (v < min(v0, v1, v2) || v > max(v0, v1, v2)) continue
        const u0 = soup[o] * tx + soup[o + 2] * tz, u1 = soup[o + 3] * tx + soup[o + 5] * tz, u2 = soup[o + 6] * tx + soup[o + 8] * tz
        const area = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0)
        if (area < 1e-7) continue
        const a = ((u - u0) * (v2 - v0) - (u2 - u0) * (v - v0)) / area, b = ((u1 - u0) * (v - v0) - (u - u0) * (v1 - v0)) / area
        if (a < -1e-6 || b < -1e-6 || a + b > 1.000001) continue
        const w0 = soup[o] * nx + soup[o + 2] * nz
        const w = w0 + a * (soup[o + 3] * nx + soup[o + 5] * nz - w0) + b * (soup[o + 6] * nx + soup[o + 8] * nz - w0)
        if (w > out && w <= front) out = w
      }
      return out
    },
    // How far somebody gets on the way from one point to another before they are inside the rock, as
    // a part of it. That counts whichever way it looks, so also what is beside them or behind their
    // back. The branches of a tree give way.
    way(u, v, w, u1, v1, w1) {
      const { nx, nz, tx, tz } = at, x = tx * u + nx * w, z = tz * u + nz * w, dx = tx * (u1 - u) + nx * (w1 - w), dy = v1 - v, dz = tz * (u1 - u) + nz * (w1 - w)
      let first = 1
      for (let o = 0; o < 10 * count; o += 10) {
        if (soup[o + 9] === bark) continue
        const ax = soup[o], ay = soup[o + 1], az = soup[o + 2], bx = soup[o + 3] - ax, by = soup[o + 4] - ay, bz = soup[o + 5] - az, cx = soup[o + 6] - ax, cy = soup[o + 7] - ay, cz = soup[o + 8] - az
        const px = by * cz - bz * cy, py = bz * cx - bx * cz, pz = bx * cy - by * cx, det = px * dx + py * dy + pz * dz
        // Towards the front of the face only. Whoever comes from behind it is on the way out.
        if (det > -1e-9) continue
        const X = x - ax, Y = v - ay, Z = z - az, along = -(px * X + py * Y + pz * Z) / det
        if (along < 0 || along >= first) continue
        const qx = dy * Z - dz * Y, qy = dz * X - dx * Z, qz = dx * Y - dy * X
        const i = (cx * qx + cy * qy + cz * qz) / det, j = -(bx * qx + by * qy + bz * qz) / det
        if (i > -1e-6 && j > -1e-6 && i + j < 1.000001) first = along
      }
      return first
    },
    // The highest face that looks up over a point, between two heights.
    top(x, z, from, to) {
      let y = none
      const X = x - at.x, Z = z - at.z
      for (let o = 0; o < 10 * count; o += 10) {
        const a = soup[o + 3] - soup[o], b = soup[o + 5] - soup[o + 2], c = soup[o + 6] - soup[o], d = soup[o + 8] - soup[o + 2]
        const det = a * d - b * c
        if (det > -1e-7) continue
        const px = X - soup[o], pz = Z - soup[o + 2], i = (px * d - pz * c) / det, j = (pz * a - px * b) / det
        if (i < -1e-6 || j < -1e-6 || i + j > 1.000001) continue
        const h = at.y + soup[o + 1] + i * (soup[o + 4] - soup[o + 1]) + j * (soup[o + 7] - soup[o + 1])
        if (h >= from && h <= to && h > y) y = h
      }
      return y
    },
  }
}

// The build of whoever climbs, in metres: the height of the shoulders and the hips, how far a hand
// or a boot gets from there, the room for the chest and how far the arms keep it off the wall.
// In the open air a rope is only so far in front of the chest.
const shoulder = 1.44, hip = 0.88, arm = 0.86, leg = 0.98, chest = 0.3, straight = 0.18, hanging = 0.14
// How much higher than in front of the chest an edge can be for both hands to pull the body up on it.
const stretch = 0.8
// Less steep than this it is walked up.
export const walkable = 0.62
// The heights of the knees, the chest and the eyes, none of which goes through rock.
const heights = [0.3, 1, 1.6]

// A knot in a rope holds better than most rock, and a boot is pressed flat against the wall by it.
// Whoever lets the rope run goes down this fast.
const knotted = 0.92, braced = 0.5, running = 3.3

// `floorAt(x, z, y)` is the highest place to stand there that is not above y. `wet` is 1 in rain or
// by the water and `cold` is 1 in winter.
export function climber({ ladders = [], faces, ropes, floorAt, wet = () => 0, cold = () => 0, chance = Math.random, reduced = false }) {
  const view = wallView(faces, ropes), { at } = view, steps = rungs(ladders)
  // `apart` is how far the last body that `begin` was asked about has to stand back from the wall.
  let owner = null, apart = 0

  function look(c) {
    const moved = hypot(c.x - at.x, c.y - at.y, c.z - at.z)
    if (owner === c && moved < 0.28 && abs(c.turn) < 0.1) return
    // Which way it has turned the last time that it was looked at from a new side.
    if (abs(c.turn) >= 0.1) c.way = c.turn
    if (owner !== c || !(moved < 0.28)) gather(c)
    view.draw(c.nx, c.nz, (c.x - at.x) * c.nx + (c.z - at.z) * c.nz + 0.55)
    c.turn = 0
    owner = c
  }
  const gather = (c, known) => view.gather(c.x, c.y, c.z, known)
  const place = (u, v, w) => ({ x: at.x + at.tx * u + at.nx * w, y: at.y + v, z: at.z + at.tz * u + at.nz * w })
  // Sweat, rain and ice take more from a rough wall than from a good edge.
  const worth = (q, slip) => q * (1 - slip * (0.42 - 0.26 * q))

  const reaches = ({ side, hand }, u, v, out, hu, hv, hw) => hypot(hu - u - side * 0.18, hv - v - (hand ? shoulder : hip), hw - out + 0.1) <= (hand ? arm : leg)
  // The best knot of a rope for a hand or a boot. The other one has its own.
  function knotFor(limb, u, v, out, wantV) {
    let best, most = none
    for (const k of view.knots) {
      if (limb.pair.cord && hypot(limb.pair.x - k.x, limb.pair.y - k.y, limb.pair.z - k.z) < 0.1 || !reaches(limb, u, v, out, k.u, k.v, k.w)) continue
      const score = 1.2 - 0.95 * hypot(max(0, abs(k.u - u) - 0.2), k.v - wantV)
      if (score > most) {
        most = score
        best = k
      }
    }
    return best && { ...best, score: most, q: limb.hand ? knotted : 0.35, kind: cord, cord: true, bare: false, ax: at.nx, ay: 0, az: at.nz }
  }
  // The best place for a hand or a boot of a body at u, v and w that is on its way du, dv. `held` is
  // true while a hand is on a rope.
  function find(limb, u, v, w, du, dv, held = false) {
    const { side, hand } = limb, { grip } = view
    const wantU = u + side * (hand ? 0.24 : 0.16) + (hand ? 0.34 : 0.22) * du
    const wantV = v + (hand ? 1.62 + (dv > 0 ? 0.5 : 0.4) * dv : 0.16 + (dv > 0 ? 0.36 : 0.12) * dv)
    // The chest leans in over a slab.
    const lean = clamp(w - view.out(u, v + 1.2) - 0.45, 0, 0.6), out = w - (hand ? lean : lean / 2)
    let best = null, most = none
    for (let c = max(0, column(wantU - 0.4)); c <= min(columns - 1, column(wantU + 0.4)); c++) {
      const cu = left + c * across
      // Hands and feet do not cross.
      if ((cu - u) * side < -0.06) continue
      for (let r = max(0, row(wantV - 0.42)); r <= min(rows - 1, row(wantV + 0.42)); r++) {
        const k = c * rows + r, q = grip[k]
        if (q < least || hand && !handy(view.kinds[k])) continue
        const cv = low + r * up
        if (!reaches(limb, u, v, out, cu, cv, view.depth[k])) continue
        const score = q - 0.95 * hypot(cu - wantU, cv - wantV)
        if (score > most) {
          most = score
          best = k
        }
      }
    }
    const knot = view.knots.length && (hand || held && best === null) ? knotFor(limb, u, v, out, wantV) : null
    if (hand && knot?.score > most) return knot
    if (best === null) {
      // With a rope in the hands a sole only has to be pressed against the wall.
      const flat = held ? view.exact(wantU, wantV + 0.1, w + 0.3) : none
      if (hand || flat === none || !reaches(limb, u, v, out, wantU, wantV + 0.1, flat)) return hand ? undefined : knot ?? undefined
      return { ...place(wantU, wantV + 0.1, flat), u: wantU, v: wantV + 0.1, q: braced, kind: 0, bare: true, ax: at.nx, ay: 0, az: at.nz }
    }
    const c = whole(best / rows), hu = left + c * across, base = low + (best - c * rows) * up, front = view.depth[best] + 0.03
    // Fingers and soles go right on the edge, where the wall steps back.
    let hv = base, hw = view.depth[best]
    for (let d = 0.01; d < 2.2 * up; d += 0.01) {
      const w = view.exact(hu, base + d, front)
      if (w < hw - 0.012) break
      hv = base + d
      hw = w
    }
    // On a bare face there is no edge to find, and the hand or the sole lies flat on it.
    const bare = hv > base + 2 * up
    if (bare) {
      hv = base
      hw = view.depth[best]
    }
    // Which way the rock under the fingers faces. Below an edge that is the face that it crowns.
    const near = (du, dv) => view.exact(hu + du, hv + dv, hw + 0.12), under = near(0, -0.08), l = near(-0.05, -0.04), r = near(0.05, -0.04)
    const slope = under === none ? 0 : clamp((hw - under) / 0.08, -1.3, 0.6), turn = l === none || r === none ? 0 : clamp((r - l) / 0.1, -0.8, 0.8), long = hypot(1, slope, turn)
    return { ...place(hu, hv, hw), u: hu, v: hv, q: held && !hand ? max(braced, grip[best]) : grip[best], kind: view.kinds[best], bare,
      ax: (at.nx - turn * at.tx) / long, ay: -slope / long, az: (at.nz - turn * at.tz) / long }
  }
  function send(limb, hold, time) {
    limb.fx = limb.x
    limb.fy = limb.y
    limb.fz = limb.z
    limb.left = limb.bare
    limb.bx = limb.ax
    limb.by = limb.ay
    limb.bz = limb.az
    limb.x = hold.x
    limb.y = hold.y
    limb.z = hold.z
    limb.ax = hold.ax
    limb.ay = hold.ay
    limb.az = hold.az
    limb.q = hold.q
    limb.kind = hold.kind
    limb.cord = !!hold.cord
    limb.bark = hold.kind === bark
    limb.bare = hold.bare
    limb.t = 0
    limb.time = time
  }

  // Take hold of a wall ahead, in the direction dx, dz. Gives back the climb, or a word on why not:
  // 'far' without a wall or without room in front of it, 'slope' where it can be walked up and
  // 'smooth' where hands find nothing to climb by, as on any rock. The wall is looked for between two heights, from `front` ahead of the
  // body to `far` behind that. Whoever comes down from above starts on rounder rock, up to a lean of
  // `slab`. `known` is what
  // `around` has found here.
  function begin(x, y, z, dx, dz, { far = 0.95, front = 0.3, from = 0.9, to = 1.7, slab = walkable, known } = {}) {
    const ladder = steps.at(x, y, z, dx, dz)
    if (ladder) return steps.begin(ladder, y)
    const c = { x, y, z, nx: -dx, nz: -dz, turn: 0, turning: 0, vu: 0, vv: 0, lean: 0, hold: 0, foot: 0, stuck: 0, age: 0, slipped: 0, stood: false, sway: 0, caught: null, rope: false, run: 0, hop: 0 }
    owner = null
    apart = 0
    gather(c, known)
    view.draw(-dx, -dz, front)
    for (let pass = 0; pass < 2; pass++) {
      const a = view.turned(0, from - 0.2, to + 0.1), s = sin(a), k = cos(a), { nx, nz } = at
      if (abs(a) > 1.05) return 'far'
      view.draw(nx * k + nz * s, nz * k - nx * s, front)
    }
    c.nx = at.nx
    c.nz = at.nz
    const thick = 0.3 + (to - from) * tan(slab), middle = view.mean(0, 0.2, from, to, thick), wall = middle.share < 0.55 ? view.bars(from, to, thick) : middle.out
    // A rope in front of the chest will do, whatever is behind it.
    const line = view.knots.length ? view.ropeAt((from + to) / 2) : null, rope = line && abs(line.u) < 0.5 && line.w > -far && line.w < front + 0.3
    if (!rope && wall < -far) return 'far'
    if (dx * -c.nx + dz * -c.nz < 0.45) return 'far'
    c.lean = leaning(0, 0)
    if (c.lean > slab && !rope) return 'slope'
    const need = view.clear(0, 0.2, 1.9, chest)
    let w = max(0, need, rope ? line.w + hanging : none)
    // There can be more rock behind somebody's back. In a crack that is too narrow for a body nobody
    // begins to climb.
    if (w) for (const h of heights) w = min(w, max(0, view.way(0, h, 0, 0, h, w + 0.2) * (w + 0.2) - 0.2))
    if (!rope && (need > w + 0.42 || heights.some(h => view.way(0, h, w, 0, h, w + 0.25) < 1))) return 'far'
    apart = w
    c.x += c.nx * w
    c.z += c.nz * w
    c.limbs = [-1, 1, -1, 1].map((side, i) => ({ side, hand: i < 2, x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 0, ax: c.nx, ay: 0, az: c.nz, bx: c.nx, by: 0, bz: c.nz, q: 0, kind: 0, cord: false, bare: false, left: true, t: 1, time: 0.2 }))
    c.limbs.forEach((limb, i) => { limb.pair = c.limbs[i ^ 1] })
    for (const limb of c.limbs) {
      const hold = find(limb, 0, 0, w, 0, limb.hand ? 0.25 : 0, c.rope)
      if (!hold) {
        if (limb.hand) return 'smooth'
        Object.assign(limb, place(limb.side * 0.15, 0.1, view.out(limb.side * 0.15, 0.1)))
        if (!Number.isFinite(limb.x)) Object.assign(limb, place(limb.side * 0.15, 0.1, w - chest))
        continue
      }
      // Hands come up from the sides as the body arrives.
      Object.assign(limb, place(limb.side * 0.25, limb.hand ? 1.2 : 0.05, 0))
      send(limb, hold, 0.16)
      c.rope ||= limb.hand && limb.cord
    }
    c.hold = (c.limbs[0].q + c.limbs[1].q) / 2
    owner = c
    return c
  }
  // How far the wall leans back, as an angle from upright. An overhang leans the other way.
  function leaning(u, v) {
    const feet = view.mean(u, 0.25, v + 0.25, v + 0.65, 0.7), hands = view.mean(u, 0.25, v + 1.3, v + 1.8, 0.7)
    if (!feet.share || !hands.share) return 0
    return atan2(feet.out - hands.out, 1.1)
  }
  // Somewhere to stand over the edge, low enough to press the body up to it and with room for a
  // body there. A narrow ledge with more wall behind it is only a rest on the way.
  function overEdge(u, v, w) {
    for (let d = 0.3; d < 1.4; d += 0.11) {
      const p = place(u, v, w - d), top = floorAt(p.x, p.z, p.y + 1.36)
      if (!(top > p.y + 0.12)) continue
      const level = (a, b) => abs(floorAt(p.x + at.tx * a + at.nx * b, p.z + at.tz * a + at.nz * b, top + 0.4) - top) < 0.24
      if (!level(0.16, 0) || !level(-0.16, 0) || !level(0, -0.18) || !level(0, 0.1)) continue
      const h = top - at.y
      if (view.clear(u, h + 0.3, h + 1.7, 0.2) > w - d + 0.06) continue
      const wall = view.mean(u, 0.2, h + 0.9, h + 1.6)
      if (wall.share > 0.5 && wall.out > w - d - 0.55) continue
      return { x: p.x, z: p.z, top, kind: view.made(u, h - 0.1) ?? view.made(u, h - 0.3) }
    }
  }

  // The top of something too thin to stand on, such as a fence or the side of a wagon: how high it
  // is, and a place behind it for the body, with nothing in between.
  function thin(u, v, w) {
    const wall = h => view.mean(u, 0.15, h, h + up).out, near = w - chest - 0.5
    let h = v + 1.6
    while (h > v + 0.3 && !(wall(h) > near)) h -= up
    if (h <= v + 0.3 || h > v + 1.45 || view.clear(u, h + 2 * up, h + 1.5, 0.22) > w - 1.15) return
    // The top of a tree or of a post is nothing to go over. It takes a rail, or boards side by side.
    if (view.made(u, h) === bark || ![0, 1, 2].some(i => view.mean(u, 0.3, h - i * up, h - i * up).share > 0.5)) return
    const front = wall(h), y = at.y + h
    let deep = 0.05
    for (let d = 0.05; d < 0.65 && d < deep + 0.15; d += 0.05) {
      const p = place(u, h, front - d)
      if (floorAt(p.x, p.z, y + 0.3) > y - 0.2) deep = d
    }
    if (deep > 0.55) return
    const { x, z } = place(u, h, front - deep - 0.42)
    return { x, z, lip: y + up, far: w - front, nx: at.nx, nz: at.nz }
  }

  const seen = limb => ({ u: (limb.x - at.x) * at.tx + (limb.z - at.z) * at.tz, v: limb.y - at.y })
  // Send a hand and a boot on to new holds if they lag behind a body at u, v and w that is on its
  // way du, dv. Says whether the hands get anywhere. One hand moves at a time, and so do the feet.
  function crawl(c, u, v, w, du, dv, hurry) {
    const [lh, rh, lf, rf] = c.limbs
    let found = true
    if ((du || dv) && lh.t === 1 && rh.t === 1) {
      // A hand that stayed behind round a corner holds the body back, whichever way it goes.
      const stray = h => {
        const { u: hu, v: hv } = seen(h)
        return hypot(hu - u - h.side * 0.18, hv - v - shoulder) > arm + 0.02
      }
      const lag = h => {
        const { u: hu, v: hv } = seen(h)
        return stray(h) ? 1 : du * (u + h.side * 0.24 - hu) + dv * (v + (dv > 0 ? 1.62 : 1.45) - hv)
      }
      const p = lag(lh), q = lag(rh)
      if (max(p, q) > 0.14) {
        found = false
        for (const limb of p > q ? [lh, rh] : [rh, lh]) {
          const hold = find(limb, u, v, w, du, dv, c.rope), old = seen(limb)
          // Only for a hold that brings the climber on.
          if (!hold || !stray(limb) && du * (hold.u - old.u) + dv * (hold.v - old.v) < 0.1) continue
          send(limb, hold, (0.15 + 0.14 * (1 - hold.q)) / (hurry ? 1.35 : 1))
          found = true
          break
        }
      }
    }
    if (lf.t === 1 && rf.t === 1) {
      const lag = f => {
        const { u: fu, v: fv } = seen(f)
        return hypot(u + f.side * 0.16 - fu, v + 0.18 - fv)
      }
      const p = lag(lf), q = lag(rf), foot = p > q ? lf : rf
      if (max(p, q) > 0.24) {
        const hold = find(foot, u, v, w, du, dv, c.rope)
        if (hold && hypot(hold.x - foot.x, hold.y - foot.y, hold.z - foot.z) > 0.08) send(foot, hold, 0.18)
        // Without a hold the sole only scrapes along the wall.
        else if (max(p, q) > 0.5) foot.q = 0
      }
    }
    return found
  }
  function swing(c, t) {
    c.caught = null
    for (const limb of c.limbs) if (limb.t < 1) {
      limb.t = min(1, limb.t + t / limb.time)
      if (limb.t === 1) c.caught = limb
    }
  }

  // In a hurry down a rope both hands let it run, and the boots push off the wall again and again.
  // Gives back how far the body is off the wall.
  function slide(c, t, u, v, w, down) {
    const [lh, rh, lf, rf] = c.limbs, runs = down && lh.cord && rh.cord && view.knots.some(k => k.v < v + 0.4)
    c.run += ((runs ? 1 : 0) - c.run) * (1 - exp((runs ? -4 : -14) * t))
    if (!runs) {
      if (c.run < 0.03) c.run = c.hop = 0
      return 0
    }
    const soon = 1 - exp(-16 * t), put = (limb, hu, hv, hw, bare) => {
      Object.assign(limb, place(hu, hv, hw), { t: 1, ax: at.nx, ay: 0, az: at.nz, bare })
    }
    // One hand above the head and the other by the chest, which brakes.
    for (const [hand, high] of [[lh, 1.55], [rh, 1.14]]) {
      const hv = seen(hand).v, now = hv + (v + high - hv) * soon, p = view.ropeAt(now)
      put(hand, p.u, now, p.w, false)
    }
    const wall = view.clear(u, v + 0.2, v + 0.6, 0.2) - 0.2, before = c.hop
    if (w - wall > 1.1) {
      // In the open air they squeeze the rope.
      for (const [foot, high] of [[lf, 0.3], [rf, 0.12]]) {
        const p = view.ropeAt(v + high)
        put(foot, p.u, v + high, p.w, false)
      }
      return 0
    }
    c.hop += 1.35 * t
    c.kick = whole(c.hop) > whole(before)
    const off = 0.44 * c.run * abs(sin(Math.PI * c.hop))
    for (const foot of [lf, rf]) {
      const { u: fu, v: fv } = seen(foot), fw = (foot.x - at.x) * at.nx + (foot.z - at.z) * at.nz
      put(foot, fu + (u + foot.side * 0.15 - fu) * soon, fv + (v + 0.34 - fv) * soon, fw + (wall + max(0, off - 0.12) - fw) * soon, true)
    }
    return off
  }

  // Move for t seconds. `side` and `lift` are the way to go along the wall, from -1 to 1. `arms` is
  // the strength that is left, from 1 to 0. Gives back what happened, if anything did:
  //   { stand }   the boots are on something to stand on
  //   { over }    the body can go over the edge, to a place { x, z, top }
  //   { across }  the hands are on top of something thin, and there is room behind it, see `thin`
  //   { off }     there is no wall here any more
  //   { slip }    a boot or a hand came off, and the body dropped a little
  function advance(c, t, side, lift, hurry, arms, gripFactor = 1) {
    if (c.ladder) return steps.advance(c, t, side, lift, hurry, arms, floorAt)
    look(c)
    const slippery = max(wet(c.x, c.y, c.z), 0.7 * cold())
    const more = max(1, hypot(side, lift)), du = side / more, dv = lift / more, going = hypot(du, dv) > 0.1
    let u = (c.x - at.x) * at.tx + (c.z - at.z) * at.tz, v = c.y - at.y, w = (c.x - at.x) * at.nx + (c.z - at.z) * at.nz
    const [lh, rh] = c.limbs
    c.age += t
    c.turning = 0
    swing(c, t)
    const planted = lh.t === 1 && rh.t === 1
    const hold = (worth(lh.q, slippery) + worth(rh.q, slippery)) / 2
    c.hold += (hold * gripFactor - c.hold) * (1 - exp(-8 * t))
    c.lean += (leaning(u, v) - c.lean) * (1 - exp(-6 * t))
    const slab = ease(0.08, 0.55, c.lean), roof = ease(0.03, 0.5, -c.lean)
    // Reach, then pull. A steady glide would feel like a lift.
    const beat = reduced || !going ? 1 : planted ? 1.25 : 0.75
    const pace = (0.5 + 0.8 * c.hold) * (1 + 0.3 * slab) * (1 - 0.4 * roof) * (hurry ? 1.5 : 1) * (0.55 + 0.45 * ease(0, 0.25, arms)) * beat
    const quick = 1 - exp(-12 * t)
    c.kick = false
    const off = c.rope || c.run ? slide(c, t, u, v, w, hurry && dv < -0.5) : 0
    c.vu += (du * pace * 0.9 - c.vu) * quick
    c.vv += (dv * (pace + (running - pace) * c.run) - c.vv) * quick
    if (!going && hypot(c.vu, c.vv) < 0.01) c.vu = c.vv = 0

    // Nobody gets further from a hold than their arm is long, or presses down much below the chest.
    const held = [lh, rh].filter(h => h.t === 1).map(h => ({ ...seen(h), side: h.side }))
    const far = (h, a, b) => hypot(h.u - a - h.side * 0.18, h.v - b - shoulder)
    const free = (a, b) => held.every(h => !(far(h, a, b) > arm && far(h, a, b) > far(h, u, v)) && !(b > v && h.v < b + 0.72))
    let a = u + c.vu * t, b = v + c.vv * t
    // Whoever holds a rope hangs under it.
    const line = c.rope ? view.ropeAt(b + 1.3) : null
    if (line && abs(du) < 0.3) a += (line.u - a) * (1 - exp((c.run > 0.3 || view.out(line.u, b + 1) === none ? -4 : -1.2) * t))
    if (c.run < 0.3 && !free(a, b)) {
      if (free(a, v)) b = v
      else if (free(u, b)) a = u
      else {
        a = u
        b = v
      }
      if (a === u) c.vu = 0
      if (b === v) c.vv = 0
    }
    // Rock beside the chest is not in front of it. In a corner or a crack there is mostly room for the
    // body a little to the side.
    const room = (a, b) => {
      const need = view.clear(a, b + 0.2, b + 1.92, chest)
      if (need > w + 0.06) for (const d of [0.1, -0.1, 0.2, -0.2, 0.3, -0.3]) {
        const there = view.clear(a + d, b + 0.2, b + 1.92, chest)
        if (there > none && there < w + 0.06) return [a + clamp(d, -1.6 * t, 1.6 * t), there]
      }
      return [a, need]
    }
    // Go round what sticks out, but not round half a metre of it.
    const wish = [a, b]
    let need, bulge = none
    ;[a, need] = room(a, b)
    // It keeps the body in front of it, with or without a wall.
    if (line) need = max(need, line.w + hanging)
    if (dv < 0 && need > w + 0.1 && need < w + 0.85) {
      // On the way down the body leans out over a bulge first, and then goes past it.
      const here = view.clear(u, v + 0.2, v + 1.92, chest)
      if (need > here + 0.1) {
        bulge = need
        need = here
        a = u
        b = v
        c.vu = c.vv = 0
      }
    }
    if (need === none || need > w + 0.42) {
      const [aside, there] = room(u, v), still = max(there, line ? line.w + hanging : none)
      if (still === none) return { off: true }
      // On the way down the boots arrive on a ledge that sticks out below.
      const ledge = dv < 0 ? floorAt(c.x, c.z, c.y + 0.6) : none
      if (ledge > c.y - 0.02) {
        c.y = ledge
        return { stand: true }
      }
      // One part of the move may fit where all of it does not: along below a roof, or up beside a
      // corner. Whoever is jammed under a bulge can go wherever there is not more of it.
      const tight = still > w + 0.42, over = (p, q) => view.over(p, q + 0.2, q + 1.92, chest, w + 0.06), much = tight && over(u, v)
      const part = [wish, [wish[0], v], [u, wish[1]]].find(([p, q]) => {
        if (p === u && q === v) return
        if (tight) return over(p, q) <= much
        const n = view.clear(p, q + 0.2, q + 1.92, chest)
        return n > none && n <= w + 0.42
      })
      if (part) {
        if (part[0] === u) c.vu = 0
        if (part[1] === v) c.vv = 0
        b = part[1]
        ;[a, need] = tight ? [part[0], still] : room(...part)
      } else {
        a = aside
        b = v
        c.vu = c.vv = 0
        need = still
      }
      if (!part || a === u && b === v) c.stuck += t
    }
    // Good holds are held with straight arms. That is easier, and shows more of the wall.
    const stand = max(bulge + 0.02, need + straight * (1 - 0.7 * roof) + off)
    const was = w
    w += min((stand - w) * (1 - exp(-(stand > w ? 14 : 6) * t)), (bulge > none ? 1.5 : 3) * t)
    w = max(w, min(need - 0.05, was + 3 * t))
    // Rock beside the body or behind it is in the way too, whichever way it looks. Then only one part
    // of the move is made, or none.
    const past = (a, w) => {
      const d = hypot(a - u, w - was)
      return d < 1e-5 || heights.every(h => view.way(u, v + h, was, a + (a - u) / d * 0.2, v + h, w + (w - was) / d * 0.2) === 1)
    }
    if (!past(a, w)) {
      if (past(a, was)) w = was
      else {
        a = u
        if (!past(u, w)) w = was
      }
    }
    // A chimney can close in on the way up or down. Where the body would be stuck, it stops before.
    if (b !== v) {
      const space = b => min(...heights.map(h => min(view.way(a, b + h, w, a, b + h, w + 0.18), view.way(a, b + h, w, a + 0.18, b + h, w), view.way(a, b + h, w, a - 0.18, b + h, w))))
      const left = heights.some(h => view.way(a, v + h, w, a, b + h, w) < 1) ? 0 : space(b)
      if (left < 0.8 && left < space(v)) {
        b = v
        c.vv = 0
      }
    }
    u = a
    v = b
    c.x = at.x + at.tx * u + at.nx * w
    c.y = at.y + v
    c.z = at.z + at.tz * u + at.nz * w

    // Face the wall as it turns.
    let turn = view.turned(u, v + 0.6, v + 1.8)
    // From another side a rough wall seems to face another way. Only a real corner turns the body
    // back, and no corner is worth less than three degrees. So the view does not sway.
    if (turn * c.way < 0 && abs(turn) < 0.35) turn = 0
    const before = c.turn, lag = turn - before
    c.turn += clamp((lag - clamp(lag, -0.05, 0.05)) * (1 - exp(-5 * t)), -2.4 * t, 2.4 * t)
    c.nx = at.nx * cos(c.turn) + at.nz * sin(c.turn)
    c.nz = at.nz * cos(c.turn) - at.nx * sin(c.turn)
    c.turning = c.turn - before
    // The shoulders dip to the side of the arm that reaches.
    c.sway += ((lh.t < 1 ? 1 : rh.t < 1 ? -1 : 0) - c.sway) * (1 - exp(-7 * t))

    if (c.run > 0.03 || crawl(c, u, v, w, du, dv, hurry)) c.stuck = 0
    else if (going && planted) c.stuck += t
    c.rope = lh.cord || rh.cord
    c.foot += (max(...c.limbs.map(f => f.hand ? 0 : worth(f.q, slippery))) - c.foot) * (1 - exp(-8 * t))

    const under = floorAt(c.x, c.z, c.y + 0.3)
    c.stood = c.y <= under + 0.03
    if (c.stood) {
      c.y = max(c.y, under)
      if (lift <= 0.1) return { stand: true }
    }
    if (lift > 0.1) {
      const over = overEdge(u, v, w)
      if (over) return { over }
      if (c.stuck > 0.15 && !(c.age < c.later)) {
        const across = thin(u, v, w)
        c.later = c.age + 0.3
        if (across) return { across }
      }
    }
    // A boot shoots off a wet or bare place now and then, and the hands take the jerk.
    if (c.slipped > 0) c.slipped = max(0, c.slipped - t)
    else if (going && !reduced && !c.rope) {
      const loose = ease(0.5, 0.12, c.foot) * (0.05 + 0.5 * slippery) + 0.25 * ease(0.3, 0, arms) * (1 - c.hold)
      if (chance() < loose * t) {
        c.slipped = 1.4
        c.vv = -1.1
        return { slip: true }
      }
    }
  }

  // What the arms lose in a second here, or win back as a negative number.
  function strain(c, going, hurry) {
    if (c.stood) return -0.3
    // On rungs the legs do the work.
    if (c.ladder) return going ? hurry ? 0.016 : 0.006 : -0.05
    // Whoever hangs in a loop of a rope rests, and nothing is easier than to let it run.
    // In a harness the arms do nothing at all.
    if (c.rope) return c.run > 0.3 ? 0 : going ? hurry ? 0.07 : 0.03 : c.tied ? -0.24 : -0.12
    const slippery = max(wet(c.x, c.y, c.z), 0.7 * cold())
    // Standing on a ledge with the face to the wall takes no strength at all, not even in rain.
    const ledge = max(...c.limbs.map(f => f.hand || f.t < 1 ? 0 : f.q))
    if (!going && ledge > 0.5 && c.lean > -0.16) return -0.15 * (1 - 0.35 * slippery)
    const steep = c.lean > 0 ? 1 - 0.8 * ease(0, 0.6, c.lean) : 1 + 3 * min(1, -c.lean / 0.5)
    const poor = 1.12 - 0.62 * c.hold - 0.28 * c.foot
    return 0.03 * steep * (0.45 + 1.5 * poor) * (going ? hurry ? 2.4 : 1.2 : 0.6) * (1 + 0.45 * slippery)
  }
  // Where a jump at a wall that is not climbed can end: `over` its edge, or `across` something thin,
  // see `advance`. First right in front of the chest, and then as high as two hands get.
  function pullUp(x, y, z, dx, dz) {
    for (const lift of [0, stretch]) {
      if (begin(x, y + lift, z, dx, dz) === 'slope') return
      const over = overEdge(0, 0, apart)
      if (over?.top > y + 0.3) return { over }
      const across = thin(0, 0, apart)
      if (across) return { across }
    }
  }
  return { view, around: view.around, begin, pullUp, advance, strain, ladder: (x, y, z, dx = 0, dz = 0) => steps.at(x, y, z, dx, dz, .34, .8), down: steps.down }
}
