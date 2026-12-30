import { stairStep, stairFromHeight } from './stairPlan.js'
import { sunUpper } from './sunPlan.js'

// Store the ordinary lens even when the player looks through binoculars.
export function standing(s, player) {
  // The shunter runs only during play. On reload the last platform is safe.
  const { x, z, yaw, pitch } = s.seat?.wagon ? s.seat.exit : s
  return {
    x, z, yaw, pitch,
    upper: s.sunUpper, roof: player.onRoof, y: player.surface(x, z), stairStep: s.stairStep,
    fov: s.binoculars?.fov ?? s.fov, autoLens: s.binoculars?.autoLens ?? s.autoLens, flashlight: s.flashlight,
  }
}

export function facing(place, at, portrait) {
  const heading = portrait ? (place.portraitHeading ?? place.heading) : place.heading
  if (heading != null) return -heading * Math.PI / 180
  if (place.id === 'station') return -14 * Math.PI / 180
  if (place.id === 'beach' || place.id === 'power') return Math.PI
  if (place.id === 'lake') return -2.65
  if (place.id === 'rail') return 2.13
  return Math.atan2(at.x - place.pose[0], at.z - place.pose[1])
}

// Resolve the ground first. A failed arrival goes back to the map without
// applying a saved lens, flashlight or tilt to the previous view.
export function walkView(s, player, { place, position, portrait, lens }) {
  const { x, z, upper = false } = position ?? s
  const roof = position?.roof && (position.y ?? true)
  const step = position ? position.stairStep ?? stairFromHeight(x, z, position.y) : 0
  const keep = roof || !place && position && player.savedStep?.(position, step)
  const at = keep ? { x, z } : player.start(...(place?.walk || [x, z]), 110, upper, true, step)
  if (at.error) return null
  // A place's walkFov describes how it was measured. Only a saved manual
  // lens overrides the current screen's field of view.
  const autoLens = !position?.fov || !!position.autoLens
  return {
    x: at.x, z: at.z, sunUpper: sunUpper(at.x, at.z, upper), stairStep: roof ? 0 : stairStep(at.x, at.z, step),
    yaw: place ? facing(place, at, portrait) : position?.yaw ?? s.yaw,
    pitch: position?.pitch ?? place?.tilt ?? (place?.id === 'station' ? -0.112 : 0.018),
    walkLens: lens, fov: autoLens ? lens : position.fov, autoLens, pinched: false,
    flashlight: !!position?.flashlight, r: 15, lift: 0,
  }
}
