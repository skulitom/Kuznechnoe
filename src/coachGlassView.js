import * as T from 'three'
import { Fish, Moon, TreePine } from 'lucide'
import { marks, readPencil } from './claimPlan.js'
import { coachGlass, coachPalms, coachYaw } from './coachGlassPlan.js'
import { story } from './gameMode.js'

// A pressure print. The finger pads and heel touch the pane. Moisture stays
// in the folds and in the little gap between the thumb and the first finger.
const palm = 'M-48 -14 Q-43 -24 -31 -23 Q-27 -33 -9 -32 Q0 -38 11 -32 Q39 -36 45 -14 ' +
  'C48 10 39 14 51 28 C60 45 38 84 18 84 Q5 84 2 74 Q-8 86 -23 78 C-41 69 -49 20 -48 -14Z'
const fingers = [
  [-39, -26, -73, -83, 8], [-19, -36, -37, -111, 10], [5, -39, 4, -128, 10.5],
  [30, -36, 54, -108, 11], [50, 28, 93, -23, 12],
]
const folds = 'M-46 4 Q-17 -8 13 9 M-43 22 Q-11 34 35 0 M6 78 Q5 29 41 15'

function drop(c, x, y, size) {
  c.beginPath()
  c.ellipse(x, y, size, size * 1.25, .08, 0, 2 * Math.PI)
  c.fillStyle = '#29577464'
  c.fill()
  c.beginPath()
  c.arc(x, y + size * .27, size * .78, .18, 2.8)
  c.strokeStyle = '#e8ffffb0'
  c.lineWidth = size * .4
  c.stroke()
  c.fillStyle = '#ffffffcd'
  c.fillRect(x - size * .44, y - size * .78, size * .56, size * .5)
}

function moisture(c, inside) {
  // Keep individual drops in the same place as the hand changes.
  let seed = inside ? 701 : 720
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const haze = (x, y, radius, color) => {
    const g = c.createRadialGradient(x, y, radius * .14, x, y, radius)
    g.addColorStop(0, color)
    g.addColorStop(1, '#abedff00')
    c.fillStyle = g
    c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
  }
  haze(0, -8, 242, '#75bbd4ee')
  haze(4, -16, 207, inside ? '#ffecaaba' : '#d0fff8c0')
  for (let i = 0; i < 55; i++) {
    const a = i * 2.4, r = 55 + 84 * rand()
    haze(r * Math.cos(a), r * Math.sin(a), 35 + 74 * rand(), '#ecffff42')
  }
  for (let i = 0; i < 560; i++) {
    const a = i * 2.4, r = Math.sqrt(rand()) * 191
    drop(c, r * Math.cos(a), r * Math.sin(a), .42 + 2.53 * rand() ** 4)
  }
  for (const x of [-141, -95, -64, -19, 29, 68, 135]) {
    const top = Math.abs(x) < 75 ? 72 : -12 + rand() * 55
    const y = top + 47 + rand() * 85
    c.beginPath()
    c.moveTo(x, top)
    c.bezierCurveTo(x + 3, top + 18, x - 3, y - 22, x, y)
    c.strokeStyle = '#3b708a55'
    c.lineWidth = 2
    c.stroke()
    drop(c, x, y, 2.6 + 2 * rand())
  }
}

function hand(c, fresh) {
  if (!fresh) {
    c.scale(.72, .72)
    c.globalAlpha = .64
  }
  c.lineCap = c.lineJoin = 'round'
  const palmShape = new Path2D(palm)
  // The print displaces a bead of water along the upper edges.
  c.lineWidth = 5
  c.strokeStyle = '#f6ffffaa'
  c.stroke(palmShape)
  c.globalCompositeOperation = 'destination-out'
  c.fillStyle = '#000e'
  c.fill(palmShape)
  for (const [x, y, u, v, r] of fingers) {
    const angle = Math.atan2(v - y, u - x) + Math.PI / 2
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    const h = Math.hypot(u - x, v - y)
    c.beginPath()
    c.moveTo(0, -5)
    c.lineTo(0, -h)
    c.strokeStyle = '#0009'
    c.lineWidth = 2 * r
    c.stroke()
    for (const [f, length] of [[.15, .18], [.55, .17], [.93, .21]]) {
      c.beginPath()
      c.ellipse(0, -f * h, r * (f > .9 ? 1 : .87), h * length, 0, 0, 2 * Math.PI)
      c.fill()
    }
    c.restore()
  }
  c.globalCompositeOperation = 'source-over'
  c.strokeStyle = '#e2fafc8c'
  c.lineWidth = 2.2
  c.stroke(new Path2D(folds))
  // A few broken arcs where the trailing fingers slid down the pane.
  for (let i = 0; i < 3; i++) {
    c.beginPath()
    c.moveTo(-49 - 5 * i, -9)
    c.quadraticCurveTo(-50 - 2 * i, 52, -18 - i, 95 + i * i * 6)
    c.lineWidth = i ? 1 : 4
    c.stroke()
  }
}

