// The mode buttons and shortcuts follow the same rules. Tuesday stays on
// foot, with a map available only while someone has one.
export function viewMode(request, onFoot, mapped) {
  if (!onFoot) return request
  if (request === 'map') return mapped ? 'map' : null
  return 'walk'
}

// Where a newcomer sets out when the aerial view shows the whole town.
export const firstStep = { x: 1203.3, z: 86.6, yaw: 1.92 }
export const startsAtDoor = s => s.mode === 'aerial' && s.r > 500

// Use the chart's own overview when opening it far above the town.
export function mapFrame(s, place, route, squares) {
  if (!place && !route && s.mode !== 'photo' && s.mode !== 'walk' && s.r >= 500) return null
  const [x, z] = place ? place.pose : [s.x, s.z]
  return { x, z, scale: squares == null ? .62 : squares < 200 ? 2 : 1.2 }
}

export function aerialFrame(s, map, route) {
  if (s.mode === 'map') {
    if (map.scale <= .32) return null
    return { x: map.x, z: map.z, r: Math.max(145, Math.min(1200, 750 / map.scale)), pitch: .7, lift: 0 }
  }
  if (s.mode === 'aerial' && !route) return {}
  return { r: 230, pitch: .46, lift: 3 }
}

// A panorama may have a surveyed point and heading in the model.
export function photoPosition(s, photo) {
  if (!photo.match) return { x: s.x, z: s.z, yaw: s.yaw, pitch: s.pitch }
  const [x, z, heading] = photo.match
  return { x, z, yaw: s.yaw - (photo.yaw || 0) - heading * Math.PI / 180, pitch: s.pitch }
}

// Keep the orbit target in front of the window so zoom and rotate remain
// available. A narrow portrait screen would otherwise crop out the shop.
export function windowView([x, z, height, heading, down, fov], H, aspect) {
  const narrow = Math.max(0, Math.min(1, (.74 - aspect) / .28))
  const yaw = -(heading + 14 * narrow) * Math.PI / 180, pitch = down * Math.PI / 180, r = 17
  const a = x - Math.sin(yaw) * Math.cos(pitch) * r, b = z - Math.cos(yaw) * Math.cos(pitch) * r
  return {
    x: a, z: b, yaw, pitch, r,
    lift: height - H(a, b) - Math.sin(pitch) * r,
    orbitFov: fov + 6 * narrow,
  }
}
