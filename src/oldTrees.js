import * as T from 'three'
import { clump } from './beachBank.js'
import { slabs } from './beachStone.js'
import { barPoint, beachBar } from './pullUpBar.js'
import { timber, timberMesh } from './undergrowth.js'
import { needleCushions, hedgeCards } from './oldTreeCards.js'
import { leavesAt } from './treePlacement.js'
import { fineTwigs } from './squareTrees.js'
import { highwayTrees, yardTrees, hedges } from './kniPlan.js'
import { cornerPoint } from './crossroads.js'
import { gardenPoint, knollPines, knollSaplings, gardenTrees, bankBushes } from './pondGardens.js'

// Street and garden trees that stand close to the camera in the winter
// panoramas of January 2017. The forks, limbs and shoots are modelled, so
// the bare crowns keep their shape in winter. Leaves hang on the same limbs.
const { sin, cos, PI, min, max, sqrt } = Math
const V = (...p) => new T.Vector3(...p)
const wash = 0xbab2a5, washFoot = 0x8d8677
const steps = [8, 6, 5]
// Heavier limbs bend towards the light, thin ones wander.
const crook = [0.16, 0.3, 0.44], rise = [0.035, 0.05, 0.03]

const roll = seed => (Math.imul(seed, 1664525) + 1013904223) >>> 0

