import { bark } from './cragField.js'
import { treeIndex } from './fallenSticks.js'
import { standingStem, treeLimbs } from './treeDetail.js'
import { shapeOf } from './treeKinds.js'

// Every tree as a climber needs it: where its stem runs, how thick it is and where the branches
// leave it. All of it comes from the numbers that draw the tree, so hands meet the bark that is seen.
const { atan2, ceil, cos, hypot, max, min, sin, PI } = Math
const names = { 0: 'pine', 13: 'pine', 1: 'spruce', 11: 'spruce', 2: 'birch', 14: 'birch', 3: 'leafy', 12: 'leafy' }
// The stem goes to the hands in pieces of this height, and only as much of each branch as carries
// a boot, because whole branches would shut the climber in. The columns of climb.js are 10 cm
// apart, so the hands get no stem thinner than `thick`.
const piece = .5, sides = 10, stub = .14, thick = .17
// Nobody goes higher than where the stem under the boots is as thin as an arm.
const slimmest = .045

// How far the wind moves a tree at a height, as the vertex shader of treeDetail.js does it.
const gust = (x, z, time) => .68 * sin(1.39 * time - .36 * x - .18 * z) + .32 * sin(2.49 * time + .74 * z - .41 * x)
export function swayed(tree, y, time) {
  const up = max(0, min(1, (y - tree.foot) / tree.h)), d = tree.h * up * up * .011 * gust(tree.x, tree.z, time)
  return { x: d, z: .42 * d }
}
// The hands feel no stem thinner than `thick`. This is how far a palm or a sole has to come in to
// lie on the bark that is drawn. What is on a branch is there already.
export function closer(tree, x, y, z) {
  const m = tree.at(max(0, min(tree.h, y - tree.foot))), dx = m.x - x, dz = m.z - z, far = hypot(dx, dz), gap = far > thick + .025 ? 0 : max(0, far - m.r) / (far || 1)
  return { x: dx * gap, z: dz * gap }
}

