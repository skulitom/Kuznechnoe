// A low ground roll, several closely spaced reports and loose panes
// chattering against their frames. Build once per event, only with sound on.
export function quarrySound(context, event, random = Math.random) {
  const rate = 24000
  const { air, ground, strength, boom, pan, rattle } = event
  const buffer = context.createBuffer(2, Math.ceil((air + 3.2) * rate), rate)
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1)
  const noise = () => random() * 2 - 1
  const tau = 2 * Math.PI

  // Correlated bass in both ears. Higher frequencies disperse more quickly
  // than the rolling low end when heard from the other side of town.
  let bass = 0, mid = 0, grit = 0
  for (let i = Math.floor(ground * rate); i < left.length; i++) {
    const t = i / rate - ground, h = i / rate - air
    const n = noise()
    bass += 0.024 * (n - bass)
    mid += 0.083 * (n - mid)
    grit += (0.09 + 0.38 * strength) * (n - grit)
    const tail = Math.min(1, (left.length - i - 1) / 1700)
    let wave = strength * Math.min(1, t * 21) * Math.exp(-2.75 * t) *
      (0.57 * bass + 0.066 * Math.sin(tau * (41 * t + 1.4 * (1 - Math.exp(-11 * t)))))
    if (h > 0) {
      const envelope = Math.min(1, h * 145) * Math.exp(-1.87 * h)
      const roll = 0.86 * bass + 0.29 * (mid - bass) + 0.054 * Math.sin(tau * (52 * h + 1 - Math.exp(-22 * h)))
      wave += boom * envelope * (roll + 0.21 * grit * Math.exp(-6 * h))
    }
    left[i] = right[i] = wave * tail
  }
  // Staggered thuds and quieter reflections off the rock face.
  for (const [delay, pitch, level] of [[0, 76, 1], [0.115, 90, 0.66], [0.32, 64, 0.43], [0.76, 51, 0.25]]) {
    const start = Math.round((air + delay + random() * 0.018) * rate)
    for (let j = 0; j < rate * 0.72; j++) {
      const t = j / rate
      const hit = Math.sin(tau * (pitch * t + 1.3 * (1 - Math.exp(-34 * t))))
      const v = boom * level * Math.min(1, 280 * t) * Math.exp(-10 * t) * (0.18 * hit + 0.09 * midNoise(t))
      left[start + j] += v
      right[start + j] += v
    }
  }
  function midNoise(t) {
    return noise() * strength * Math.exp(-40 * t)
  }
  // Short pairs of contact sounds with two resonant modes per pane.
  for (let pass = 0; pass < 2 && rattle > 0; pass++) {
    const start = pass ? air + 0.027 : ground + 0.059
    for (let tap = 0; tap < (pass ? 24 : 9); tap++) {
      const delay = tap * 0.032 + tap * tap * 0.0015 + random() * 0.017
      const first = Math.round((start + delay) * rate)
      const pitch = 475 + 125 * (tap % 3) + random() * 32
      const level = (pass ? 0.19 : 0.083) * rattle * Math.exp(-1.8 * delay) * (0.5 + random() * 0.5)
      const side = pan * 0.45 + noise() * 0.16
      for (let j = 0; j < 3400; j++) {
        const t = j / rate
        const ring = Math.sin(tau * pitch * t) + 0.54 * Math.sin(tau * pitch * 2.37 * t)
        const v = level * Math.min(1, j / 8) * (0.52 * ring * Math.exp(-47 * t) + noise() * Math.exp(-340 * t))
        left[first + j] += v * (1 - side)
        right[first + j] += v * (1 + side)
      }
    }
  }
  for (const samples of [left, right]) {
    for (let i = 0; i < samples.length; i++) samples[i] = 0.49 * Math.tanh(samples[i] * 2)
  }
  return buffer
}
