import { lidMounts } from './binLids.js'
import { carbonStrokes } from './carbonInk.js'
import { marks } from './claimPlan.js'
import { story } from './gameMode.js'
import { circuitDrawing, circuitLight, circuitMesh, circuitReach, signalStrength } from './storyCircuit.js'

// Two pin contacts either side of the envelope. The longer tracks run
// out under the paint, split, and turn back towards the bottom of the bin.
function traces(mark) {
  const { line, finish } = circuitDrawing(710, 3.1)
  for (const side of [-1, 1]) {
    const wire = (points, ring, delay) => line(points.map((v, i) => i % 2 ? v : side * v), ring, delay)
    wire([70, -42, 70, -92, 139, -161, 240, -161, 294, -215, 294, -293], 12)
    wire([90, -42, 90, -85, 145, -140, 257, -140, 299, -98, 370, -98], 10)
    wire([50, -42, 50, -100, 133, -183, 202, -183, 241, -222, 241, -250,
      148, -343, 148, -389], 13)
    wire([175, -140, 201, -114, 201, -84], 7, 170)
    wire([241, -250, 265, -274, 265, -327, 311, -373, 374, -373], 9, 355)
    wire([148, -343, 102, -343, 66, -307, 66, -252], 9, 493)
    if (side < 0) wire([294, -215, 353, -215, 433, -295], 11, 346)
    else wire([294, -215, 336, -215, 389, -162, 433, -162], 10, 346)
  }
  // Same strokes as the player's carbon copy, just below the envelope.
  if (mark) for (const stroke of carbonStrokes(mark))
    line(stroke.flatMap(([x, y]) => [x * 2.2, y * 2.2 - 181]), 0, 317)
  return finish()
}

function coverTracks() {
  const { line, finish } = circuitDrawing(225, 1.45)
  for (const side of [-1, 1]) {
    line([6 * side, 10, 53 * side, 10, 68 * side, -5, 99 * side, -5], 5)
    line([6 * side, 0, 48 * side, 0, 66 * side, -18, 77 * side, -18], 3.5)
  }
  return finish().rotateX(-Math.PI / 2).translate(0, .0185, 0)
}

// [slope, setback from lip, scale]. The steel walls taper towards
// the ground. Each rim overhangs its wall by a different amount.
const walls = {
  shop: [.127 / 1.103, .0266, 1], market: [.146 / 1.054, .0277, 1],
  container: [.14, .024, .95], stone: [.07, 0, .36], box: [.05, 0, .32],
  stop: [0, .0055, .37], garden: [0, .0115, .36], flat: [0, 0, .36],
}

function wall(mount, matrix) {
  const [slope, inset, size] = walls[mount.face]
  const scale = mount.face === 'flat' ? Math.min(.85, mount.depth * 1.85) : size
  // Clear the heavy rolled edge. The bottom of a small bin has a support post.
  const y = scale < .5 ? -.067 : -.034
  matrix.makeScale(scale, scale < .5 ? .55 : scale, 1)
  matrix.elements[6] = slope * matrix.elements[5]
  matrix.setPosition(0, y, .003 - inset + slope * y)
  matrix.premultiply(mount.pose)
}

export function binCircuitView(scene, reduced) {
  const pool = [], nearby = []
  const patterns = new Map()
  let x, z, lid
  function pair(pattern) {
    const light = circuitLight()
    const cover = circuitMesh('lid circuit', lid ??= coverTracks(), light)
    const face = circuitMesh('bin circuit', pattern, light)
    cover.matrixAutoUpdate = face.matrixAutoUpdate = false
    scene.add(cover, face)
    return { cover, face, ink: light.uniforms }
  }
  function hideFrom(used) {
    for (let i = used; i < pool.length; i++) {
      pool[i].cover.visible = pool[i].face.visible = false
      pool[i].mount = undefined
    }
  }
  return (s, time, eyeY) => {
    // The town shares the switch. Only this walker's own insert can see
    // the signal, even when another player is operating the very same lid.
    const mounts = story() && s.mode === 'walk' && s.neural && s.overnight?.gear && lidMounts(scene)
    if (!mounts) return hideFrom(0)
    // Query all the hinges only when the walker has crossed a metre.
    if (x == null || (s.x - x) ** 2 + (s.z - z) ** 2 > 1) {
      x = s.x
      z = s.z
      nearby.length = 0
      for (const m of mounts) if ((m.x - x) ** 2 + (m.z - z) ** 2 < (circuitReach + 1) ** 2) nearby.push(m)
    }
    if (!nearby.length || s.sheltered) return hideFrom(0)
    let used = 0
    const mail = s.replyFrom, response = s.lidResponse
    for (const m of nearby) {
      const distance = Math.hypot(m.x - s.x, m.z - s.z, eyeY == null ? 0 : eyeY - m.pose.elements[13])
      if (distance >= circuitReach) continue
      const delivery = mail && m.key !== mail
      const mark = delivery && marks.includes(s.claimMark) ? s.claimMark : undefined
      if (!patterns.has(mark)) patterns.set(mark, traces(mark))
      const pattern = patterns.get(mark)
      const item = pool[used] ??= pair(pattern)
      used++
      const { cover, face, ink } = item
      cover.visible = true
      face.visible = m.face !== 'round'
      face.geometry = pattern
      if (item.mount !== m) {
        item.mount = m
        if (face.visible) {
          wall(m, face.matrix)
          face.matrixWorldNeedsUpdate = true
        }
      }
      // The wire on the plate follows the hinge. The paint stays put.
      m.mesh.getMatrixAt(m.index, cover.matrix)
      cover.matrixWorldNeedsUpdate = true
      const tap = response?.taps.find(t => t.key === m.key)
      const wake = tap ? (response.age - tap.beat + .52) / .52 : undefined
      const knock = delivery && s.knock?.key === m.key
      const near = signalStrength(distance)
      ink.power.value = (delivery ? 1 : .82) * near
      ink.amber.value = delivery ? 1 : 0
      ink.front.value = reduced ? 2 : (wake ?? near) * 1.35
      ink.pulse.value = reduced ? 2 : knock ? s.knock.age * 1.75 : wake ?? (time % 6) * .91
    }
    hideFrom(used)
  }
}
