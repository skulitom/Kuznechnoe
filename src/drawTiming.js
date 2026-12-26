import { raining } from './conditions.js'
import { inShop } from './marketPlan.js'

// Simulation milliseconds. Only a completed paint resets the scene timers.
export function drawTiming(s, world, reduced) {
  let lastFrame = 0, sketchedAt = 0
  let pendingInfo = false, informedAt = -Infinity
  return {
    get lastFrame() { return lastFrame },
    labelsDue: time => time - lastFrame > 400,
    animationDue(time) {
      const gap = time - lastFrame
      if (world?.tv.needsFrame && gap > (world.software ? 80 : 20)) return true
      if (reduced || (s.mode !== 'aerial' && s.mode !== 'walk')) return false
      if (raining(s.weather) || s.weather === 'snow') return gap > (world?.software ? 85 : 28)
      if (!world?.software) return gap > 65
      return s.mode === 'walk' && gap > 100 && (inShop(s.x, s.z) || world.movingWindows)
    },
    drawn(time, dirty) {
      lastFrame = time
      // Only a change in the view queues a refresh of the street name and links.
      if (dirty) pendingInfo = true
    },
    forceWalkInfo() {
      pendingInfo = true
      informedAt = -Infinity
    },
    walkInfoDue(time, locked) {
      if (!pendingInfo || s.mode !== 'walk' || locked || time - informedAt <= 250) return false
      pendingInfo = false
      informedAt = time
      return true
    },
    // The sketch advances even between paints. Keep its clock current off the map too.
    sketchDelta(time) {
      const seconds = (time - sketchedAt) / 1000
      sketchedAt = time
      return Math.max(0, Math.min(.1, seconds))
    },
  }
}
