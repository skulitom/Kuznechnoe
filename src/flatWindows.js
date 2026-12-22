import * as T from 'three'
import { casements, rearWindows } from './flatPlan.js'
import { handleTurn, sashAngle, veilDrawn } from './casements.js'

const white = 0xfffdf6, frame = 0xeeeae0, seal = 0x5a5d5a, steel = 0xa5adae
export const pane = () => new T.MeshBasicMaterial({
  color: 0x94b7c4, transparent: true, opacity: 0.085, depthWrite: false, side: T.DoubleSide,
})

// The facade supplies the outer mullions at the back of the building.
// Line them up with the frame, fixed glass and an empty bay for the sash.
export function rearWindow({ box, panel }, glass, name) {
  const { jambs: [l, r], mullions, sill, head } = rearWindows[name]
  const { hinge: [x], along: [way], width } = casements[name]
  const d = 8.155, y = (sill + head) / 2
  for (const u of [l + 0.025, r - 0.025]) box(u, y, d, 0.05, head - sill, 0.07, frame)
  for (const u of mullions) box(u, y, d, 0.056, head - sill, 0.07, frame)
  for (const v of [sill + 0.027, head - 0.027]) box((l + r) / 2, v, d, r - l, 0.054, 0.068, white)
  const middle = x + (way * width) / 2
  for (const [a, b] of [[l, mullions[0]], mullions, [mullions[1], r]]) {
    if (middle < a || middle > b) panel(glass, [[a, sill, d], [b, sill, d], [b, head, d], [a, head, d]])
  }
}

// Keep every vertex in room coordinates and turn it around the hinge, so
// the moving parts share the lighting of the wall beside them.
function hinged(root, make, x, y, d) {
  const pivot = new T.Group(), inner = new T.Group()
  pivot.position.set(x, y, -d)
  inner.position.set(-x, -y, d)
  pivot.add(inner)
  const kit = make(inner)
  return { pivot, inner, kit, done() { kit.finish(); root.add(pivot) } }
}

function sash(root, make, name) {
  const { hinge: [x, d], along, into, width, low, high } = casements[name]
  const at = (u, n) => [x + along[0] * u + into[0] * n, d + along[1] * u + into[1] * n]
  const piece = (kit, u, y, n, w, h, t, color) => {
    const [a, b] = at(u, n)
    kit.box(a, y, b, Math.abs(along[0]) * w + Math.abs(into[0]) * t, h, Math.abs(along[1]) * w + Math.abs(into[1]) * t, color)
  }
  const y = (low + high) / 2, h = high - low, stile = 0.052, depth = 0.046
  const leaf = hinged(root, make, x, 0, d)
  for (const u of [stile / 2, width - stile / 2]) piece(leaf.kit, u, y, -depth / 2, stile, h, depth, white)
  for (const v of [low + stile / 2, high - stile / 2]) piece(leaf.kit, width / 2, v, -depth / 2, width - 2 * stile, stile, depth, white)
  // A dark rubber seal separates the glass from the frame.
  for (const u of [stile + 0.003, width - stile - 0.003]) piece(leaf.kit, u, y, -depth / 2, 0.006, h - 2 * stile, 0.03, seal)
  for (const v of [low + stile + 0.003, high - stile - 0.003]) piece(leaf.kit, width / 2, v, -depth / 2, width - 2 * stile - 0.012, 0.006, 0.03, seal)
  const [l, a] = at(stile, -depth / 2), [r, b] = at(width - stile, -depth / 2)
  leaf.kit.panel(pane(), [[l, low + stile, a], [r, low + stile, b], [r, high - stile, b], [l, high - stile, a]])
  const grip = width - stile / 2
  piece(leaf.kit, grip, y, 0.006, 0.03, 0.075, 0.012, steel)
  piece(leaf.kit, grip, y, 0.021, 0.018, 0.018, 0.024, steel)
  // The lever points down when latched and lies level once it is turned.
  const [gx, gd] = at(grip, 0.036)
  const lever = hinged(leaf.inner, make, gx, y, gd)
  piece(lever.kit, grip, y - 0.045, 0.036, 0.021, 0.115, 0.016, white)
  lever.done()
  leaf.done()
  const axis = new T.Vector3(into[0], 0, -into[1])
  const turn = -(axis.z * along[0] + axis.x * along[1])
  const side = along[0] * into[1] - along[1] * into[0]
  return (s) => {
    leaf.pivot.rotation.y = side * sashAngle(s, name)
    lever.pivot.quaternion.setFromAxisAngle(axis, (Math.sign(turn) * handleTurn(s, name) * Math.PI) / 2)
  }
}

// Draw the half of a net curtain in front of the sash back to its edge.
function veil(root, make, { name, map, x, y, d, w, h, front, uv }) {
  const cloth = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide })
  const edge = x - w / 2
  const { pivot, kit, done } = hinged(root, make, edge, 0, 0)
  kit.label(cloth, x, y, d, w, h, 0, front, uv)
  done()
  return (s) => { pivot.scale.x = 1 - (1 - casements[name].gather) * veilDrawn(s, name) }
}

export function flatWindows(root, make, veils) {
  const parts = [...Object.keys(casements).map(name => sash(root, make, name)), ...veils.map(v => veil(root, make, v))]
  return (s) => { for (const update of parts) update(s) }
}
