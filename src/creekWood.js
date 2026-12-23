// The wet wood along the creek between the railway and Zelyonaya Street. High summer satellite pictures show
// one closed roof of alder and birch from the bank of the upper track to the lane, and again between the
// lane and the power yard. Nobody has photographed the ground beneath, so its details are estimates.

const { abs, cos, floor, hypot, max, min, sin, sqrt } = Math
const ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
const generator = seed => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296

// The lane and the foot of the railway bank, as functions of z. The shader of the ground has the same lines.
export const laneEdge = z => 349 + max(0, z + 74.5) * .222 + max(0, -99.6 - z) * .31
// Pale ballast has been tipped beside the upper track. Trees begin behind it.
export const trackEdge = z => max(298 + max(0, z + 88) * .36, 318.5 - .9 * max(0, abs(z + 64) - 15))
export const groveBox = [298, -128, 374, -9]
// How far inside the wood a spot is, from 0 at its edge to 1 a few metres in.
export const grove = (x, z) => ease((x - trackEdge(z)) / 4) * ease((laneEdge(z) - 1.8 - x) / 3) * ease((z + 128) / 5) * ease((-7 - z) / 7)
export const eastGrove = (x, z) => ease((x - laneEdge(z) - 3 - 6 * ease((z + 76) / 24)) / 3) * ease((374.2 - x) / 2.4) * ease((z + 117) / 5) * ease((-27 - z) / 9)
export const groveGLSL = `
  float creekGrove(vec2 p){
    float lane=349.+max(0.,p.y+74.5)*.222+max(0.,-99.6-p.y)*.31;
    float track=max(298.+max(0.,p.y+88.)*.36,318.5-.9*max(0.,abs(p.y+64.)-15.));
    float west=smoothstep(0.,4.,p.x-track)*smoothstep(0.,3.,lane-1.8-p.x)*smoothstep(-128.,-123.,p.y)*(1.-smoothstep(-14.,-7.,p.y));
    float east=smoothstep(0.,3.,p.x-lane-3.-6.*smoothstep(-76.,-52.,p.y))*(1.-smoothstep(371.8,374.2,p.x))*smoothstep(-117.,-112.,p.y)*(1.-smoothstep(-36.,-27.,p.y));
    return max(west,east);
  }`

// Trunks that have come down over the creek: the foot, the tip, both radii, and how far each end is held up.
export const creekLogs = [
  { a: [342.4, -33.3], b: [335.6, -27.2], r: .15, t: .07, prop: 0, rise: .66 },
  { a: [334.2, -62.6], b: [327.3, -65.8], r: .19, t: .09, prop: .3, rise: -.04 },
  { a: [326.4, -96.7], b: [320.4, -93.1], r: .13, t: .06, prop: 0, rise: .4 },
]
export const logHeight = ({ a, b, prop, rise }, H, k) => (H(...a) + .1 + prop) * (1 - k) + (H(...b) + .08 + rise) * k

