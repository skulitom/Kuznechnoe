// The sockets are wired in series. Only the end of the row can be changed.
// Saves keep the actual parts. Friends only need the length of the row.
export const dialId = 'pogoda'
export const sockets = ['kondensator', 'plata', 'transformator']
export const validDial = n => Number.isInteger(n) && n >= 0 && n <= sockets.length
export function readSockets(parts) {
  if (!Array.isArray(parts)) return []
  const end = sockets.findIndex((part, i) => parts[i] !== part)
  return sockets.slice(0, end < 0 ? sockets.length : end)
}
export function sharedDial(mine, others) {
  let best = validDial(mine) ? mine : -1
  for (const { dial } of others) if (validDial(dial) && dial > best) best = dial
  return best
}
const needs = new Map([['timeOfDay', 1], ['weather', 2], ['season', 3], ['event', 3]])
export const canSet = (level, key) => validDial(level) && level >= needs.get(key)
