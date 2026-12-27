import { story } from './gameMode.js'
import { roubleSpots } from './roubleSpots.js'
import { sceneryRandom } from './scenery.js'

// Slots are shared with the old pickup mask. Changing the artwork or
// reloading a save must never pay out the same find twice.
export const noteValues = [100, 100, 200, 200, 200, 200, 500, 500, 1000, 2000, 5000]

// Random access by story day lets a returning friend join the same layout
// without replaying the intervening days. On even days leave out both
// adjacent mornings' choices, so no spot repeats on consecutive days.
export function dailyNotes(day, seed) {
  const random = n => sceneryRandom(Math.imul(n ^ seed, 0x9e3779b1))
  const choose = random(day), yesterday = random(day - 1), tomorrow = random(day + 1)
  const slots = noteValues.map((_, i) => i)
  const step = roubleSpots.length / slots.length
  return noteValues.map((_, i) => {
    const first = Math.floor(i * step), end = Math.floor((i + 1) * step)
    let candidates = roubleSpots.slice(first, end)
    if (day % 2 === 0) {
      const a = Math.floor(yesterday() * candidates.length), b = Math.floor(tomorrow() * candidates.length)
      candidates = candidates.filter((_, j) => j !== a && j !== b)
    }
    return candidates[Math.floor(choose() * candidates.length)]
  }).map(place => {
    const [slot] = slots.splice(Math.floor(choose() * slots.length), 1)
    return { ...place, slot, value: noteValues[slot], yaw: (choose() - .5) * Math.PI }
  })
}

export function roublePlay(s, player, bag, terrain) {
  if (!story() || !s.watch) return
  const seed = bag.noteSeed()
  let day, notes
  function spots() {
    if (!story()) return []
    if (day !== s.watch.day) {
      day = s.watch.day
      notes = dailyNotes(day, seed)
      for (const note of notes) note.taken = bag.noteTaken(day, note.slot)
    }
    return notes
  }
  // The pavement is measured when the walker gets close. Sample it again
  // as the street loads and after snowfall, for both the mesh and its prompt.
  function place(note) {
    const now = performance.now()
    if (note.season === s.season && now < note.next) return
    const { x, z } = note
    const base = player.snowGround(x, z)
    note.y = Math.max(terrain(x, z) + (note.lift ?? .012), player.footing(x, z, base) + .006, player.snowTop(x, z) + .006)
    note.season = s.season
    note.next = now + 500
  }
  function target(offBy) {
    if (s.mode !== 'walk' || s.seat || s.ride || s.jump || s.swimming || s.hang || s.onShoulders ||
        player.climbing || player.onRoof || player.reeling) return
    for (const note of spots()) {
      if (note.taken) continue
      const dx = note.x - s.x, dz = note.z - s.z, far = Math.hypot(dx, dz)
      if (far > 2.1) continue
      place(note)
      if (Math.abs(note.y - player.surface(s.x, s.z)) > .85) continue
      const off = offBy(note)
      if (off > .32 && far > .5) continue
      for (let d = .2; d < far; d += .2)
        if (player.wallAt(s.x + dx * d / far, note.y + .85, s.z + dz * d / far)) return
      return { kind: 'banknote', what: note, at: note, off: Math.max(0, off - .12) }
    }
  }
  function collect(note) {
    if (!spots().includes(note) || note.taken) return 0
    const paid = bag.takeNote(day, note.slot)
    if (paid) note.taken = true
    return paid
  }
  return { spots, place, target, collect }
}