// Where every limb, shoot, needle and leaf of a group of trees goes. It is nothing but numbers, so the
// worker for the ground can settle it while the page builds the houses.
export function grove(H, seed, leaf = 1) {
  const rand = () => (seed = roll(seed)) / 4294967296
  const between = (a, b) => a + (b - a) * rand()
  const { wood, buffers } = timber()
  // The trunks stop a person: x, top, z, radius.
  const shoots = [], needles = [], shrubs = [], posts = []
  const side = V(), across = V()
  // Turn away from a limb by an angle, in a direction around its axis.
  function away(d, angle, spin) {
    side.set(d.y, -d.x, 0)
    if (side.lengthSq() < 0.01) side.set(0, d.z, -d.y)
    side.normalize()
    across.crossVectors(d, side)
    return d.clone().multiplyScalar(cos(angle)).addScaledVector(side, sin(angle) * cos(spin)).addScaledVector(across, sin(angle) * sin(spin))
  }
  // A hairline shoot in three bends, with a few finer ones along it.
  function shoot(from, heading, long) {
    const dir = heading.clone()
    let at = from
    for (let i = 0; i < 3; i++) {
      dir.x += (rand() - 0.5) * 0.4
      dir.z += (rand() - 0.5) * 0.4
      dir.y += 0.07
      dir.normalize()
      const next = at.clone().addScaledVector(dir, long * 0.36)
      shoots.push(at.x, at.y, at.z, next.x, next.y, next.z)
      if (i < 2 && rand() < 0.8) {
        const start = at.clone().lerp(next, between(0.4, 1))
        const end = start.clone().addScaledVector(away(dir, between(0.4, 0.75), rand() * 6.28), long * between(0.3, 0.56))
        shoots.push(start.x, start.y, start.z, end.x, end.y, end.z)
      }
      at = next
    }
  }
  // A forked limb. The last order is drawn as hairlines.
  function limb(from, heading, long, r, order, bark, leafy) {
    const n = steps[order], dir = heading.clone().normalize()
    let at = from.clone(), spin = rand() * 6.28
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / n
      dir.x += (rand() - 0.5) * crook[order]
      dir.z += (rand() - 0.5) * crook[order]
      dir.y += rise[order] * (1.2 - dir.y)
      dir.normalize()
      const next = at.clone().addScaledVector(dir, long / n)
      const a = r * (1 - 0.8 * i / n), b = r * (1 - 0.8 * t)
      if (a > 0.0085) wood(at, next, a, max(0.004, b), bark)
      else shoots.push(at.x, at.y, at.z, next.x, next.y, next.z)
      if (order < 2) {
        const pair = i === n - 1 ? 2 : i > (order ? 0 : 1) ? 1 : 0
        for (let j = 0; j < pair; j++) {
          spin += 2.4
          const reach = long * (order ? between(0.36, 0.58) : between(0.34, 0.52)) * (1.12 - 0.5 * t)
          limb(next, away(dir, i === n - 1 ? 0.42 : between(0.55, 1.08), spin), reach, max(0.007, b * 0.66), order + 1, bark, leafy)
        }
      } else {
        // Long, thin shoots leave the twig on alternate sides and curve up a little.
        {
          spin += 2.75
          shoot(next, away(dir, between(0.35, 0.85), spin), between(0.6, 1.25) * min(1.3, long * 0.66) * (1.15 - 0.45 * t))
        }
      }
      at = next
    }
    if (leafy && order === 1) cluster(at, long * 1.25)
    if (leafy && order === 0) cluster(at, long * 0.62)
    return at
  }
  function cluster({ x, y, z }, size, narrow = false) {
    const h = max(0.55 * leaf, size * leaf)
    shrubs.push(x, y - h * 0.36, z, h, 5 + Math.floor(rand() * 3), between(0.2, 0.7), between(0.15, 0.6), leavesAt(0.43, narrow))
  }

  // Limes and maples of the roadside, whitewashed at the foot. `lean` tips the
  // trunk [x, z] in metres over its length, `clear` is the height of the first fork.
  function broad(x, z, h, r, { stems = 1, clear = 0.27, lean = [0, 0], lime = 1.1, bark = 0x4d453b, spread = 0.52, low = 0, arm } = {}) {
    const y = H(x, z)
    for (let s = 0; s < stems; s++) {
      const around = s * 6.283 / stems + 0.7 * rand(), out = stems > 1 ? r * 1.25 : 0
      const foot = V(x + cos(around) * out, y - 0.22, z + sin(around) * out)
      const splay = stems > 1 ? between(0.09, 0.2) : 0, girth = stems > 1 ? r * between(0.62, 0.86) : r
      const dir = V(cos(around) * splay + lean[0] / h, 1, sin(around) * splay + lean[1] / h).normalize()
      posts.push(foot.x, y + h, foot.z, girth)
      const ankle = foot.clone().addScaledVector(dir, 0.22 + lime * between(0.92, 1.06))
      const white = lime > 0.3
      wood(foot, foot.clone().addScaledVector(dir, 0.42), girth * 1.36, girth * 1.1, white ? washFoot : bark)
      wood(foot.clone().addScaledVector(dir, 0.4), ankle, girth * 1.1, girth, white ? wash : bark)
      for (let k = 0; k < 4 && stems < 3; k++) {
        const a = k * 1.57 + rand() * 0.7, X = foot.x + cos(a) * girth * 2.3, Z = foot.z + sin(a) * girth * 2.3
        wood(foot.clone().addScaledVector(dir, 0.36), V(X, H(X, Z) - 0.05, Z), girth * 0.55, 0.02, white ? washFoot : bark)
      }
      // One heavy limb low on the bole: height, bearing, angle from upright, length.
      if (arm && !s) limb(foot.clone().addScaledVector(dir, arm[0] + 0.2), V(sin(arm[1]) * sin(arm[2]), cos(arm[2]), -cos(arm[1]) * sin(arm[2])), arm[3], girth * 0.72, 0, bark, true)
      // A bent bole up to the first fork.
      let at = ankle, thick = girth
      const bole = 4, top = h * clear * between(0.92, 1.12)
      for (let i = 0; i < bole; i++) {
        dir.x += (rand() - 0.5) * 0.13
        dir.z += (rand() - 0.5) * 0.13
        dir.normalize()
        const next = at.clone().addScaledVector(dir, max(0.3, top - lime) / bole)
        wood(at, next, thick, thick * 0.965, bark)
        thick *= 0.965
        at = next
        if (low && i > bole - 1 - low) limb(at, away(dir, 0.95, around + 2.4 * i), h * 0.24, thick * 0.32, 1, bark, true)
      }
      const leaders = stems > 2 ? 2 : stems > 1 ? 3 : 4
      for (let j = 0; j < leaders; j++) {
        const main = !j, angle = main ? 0.08 : spread * between(0.72, 1.2)
        limb(at, away(dir, angle, around + j * 2.1 + rand() * 0.5), (h - top) * (main ? 1 : between(0.7, 0.93)), thick * (main ? 0.8 : between(0.5, 0.66)), 0, bark, true)
      }
    }
  }

  // An old bole cut back to stubs, with one long limb left on it.
  function pruned(x, z, h, r, { lean = [0.4, 0], stubs = [] } = {}) {
    const y = H(x, z), bark = 0x4a4137, trunk = [V(x, y - 0.25, z)]
    posts.push(x, y + h, z, r)
    wood(trunk[0], V(x, y + 0.5, z), r * 1.35, r * 1.12, washFoot)
    wood(V(x, y + 0.46, z), V(x, y + 1.12, z), r * 1.12, r * 1.04, wash)
    let at = V(x, y + 1.08, z)
    const joints = 9
    for (let i = 0; i < joints; i++) {
      const t = (i + 1) / joints, sway = sin(t * 7.4) * 0.17 * r / 0.3
      const next = V(x + lean[0] * t + sway, y + 1.08 + (h - 1.08) * t, z + lean[1] * t + sway * 0.6)
      wood(at, next, r * (1.04 - 0.42 * i / joints), r * (1.04 - 0.42 * t), bark)
      at = next
      trunk.push(at)
    }
    // A collar of old bark swells around every cut.
    for (const [k, a, long] of stubs) {
      const base = trunk[k], dir = V(cos(a), 0.62, sin(a)).normalize(), tip = base.clone().addScaledVector(dir, long)
      wood(base, tip, r * 0.52, r * 0.42, bark)
      wood(tip.clone().addScaledVector(dir, -0.02), tip.clone().addScaledVector(dir, 0.015), r * 0.4, r * 0.36, 0x8f7350)
    }
    for (let j = 0; j < 4; j++) limb(at, away(V(0, 1, 0), between(0.25, 0.8), j * 1.7), h * between(0.2, 0.34), r * 0.3, 1, bark, true)
  }

  // A mature Scots pine: a long clear bole, orange above, and an open, flattened crown.
  function pine(x, z, h, r, { clear = 0.5, spread = 0.2, lean = 0.03 } = {}) {
    const y = H(x, z), a0 = rand() * 6.28, joints = 13, trunk = [V(x, y - 0.2, z)]
    posts.push(x, y + h, z, r)
    const low = new T.Color(0x5a5046), high = new T.Color(0x94664a)
    for (let i = 1; i <= joints; i++) {
      const t = i / joints, off = h * lean * (t + 0.35 * sin(5.1 * t + a0))
      const next = V(x + cos(a0) * off, y - 0.2 + (h + 0.2) * t, z + sin(a0) * off), at = trunk[i - 1]
      const tone = low.clone().lerp(high, max(0, min(1, (t - 0.42) * 2.4)))
      const taper = (k) => r * (1 - 0.78 * k ** 1.25)
      wood(at.clone().lerp(next, -0.02), next, taper(t - 1 / joints), taper(t), tone)
      trunk.push(next)
    }
    for (let k = 0; k < 5; k++) {
      const a = k * 1.257 + a0, X = x + cos(a) * r * 2.1, Z = z + sin(a) * r * 2.1
      wood(V(x, y + r * 1.2, z), V(X, H(X, Z) - 0.05, Z), r * 0.6, 0.02, low)
    }
    const point = (t) => {
      const k = min(joints - 1, Math.floor(t * joints))
      return trunk[k].clone().lerp(trunk[k + 1], t * joints - k)
    }
    // Dead snags below the crown.
    for (let i = 0; i < 6; i++) {
      const t = between(clear * 0.55, clear), a = 2.4 * i + a0, from = point(t)
      wood(from, from.clone().add(V(cos(a), between(-0.1, 0.3), sin(a)).multiplyScalar(between(0.4, 1.1))), 0.026, 0.008, 0x6d6152)
    }
    const boughs = 17
    for (let i = 0; i < boughs; i++) {
      const t = clear + (0.985 - clear) * (i + 0.4 * rand()) / boughs, k = (t - clear) / (1 - clear), a = 2.4 * i + a0 + rand() * 0.5
      // Widest a third of the way up, rounded over the top.
      const reach = h * spread * sqrt(max(0.05, 1 - ((k - 0.34) / 0.72) ** 2)) * between(0.72, 1.14)
      const from = point(t), lift = 0.1 + 0.75 * k
      const elbow = from.clone().add(V(cos(a) * reach * 0.52, reach * lift * 0.22, sin(a) * reach * 0.52))
      const tip = elbow.clone().add(V(cos(a + 0.3) * reach * 0.48, reach * (0.16 + lift * 0.45), sin(a + 0.3) * reach * 0.48))
      const thick = max(0.018, r * 0.32 * (1 - 0.55 * k)), tone = k > 0.25 ? 0x8a6048 : 0x6b5746
      wood(from, elbow, thick, thick * 0.66, tone)
      wood(elbow, tip, thick * 0.66, 0.012, tone)
      const size = h * 0.066 * between(0.74, 1.24)
      needles.push([tip.x, tip.y, tip.z, size])
      for (let j = 0; j < 5; j++) {
        const s = 0.24 + j * 0.17, start = (s < 0.52 ? from.clone().lerp(elbow, s / 0.52) : elbow.clone().lerp(tip, (s - 0.52) / 0.48))
        const b = a + (j % 2 ? 1 : -1) * between(0.55, 1.25), end = start.clone().add(V(cos(b) * reach * 0.4, reach * between(0.08, 0.26), sin(b) * reach * 0.4))
        wood(start, end, thick * 0.36, 0.008, tone)
        needles.push([end.x, end.y, end.z, size * between(0.78, 1.12)])
        if (j > 1) needles.push([(start.x + end.x) / 2, (start.y + end.y) / 2 + size * 0.12, (start.z + end.z) / 2, size * 0.86])
      }
    }
    const top = trunk.at(-1)
    needles.push([top.x, top.y, top.z, h * 0.075], [top.x, top.y - h * 0.03, top.z, h * 0.09])
  }

  // Thin alders, rowans and birches that come up on their own.
  function sapling(x, z, h, pale = false) {
    const lean = h * 0.09, a = rand() * 6.28, bark = pale ? 0xa9a294 : [0x5f564a, 0x6a6154, 0x54493d][Math.floor(rand() * 3)]
    let at = V(x, H(x, z) - 0.12, z)
    const n = 6, r = 0.008 + h * 0.0041, foot = at
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / n
      const next = V(foot.x + cos(a) * lean * t * t + (rand() - 0.5) * 0.12, foot.y + (h + 0.12) * t, foot.z + sin(a) * lean * t * t + (rand() - 0.5) * 0.12)
      wood(at, next, r * (1 - 0.8 * i / n), max(0.004, r * (1 - 0.8 * t)), bark)
      if (i > 0) for (let j = 0; j < 2; j++) {
        const b = 2.4 * (i * 2 + j) + a, tilt = between(0.45, 0.85)
        shoot(at.clone().lerp(next, rand()), V(cos(b) * sin(tilt), cos(tilt), sin(b) * sin(tilt)), h * between(0.12, 0.2) * (1.25 - t))
      }
      at = next
    }
    // Two slim sprays, one above the other.
    for (const [down, size] of [[0.12, 0.36], [0.38, 0.46]]) cluster(at.clone().add(V((rand() - 0.5) * 0.08 * h, -h * down, (rand() - 0.5) * 0.08 * h)), h * size / leaf, true)
  }

  // Willow, currant and raspberry: many canes from one root, bare in winter.
  function bush(x, z, h) {
    const foot = V(x, H(x, z) - 0.05, z), n = 5 + Math.floor(rand() * 5), tone = [0x4d3a2e, 0x5a4a3b, 0x463a32][Math.floor(rand() * 3)]
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + rand(), tilt = between(0.12, 0.6), dir = V(cos(a) * sin(tilt), cos(tilt), sin(a) * sin(tilt)), long = h * between(0.7, 1.1)
      const knee = foot.clone().addScaledVector(dir, long * 0.5)
      wood(foot, knee, 0.007 + h * 0.003, 0.006, tone)
      for (let j = 0; j < 3; j++) shoot(foot.clone().lerp(knee, between(0.35, 1)), away(dir, between(0.1, 0.55), j * 2.1 + a), long * between(0.36, 0.6))
    }
    cluster(foot.clone().add(V(0, h * 0.42, 0)), h * 0.95)
  }

  // A clipped hedge: cards of fine red-brown stems, one behind the other, with
  // single canes that stand out along the top.
  const canes = [], cards = []
  function hedge({ path, h, rows }) {
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1], [c, d] = path[i], long = Math.hypot(c - a, d - b), nx = (b - d) / long, nz = (c - a) / long
      const spot = (u, off) => cornerPoint(a + (c - a) * u / long + nx * off, b + (d - b) * u / long + nz * off)
      const wide = rows * 0.42
      const card = (p, q, high) => {
        const [x, z] = p, [X, Z] = q, y = H(x, z) - 0.05, Y = H(X, Z) - 0.05, u = rand()
        cards.push([[x, y, z], [X, Y, Z], [X, Y + high * between(0.93, 1.07), Z], [x, y + high, z], u, u + Math.hypot(X - x, Z - z) / 2.4])
      }
      const parts = max(1, Math.round(long / 1.1))
      for (let k = 0; k <= rows; k++) for (let j = 0; j < parts; j++) {
        const off = (k / rows - 0.5) * wide, jog = () => off + (rand() - 0.5) * 0.16
        card(spot(long * j / parts - 0.06, jog()), spot(long * (j + 1) / parts + 0.06, jog()), h * between(0.88, 1.08) * (k % rows ? 1 : 0.93))
      }
      for (let u = 0.2; u < long; u += 0.62) card(spot(u, -wide * 0.62), spot(u + (rand() - 0.5) * 0.3, wide * 0.62), h * between(0.85, 1.05))
      for (let u = 0; u < long; u += 0.07) {
        const [x, z] = spot(u, (rand() - 0.5) * wide), y = H(x, z), high = h * between(0.92, 1.2), low = V(x, y + high * 0.45, z)
        const tip = V(x + (rand() - 0.5) * 0.24, y + high, z + (rand() - 0.5) * 0.24)
        canes.push(...low, ...tip)
        const from = low.clone().lerp(tip, between(0.4, 0.8))
        canes.push(...from, ...from.clone().add(V((rand() - 0.5) * 0.2, high * 0.16, (rand() - 0.5) * 0.2)))
      }
      for (let u = 0.2; u < long; u += 0.42) {
        const [x, z] = spot(u, (rand() - 0.5) * wide * 0.8)
        shrubs.push(x, H(x, z) - 0.06, z, h * between(0.98, 1.16), 5 + Math.floor(rand() * 3), between(0.3, 0.7), between(0.3, 0.6), leavesAt(0.3))
      }
    }
  }

  // `seed` says where the dice have got to. The pictures of the needles and the hedge go on from there.
  const settled = () => ({
    wood: buffers(), shoots: new Float32Array(shoots), canes: new Float32Array(canes), shrubs: new Float64Array(shrubs), cards, needles, posts, seed,
  })
  return { broad, pruned, pine, sapling, bush, hedge, settled }
}

