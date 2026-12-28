import * as T from 'three'
import { seasonContacts } from './dialPlan.js'
import { gloss, merge, part, solid } from './foodParts.js'
import { late } from './liquid.js'
import { lampGlow } from './mapperModel.js'

// Millimetres from the feet, with the glass facing +Z.
export const dialSize = [.2, .15, .06]
const { PI, sin, cos } = Math
const brass = 0xc79c60, steel = 0xb5bbb4, cream = 0xf2e8ce, dark = 0x213934
const sockets = [-69, -27, 15], at = count => (1.5 - count) * PI * .4
const scale = 2.5, bottom = 380

function transfers() {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d')
  canvas.width = 512
  canvas.height = 768
  const ivory = '#f8ebc8', ink = '#243f39', red = '#ad3626'
  const rect = (x, y, w, h, color, radius = 0) => {
    c.beginPath()
    c.roundRect(x - w / 2, y - h / 2, w, h, radius)
    c.fillStyle = color
    c.fill()
  }
  const disk = (x, y, r, color) => rect(x, y, 2 * r, 2 * r, color, r)
  const stamp = (x, y, text, font, color, width) => {
    c.save()
    c.translate(x, y)
    c.scale(1, -1)
    c.font = font
    c.fillStyle = color
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(text, 0, 0, width)
    c.restore()
  }
  c.translate(256, bottom)
  c.scale(scale, -scale)
  const enamel = c.createLinearGradient(0, 8, 0, 150)
  enamel.addColorStop(0, '#508c80')
  enamel.addColorStop(.6, '#7bb7a3')
  enamel.addColorStop(1, '#b2d6c4')
  rect(0, 76, 205, 154, enamel)
  // The four stops of the needle. The three drawings are read in socket order.
  c.save()
  c.translate(-38, 90)
  const paper = c.createRadialGradient(-7, -4, 9, 0, 0, 45)
  paper.addColorStop(0, '#fff6d7')
  paper.addColorStop(.85, '#ead6a2')
  paper.addColorStop(1, '#8c774e')
  disk(0, 0, 48, paper)
  for (let i = 0; i <= 36; i++) {
    c.save()
    c.rotate(at(i / 12))
    rect(0, 38, i % 12 ? .7 : 1.6, i % 12 ? i % 3 ? 3 : 5 : 8, i % 12 ? ink : red)
    c.restore()
  }
  const mark = (i, draw) => {
    c.save()
    c.translate(-27 * sin(at(i)), 27 * cos(at(i)))
    draw()
    c.restore()
  }
  mark(0, () => rect(0, 0, 9, 2, red))
  mark(1, () => {
    disk(0, 0, 7, ink)
    disk(0, 0, 5.5, ivory)
    rect(0, 2, 1.6, 5, ink)
    rect(1.3, 0, 4, 1.6, ink)
  })
  mark(2, () => {
    rect(0, -1, 17, 7, ink, 3.5)
    disk(-1, 1, 4.9, ink)
    disk(3.5, .5, 3.3, ink)
  })
  mark(3, () => {
    c.rotate(-.7)
    c.beginPath()
    c.moveTo(0, -7)
    c.quadraticCurveTo(-10, 0, 0, 8)
    c.quadraticCurveTo(10, 0, 0, -7)
    c.fillStyle = ink
    c.fill()
    rect(0, -2, 1.2, 10, ivory)
  })
  stamp(0, -21, 'Завтра', 'italic bold 12px "Onest Variable", Arial, sans-serif', red, 49)
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) rect(side * 28, -19 - 2 * i, 10 - 2 * i, .9, red)
  c.restore()

  rect(41, 92, 53, 92, ink, 16)
  rect(41, 92, 50, 89, '#c4b792', 15)
  rect(41, 92, 48, 87, '#32544d', 14)
  for (let i = -9; i <= 9; i++) {
    c.save()
    c.translate(41, 76)
    c.rotate(i * .235)
    rect(0, 20, i % 3 ? .6 : 1.2, i % 3 ? 2.4 : 4, ivory)
    c.restore()
  }
  for (const x of [27, 55]) rect(x, 57, 6, 1.2, ivory)
  rect(55, 57, 1.2, 6, ivory)
  for (const [i, x] of sockets.entries()) {
    rect(x, 26, 38, 18, ivory, 3)
    rect(x, 26.7, 36, 16, '#32544d', 2)
    rect(x, 27, 31, 10, '#101d1a', 2)
    // Echo the sleeve, etched underside and four leads of the actual
    // radio parts. Each brass catch covers its mark when fitted.
    if (i === 0) {
      rect(x, 27, 15, 8, '#365c85', 1.5)
      stamp(x, 27, '470', 'bold 6px monospace', ivory, 13)
      for (const d of [-11, 11]) {
        disk(x + d, 27, 2.5, '#dfb671')
        rect(x + d, 27, 1.8, 3.6, '#152321')
      }
    } else if (i === 1) {
      rect(x, 27, 28, 8, '#724c2b', 1)
      for (const d of [-10, -5, 0, 5, 10]) {
        const end = d % 10 ? 26 : 29
        rect(x + d, (end + 23) / 2, 1.1, end - 23, '#f3ab68')
        disk(x + d, end, 1.5, '#ffce89')
      }
    } else {
      for (const [k, color] of seasonContacts.entries()) {
        const u = x + (k - 1.5) * 6.6
        rect(u, 27, 4.5, 8, color, 1)
        disk(u, 26, 1.5, '#14231f')
      }
    }
  }
  // The other side of the same transfer sheet.
  c.translate(0, -384 / scale)
  rect(0, 76, 205, 154, '#e6d8b8')
  for (const x of [-50, 50]) for (let i = 0; i < 7; i++) {
    rect(x, 113 - i * 6, 49, 3.5, '#fff6de', 2)
    rect(x, 114 - i * 6, 49, 3, '#594d3a', 2)
  }
  rect(0, 43, 126, 42, '#77674e', 3)
  rect(0, 43, 123, 39, '#d0bc93', 2)
  stamp(0, 50, 'ЗАВТРА', 'bold 10px Arial', ink, 61)
  stamp(0, 36, '№ 018464', 'bold 7px monospace', ink, 54)
  for (const x of [-83, 83]) for (const y of [25, 110]) {
    disk(x, y, 3, '#716146')
    disk(x, y, 2.4, '#bbb8a6')
    rect(x, y, 4, .8, '#534c3f')
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshPhongMaterial({ userData: late, map, shininess: 26, specular: 0x33342f })
}

