import { flatDepth, flatStep, openings, roomAt, rooms, screen } from './flatPlan.js'
import { halfWidth, rise, stairBay, stairLocal, stairPoint } from './stairPlan.js'

const door = openings.find(o => !o.vertical && o.at === rooms.computer[3] && o.a > rooms.computer[0])

export function nearTV(s) {
  if (s.mode !== 'walk' || s.stairStep !== flatStep || s.seat) return false
  const p = stairLocal(s.x, s.z)
  if (!p) return false
  const x = p[0] - halfWidth, d = -p[1] - flatDepth
  if (roomAt(x, d) !== 'computer' || d >= screen.d) return false
  const dx = screen.x - x, dd = screen.d - d
  // The open door blocks the view until you step past it.
  if (x < door.hinge && d + dd * (door.hinge - x) / dx > door.at - (door.b - door.a)) return false
  const distance = Math.hypot(dx, dd), heading = -s.yaw - stairBay.angle
  return distance <= 2.35 && dx * Math.sin(heading) + dd * Math.cos(heading) > distance * 0.68
}

// Project the glass straight onto the player rectangle. This temporary lens
// leaves walking position, look direction and multiplayer pose untouched.
export function tvView(width, height) {
  // Keep room for the bezel and power controls. The embedded player needs
  // at least 200 CSS pixels in each direction.
  const available = Math.min(width * 0.72 * 3 / 4, height * 0.66, height - 140)
  const pixels = Math.max(201, Math.floor(available / 3) * 3)
  const distance = 0.45
  const point = d => {
    const [x, z] = stairPoint(halfWidth + screen.x, -flatDepth - d)
    return [x, stairBay.sill + flatStep * rise + screen.y, z]
  }
  return {
    from: point(screen.d - distance), to: point(screen.d),
    width: pixels * 4 / 3, height: pixels,
    fov: 360 / Math.PI * Math.atan(height * screen.height / (2 * pixels * distance)),
  }
}
