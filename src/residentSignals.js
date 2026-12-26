// Impacts come from the same contact points as the animals hear. Collect
// them until the next simulation step so two people can notice the same
// throw, even when the view did not need another frame.
const priority = { wave: 1, bell: 2, whistle: 2, paper: 3, impact: 4, blast: 5 }

export function residentSignals(clear, floor) {
  const pending = []
  let waving = false
  function disturb(event) {
    if (pending.length < 24) pending.push(event)
    else if (event.kind === 'blast') pending[0] = event
  }
  function call(kind, p) {
    if (p.roof || p.upper || p.busy === 'away') return
    const { x, z, yaw } = p
    const y = (p.y ?? floor(x, z) + (p.jump || 0)) + (kind === 'bell' ? .96 : 1.25)
    disturb({ kind, x, y, z, yaw, by: p.slot ?? 'me', radius: kind === 'whistle' ? 19 : 12 })
  }
  function notice(p) {
    let best, score = 0
    for (const event of pending) {
      const { x, y, z, kind, radius } = event
      const dx = p.x - x, dz = p.z - z, flat = dx * dx + dz * dz
      if (flat > radius * radius) continue
      const up = y - (p.y ?? floor(p.x, p.z))
      const gap = Math.max(0, -up, up - 1.52)
      if (flat + gap * gap > radius * radius) continue
      // Someone waving down the street is addressing the people ahead.
      if (kind === 'wave' && -(dx * Math.sin(event.yaw) + dz * Math.cos(event.yaw)) < .73 * Math.sqrt(flat)) continue
      // Fireworks high above the roofs can be heard on both sides of a house.
      if (!(kind === 'blast' && up > 12) && !clear(p.x, p.z, x, z)) continue
      const weight = priority[kind] - .5 * flat / (radius * radius)
      if (weight > score) {
        score = weight
        best = event
      }
    }
    return best
  }
  return {
    disturb, notice,
    bell: p => call('bell', p),
    whistle: p => call('whistle', p),
    wave: p => call('wave', p),
    begin(s, roof) {
      if (s.mode !== 'walk') pending.length = 0
      else if (s.wave && !s.wave.five && !waving && !roof && !s.sunUpper && !s.target) call('wave', s)
      waving = !!s.wave
    },
    end() { pending.length = 0 },
  }
}