// The high shoulder of the case goes round the gauge. A thin black gasket
// separates the two halves of the moulding.
function outline() {
  const shape = new T.Shape()
  shape.moveTo(-85, 14).lineTo(85, 14).quadraticCurveTo(94, 14, 94, 24)
    .lineTo(94, 108).quadraticCurveTo(94, 134, 63, 136)
    .lineTo(-38, 144).bezierCurveTo(-73, 144, -94, 122, -94, 90)
    .lineTo(-94, 24).quadraticCurveTo(-94, 14, -85, 14)
  return shape
}
function shell(back) {
  const g = new T.ExtrudeGeometry(outline(), { depth: back ? 5 : 13, bevelSize: 6, bevelThickness: 6, bevelSegments: 3, curveSegments: 7 })
  g.translate(0, 0, back ? -16 : 3)
  const { position: p, uv } = g.attributes
  for (let i = 0; i < p.count; i++)
    uv.setXY(i, (256 + (back ? -1 : 1) * scale * p.getX(i)) / 512, 1 - (bottom + (back ? 384 : 0) - scale * p.getY(i)) / 768)
  return g
}

const box = (x, y, z, w, h, d, color) => part(new T.BoxGeometry(w, h, d).translate(x, y, z), color)
const spun = (x, y, profile, color, n = 24) => solid(profile, color, n).rotateX(PI / 2).translate(x, y, 0)
function fittings() {
  const trim = [
    part(new T.ExtrudeGeometry(outline(), { depth: 4, bevelEnabled: false, curveSegments: 7 }).scale(1.03, 1.05, 1).translate(0, -4, -6), dark),
    spun(-38, 90, [[21, 49], [24, 49], [25, 47], [25, 44], [21, 44]], dark, 56),
    spun(-38, 90, [[24, 48], [27, 47], [28, 45], [27, 44], [24, 44]], steel, 56),
    spun(-38, 90, [[21, 5], [28, 4], [29, 0]], brass),
    spun(41, 116, [[21, 12], [25, 12], [27, 10], [27, 8]], steel),
    spun(41, 116, [[24, 9], [30, 8], [33, 6], [34, 0]], 0xd94228),
    spun(41, 76, [[21, 18], [24, 18], [26, 16], [26, 13]], brass),
    spun(41, 76, [[25, 14], [35, 14], [37, 12], [37, 0]], cream, 36),
    box(41, 84, 37.5, 2.2, 8, 1, 0xaa3020),
  ]
  for (let i = 0; i < 24; i++)
    trim.push(box(0, 13.7, 30.5, 1.6, 1.8, 9, 0xcdbf9a).rotateZ(i * PI / 12).translate(41, 76, 0))
  for (const x of sockets) for (const y of [21, 33]) trim.push(box(x, y, 22.8, 32, 1.4, 2, steel))
  for (const x of [78, 83, 88]) trim.push(box(x, 71, 22, 2.4, 76, 3, 0x6fa492))
  for (const x of [-66, 66]) trim.push(part(new T.CylinderGeometry(13, 11, 9, 16).translate(x, 4.5, 0), dark))
  return merge(trim).scale(.001, .001, .001)
}

// Filled sockets have raised brass catches. The needle and catches move
// together, so each setting costs one draw, even with all three installed.
function setting(n) {
  const hand = box(0, 5, 24, 2.4, 28, 1.7, 0xc2311d).rotateZ(at(n)).translate(-38, 90, 0)
  return merge([hand, ...sockets.slice(0, n).flatMap(x => [
    box(x, 27, 23.5, 30, 9, 4, brass), box(x, 27, 26, 23, 6, 2, 0x78deac),
  ])]).scale(.001, .001, .001)
}

let models
export function dialModel() {
  models ??= {
    body: merge([shell(false), shell(true)]).scale(.001, .001, .001), paint: transfers(),
    trim: fittings(), stages: [0, 1, 2, 3].map(setting),
  }
  const group = new T.Group(), body = new T.Mesh(models.body, models.paint)
  const trim = new T.Mesh(models.trim, gloss()), hand = new T.Mesh(models.stages[0], gloss())
  body.castShadow = trim.castShadow = true
  group.add(body, trim, hand)
  group.userData.setSlots = count => { hand.geometry = models.stages[count] ?? models.stages[0] }
  return group
}

export function dialGlow() {
  const glow = lampGlow()
  glow.position.set(.041, .116, .05)
  return glow
}

export function dialInHand() {
  const group = new T.Group(), one = dialModel()
  one.position.set(.034 - dialSize[0] / 2, -.052, 0)
  group.add(one)
  group.userData.setSlots = one.userData.setSlots
  return { group, hold: ['edge'], lips: new T.Vector3(), show() {} }
}
