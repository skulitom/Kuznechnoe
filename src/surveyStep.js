import { beamHitsStamp, carbonObstacle } from './carbonLight.js'
import { story } from './gameMode.js'
import { benches } from './haulRoute.js'
import { tr } from './language.js'
import { heldItem } from './pocket.js'
import { dispatchPoint } from './quarryPath.js'
import { sightFeet, surveyPoint } from './surveyPlan.js'

// The staffs sit off the walking line. Face the next one down the bench
// even when the ground between here and there falls away.
export const staffs = sightFeet.map(([x, z], i) =>
  ({ x, z, i, foot: i === 3 ? { x: 590, z: -1324.3 } : benches[i] }))
export const crosshair = (at, floor) => ({ x: at.x, z: at.z, y: floor(at.x, at.z) + 1.55 })
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const beside = s => staffs.find(p => Math.abs(p.x - s.x) < 5 && distance(p, s) < 5)
const standing = s => s.mode === 'walk' && !s.seat && !s.seatMotion && !s.jump && !s.ride && !s.climb &&
  !s.target && !s.onShoulders && !s.hold && !s.cast && !s.swimming && !s.stairStep && !s.wave
const angle = (s, at) => Math.atan2(s.x - at.x, s.z - at.z)

// The nearer two sights fit the ordinary lens. For the long crossing the
// two halves only agree at higher magnification. A torch across the pit
// supplies the second image even to someone with plain binoculars.
export function surveyFocus(s, floor, others, offBy) {
  if (!s.binoculars || !s.neural || !standing(s) || !story() || !floor) return
  const from = beside(s)
  if (!from) return
  for (const to of [staffs[from.i - 1], staffs[from.i + 1]]) {
    if (!to) continue
    const at = crosshair(to, floor)
    const off = offBy(at)
    if (off > .65) continue
    const lit = !!others?.length && beamHitsStamp(s, null, others, false, at, 0, p => !p.stairStep, false)
    if (!s.sighted && !lit) return
    const metres = Math.round(distance(from, to))
    const enlargement = lit || metres < 100 ? 1 : Math.min(1, 15 / s.fov)
    const ready = enlargement === 1 && off <= Math.min(.026, s.fov * .00115)
    return { from, to, at, off, metres, enlargement, lit, ready }
  }
}

export function surveyOffer(s, floor, others, offBy) {
  const focus = surveyFocus(s, floor, others, offBy)
  if (focus?.ready) return { kind: 'stride', what: focus.to, act: focus.from, off: focus.off, metres: focus.metres }
}

export const strideLabel = n => tr('Перешагнуть · ' + n + ' м', 'Take one step · ' + n + ' m')

// Keep everyone beside the same staff and facing along the line. Try the
// outside row before using anyone else's assigned place.
export function surveyLanding(from, to, player, others, slot) {
  if (!staffs.includes(from) || !staffs.includes(to) || Math.abs(from.i - to.i) !== 1) return
  const next = staffs[to.i + Math.sign(to.i - from.i)] ?? (to.i ? dispatchPoint : surveyPoint)
  const { foot } = to
  const first = Number.isInteger(slot) && slot >= 0 && slot < 4 ? slot : 0
  for (let i = 0; i < 8; i++) {
    const n = (Math.max(0, i - 1) + first) % 4
    const x = foot.x + (n % 2 ? 1 : -1) * (i >= 1 && i <= 4 ? 1.96 : .68)
    const z = foot.z + (n < 2 ? -.56 : .56)
    const pos = { x, z }
    const occupied = p => distance(p, pos) < 1
    if (distance(pos, to) < .85 || others.some(p => occupied(p) || p.told && occupied(p.told))) continue
    const at = player.start(x, z, 0)
    if (at.error || at.x !== x || at.z !== z ||
        !(Math.abs(player.surface(x, z) - player.surface(foot.x, foot.z)) < .65)) continue
    return { x, z, yaw: angle(pos, next), pitch: to.i === 0 ? .43 : to.i === 3 ? .08 : .012, stairStep: 0 }
  }
}

export function surveyStride(s, shown, player, others, slot, offBy) {
  if (shown?.kind !== 'stride' || heldItem(s) !== 'lens') return
  const now = surveyOffer(s, player.surface, others, offBy)
  if (!now || now.what !== shown.what || now.act !== shown.act) return
  const error = carbonObstacle(s, player, true)
  if (error) return { error }
  const at = surveyLanding(now.act, now.what, player, others, slot)
  return at ? { at } : { error: tr('На той стороне тесно. Дальномер подождёт.', 'No room on the other side. The distance can wait.') }
}
