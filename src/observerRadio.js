import { story } from './gameMode.js'
import { fade } from './nearby.js'
import { earshot } from './nearbySound.js'

// An unattended transistor set. The band narrows for a moment, as though
// it might catch a station, then slips back into broad, dry static.
export function observerRadio(context, master, { at, hiss, earHeight, roomAround }) {
  const reach = 8
  let playing
  return (state, onRoof) => {
    const near = state?.mode === 'walk' && story() && Math.abs(state.x - at.x) < reach && Math.abs(state.z - at.z) < reach
    if (!near && !playing) return
    const heard = near && earshot(state, earHeight(), at, onRoof ? null : roomAround(state.x, state.z), roomAround(at.x, at.z), {})
    const time = context.currentTime
    if (!heard || heard.distance >= reach) {
      if (playing) {
        playing.gain.gain.setTargetAtTime(0, time, .025)
        playing.src.stop(time + .15)
        playing = null
      }
      return
    }
    if (!playing) {
      const src = context.createBufferSource(), band = context.createBiquadFilter(), gain = context.createGain(), pan = context.createStereoPanner?.()
      src.buffer = hiss()
      src.loop = true
      band.type = 'bandpass'
      gain.gain.value = 0
      src.connect(band).connect(gain)
      if (pan) gain.connect(pan).connect(master)
      else gain.connect(master)
      src.start(time, time % src.buffer.duration)
      playing = { src, band, gain, pan }
    }
    const { band, gain, pan } = playing
    const tune = Math.max(0, 1 - Math.abs(time % 11 - 5) * 1.5)
    const centre = 1900 + 120 * Math.sin(time * 2.5) - 950 * tune
    band.frequency.setTargetAtTime(Math.min(heard.dull, centre), time, .08)
    band.Q.setTargetAtTime(1.2 + 7 * tune, time, .08)
    gain.gain.setTargetAtTime(.1 * heard.gain * fade(heard.distance, reach), time, .09)
    pan?.pan.setTargetAtTime(heard.pan, time, .08)
  }
}
