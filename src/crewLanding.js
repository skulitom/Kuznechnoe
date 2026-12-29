import { partySize } from './partyPlayers.js'
import { clearArrival } from './partyLanding.js'

// A friend can board before their approach reaches us. Reserve every
// jacket's place until that walker is already at the destination. Divide
// the spares in jacket order even if we haven't heard from anyone yet.
export function crewLanding(stops, player, others, slot, floor, tolerance) {
  const first = Number.isInteger(slot) && slot >= 0 && slot < partySize ? slot : 0
  const arrived = new Set()
  // A walker a step beyond a mark is still here. Their visible position
  // may still cover the mark, but they don't need a second place in line.
  for (const other of others) {
    const { x, z } = other.told ?? other
    if (stops.some(at => Math.hypot(at.x - x, at.z - z) < 2)) arrived.add(other.slot)
  }
  const reserved = i => i < partySize && !arrived.has(i)
  const available = stops.map(at => {
    const { x, z } = at
    if (!clearArrival(others, x, z)) return
    const step = player.start(x, z, 0)
    if (!step.error && step.x === x && step.z === z && Math.abs(player.surface(x, z) - floor) < tolerance) return at
  })
  if (available[first]) return available[first]
  const ahead = available.filter((at, i) => !at && reserved(i) && i < first).length
  return available.filter((at, i) => at && !reserved(i))[ahead]
}
