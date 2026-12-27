import { Color, Mesh } from 'three'
import { urns } from './bins.js'
import { plain } from './foodParts.js'
import { pieces } from './pickerModel.js'

// Pressed sheet steel, with two stiffening beads and the top rolled back
// into the mouth. The bright edge also seats the hinged cover at r = .19.
function barrel(turn) {
  const green = 0x3f6b57, shade = 0x335644, ridge = 0x517d65, worn = 0x879483
  const profile = [
    [0, .1, 0x292f2e], [.15, .1, 0x493f36], [.163, .11, shade], [.165, .13, green],
    [.167, .17, shade], [.174, .177, green], [.174, .187, ridge], [.168, .195, green],
    [.185, .498, green], [.193, .506, green], [.193, .516, ridge], [.187, .524, green],
    [.19, .571, shade], [.198, .576, green], [.2, .59, ridge], [.196, .6, worn],
    [.186, .6, worn], [.184, .593, 0x485d53], [.181, .55, 0x34443e],
    [.17, .35, 0x23272a], [0, .344, 0x151918],
  ]
  const { color } = turn(green, 0, 0, 0, profile, 1, 20).attributes
  for (const [row, [, , tint]] of profile.entries()) {
    const c = new Color(tint)
    for (let i = row; i < color.count; i += profile.length) color.setXYZ(i, c.r, c.g, c.b)
  }
}

export function drawUrns(scene, ground) {
  const parts = pieces(), { slab, rod } = parts
  const steel = 0x474e4c, iron = 0x303735
  barrel(parts.turn)
  for (const side of [-1, 1]) {
    const x = .225 * side
    slab(steel, x, .305, 0, .028, .43, .045)
    slab(0x68726b, x, .52, 0, .033, .01, .05)
    // The shop aprons rise 73–76 mm above the terrain. Bed the runners
    // below the sand at the beach and keep the steel clear of both aprons.
    slab(0x867e6e, x, .022, 0, .073, .124, .366)
    slab(iron, x, .093, 0, .05, .02, .34)
    for (const s of [-1, 1]) {
      slab(steel, 0, 0, 0, .02, .183, .015).rotateX(-s * .76).translate(x, .163, s * .076)
    }
    // The spindle ends at the wall of the drum. A collar, washer and
    // hex nut retain it without a bar crossing the opening.
    const pin = (from, to, radius, color, n) =>
      rod(color, [from * side, .43, 0], [to * side, .43, 0], radius, radius, n)
    pin(.178, .192, .03, 0x2a483b, 10)
    pin(.19, .213, .015, iron)
    pin(.238, .244, .022, 0x777a6e, 10)
    pin(.243, .254, .014, 0x4e483e, 6)
  }
  const urn = parts.finish()
  for (const { x, z, a } of urns) {
    const mesh = new Mesh(urn, plain())
    mesh.position.set(x, ground(x, z), z)
    mesh.rotation.y = -a
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
  }
}
