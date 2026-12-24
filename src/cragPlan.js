// Quarry benches and natural cliffs, traced from the survey by tools/crags.py.
// Each face is split into upright columns between joints. This module only holds
// positions and heights, so walking and the tests need no graphics.
const capDepth = 8.3
const { hypot, min, max, floor: whole, abs } = Math

function numbers(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

// Slow swells along a face, for buttresses and recesses.
const swell = (s, k) => 0.62 * Math.sin(s * 0.31 + k) + 0.38 * Math.sin(s * 0.83 + 2.1 * k)

// The joints at this column that lie on its face.
function between(beds, foot, dip, low, high) {
  const found = []
  for (const bed of beds) {
    const y = bed + foot + dip
    if (y > low && y < high) found.push(y)
  }
  return found
}

export function cragPlan(crags = [], H, blocked = () => false) {
  const columns = [], fallen = [], bins = new Map()
  // Nearly every question is about a place without rock. One look at this small table settles that.
  const rocky = new Uint8Array(65536), plain = (x, z) => !rocky[key(x, z) & 65535]
  crags.forEach(([kind, ...n], order) => {
    // 1 is a quarry face, 0 a natural one under turf and -1 a natural one with a bare top.
    const cut = max(0, kind)
    const rand = numbers((n[0] * 7919 + n[1] * 104729 + 17) >>> 0)
    const line = [], along = [0]
    for (let i = 0; i < n.length; i += 4) line.push(n.slice(i, i + 4).map((v) => v / 10))
    for (let i = 1; i < line.length; i++)
      along.push(along[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
    const length = along.at(-1)
    let k = 0
    const at = (s) => {
      s = max(0, min(length, s))
      while (k > 0 && along[k] > s) k--
      while (k < line.length - 2 && along[k + 1] < s) k++
      const t = (s - along[k]) / (along[k + 1] - along[k] || 1)
      return line[k].map((v, i) => v + (line[k + 1][i] - v) * t)
    }
    const turn = rand() * 6.28
    // The height joints run through neighbouring columns with a slight dip.
    const dip = (rand() - 0.5) * 0.09
    const beds = []
    for (let y = -40; y < 60; ) beds.push((y += cut ? 1 + 3.4 * rand() ** 1.4 : 0.8 + 2.3 * rand() ** 1.3))
    let s = 0, before
    while (s < length - 0.5) {
      const w = min(length - s, cut ? 1.1 + 3.6 * rand() ** 1.7 : 1.1 + 3.4 * rand() ** 1.5)
      const m = s + w / 2
      const [x, z, crest, foot] = at(m), [a, b] = at(m - 2.4), [c, d] = at(m + 2.4)
      const l = hypot(c - a, d - b) || 1, tx = (c - a) / l, tz = (d - b) / l
      // The last few metres sink into the slope, so that no face ends as a free-standing slab.
      const end = max(0, 1 - min(s, length - s - w) / 6)
      const behind = max(foot, min(H(x + tz * 2, z - tx * 2), H(x + tz * 5, z - tx * 5)) + 0.2)
      const top = end ? crest + min(0, behind - crest) * end : crest
      const rise = max(2, min(30, top - foot))
      // Low faces need less batter to cover the foot of the cut.
      const out = 1.05 + 1.05 * swell(m, turn) * min(1, rise / 7) + (cut ? 0.95 : 0.7) * (rand() - 0.5)
      const lean = (cut ? 0.15 : 0.1) + 0.07 * rand()
      const bend = before ? abs(tx * before.tz - tz * before.tx) : 0
      const column = {
        index: columns.length, cut, bald: kind < 0, x, z, tx, tz, nx: -tz, nz: tx, top, foot: top - rise, rise, out, lean, order, slope: dip,
        half: w / 2 + 0.05 + bend * (out + 1) * 0.6, s: m, w,
        reach: out + lean * rise + 0.35, back: H(x + tz * capDepth, z - tx * capDepth),
        crown: (rand() - 0.42) * (cut ? 0.34 : 0.62),
        beds: between(beds, foot, dip * m, top - rise - 0.4, top - 1.1),
      }
      column.before = before?.order === order ? before : null
      column.after = null
      if (column.before) column.before.after = column
      columns.push(column)
      before = column
      s += w
      // Blocks that have come off the face lie close to its foot.
      const pile = cut ? max(0, min(9, H(x - tz * 3, z + tx * 3) - H(x - tz * 14, z + tx * 14))) : 0
      const pieces = cut ? 0.6 + (2.6 + 0.7 * pile) * rand() : 2.4 * rand() ** 1.6
      for (let i = 0; i < pieces; i++) {
        const r = cut ? 0.28 + 1.15 * rand() ** 2.4 : 0.34 + 1.45 * rand() ** 2.2
        const u = (rand() - 0.5) * w, v = column.reach + r * 0.35 + (cut ? 3.6 + 1.5 * pile : 4.6) * rand() ** (pile > 2 ? 1.2 : 2.1)
        const X = x + tx * u + column.nx * v, Z = z + tz * u + column.nz * v
        const spin = 6.283 * rand(), flat = 0.5 + 0.42 * rand(), deep = 0.62 + 0.36 * rand()
        if (!blocked(X, Z, null, r + 0.4)) fallen.push({ x: X, z: Z, r, spin, flat, deep, cut, order })
      }
    }
  })
  const key = (x, z) => whole(x / 12) * 1024 + whole(z / 12)
  for (const c of columns) {
    const far = c.reach + 0.3, X = [], Z = []
    for (const u of [-c.half, c.half]) for (const v of [-capDepth, far]) {
      X.push(c.x + c.tx * u + c.nx * v)
      Z.push(c.z + c.tz * u + c.nz * v)
    }
    for (let i = whole(min(...X) / 12); i <= whole(max(...X) / 12); i++)
      for (let j = whole(min(...Z) / 12); j <= whole(max(...Z) / 12); j++) {
        const k = i * 1024 + j
        if (!bins.has(k)) bins.set(k, [])
        bins.get(k).push(c)
        rocky[k & 65535] = 1
      }
  }
  // Brow, from the lip back to the ground behind it.
  const brow = (c, d) => {
    const lip = c.out - 0.25 - d
    if (lip < 0.8) return c.top - 0.55 + 0.45 * max(0, lip) / 0.8
    const t = max(0, min(1, (-d - 3.4) / (capDepth - 3.4)))
    return c.top - 0.1 + c.crown * min(1, (lip - 0.8) / 2) * (1 - t) + (c.back - c.top) * t * t * (3 - 2 * t)
  }
  // The drawn brow runs straight from the middle of one column to the next.
  const browAt = (c, d, u) => {
    const next = u < 0 ? c.before : c.after, own = brow(c, d)
    if (!next) return own
    const t = min(1, abs(u) / max(0.5, hypot(next.x - c.x, next.z - c.z)))
    return own + (brow(next, min(d, next.out - 0.25)) - own) * t
  }
  function find(x, z, use) {
    const near = bins.get(key(x, z))
    if (!near) return
    for (const c of near) {
      const a = x - c.x, b = z - c.z
      const u = a * c.tx + b * c.tz
      if (abs(u) > c.half) continue
      const d = a * c.nx + b * c.nz
      if (d > -capDepth && d < c.reach) use(c, d, u)
    }
  }
  // The turf or bare rock on top, as far as the lip.
  function crest(x, z) {
    let y = -Infinity
    find(x, z, (c, d, u) => { if (d < c.out - 0.25) y = max(y, browAt(c, d, u)) })
    return y
  }
  // Every column with rock in a box, once each. Chipped fronts bulge a little past the plan.
  const seen = new Uint32Array(columns.length)
  let visit = 0
  function around(x0, z0, x1, z1, use) {
    visit++
    for (let i = whole((x0 - 1.4) / 12); i <= whole((x1 + 1.4) / 12); i++)
      for (let j = whole((z0 - 1.4) / 12); j <= whole((z1 + 1.4) / 12); j++)
        for (const c of bins.get(i * 1024 + j) ?? []) if (seen[c.index] !== visit) {
          seen[c.index] = visit
          use(c)
        }
  }
  // Rows of the drawn brow from the lip back, as distances out from the line of the face.
  const rows = (c) => [c.out - 0.22, c.out - 0.62, c.out - 1.5, -3.4, -5.8, -capDepth]
  // The strip between this column and the one before it, and what is left at either end: six
  // corners for each ring across it, with how far they lie behind the lip.
  function strip(c) {
    const prior = c.before && hypot(c.before.x - c.x, c.before.z - c.z) < 9 ? c.before : null
    const ring = (p, u) => rows(p).map((d, j) =>
      [p.x + p.tx * u + p.nx * d, brow(p, d) - (j === 5 ? 0.16 : 0), p.z + p.tz * u + p.nz * d, d])
    const rings = [ring(prior ?? c, prior ? 0 : -c.half), ring(c, 0)]
    if (!prior || columns[c.index + 1]?.before !== c) rings.push(ring(c, c.half))
    return { rings, of: [prior ?? c, c, c] }
  }
  function level(x, z, ground) {
    if (plain(x, z)) return ground
    let y = ground
    find(x, z, (c, d, u) => {
      const lip = c.out - 0.25
      if (d < lip) return void (y = max(y, browAt(c, d, u)))
      // Ledges too far apart to jump between. A steady slope could be walked up.
      const steps = max(1, whole(c.rise / 2.7)), i = whole((d - lip) / (c.reach - lip) * steps)
      y = max(y, c.top - 0.55 - ((c.rise - 0.55) * (i + 1)) / steps)
    })
    return y
  }
  // Open rock at the lip, on the face and just below it carries no trees.
  function bare(x, z) {
    if (plain(x, z)) return false
    let hit = false
    find(x, z, (c, d) => { hit ||= d > -1.6 })
    return hit
  }
  // On the face or right at its foot, where the drawn blocks stand higher than the plain steps.
  function front(x, z) {
    for (const c of bins.get(key(x, z)) ?? []) {
      const a = x - c.x, b = z - c.z, d = a * c.nx + b * c.nz
      if (abs(a * c.tx + b * c.tz) < c.half + 0.2 && d > c.out - 1.5 && d < c.reach + 1.3) return true
    }
    return false
  }
  return { columns, fallen, level, crest, bare, brow, around, strip, front, near: (x, z) => bins.has(key(x, z)) }
}
