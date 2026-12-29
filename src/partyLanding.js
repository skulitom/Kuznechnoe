import { partySize } from './partyPlayers.js'

export function clearArrival(others, x, z) {
  const near = p => Math.hypot(p.x - x, p.z - z) < 1
  return !others.some(p => near(p) || p.told && near(p.told))
}

// All these stops land within two metres. Simultaneous passengers haven't
// appeared there yet. Search the free ground in jacket order, counting each
// earlier passenger either as an obstacle or as still in line, never both.
export function partyLanding(others = [], slot, x, z, find) {
  const here = p => Math.hypot(p.x - x, p.z - z) <= 2.001
  const busy = others.slice()
  let ahead = Number.isInteger(slot) && slot >= 0 && slot < partySize ? slot : 0
  for (const p of others) {
    if (p.slot < slot && (here(p) || p.told && here(p.told))) ahead--
  }
  for (let i = 0; ; i++) {
    const at = find((a, b) => clearArrival(busy, a, b))
    if (!at || i >= ahead) return at
    busy.push(at)
  }
}
