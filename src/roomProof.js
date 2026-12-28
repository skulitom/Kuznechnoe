import { beamHitsStamp } from './carbonLight.js'
import { tr } from './language.js'
import { pressMachine, pressPoint } from './pressSidingPlan.js'

// On the full-size carbon in the study, the same impression already has
// two different times. Here the wheel can remember both on the same sheet.
const pin = (x, y, z) => pressPoint(pressMachine, x, y, z)
export const controls = {
  lever: pin(.4, 1.24, .294), wheel: pin(-.4, 1.307, .255),
  lamp: pin(.143, 1.353, .303), slip: pin(0, 1.106, .535),
  out: pin(.043, 1.223, .447), in: pin(.043, 1.223, .375),
  bed: pin(-.194, 1.241, .456),
}
const reach = { wheel: .145, lever: .116, lamp: .066, slip: .085, chair: .072, bed: .077 }
const side = p => (p.x - pressMachine.x) * Math.sin(pressMachine.yaw) + (p.z - pressMachine.z) * Math.cos(pressMachine.yaw)
export const facesPress = p => side(p) > .47 && Math.abs(p.x - pressMachine.x) < 3.6 && Math.abs(p.z - pressMachine.z) < 3.6

export function newProof(crease = false) {
  return {
    stamps: 0, lit: false, beam: 0, filed: false, out: true, sealed: false, crease,
    cue: null, motion: 0, slide: 1, receipt: 0, rise: 0, seal: 0,
  }
}

export const hasChair = proof => !!proof?.filed && proof.stamps === 3
const bright = p => p.lit || p.beam > 0

// The miniature and the lever have separate reach, even for a player in
// the back row. Compare angles before enlarging the targets for touch.
export function proofTarget(s, eye, offBy, addressed) {
  const p = s.roomProof
  if (!p || !facesPress(s) || p.sealed && p.seal < 1) return
  let best
  function offer(what, act, at = controls[what]) {
    const d = Math.hypot(at.x - s.x, at.y - eye(), at.z - s.z)
    if (d > 2.9) return
    const off = offBy(at)
    if (off <= .024 + Math.atan2(reach[what], d) && (!best || off < best.off))
      best = { kind: 'siding', what, act, at, off }
  }
  if (!p.sealed) {
    offer('lamp', p.lit ? 'dark' : 'light')
    if (!p.motion) offer('wheel', 'wind')
    if (!p.filed) offer('slip', 'fold')
    if (hasChair(p) && p.rise === 1 && p.slide === +p.out)
      offer('chair', p.out ? 'tuck' : 'pull', p.out ? controls.out : controls.in)
  }
  if (addressed) offer('bed', 'home')
  if (!hasChair(p) || p.sealed) offer('lever', 'print')
  else if (p.rise === 1 && p.slide === +p.out) offer('lever', p.out ? 'send-out' : 'send-in')
  return best
}

export function proofLabel(act) {
  if (act === 'home') return tr('Шагнуть на покрывало домой', 'Step onto the blanket to go home')
  if (act === 'light') return tr('Нажать на маленькую лампу', 'Press the little lamp')
  if (act === 'dark') return tr('Погасить маленькую лампу', 'Switch off the little lamp')
  if (act === 'wind') return tr('Повернуть маховик', 'Turn the wheel')
  if (act === 'fold') return tr('Подогнуть копирку', 'Fold the carbon under')
  if (act === 'tuck') return tr('Задвинуть креслице', 'Tuck the little chair in')
  if (act === 'pull') return tr('Отодвинуть креслице', 'Pull the little chair out')
  if (act === 'send-in' || act === 'send-out') return tr('Отправить оттиск домой', 'Send the print home')
}

export function reviseProof(s, bag, part, sound) {
  const p = s.roomProof
  const { what, at } = part
  function tryAgain(cue) {
    p.cue = cue
    bag.learn(cue)
    sound('clunk', at, .42)
    return true
  }
  p.cue = null
  if (what === 'slip') {
    if (!s.pressInk) return tryAgain('wagon-mark')
    p.filed = true
    bag.learn('proof-fold')
  } else if (what === 'wheel') {
    if (p.motion) return false
    if (bag.weighbill !== 3) return tryAgain('balance-mark')
    p.motion = 1
    p.stamps |= bright(p) ? 2 : 1
    bag.learn('proof-clock')
    if (bright(p)) bag.learn('proof-light')
  } else if (what === 'lamp') {
    if (!bag.knows('direct-line')) return tryAgain('ivory-mark')
    p.lit = !p.lit
    p.beam = 0
    if (p.lit) bag.learn('proof-light')
  } else if (what === 'chair') {
    p.out = !p.out
  } else if (what === 'lever') {
    if (!bag.neural) return tr('Подпись ставится ухом. Приложите жетон.', 'Please sign with your ear. Insert required.')
    if (!bag.sendRoom(p.out ? 'out' : 'in', s.pressInk)) return tr('Не удалось записать. Рычаг свободен.', 'Couldn’t save. The lever is free to try again.')
    p.sealed = true
  } else return false
  sound(what === 'wheel' || what === 'lever' ? 'clunk' : 'clink', at, .6)
  return true
}

// A torch has the same effect as the miniature switch. Its filament cools
// slowly enough to let one walker turn back to the wheel after lighting it.
export function advanceProof(s, dt, eye, others, reduced, powered, sound) {
  const p = s.roomProof
  if (!p) return false
  let changed = false
  const move = (key, to, seconds) => {
    const v = p[key]
    if (v === to) return
    p[key] = reduced || Math.abs(to - v) <= dt / seconds ? to : v + Math.sign(to - v) * dt / seconds
    changed = true
  }
  if (!p.sealed && !p.lit && powered) {
    const lit = bright(p)
    const fromFront = person => facesPress(person) && !person.stairStep
    const beam = beamHitsStamp(s, eye, others, reduced, controls.lamp, 0, fromFront, facesPress(s))
    p.beam = beam ? 2.4 : Math.max(0, p.beam - dt)
    if (lit !== bright(p)) changed = true
  }
  move('receipt', +p.filed, .39)
  move('motion', 0, .6)
  move('slide', +p.out, .44)
  if (hasChair(p) && p.rise === 0) sound('chalkKnock', controls.out)
  move('rise', +hasChair(p), .85)
  if (p.sealed) {
    const t = p.seal
    move('seal', 1, 1.42)
    if (t < .7 && p.seal >= .7) sound('printer', controls.lever, .6)
  }
  return changed
}
