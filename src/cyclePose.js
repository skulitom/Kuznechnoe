import { cycleTints } from './cyclePlan.js'

// The wheel can turn more than halfway between two messages. Keep 32 turns
// of each angle so even after a pause the spokes turn in the right direction.
const turn = 2 * Math.PI, span = 32 * turn, ticks = 1024 / turn
const phase = a => Math.round(a * ticks) & 32767
export function writeCycle({ id, pitch, lean, steer, wheel, crank, push }) {
  const row = [id, Math.round(pitch * 1000), Math.round(lean * 1000), Math.round(steer * 1000), phase(wheel), phase(crank)]
  if (push) row.push(push)
  return row
}

export function readCycle(row) {
  if (!Array.isArray(row) || !row.every(Number.isInteger)) return
  if (row.length !== 6 && (row.length !== 7 || Math.abs(row[6]) !== 1)) return
  const [id, pitch, lean, steer, wheel, crank, push] = row
  if (!cycleTints[id] || Math.abs(pitch) > (push ? 700 : 600) || Math.abs(lean) > 240 || Math.abs(steer) > 650 ||
      wheel < 0 || wheel > 32767 || crank < 0 || crank > 32767) return
  return { id, pitch: pitch / 1000, lean: lean / 1000, steer: steer / 1000, wheel: wheel / ticks, crank: crank / ticks, ...(push && { push }) }
}

export function betweenCycles(a, b, f) {
  const mix = (x, y) => x + (y - x) * f
  const spin = (x, y) => x + (y - x - Math.round((y - x) / span) * span) * f
  const push = f < .5 ? a.push : b.push
  return { id: a.id, ...(push && { push }), pitch: mix(a.pitch, b.pitch), lean: mix(a.lean, b.lean), steer: mix(a.steer, b.steer),
    wheel: spin(a.wheel, b.wheel), crank: spin(a.crank, b.crank) }
}
