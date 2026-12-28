import { useTime } from './busyPlan.js'
import { story } from './gameMode.js'
import { tr } from './language.js'
import { directAt, inDutyRoom, phoneAt } from './powerHousePlan.js'

// The exchange rings the other set before the last digit comes round.
// The long answer on the receiver can reach it without the yard circuit.
const incoming = s => s.dutyPhoneOpen && (s.feederOn &&
  (s.dutyDialOpen && s.dutyDialSwing >= .59 || s.dutyDialled && s.dutyCall > 0) ||
  s.dutyLine?.full && s.dutyLine.hour)
const near = s => Math.abs(s.x - directAt.x) < 4 && Math.abs(s.z - directAt.z) < 4 && inDutyRoom(s.x, s.z)
const ready = s => s.mode === 'walk' && s.watch && story() && near(s)

export const directLabel = act => act === 'answer'
  ? tr('Ответить на белый телефон', 'Answer the ivory phone')
  : tr('Положить белую трубку', 'Put the ivory handset back')

export function directLine({ s, bag, eye, offBy, sound }) {
  let last = false, day
  function step(dt, reduced, turning) {
    if (turning) return false
    const here = ready(s)
    if (!here || day !== s.watch.day) {
      last = false
      day = s.watch?.day
      const was = s.direct
      s.direct = null
      if (!here) return !!was
    }
    const ring = !!incoming(s)
    if (ring && !last && !s.direct) {
      s.direct = { age: 0, up: 0, answered: false }
      sound('clink', directAt)
    }
    last = ring
    const call = s.direct
    if (!call) return false
    // Two taps, then a steady light. The call waits for each person
    // in the room even when the caller has already hung up.
    if (!call.answered) {
      if (call.age >= 1.2) return false
      const before = call.age
      call.age = Math.min(1.2, before + dt)
      if (before < .32 && call.age >= .32) sound('clink', directAt)
      call.shake = reduced ? 0 : Math.sin(42 * call.age) * Math.max(0, 1 - call.age)
      return true
    }
    if (call.up >= 1) return false
    const up = call.up
    call.up = reduced ? 1 : Math.min(1, up + dt / 1.5)
    if (up < .65 && call.up >= .65) sound('chalkKnock', directAt, .7)
    if (call.up === 1) bag.learn('direct-line')
    return true
  }

  function target() {
    if (!s.direct || !ready(s) || s.watch.day !== day || s.jump || s.wave || s.target || s.binoculars ||
        s.hold || s.ride || s.climb || s.cast || s.onShoulders || s.seatMotion || s.offer || s.fling < Infinity) return
    if (s.direct.answered && s.direct.up < 1) return
    const d = Math.hypot(directAt.x - s.x, directAt.y - eye(), directAt.z - s.z)
    if (d > 1.95) return
    const off = offBy(directAt)
    if (off > .025 + Math.atan2(.119, d) || offBy(phoneAt) <= off) return
    return { kind: 'direct', what: 'ivory', act: s.direct.answered ? 'replace' : 'answer', at: directAt, off }
  }
  function use(shown) {
    const now = target()
    if (!now || shown?.kind !== 'direct' || shown.act !== now.act) return false
    s.use = { ...directAt, left: useTime }
    if (now.act === 'answer') {
      s.direct.answered = true
      s.direct.shake = 0
      sound('pickup', directAt)
    } else {
      s.direct = null
      sound('clunk', directAt, .35)
    }
    return true
  }
  return { step, target, use }
}
