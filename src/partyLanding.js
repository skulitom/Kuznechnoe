import { partySize, roundPose } from './partyPlayers.js'

export function clearArrival(others, x, z) {
  const near = p => Math.hypot(p.x - x, p.z - z) < 1
  return !others.some(p => near(p) || p.told && near(p.told))
}

// A walker at the map pin can choose it again. Work out the arrivals
// in jacket order, each with a clear place among the other walkers and
// all earlier arrivals. Include our starting point as the others see it.
export function mapArrival(others = [], slot, from, find) {
  const rank = Number.isInteger(slot) && slot >= 0 && slot < partySize ? slot : 0
  const busy = [...others, { x: roundPose(from.x), z: roundPose(from.z), slot: rank }]
  for (let i = 0; i <= rank; i++) {
    const walker = busy.find(p => p.slot === i)
    const at = find(busy.filter(p => p.slot !== i), i, walker?.told ?? walker)
    if (i === rank) return at
    if (at) busy.push(at)
  }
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
