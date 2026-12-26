const { hypot, exp } = Math

// Every group of animals keeps its own last sighting of each walker. Friends'
// steps arrive in lumps, and a jump across the map is not a run.
export function trackPace(people, last, dt, observe) {
  for (const p of people) {
    const old = last.get(p.id), moved = old ? hypot(p.x - old.x, p.z - old.z) : 0
    if (old && dt > 0 && moved < 3) {
      const speed = moved / dt
      p.pace = speed + (old.pace - speed) * exp(-6 * dt)
    } else p.pace = 0
    observe?.(p, old)
  }
  last.clear()
  for (const p of people) last.set(p.id, p)
}
