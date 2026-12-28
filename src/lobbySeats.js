import { cleanName } from './names.js'
import { partySize } from './partyPlayers.js'

export const lobbyWaveMs = 2000

const validSize = n => Number.isInteger(n) && n >= 2 && n <= partySize
const validSlot = n => Number.isInteger(n) && n >= 0 && n < partySize
const validPlayer = p => Array.isArray(p) && p.length === 3 && typeof p[0] === 'string' &&
  p[0] === cleanName(p[0]) && Number.isInteger(p[1]) && p[1] >= 0 && p[1] <= 100 && typeof p[2] === 'boolean'

// While the world loads there are no poses. Friends send only their own
// name, progress and intention to play. The host assigns the seats. These
// updates never count as votes in crewStart or as changes to the story.
export function lobbySeats({ party, name, changed, inTown, waved }) {
  let size = 2, ready = false, percent = 0, others = new Map(), open = true, playing = false
  const nextWave = new Map()
  // A host inviting from a loaded save already has a vote and may
  // already know some guests by their in-world names and votes.
  const planned = () => inTown ? inTown.size() : size
  const mine = () => [cleanName(name()), percent, ready]
  const players = () => {
    const { slot, lead, guests, schedulesBlasts } = party()
    // Before welcome a guest still has the host's number. After a
    // handover the first seat itself can belong to a real guest.
    if (!schedulesBlasts && slot === lead) return new Map()
    const seats = schedulesBlasts ? new Map(guests.map(n => [n, inTown?.player(n) ?? others.get(n) ?? ['', 0, false]])) : new Map(others)
    seats.set(slot, inTown?.player(slot) ?? mine())
    return new Map([...seats].sort(([a], [b]) => a - b))
  }
  return {
    get open() { return open && (!inTown || validSize(planned())) },
    get playing() { return playing },
    get size() { return planned() },
    get ready() { return ready },
    get percent() { return percent },
    players,
    // A greeting is momentary. It never enters a seat report, a vote
    // or the data saved when the page refreshes.
    wave(slot) {
      const now = performance.now()
      if (!open || playing || now < (nextWave.get(slot) ?? 0)) return false
      const seats = players()
      if (!seats.has(slot) || seats.size < 2) return false
      nextWave.set(slot, now + lobbyWaveMs)
      waved?.(slot, seats.get(slot)[0])
      return true
    },
    row: () => JSON.stringify(party().schedulesBlasts ? [planned(), [...players()]] : mine()),
    match(text, slot, loaded) {
      // Only an authenticated host can label an invite as a late join.
      // This is a display hint. The first real snapshot still admits us.
      if (text === 'playing') {
        if (loaded && !party().schedulesBlasts && slot === party().lead && !playing) {
          others.clear()
          playing = true
          changed()
        }
        return
      }
      let data
      try { data = JSON.parse(text) } catch { return }
      if (party().schedulesBlasts) {
        if (!party().guests.includes(slot) || !validPlayer(data)) return
        others.set(slot, data)
      } else {
        if (slot !== party().lead || !Array.isArray(data) || data.length !== 2) return
        const [n, seats] = data
        if (!validSize(n) || !Array.isArray(seats) || seats.length > partySize) return
        const next = new Map()
        for (const row of seats) {
          if (!Array.isArray(row) || row.length !== 2 || !validSlot(row[0]) || !validPlayer(row[1]) || next.has(row[0])) return
          next.set(row[0], row[1])
        }
        if (!next.has(slot) || !next.has(party().slot)) return
        for (const n of nextWave.keys()) if (!next.has(n)) nextWave.delete(n)
        playing = false
        size = n
        others = next
      }
      changed()
    },
    left(slot) {
      nextWave.delete(slot)
      others.delete(slot)
      changed()
    },
    reset() {
      nextWave.clear()
      others.clear()
      playing = false
    },
    plan(n) {
      if (!validSize(n) || n === size || !party().schedulesBlasts) return
      ready = false
      size = n
      changed()
    },
    toggle() {
      ready = !ready
      changed()
    },
    // The local bar already shows this. Only other players need to
    // redraw a seat when it changes.
    progress(value) { percent = Math.max(percent, Math.round(value * 100)) },
    close() {
      open = false
      nextWave.clear()
      others.clear()
    },
  }
}
