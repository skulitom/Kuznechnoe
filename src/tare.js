import { sampleWagon } from './wagonNumbers.js'
import { useTime } from './busyPlan.js'
import { crewLanding } from './crewLanding.js'
import { story } from './gameMode.js'
import { tr } from './language.js'
import { hatchHandle, loadHatch, loadYaw } from './loadHatchPlan.js'
import { datum } from './stationPlan.js'
import { atScale, latch, plate, tareTarget, weighFoot } from './tarePlan.js'

export const tareLabel = action => action === 'ride'
  ? tr('К вагону № ', 'Ride to wagon ') + sampleWagon
  : tr('Потянуть кольцо весов', 'Pull the scale ring')

const nx = Math.sin(loadYaw), nz = Math.cos(loadYaw)
export const unloading = [
  [-.43, 2.1], [.66, 2.1], [-1.38, 1.15], [1.8, 1.4],
  [-.22, 1], [.83, .87], [-2.24, .52], [2.24, .43],
].map(([side, front]) => {
  const x = loadHatch.x + side * nz + front * nx, z = loadHatch.z - side * nx + front * nz
  const dx = x - hatchHandle.x, dz = z - hatchHandle.z
  return { x, z, yaw: Math.atan2(dx, dz), pitch: Math.atan2(datum + 1.77 - hatchHandle.y, Math.hypot(dx, dz)), stairStep: 0 }
})

export function unloadAt(player, others, slot) {
  return crewLanding(unloading, player, others, slot, datum, .22)
}

export function tarePlay({ s, bag, eye, offBy, sound, travel, blocked, visit = slot => slot }) {
  const target = () => tareTarget(s, eye, offBy)
  const feet = new Map()
  function clear() {
    feet.clear()
    s.tare = null
  }
  function step(dt, others, turningDay, player, reduced) {
    if (turningDay || !s.watch || !s.neural || !s.weighbill || !atScale(s, 7) || !story()) {
      if (!s.tare) return false
      clear()
      return true
    }
    if (s.tare?.day !== s.watch.day) {
      feet.clear()
      s.tare = { day: s.watch.day, free: false, load: 0, pull: 0, needle: 0, swing: 0, lift: 0 }
    }
    if (s.mode !== 'walk') {
      feet.clear()
      return false
    }
    const gauge = s.tare
    let load = 0, released = false
    function weigh(id, p, local) {
      const foot = weighFoot(feet.get(id), p, local)
      if (foot?.down) {
        feet.set(id, foot)
        load = Math.max(load, foot.duck ? 2 : 1)
      } else {
        feet.delete(id)
        if (foot?.release) released = true
      }
    }
    if (player.climbing || player.reeling || player.onRoof || s.stuck || s.wading || s.swimming) feet.delete(s)
    else weigh(s, s, true)
    // A player can leave and be replaced in the same slot between frames.
    // Only the walker who pressed the plate can release that step.
    for (const id of feet.keys()) if (id !== s && !others.some(p => visit(p.slot) === id)) feet.delete(id)
    for (const p of others) weigh(visit(p.slot), p.told ?? p, false)

    const changed = load !== gauge.load || released && !gauge.free
    if (released && !gauge.free) {
      gauge.free = true
      sound('clink', latch, .72)
    } else if (load && load !== gauge.load && !gauge.free) sound('clunk', plate, .47)
    gauge.load = load
    const turn = gauge.free ? 1 : load === 2 ? -1 : load ? -.61 : 0
    const slide = (n, end, speed) => reduced ? end : n + Math.sign(end - n) * Math.min(Math.abs(end - n), speed * dt)
    const moving = gauge.needle !== turn || gauge.lift < 1 || gauge.pull > 0 || gauge.free && gauge.swing < 1
    gauge.needle = slide(gauge.needle, turn, 6)
    gauge.swing = slide(gauge.swing, Number(gauge.free), 3.8)
    gauge.lift = slide(gauge.lift, 1, 1.9)
    gauge.pull = Math.max(0, gauge.pull - dt)
    return changed || moving
  }

  function use(shown, player, others, slot) {
    const part = target()
    // A partner can release the catch between looking at the ring and
    // pulling it. Only a fresh choice to board can move this player.
    if (!part || shown?.kind !== part.kind || shown.what !== part.what) return false
    if (part.what === 'pull') {
      if (s.tare.pull > 0) return false
      s.tare.pull = .81
      s.use = { ...latch, left: useTime }
      sound('clunk', latch, .53)
      return true
    }
    const problem = blocked()
    if (problem) return problem
    const at = unloadAt(player, others, slot)
    if (!at) return tr('У вагона тесно. Весы подождут.', 'No room beside the wagon. The scales can wait.')
    clear()
    sound('clunk', latch, .6)
    travel({ ...at, flashlight: s.flashlight, fov: s.fov, autoLens: s.autoLens })
    bag.learn('zero-load')
    sound('clink', hatchHandle, .65)
    return true
  }
  return { target, use, step }
}
