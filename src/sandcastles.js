import { sandpit } from './beachDetails.js'
import { foodIds } from './foodPlan.js'
import { hillPlay, courtPlay } from './playgroundPlan.js'
import { markerColor, partySize } from './partyPlayers.js'
import { presents } from './presents.js'

const { cos, sin, abs, hypot } = Math
// Leave room around the beach umbrella. The two square pits have raised
// sand, level on the hill and draped over the slope on Gagarina.
export const pits = [
  { at: hillPlay.sand, level: .179, flat: true, reach: 2.66 },
  { at: courtPlay.sandpit, level: .169, reach: 2.46 },
  { at: [sandpit.at[0] - .39, sandpit.at[1] + .27, 0], level: .008, reach: 2.83, summer: true },
]
export const plots = [[-.56, -.39], [.56, -.39], [.56, .39], [-.56, .39], [0, 0]]

// Stable codes for the shared town. Each corner gets a flag in its
// builder's colour or the colour of the actual toy they brought.
const tools = ['pail-red', 'pail-blue', 'pail-green', 'pail-orange',
  'truck-red', 'truck-blue', 'truck-yellow', 'truck-green', 'truck-purple']
const bare = code => code <= partySize
const stamp = (id, slot) => {
  const tool = tools.indexOf(id)
  return tool >= 0 ? partySize + 1 + tool : slot + 1
}
export function sandStyle(code) {
  return bare(code) ? { kind: 'hands', color: markerColor(code - 1) } : presents[tools[code - partySize - 1]]
}
export function sandPoint(pit, i, H) {
  const [u, v] = plots[i], [cx, cz, a] = pit.at
  const x = cx + u * cos(a) - v * sin(a), z = cz + u * sin(a) + v * cos(a)
  return { x, z, y: (pit.flat ? H(cx, cz) : H(x, z)) + pit.level }
}

export function sandcastles({ s, player, H, slot = () => 0, guest = () => false,
  send = () => {}, ask = () => false, sound = () => {} }) {
  const count = pits.length * plots.length
  const fresh = () => Array(count).fill(0)
  let cells = fresh()
  const row = () => JSON.stringify(cells)
  const offset = site => site * plots.length
  function close(site, p) {
    const { at: [x, z], summer, reach } = pits[site]
    if (summer && s.season === 3 || abs(p.x - x) > reach || abs(p.z - z) > reach) return false
    const height = p === s ? player.surface(p.x, p.z) : p.y
    return abs(height - H(x, z)) < 1.2 && hypot(x - p.x, z - p.z) <= reach
  }

  function choose(site, p, code) {
    if (!close(site, p)) return
    const start = offset(site)
    const [x, z] = pits[site].at
    const dx = x - p.x, dz = z - p.z
    if (hypot(dx, dz) > .8 && -dx * sin(p.yaw) - dz * cos(p.yaw) < .51 * hypot(dx, dz)) return
    // Grow the four corners first, then the keep. A bucket or tipper
    // can improve a hand-shaped mound without undoing anyone else's work.
    const empty = cells.indexOf(0, start)
    const finished = empty < 0 || empty >= start + plots.length
    if (finished && bare(code)) return
    let best, score = Infinity
    for (let i = 0; i < plots.length; i++) {
      const old = cells[start + i]
      if (finished ? !bare(old) : old || i === 4 && empty !== start + i) continue
      const at = sandPoint(pits[site], i, H)
      const x = at.x - p.x, z = at.z - p.z
      const next = hypot(x, z) + .9 * abs(x * cos(p.yaw) - z * sin(p.yaw))
      if (next >= score) continue
      best = { ...at, y: at.y + .18, site, i, code, kind: sandStyle(code).kind }
      score = next
    }
    return best
  }
  function target() {
    if (s.mode !== 'walk' || s.target || s.seat || s.hang || s.jump || s.swimming || s.wading ||
        s.ride || s.hold || s.offer || s.onShoulders || s.pitch < .12 || player.climbing) return
    for (let site = 0; site < pits.length; site++) {
      if (abs(s.x - pits[site].at[0]) > 3 || abs(s.z - pits[site].at[1]) > 3) continue
      const code = stamp(s.food, slot())
      if (s.food && bare(code)) return
      return choose(site, s, code)
    }
  }
  function build(what) {
    cells[offset(what.site) + what.i] = what.code
    sound('packSand', what)
    send(row())
    return true
  }
  function use(what) {
    const here = target()
    if (!here || what.site !== here.site || here.code !== what.code) return false
    return guest() ? ask(String(here.site)) : build(here)
  }
  function requested(text, pose, who) {
    if (guest() || typeof text !== 'string' || !/^[012]$/.test(text) || !pose || !Number.isInteger(who) || who < 0 || who >= partySize ||
        ![pose.x, pose.y, pose.z, pose.yaw].every(Number.isFinite) || pose.climbing || pose.swimming ||
        pose.jumping || pose.onShoulders || pose.hold || pose.up || pose.seatYaw != null || pose.busy === 'away') return false
    if (pose.food != null && !Number.isInteger(pose.food)) return false
    const code = stamp(foodIds[pose.food], who)
    if (pose.food != null && bare(code)) return false
    // The host resolves simultaneous requests against the latest layout.
    // Neither the tool nor an arbitrary cell comes from the request.
    const here = choose(+text, pose, code)
    return !!here && build(here)
  }
  function match(text) {
    if (typeof text !== 'string' || text.length > count * 3 + 1) return false
    let next
    try { next = JSON.parse(text) } catch { return false }
    if (!Array.isArray(next) || next.length !== count ||
        next.some(code => !Number.isInteger(code) || code < 0 || code > partySize + tools.length)) return false
    const changed = next.findIndex((code, i) => code && code !== cells[i])
    if (changed >= 0 && next.every((code, i) => i === changed || code === cells[i]))
      sound('packSand', sandPoint(pits[Math.floor(changed / plots.length)], changed % plots.length, H))
    cells = next
    return true
  }
  return {
    target, use, requested, match, row,
    fresh() { cells = fresh() },
    get cells() { return cells },
    status: () => pits.map((_, i) => cells.slice(offset(i), offset(i + 1))),
  }
}
