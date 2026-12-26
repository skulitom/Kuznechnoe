import { crossing, gate } from './levelCrossing.js'
import { fade } from './nearby.js'
import { dice, draw, finish, impact, strike } from './synth.js'

// The two close resonances of a pressed steel gong beat against each
// other. The much quieter second click is the striker springing back.
function bell(context) {
  const random = dice(1851)
  return draw(context, .475, 16000, (wave, rate) => {
    strike(wave, rate, random, {
      at: .005, level: 1, modes: [
        [387, .17, 15], [796, .79, 7.4], [808, .34, 6.6], [1351, .44, 8],
        [1818, .28, 11], [2616, .21, 14], [4012, .12, 26],
      ],
    })
    const balance = [-36, -24, -12, -8, -7, -6, -10, -30]
    impact(wave, rate, random, { at: .004, balance, level: .41, decay: 47 })
    impact(wave, rate, random, { at: .082, balance, level: .13, decay: 52 })
    finish(wave, rate, .78, .002, .03)
  })
}

// Each mast is .95 m beyond its gate on the driver's side of the road.
const c = Math.cos(crossing.angle), s = Math.sin(crossing.angle)
const x = (gate.u + .95) * c + gate.verge * s
const z = (gate.u + .95) * s - gate.verge * c

export function crossingBells(context, stage, state) {
  const sample = ['crossingBell', () => bell(context)]
  let prepared = false
  const posts = [-1, 1].map(side => ({
    x: crossing.x + side * x, z: crossing.z + side * z, rate: 1 + side * .012,
  }))
  return (warning, seconds = context.currentTime, outside = 1) => {
    let nearby = false
    for (const post of posts) {
      const dx = post.x - state.x, dz = post.z - state.z
      const distance = warning ? Math.hypot(dx, dz) : Infinity
      if (distance >= 165) {
        post.last = null
        continue
      }
      nearby = true
      if (!prepared) {
        // Use the pause before the first strike reaches the listener.
        stage.stock([sample])
        prepared = true
      }
      // One blow per change of light, heard a little later across the road.
      // Use the signal clock directly so no timer keeps ringing on pause.
      const heard = seconds - distance / 343, beat = Math.floor(2 * heard)
      post.last ??= Math.floor(2 * seconds) - 1
      if (beat <= post.last) continue
      post.last = beat
      if (heard - beat / 2 > .125) continue
      const level = .12 * fade(distance, 165) / (1 + distance / 26)
      const pan = .82 * (dx * Math.cos(state.yaw) - dz * Math.sin(state.yaw)) / Math.max(2, distance)
      const dull = 1050 + 9400 * Math.exp(-distance / 57)
      stage.play(stage.sound(...sample), {
        level: level * (.18 + .82 * outside), pan, rate: post.rate, dull: 420 * (dull / 420) ** outside,
      })
    }
    return nearby
  }
}