// Each site gets meshes of its own, so the far one can be culled.
export function raiseTrees({ scene, assets, plants, season, overcast }, { wood, shoots, canes, shrubs, cards, needles, posts, seed }, reach) {
  const rand = () => (seed = roll(seed)) / 4294967296, mesh = timberMesh(wood, assets)
  for (const v of shrubs) plants.shrubs.push(v)
  plants.posts.push(...posts)
  mesh.name = 'old trees'
  scene.add(mesh)
  fineTwigs(scene, shoots, 0x2b251f, reach, 0.72, 0.0125)
  if (canes.length) fineTwigs(scene, canes, 0x382820, reach, 0.72, 0.014)
  if (cards.length) hedgeCards(scene, cards, season, overcast, rand)
  if (needles.length) needleCushions(scene, needles, season, overcast, rand)
}

// The trees of the street, of the gardens by the pond and of the beach.
export function oldGroves(H) {
  const street = grove(H, 60417)
  for (const [x, z, h, r, form = {}] of [...highwayTrees, ...yardTrees]) street[form.kind ?? 'broad'](x, z, h, r, form)
  for (const row of hedges) street.hedge(row)

  const garden = grove(H, 19073, 0.62)
  for (const [x, z, h, r, form] of knollPines) garden.pine(x, z, h, r, form)
  for (const [x, z, h, r, form = {}] of gardenTrees) garden[form.kind ?? 'broad'](x, z, h, r, form)
  for (const [x, z, h, pale] of knollSaplings) garden.sapling(x, z, h, pale)
  for (const [x, z, h] of bankBushes) garden.bush(x, z, h)

  // The alder on the shore by the swimming beach: slim boles from one root.
  const shore = grove(H, 8287)
  shore.broad(...clump, 5.9, 0.064, { stems: 6, clear: 0.2, spread: 0.4, lime: 0, bark: 0x40372f })
  return [street, garden, shore].map(site => site.settled())
}

