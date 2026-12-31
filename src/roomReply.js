import { chairs, flatDepth, flatStep } from './flatPlan.js'
import { story } from './gameMode.js'
import { tr } from './language.js'
import { pressMachine, sidingLanding } from './pressSidingPlan.js'
import { stairLocal } from './stairPlan.js'
import { spot } from './teaPlan.js'
import { inStudy } from './television.js'

// Paper clipped off-centre leaves the backrest and the cushion usable.
// Keep the name tag with the chair, including while a friend is moving it.
const chair = chairs[0]
const back = s => chair.d + chair.dd * (s[chair.at] ?? 0) + .311
export const replyPoint = s => spot([chair.x + .123, back(s)], 1.055)

export function replyTarget(s, eye, offBy) {
  const what = s.roomPrint
  if (!what || !story() || !inStudy(s) || !s.watch || s.binoculars || s.target || s.jump || s.seat ||
      s.seatMotion || s.wave || s.onShoulders || s.hold || s.cast || s.ride || s.pc || s.climb) return
  if ((s[chair.at] ?? 0) !== +!!s[chair.open]) return
  if (-stairLocal(s.x, s.z)[1] - flatDepth <= back(s)) return
  const at = replyPoint(s), distance = Math.hypot(at.x - s.x, at.y - eye(), at.z - s.z)
  if (distance > 2.2) return
  const off = offBy(at)
  if (off < .017 + Math.atan2(.105, distance)) return { kind: 'roomReply', what, at, off }
}

// Four places on the floor even with the chair out. Approach the slip
// from the room side and keep each traveller's first choice separate.
const stops = [[4.42, -2.26], [5.37, -2.5], [4.43, -1.145], [5.335, -1.5]].map(p => spot(p))

export function studyLanding(s, player, others = [], slot = 0) {
  const view = replyPoint(s)
  function open({ x, y, z }) {
    const near = p => Math.hypot(p.x - x, p.z - z) < .92 && (p.y == null || Math.abs(p.y - y) < 1.8)
    if (s.grandma && near(s.grandma) || others.some(p => near(p) || p.told && near(p.told))) return
    const at = player.start(x, z, 0, false, false, flatStep)
    if (!at.error && at.x === x && at.z === z)
      return { x, z, stairStep: flatStep, yaw: Math.atan2(x - view.x, z - view.z),
        pitch: Math.atan2(y + 1.62 - view.y, Math.hypot(x - view.x, z - view.z)) }
  }
  const waiting = new Set([slot])
  for (const peer of others) {
    const p = peer.told ?? peer
    if (Math.hypot(p.x - pressMachine.x, p.z - pressMachine.z) < 3.5) waiting.add(peer.slot)
  }
  const available = stops.map(open)
  if (available[slot]) return available[slot]
  const earlier = available.filter((p, i) => i < slot && !p && waiting.has(i)).length
  return available.filter((p, i) => p && !waiting.has(i))[earlier]
}

export function foldRoom(s, bag, player, others, slot, home, blocked) {
  if (!story() || !s.watch || s.mode !== 'walk' || (!bag.roomOrder && !bag.roomPrint?.seen)) return
  if (home ? !s.roomProof || Math.hypot(s.x - pressMachine.x, s.z - pressMachine.z) > 3.5
    : !inStudy(s) || !bag.roomPrint?.seen) return
  if (!bag.neural) return { error: tr('На сгибе есть место для жетона.', 'There’s a space for the insert in the crease.') }
  if (blocked) return { error: blocked }
  const at = home ? studyLanding(s, player, others, slot) : sidingLanding(1, player, others, slot, s)
  if (!at) return { error: tr('На той стороне тесно. Бумага подождёт.', 'No room on the other side. The paper will wait.') }
  return { at: { x: at.x, z: at.z, yaw: at.yaw, pitch: at.pitch, stairStep: home ? flatStep : 0 } }
}
