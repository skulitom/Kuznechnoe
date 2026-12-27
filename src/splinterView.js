import { FrontSide, MathUtils } from 'three'
import { splinterAge } from './drawTiming.js'
import { trailWalker } from './trailWalker.js'

// A local copy with the same clothes and gait, but no shadow or belongings.
function afterimage() {
  const figure = trailWalker(), { root, view: { body, material } } = figure
  root.name = 'Splinter'
  // Leave the contact shadow under the real walker.
  for (const child of [...root.children]) if (child.isMesh && child !== body) root.remove(child)
  body.castShadow = body.receiveShadow = false
  body.raycast = () => {}
  material.transparent = true
  material.depthWrite = false
  material.side = FrontSide
  material.emissive.setHex(0x779cba)
  return figure
}

// A few steps ahead on arrival, then again every ten seconds. Once seen,
// the other self keeps walking its own way even if you turn or stop.
export function splinterView(scene, reduced) {
  let figure, path, last
  return (s, slot, player) => {
    const left = s.splintered
    if (!left && !path) return
    const t = splinterAge(s)
    if (reduced || t == null || !player) {
      if (path) {
        figure.root.removeFromParent()
        figure.update(null)
        path = null
      }
      return
    }
    const start = left + t
    if (!path || start !== path.start || left > last) {
      figure ??= afterimage()
      figure.update(null)
      path = { start, x: s.x, z: s.z, yaw: s.yaw }
      if (!figure.root.parent) scene.add(figure.root)
      last = left
    }
    const { yaw } = path, distance = 3.6 + 1.45 * t
    const x = path.x - Math.sin(yaw) * distance, z = path.z - Math.cos(yaw) * distance
    const { hat, helmet, canvas, top, bottom } = s
    figure.update({ x, y: player.surface(x, z), z, yaw, pitch: 0, crouch: 0, depth: 0, left: 0,
      hat: helmet ? null : hat, canvas, top, bottom }, last - left, slot, null, false, 0)
    last = left
    const away = MathUtils.smoothstep(Math.hypot(x - s.x, z - s.z), .7, 2)
    figure.view.material.opacity = .24 * away * Math.sin(Math.PI * t / 3) ** 2
  }
}
