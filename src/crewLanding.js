import { partySize } from './partyPlayers.js'

// Preserve a place for each walker who could be leaving at this instant.
// Reassign blocked places in slot order so two waiting walkers can agree
// on the spares without exchanging a new pose.
export function crewLanding(stops, player, others, slot, waitingAt, floor, tolerance) {
  const first = Number.isInteger(slot) && slot >= 0 && slot < partySize ? slot : 0
  const waiting = new Set([first])
  for (const other of others) if (waitingAt(other.told ?? other)) waiting.add(other.slot)
  const available = stops.map(at => {
    const { x, z } = at
    const near = p => Math.hypot(p.x - x, p.z - z) < 1
    if (others.some(p => near(p) || p.told && near(p.told))) return
    const step = player.start(x, z, 0)
    if (!step.error && step.x === x && step.z === z && Math.abs(player.surface(x, z) - floor) < tolerance) return at
  })
  if (available[first]) return available[first]
  const ahead = available.filter((at, i) => !at && waiting.has(i) && i < first).length
  return available.filter((at, i) => at && !waiting.has(i))[ahead]
}