function monogram(c, mark, pencil) {
  const strokes = [Moon, TreePine, Fish][marks.indexOf(mark)]
  if (!strokes) return
  c.save()
  c.translate(-32, -16)
  c.scale(2.7, 2.7)
  for (const [, { d }] of strokes) {
    const line = new Path2D(d)
    c.lineWidth = 3.2
    c.strokeStyle = '#194658be'
    c.stroke(line)
    c.lineWidth = 1.65
    c.strokeStyle = '#fff0b2'
    c.stroke(line)
  }
  c.restore()
  c.strokeStyle = '#fff2bc'
  c.lineWidth = 1.6
  c.beginPath()
  let start = true
  for (const p of readPencil(pencil) ?? []) {
    if (p === -1) { start = true; continue }
    const x = (p % 256 - 127.5) * .26, y = 49 + (p >> 8) * .26
    if (start) c.moveTo(x, y)
    else c.lineTo(x, y)
    start = false
  }
  c.stroke()
}

// The inspector punches a wet outline in the frost. Each number is
// legible only from the side where the corresponding print was made.
function ticket(c, inside, paired) {
  c.save()
  c.translate(0, 119)
  c.rotate(inside ? .11 : -.08)
  const color = paired ? '#98372b' : '#264859bd'
  if (paired) {
    c.beginPath()
    c.roundRect(-65, -23, 130, 46, 4)
    c.fillStyle = '#ffeed1bc'
    c.fill()
    c.strokeStyle = color
    c.lineWidth = 3
    c.stroke()
    for (const x of [-51, 51]) {
      c.beginPath()
      c.arc(x, 0, 6.5, 0, 2 * Math.PI)
      c.stroke()
      c.globalCompositeOperation = 'destination-out'
      c.fill()
      c.globalCompositeOperation = 'source-over'
    }
  }
  c.font = 'italic bold 29px monospace'
  c.fillStyle = color
  c.textAlign = 'center'
  c.fillText(inside ? '7–20' : '01', 0, 10)
  c.restore()
}

function patch(root, inside) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d', { willReadFrequently: true })
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const material = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide })
  material.userData.cabin = true
  material.forceSinglePass = true
  const panel = new T.Mesh(new T.PlaneGeometry(.56, .56), material)
  panel.name = inside ? 'inside handprint' : 'platform handprint'
  // The glass itself is 5 mm behind coachGlass. Each print faces its maker.
  panel.position.copy(coachPalms[Number(inside)])
  panel.rotation.y = inside ? Math.PI : 0
  panel.raycast = () => {}
  root.add(panel)
  let last
  return (stage, s, opacity) => {
    panel.visible = opacity > 0
    if (!panel.visible) return
    material.opacity = opacity
    const mark = stage && marks.includes(s.claimMark) ? s.claimMark : null
    const key = !inside && stage === 2 ? 1 : stage
    if (last?.key === key && last.mark === mark) return
    last = { key, mark }
    c.clearRect(0, 0, 512, 512)
    c.save()
    c.translate(256, 264)
    moisture(c, inside)
    c.rotate(inside ? -.04 : -.13)
    hand(c, stage > 0)
    if (mark) monogram(c, mark, s.pencil)
    if (inside || stage === 3) ticket(c, inside, stage === 3)
    c.restore()
    map.needsUpdate = true
  }
}

export function coachGlassView(scene, reduced) {
  let root, outside, inside
  return s => {
    const near = story() && s.mode === 'walk' && (s.x - coachGlass.x) ** 2 + (s.z - coachGlass.z) ** 2 < 19 ** 2
    if (!near) {
      if (root) root.visible = false
      return
    }
    if (!root) {
      root = new T.Group()
      root.name = 'carriage condensation'
      root.position.copy(coachGlass)
      root.rotation.y = coachYaw
      scene.add(root)
      outside = patch(root, false)
    }
    root.visible = true
    const stage = s.coachPrint || 0
    const touch = s.coachTouch > 0 ? reduced ? 1 : Math.sin(Math.PI * s.coachTouch) : 0
    const opacity = Math.min(1, (s.coachMist ? .93 : stage ? .65 : .29) + .32 * touch)
    outside(stage, s, opacity)
    if (stage >= 2) inside ??= patch(root, true)
    inside?.(stage, s, stage >= 2 ? opacity : 0)
  }
}
