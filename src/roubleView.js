import * as T from 'three'
import { roubleModel } from './roubleModel.js'

// A short reflection at the edge of the coin. Keep depth testing on so it
// can't shine through a wall. The coin itself rests still until picked up.
function glint() {
  const shape = new T.Shape()
  shape.moveTo(0, 1).lineTo(.12, .12).lineTo(.8, 0).lineTo(.12, -.12)
    .lineTo(0, -1).lineTo(-.12, -.12).lineTo(-.8, 0).lineTo(-.12, .12).closePath()
  return new T.ShapeGeometry(shape)
}

export function roubleView(scene, reduced) {
  const shown = new Map()
  let star
  function make(value) {
    const coin = roubleModel(value)
    coin.name = 'rouble'
    const flash = new T.Mesh(star ??= glint(), new T.MeshBasicMaterial({
      color: 0xfff2bb, side: T.DoubleSide, transparent: true, depthWrite: false,
    }))
    flash.position.set(.03, .018, -.024)
    coin.add(flash)
    scene.add(coin)
    return { coin, flash }
  }
  return (change, eye, time) => {
    for (const spot of change.spots()) {
      const { x, z, slot, taken } = spot
      const far = eye ? Math.hypot(eye.x - x, eye.z - z) : Infinity
      let item = shown.get(slot)
      if (far > 24 || taken && (reduced || item?.spot !== spot || !item.coin.visible)) {
        if (item) item.coin.visible = false
        continue
      }
      if (!item) shown.set(slot, item = make(spot.value))
      const { coin, flash } = item
      if (item.spot !== spot) {
        item.spot = spot
        item.start = undefined
      }
      if (taken) {
        const t = Math.min(1, (time - (item.start ??= time)) / .34)
        flash.visible = false
        coin.visible = t < 1
        coin.position.y = spot.y + .46 * (1 - (1 - t) ** 2)
        coin.rotation.x = t * Math.PI
        coin.scale.setScalar(1 - t * t)
        continue
      }
      change.place(spot)
      coin.visible = true
      coin.position.set(x, spot.y, z)
      coin.rotation.set(0, (slot % 5 - 2) * .32, 0)
      coin.scale.setScalar(1)
      const gleam = reduced ? .5 : Math.max(0, Math.cos(time * 2.3 + slot * 4)) ** 8
      flash.visible = gleam > .03 && far < 17
      if (flash.visible) {
        flash.lookAt(eye)
        flash.material.opacity = gleam
        flash.scale.setScalar((.04 + far * .009) * (.6 + gleam))
      }
    }
  }
}
