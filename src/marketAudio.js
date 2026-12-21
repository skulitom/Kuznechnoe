import { fixtures, inShop, scanPhase, shopCoords } from './marketPlan.js'
import { market } from './novostroyekPlan.js'

const coolers = fixtures.filter(({ kind }) => ['cooler', 'case', 'freezer'].includes(kind))
const tills = fixtures.filter(({ kind }) => kind === 'checkout')
const rate = 16000
const wave = (hz, t) => Math.sin(2 * Math.PI * hz * t)

export function storeLevel({ x, z }) {
  if (!inShop(x, z, true)) return 0
  const [u, d] = shopCoords(x, z)
  if (d <= 0) return 0.15
  let nearest = Infinity
  for (const f of coolers) {
    nearest = Math.min(nearest, Math.hypot(
      Math.max(0, Math.abs(u - f.x) - f.width / 2),
      Math.max(0, Math.abs(d - f.d) - f.depth / 2),
    ))
  }
  return 0.36 + 0.29 / (1 + nearest * nearest / 5)
}

// Project onto the listener's right vector in the store's local frame.
export function tillMix({ x, z, yaw }, lane) {
  if (!inShop(x, z, true)) return { level: 0, pan: 0 }
  const [u, d] = shopCoords(x, z)
  const dx = tills[lane].x - u, dd = tills[lane].d - d
  const heading = yaw + market.a
  const distance = Math.hypot(dx, dd, 1)
  return {
    level: 1 / (1 + 0.083 * distance ** 2),
    pan: 0.78 * (dx * Math.cos(heading) + dd * Math.sin(heading)) / distance,
  }
}

// Filtered air and beating harmonics from the case fans. Whole cycles in
// the loop, with short fades on just the noise to keep the join quiet.
export function coolerLoop(context) {
  const buffer = context.createBuffer(2, rate * 5, rate)
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel)
    let air = 0, low = 0
    for (let i = 0; i < data.length; i++) {
      const t = i / rate
      air += 0.24 * (Math.random() * 2 - 1 - air)
      low += 0.06 * (air - low)
      const fade = Math.min(1, i / 128, (data.length - 1 - i) / 128)
      data[i] = 0.013 * wave(100, t) + 0.006 * wave(100.4, t) + 0.007 * wave(150, t) +
        0.005 * wave(201 + channel, t) + fade * (0.09 * low + 0.031 * air)
    }
  }
  return buffer
}

function checkoutSound(context, lane) {
  const buffer = context.createBuffer(1, rate * 1.6, rate)
  const data = buffer.getChannelData(0)
  // Soft scanner chirp, two keys and a bag being gathered up.
  for (let i = 0; i < 0.092 * rate; i++) {
    const t = i / rate
    data[i] = Math.min(1, t * 165, (0.092 - t) * 63) * (0.076 * wave(1670, t) + 0.008 * wave(3340, t))
  }
  for (const start of [0.29, 0.43 + lane * 0.048]) {
    for (let j = 0; j < rate * 0.085; j++) {
      const t = j / rate
      data[Math.round(start * rate) + j] += 0.69 * Math.exp(-82 * t) *
        (0.12 * wave(332, t) + 0.054 * wave(853, t) + 0.11 * (Math.random() - 0.5))
    }
  }
  for (const start of [0.59, 0.91 + lane * 0.07]) {
    const duration = Math.floor(rate * (0.26 + 0.16 * Math.random()))
    let air = 0, fold = 0
    for (let j = 0; j < duration; j++) {
      const hiss = Math.random() * 2 - 1
      air += 0.55 * (hiss - air)
      if (j % 67 === 0) fold = Math.random() ** 4
      const envelope = Math.sin(Math.PI * j / duration) ** 2
      data[Math.round(start * rate) + j] += envelope * (0.038 + 0.085 * fold) * (hiss - air)
    }
  }
  for (let i = 0; i < data.length; i++) {
    if (i >= 476) data[i] += 0.19 * data[i - 476]
    if (i >= 781) data[i] -= 0.12 * data[i - 781]
  }
  return buffer
}

// Use the simulation clock even when the listener is standing still.
// Only schedule the sound as the hand passes the scanner, never in advance.
export function registerSounds(context, output) {
  const buffers = tills.map((_, lane) => checkoutSound(context, lane))
  let last
  return (time, state) => {
    const previous = last
    last = time
    if (previous == null || time == null || time - previous > 0.15) return
    for (let lane = 0; lane < tills.length; lane++) {
      if (scanPhase(previous, lane) >= 0 || scanPhase(time, lane) < 0) continue
      const { level, pan } = tillMix(state, lane)
      const sound = context.createBufferSource()
      sound.buffer = buffers[lane]
      sound.playbackRate.value = 0.97 + lane * 0.03 + Math.random() * 0.02
      const gain = context.createGain()
      gain.gain.value = level
      sound.connect(gain)
      const panner = context.createStereoPanner?.()
      if (panner) {
        panner.pan.value = pan
        gain.connect(panner).connect(output)
      } else gain.connect(output)
      sound.start()
    }
  }
}
