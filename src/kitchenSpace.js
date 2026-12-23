import * as T from 'three'
import { flatDepth, flatStep } from './flatPlan.js'
import { halfWidth, rise, stairBay } from './stairPlan.js'

// The kitchen of the flat as a place to put things: x across the room, y up
// from its floor, and z towards the window.
export function kitchenSpace() {
  const flat = new T.Group(), kitchen = new T.Group()
  flat.position.set(stairBay.x, stairBay.sill, stairBay.z)
  flat.rotation.y = -stairBay.angle
  kitchen.position.set(halfWidth, flatStep * rise, -flatDepth)
  flat.add(kitchen)
  return { flat, kitchen }
}

function softDot() {
  const n = 32, data = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) {
    const r = Math.hypot(i % n - 15.5, Math.floor(i / n) - 15.5) / 15.5
    data.set([255, 255, 255, 255 * Math.max(0, 1 - r) ** 1.6], i * 4)
  }
  const map = new T.DataTexture(data, n, n)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
// Steam over as many as `most` hot things: where from, how strong, and how
// wide next to a boiling pot.
let dot
export function steamer(kitchen, reduced, most) {
  let steam
  return (list, time) => {
    steam ??= Array.from({ length: 6 * most }, () => {
      const puff = new T.Sprite(new T.SpriteMaterial({ map: dot ??= softDot(), color: 0xf3efe6, transparent: true, opacity: 0, depthWrite: false }))
      kitchen.add(puff)
      return puff
    })
    let i = 0
    for (const { from: [a, b, c], strong, wide = 1 } of list) for (let k = 0; k < 6 && i < steam.length; k++, i++) {
      const f = reduced ? (k + .5) / 6 : (time * .42 + k / 6 + a) % 1, sway = Math.sin(k * 2.4 + 5 * f + (reduced ? 0 : time * .3))
      steam[i].visible = true
      steam[i].position.set(a + .022 * wide * sway * (.4 + f), b + .24 * wide * f, c + .018 * wide * Math.cos(k * 3.1 + 4 * f) * (.4 + f))
      steam[i].scale.setScalar(wide * (.055 + .12 * f))
      steam[i].material.opacity = strong * .44 * Math.sin(Math.PI * f) ** 1.2
    }
    for (; i < steam.length; i++) steam[i].visible = false
  }
}
