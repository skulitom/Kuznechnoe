import { flatDepth, flatStep, roomAt } from './flatPlan.js'
import { halfWidth, rise, stairBay, stairLocal, stairPoint } from './stairPlan.js'

// The rails in the photographs, with the panels as they hang parted
// [from, to, folds]. The little yellow panel meets the wide one off-centre.
export const drapes = [
  { name: 'living', x: 1.54, d: 7.94, w: 3, rail: 2.57, key: 'bronze', hem: .025, panels: [[-.02, .72, 8], [2.37, 3.1, 8]] },
  { name: 'computer', x: 4.98, d: -4.239, w: 2.5, rail: 2.46, key: 'brocade', hem: .045, panels: [[3.72, 4.27, 6], [5.7, 6.24, 6]] },
  { name: 'kitchen', x: 1.7, d: -5.175, w: 2.06, rail: 2.46, key: 'suns', hem: .36, panels: [[.76, .935, 2], [1.8, 2.73, 9]] },
].map(c => ({ ...c, seam: c.key === 'suns' ? 1.12 : c.x, at: c.name + 'DrapeAt', open: c.name + 'DrapeDrawn' }))

const floor = () => stairBay.sill + flatStep * rise
const reach = 1.4
export function drapeAmount(s, c) {
  const t = s[c.at] ?? 0
  return t * t * (3 - 2 * t)
}

// The sash swings inwards, so wait for the last ring to clear it.
export function drapeCovers(s, name) {
  const c = drapes.find(c => c.name === name)
  return !!c && !!(s[c.open] || s[c.at])
}

function local(pose, c) {
  if (!pose || pose.stairStep != null && pose.stairStep !== flatStep ||
      pose.y != null && Math.abs(pose.y - floor()) > 1.25) return
  const p = stairLocal(pose.x, pose.z)
  if (!p) return
  const x = p[0] - halfWidth, d = -p[1] - flatDepth
  if (roomAt(x, d) === c.name && (c.d - d) * Math.sign(c.d) > 0) return { x, d }
}

function point(c, u, h) {
  const [x, z] = stairPoint(halfWidth + u, -flatDepth - c.d)
  return { x, y: floor() + h, z }
}

export function drapePoint(s, index) {
  const c = drapes[index], at = drapeAmount(s, c)
  return point(c, c.x + (c.seam - c.x) * at, c.rail - .12)
}

function reachable(pose, s, c, draw) {
  if (!c || !!s[c.open] === draw || (s[c.at] ?? 0) !== +!!s[c.open]) return
  const sash = s.windows?.[c.name]
  if (draw && (sash?.open || sash?.swing)) return
  const p = local(pose, c)
  if (!p || pose.seat || pose.seatYaw != null || pose.jump || pose.jumping ||
      pose.onShoulders || pose.wave || pose.binoculars || pose.target) return
  const away = Math.abs(p.d - c.d)
  if (away > reach) return
  // Intersect a circle of arm's reach with the cloth itself. The glass
  // between the parted panels keeps its own action.
  const span = Math.sqrt(reach * reach - away * away)
  const panels = draw ? c.panels : [[c.panels[0][0], c.panels[1][1]]]
  const ranges = panels.map(([l, r]) => [Math.max(l, p.x - span), Math.min(r, p.x + span)]).filter(([l, r]) => l <= r)
  if (ranges.length) return { ...p, ranges }
}

export function drapeValid(pose, s, index, draw) {
  return !!reachable(pose, s, drapes[index], draw)
}

export function drapeTarget(s, eye, offBy) {
  if (s.mode !== 'walk' || s.stairStep !== flatStep) return
  let best
  for (const [index, c] of drapes.entries()) {
    const draw = !s[c.open], p = reachable(s, s, c, draw)
    if (!p) continue
    const heading = -s.yaw - stairBay.angle, t = (c.d - p.d) / Math.cos(heading)
    if (t <= 0) continue
    // Aim at the actual fold, from above the study monitor to the rail.
    const u = p.x + t * Math.sin(heading)
    const y = Math.max(c.name === 'computer' ? 1.32 : 1, Math.min(c.rail - .03, eye - floor() - t * Math.tan(s.pitch)))
    for (const [l, r] of p.ranges) {
      const at = point(c, Math.max(l, Math.min(r, u)), y), off = offBy(at)
      if (off <= .09 && (!best || off < best.off))
        best = { kind: 'fixture', what: { act: draw ? 'draw' : 'part', index }, at, off }
    }
  }
  return best
}

export function advanceDrapes(s, dt, reduced = false) {
  let changed = false
  for (const c of drapes) {
    const at = s[c.at] ?? 0, end = +!!s[c.open]
    if (at === end) continue
    const step = reduced ? 1 : dt / .85
    s[c.at] = end ? Math.min(1, at + step) : Math.max(0, at - step)
    changed = true
  }
  return changed
}
