import { rodModel } from './rodModel.js'
import { sliderShell } from './discModel.js'
import { faces } from './shopKit.js'

// The standing rod uses the same folded sections, wire guides and cork
// grip as the one in hand. Turn the open face of the reel into the aisle.
let pole
export function foldedRod(kit, w, t, y, v) {
  const turn = .7 * Math.PI
  pole ??= rodModel().group
  for (const { geometry, position } of pole.children) {
    const at = w.at(t + position.z * Math.sin(turn), y + .235 + position.y, v + position.z * Math.cos(turn))
    kit.shape(geometry, ...at, 1, 1, 1, 0xffffff, faces(w) + turn)
  }
}

// Hang a nested stack by the grip, with the raised seat ribs facing out.
// Keep the full handle opening but fit each shell between its neighbours.
export function snowSlider(kit, w, t, base, v) {
  const g = sliderShell()
  const y = base + g.boundingBox.max.z * .88
  kit.shape(g, ...w.at(t, y, v - .011), .97, .39, .88, 0xffffff, faces(w), Math.PI / 2)
}