export function creekWood({ streams, H, blocked, plants, taken }) {
  const random = generator(90417)
  const tree = (x, z, h, k) => plants.trees.push([x, z, h, k])
  // Alders grow in clumps from an old stump. Nothing stands in the way of the bridge.
  const cells = new Map(), cell = v => floor(v / 3)
  const note = (x, z) => {
    const key = cell(x) * 4096 + cell(z)
    if (cells.has(key)) cells.get(key).push([x, z])
    else cells.set(key, [[x, z]])
  }
  for (const [x, z] of taken) note(x, z)
  const clear = (x, z, gap) => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++)
      for (const [a, b] of cells.get((cell(x) + i) * 4096 + cell(z) + j) ?? []) if (hypot(a - x, b - z) < gap) return false
    return true
  }
  const inWood = (x, z) => max(grove(x, z), eastGrove(x, z))
  const [west, north, east, south] = groveBox
  const line = streams.lines.find(({ pts }) => abs(pts[0].x - 306.8) < 1 && abs(pts[0].z + 133.6) < 1)?.pts ?? []
  // A row of alders with their feet in the water on both banks.
  let next = 1.5
  for (let i = 1; i < line.length; i++) {
    const p = line[i], step = hypot(p.x - line[i - 1].x, p.z - line[i - 1].z)
    next -= step
    if (next > 0 || p.z < north + 2 || p.z > south - 3) continue
    next = 2.6 + 3.8 * random()
    const side = random() < .5 ? -1 : 1, away = side * (p.w + .55 + .9 * random())
    const x = p.x - sin(p.dir) * away, z = p.z + cos(p.dir) * away, tall = 7.5 + 5.5 * random(), stems = 1 + floor(2.7 * random())
    if (blocked(x, z, 1) || !clear(x, z, 1.4)) continue
    for (let j = 0; j < stems; j++) {
      const turn = 2.4 * j + 6.28 * random(), r = j ? .35 + .3 * random() : 0
      tree(x + cos(turn) * r, z + sin(turn) * r, tall * (j ? .55 + .3 * random() : 1), 2)
    }
    note(x, z)
  }
  // The rest of the wood: alder and birch, a few aspens on the drier side, hardly any spruce.
  for (let z = north; z < south; z += 3.5) for (let x = west; x < east; x += 3.5) {
    const a = x + 3.5 * random(), b = z + 3.5 * random(), roll = random(), size = random(), kind = random()
    const deep = inWood(a, b)
    if (roll > .82 * sqrt(deep) || deep < .15 || blocked(a, b, 1.5) || streams.inside(a, b, .9) || !clear(a, b, 1.75)) continue
    const h = (5 + 7.5 * size) * (.62 + .38 * deep)
    tree(a, b, h, kind < .24 ? 0 : kind < .36 ? 1 : kind < .86 ? 2 : kind < .95 ? 3 : -1)
    note(a, b)
  }
  // Bird cherry and willow saplings fill the gaps. Low, so that one can see between the trunks.
  for (let i = 0; i < 230; i++) {
    const x = west + (east - west) * random(), z = north + (south - north) * random(), size = random(), turn = [random(), random(), random()]
    const deep = inWood(x, z)
    if (deep < .1 || blocked(x, z, 1.2) || streams.inside(x, z, .45 + .4 * size) || !clear(x, z, .7)) continue
    plants.shrubs.push(x, H(x, z) - .07, z, (.55 + 1.05 * size) * (deep < .9 ? 1.3 : 1), 5 + i % 3, .7 * turn[0], .7 * turn[1], turn[2])
  }
  // Nettles, ferns and meadowsweet under the crowns, rankest beside the water.
  for (let z = north; z < 3; z += .92) for (let x = west; x < east; x += .92) {
    const a = x + .92 * random(), b = z + .92 * random(), roll = random(), size = random()
    // Tall grass closes the gap between the wood and the bridge.
    const deep = inWood(a, b), open = b > -18 && a > trackEdge(b) + 1 && a < laneEdge(b) - 1.6 && deep < .6
    if (!deep && !open || blocked(a, b, .35) || streams.inside(a, b, .06)) continue
    const near = streams.nearest(a, b, 1), damp = near ? ease(1 - (near.dist - near.width) / 3.4) : 0
    const patch = .5 + .5 * sin(.31 * a + 1.3 * sin(.17 * b)) * cos(.27 * b - .11 * a)
    if (roll > .3 + .36 * patch + .4 * damp + .2 * open) continue
    const y = streams.floor(a, b, H(a, b))
    plants.meadow.push(a, y - .02, b, .2 + .27 * size + .3 * damp * size + .16 * open)
    if (damp > .55 && roll < .03) plants.flowers.push(a, y - .02, b, .5 + .4 * size)
  }
}

// Boulders and cobbles that the water has washed out of the moraine. They lie half buried in the bed
// and along the foot of the bank, in groups with stretches of gravel between.
export function creekStones(streams, H) {
  const random = generator(33721), blocks = []
  const line = streams.lines.find(({ pts }) => abs(pts[0].x - 306.8) < 1 && abs(pts[0].z + 133.6) < 1)?.pts ?? []
  for (const p of line) {
    if (p.z < -126 || p.z > 13) continue
    const thick = ease((sin(.33 * p.z + 1.7 * sin(.11 * p.z)) + .35) / 1.1), many = floor(1 + 4.6 * thick * random())
    for (let k = 0; k < many; k++) {
      const side = random() < .5 ? -1 : 1, spread = random()
      // The larger stones sit at the edge, where the bank has slumped away from them.
      const across = side * (p.w * (.35 + .95 * spread)), r = .07 + (.1 + .3 * spread) * random() ** 1.7, along = 1.5 * (random() - .5)
      const x = p.x - sin(p.dir) * across + cos(p.dir) * along, z = p.z + cos(p.dir) * across + sin(p.dir) * along
      if (z > 3 && z < 12) continue
      blocks.push({ x, z, y: streams.floor(x, z, H(x, z)), r, spin: 6.283 * random(), flat: .5 + .3 * random(), deep: .7 + .28 * random(), cut: 0 })
    }
  }
  return blocks
}

// Fallen trunks with stubs of branches and moss on the upper side. `rod` belongs to the town model.
export function creekDeadwood({ H, rod, V }) {
  const random = generator(5113)
  for (const log of creekLogs) {
    const { a, b, r, t } = log, pieces = 7
    const at = (k, lift = 0) => V(a[0] + (b[0] - a[0]) * k, logHeight(log, H, k) - .16 * sin(3.14 * k) + .04 * sin(8 * k + a[0]) + lift, a[1] + (b[1] - a[1]) * k + .22 * sin(3.14 * k) + .06 * sin(9 * k))
    for (let i = 0; i < pieces; i++) {
      const k = i / pieces, thick = r + (t - r) * (k + .07)
      rod(at(k), at(k + 1 / pieces), thick, [0x5b5243, 0x635a49, 0x544c3e][i % 3])
      if (i % 3 !== 2) rod(at(k + .01, thick * .26), at(k + .9 / pieces, thick * .3), thick * .84, 0x4d5f2c)
      if (i < 2) continue
      const turn = 6.283 * random(), reach = .3 + .75 * random(), from = at(k)
      rod(from, V(from.x + reach * cos(turn), from.y + reach * (.35 + .5 * random()), from.z + reach * sin(turn)), .022, 0x4f4739)
    }
  }
}
