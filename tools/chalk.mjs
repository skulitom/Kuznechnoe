// Finds the holds that climbers would chalk: the climber of the game goes up a few well-known walls, and the
// good holds of the easiest line are kept. Run `node tools/chalk.mjs` again after a change to the cliffs or
// to the climber. tools/test_summits.mjs tells when that is needed.
import { writeFileSync } from 'node:fs'
import { climbWall, crags, water } from './land.mjs'

// A name, about where, and how far along the wall to look for a line.
const walls = [
  ['church', 1592, 540, 9], ['lovers', 750, 447, 9], ['kuznechnoye', 1173, 901, 9], ['okunovka', -770, -1269, 9],
  ['oldQuarry', 2133, 944, 7], ['rovnoye', 615, -1333, 7], ['cliff', 1198, -1493, 7], ['pit', -1485, -737, 7],
]
const { hypot, min, max } = Math

// One go at a wall. A line is only good if nobody falls off it and the hands have something to do.
function attempt(c, along) {
  const holds = []
  let least = 1
  const { s, news, base, feet, seconds } = climbWall(c, { along, seconds: 100, jumps: false, watch: ({ s }) => ({
    tell(kind, hand) {
      if (kind === 'hold') holds.push([hand.x, hand.y, hand.z, hand.q])
      // Both hands take hold at once, and at the end they press on the edge.
      if (kind === 'grab') for (const { hand, x, y, z, q } of s.climb.limbs) if (hand) holds.push([x, y, z, q])
      if (kind === 'over') for (const side of [-.25, .25]) holds.push([s.press.x + s.press.nz * side, s.press.y, s.press.z - s.press.nx * side, 1])
    },
    step() { least = min(least, s.arms) },
  }) })
  const falls = news.filter(kind => ['fall', 'thud', 'flat', 'scrape'].includes(kind)).length, slips = news.filter(kind => kind === 'slip').length
  if (feet() < c.top - 1.3 || falls || s.climb) return
  // One smudge for both hands, and none on what only the boots like. The first holds show where to start.
  const kept = [], start = holds[0]?.[1]
  for (const [x, y, z, q] of holds) if (q > (y - start < 1 ? .35 : .5) && !kept.some(k => hypot(k[0] - x, k[1] - y, k[2] - z) < .16)) kept.push([x, y, z])
  // From the ground one has to see where it starts, and to reach that.
  if (!(kept[0]?.[1] < c.top - c.rise + 2.6)) return
  const gaps = max(...kept.map((k, i) => k[1] - (kept[i - 1]?.[1] ?? base + 1.4)), c.top - (kept.at(-1)?.[1] ?? 0))
  return { x: c.x, z: c.z, rise: c.rise, up: feet() - base, seconds, least, slips, holds: kept, gaps, score: least + min(1.2, kept.length / c.rise) - .06 * slips - .25 * max(0, gaps - 1.4) }
}
const lines = []
for (const [id, x, z, reach] of walls) {
  const near = crags.columns.filter(c => hypot(c.x - x, c.z - z) < reach), rise = max(...near.map(c => c.rise))
  const dry = near.filter(c => c.rise > .72 * rise && !water(c.x + c.nx * (c.reach + 1.4), c.z + c.nz * (c.reach + 1.4)))
  const tries = dry.flatMap(c => [0, .6].map(along => attempt(c, along))).filter(Boolean).sort((a, b) => b.score - a.score), best = tries[0]
  if (!best || best.holds.length < 4) {
    console.log(id, `${rise.toFixed(1)} m: no line in ${tries.length} of ${2 * dry.length} tries`)
    continue
  }
  lines.push({ id, holds: best.holds.map(p => p.map(v => Math.round(100 * v) / 100)) })
  console.log(id, `(${best.x.toFixed(0)}, ${best.z.toFixed(0)}) ${best.rise.toFixed(1)} m, up ${best.up.toFixed(1)} m in ${best.seconds.toFixed(0)} s, arms ${best.least.toFixed(2)}, ${best.slips} slips, ${best.holds.length} holds, widest gap ${best.gaps.toFixed(1)} m, best of ${tries.length} in ${2 * dry.length}`)
}
const text = lines.map(({ id, holds }) => `  { id: '${id}', holds: ${JSON.stringify(holds)} },`).join('\n')
writeFileSync(new URL('../src/chalkHolds.js', import.meta.url), `// Written by tools/chalk.mjs: the good holds of one line on each of these walls, from the bottom up, in metres.
export const chalkLines = [
${text}
]
`)
