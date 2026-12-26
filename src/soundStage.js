import { inSlices } from './frameBudget.js'
import { limitCurve, limitRange, space } from './synth.js'

// Spaces around the walker. The stairwell is bare concrete, shops are small
// and full, and out of doors only the woods and walls answer.
const rooms = {
  stairs: { seconds: 1.5, decay: 4.1, taps: [0.011, 0.019, 0.031, 0.047], dull: 3400, seed: 21 },
  hall: { seconds: 0.5, decay: 11, taps: [0.007, 0.013, 0.022], dull: 4200, seed: 22 },
  open: { seconds: 2.4, decay: 2.5, taps: [0.13, 0.21, 0.34, 0.5], dull: 1500, seed: 23 },
}

// The last stage before the speakers. It leaves ordinary levels alone and
// rounds off the peaks when thunder, fireworks and footsteps coincide.
export function limiter(context) {
  const input = context.createGain(), shape = context.createWaveShaper()
  input.gain.value = 1 / limitRange
  shape.curve = limitCurve()
  input.connect(shape).connect(context.destination)
  return input
}

// Slow, uneven breathing for the wind and everything it moves.
export function gust(time, storm = false) {
  const t = storm ? time * 1.7 : time
  const breath = 0.5 + 0.25 * Math.sin(0.23 * t) + 0.15 * Math.sin(0.61 * t + 1.3) + 0.1 * Math.sin(1.37 * t + 4.1)
  return storm ? 0.62 + 0.6 * breath : 0.74 + 0.42 * breath
}

export function soundStage(context, output) {
  const buffers = new Map(), sends = new Map(), playing = new Set()
  // Draw short sounds when first needed. Longer ones arrive as promises.
  function sound(key, make) {
    if (!buffers.has(key)) buffers.set(key, make())
    return buffers.get(key)
  }
  // Fill in the other takes between frames.
  function stock(keys) {
    const missing = keys.filter(([key]) => !buffers.has(key))
    if (missing.length) inSlices(function* () {
      for (const [key, make] of missing) {
        sound(key, make)
        yield
      }
    }())
  }
  function send(room) {
    if (!context.createConvolver) return
    if (!sends.has(room)) {
      const tail = context.createConvolver()
      tail.buffer = space(context, rooms[room])
      tail.connect(output)
      sends.set(room, tail)
    }
    return sends.get(room)
  }
  function play(buffer, {
    level, pan = 0, to = pan, rate = 1, bend = 0, delay = 0, dull = 20000, room, echo = 0, offset = 0, duration,
  }) {
    const source = context.createBufferSource(), gain = context.createGain()
    const start = context.currentTime + delay
    source.buffer = buffer
    source.playbackRate.value = rate
    // Start a little below the note on a rising call, above on a falling
    // one. Balance the two halves to keep the mouth and voice in time.
    if (bend) {
      const span = (duration ?? buffer.duration) / rate
      source.detune.setValueAtTime(-bend * .7, start)
      source.detune.linearRampToValueAtTime(0, start + span * .46)
      source.detune.linearRampToValueAtTime(bend, start + span * .9)
    }
    gain.gain.value = level
    let end = source
    if (dull < 14000) {
      const filter = context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.Q.value = -3
      filter.frequency.value = dull
      end = end.connect(filter)
    }
    end = end.connect(gain)
    const side = (pan || to) && context.createStereoPanner?.()
    if (side) {
      side.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), start)
      if (to !== pan) side.pan.linearRampToValueAtTime(Math.max(-1, Math.min(1, to)), start + (duration ?? buffer.duration) / rate)
      end = end.connect(side)
    }
    end.connect(output)
    const tail = echo > 0 && send(room)
    if (tail) {
      const wet = context.createGain()
      wet.gain.value = echo
      end.connect(wet).connect(tail)
    }
    playing.add(source)
    source.onended = () => {
      playing.delete(source)
      end.disconnect()
    }
    if (duration == null) source.start(start)
    else source.start(start, offset, duration)
    return source
  }
  function stop() {
    for (const source of playing) source.stop(context.currentTime + 0.09)
    playing.clear()
  }
  return { sound, stock, play, stop }
}
