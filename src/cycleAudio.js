import { cycleTake } from './walkFoley.js'
import { forageSound } from './forageSound.js'

export function cycleAudio(context, master, stage, foley, listener) {
  function cue(kind, at = listener) {
    const dx = at.x - listener.x, dz = at.z - listener.z, d = Math.hypot(dx, dz)
    const ring = kind === 'ring', near = 1 - d / (ring ? 45 : 12)
    if (!(near > 0)) return
    const pan = .62 * (dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw)) / Math.max(1, d)
    const level = (ring ? .078 : .105) * near * near, rate = 1 + (Math.random() - .5) * (ring ? .02 : .1)
    const buffer = foley.cycle()
    if (buffer) return stage.play(buffer, { ...cycleTake(kind), level, rate, pan })
    // A slow download must not delay or repeat a ring or stand movement.
    const fallback = ring ? 'bell' : 'clunk'
    stage.play(stage.sound('forage' + fallback, () => forageSound(context, fallback)),
      { level, rate: rate * (ring ? 1.9 : 1), pan })
  }

  // Both mechanisms keep turning while moving. Bring the pawls out as
  // soon as the rider stops pedalling, without restarting either loop.
  let loops
  function update(bike) {
    if (!bike && !loops) return
    const speed = Math.abs(bike?.speed ?? 0), time = context.currentTime
    if (speed < .15) {
      if (loops) for (const { src, gain } of loops) {
        gain.setTargetAtTime(0, time, .024)
        src.stop(time + .15)
      }
      loops = null
      return
    }
    if (!loops) {
      const buffer = foley.cycle()
      if (!buffer) return
      loops = ['chain', 'coast'].map(kind => {
        const { offset, duration } = cycleTake(kind)
        const src = context.createBufferSource(), gain = context.createGain()
        src.buffer = buffer
        src.loop = true
        src.loopStart = offset
        src.loopEnd = offset + duration
        gain.gain.value = 0
        src.connect(gain).connect(master)
        src.start(time, offset + Math.random() * duration)
        return { kind, src, gain: gain.gain }
      })
    }
    const pace = Math.min(1, speed / 10), sounding = bike.pedalling || bike.speed < 0 ? 'chain' : 'coast'
    const level = (sounding === 'chain' ? .09 : .105) * Math.sqrt(pace)
    for (const { kind, src, gain } of loops) {
      gain.setTargetAtTime(kind === sounding ? level : 0, time, .045)
      src.playbackRate.setTargetAtTime(.46 + pace * .95, time, .065)
    }
  }
  return { update, cue }
}
