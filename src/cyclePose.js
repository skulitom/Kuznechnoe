import { cycleTints } from './cyclePlan.js'

// The wheel can turn more than halfway between two messages. Keep 32 turns
// of each angle so even after a pause the spokes turn in the right direction.
const turn = 2 * Math.PI, span = 32 * turn, ticks = 1024 / turn
const phase = a => Math.round(a * ticks) & 32767
export function writeCycle({ id, pitch, lean, steer, wheel, crank }) {
  return [id, Math.round(pitch * 1000), Math.round(lean * 1000), Math.round(steer * 1000), phase(wheel), phase(crank)]
}

export function readCycle(row) {
  if (!Array.isArray(row) || row.length !== 6 || !row.every(Number.isInteger)) return
  const [id, pitch, lean, steer, wheel, crank] = row
  if (!cycleTints[id] || Math.abs(pitch) > 600 || Math.abs(lean) > 240 || Math.abs(steer) > 650 ||
      wheel < 0 || wheel > 32767 || crank < 0 || crank > 32767) return
  return { id, pitch: pitch / 1000, lean: lean / 1000, steer: steer / 1000, wheel: wheel / ticks, crank: crank / ticks }
}

export function betweenCycles(a, b, f) {
  const mix = (x, y) => x + (y - x) * f
  const spin = (x, y) => x + (y - x - Math.round((y - x) / span) * span) * f
  return { id: a.id, pitch: mix(a.pitch, b.pitch), lean: mix(a.lean, b.lean), steer: mix(a.steer, b.steer),
    wheel: spin(a.wheel, b.wheel), crank: spin(a.crank, b.crank) }
}
