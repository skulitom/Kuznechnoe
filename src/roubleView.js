import { roubleNote } from './roubleNote.js'
import { story } from './gameMode.js'

// Each denomination keeps the same slot across days. Only make paper
// within sight of the walker, and reuse it on the next morning.
export function roubleView(scene, reduced) {
  const shown = new Map()
  return (change, eye, time) => {
    if (!story() || !eye || !change) {
      for (const { paper } of shown.values()) paper.visible = false
      return
    }
    for (const spot of change.spots()) {
      const { x, z, slot, taken } = spot
      let item = shown.get(slot)
      if (Math.hypot(eye.x - x, eye.z - z) > 24 || taken && (reduced || item?.spot !== spot || !item.paper.visible)) {
        if (item) item.paper.visible = false
        continue
      }
      if (!item) {
        const paper = roubleNote(spot.value)
        paper.name = 'banknote'
        scene.add(paper)
        shown.set(slot, item = { paper })
      }
      const { paper } = item
      if (item.spot !== spot) {
        item.spot = spot
        item.start = undefined
      }
      if (taken) {
        // The near edge rises first. The note turns and slips towards
        // the walker without a flash, a spin or a metallic bounce.
        const t = Math.min(1, (time - (item.start ??= time)) / .4)
        const pull = t * t
        paper.visible = t < 1
        paper.position.set(x + (eye.x - x) * pull * .55, spot.y + (eye.y - spot.y) * t * .58, z + (eye.z - z) * pull * .55)
        paper.rotation.set(-1.35 * t, spot.yaw + .32 * t, .24 * Math.sin(t * Math.PI), 'YXZ')
        paper.scale.setScalar(1 - pull * pull)
        continue
      }
      change.place(spot)
      paper.visible = true
      // An occasional draught lifts one edge a few millimetres.
      const breeze = reduced ? 0 : Math.max(0, Math.sin(1.7 * time + slot)) ** 8
      const tilt = .15 * breeze * (.7 + .3 * Math.sin(14 * time))
      paper.position.set(x, spot.y + .055 * tilt, z)
      paper.rotation.set(-tilt, spot.yaw, 0, 'YXZ')
      paper.scale.setScalar(1)
    }
  }
}
