// The colours and the shapes of the fireworks. Everything follows from the seed of a
// launch and the number of its kind, so everybody on the walk sees the same burst.
const { sin, cos, sqrt, floor, min, max, exp, PI } = Math

// Colours are written as they look and used as light.
const light = hex => [16, 8, 0].map(shift => {
  const v = (hex >> shift & 255) / 255
  return v < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4
})
const gold = light(0xffd27a)
export const cream = light(0xfff8dc)

// The stars, the heart in the middle, what the stars turn into as they fade, and their
// tails. Colours that make a flag together are kept apart, and so are those that turn
// grey or brown when their glow overlaps.
const mix = (name, stars, heart, turn = stars, tail = turn) => ({ name, stars: light(stars), heart: light(heart), turn: light(turn), tail: light(tail) })
export const palettes = [
  mix('gold', 0xffc65c, 0xffefc4),
  mix('sky and lilac', 0x3fc8ff, 0xc39bff),
  mix('dawn', 0xff4f8e, 0xffd9a0, 0xffb45e),
  mix('emerald', 0x2ee88a, 0xc4ffdc),
  mix('apricot and turquoise', 0xff9440, 0x45ead2, 0xff9440, 0xffc070),
  mix('heather', 0x5f8dff, 0xe9c6ff, 0xe56cff),
  mix('silver', 0xdce8ff, 0xffffff),
  mix('raspberry and honey', 0xff3a78, 0xffcf6e, 0xff3a78, 0xffb45e),
  mix('sea', 0x3deccb, 0xbdfff0, 0x4c86ff),
  mix('violet', 0x9a68ff, 0xe0ccff),
  mix('mint and lemon', 0x6dffb8, 0xfff08c),
  mix('embers', 0xffbe4a, 0xfff0c0, 0xff4a30),
]
const sorts = palettes.length
export const paletteOf = seed => (seed >>> 0) % sorts
// So many launches in a row all look different.
export const apart = 5
// A seed whose colours have not been in the sky just now.
export function freshSeed(recent = [], random = Math.random) {
  const free = palettes.map((_, i) => i).filter(i => !recent.slice(-apart + 1).includes(i))
  return floor(random() * floor(2 ** 32 / sorts)) * sorts + free[floor(random() * free.length)]
}

function dice(seed) {
  let n = seed >>> 0
  return () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296
}
// Two directions of a flat shape, across and up, as somebody beside the launch sees it.
function facing({ yaw = 0 }, tilt) {
  return [[cos(yaw), 0, -sin(yaw)], [sin(yaw) * sin(tilt), cos(tilt), cos(yaw) * sin(tilt)]]
}
// Directions spread evenly over a ball.
function ball(count, rand, each) {
  return Array.from({ length: count }, (_, i) => {
    const a = i * 2.39996 + rand() * .12, y = 1 - 2 * (i + rand()) / count, r = sqrt(1 - y * y)
    return each([r * cos(a), y, r * sin(a)], i)
  })
}
const star = ([x, y, z], v, more) => ({ vx: v * x, vy: v * y, vz: v * z, ...more })

// How the stars of one kind fly. `drag` slows them down. They sink with the square of
// time, or as something `heavy` that soon falls evenly. Each has `trail` dots behind it
// that show where it was up to `tail` seconds ago. `lasts` is the time to the last spark.
const ordinary = { drag: 1.03, sink: 2.8, wind: .69, trail: 16, tail: () => .42, head: 1.43, width: .76, flash: 24, lasts: 2.85 }
// The rare ones, in the order of their numbers. Friends are sent the number, so another
// one is only ever added at the end.
const rare = [
  // Hangs in the sky like a willow, and its long gold branches drip.
  { ...ordinary, drag: 1.05, sink: 0, heavy: 5.6, wind: .08, trail: 34, tail: t => min(2.3, .3 + .66 * t), head: 1.3, width: 1.05, glitter: .4, flash: 20, lasts: 7.6 },
  // Each star breaks into small sparks at its end.
  { ...ordinary, wind: .3, trail: 8, tail: () => .24, head: 1.2, width: .7, crackle: 14, flash: 20, lasts: 3.4 },
  // Opens slowly and very wide.
  { ...ordinary, drag: .62, sink: 0, heavy: 1.6, wind: .3, trail: 13, tail: t => min(1.15, .4 + .4 * t), head: 2.1, width: 1.2, flash: 40, lasts: 6.5 },
  // Small bursts opening one after another.
  { ...ordinary, wind: .3, trail: 8, tail: () => .34, head: 1.7, width: .95, flash: 14, lasts: 4.2 },
  // Flat, with six branching arms.
  { ...ordinary, drag: 1.5, sink: 0, heavy: 1.5, wind: .3, trail: 6, tail: () => .16, head: 1.5, width: .9, glitter: .3, flash: 20, lasts: 5 },
]
export const rareKinds = rare.length
export const isRareKind = n => Number.isInteger(n) && n > 0 && n <= rareKinds
export const styleOf = shot => rare[shot.rare - 1] ?? ordinary
// More dots than this are never drawn for the stars of one firework.
export const mostDots = 136 * 17

// When and where the small bursts of the bouquet open: seconds after the shell breaks.
export const blooms = [.5, .68, .86, 1.04, 1.22, 1.4, 1.58]

