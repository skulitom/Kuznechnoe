import * as T from 'three'
import { markerColor } from './partyPlayers.js'
import { wrapWords } from './words.js'

// A small plate over each friend's head with their number and name, and above it what they say.
// Both keep their size on the screen, so sizes are in CSS pixels.
const { exp, max, min, PI } = Math
const ramp = (v, a, b) => {
  const t = max(0, min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const lettering = '"Onest Variable", sans-serif', ink = '#10252f', board = '17,38,46'
const plate = { width: 206, height: 24, name: 166 }
export const bubble = { width: 268, height: 138, line: 236, lines: 6 }
const above = .43 // metres from the neck to the plate, clear of any hat
const gap = 5

// Up close one sees who it is, and for far away there is the map. Binoculars bring a friend nearer.
export const clearness = (metres, zoom = 1) => ramp(metres, 3.2, 6) * (1 - ramp(metres / zoom, 125, 170))

function pill(c, x, y, w, h, r) {
  c.beginPath()
  c.moveTo(x + r, y)
  c.arcTo(x + w, y, x + w, y + h, r)
  c.arcTo(x + w, y + h, x, y + h, r)
  c.arcTo(x, y + h, x, y, r)
  c.arcTo(x, y, x + w, y, r)
  c.closePath()
}
function sheet({ width, height }) {
  const canvas = document.createElement('canvas'), sharp = min(3, max(2, globalThis.devicePixelRatio || 1))
  canvas.width = Math.round(width * sharp)
  canvas.height = Math.round(height * sharp)
  const c = canvas.getContext('2d'), map = new T.CanvasTexture(canvas)
  c.scale(sharp, sharp)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  const sprite = new T.Sprite(new T.SpriteMaterial({ map, sizeAttenuation: false, depthWrite: false, fog: false }))
  sprite.center.set(.5, 0)
  sprite.renderOrder = 120
  // It is put in place for the camera that draws it.
  sprite.frustumCulled = sprite.matrixAutoUpdate = sprite.matrixWorldAutoUpdate = false
  // The TV asks what of a friend stands in front of its screen.
  sprite.raycast = () => {}
  sprite.visible = false
  return { sprite, c, map, material: sprite.material }
}

// Drawn once more when the letters arrive. They come in parts, one for each alphabet.
function lettered(text, weight, draw) {
  draw()
  const { fonts } = document, font = weight + ' 14px ' + lettering
  if (fonts?.check && !fonts.check(font, text)) fonts.load(font, text).then(draw, () => {})
}

export function friendTag(slot, { root, head }, reduced = false) {
  const tag = sheet(plate)
  let words, said = '', size = { width: 0, height: 0 }, name = '', shown = 0, lift = 0, raised = 0, anew = false
  // Where the plate hangs: over the head, but it does not nod along with every step.
  const at = new T.Vector3(), offset = new T.Vector3(), want = new T.Vector3(), face = new T.Vector3()
  let steady = false, dim = 1, reach = 1
  root.add(tag.sprite)

  function drawName() {
    const { c, map } = tag
    c.clearRect(0, 0, plate.width, plate.height)
    c.font = '620 14px ' + lettering
    const long = name ? min(plate.name, c.measureText(name).width) + 15 : 0, width = plate.height + long, x = (plate.width - width) / 2, y = plate.height / 2
    c.fillStyle = `rgba(${board},${name ? .7 : .85})`
    pill(c, x, 0, width, plate.height, y)
    c.fill()
    c.fillStyle = markerColor(slot)
    c.beginPath()
    c.arc(x + y, y, 10, 0, 2 * PI)
    c.fill()
    c.textBaseline = 'alphabetic'
    if (name) {
      c.fillStyle = '#fff'
      c.textAlign = 'left'
      c.fillText(name, x + plate.height + 4, y + 5, plate.name)
    }
    c.fillStyle = ink
    c.font = '800 13px ' + lettering
    c.textAlign = 'center'
    c.fillText(slot + 1, x + y, y + 4.7)
    map.needsUpdate = anew = true
  }
  function drawWords(list) {
    const { c, map } = words
    c.clearRect(0, 0, bubble.width, bubble.height)
    c.font = '600 15px ' + lettering
    const measure = text => c.measureText(text).width, lines = []
    // The latest in full, and what came before it if there is room.
    for (const each of [...list].reverse()) {
      const more = wrapWords(each, bubble.line, measure)
      if (lines.length && lines.length + more.length > bubble.lines) break
      lines.unshift(...more.slice(0, bubble.lines))
    }
    const width = max(34, ...lines.map(measure)) + 24, height = lines.length * 19 + 13, x = (bubble.width - width) / 2, y = bubble.height - 7 - height
    c.fillStyle = `rgba(${board},.9)`
    pill(c, x, y, width, height, 14)
    c.fill()
    // It points at whoever is talking, in their colour.
    c.fillStyle = markerColor(slot)
    c.beginPath()
    c.moveTo(bubble.width / 2 - 7, bubble.height - 7.5)
    c.lineTo(bubble.width / 2, bubble.height)
    c.lineTo(bubble.width / 2 + 7, bubble.height - 7.5)
    c.fill()
    c.fillStyle = '#fff'
    c.textAlign = 'center'
    c.textBaseline = 'alphabetic'
    lines.forEach((line, i) => c.fillText(line, bubble.width / 2, y + 20.5 + 19 * i))
    size = { width, height: height + 7 }
    map.needsUpdate = anew = true
  }

  // Runs right before each picture. The plate is drawn a little nearer than it hangs, or the hat and
  // the raised arms of somebody high above would cover it.
  function place(sheet, camera, renderer, { width, height }, share) {
    const e = sheet.sprite.matrixWorld.elements, eye = camera.matrixWorld.elements, lens = camera.projectionMatrix.elements[5]
    const dx = at.x - eye[12], dy = at.y - eye[13], dz = at.z - eye[14], metres = Math.hypot(dx, dy, dz) || 1
    const clear = clearness(metres, max(1, .74 * lens) * reach)
    const pull = 1 - min(.45, (.55 + 1.6 * (dy / metres) ** 2) / metres)
    // Lakes show no plates, and they are not in the way of a pointing finger.
    const unit = renderer.getRenderTarget() ? 0 : 2 / innerHeight / lens
    e.fill(0)
    e[0] = width * unit
    e[5] = height * unit
    e[10] = e[15] = 1
    e[12] = eye[12] + dx * pull
    e[13] = eye[13] + dy * pull
    e[14] = eye[14] + dz * pull
    sheet.material.opacity = share(clear)
    sheet.material.color.setScalar(dim)
    return clear
  }
  tag.sprite.onBeforeRender = (renderer, scene, camera) => place(tag, camera, renderer, plate, clear => clear)
  drawName()

  return {
    rename(next) {
      if (next === name) return
      name = next
      lettered(name, 620, drawName)
    },
    // What they have said lately, the latest last.
    say(list) {
      const next = list.join('\n')
      if (next === said) return
      said = next
      if (!said) return
      if (!words) {
        words = sheet(bubble)
        // A branch in front of the mouth takes no words away. Whether they can be seen at all is asked before.
        words.material.depthTest = false
        words.sprite.onBeforeRender = (renderer, scene, camera) => {
          const clear = place(words, camera, renderer, bubble, () => reduced ? 1 : shown)
          words.sprite.center.y = -(gap + clear * (plate.height + gap) + raised) / bubble.height
        }
        root.add(words.sprite)
      }
      lettered(said, 600, () => said === next && drawWords(list))
    },
    // Higher up by so many pixels, clear of what somebody beside them says.
    raise(pixels) { lift = pixels },
    // How much of the screen the words take, with the plate below them.
    get size() { return { width: size.width, height: size.height + plate.height + 2 * gap } },
    // The middle of the face, and the place of the plate above it.
    face, at,
    // `gone` hides both. Returns whether there is something new to see.
    step(dt, { gone, night, thick } = {}) {
      dim = night ? .82 : 1
      reach = thick ? .5 : 1
      head.updateWorldMatrix(true, false)
      // That marks the figure as drawn. Ask again, or it would stay where it was.
      root.matrixWorldNeedsUpdate = true
      want.setFromMatrixPosition(head.matrixWorld).sub(root.position)
      if (steady && !reduced) offset.lerp(want, 1 - exp(-9 * dt))
      else offset.copy(want)
      steady = root.visible
      at.copy(root.position).add(offset)
      at.y += above
      face.copy(root.position).add(want)
      face.y += .12
      const turned = tag.sprite.visible === !!gone
      tag.sprite.visible = !gone
      const to = said && !gone ? 1 : 0, was = shown, height = raised
      shown += max(-dt / .3, min(dt / .15, to - shown))
      raised = !was || reduced || Math.abs(lift - raised) < .5 ? lift : raised + (lift - raised) * (1 - exp(-12 * dt))
      if (words) words.sprite.visible = shown > 0
      const news = anew || turned || shown !== was || raised !== height
      anew = false
      return news
    },
  }
}
