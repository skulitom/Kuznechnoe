import * as T from 'three'
import { flatDepth, flatStep, monitor } from './flatPlan.js'
import { halfWidth, rise, stairBay, stairLocal, stairPoint } from './stairPlan.js'
import { inStudy } from './television.js'

// Offer the computer when the middle of the view rests on it, from the chair's
// side of the desk. Look higher and the window behind it is offered instead.
export function nearComputer(s, glassOnly = false) {
  if (!inStudy(s) || s.seat && s.seat.chair !== 'chair') return false
  const p = stairLocal(s.x, s.z)
  if (!p) return false
  const away = -p[1] - flatDepth - monitor.d, heading = -s.yaw - stairBay.angle, approach = -Math.cos(heading)
  if (away <= 0 || away > 1.95 || approach < 0.45) return false
  const reach = away / approach
  const eye = s.seat ? s.seat.y - stairBay.sill - flatStep * rise + .81 : 1.62 - (s.crouch || 0)
  const x = p[0] - halfWidth + reach * Math.sin(heading), y = eye - reach * Math.tan(s.pitch)
  if (glassOnly) return Math.abs(x - monitor.x) <= monitor.width / 2 && Math.abs(y - monitor.y) <= monitor.height / 2
  return Math.abs(x - monitor.x) < monitor.width / 2 + 0.12 && y > 0.42 && y < monitor.y + monitor.height / 2 + 0.09
}

// What the monitor shows to somebody standing in the room.
export function monitorGlass(scene) {
  let mesh, canvas
  return {
    // Pass a function that draws the screen, or nothing when it is off.
    show(draw) {
      if (mesh) mesh.visible = !!draw
      if (!draw) return
      if (!mesh) {
        canvas = document.createElement('canvas')
        canvas.width = 640
        canvas.height = 512
        const map = new T.CanvasTexture(canvas)
        map.colorSpace = T.SRGBColorSpace
        map.anisotropy = 4
        mesh = new T.Mesh(new T.PlaneGeometry(monitor.width, monitor.height), new T.MeshBasicMaterial({ map, toneMapped: false, fog: false }))
        const [x, z] = stairPoint(halfWidth + monitor.x, -flatDepth - monitor.d)
        mesh.position.set(x, stairBay.sill + flatStep * rise + monitor.y, z)
        mesh.rotation.set(monitor.lean, Math.PI - stairBay.angle, 0, 'YXZ')
        mesh.translateZ(0.006)
        scene.add(mesh)
      }
      draw(canvas.getContext('2d'), canvas.width, canvas.height)
      mesh.material.map.needsUpdate = true
    },
  }
}
