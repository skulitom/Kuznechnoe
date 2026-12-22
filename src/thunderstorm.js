// Only the host chooses the channel through the clouds. The shape is
// reproducible from its seed, but thunder arrives separately for each ear.
export function thunderstorm({ state, reduced, play, send, random = Math.random }) {
  let next = 4, first = true, echo
  function receive({ x, z, seed }) {
    if (state.weather !== 'thunderstorm') return
    const distance = Math.hypot(x - state.x, z - state.z)
    if (!reduced) state.lightning = { x, z, seed, age: 0, strength: 0 }
    echo = distance < 3200 ? { x, z, seed, distance, delay: Math.max(.22, distance / 343) } : null
  }

  function step(dt, host) {
    if (state.weather !== 'thunderstorm') {
      next = 4
      first = true
      echo = state.lightning = null
      return false
    }
    if (echo) {
      echo.delay -= dt
      if (echo.delay <= 0) {
        play(echo)
        echo = null
      }
    }
    if (host && (next -= dt) <= 0) {
      // The first fork appears ahead. Later strikes scatter around the town.
      const angle = state.yaw + (random() - .5) * (first ? .42 : Math.PI * 2)
      const range = 570 + random() * 680
      const strike = {
        x: Math.round(state.x - Math.sin(angle) * range),
        z: Math.round(state.z - Math.cos(angle) * range),
        seed: Math.floor(random() * 4294967296),
      }
      receive(strike)
      send(strike)
      next = 13 + random() * 14
      first = false
    }
    const bolt = state.lightning
    if (!bolt) return false
    // One soft rise and a tail of light in the clouds, without strobing.
    bolt.age += dt
    const t = bolt.age
    bolt.strength = Math.min(1, t / .12) * Math.max(0, 1 - Math.max(0, t - .12) / .68) ** 2
    if (t >= .8) state.lightning = null
    return true
  }
  return { step, receive, get delay() { return echo?.delay ?? null } }
}