function sphere(shot) {
  const rand = dice(shot.seed), { stars, heart, turn, tail } = palettes[paletteOf(shot.seed)]
  // One in four is a ring round a small ball.
  const ring = floor((shot.seed >>> 0) / sorts) % 4 === 1
  // Tilt the ring relative to the launch, so the shooter never sees it edge-on.
  const [across, up] = facing(shot, (shot.angle ?? 1.48) - .32)
  return Array.from({ length: 136 }, (_, i) => {
    const a = i * 2.39996 + rand() * .12, core = i >= 100
    const y = 1 - 2 * ((core ? i - 100 : i) + rand()) / (core ? 36 : 100)
    const belt = ring && !core, r = belt ? 1 : sqrt(1 - y * y), v = (core ? 12 : 26) * (.84 + rand() * .31)
    const u = r * cos(a), w = r * sin(a), plain = core ? heart : i % 8 ? stars : cream
    return star(belt ? across.map((n, k) => u * n + w * up[k]) : [u, y, w], v,
      { tint: plain, turn: core || !(i % 8) ? plain : turn, tail: i % 3 ? tail : gold, life: 1.45 + 1.34 * rand(), phase: 45 * rand() })
  })
}
const amber = light(0xffa52e), rust = light(0xe0691c)
function willow(shot) {
  const rand = dice(shot.seed)
  return ball(64, rand, (way, i) => star(way, i % 4 ? 23 * (.86 + .28 * rand()) : 12 + 4 * rand(),
    { tint: gold, turn: amber, tail: rust, life: 3.9 + 1.3 * rand(), phase: 45 * rand() }))
}
const lime = light(0xa6ff5e), moss = light(0x3fd46a)
function cricket(shot) {
  const rand = dice(shot.seed)
  return ball(100, rand, way => star(way, 25 * (.8 + .34 * rand()), { tint: lime, turn: lime, tail: moss, life: 1.35 + 1.25 * rand(), phase: 45 * rand() }))
}
const petal = light(0xff5c9c), pollen = light(0xffcf6a), blush = light(0xffb0c4)
function chrysanthemum(shot) {
  const rand = dice(shot.seed)
  return [
    ...Array.from({ length: 118 }, (_, i) => {
      const a = i * 2.39996, y = 1 - 2 * (i + .5) / 118, r = sqrt(1 - y * y)
      return star([r * cos(a), y, r * sin(a)], 30 * (.95 + .1 * rand()), { tint: petal, turn: pollen, tail: blush, life: 4.5 + .8 * rand(), phase: 45 * rand() })
    }),
    ...ball(44, rand, way => star(way, 12 * (.85 + .3 * rand()), { tint: pollen, turn: cream, tail: pollen, life: 3.6 + .8 * rand(), phase: 45 * rand() })),
  ]
}
// Clover, daisies, bluebells and buttercups.
const meadow = [0xff6fa8, 0xfff4dc, 0x8f8bff, 0xffcb52].map(light)
function bouquet(shot) {
  const rand = dice(shot.seed), first = floor(rand() * meadow.length), turned = rand() * 2 * PI
  return blooms.flatMap((at, k) => {
    // The stem flies out from the middle, and the flower opens at its end.
    const a = turned + k * 2.39996 * 1.6, y = k ? .75 * sin(k * 2.1) : .2, r = k ? sqrt(1 - y * y) : 0
    const v = k ? 30 + 7 * rand() : 9, stem = star([r * cos(a), y, r * sin(a)], v, { tint: gold, turn: gold, tail: amber, life: at, phase: 45 * rand() })
    const from = flight(rare[3], stem, at, {}), tint = meadow[(first + k) % meadow.length], pale = tint.map(c => c + (1 - c) * .2)
    return [stem, ...ball(30, rand, (way, i) => star(way, i % 5 ? 18 * (.9 + .2 * rand()) : 7, { at, ...from, tint: i % 5 ? tint : gold, turn: i % 5 ? pale : gold, tail: tint, life: 1.5 + .6 * rand(), phase: 45 * rand() }))]
  })
}
const frost = light(0xf2f8ff), ice = light(0x9fd0ff)
function snowflake(shot) {
  const rand = dice(shot.seed), [across, up] = facing(shot, .95), turned = rand() * PI / 3, stars = []
  const add = (r, side, tint) => {
    for (let arm = 0; arm < 6; arm++) {
      const a = turned + arm * PI / 3, u = r * cos(a) - side * sin(a), w = r * sin(a) + side * cos(a)
      stars.push(star(across.map((n, k) => u * n + w * up[k]), 33, { tint, turn: ice, tail: tint, life: 4.1 + .5 * rand(), phase: 45 * rand() }))
    }
  }
  // An arm, and three pairs of twigs that point outwards.
  for (let i = 0; i <= 12; i++) add(.08 + .92 * i / 12, 0, i % 3 ? frost : cream)
  for (const [r, long, count] of [[.3, .16, 2], [.5, .27, 4], [.73, .19, 3]])
    for (let i = 1; i <= count; i++) for (const side of [-1, 1]) add(r + .5 * long * i / count, side * .87 * long * i / count, i === count ? ice : frost)
  return stars
}
const shapes = [sphere, willow, cricket, chrysanthemum, bouquet, snowflake]
// All the stars of a launch. `at` is the moment each one starts, if not at once, and
// `x`, `y`, `z` are where, measured from the middle.
export const starsOf = shot => shapes[isRareKind(shot.rare) ? shot.rare : 0](shot)

// Where a star is, `age` seconds after it started, measured from the middle of the burst.
export function flight({ drag, sink, heavy = 0, wind }, { vx, vy, vz, x = 0, y = 0, z = 0 }, age, out) {
  const travel = (1 - exp(-drag * age)) / drag
  out.x = x + vx * travel + wind * age * age
  out.y = y + vy * travel - sink * age * age - heavy * (age - travel) / drag
  out.z = z + vz * travel
  return out
}
// How far a star has turned into its second colour: not at first, and wholly before it goes out.
export const turning = f => { const v = max(0, min(1, (f - .3) / .4)); return v * v * (3 - 2 * v) }
