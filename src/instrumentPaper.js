import { Color } from 'three'
import { story } from './gameMode.js'
import { english, tr } from './language.js'
import { callLogFields, fieldSlip } from './pickerView.js'
import { feederAt, feederTarget } from './powerHousePlan.js'
import { yardTag } from './yardTag.js'

// Only the centre of the little card gets a close-up. Preserve the normal
// meter action for the lever, needle and the space around the card.
export function instrumentTarget(s, eye, world, offBy) {
  if (!story()) return
  const meter = feederTarget(s, eye)
  if (meter) {
    const { at, off } = meter
    if (at === feederAt || off > .018 + Math.atan2(.05, Math.hypot(s.x - at.x, eye - at.y, s.z - at.z))) return meter
    return { kind: 'instrument', what: 'yard', at, off }
  }
  const pose = world?.picker?.pose
  if (!pose?.visible || s.mode !== 'walk' || s.seat || s.ride || s.cast || s.climb || s.onShoulders ||
      s.hold || s.target || s.jump || s.wave || s.binoculars || s.swimming) return
  const { board, yaw } = pose.at
  if (Math.abs(s.x - board.x) > 2.2 || Math.abs(s.z - board.z) > 2.2) return
  // The paper sits on the back of the tilted exchange board.
  const nx = -Math.sin(yaw) * Math.cos(.28), ny = -Math.sin(.28), nz = -Math.cos(yaw) * Math.cos(.28)
  const at = { x: board.x + .053 * nx, y: world.H(board.x, board.z) + 1.22 + .053 * ny, z: board.z + .053 * nz }
  const dx = s.x - at.x, dy = eye - at.y, dz = s.z - at.z, d = Math.hypot(dx, dy, dz)
  if (d > 2.2 || dx * nx + dy * ny + dz * nz < .18 * d) return
  const off = offBy(at)
  if (off < .02 + Math.atan2(.17, d)) return { kind: 'instrument', what: 'calls', at, off }
}

export const instrumentLabel = what => what === 'yard' ? tr('Посмотреть схему', 'Inspect wiring card')
  : tr('Прочитать журнал вызовов', 'Read the call log')

// Print the same flat coloured parts that form the card below the needle.
// No texture, second WebGL view or separate copy of the diagram.
function wiring(g) {
  const card = yardTag(), { position, color } = card.attributes, ink = new Color()
  g.setTransform(4000, 0, 0, -4000, 592, 188)
  g.lineWidth = .00025
  for (let i = 0; i < position.count; i += 3) {
    g.fillStyle = g.strokeStyle = ink.fromBufferAttribute(color, i).getStyle()
    g.beginPath()
    g.moveTo(position.getX(i), position.getY(i))
    g.lineTo(position.getX(i + 1), position.getY(i + 1))
    g.lineTo(position.getX(i + 2), position.getY(i + 2))
    g.closePath()
    g.fill()
    g.stroke()
  }
  card.dispose()
}

export function readInstrument(what, s, modal, dialog) {
  const title = instrumentLabel(what), yard = what === 'yard'
  dialog(`<h2>${title}</h2><canvas width="${yard ? 1184 : 900}" height="${yard ? 376 : 600}" role="img"></canvas>`, 'instrumentPaper')
  const page = modal.querySelector('canvas'), g = page.getContext('2d')
  if (yard) {
    page.setAttribute('aria-label', tr('Контакты I и II. Красный провод за двумя воротами.', 'Contacts I and II. A red wire behind two garage doors.'))
    return wiring(g)
  }
  let stamp
  function update() {
    if (!modal.open || !page.isConnected) return
    const log = callLogFields(s)
    const next = [...log, english].join()
    if (next !== stamp) {
      stamp = next
      page.setAttribute('aria-label', fieldSlip(g, ...log))
    }
    requestAnimationFrame(update)
  }
  update()
}
