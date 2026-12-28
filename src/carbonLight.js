import { beamMode } from './atmosphere.js'
import { carbonDoors, carbonFiled, carbonReady, onCarbonSide } from './carbonDoor.js'
import { deskPaper } from './deskCarbon.js'
import { flatStep } from './flatPlan.js'
import { tr } from './language.js'
import { heldItem } from './pocket.js'
import { flatRoom, rise, stairBay } from './stairPlan.js'
import { inStudy } from './television.js'
import { eyeHeight } from './walk.js'

// The bright centre of the beam falls on the paper. The edge of the
// sheet counts too, particularly when standing right up against the door.
function strikes(at, p, eye) {
  const dx = at.x - p.x, dy = at.y - eye, dz = at.z - p.z
  const d = Math.hypot(dx, dy, dz)
  if (d > 3.8) return false
  const ahead = -Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz
  return ahead * Math.cos(p.pitch) - Math.sin(p.pitch) * dy > d * Math.cos(.21 + Math.atan2(.08, d))
}

// Friends already send a switch, a gaze and the height of their soles.
// Use the last actual pose, never an interpolated step between floors.
export function beamHitsStamp(s, eye, others, reduced, at, step, onSide, local = true) {
  if (local && beamMode(s, reduced) && strikes(at, s, eye())) return true
  for (const friend of others) {
    const p = friend.told ?? friend
    if (!p.torch || p.busy || p.hid || p.seatYaw != null || p.climbing || p.swimming || !onSide(p)) continue
    const height = p.y + eyeHeight({ x: p.x, z: p.z, stairStep: step, crouch: p.crouch, bob: 0 })
    if (strikes(at, p, height)) return true
  }
  return false
}

const besideDesk = p => Math.abs(p.y - stairBay.sill - flatStep * rise) < 1 && flatRoom(p.x, p.z) === 'computer'

// Seen on the paper at home or through the unplugged TV. The physical
// lamp switch stays where it was, even when the paper changes colour.
export function deskBeam(s, eye, others, reduced, watching) {
  if (s.mode !== 'walk' || !s.flashlight && !others.length) return false
  const home = inStudy(s)
  if (!(home || watching) || !carbonFiled(s)) return false
  return beamHitsStamp(s, eye, others, reduced, deskPaper, flatStep, besideDesk, home)
}

export function litCarbon(s, eye, others, reduced) {
  if (s.mode !== 'walk' || !s.flashlight && !others.length) return
  const door = s.stairStep === flatStep ? carbonDoors[0] : carbonDoors[1]
  const { at } = door
  if (Math.abs(at.x - s.x) > 6 || Math.abs(at.z - s.z) > 6 ||
      !carbonReady(s) || !onCarbonSide(door, s)) return
  if (beamHitsStamp(s, eye, others, reduced, at, s.stairStep, p => onCarbonSide(door, p))) return door.id
}

export function carbonAction(s, door) {
  return s.carbonDoor !== door.id ? 'knock' : s.neural ? 'cross' : 'pull'
}

export function carbonLabel({ act, what }) {
  if (act === 'knock') return tr('Постучать', 'Knock')
  if (act === 'pull') return tr('Потянуть за край', 'Pull the tab')
  return what.id === 'hall' ? tr('Выйти на крыльцо', 'Step through to the porch')
    : tr('Войти в прихожую', 'Step through to the hall')
}

export function carbonObstacle(s, player, allowHeld = false) {
  if (s.splintered) return tr('Вы раздвоились. В проём проходит только один.', 'Splintered. Only one of you fits.')
  if (s.tied || s.offer || s.fling < Infinity || heldItem(s) && !allowHeld)
    return tr('Сначала освободи руки.', 'Free your hands first.')
  if (s.stuck || s.struggle || s.wading || s.onIce || s.press || player.reeling || player.climbing ||
      player.sliding || player.velocity().up)
    return tr('Встань на твёрдую землю.', 'Find firm footing first.')
}