export function oldTrees(context, [street, garden, shore]) {
  raiseTrees(context, street, 95)
  raiseTrees(context, garden, 80)
  raiseTrees(context, shore, 110)
}

// Straw left standing at the foot of the bank, in the verges and along the
// garden fence. It shows above the first snow in both panoramas.
export function yardStraw(H, roads) {
  let seed = 5501
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  const garden = [], street = []
  const add = (rows, [x, z], h) => { if (!roads.blocked(x, z, null, 0.12)) rows.push(x, H(x, z) - 0.02, z, -h) }
  for (let i = 0; i < 420; i++) add(garden, gardenPoint(-26 + 50 * rand(), -4.4 - 4 * rand() ** 1.6), 0.42 + 0.42 * rand())
  for (let i = 0; i < 170; i++) add(garden, gardenPoint(-22 + 36 * rand(), -8 - 15 * rand()), 0.36 + 0.36 * rand())
  for (let i = 0; i < 260; i++) {
    const t = rand()
    add(garden, gardenPoint(2.6 + 17 * t, 5.9 + 3.6 * t + 0.9 * (rand() - 0.5)), 0.5 + 0.7 * rand())
  }
  for (let i = 0; i < 140; i++) add(garden, gardenPoint(-14 + 15 * rand(), 5.1 + 1.2 * rand()), 0.4 + 0.45 * rand())
  for (let i = 0; i < 30; i++) add(garden, gardenPoint(-6 + 16 * rand(), 2.4 + 2.8 * rand()), 0.34 + 0.24 * rand())
  for (let i = 0; i < 90; i++) add(street, cornerPoint(-6.6 - 3.4 * rand(), -4 - 30 * rand()), 0.36 + 0.2 * rand())
  for (let i = 0; i < 260; i++) add(street, cornerPoint(6 + 5.6 * rand(), -4 - 4 * rand()), 0.38 + 0.36 * rand())
  // Tan grass holds on round the granite on the beach, longest at the raised end of the
  // wedge, and round the feet of the exercise bars.
  const beach = []
  for (const [name, n, h] of [['wedge', 84, 0.38], ['long', 24, 0.28], ['shore', 18, 0.3], ['offcut', 9, 0.26]]) {
    const { width, depth, bent, world } = slabs.find(s => s.name === name)
    for (let i = 0; i < n; i++) {
      const out = 0.03 + 0.2 * rand() ** 2, end = rand() < (name === 'wedge' ? 0.5 : 0.25), side = rand() < 0.5 ? -1 : 1
      const [u, v] = end ? bent(width / 2, (rand() - 0.5) * depth) : bent((rand() - 0.5) * width, side * depth / 2)
      add(beach, world(u + (end ? out : 0), v + (end ? 0 : side * out)), h * (0.7 + 0.9 * rand()) * (end ? 1.35 : 0.85))
    }
  }
  for (const [u] of beachBar.posts) for (let i = 0; i < 7; i++) add(beach, barPoint(u + 0.24 * (rand() - 0.5), 0.24 * (rand() - 0.5)), 0.12 + 0.1 * rand())
  return [garden, street, beach]
}