// `base` and `species` are the numbers of all plants in forestPlacement.js, first those of the survey
// and from `first` on the planted ones. A tree says itself that it is one: the rest are bushes,
// sprays on modelled twigs and tops on modelled trunks. `common` tells which of the survey every
// device has.
export function climbTrees(base, species, first = 0, common) {
  let index
  const known = new Map()
  // Trees whose foot is in a box. Those below three and a half metres are always drawn flat.
  function each(x0, z0, x1, z1, visit) {
    index ??= treeIndex(base, base.length / 4)
    index.each((x0 + x1) / 2, (z0 + z1) / 2, max(x1 - x0, z1 - z0) / 2, (x, z, tall, y, n) => {
      if (x >= x0 && x <= x1 && z >= z0 && z <= z1 && tall >= 3.5 && species[4 * n] < 7.5 && species[4 * n + 3] < 1.5) visit(n, x, z, tall)
    })
  }
  function tree(n) {
    let found = known.get(n)
    if (found) return found
    const [x, y, z, whole] = base.slice(4 * n, 4 * n + 4), [kind, hue, tone, spin] = species.slice(4 * n, 4 * n + 4)
    // As in `treePose` and the vertex shader of treeDetail.js.
    const h = (whole - .08) / (1 + (kind < 3.5 ? .032 : .041)), foot = y + whole - h, stem = standingStem(base, species, n)
    const slim = x < -1012 || x > -272 || z < -1745 || z > -640 ? 1 : .75, wide = h * (.82 + .36 * hue) * slim
    const c = cos(2 * PI * spin), s = sin(2 * PI * spin)
    const point = p => ({ x: x + (c * p.x - s * p.z) * wide + p.y * h * (hue - .5) * .071, y: foot + p.y * h, z: z + (s * p.x + c * p.z) * wide + p.y * h * (tone - .5) * .071 })
    const at = up => {
      const m = stem(up)
      return { x: m.x, y: foot + up, z: m.z, r: m.r }
    }
    let limbs, wood
    found = {
      row: n, kind: names[shapeOf(kind)], x, z, foot, h, top: foot + h, at,
      // From the lowest up. `dead` is a bare stub.
      get limbs() {
        return limbs ??= treeLimbs(shapeOf(kind)).map(({ t, foot: f, knee: k, tip: e, r, dead }) => {
          const from = point(f), knee = point(k), tip = point(e)
          return { up: t * h, from, knee, tip, r: r * wide, dead, yaw: atan2(tip.x - from.x, tip.z - from.z), reach: hypot(tip.x - from.x, tip.z - from.z) }
        })
      },
      get first() { return found.limbs.find(l => !l.dead).up },
      get lowest() { return found.limbs[0].up },
      // How far up the stem is still as thick as r.
      upTo(r = slimmest) {
        let low = 0, high = h
        for (let i = 0; i < 24; i++) {
          const m = (low + high) / 2
          if (at(m).r > r) low = m
          else high = m
        }
        return low
      },
      // The faces for hands and boots, in pieces with their lowest and highest point.
      get wood() {
        if (wood) return wood
        wood = []
        const end = min(h - .1, found.upTo() + .75), count = ceil(end / piece)
        for (let i = 0; i < count; i++) {
          const a = at(i * piece), b = at(min(end, (i + 1) * piece))
          wood.push(part(a.y, b.y, () => rod(a, max(thick, a.r), b, max(thick, b.r), sides)))
        }
        for (const { up, from: a, knee: b, r } of found.limbs) if (up < end) {
          const k = min(1, (max(thick, at(up).r) + stub) / hypot(b.x - a.x, b.y - a.y, b.z - a.z)), R = max(.012, r)
          const e = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }
          wood.push(part(min(a.y, e.y) - R, max(a.y, e.y) + R, () => rod(a, R, e, max(.01, r * (1 - .32 * k)), 6)))
        }
        return wood
      },
    }
    if (known.size > 64) known.clear()
    known.set(n, found)
    return found
  }
  // Its faces are only made once hands get there: a tree has hundreds of pieces, and a climber reaches a few.
  function part(low, high, make) {
    let list
    return { low, high, get list() { return list ??= make() } }
  }
  // A round piece of wood with a closed end, its corners against the clock as seen from outside.
  function rod(a, ra, b, rb, n) {
    const l = hypot(b.x - a.x, b.y - a.y, b.z - a.z) || 1, ux = (b.x - a.x) / l, uy = (b.y - a.y) / l, uz = (b.z - a.z) / l, m = hypot(ux, uz), list = []
    const px = m > 1e-3 ? uz / m : 1, pz = m > 1e-3 ? -ux / m : 0, qx = uy * pz, qy = uz * px - ux * pz, qz = -uy * px
    const corner = (c, r, i) => {
      const s = r * cos(2 * PI * i / n), k = r * sin(2 * PI * i / n)
      return [c.x + s * px + k * qx, c.y + k * qy, c.z + s * pz + k * qz]
    }
    for (let i = 0; i < n; i++) {
      const p = corner(a, ra, i), q = corner(a, ra, i + 1), s = corner(b, rb, i), t = corner(b, rb, i + 1)
      list.push(...p, ...q, ...t, ...p, ...t, ...s, ...s, ...t, b.x, b.y, b.z)
    }
    return list
  }
  return {
    // The same branches that bear the climber also hold winter snow.
    eachTree(x, z, reach, visit) {
      each(x - reach, z - reach, x + reach, z + reach, (n, a, b) => {
        if (hypot(a - x, b - z) <= reach) visit(tree(n))
      })
    },
    // The tree whose bark is nearest to a place, if it is within reach.
    treeAt(x, z, reach = 1) {
      let best = -1, least = reach
      const wide = reach + .6
      each(x - wide, z - wide, x + wide, z + wide, n => {
        const d = hypot(base[4 * n] - x, base[4 * n + 2] - z) - standingStem(base, species, n)(1).r
        if (d < least) {
          least = d
          best = n
        }
      })
      return best < 0 ? null : tree(best)
    },
    // The stems for ropes within reach of a place, at the height of a hip. A rope hangs in
    // everybody's town, so its tree has to stand there too.
    trunks(x, z, reach) {
      const list = []
      each(x - reach, z - reach, x + reach, z + reach, n => {
        if (common && n < first && !common[n]) return
        const t = tree(n), { x: X, z: Z, r } = t.at(.75)
        if (hypot(X - x, Z - z) < reach) list.push({ x: X, z: Z, foot: t.foot, r })
      })
      return list
    },
    // For climbable.js. A tree is no ground to stand on, so nobody is ever `near` one.
    near: () => false,
    faces(x0, y0, z0, x1, y1, z1, add) {
      // The stem leans up to a metre and a half away from its foot.
      each(x0 - 1.5, z0 - 1.5, x1 + 1.5, z1 + 1.5, n => {
        for (const { low, high, list: p } of tree(n).wood) if (low <= y1 && high >= y0) for (let i = 0; i < p.length; i += 9)
          if (min(p[i], p[i + 3], p[i + 6]) <= x1 && max(p[i], p[i + 3], p[i + 6]) >= x0 && min(p[i + 2], p[i + 5], p[i + 8]) <= z1 && max(p[i + 2], p[i + 5], p[i + 8]) >= z0)
            add(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5], p[i + 6], p[i + 7], p[i + 8], bark)
      })
    },
  }
}
